// =============================================================================
// student.routes.js — two-step student signup + profile completion
//
// POST /api/student/register  step 1: full_name, department, student_phone
// GET  /api/student/profile    read the full profile (+ resolved photo URL)
// PUT  /api/student/profile    step 2: the required + optional profile columns
// POST /api/student/photo      upload the compressed profile photo
//
// Every field maps onto a column that already exists on public.student_profiles,
// so no schema change is required. The Google email is never taken from the
// request body: it comes from the verified Supabase JWT (req.authUser.email), so
// one Gmail can own one record. Completion is derived from the required columns
// on every read and save; there is no profile_completed column.
//
// Columns read/written here:
//   read-only : id, auth_user_id, email, is_active, created_at
//   required  : full_name, roll_no, department, leaving_form_card_no,
//               hostel_type, room_no, student_phone, father_name, father_phone,
//               mother_name, mother_phone
//   optional  : guardian_name, guardian_phone
//   photo     : photo_url
// =============================================================================

import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import {
  isProfileComplete,
  OPTIONAL_PROFILE_FIELDS,
  PROFILE_FIELDS,
} from '../lib/studentProfile.js';
import { storeStudentPhoto, withResolvedPhoto } from '../lib/studentPhoto.js';
import authMiddleware, { requireStudent } from '../middleware/authMiddleware.js';

const router = Router();

// The column is `department`; the options are the departments on the hostel roster.
const DEPARTMENTS = [
  'Automobile Engineering',
  'Civil Engineering',
  'Computer Engineering',
  'Electronics & Telecommunication Engineering',
  'Instrumentation & Control Engineering',
  'Mechanical Engineering',
];

// Imported roster rows spell two of them differently. They are accepted and
// stored under the canonical name above, so a student never loses their value.
const DEPARTMENT_ALIASES = {
  'Electronics & Telecommunication': 'Electronics & Telecommunication Engineering',
  'Instrumental & Control': 'Instrumentation & Control Engineering',
};

// A clean, two-option selector for the column the roster imports as block
// names. Older roster spellings stay readable on the record but are not offered.
const HOSTEL_TYPES = ['Regular', 'Staff B'];

const SAME_PHONE_MESSAGE =
  "Student phone number and Father's phone number cannot be the same.";
const ROLL_NO_TAKEN_MESSAGE = 'This roll number already exists.';

// What the Profile form may change. `email`, `id`, `auth_user_id`, `is_active`
// and `created_at` are deliberately absent: Google owns the email and the rest
// is managed by the hostel office. `photo_url` has its own upload endpoint.
const EDITABLE_FIELDS = [...PROFILE_FIELDS, ...OPTIONAL_PROFILE_FIELDS];

const NAME_PATTERN = /^[A-Za-z][A-Za-z .'-]{1,79}$/;
const PHONE_PATTERN = /^\d{10}$/;
const ROLL_NO_PATTERN = /^\d{8}$/;
const ROOM_NO_MAX = 20;

function cleanText(value) {
  return String(value ?? '').trim();
}

function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '');
}

// Strips spaces, "+91" and a leading trunk 0 so the stored column is 10 digits.
function normalizePhone(value) {
  let digits = digitsOnly(value);

  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);

  return digits;
}

function normalizeName(value) {
  return cleanText(value).replace(/\s+/g, ' ');
}

function normalizeDepartment(value) {
  const text = cleanText(value);
  if (DEPARTMENTS.includes(text)) return text;
  return DEPARTMENT_ALIASES[text] ?? text;
}

function isPhoneField(field) {
  return field === 'student_phone' || field === 'father_phone' || field === 'mother_phone';
}

// `student_profiles` stores the field as `department`. Older clients posted
// `branch`, so both keys are accepted and the value always lands in one column.
function departmentFrom(body) {
  return normalizeDepartment(cleanText(body?.department) || cleanText(body?.branch));
}

function validationFailed(res, fields) {
  return res.status(400).json({
    code: 'VALIDATION_FAILED',
    error: 'VALIDATION_FAILED',
    message: 'Check the highlighted fields and try again.',
    fields,
  });
}

// Reject values that cannot be stored: keeps the department/hostel lists and the
// parent phone numbers honest, so the digital ID and the Warden view stay useful.
function validateProfileField(field, value) {
  switch (field) {
    case 'full_name':
      return NAME_PATTERN.test(value) ? '' : 'Enter your full name as printed on your college ID.';
    case 'department':
      return DEPARTMENTS.includes(value) ? '' : 'Choose your department.';
    case 'roll_no':
      return ROLL_NO_PATTERN.test(value)
        ? ''
        : 'Enter the 8-digit roll number from your college ID.';
    case 'leaving_form_card_no':
      return value !== ''
        ? ''
        : 'Enter the leaving form card number, for example BE/COMP/11.';
    case 'hostel_type':
      return HOSTEL_TYPES.includes(value) ? '' : 'Choose Regular or Staff B.';
    case 'room_no':
      // Any normal hostel format (104, B-203, G-12, 305A) is accepted.
      return value !== '' && value.length <= ROOM_NO_MAX
        ? ''
        : `Enter your room number, for example 104, B-203 or 305A.`;
    case 'student_phone':
    case 'father_phone':
    case 'mother_phone':
      return PHONE_PATTERN.test(value) ? '' : 'Enter the 10-digit phone number.';
    case 'father_name':
      return NAME_PATTERN.test(value) ? '' : "Enter your father's full name.";
    case 'mother_name':
      return NAME_PATTERN.test(value) ? '' : "Enter your mother's full name.";
    case 'guardian_name':
      return value === '' || NAME_PATTERN.test(value)
        ? ''
        : "Enter your guardian's full name, or leave it blank.";
    case 'guardian_phone':
      return value === '' || PHONE_PATTERN.test(value)
        ? ''
        : 'Enter the 10-digit guardian phone number, or leave it blank.';
    default:
      return 'This field cannot be edited here.';
  }
}

