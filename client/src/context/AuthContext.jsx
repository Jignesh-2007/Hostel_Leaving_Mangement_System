import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const AuthContext = createContext(null);

const CLAIM_MESSAGES = {
  CLAIM_FAILED:
    'Those details do not match the hostel roster. Check your roll number and the phone or card number on your leaving form.',
  ALREADY_CLAIMED: 'This Google account is already linked to a hostel record.',
  EMAIL_IN_USE:
    'This Gmail is already registered to another student. Sign in with the Gmail on your own hostel record.',
  RATE_LIMITED: 'Too many verification attempts. Wait a few minutes, then sign in again.',
  ACCOUNT_INACTIVE:
    'This hostel record is no longer active. Contact the hostel office for help.',
};

function claimFailure(status, code) {
  if (status === 429) {
    return { code: 'RATE_LIMITED', message: CLAIM_MESSAGES.RATE_LIMITED };
  }

  if (status === 403) {
    return { code: 'ACCOUNT_INACTIVE', message: CLAIM_MESSAGES.ACCOUNT_INACTIVE };
  }

  if (CLAIM_MESSAGES[code]) {
    return { code, message: CLAIM_MESSAGES[code] };
  }

  return {
    code: code || 'CLAIM_FAILED',
    message: 'We could not verify your hostel record right now. Try again in a moment.',
  };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [authStatus, setAuthStatus] = useState('loading');
  const [profile, setProfile] = useState(null);
  const [authError, setAuthError] = useState('');

  // Guards against duplicate/out-of-order /auth/me calls (StrictMode, token refresh)
  const verifiedTokenRef = useRef('');
  const requestRef = useRef(0);

  const verifySession = useCallback(async (nextSession) => {
    const token = nextSession?.access_token ?? '';

    if (!token || verifiedTokenRef.current === token) {
      if (!token) {
        requestRef.current += 1;
        verifiedTokenRef.current = '';
        setProfile(null);
        setAuthError('');
        setAuthStatus('unauthenticated');
      }
      return;
    }

    verifiedTokenRef.current = token;
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;

    setAuthStatus((previous) => (previous === 'student' ? previous : 'loading'));
    setAuthError('');

    try {
      const response = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await response.json().catch(() => ({}));

      if (requestRef.current !== requestId) return;

      if (response.ok) {
        const nextProfile = body.profile ?? body.data ?? body;

        if (body.role && body.role !== 'student') {
          setProfile(null);
          setAuthError('This account does not have student access.');
          setAuthStatus('unauthorized');
          return;
        }

        setProfile(nextProfile);
        setAuthStatus('student');
        return;
      }

      if (response.status === 404 && body.error === 'UNCLAIMED') {
        setProfile(null);
        setAuthStatus('unclaimed');
        return;
      }

      if (response.status === 401) {
        verifiedTokenRef.current = '';
        await supabase.auth.signOut();
        setProfile(null);
        setAuthStatus('unauthenticated');
        return;
      }

      setProfile(null);
      setAuthError(
        response.status === 403
          ? 'This account is not active on the hostel roster. Contact the hostel office if your admission is current.'
          : 'We could not verify your hostel record. The portal may be temporarily unavailable.',
      );
      setAuthStatus('unauthorized');
    } catch {
      if (requestRef.current !== requestId) return;
      verifiedTokenRef.current = '';
      setProfile(null);
      setAuthError(
        'We could not reach the hostel server. Check your connection, then try again.',
      );
      setAuthStatus('unauthorized');
    }
  }, []);

  useEffect(() => {
    let active = true;

    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);

      if (event === 'SIGNED_OUT' || !nextSession) {
        requestRef.current += 1;
        verifiedTokenRef.current = '';
        setProfile(null);
        setAuthError('');
        setAuthStatus('unauthenticated');
        return;
      }

      verifySession(nextSession);
    });

    // Catches a session that already exists before this listener attached.
    // verifySession dedupes by token, so the INITIAL_SESSION event is harmless.
    supabase.auth.getSession().then(({ data: sessionData }) => {
      if (!active) return;
      const currentSession = sessionData.session ?? null;
      setSession(currentSession);
      verifySession(currentSession);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [verifySession]);

  const signInWithGoogle = useCallback(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/login`,
        // Shared family devices: always offer the account chooser.
        queryParams: { prompt: 'select_account' },
      },
    });

    return { ok: !error, message: error?.message ?? '' };
  }, []);

  const claimStudent = useCallback(
    async ({ roll_no, student_phone, leaving_form_card_no }) => {
      const token = session?.access_token;

      if (!token) {
        return {
          ok: false,
          code: 'NO_SESSION',
          message: 'Your Google session expired. Sign in again to continue.',
        };
      }

      const payload = { roll_no };
      if (student_phone) payload.student_phone = student_phone;
      if (leaving_form_card_no) payload.leaving_form_card_no = leaving_form_card_no;

      try {
        const response = await fetch(`${API_BASE}/api/auth/claim-student`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        const body = await response.json().catch(() => ({}));

        if (response.ok) {
          const nextProfile = body.profile ?? body.data ?? body;
          setProfile(nextProfile);
          setAuthError('');
          setAuthStatus('student');
          return { ok: true, profile: nextProfile };
        }

        return {
          ok: false,
          status: response.status,
          ...claimFailure(response.status, body.error),
        };
      } catch {
        return {
          ok: false,
          code: 'NETWORK',
          message:
            'We could not reach the hostel server. Check your connection and try again.',
        };
      }
    },
    [session],
  );

  const signOut = useCallback(async () => {
    requestRef.current += 1;
    verifiedTokenRef.current = '';
    setProfile(null);
    setAuthError('');
    setAuthStatus('unauthenticated');
    setSession(null);
    await supabase.auth.signOut().catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      authStatus,
      profile,
      authError,
      email: session?.user?.email ?? '',
      accessToken: session?.access_token ?? '',
      signInWithGoogle,
      claimStudent,
      signOut,
    }),
    [authStatus, profile, authError, session, signInWithGoogle, claimStudent, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
