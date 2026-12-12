import {
  BadgeCheck,
  Clock3,
  FilePlus2,
  Megaphone,
  Phone,
  Plus,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, EmptyState, Skeleton, StatusBadge } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const COUNT_UP_MS = 1100;

/* Counts a stat up once; re-runs when live data arrives from the API */
function useCountUp(target, duration = COUNT_UP_MS) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setCount(target);
      return undefined;
    }

    let frame = 0;
    let startedAt = 0;
    const from = 0;

    const step = (now) => {
      if (!startedAt) startedAt = now;
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      setCount(Math.round(from + (target - from) * eased));

      if (progress < 1) {
        frame = window.requestAnimationFrame(step);
      }
    };

    frame = window.requestAnimationFrame(step);

    return () => window.cancelAnimationFrame(frame);
  }, [target, duration]);

  return count;
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function initialsOf(name) {
  const parts = cleanText(name)
    .split(/\s+/)
    .filter((part) => /[A-Za-z]/.test(part));

  if (parts.length === 0) return 'ST';

  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function firstNameOf(name) {
  return cleanText(name).split(/\s+/)[0] || 'Student';
}

function formatDateParts(value) {
  const [year, month, day] = cleanText(value).split('-').map(Number);

  if (!year || !month || !day) return null;

  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return null;

  return {
    day: date.getDate(),
    month: date.toLocaleDateString('en-IN', { month: 'short' }),
    year: date.getFullYear(),
  };
}

function formatDateRange(fromDate, toDate) {
  const from = formatDateParts(fromDate);
  const to = formatDateParts(toDate);

  if (!from && !to) return 'Dates not set';
  if (!from) return `${to.day} ${to.month} ${to.year}`;
  if (!to) return `${from.day} ${from.month} ${from.year}`;

  if (from.year === to.year && from.month === to.month) {
    return `${from.day} – ${to.day} ${from.month} ${from.year}`;
  }

  return `${from.day} ${from.month} ${from.year} – ${to.day} ${to.month} ${to.year}`;
}

function formatTimestamp(value) {
  if (!value) return 'earlier today';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'earlier today';

  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function outpassRemark(pass) {
  const remark = cleanText(pass?.warden_remarks);
  if (remark) return remark;

  if (pass?.status === 'Pending') {
    return `Submitted ${formatTimestamp(pass.created_at)}. Awaiting the Warden’s review.`;
  }

  if (pass?.status === 'Approved') {
    return 'Approved. Carry your college ID at the gate.';
  }

  if (pass?.status === 'Rejected') return 'Rejected by the Warden.';

  return 'Status updated.';
}

export default function StudentDashboard() {
  const navigate = useNavigate();
  const { profile, accessToken } = useAuth();

  const [outpasses, setOutpasses] = useState([]);
  const [outpassesLoading, setOutpassesLoading] = useState(true);
  const [outpassesError, setOutpassesError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [brokenPhoto, setBrokenPhoto] = useState('');

  useEffect(() => {
    if (!accessToken) return undefined;

    const controller = new AbortController();
    let active = true;

    setOutpassesLoading(true);
    setOutpassesError('');

    fetch(`${API_BASE}/api/outpasses/mine`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(body.message || 'We could not load your outpasses right now.');
        }

        return body;
      })
      .then((body) => {
        if (!active) return;
        setOutpasses(Array.isArray(body.outpasses) ? body.outpasses : []);
      })
      .catch((error) => {
        if (!active || error.name === 'AbortError') return;
        setOutpasses([]);
        setOutpassesError(error.message || 'We could not load your outpasses right now.');
      })
      .finally(() => {
        if (active) setOutpassesLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [accessToken, reloadTick]);

  const fullName = cleanText(profile?.full_name) || 'Hostel Student';
  const firstName = firstNameOf(fullName);
  const initials = initialsOf(fullName);
  const rollNo = cleanText(profile?.roll_no);
  const department = cleanText(profile?.department);
  const hostelType = cleanText(profile?.hostel_type);
  const roomNo = cleanText(profile?.room_no);
  const cardNo = cleanText(profile?.leaving_form_card_no);

  const photoUrl = cleanText(profile?.resolved_photo_url);
  const showPhoto = Boolean(photoUrl) && brokenPhoto !== photoUrl;

  const latestPasses = outpasses.slice(0, 2);
  const totalCount = useCountUp(outpasses.length);
  const approvedCount = useCountUp(
    outpasses.filter((pass) => pass.status === 'Approved').length,
  );
  const pendingCount = useCountUp(
    outpasses.filter((pass) => pass.status === 'Pending').length,
  );

  const stats = [
    { label: 'Total', value: outpasses.length, display: totalCount, tone: 'neutral' },
    {
      label: 'Approved',
      value: outpasses.filter((pass) => pass.status === 'Approved').length,
      display: approvedCount,
      tone: 'success',
    },
    {
      label: 'Pending',
      value: outpasses.filter((pass) => pass.status === 'Pending').length,
      display: pendingCount,
      tone: 'warning',
    },
  ];

  const welcomeMeta = [
    hostelType,
    roomNo ? `Room ${roomNo}` : '',
    rollNo ? `Roll ${rollNo}` : '',
  ].filter(Boolean);

  const emergencyContacts = [
    {
      key: 'father',
      relation: 'Father',
      name: cleanText(profile?.father_name),
      phone: cleanText(profile?.father_phone),
    },
    {
      key: 'mother',
      relation: 'Mother',
      name: cleanText(profile?.mother_name),
      phone: cleanText(profile?.mother_phone),
    },
    {
      key: 'guardian',
      relation: 'Guardian',
      name: cleanText(profile?.guardian_name),
      phone: cleanText(profile?.guardian_phone),
    },
  ].filter((contact) => contact.name || contact.phone);

  return (
    <div className="dash">
      <style href="student-dashboard" precedence="default">{STYLES}</style>

      {/* 1. Welcome + primary action ---------------------------------------- */}
      <section className="dash-hero dash-in" aria-labelledby="dash-title">
        <span className="dash-hero__glow" aria-hidden="true" />
        <div className="dash-hero__copy">
          <p className="t-overline dash-hero__eyebrow">Student portal</p>
          <h1 id="dash-title" className="dash-hero__title">
            Welcome back, {firstName}.
          </h1>
          {welcomeMeta.length > 0 && (
            <p className="dash-hero__sub">{welcomeMeta.join(' · ')}</p>
          )}
        </div>

        <Button
          size="lg"
          className="dash-hero__cta"
          onClick={() => navigate('/student/apply')}
        >
          <span className="dash-hero__cta-label">
            <Plus size={19} aria-hidden="true" />
            Apply for Outpass
          </span>
        </Button>
      </section>

      <div className="dash-grid">
        {/* 2. Verified hostel digital ID ------------------------------------ */}
        <Card className="id-card dash-in" style={{ '--dash-delay': '90ms' }}>
          <img
            className="id-card__crest"
            src="/clg_logo.jpg"
            alt=""
            aria-hidden="true"
          />
          <span className="id-card__sheen" aria-hidden="true" />
          <header className="id-card__head">
            <div className="id-card__profile">
              <span className="id-card__avatar" aria-hidden="true">
                {showPhoto ? (
                  <img
                    src={photoUrl}
                    alt=""
                    onError={() => setBrokenPhoto(photoUrl)}
                  />
                ) : (
                  initials
                )}
              </span>
              <div className="id-card__id">
                <p className="t-overline id-card__eyebrow">Hostel digital ID</p>
                <h2 className="id-card__name">{fullName}</h2>
                <p className="id-card__meta">
                  {[rollNo && `Roll ${rollNo}`, department].filter(Boolean).join(' · ') ||
                    'Hostel resident'}
                </p>
              </div>
            </div>
            <StatusBadge status="Verified" tone="verified" className="id-card__badge" />
          </header>

          <dl className="id-facts">
            <div className="id-fact">
              <dt>Roll number</dt>
              <dd>{rollNo || 'Not provided'}</dd>
            </div>
            <div className="id-fact">
              <dt>Department</dt>
              <dd>{department || 'Not provided'}</dd>
            </div>
            <div className="id-fact">
              <dt>Hostel</dt>
              <dd>{hostelType || 'Not provided'}</dd>
            </div>
            <div className="id-fact">
              <dt>Room number</dt>
              <dd>{roomNo || 'Not provided'}</dd>
            </div>
            <div className="id-fact">
              <dt>Leaving form card</dt>
              <dd>{cardNo || 'Not provided'}</dd>
            </div>
          </dl>

          <section className="id-emergency" aria-labelledby="emergency-title">
            <p className="id-emergency__title" id="emergency-title">
              <Users size={16} aria-hidden="true" />
              Emergency parent contacts
            </p>
            <div className="id-emergency__grid">
              {emergencyContacts.length === 0 && (
                <p className="id-emergency__empty">Not provided</p>
              )}

              {emergencyContacts.map((contact) => {
                const label = contact.name
                  ? `${contact.relation} · ${contact.name.split(/\s+/)[0]}`
                  : contact.relation;

                return contact.phone ? (
                  <a
                    key={contact.key}
                    className="id-contact"
                    href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                    aria-label={`Call ${contact.relation.toLowerCase()}${
                      contact.name ? `, ${contact.name}` : ''
                    }`}
                  >
                    <Phone size={15} aria-hidden="true" />
                    <span>
                      <span className="id-contact__label">{label}</span>
                      <span className="id-contact__number">{contact.phone}</span>
                    </span>
                  </a>
                ) : (
                  <div key={contact.key} className="id-contact id-contact--static">
                    <Phone size={15} aria-hidden="true" />
                    <span>
                      <span className="id-contact__label">{label}</span>
                      <span className="id-contact__number id-contact__number--muted">
                        Not provided
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </Card>

        <div className="dash-side">
          {/* 3a. Mini stats ------------------------------------------------- */}
          <section
            className="stats dash-in"
            style={{ '--dash-delay': '160ms' }}
            aria-label="Outpass summary"
            aria-busy={outpassesLoading || undefined}
          >
            {stats.map((stat) => (
              <div key={stat.label} className={`stat stat--${stat.tone}`}>
                <span className="stat__value" aria-hidden="true">
                  {stat.display}
                </span>
                <span className="sr-only">{`${stat.label}: ${stat.value}`}</span>
                <span className="stat__label" aria-hidden="true">
                  {stat.label}
                </span>
              </div>
            ))}
          </section>

          {/* 3b. Latest outpass status -------------------------------------- */}
          <Card className="passes dash-in" style={{ '--dash-delay': '230ms' }}>
            <header className="passes__head">
              <div>
                <p className="t-overline">Latest outpass</p>
                <h2 className="passes__title">Status</h2>
              </div>
            </header>

            {outpassesLoading && (
              <div className="passes__load" role="status" aria-live="polite">
                <span className="sr-only">Loading your outpasses…</span>
                <Skeleton height={18} width="42%" radius="var(--radius-full)" />
                <Skeleton height={14} width="76%" />
                <Skeleton height={14} width="58%" />
              </div>
            )}

            {!outpassesLoading && outpassesError && (
              <div className="passes__error" role="alert">
                <p>{outpassesError}</p>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setReloadTick((tick) => tick + 1)}
                >
                  Try again
                </Button>
              </div>
            )}

            {!outpassesLoading && !outpassesError && latestPasses.length === 0 && (
              <EmptyState
                icon={FilePlus2}
                title="No outpass requests yet"
                description="Apply for your first outpass and its live status will appear here."
                action={
                  <Button size="md" onClick={() => navigate('/student/apply')}>
                    Apply for outpass
                  </Button>
                }
              />
            )}

            {!outpassesLoading && !outpassesError && latestPasses.length > 0 && (
              <ul className="passes__list">
                {latestPasses.map((pass) => {
                  const RemarkIcon =
                    pass.status === 'Approved'
                      ? BadgeCheck
                      : pass.status === 'Rejected'
                        ? XCircle
                        : Clock3;

                  return (
                    <li key={pass.id} className="pass">
                      <div className="pass__top">
                        <span className="pass__id">#{pass.id}</span>
                        <span className="pass__state">
                          {pass.status === 'Pending' && (
                            <span className="pass__live" aria-hidden="true" />
                          )}
                          <StatusBadge status={pass.status} />
                        </span>
                      </div>
                      <p className="pass__meta">
                        {formatDateRange(pass.from_date, pass.to_date)}
                        {cleanText(pass.destination_address)
                          ? ` · ${cleanText(pass.destination_address)}`
                          : ''}
                      </p>
                      <p className="pass__remark">
                        <RemarkIcon size={15} aria-hidden="true" />
                        <span>{outpassRemark(pass)}</span>
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* 4. Notices preview ------------------------------------------------- */}
      <Card className="notices dash-in" style={{ '--dash-delay': '300ms' }}>
        <header className="notices__head">
          <div className="notices__title-wrap">
            <span className="notices__icon" aria-hidden="true">
              <Megaphone size={18} />
            </span>
            <div>
              <p className="t-overline">Notice board</p>
              <h2 className="notices__title">Hostel notices</h2>
            </div>
          </div>
        </header>

        <EmptyState
          icon={Megaphone}
          title="No active hostel notices right now"
          description="Official circulars from the hostel office will appear here."
        />
      </Card>
    </div>
  );
}

const STYLES = `
.dash {
  display: grid;
  gap: var(--space-6);
}

/* Staggered spring-eased entrance ------------------------------------------ */
.dash-in {
  animation: dash-rise 760ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
  animation-delay: var(--dash-delay, 0ms);
}

@keyframes dash-rise {
  from {
    opacity: 0;
    transform: translate3d(0, 18px, 0) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

/* Frosted-glass elevation with a crisp inner hairline ---------------------- */
.dash .ui-card,
.dash .dash-hero,
.dash .stat {
  background: color-mix(in srgb, var(--surface) 88%, transparent);
  border: 1px solid var(--line);
  box-shadow:
    inset 0 1px 0 var(--glass-border),
    0 18px 40px -30px rgb(var(--shadow-rgb) / 0.45),
    var(--shadow-soft);
  backdrop-filter: blur(16px) saturate(150%);
  -webkit-backdrop-filter: blur(16px) saturate(150%);
}

/* 1. Welcome ---------------------------------------------------------------- */
.dash-hero {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-5);
  padding: var(--space-6);
  overflow: hidden;
  border-radius: var(--radius-card-lg);
}

.dash-hero::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background-image: var(--gradient-sync);
}

/* Warm saffron ambient breath in the banner */
.dash-hero__glow {
  position: absolute;
  top: -70%;
  right: -8%;
  width: min(520px, 72%);
  aspect-ratio: 1;
  background: radial-gradient(
    circle at 50% 50%,
    color-mix(in srgb, var(--accent-b-400) 30%, transparent) 0%,
    transparent 68%
  );
  pointer-events: none;
  will-change: transform, opacity;
  animation: dash-breathe-gold 20s ease-in-out infinite alternate;
}

/* Cool indigo-slate counterweight, drifting from the lower corner */
.dash-hero::after {
  content: '';
  position: absolute;
  left: -14%;
  bottom: -86%;
  width: 46%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(
    circle at 50% 50%,
    color-mix(in srgb, var(--hero-ink) 44%, var(--verified)) 0%,
    transparent 70%
  );
  opacity: 0.12;
  pointer-events: none;
  will-change: transform, opacity;
  animation: dash-breathe-indigo 24s ease-in-out infinite alternate;
}

@keyframes dash-breathe-gold {
  from {
    transform: translate3d(0, 0, 0) scale(0.9);
    opacity: 0.45;
  }
  to {
    transform: translate3d(-6%, 8%, 0) scale(1.12);
    opacity: 0.75;
  }
}

@keyframes dash-breathe-indigo {
  from {
    transform: translate3d(0, 0, 0) scale(1);
    opacity: 0.08;
  }
  to {
    transform: translate3d(8%, -6%, 0) scale(1.16);
    opacity: 0.16;
  }
}

.dash-hero__copy {
  position: relative;
  z-index: 1;
  display: grid;
  gap: var(--space-2);
  min-width: 0;
}

.dash-hero__eyebrow {
  color: var(--accent-text);
}

.dash-hero__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: clamp(24px, 3.4vw, 32px);
  font-weight: var(--weight-screen-title);
  letter-spacing: var(--tracking-screen-title);
  line-height: 1.1;
}

.dash-hero__sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 600;
}

/* Tactile press on the primary CTA */
.dash .dash-hero__cta {
  position: relative;
  z-index: 1;
  flex: none;
  transition:
    transform 160ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow var(--motion-fade) var(--ease-out),
    filter var(--motion-fade) var(--ease-out);
}

.dash .dash-hero__cta:active:not(:disabled) {
  transform: scale(0.97);
}

.dash-hero__cta-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

/* Layout ------------------------------------------------------------------- */
.dash-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: var(--space-5);
  align-items: start;
}

.dash-side {
  display: grid;
  gap: var(--space-5);
  min-width: 0;
}

/* 2. Digital ID card -------------------------------------------------------- */
.id-card {
  position: relative;
  isolation: isolate;
  display: grid;
  gap: var(--space-5);
  min-width: 0;
  overflow: hidden;
  border-radius: var(--radius-card-lg);
}

/* Refined crest watermark, sitting quietly in the card background */
.id-card__crest {
  position: absolute;
  top: -22px;
  right: -18px;
  z-index: 0;
  width: 190px;
  height: 190px;
  object-fit: contain;
  opacity: 0.055;
  mix-blend-mode: multiply;
  pointer-events: none;
  user-select: none;
}

/* Slow ambient shimmer, plus a faster light-sheen sweep on hover */
.id-card__sheen {
  position: absolute;
  inset: -40% -20%;
  z-index: 1;
  background: linear-gradient(
    100deg,
    transparent 28%,
    color-mix(in srgb, var(--accent-b-300) 42%, transparent) 44%,
    color-mix(in srgb, var(--surface) 85%, transparent) 50%,
    color-mix(in srgb, var(--accent-a-300) 26%, transparent) 56%,
    transparent 72%
  );
  opacity: 0;
  pointer-events: none;
  transform: translate3d(-125%, 0, 0) rotate(6deg);
  will-change: transform, opacity;
  animation: id-ambient-sheen 16s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}

.id-card:hover .id-card__sheen {
  animation: id-hover-sheen 1.15s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes id-ambient-sheen {
  0%,
  64% {
    transform: translate3d(-125%, 0, 0) rotate(6deg);
    opacity: 0;
  }
  72% {
    opacity: 0.5;
  }
  88%,
  100% {
    transform: translate3d(125%, 0, 0) rotate(6deg);
    opacity: 0;
  }
}

@keyframes id-hover-sheen {
  0% {
    transform: translate3d(-125%, 0, 0) rotate(6deg);
    opacity: 0;
  }
  45% {
    opacity: 0.65;
  }
  100% {
    transform: translate3d(125%, 0, 0) rotate(6deg);
    opacity: 0;
  }
}

.id-card > header,
.id-card > dl,
.id-card > section {
  position: relative;
  z-index: 2;
}

.id-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-4);
  min-width: 0;
}

.id-card__profile {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
}

.id-card__avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 64px;
  height: 64px;
  overflow: hidden;
  border-radius: var(--radius-tile);
  background-image: var(--gradient-sync);
  color: var(--hero-on-dark);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 800;
  letter-spacing: 0.5px;
  box-shadow: var(--shadow-primary);
}

.id-card__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: inherit;
}

.id-card__id {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.id-card__eyebrow {
  color: var(--text-subtle);
}

.id-card__name {
  color: var(--text);
  font-family: var(--font-display);
  font-size: clamp(20px, 2.6vw, 24px);
  font-weight: 700;
  letter-spacing: -0.3px;
  line-height: 1.15;
}

.id-card__meta {
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 600;
}

.id-card__badge {
  flex: none;
}

.id-facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: var(--space-3) var(--space-5);
  margin: 0;
  padding-top: var(--space-4);
  border-top: 1px dashed var(--line);
}

.id-fact {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.id-fact dt {
  color: var(--text-subtle);
  font-size: 13px;
  font-weight: var(--weight-overline);
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.id-fact dd {
  margin: 0;
  color: var(--text);
  font-size: 15px;
  font-weight: 650;
  overflow-wrap: anywhere;
}

.id-emergency {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--bg-deep);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
}

.id-emergency__title {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 700;
}

.id-emergency__title svg {
  color: var(--accent-text);
}

.id-emergency__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--space-2);
}

.id-contact {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 48px;
  padding: var(--space-2) var(--space-3);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-chip);
  color: var(--text);
  text-decoration: none;
  transition:
    border-color var(--motion-fade) var(--ease-out),
    background-color var(--motion-fade) var(--ease-out);
}

.id-contact:hover {
  background: var(--accent-soft);
  border-color: color-mix(in srgb, var(--accent-a) 32%, transparent);
}

.id-contact > svg {
  flex: none;
  color: var(--accent-text);
}

.id-contact > span {
  display: grid;
  gap: 1px;
  min-width: 0;
}

.id-contact__label {
  color: var(--text-subtle);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
}

.id-contact__number {
  color: var(--text);
  font-size: 14px;
  font-weight: 650;
}

.id-contact--static {
  cursor: default;
}

.id-contact--static:hover {
  background: var(--surface);
  border-color: var(--line);
}

.id-contact__number--muted {
  color: var(--text-subtle);
  font-weight: 600;
}

.id-emergency__empty {
  grid-column: 1 / -1;
  color: var(--text-subtle);
  font-size: 13px;
  font-weight: 600;
}

/* 3a. Stats ----------------------------------------------------------------- */
.stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}

.stat {
  position: relative;
  display: grid;
  gap: 2px;
  padding: var(--space-4);
  border-radius: var(--radius-tile);
}

.stat__value {
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 800;
  line-height: 1.05;
  font-variant-numeric: tabular-nums;
}

.stat__label {
  color: var(--text-subtle);
  font-size: 13px;
  font-weight: 600;
}

.stat--success .stat__value {
  color: var(--success);
}

.stat--warning .stat__value {
  color: var(--accent-b-text);
}

/* 3b. Latest pass ----------------------------------------------------------- */
.passes {
  display: grid;
  gap: var(--space-4);
  min-width: 0;
  border-radius: var(--radius-card-lg);
}

.passes__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.passes__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
}

.passes__load {
  display: grid;
  gap: var(--space-3);
}

.passes__error {
  display: grid;
  justify-items: start;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--danger-soft);
  border: 1px solid color-mix(in srgb, var(--danger) 30%, transparent);
  border-radius: var(--radius-tile);
  color: var(--text);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.5;
}

.passes .ui-empty,
.notices .ui-empty {
  padding: var(--space-5) var(--space-3);
}

.passes__list {
  display: grid;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.pass {
  display: grid;
  gap: var(--space-2);
  padding-top: var(--space-4);
  border-top: 1px dashed var(--line);
}

.pass:first-child {
  padding-top: 0;
  border-top: 0;
}

.pass__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.pass__state {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

/* Soft radar pulse marking the live, in-review pass */
.pass__live {
  position: relative;
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  background: var(--accent-b-500);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-b-500) 18%, transparent);
}

.pass__live::after {
  content: '';
  position: absolute;
  inset: -2px;
  border-radius: inherit;
  background: color-mix(in srgb, var(--accent-b-500) 55%, transparent);
  animation: pass-radar 2.4s var(--ease-out) infinite;
}

@keyframes pass-radar {
  0% {
    transform: scale(0.7);
    opacity: 0.7;
  }
  70%,
  100% {
    transform: scale(2.6);
    opacity: 0;
  }
}

.pass__id {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 700;
  color: var(--text);
}

.pass__meta {
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 600;
}

.pass__remark {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  color: var(--text-subtle);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.5;
}

.pass__remark svg {
  flex: none;
  margin-top: 1px;
  color: var(--accent-text);
}

/* 4. Notices ---------------------------------------------------------------- */
.notices {
  display: grid;
  gap: var(--space-4);
  border-radius: var(--radius-card-lg);
}

.notices__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.notices__title-wrap {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.notices__icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-chip);
  background: var(--accent-soft);
  color: var(--accent-text);
}

.notices__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
}

/* Responsive ---------------------------------------------------------------- */
@media (max-width: 960px) {
  .dash-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 560px) {
  .dash {
    gap: var(--space-5);
  }

  .dash-hero {
    padding: var(--space-5);
  }

  .dash-hero__cta {
    width: 100%;
  }

  .dash-hero__cta-label {
    justify-content: center;
  }

  .id-card__head {
    flex-wrap: wrap;
  }

  .id-card__badge {
    margin-left: 0;
  }

  .stats {
    gap: var(--space-2);
  }

  .stat {
    padding: var(--space-3);
  }

  .stat__value {
    font-size: 22px;
  }

  .id-card__crest {
    width: 150px;
    height: 150px;
    top: -16px;
    right: -12px;
  }
}

/* Honour the OS "reduce motion" setting ------------------------------------ */
@media (prefers-reduced-motion: reduce) {
  .dash-in,
  .dash-hero__glow,
  .dash-hero::after,
  .id-card__sheen,
  .pass__live::after {
    animation: none;
  }

  .id-card__sheen {
    opacity: 0;
  }

  .dash .dash-hero__cta {
    transition: none;
  }

  .dash .dash-hero__cta:active:not(:disabled) {
    transform: none;
  }
}
`;
