// =============================================================================
// studentPhoto.js — browser-side profile photo preparation
//
// The picked file never leaves the device at full size. It is drawn onto a
// square-ish canvas capped at 400 px on the long edge and exported as a JPEG,
// which keeps the upload around 40-80 KB (well under the server's 1.5 MB cap).
// =============================================================================

const MAX_EDGE = 400;
const JPEG_QUALITY = 0.82;

async function loadSource(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      // `from-image` applies the EXIF orientation, so phone photos are upright.
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      /* older browsers: fall back to an <img> below */
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That image could not be read. Choose a different photo.'));
    };
    image.src = url;
  });
}

export async function compressProfilePhoto(file, maxEdge = MAX_EDGE, quality = JPEG_QUALITY) {
  if (!file || !String(file.type || '').startsWith('image/')) {
    throw new Error('Choose a JPEG, PNG or WebP image.');
  }

  if (file.size > 25 * 1024 * 1024) {
    throw new Error('That photo is too large. Choose one under 25 MB.');
  }

  const source = await loadSource(file);
  const width = source.width || source.naturalWidth || 0;
  const height = source.height || source.naturalHeight || 0;

  if (!width || !height) {
    throw new Error('That image could not be read. Choose a different photo.');
  }

  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));

  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('This browser cannot prepare the photo. Try another browser.');
  }

  // A photo matte, not a UI colour: transparent PNG avatars stay white instead
  // of turning black when the canvas is exported as JPEG.
  context.fillStyle = 'white';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  source.close?.();

  return canvas.toDataURL('image/jpeg', quality);
}