function normalizeFieldValue(field, raw) {
  if (field === 'full_name') return normalizeName(raw);
  if (field === 'department') return normalizeDepartment(raw);
  if (isPhoneField(field) || field === 'guardian_phone') return normalizePhone(raw);
  return cleanText(raw);
}

// The student's own number may never double as the father's emergency contact.
function phonesCollide(row) {
  const student = normalizePhone(row?.student_phone);
  const father = normalizePhone(row?.father_phone);
  return student !== '' && student === father;
}

// One roll number belongs to one resident. Inactive rows count too, exactly like
// the unique index on `student_profiles.roll_no`.
async function rollNoTaken(rollNo, excludeId) {
  const { data, error } = await supabaseAdmin
    .from('student_profiles')
    .select('id')
    .eq('roll_no', rollNo)
    .neq('id', excludeId)
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

// POST /api/student/register -------------------------------------------------
router.post('/register', authMiddleware, async (req, res, next) => {
  const authUser = req.authUser;
  const email = cleanText(authUser?.email).toLowerCase();

  if (!email) {
    return res.status(400).json({
      code: 'VALIDATION_FAILED',
      error: 'VALIDATION_FAILED',
      message: 'This Google account has no email address to register.',
      fields: {},
    });
  }

  if (req.userRole === 'student') {
    return res.status(409).json({
      code: 'ALREADY_REGISTERED',
      error: 'ALREADY_REGISTERED',
      message: 'This Google account already has a student record.',
    });
  }

  const fullName = normalizeName(req.body?.full_name);
  const department = departmentFrom(req.body);
  const studentPhone = normalizePhone(req.body?.student_phone);

  const fields = {};

  if (!NAME_PATTERN.test(fullName)) {
    fields.full_name = 'Enter your full name as printed on your college ID.';
  }
  if (!DEPARTMENTS.includes(department)) {
    fields.department = 'Choose your department.';
  }
  if (!PHONE_PATTERN.test(studentPhone)) {
    fields.student_phone = 'Enter the 10-digit phone number.';
  }

  if (Object.keys(fields).length > 0) return validationFailed(res, fields);

  try {
    // One Gmail owns one record. The live table also has a unique index on
    // lower(email), so this check only exists to give a friendly code.
    const { data: emailOwner, error: emailError } = await supabaseAdmin
      .from('student_profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (emailError) return next(emailError);

    if (emailOwner) {
      return res.status(409).json({
        code: 'EMAIL_IN_USE',
        error: 'EMAIL_IN_USE',
        message:
          'This Gmail is already linked to a student record. Sign in with your own college Gmail.',
      });
    }

    const { data: linked, error: linkedError } = await supabaseAdmin
      .from('student_profiles')
      .select('id')
      .eq('auth_user_id', authUser.id)
      .maybeSingle();

    if (linkedError) return next(linkedError);

    if (linked) {
      return res.status(409).json({
        code: 'ALREADY_REGISTERED',
        error: 'ALREADY_REGISTERED',
        message: 'This Google account already has a student record.',
      });
    }

    const { data: created, error: insertError } = await supabaseAdmin
      .from('student_profiles')
      .insert({
        email,
        full_name: fullName,
        department,
        student_phone: studentPhone,
        auth_user_id: authUser.id,
        is_active: true,
      })
      .select('*')
      .maybeSingle();

    if (insertError) {
      // 23505 = unique_violation, i.e. a parallel request won the race.
      if (insertError.code === '23505') {
        return res.status(409).json({
          code: 'EMAIL_IN_USE',
          error: 'EMAIL_IN_USE',
          message: 'This Gmail is already linked to a student record.',
        });
      }
      return next(insertError);
    }

    return res.status(201).json({
      role: 'student',
      profile: await withResolvedPhoto(created),
      isProfileComplete: isProfileComplete(created),
    });
  } catch (error) {
    return next(error);
  }
});

// GET /api/student/profile ---------------------------------------------------
router.get('/profile', authMiddleware, requireStudent, async (req, res, next) => {
  try {
    return res.status(200).json({
      profile: await withResolvedPhoto(req.studentProfile),
      isProfileComplete: isProfileComplete(req.studentProfile),
    });
  } catch (error) {
    return next(error);
  }
});

// GET /api/student/roll-no-available -----------------------------------------
// Inline feedback for the Profile form: is this roll number still free? The
// authoritative check still runs on save, so a race can never slip through.
router.get('/roll-no-available', authMiddleware, requireStudent, async (req, res, next) => {
  const rollNo = cleanText(req.query?.roll_no);

  if (!ROLL_NO_PATTERN.test(rollNo)) {
    return validationFailed(res, {
      roll_no: 'Enter the 8-digit roll number from your college ID.',
    });
  }

  try {
    const taken = await rollNoTaken(rollNo, req.studentProfile.id);
    return res.status(200).json({ available: !taken });
  } catch (error) {
    return next(error);
  }
});

// PUT /api/student/profile ---------------------------------------------------
// Partial saves are allowed: the form may send only the fields it changed.
// The row is merged with what is already stored and the completion flag is
// answered from that merge, so it flips to true when every required field is set.
router.put('/profile', authMiddleware, requireStudent, async (req, res, next) => {
  const current = req.studentProfile;
  const body = req.body ?? {};

  // Legacy payload keys only: the stored columns are the ones on the right.
  const source = { ...body };
  if (!('department' in source) && 'branch' in source) source.department = source.branch;

  const patch = {};
  const fields = {};

  for (const field of EDITABLE_FIELDS) {
    if (!(field in source)) continue;

    const value = normalizeFieldValue(field, source[field]);
    const message = validateProfileField(field, value);

    if (message) fields[field] = message;
    else patch[field] = value;
  }

  if (Object.keys(fields).length > 0) return validationFailed(res, fields);

  if (Object.keys(patch).length === 0) {
    return validationFailed(res, {
      profile: 'Nothing to save yet. Fill in at least one profile detail.',
    });
  }

  const merged = { ...current, ...patch };

  // Checked on the merged row, so a save that would leave both numbers equal is
  // refused even when only one of them was edited.
  if (phonesCollide(merged)) {
    return validationFailed(res, {
      student_phone: SAME_PHONE_MESSAGE,
      father_phone: SAME_PHONE_MESSAGE,
    });
  }

  const profileCompleted = isProfileComplete(merged);

  try {
    // Only a changed roll number can collide with another resident.
    if ('roll_no' in patch && patch.roll_no !== cleanText(current.roll_no)) {
      if (await rollNoTaken(patch.roll_no, current.id)) {
        return validationFailed(res, { roll_no: ROLL_NO_TAKEN_MESSAGE });
      }
    }

    const { data: updated, error } = await supabaseAdmin
      .from('student_profiles')
      .update(patch)
      .eq('id', current.id)
      .eq('is_active', true)
      .select('*')
      .maybeSingle();

    if (error) {
      // 23505 = unique_violation: another request claimed the roll number first.
      if (error.code === '23505') {
        return validationFailed(res, { roll_no: ROLL_NO_TAKEN_MESSAGE });
      }
      return next(error);
    }

    if (!updated) {
      return res.status(409).json({
        code: 'ACCOUNT_INACTIVE',
        error: 'ACCOUNT_INACTIVE',
        message: 'This hostel record is no longer active. Contact the hostel office for help.',
      });
    }

    return res.status(200).json({
      role: 'student',
      profile: await withResolvedPhoto(updated),
      isProfileComplete: profileCompleted,
    });
  } catch (error) {
    return next(error);
  }
});

// POST /api/student/photo ----------------------------------------------------
// The browser sends an already-compressed JPEG data URL. It is stored in the
// private `student-photos` bucket when Storage is available, otherwise it is
// kept in the photo_url column so the profile photo never silently disappears.
router.post('/photo', authMiddleware, requireStudent, async (req, res, next) => {
  const current = req.studentProfile;
  const dataUrl = req.body?.photo_url;

  if (!cleanText(dataUrl)) {
    return validationFailed(res, { photo_url: 'Choose an image to upload.' });
  }

  try {
    const storedPhoto = await storeStudentPhoto(current, dataUrl);

    const { data: updated, error } = await supabaseAdmin
      .from('student_profiles')
      .update({ photo_url: storedPhoto.stored })
      .eq('id', current.id)
      .eq('is_active', true)
      .select('*')
      .maybeSingle();

    if (error) return next(error);

    if (!updated) {
      return res.status(409).json({
        code: 'ACCOUNT_INACTIVE',
        error: 'ACCOUNT_INACTIVE',
        message: 'This hostel record is no longer active. Contact the hostel office for help.',
      });
    }

    return res.status(200).json({
      role: 'student',
      photo_url: storedPhoto.stored,
      resolved_photo_url: storedPhoto.resolved,
      storage: storedPhoto.storage,
      note: storedPhoto.note,
      profile: { ...updated, resolved_photo_url: storedPhoto.resolved },
      isProfileComplete: isProfileComplete(updated),
    });
  } catch (error) {
    if (error?.code === 'INVALID_PHOTO') {
      return validationFailed(res, { photo_url: error.message });
    }
    return next(error);
  }
});

export default router;
