import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Mail, ShieldAlert } from 'lucide-react';
import { Button, Card, GoogleIcon, Modal, Skeleton } from '../components/ui';
import { takeAuthIntent, useAuth } from '../context/AuthContext';

export default function StudentLogin() {
  const navigate = useNavigate();
  const { authStatus, authError, email, signInWithGoogle, signOut } = useAuth();

  const [googleLoading, setGoogleLoading] = useState('');
  const [googleError, setGoogleError] = useState('');
  const [showRegisterPrompt, setShowRegisterPrompt] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const onAuthScreen = authStatus === 'unauthenticated' || authStatus === 'unregistered';

  // Google verified the Gmail but the student database has no record for it.
  // "Create account" continues to the signup form with the verified Gmail
  // already locked in; "Continue with Google" offers the register-first popup.
  useEffect(() => {
    if (authStatus === 'student' || authStatus === 'unauthorized') {
      // A signed-in or rejected session ends the round-trip, so a pending
      // intent must not leak into the next Gmail the student tries.
      takeAuthIntent();
      setShowRegisterPrompt(false);
      return;
    }

    if (authStatus !== 'unregistered') {
      setShowRegisterPrompt(false);
      return;
    }

    if (takeAuthIntent() === 'create') {
      navigate('/onboarding', { replace: true });
      return;
    }

    setShowRegisterPrompt(true);
  }, [authStatus, navigate]);

  const handleGoogle = async (intent) => {
    setGoogleError('');
    setGoogleLoading(intent);

    const result = await signInWithGoogle(intent);

    if (!result.ok) {
      setGoogleLoading('');
      setGoogleError(
        result.message || 'Google sign-in could not start. Check your connection and try again.',
      );
    }
  };

  const handleUseAnotherGmail = async () => {
    setSigningOut(true);
    setShowRegisterPrompt(false);
    await signOut();
    setSigningOut(false);
  };

  if (authStatus === 'student') {
    return <Navigate to="/student" replace />;
  }

  return (
    <div className="login">
      <style href="student-login" precedence="default">{STYLES}</style>
      <header className="login__bar">
        <Link className="login__brand" to="/" aria-label="GCOEARA Hostel Outpass home">
          <img src="/clg_logo.jpg" alt="" width="40" height="40" />
          <span className="login__brand-text">
            <span className="login__brand-overline">GCOEARA</span>
            <span className="login__brand-name">Hostel Outpass</span>
          </span>
        </Link>
        <Link className="login__home" to="/">
          <ArrowLeft size={18} aria-hidden="true" />
          Home
        </Link>
      </header>

      <main className="login__main">
        <Card variant="glass" className="login__card">
          {authStatus === 'loading' && (
            <div className="login__load" role="status" aria-live="polite">
              <span className="sr-only">Checking your hostel record…</span>
              <Skeleton width={56} height={56} radius="var(--radius-tile)" />
              <Skeleton width="60%" height={24} radius="var(--radius-chip)" />
              <Skeleton width="94%" height={14} />
              <Skeleton width="80%" height={14} />
              <Skeleton height={52} radius="var(--radius-full)" style={{ marginTop: 'var(--space-2)' }} />
            </div>
          )}

          {onAuthScreen && (
            <>
              <img
                className="login__crest"
                src="/clg_logo.jpg"
                alt="Government College of Engineering and Research, Avasari crest"
                width="56"
                height="56"
              />

              <div className="login__head">
                <h1 className="login__title">Student Hostel Portal</h1>
                <p className="login__sub">
                  Sign in with your Gmail to manage your hostel outpass.
                </p>
              </div>

              {googleError && (
                <div className="login__alert" role="alert">
                  <ShieldAlert size={18} aria-hidden="true" />
                  <p>{googleError}</p>
                </div>
              )}

              <Button
                size="lg"
                variant="google"
                fullWidth
                loading={googleLoading === 'signin'}
                disabled={Boolean(googleLoading)}
                onClick={() => handleGoogle('signin')}
              >
                <span className="login__btn">
                  {googleLoading !== 'signin' && <GoogleIcon size={20} />}
                  Continue with Google
                </span>
              </Button>

              <div className="login__create">
                <span className="login__create-copy">New here?</span>
                <Button
                  size="md"
                  variant="secondary"
                  fullWidth
                  loading={googleLoading === 'create'}
                  disabled={Boolean(googleLoading)}
                  onClick={() => handleGoogle('create')}
                >
                  <span className="login__btn">
                    {googleLoading !== 'create' && <GoogleIcon size={18} />}
                    Create account with Google
                  </span>
                </Button>
              </div>
            </>
          )}

          {authStatus === 'unauthorized' && (
            <>
              <span className="login__tile login__tile--danger" aria-hidden="true">
                <ShieldAlert size={24} />
              </span>

              <div className="login__head">
                <p className="login__eyebrow t-overline">Access restricted</p>
                <h1 className="login__title">This Gmail cannot enter the portal</h1>
                <p className="login__sub">
                  {authError ||
                    'This account is not linked to an active hostel record. Only resident students on the roster are allowed in.'}
                </p>
              </div>

              {email && (
                <p className="login__account">
                  <Mail size={15} aria-hidden="true" />
                  <span>{email}</span>
                </p>
              )}

              <Button size="lg" fullWidth onClick={signOut}>
                <span className="login__btn">
                  <LogOut size={18} aria-hidden="true" />
                  Sign Out &amp; Use Another Gmail
                </span>
              </Button>

              <p className="login__aside">
                If you are a resident and this message is wrong, contact the hostel office so your
                record can be updated.
              </p>
            </>
          )}
        </Card>
      </main>

      {/* Verified Gmail without a student record: a decision the student must
          make, so the prompt has no close button and cannot be dismissed by
          tapping the backdrop. */}
      <Modal
        open={showRegisterPrompt}
        onClose={() => setShowRegisterPrompt(false)}
        dismissible={false}
        size="sm"
        variant="glass"
        title="Gmail not registered"
      >
        <div className="login__prompt">
          <span className="login__prompt-tile" aria-hidden="true">
            <Mail size={22} />
          </span>

          <p className="login__prompt-text">
            This Gmail is not registered yet. Please register first to create your hostel
            account.
          </p>

          {email && <p className="login__prompt-account">{email}</p>}

          <div className="login__prompt-actions">
            <Button size="lg" fullWidth onClick={() => navigate('/onboarding')}>
              Register Now
            </Button>

            <Button
              size="lg"
              variant="glass"
              fullWidth
              loading={signingOut}
              onClick={handleUseAnotherGmail}
            >
              Use another Gmail
            </Button>
          </div>
        </div>
      </Modal>

      <footer className="login__footer">
        Government College of Engineering &amp; Research, Avasari (Khurd)
      </footer>
    </div>
  );
}

