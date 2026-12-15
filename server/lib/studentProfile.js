// =============================================================================
// studentProfile.js — shared student-record rules
//
// The Profile form, the PUT /api/student/profile response and GET /api/auth/me
// must all agree on what "complete" means, so the check lives in one place.
//
// These are the required columns that exist on public.student_profiles. They
// are the exact column names from 01_schema.sql — no aliases, no new columns.
// guardian_name / guardian_phone are optional by product rule and photo_url is
// uploaded separately, so neither of them can make a profile incomplete.
// =============================================================================

// The required fields, in the order the Profile page shows them.
export const PROFILE_FIELDS = [
  'full_name',
  'roll_no',
  'department',
  'leaving_form_card_no',
  'hostel_type',
  'room_no',
  'student_phone',
  'father_name',
  'father_phone',
  'mother_name',
  'mother_phone',
];

// Stored when supplied, never required for completion.
export const OPTIONAL_PROFILE_FIELDS = ['guardian_name', 'guardian_phone'];

export function isProfileComplete(row) {
  return PROFILE_FIELDS.every((field) => String(row?.[field] ?? '').trim() !== '');
}
