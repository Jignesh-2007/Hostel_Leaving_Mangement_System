// =============================================================================
// authMiddleware.js — verifies the Supabase JWT and resolves the roster row
//
// Order of resolution:
//   1. Verify the Bearer token with Supabase Auth -> req.authUser
//   2. Find an active student_profiles row by auth_user_id
//   3. Otherwise match the Google email (stored lowercase) and bind the row
//   4. req.studentProfile + req.userRole ('student' | 'unclaimed')
// =============================================================================

import { supabaseAdmin } from '../config/supabase.js';

function bearerToken(req) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');

  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) return '';
  return token.trim();
}

export default async function authMiddleware(req, res, next) {
  const token = bearerToken(req);

  if (!token) {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Sign in with Google to continue.',
    });
  }

  const { data, error } = await supabaseAdmin.auth.getUser(token);

  if (error || !data?.user) {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Your session has expired. Sign in again.',
    });
  }

  const authUser = data.user;
  req.authUser = authUser;

  const email = (authUser.email || '').trim().toLowerCase();

  const { data: linkedProfile, error: linkedError } = await supabaseAdmin
    .from('student_profiles')
    .select('*')
    .eq('auth_user_id', authUser.id)
    .eq('is_active', true)
    .maybeSingle();

  if (linkedError) return next(linkedError);

  let studentProfile = linkedProfile ?? null;

  // Trigger fallback: same-email roster row that has not been linked yet.
  if (!studentProfile && email) {
    const { data: emailProfile, error: emailError } = await supabaseAdmin
      .from('student_profiles')
      .select('*')
      .eq('email', email)
      .eq('is_active', true)
      .maybeSingle();

    if (emailError) return next(emailError);

    if (emailProfile && !emailProfile.auth_user_id) {
      const { data: boundProfile, error: bindError } = await supabaseAdmin
        .from('student_profiles')
        .update({ auth_user_id: authUser.id })
        .eq('id', emailProfile.id)
        .is('auth_user_id', null)
        .select('*')
        .maybeSingle();

      if (bindError) return next(bindError);
      studentProfile = boundProfile ?? null;
    } else if (emailProfile && emailProfile.auth_user_id === authUser.id) {
      studentProfile = emailProfile;
    }
  }

  req.studentProfile = studentProfile;
  req.userRole = studentProfile ? 'student' : 'unclaimed';

  return next();
}

export function requireStudent(req, res, next) {
  if (req.userRole !== 'student' || !req.studentProfile) {
    return res.status(403).json({
      error: 'UNCLAIMED',
      message: 'Create your student profile first: sign in with Google and finish onboarding.',
    });
  }

  return next();
}
