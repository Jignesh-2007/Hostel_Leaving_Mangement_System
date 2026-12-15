import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Button, Card, Input, Select, Skeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { DEPARTMENTS } from '../lib/studentOptions';

const EMPTY_FORM = { full_name: '', department: '', student_phone: '' };

const NAME_PATTERN = /^[A-Za-z][A-Za-z .'-]*$/;
const MOBILE_PATTERN = /^\d{10}$/;

export default function Onboarding() {
  const navigate = useNavigate();
  const { authStatus, authError, email, registerStudent, signOut } = useAuth();

  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorTick, setErrorTick] = useState(0);
  const alertRef = useRef(null);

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

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const fullName = form.full_name.trim().replace(/\s+/g, ' ');
    const nextErrors = {};

    if (fullName.length < 2 || fullName.length > 80 || !NAME_PATTERN.test(fullName)) {
      nextErrors.full_name = 'Enter your full name as printed on your college ID.';
    }
    if (!DEPARTMENTS.includes(form.department)) {
      nextErrors.department = 'Choose your department.';
    }
    if (!MOBILE_PATTERN.test(form.student_phone)) {
      nextErrors.student_phone = 'Enter the 10-digit phone number.';
    }

    setFieldErrors(nextErrors);
    setFormError('');

    if (Object.keys(nextErrors).length > 0) {
      showFormError('Check the highlighted fields and try again.');
      return;
    }

    setSubmitting(true);
    const result = await registerStudent({
      full_name: fullName,
      department: form.department,
      student_phone: form.student_phone,
    });
    setSubmitting(false);

    if (result.ok) {
      navigate('/student', { replace: true });
      return;
    }

    if (result.fields && Object.keys(result.fields).length > 0) {
      setFieldErrors(result.fields);
    }

    showFormError(result.message);
  };

  if (authStatus === 'student') return <Navigate to="/student" replace />;
  if (authStatus === 'unauthenticated') return <Navigate to="/login" replace />;

  return (
    <div className="onb">
      <style href="onboarding" precedence="default">{STYLES}</style>

      <header className="onb__bar">
        <Link className="onb__brand" to="/" aria-label="GCOEARA Hostel Outpass home">
          <img src="/clg_logo.jpg" alt="" width="40" height="40" />
          <span className="onb__brand-text">
            <span className="onb__brand-overline">GCOEARA</span>
            <span className="onb__brand-name">Hostel Outpass</span>
          </span>
        </Link>
        <span className="onb__step">Step 1 of 2</span>
      </header>

      <main className="onb__main">
        <Card variant="glass" className="onb__card">
          {authStatus === 'loading' && (
            <div className="onb__load" role="status" aria-live="polite">
              <span className="sr-only">Checking your Google account…</span>
              <Skeleton width={56} height={56} radius="var(--radius-tile)" />
              <Skeleton width="62%" height={24} radius="var(--radius-chip)" />
              <Skeleton height={54} radius="var(--radius-tile)" />
              <Skeleton height={54} radius="var(--radius-tile)" />
              <Skeleton height={54} radius="var(--radius-tile)" />
              <Skeleton height={48} radius="var(--radius-full)" />
            </div>
          )}

          {authStatus === 'unauthorized' && (
            <>
              <span className="onb__tile onb__tile--danger" aria-hidden="true">
                <ShieldAlert size={24} />
              </span>
              <div className="onb__head">
                <p className="onb__eyebrow t-overline">Access restricted</p>
                <h1 className="onb__title">We cannot start your account</h1>
                <p className="onb__sub">
                  {authError ||
                    'This Google account could not be verified. Sign out and try another Gmail.'}
                </p>
              </div>
              <Button size="lg" fullWidth onClick={signOut}>
                Sign Out &amp; Use Another Gmail
              </Button>
            </>
          )}

          {authStatus === 'unregistered' && (
            <>
              <img
                className="onb__crest"
                src="/clg_logo.jpg"
                alt="Government College of Engineering and Research, Avasari crest"
                width="56"
                height="56"
              />

              <div className="onb__head">
                <p className="onb__eyebrow t-overline">Create your account</p>
                <h1 className="onb__title">Set up your hostel account</h1>
                <p className="onb__sub">
                  Three details and you are in. Your roll number, hostel details and parent contacts
                  are added next, on your Profile page.
                </p>
              </div>

              <Input
                label="Gmail (verified with Google)"
                name="email"
                type="email"
                value={email}
                readOnly
                className="onb__locked"
                hint="Locked to your Google account — your hostel record uses this address."
              />

              <form className="onb__form" onSubmit={handleSubmit} noValidate>
                {formError && (
                  <div className="onb__alert" ref={alertRef} tabIndex={-1} role="alert">
                    <ShieldAlert size={18} aria-hidden="true" />
                    <p>{formError}</p>
                  </div>
                )}

                <Input
                  label="Full name"
                  name="full_name"
                  autoComplete="name"
                  placeholder="Aditi Sunil Kulkarni"
                  hint="As printed on your college ID."
                  value={form.full_name}
                  onChange={(event) => updateField('full_name', event.target.value)}
                  error={fieldErrors.full_name}
                />

                <Select
                  label="Department"
                  name="department"
                  placeholder="Choose your department"
                  value={form.department}
                  onChange={(event) => updateField('department', event.target.value)}
                  error={fieldErrors.department}
                >
                  {DEPARTMENTS.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </Select>

                <Input
                  label="Mobile number"
                  name="student_phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={10}
                  placeholder="9876543210"
                  hint="The 10-digit number you use for hostel contact."
                  value={form.student_phone}
                  onChange={(event) =>
                    updateField('student_phone', event.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  error={fieldErrors.student_phone}
                />

                <Button type="submit" size="lg" fullWidth loading={submitting}>
                  Create Account
                </Button>
              </form>

              <Button variant="glass" fullWidth onClick={signOut} disabled={submitting}>
                Use another Gmail
              </Button>
            </>
          )}
        </Card>
      </main>

      <footer className="onb__footer">
        <Link className="onb__back" to="/login">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to sign in
        </Link>
        <p>Government College of Engineering &amp; Research, Avasari (Khurd)</p>
      </footer>
    </div>
  );
}

const STYLES = `
.onb {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr auto;
  gap: var(--space-6);
  min-height: 100vh;
  min-height: 100svh;
  padding: var(--space-5);
  overflow-x: clip;
  background: var(--bg);
  color: var(--text);
}

.onb::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      circle at 12% -10%,
      color-mix(in srgb, var(--accent-b-400) 26%, transparent) 0%,
      transparent 58%
    ),
    radial-gradient(
      circle at 92% 6%,
      color-mix(in srgb, var(--accent-a-400) 20%, transparent) 0%,
      transparent 52%
    );
  pointer-events: none;
}

/* Brand bar ---------------------------------------------------------------- */
.onb__bar {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  width: 100%;
  max-width: 1040px;
  margin: 0 auto;
}

.onb__brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 48px;
  color: var(--text);
  text-decoration: none;
}

.onb__brand img {
  width: 40px;
  height: 40px;
  object-fit: contain;
  background: var(--hero-on-dark);
  border-radius: var(--radius-chip);
  box-shadow: var(--shadow-soft);
}

.onb__brand-text {
  display: grid;
  gap: 1px;
}

.onb__brand-overline {
  color: var(--text-subtle);
  font-size: var(--text-overline);
  font-weight: var(--weight-overline);
  letter-spacing: var(--tracking-overline);
  line-height: 1.1;
}

.onb__brand-name {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.2px;
  line-height: 1.15;
}

.onb__step {
  padding: var(--space-1) var(--space-3);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: 700;
  white-space: nowrap;
}

/* Card --------------------------------------------------------------------- */
.onb__main {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: 0;
}

.onb__card {
  position: relative;
  display: grid;
  gap: var(--space-5);
  width: 100%;
  max-width: 480px;
  min-width: 0;
  padding: calc(var(--space-6) * 1.1);
  overflow: hidden;
  border-radius: var(--radius-card-lg);
  animation: onb-rise 550ms var(--ease-out) both;
}
.onb__card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background-image: var(--gradient-sync);
}

.onb__crest {
  width: 56px;
  height: 56px;
  padding: var(--space-1);
  object-fit: contain;
  background: var(--hero-on-dark);
  border-radius: var(--radius-tile);
  box-shadow: var(--shadow-soft), 0 0 0 1px var(--glass-specular);
}

.onb__tile {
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

.onb__tile--danger {
  background: var(--danger-soft);
  color: var(--danger);
}

.onb__head {
  display: grid;
  gap: var(--space-2);
}

.onb__eyebrow {
  color: var(--accent-text);
}

.onb__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: clamp(24px, 5vw, 30px);
  font-weight: var(--weight-screen-title);
  letter-spacing: var(--tracking-screen-title);
  line-height: 1.1;
  text-wrap: balance;
}

.onb__sub {
  color: var(--text-muted);
  font-size: 15px;
  line-height: 1.6;
}

/* Read-only Google account field ------------------------------------------ */
.onb__locked .ui-input {
  background: var(--bg-deep);
  color: var(--text-muted);
  cursor: default;
}

.onb__locked .ui-input:hover {
  border-color: var(--line);
}

/* Form --------------------------------------------------------------------- */
.onb__form {
  display: grid;
  gap: var(--space-4);
}

.onb__alert {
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

.onb__alert svg {
  flex: none;
  margin-top: 1px;
  color: var(--danger);
}

.onb__alert:focus-visible {
  outline: 2px solid var(--danger);
  outline-offset: 2px;
}

.onb__load {
  display: grid;
  gap: var(--space-4);
}

/* Footer ------------------------------------------------------------------- */
.onb__footer {
  position: relative;
  z-index: 2;
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  width: 100%;
  max-width: 1040px;
  margin: 0 auto;
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
  text-align: center;
}

.onb__back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 48px;
  padding: 0 var(--space-3);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--text-muted);
  font-weight: 600;
  text-decoration: none;
}

.onb__back:hover {
  color: var(--text);
  filter: brightness(1.06);
}

@keyframes onb-rise {
  from {
    opacity: 0;
    transform: translate3d(0, 14px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@media (max-width: 560px) {
  .onb {
    gap: var(--space-4);
    padding: var(--space-4);
  }

  .onb__brand-overline {
    display: none;
  }

  .onb__card {
    padding: var(--space-5);
  }
}

@media (max-width: 400px) {
  .onb__card {
    padding: var(--space-4);
    border-radius: var(--radius-card);
  }
}

@media (prefers-reduced-motion: reduce) {
  .onb__card {
    animation: none;
  }
}
`;
