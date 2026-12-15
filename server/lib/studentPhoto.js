// =============================================================================
// studentPhoto.js — profile photo storage for public.student_profiles.photo_url
//
// The browser compresses the picked image before it leaves the device (max
// 400x400 JPEG), so the server only has to validate the data URL and store it.
//
// Preferred path: upload the bytes to the private `student-photos` bucket with
// the service role key and keep the object key in `photo_url`. The key is then
// turned into a short-lived signed URL for every read (auth.routes.js / the
// profile routes), exactly as 04_storage_buckets.sql intends.
//
// Fallback path: if Storage is unavailable (bucket cannot be created, upload
// rejected, signing fails), the compressed JPEG is saved directly in the
// `photo_url` text column as a data URL. Both forms render the same in <img>.
// =============================================================================

import { supabaseAdmin } from '../config/supabase.js';

export const PHOTO_BUCKET = 'student-photos';
const SIGNED_URL_TTL_SECONDS = 60 * 60; // 1 hour
const MAX_UPLOAD_BYTES = 1.5 * 1024 * 1024; // the client sends ~40-80 KB
const DATA_URL_PATTERN = /^data:(image\/(?:jpeg|png|webp));base64,([\s\S]+)$/i;

export function cleanPhotoValue(value) {
  return String(value ?? '').trim();
}

// A stored value is either an object key in the private bucket, a public URL
// (legacy roster imports) or a data URL (Storage-unavailable fallback).
export async function resolveStudentPhoto(profile) {
  const stored = cleanPhotoValue(profile?.photo_url);

  if (!stored) return '';
  if (/^https?:\/\//i.test(stored) || stored.startsWith('data:image/')) return stored;

  const { data, error } = await supabaseAdmin.storage
    .from(PHOTO_BUCKET)
    .createSignedUrl(stored, SIGNED_URL_TTL_SECONDS);

  if (error) {
    console.warn(
      `[photos] Could not sign "${stored}" in the "${PHOTO_BUCKET}" bucket: ${error.message}. ` +
        'Check the bucket exists and the service role key is configured.',
    );
    return '';
  }

  return data?.signedUrl || '';
}

export async function withResolvedPhoto(profile) {
  return {
    ...profile,
    resolved_photo_url: await resolveStudentPhoto(profile),
  };
}

function photoError(message) {
  const error = new Error(message);
  error.code = 'INVALID_PHOTO';
  return error;
}

// Returns { buffer, mimeType } or throws a message the API can show inline.
export function parsePhotoDataUrl(value) {
  const dataUrl = String(value ?? '').trim();
  const match = DATA_URL_PATTERN.exec(dataUrl);

  if (!match) {
    throw photoError('Choose a JPEG, PNG or WebP image and try again.');
  }

  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');

  if (buffer.length === 0) {
    throw photoError('That image file is empty. Choose another one.');
  }

  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw photoError('That image is too large. Choose a photo under 2 MB.');
  }

  const isJpeg = buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer.length > 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.length > 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  const matchesMime =
    (mimeType === 'image/jpeg' && isJpeg) ||
    (mimeType === 'image/png' && isPng) ||
    (mimeType === 'image/webp' && isWebp);

  if (!matchesMime) {
    throw photoError('That file is not a valid JPEG, PNG or WebP image.');
  }

  return { buffer, mimeType };
}

let bucketReady = null;

async function ensurePhotoBucket() {
  if (bucketReady) return bucketReady;

  bucketReady = (async () => {
    const { error: readError } = await supabaseAdmin.storage.getBucket(PHOTO_BUCKET);

    if (!readError) return true;

    const { error: createError } = await supabaseAdmin.storage.createBucket(PHOTO_BUCKET, {
      public: false,
      fileSizeLimit: 2 * 1024 * 1024,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    });

    if (createError) {
      console.warn(
        `[photos] Supabase Storage bucket "${PHOTO_BUCKET}" is missing and could not be created ` +
          `(${createError.message}). Photos will be stored in the profile row instead. ` +
          'To use Storage, run supabase/04_storage_buckets.sql or create the bucket from the dashboard.',
      );
      bucketReady = null;
      return false;
    }

    console.log(
      `[photos] Created private Storage bucket "${PHOTO_BUCKET}" with the service role key. ` +
        'Uploads go through the server, so no storage policy is needed for students.',
    );
    return true;
  })();

  return bucketReady;
}

// Stores the compressed image and answers both the value for photo_url and the
// URL the browser can render right away.
export async function storeStudentPhoto(profile, dataUrl) {
  const { buffer, mimeType } = parsePhotoDataUrl(dataUrl);
  // One stable object per student: replacing the photo overwrites it, so no
  // orphaned copies pile up in the bucket.
  const objectKey = `${profile.id}.jpg`;

  if (await ensurePhotoBucket()) {
    const { error: uploadError } = await supabaseAdmin.storage
      .from(PHOTO_BUCKET)
      .upload(objectKey, buffer, { contentType: mimeType, upsert: true, cacheControl: '3600' });

    if (uploadError) {
      console.warn(
        `[photos] Could not upload "${objectKey}" to "${PHOTO_BUCKET}": ${uploadError.message}. ` +
          'Saving the compressed image inside student_profiles.photo_url instead. ' +
          'If you use Storage, grant the service role bucket access (04_storage_buckets.sql).',
      );
    } else {
      const resolved = await resolveStudentPhoto({ photo_url: objectKey });

      if (resolved) {
        return { stored: objectKey, resolved, storage: 'bucket', note: '' };
      }

      console.warn(
        `[photos] Uploaded "${objectKey}" but could not create a signed URL. ` +
          'Keeping the signed URL TTL in mind, check the bucket exists in Supabase Storage.',
      );
    }
  }

  return {
    stored: dataUrl,
    resolved: dataUrl,
    storage: 'data-url',
    note:
      'Photo saved inside your profile record. Supabase Storage is not available right now, so ' +
      'this copy is compressed to keep the record small.',
  };
}