const STYLES = `/* =============================================================================
   StudentLogin.jsx — one Google action, two intents
   Institutional campus backdrop from LandingPage.jsx, with one elevated card.
   Every colour, type, spacing, radius and motion value comes from tokens.css.
   ========================================================================== */

.login {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr auto;
  gap: var(--space-6);
  min-height: 100vh;
  min-height: 100svh;
  padding: var(--space-5);
  overflow-x: clip;
  background-color: var(--hero-ink);
  background-image:
    linear-gradient(
      100deg,
      var(--hero-veil-strong) 0%,
      var(--hero-veil-mid) 52%,
      var(--hero-veil-soft) 100%
    ),
    url('/GOV.webp');
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  color: var(--hero-on-dark);
}

.login::before {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--glow-brand);
  opacity: 0.7;
  pointer-events: none;
}

/* -----------------------------------------------------------------------------
   Brand bar
   -------------------------------------------------------------------------- */
.login__bar {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
}

.login__brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 48px;
  color: var(--hero-on-dark);
  text-decoration: none;
}

.login__brand img {
  width: 40px;
  height: 40px;
  object-fit: contain;
  background: var(--hero-on-dark);
  border-radius: var(--radius-chip);
  box-shadow: var(--shadow-soft);
}

.login__brand-text {
  display: grid;
  gap: 1px;
}

.login__brand-overline {
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-overline);
  font-weight: var(--weight-overline);
  letter-spacing: var(--tracking-overline);
  line-height: 1.1;
}

.login__brand-name {
  color: var(--hero-on-dark);
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.2px;
  line-height: 1.15;
}

.login__home {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 48px;
  padding: 0 var(--space-4);
  background-color: color-mix(in srgb, var(--hero-ink) 42%, transparent);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular-strong);
  border-radius: var(--radius-full);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--hero-on-dark-muted);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  text-decoration: none;
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  transition:
    color var(--motion-fade) var(--ease-out),
    background-color var(--motion-fade) var(--ease-out),
    border-color var(--motion-fade) var(--ease-out);
}

.login__home:hover {
  background-color: color-mix(in srgb, var(--hero-ink) 30%, transparent);
  border-color: var(--hero-on-dark-subtle);
  color: var(--hero-on-dark);
}

.login a:focus-visible {
  outline-color: var(--hero-on-dark);
}

/* -----------------------------------------------------------------------------
   The card
   -------------------------------------------------------------------------- */
.login__main {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: 0;
}

.login__card {
  position: relative;
  display: grid;
  gap: var(--space-5);
  width: 100%;
  max-width: 440px;
  min-width: 0;
  padding: var(--space-7);
  overflow: hidden;
  color: var(--text);
  animation: login-rise 550ms var(--ease-out) both;
}

.login__card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background-image: var(--gradient-sync);
}

.login__card a {
  color: var(--accent-text);
}

.login__crest {
  width: 56px;
  height: 56px;
  padding: var(--space-1);
  object-fit: contain;
  background: var(--hero-on-dark);
  border-radius: var(--radius-tile);
  box-shadow: var(--shadow-soft), 0 0 0 1px var(--glass-specular);
}

.login__tile {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-tile);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--accent-text);
}

.login__tile--danger {
  background-color: var(--danger-soft);
  color: var(--danger);
}

.login__head {
  display: grid;
  gap: var(--space-2);
}

.login__eyebrow {
  color: var(--accent-text);
}

.login__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: clamp(26px, 6.4vw, 30px);
  font-weight: var(--weight-screen-title);
  letter-spacing: var(--tracking-screen-title);
  line-height: 1.08;
  text-wrap: balance;
}

.login__sub {
  color: var(--text-muted);
  font-size: var(--text-body);
  font-weight: var(--weight-body);
  line-height: 1.55;
  text-wrap: pretty;
}

/* "New here? Create account with Google" ------------------------------------ */
.login__create {
  display: grid;
  gap: var(--space-3);
  justify-items: center;
  padding-top: var(--space-5);
  border-top: 1px solid var(--glass-specular);
}

.login__create-copy {
  color: var(--text-muted);
  font-size: 14px;
  font-weight: var(--weight-caption);
  line-height: 1.4;
  text-align: center;
}

.login__account {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-chip);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  overflow-wrap: anywhere;
}

.login__account svg {
  flex: none;
  color: var(--accent-text);
}

/* "Gmail not registered" popup --------------------------------------------- */
.login__prompt {
  display: grid;
  gap: var(--space-3);
}

.login__prompt-tile {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-tile);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--accent-text);
}

.login__prompt-text {
  color: var(--text);
  font-size: var(--text-body);
  font-weight: 550;
  line-height: 1.55;
}

.login__prompt-account {
  padding: var(--space-2) var(--space-3);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-chip);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.login__prompt-actions {
  display: grid;
  gap: var(--space-3);
  margin-top: var(--space-2);
}

/* Side by side once there is room; stacked thumb-sized buttons on phones. */
@media (min-width: 640px) {
  .login__prompt-actions {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* Banners ------------------------------------------------------------------ */
.login__alert {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background: var(--danger-soft);
  border: 1px solid color-mix(in srgb, var(--danger) 32%, transparent);
  border-radius: var(--radius-tile);
  color: var(--text);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
}

.login__alert svg {
  flex: none;
  margin-top: 1px;
  color: var(--danger);
}

/* Buttons with an icon inside the label span ------------------------------- */
.login__btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.login__aside {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.55;
}

.login__load {
  display: grid;
  gap: var(--space-4);
}

/* -----------------------------------------------------------------------------
   Footer + motion
   -------------------------------------------------------------------------- */
.login__footer {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
  text-align: center;
}

@keyframes login-rise {
  from {
    opacity: 0;
    transform: translate3d(0, 16px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

/* -----------------------------------------------------------------------------
   Responsive
   -------------------------------------------------------------------------- */
@media (max-width: 780px) {
  .login {
    background-image:
      linear-gradient(
        180deg,
        var(--hero-veil-strong) 0%,
        var(--hero-veil-strong) 46%,
        var(--hero-veil-mid) 100%
      ),
      url('/GOV.webp');
  }
}

@media (max-width: 560px) {
  .login {
    gap: var(--space-4);
    padding: var(--space-4);
  }

  .login__brand-overline {
    display: none;
  }

  .login__brand-name {
    font-size: 15px;
  }

  .login__card {
    padding: var(--space-5);
  }

  .login__home {
    padding: 0 var(--space-3);
  }
}

@media (max-width: 400px) {
  .login__card {
    padding: var(--space-4);
    border-radius: var(--radius-card);
  }

  .login__create {
    gap: var(--space-2);
  }
}

@media (prefers-reduced-motion: reduce) {
  .login__card {
    animation: none;
  }
}
`;
