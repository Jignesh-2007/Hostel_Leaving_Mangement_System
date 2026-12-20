// =============================================================================
// outpass.routes.js — student's outpass creation and history
//
// GET  /api/outpasses/mine  list logged-in student's outpass requests
// POST /api/outpasses       validate and create a new Pending outpass request
// =============================================================================

import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase.js';
import { isProfileComplete } from '../lib/studentProfile.js';
import authMiddleware, { requireStudent } from '../middleware/authMiddleware.js';

const router = Router();

const YEAR_SEMESTERS = [
  '(FE) 1st Semester',
  '(FE) 2nd Semester',
  '(SE) 3rd Semester',
  '(SE) 4th Semester',
  '(TE) 5th Semester',
  '(TE) 6th Semester',
  '(BE) 7th Semester',
  '(BE) 8th Semester',
];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/;

function todayIsoInIst() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function isRealIsoDate(value) {
  if (!ISO_DATE_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

function computeInclusiveDays(fromDate, toDate) {
  const [fy, fm, fd] = fromDate.split('-').map(Number);
  const [ty, tm, td] = toDate.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86400000) + 1;
}

const createOutpassSchema = z
  .object({
    year_semester: z.enum(YEAR_SEMESTERS, {
      error: 'Select your current year and semester.',
    }),
    from_date: z
      .string({ error: 'Select your leave start date.' })
      .trim()
      .refine(isRealIsoDate, 'Enter a valid From Date.'),
    to_date: z
      .string({ error: 'Select your expected return date.' })
      .trim()
      .refine(isRealIsoDate, 'Enter a valid To Date.'),
    out_time: z
      .string({ error: 'Select your gate exit time.' })
      .trim()
      .regex(TIME_RE, 'Choose a valid outgoing time.'),
    in_time: z
      .string({ error: 'Select your expected return time.' })
      .trim()
      .regex(TIME_RE, 'Choose a valid incoming time.'),
    reason: z
      .string({ error: 'Enter a brief reason for your leave.' })
      .trim()
      .min(3, 'Enter a brief reason for your leave (at least 3 characters).')
      .max(500, 'Keep your reason under 500 characters.'),
    destination_address: z
      .string({ error: 'Enter a reachable destination address during leave.' })
      .trim()
      .min(5, 'Enter a reachable destination address during leave.')
      .max(400, 'Keep the destination address under 400 characters.'),
    parent_address: z
      .string({ error: "Enter your parent's residential address." })
      .trim()
      .min(5, "Enter your parent's residential address.")
      .max(400, "Keep parent's residential address under 400 characters."),
    undertaking_accepted: z.literal(true, {
      error: 'Confirm the student undertaking before submitting your outpass.',
    }),
  })
  .superRefine((data, ctx) => {
    const today = todayIsoInIst();
    if (data.from_date < today) {
      ctx.addIssue({
        code: 'custom',
        path: ['from_date'],
        message: 'From Date cannot be in the past.',
      });
    }
    if (data.to_date < data.from_date) {
      ctx.addIssue({
        code: 'custom',
        path: ['to_date'],
        message: 'To Date must be on or after the From Date.',
      });
    }
  });

router.use(authMiddleware, requireStudent);

// GET /api/outpasses/mine ----------------------------------------------------
router.get('/mine', async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('outpass_requests')
      .select('*')
      .eq('student_id', req.studentProfile.id)
      .order('created_at', { ascending: false });

    if (error) return next(error);

    return res.status(200).json({ outpasses: data ?? [] });
  } catch (error) {
    return next(error);
  }
});

// POST /api/outpasses --------------------------------------------------------
router.post('/', async (req, res, next) => {
  if (!isProfileComplete(req.studentProfile)) {
    return res.status(403).json({
      code: 'PROFILE_INCOMPLETE',
      error: 'PROFILE_INCOMPLETE',
      message: 'Complete your hostel profile before applying for an outpass.',
    });
  }

  const parsed = createOutpassSchema.safeParse(req.body ?? {});

  if (!parsed.success) {
    const fields = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!fields[key]) fields[key] = issue.message;
    }

    return res.status(400).json({
      code: 'VALIDATION_FAILED',
      error: 'VALIDATION_FAILED',
      message: 'Please check the highlighted fields and try again.',
      fields,
    });
  }

  const input = parsed.data;
  const totalDays = computeInclusiveDays(input.from_date, input.to_date);

  const baseRecord = {
    student_id: req.studentProfile.id,
    year_semester: input.year_semester,
    from_date: input.from_date,
    to_date: input.to_date,
    out_time: input.out_time,
    in_time: input.in_time,
    reason: input.reason,
    destination_address: input.destination_address,
    parent_address: input.parent_address,
    undertaking_accepted: true,
    status: 'Pending',
    return_status: 'Not Returned',
  };

  try {
    // Student identity (name, roll_no, card no., phones) stays bound to
    // req.studentProfile.id on the server. Live Supabase has total_days as a
    // regular NOT NULL integer; if a fresh 01_schema.sql DB has it as GENERATED
    // ALWAYS (428C9), retry without total_days.
    let { data: created, error } = await supabaseAdmin
      .from('outpass_requests')
      .insert({ ...baseRecord, total_days: totalDays })
      .select('*')
      .single();

    if (error?.code === '428C9') {
      ({ data: created, error } = await supabaseAdmin
        .from('outpass_requests')
        .insert(baseRecord)
        .select('*')
        .single());
    }

    if (error) return next(error);

    return res.status(201).json({ outpass: created });
  } catch (error) {
    return next(error);
  }
});

export default router;
