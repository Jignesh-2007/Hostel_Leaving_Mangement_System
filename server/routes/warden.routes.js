
import { Router } from 'express';
import { createClient } from '@supabase/supabase-js';

const router = Router();

console.log("SUPABASE URL:", !!process.env.SUPABASE_URL);
console.log(
  "SERVICE ROLE KEY:",
  !!process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Server-side Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  }
);

// POST: Warden Login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please enter username and password.'
      });
    }

    // Verify credentials from Supabase
    const { data, error } = await supabase.rpc(
      'verify_warden_login',
      {
        p_username: username.trim(),
        p_password: password
      }
    );

if (error) {
    console.error('WARDEN LOGIN DATABASE ERROR:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
    });

    return res.status(500).json({
        success: false,
        message: 'Authentication service error.',
        debug: process.env.NODE_ENV !== 'production'
            ? {
                message: error.message,
                details: error.details,
                hint: error.hint,
                code: error.code
            }
            : undefined
    });
}
    // Invalid credentials
    if (!data || data.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.'
      });
    }

    // Successful login
    const warden = data[0];

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      warden: {
        warden_id: warden.warden_id,
        username: warden.username,
        warden_name: warden.warden_name
      }
    });

  } catch (error) {
    console.error('Warden login server error:', error);

    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
});

export default router;
