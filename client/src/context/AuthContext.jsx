import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

// Local dev uses relative /api paths so the Vite proxy serves them; LAN and
// mobile browsers then never need to reach the API host directly.
const API_BASE = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const AuthContext = createContext(null);

// Which button sent the student to Google. It survives the OAuth round-trip in
// sessionStorage, so /login can tell "Sign In" (popup when the Gmail is new)
// from "Create Account" (go straight to the signup form).
export const AUTH_INTENT_KEY = 'gcoeara-auth-intent';

export function takeAuthIntent() {
  try {
    const intent = sessionStorage.getItem(AUTH_INTENT_KEY);
    sessionStorage.removeItem(AUTH_INTENT_KEY);
    return intent === 'create' ? 'create' : 'signin';
  } catch {
    return 'signin';
  }
}

function clearAuthIntent() {
  try {
    sessionStorage.removeItem(AUTH_INTENT_KEY);
  } catch {
    /* storage can be unavailable in private mode; nothing to clear */
  }
}

const NETWORK_MESSAGE =
  'We could not reach the hostel server. Check your connection, then try again.';
const SESSION_MESSAGE = 'Your Google session expired. Sign in again to continue.';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  // loading | unauthenticated | unregistered | student | unauthorized
  const [authStatus, setAuthStatus] = useState('loading');
  const [profile, setProfile] = useState(null);
  const [isProfileComplete, setIsProfileComplete] = useState(false);
  const [accountEmail, setAccountEmail] = useState('');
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
        setIsProfileComplete(false);
        setAccountEmail('');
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

      const tokenEmail = (nextSession?.user?.email ?? '').toLowerCase();

      if (response.ok) {
        // The Google account verified, but it has no student record yet.
        if (body.exists === false) {
          setProfile(null);
          setIsProfileComplete(false);
          setAccountEmail((body.email || tokenEmail).toLowerCase());
          setAuthError('');
          setAuthStatus('unregistered');
          return;
        }

        if (body.role && body.role !== 'student') {
          setProfile(null);
          setIsProfileComplete(false);
          setAuthError('This account does not have student access.');
          setAuthStatus('unauthorized');
          return;
        }

        setProfile(body.profile ?? body.data ?? null);
        setIsProfileComplete(body.isProfileComplete === true);
        setAccountEmail((body.profile?.email || tokenEmail).toLowerCase());
        setAuthStatus('student');
        return;
      }

      if (response.status === 401) {
        verifiedTokenRef.current = '';
        await supabase.auth.signOut();
        setProfile(null);
        setIsProfileComplete(false);
        setAccountEmail('');
        setAuthStatus('unauthenticated');
        return;
      }

      setProfile(null);
      setIsProfileComplete(false);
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
      setIsProfileComplete(false);
      setAuthError(NETWORK_MESSAGE);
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
        setIsProfileComplete(false);
        setAccountEmail('');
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

  const signInWithGoogle = useCallback(async (intent = 'signin') => {
    try {
      sessionStorage.setItem(AUTH_INTENT_KEY, intent === 'create' ? 'create' : 'signin');
    } catch {
      /* the popup falls back to the sign-in behaviour if storage is blocked */
    }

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

  // Step 1 of signup: only full_name, department and student_phone are accepted,
  // and the server takes the email from the verified token — never from the body.
  const registerStudent = useCallback(
    async ({ full_name, department, student_phone }) => {
      const token = session?.access_token;

      if (!token) return { ok: false, code: 'NO_SESSION', message: SESSION_MESSAGE };

      try {
        const response = await fetch(`${API_BASE}/api/student/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ full_name, department, student_phone }),
        });
        const body = await response.json().catch(() => ({}));

        if (response.ok) {
          const nextProfile = body.profile ?? body.data ?? null;
          setProfile(nextProfile);
          setIsProfileComplete(body.isProfileComplete === true);
          setAccountEmail((nextProfile?.email || accountEmail).toLowerCase());
          setAuthError('');
          setAuthStatus('student');
          return { ok: true, profile: nextProfile, isProfileComplete: body.isProfileComplete === true };
        }

        return {
          ok: false,
          status: response.status,
          code: body.code || body.error || 'REGISTER_FAILED',
          fields: body.fields ?? {},
          message: body.message || 'We could not create your student record. Try again.',
        };
      } catch {
        return { ok: false, code: 'NETWORK', message: NETWORK_MESSAGE };
      }
    },
    [session, accountEmail],
  );

  // Step 2: save any subset of the profile fields. The server merges the row
  // and answers whether the four completion fields are now all filled.
  const updateProfile = useCallback(
    async (patch) => {
      const token = session?.access_token;

      if (!token) return { ok: false, code: 'NO_SESSION', message: SESSION_MESSAGE };

      try {
        const response = await fetch(`${API_BASE}/api/student/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(patch),
        });
        const body = await response.json().catch(() => ({}));

        if (response.ok) {
          const nextProfile = body.profile ?? body.data ?? null;
          setProfile(nextProfile);
          setIsProfileComplete(body.isProfileComplete === true);
          return { ok: true, profile: nextProfile, isProfileComplete: body.isProfileComplete === true };
        }

        if (response.status === 401) {
          await supabase.auth.signOut().catch(() => {});
          return { ok: false, code: 'NO_SESSION', message: SESSION_MESSAGE };
        }

        return {
          ok: false,
          status: response.status,
          code: body.code || body.error || 'PROFILE_SAVE_FAILED',
          fields: body.fields ?? {},
          message: body.message || 'We could not save your profile. Try again.',
        };
      } catch {
        return { ok: false, code: 'NETWORK', message: NETWORK_MESSAGE };
      }
    },
    [session],
  );

  // Profile photo: the browser sends a compressed JPEG data URL, the server
  // stores it and answers the row with a fresh resolved_photo_url.
  const updatePhoto = useCallback(
    async (photoDataUrl) => {
      const token = session?.access_token;

      if (!token) return { ok: false, code: 'NO_SESSION', message: SESSION_MESSAGE };

      try {
        const response = await fetch(`${API_BASE}/api/student/photo`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ photo_url: photoDataUrl }),
        });
        const body = await response.json().catch(() => ({}));

        if (response.ok) {
          const nextProfile = body.profile ?? body.data ?? null;
          if (nextProfile) setProfile(nextProfile);
          if (typeof body.isProfileComplete === 'boolean') {
            setIsProfileComplete(body.isProfileComplete);
          }
          return {
            ok: true,
            note: body.note || '',
            storage: body.storage || '',
            profile: nextProfile,
          };
        }

        if (response.status === 401) {
          await supabase.auth.signOut().catch(() => {});
          return { ok: false, code: 'NO_SESSION', message: SESSION_MESSAGE };
        }

        return {
          ok: false,
          status: response.status,
          code: body.code || body.error || 'PHOTO_SAVE_FAILED',
          fields: body.fields ?? {},
          message:
            body.fields?.photo_url ||
            body.message ||
            'We could not save your photo. Try again.',
        };
      } catch {
        return { ok: false, code: 'NETWORK', message: NETWORK_MESSAGE };
      }
    },
    [session],
  );

  // Inline roll-number availability check for the Profile form. The save request
  // still validates it on the server, so this only exists to show the message
  // before the student presses Save.
  const checkRollNumber = useCallback(
    async (rollNo) => {
      const token = session?.access_token;

      if (!token) return null;

      try {
        const response = await fetch(
          `${API_BASE}/api/student/roll-no-available?roll_no=${encodeURIComponent(rollNo)}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        const body = await response.json().catch(() => ({}));

        return typeof body.available === 'boolean' ? body.available : null;
      } catch {
        return null;
      }
    },
    [session],
  );

  const signOut = useCallback(async () => {
    requestRef.current += 1;
    verifiedTokenRef.current = '';
    clearAuthIntent();
    setProfile(null);
    setIsProfileComplete(false);
    setAccountEmail('');
    setAuthError('');
    setAuthStatus('unauthenticated');
    setSession(null);
    // `local` removes the stored session before the network call, so signing
    // out still works when the auth server is unreachable (offline, shared
    // device). The request only revokes the refresh token on the server.
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      authStatus,
      profile,
      isProfileComplete,
      authError,
      email: accountEmail || session?.user?.email || '',
      accessToken: session?.access_token ?? '',
      signInWithGoogle,
      registerStudent,
      updateProfile,
      updatePhoto,
      checkRollNumber,
      signOut,
    }),
    [
      authStatus,
      profile,
      isProfileComplete,
      authError,
      accountEmail,
      session,
      signInWithGoogle,
      registerStudent,
      updateProfile,
      updatePhoto,
      checkRollNumber,
      signOut,
    ],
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
