// =============================================================================
// auth.routes.js — student identity endpoints
//
// GET  /api/auth/me            verified student profile + signed photo URL
// POST /api/auth/claim-student claim an unclaimed roster row with roll + phone/card
// =============================================================================

import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

const PHOTO_BUCKET = 'student-photos';
const SIGNED_URL_TTL_SECONDS = 60 * 60; // 1 hour

function cleanText(value) {
  return String(value ?? '').trim();
}

function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '');
}

function googlePhoto(authUser) {
  return (
    authUser?.user_metadata?.avatar_url ||
    authUser?.user_metadata?.picture ||
    null
  );
}

// Prefer the roster photo (private bucket -> 1-hour signed URL); fall back to
// the Google profile picture when the roster has no photo.
async function resolvePhoto(profile, authUser) {
  const stored = cleanText(profile?.photo_url);

  if (!stored) return googlePhoto(authUser);
  if (/^https?:\/\//i.test(stored)) return stored;

  const { data, error } = await supabaseAdmin.storage
    .from(PHOTO_BUCKET)
    .createSignedUrl(stored, SIGNED_URL_TTL_SECONDS);

  if (error) return googlePhoto(authUser);
  return data?.signedUrl || googlePhoto(authUser);
}

async function withResolvedPhoto(profile, authUser) {
  return {
    ...profile,
    resolved_photo_url: await resolvePhoto(profile, authUser),
  };
}

function unclaimed(res) {
  return res.status(404).json({ code: 'UNCLAIMED', error: 'UNCLAIMED' });
}

function claimFailed(res) {
  return res.status(404).json({
    code: 'CLAIM_FAILED',
    error: 'CLAIM_FAILED',
    message:
      'Those details do not match the hostel roster. Check your roll number and the phone or card number on your leaving form.',
  });
}

// GET /api/auth/me -----------------------------------------------------------
router.get('/me', authMiddleware, async (req, res, next) => {
  if (req.userRole !== 'student' || !req.studentProfile) {
    return unclaimed(res);
  }

  try {
    const profile = await withResolvedPhoto(req.studentProfile, req.authUser);
    return res.status(200).json({ role: 'student', profile });
  } catch (error) {
    return next(error);
  }
});

// POST /api/auth/claim-student ----------------------------------------------
router.post('/claim-student', authMiddleware, async (req, res, next) => {
  const authUser = req.authUser;
  const email = cleanText(authUser.email).toLowerCase();

  if (!email) {
    return res.status(400).json({
      code: 'CLAIM_FAILED',
      error: 'CLAIM_FAILED',
      message: 'This Google account has no email address to link.',
    });
  }

  if (req.userRole === 'student') {
    return res.status(409).json({
      code: 'ALREADY_CLAIMED',
      error: 'ALREADY_CLAIMED',
      message: 'This hostel record is already linked to your Google account.',
    });
  }

  const rollNo = cleanText(req.body?.roll_no);
  const studentPhone = digitsOnly(req.body?.student_phone);
  const cardNo = cleanText(req.body?.leaving_form_card_no).toLowerCase();

  if (!rollNo || (!studentPhone && !cardNo)) {
    return res.status(400).json({
      code: 'CLAIM_FAILED',
      error: 'CLAIM_FAILED',
      message: 'Enter your roll number plus your registered mobile or leaving form card number.',
    });
  }

  try {
    const { data: rosterRow, error: rosterError } = await supabaseAdmin
      .from('student_profiles')
      .select('*')
      .eq('roll_no', rollNo)
      .eq('is_active', true)
      .maybeSingle();

    if (rosterError) return next(rosterError);
    if (!rosterRow) return claimFailed(res);

    // Already bound to a different Google account.
    if (rosterRow.auth_user_id && rosterRow.auth_user_id !== authUser.id) {
      return res.status(409).json({
        code: 'ALREADY_CLAIMED',
        error: 'ALREADY_CLAIMED',
        message: 'This hostel record is already linked to another Google account.',
      });
    }

    const phoneMatch =
      Boolean(studentPhone) &&
      Boolean(digitsOnly(rosterRow.student_phone)) &&
      studentPhone === digitsOnly(rosterRow.student_phone);

    const cardMatch =
      Boolean(cardNo) &&
      cleanText(rosterRow.leaving_form_card_no).toLowerCase() === cardNo;

    if (!phoneMatch && !cardMatch) return claimFailed(res);

    // The Google email must not already sit on a different roster row.
    const { data: emailOwner, error: emailError } = await supabaseAdmin
      .from('student_profiles')
      .select('id')
      .eq('email', email)
      .neq('id', rosterRow.id)
      .maybeSingle();

    if (emailError) return next(emailError);

    if (emailOwner) {
      return res.status(409).json({
        code: 'EMAIL_IN_USE',
        error: 'EMAIL_IN_USE',
        message:
          'This Gmail is already registered to another student. Sign in with the Gmail on your own hostel record.',
      });
    }

    // Same-account retry is handled by authMiddleware (auth_user_id match), so
    // this point is only reached for a genuinely unclaimed row.
    const { data: updatedRow, error: updateError } = await supabaseAdmin
      .from('student_profiles')
      .update({ email, auth_user_id: authUser.id })
      .eq('id', rosterRow.id)
      .eq('is_active', true)
      .is('auth_user_id', null)
      .select('*')
      .maybeSingle();

    if (updateError) return next(updateError);

    if (!updatedRow) {
      return res.status(409).json({
        code: 'ALREADY_CLAIMED',
        error: 'ALREADY_CLAIMED',
        message: 'This hostel record was just linked to another Google account.',
      });
    }

    const profile = await withResolvedPhoto(updatedRow, authUser);

    return res.status(200).json({ role: 'student', profile });
  } catch (error) {
    return next(error);
  }
});

export default router;
