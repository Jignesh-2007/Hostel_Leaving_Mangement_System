import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FingerprintPattern,
  Info,
  LockKeyhole,
  LogIn,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { Button, Card, Input, Skeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = { roll_no: '', student_phone: '', leaving_form_card_no: '' };

export default function StudentLogin() {
  const navigate = useNavigate();
  const { authStatus, authError, email, claimStudent, signInWithGoogle, signOut } = useAuth();

  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorTick, setErrorTick] = useState(0);
  const alertRef = useRef(null);

  // Move focus to the error summary after a failed submit (WCAG error-summary pattern).
  useEffect(() => {
    if (errorTick > 0) alertRef.current?.focus();
  }, [errorTick]);

  const showFormError = (message) => {
    setFormError(message);
    setErrorTick((tick) => tick + 1);
  };

  const updateField = (name, value) => {
    setForm((previous) => ({ ...previous, [name]: value }));
    setFieldErrors((previous) => {
      if (!previous[name]) return previous;
      const next = { ...previous };
      delete next[name];
      return next;
    });
    setFormError('');
  };

  const handleGoogle = async () => {
    setGoogleError('');
    setNotice('');
    setGoogleLoading(true);
    const result = await signInWithGoogle();
    if (!result.ok) {
      setGoogleLoading(false);
      setGoogleError(
        result.message || 'Google sign-in could not start. Check your connection and try again.',
      );
    }
  };

  const handleClaim = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const rollNo = form.roll_no.trim();
    const phone = form.student_phone.replace(/\D/g, '');
    const cardNo = form.leaving_form_card_no.trim();
    const nextErrors = {};

    if (rollNo.length !== 8) {
      nextErrors.roll_no = 'Enter the 8-digit roll number from your college ID.';
    }
    if (!phone && !cardNo) {
      nextErrors.student_phone = 'Enter the mobile number registered with the hostel.';
      nextErrors.leaving_form_card_no = 'Or enter the leaving form card number.';
    } else if (phone && phone.length !== 10) {
      nextErrors.student_phone = 'Enter the 10-digit mobile number.';
    }

    setFieldErrors(nextErrors);
    setFormError('');

    if (Object.keys(nextErrors).length > 0) {
      showFormError('Check the highlighted fields and try again.');
      return;
    }

    setSubmitting(true);
    const result = await claimStudent({
      roll_no: rollNo,
      student_phone: phone || undefined,
      leaving_form_card_no: cardNo || undefined,
    });
    setSubmitting(false);

    if (result.ok) {
      navigate('/student', { replace: true });
      return;
    }

    const mustSignOut = [
      'ALREADY_CLAIMED',
      'EMAIL_IN_USE',
      'RATE_LIMITED',
      'ACCOUNT_INACTIVE',
      'NO_SESSION',
    ].includes(result.code);

    if (mustSignOut) {
      setNotice(result.message);
      await signOut();
      return;
    }

    showFormError(result.message);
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
          <ArrowLeft size={16} aria-hidden="true" />
          Home
        </Link>
      </header>

      <main className="login__main">
        <Card variant="elevated" className="login__card">
          {authStatus === 'loading' && (
            <div className="login__load" role="status" aria-live="polite">
              <span className="sr-only">Checking your hostel record…</span>
              <Skeleton width={56} height={56} radius="var(--radius-tile)" />
              <Skeleton width="60%" height={24} radius="var(--radius-chip)" />
              <Skeleton width="94%" height={14} />
              <Skeleton width="80%" height={14} />
              <Skeleton height={48} radius="var(--radius-full)" style={{ marginTop: 'var(--space-3)' }} />
            </div>
          )}

          {authStatus === 'unauthenticated' && (
            <>
              <img
                className="login__crest"
                src="/clg_logo.jpg"
                alt="Government College of Engineering and Research, Avasari crest"
                width="56"
                height="56"
              />

              <div className="login__head">
                <p className="login__eyebrow t-overline">Student sign in</p>
                <h1 className="login__title">Student Hostel Portal</h1>
                <p className="login__sub">
                  Sign in once with your college Gmail. We match it to the hostel roster, so there
                  is no password to remember.
                </p>
              </div>

              {notice && (
                <div className="login__notice" role="status">
                  <Info size={18} aria-hidden="true" />
                  <p>{notice}</p>
                </div>
              )}

              {googleError && (
                <div className="login__alert" role="alert">
                  <ShieldAlert size={18} aria-hidden="true" />
                  <p>{googleError}</p>
                </div>
              )}

              <Button size="lg" fullWidth loading={googleLoading} onClick={handleGoogle}>
                <span className="login__btn">
                  {!googleLoading && <LogIn size={19} aria-hidden="true" />}
                  Continue with Google
                </span>
              </Button>

              <p className="login__note">
                <ShieldCheck size={16} aria-hidden="true" />
                Only students on the official hostel roster can enter.
              </p>

              <ul className="login__trust" aria-label="How sign in works">
                <li>
                  <FingerprintPattern size={16} aria-hidden="true" />
                  One tap, no password
                </li>
                <li>
                  <Smartphone size={16} aria-hidden="true" />
                  Built for your phone
                </li>
              </ul>

              <p className="login__aside">
                Changed or shared Gmail? You will verify your hostel record once after signing in.
              </p>
            </>
          )}

          {authStatus === 'unclaimed' && (
            <>
              <span className="login__tile" aria-hidden="true">
                <LockKeyhole size={24} />
              </span>

              <div className="login__head">
                <p className="login__eyebrow t-overline">One-time verification</p>
                <h1 className="login__title">Verify Your Hostel Record</h1>
                <p className="login__sub">
                  This Gmail is not on the hostel roster yet. Confirm your details once to link it
                  to your room and leave record.
                </p>
              </div>

              {email && (
                <p className="login__account">
                  <Mail size={15} aria-hidden="true" />
                  <span>{email}</span>
                </p>
              )}

              <form className="login__form" onSubmit={handleClaim} noValidate>
                {formError && (
                  <div className="login__alert" ref={alertRef} tabIndex={-1} role="alert">
                    <ShieldAlert size={18} aria-hidden="true" />
                    <p>{formError}</p>
                  </div>
                )}

                <Input
                  label="Roll number"
                  name="roll_no"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={8}
                  placeholder="23121042"
                  hint="The 8-digit number on your college ID."
                  value={form.roll_no}
                  onChange={(event) =>
                    updateField('roll_no', event.target.value.replace(/\D/g, '').slice(0, 8))
                  }
                  error={fieldErrors.roll_no}
                />

                <p className="login__divider">
                  <span>then either one of these</span>
                </p>

                <Input
                  label="Registered student mobile"
                  name="student_phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={10}
                  placeholder="9876543210"
                  hint="The 10-digit number registered with the hostel."
                  value={form.student_phone}
                  onChange={(event) =>
                    updateField('student_phone', event.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  error={fieldErrors.student_phone}
                />

                <Input
                  label="Leaving form card number"
                  name="leaving_form_card_no"
                  autoComplete="off"
                  placeholder="LF-2026-0142"
                  hint="As printed on your leaving form card."
                  value={form.leaving_form_card_no}
                  onChange={(event) => updateField('leaving_form_card_no', event.target.value)}
                  error={fieldErrors.leaving_form_card_no}
                />

                <Button type="submit" size="lg" fullWidth loading={submitting}>
                  Verify &amp; Continue
                </Button>
              </form>

              <Button variant="ghost" fullWidth onClick={signOut} disabled={submitting}>
                <span className="login__btn">
                  <LogOut size={17} aria-hidden="true" />
                  Use another Gmail
                </span>
              </Button>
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

      <footer className="login__footer">
        <p>Government College of Engineering &amp; Research, Avasari (Khurd)</p>
      </footer>
    </div>
  );
}

const STYLES = `/* =============================================================================
   StudentLogin.jsx — Stage 5.2
   Institutional campus backdrop from LandingPage.jsx, with one elevated card
   that moves through three states: sign in, verify record, access restricted.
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
  border: 1px solid var(--hero-hairline-strong);
  border-radius: var(--radius-full);
  color: var(--hero-on-dark-muted);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  text-decoration: none;
  transition:
    color var(--motion-fade) var(--ease-out),
    background-color var(--motion-fade) var(--ease-out),
    border-color var(--motion-fade) var(--ease-out);
}

.login__home:hover {
  background: var(--hero-hairline);
  border-color: var(--hero-on-dark-muted);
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
  max-width: 460px;
  min-width: 0;
  padding: calc(var(--space-6) * 1.2);
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card-lg);
  box-shadow: var(--shadow-lifted);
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
  box-shadow: var(--shadow-soft);
}

.login__tile {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: var(--radius-tile);
  background: var(--accent-soft);
  color: var(--accent-text);
}

.login__tile--danger {
  background: var(--danger-soft);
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
  font-size: clamp(26px, 5.4vw, 32px);
  font-weight: var(--weight-screen-title);
  letter-spacing: var(--tracking-screen-title);
  line-height: 1.08;
  text-wrap: balance;
}

.login__sub {
  color: var(--text-muted);
  font-size: 15px;
  line-height: 1.6;
}

.login__account {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  background: var(--bg-deep);
  border: 1px solid var(--line);
  border-radius: var(--radius-chip);
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  overflow-wrap: anywhere;
}

.login__account svg {
  flex: none;
  color: var(--accent-text);
}

/* Banners ------------------------------------------------------------------ */
.login__notice,
.login__alert {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-tile);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
}

.login__notice {
  background: var(--accent-soft);
  border: 1px solid color-mix(in srgb, var(--accent-a) 26%, transparent);
  color: var(--text);
}

.login__alert {
  background: var(--danger-soft);
  border: 1px solid color-mix(in srgb, var(--danger) 32%, transparent);
  color: var(--text);
}

.login__notice svg {
  color: var(--accent-text);
}

.login__alert svg {
  color: var(--danger);
}

.login__notice svg,
.login__alert svg {
  flex: none;
  margin-top: 1px;
}

.login__alert:focus-visible {
  outline: 2px solid var(--danger);
  outline-offset: 2px;
}

/* Buttons with an icon inside the label span ------------------------------- */
.login__btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

/* Notes -------------------------------------------------------------------- */
.login__note {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
}

.login__note svg {
  flex: none;
  margin-top: 1px;
  color: var(--success);
}

.login__trust {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  margin: 0;
  padding: var(--space-3) 0 0;
  border-top: 1px dashed var(--line);
  list-style: none;
}

.login__trust li {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
}

.login__trust svg {
  color: var(--accent-text);
}

.login__aside {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.55;
}

/* Form --------------------------------------------------------------------- */
.login__form {
  display: grid;
  gap: var(--space-4);
}

.login__divider {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
}

.login__divider::before,
.login__divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--line);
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
  display: grid;
  justify-items: center;
  gap: var(--space-3);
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
}

@media (prefers-reduced-motion: reduce) {
  .login__card {
    animation: none;
  }
}
`;
