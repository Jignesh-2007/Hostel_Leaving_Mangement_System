// =============================================================================
// outpass.routes.js — student's own outpass records
// =============================================================================

import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import authMiddleware, { requireStudent } from '../middleware/authMiddleware.js';

const router = Router();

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

export default router;
