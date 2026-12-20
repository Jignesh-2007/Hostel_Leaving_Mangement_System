import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BadgeCheck,
  CalendarDays,
  Clock3,
  Eye,
  FilePlus2,
  FileText,
  LockKeyhole,
  MapPin,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import OutpassCardModal from '../components/OutpassCardModal';
import { Button, Card, EmptyState, Skeleton, StatusBadge } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const STATUS_FILTERS = ['All', 'Pending', 'Approved', 'Rejected'];

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function formatReadableDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleanText(value));
  if (!match) return cleanText(value) || 'Not set';
  const utc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Date(utc).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatDateRange(fromDate, toDate) {
  const from = formatReadableDate(fromDate);
  const to = formatReadableDate(toDate);
  if (!fromDate || !toDate) return from || to;
  if (fromDate === toDate) return from;
  return `${from} – ${to}`;
}

function formatTimestamp(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function MyPasses() {
  const navigate = useNavigate();
  const { profile, accessToken, isProfileComplete } = useAuth();

  const [outpasses, setOutpasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPass, setSelectedPass] = useState(null);

  useEffect(() => {
    if (!accessToken) return undefined;

    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError('');

    fetch(`${API_BASE}/api/outpasses/mine`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(body.message || 'We could not load your outpass history.');
        }
        return body;
      })
      .then((body) => {
        if (!active) return;
        setOutpasses(Array.isArray(body.outpasses) ? body.outpasses : []);
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return;
        setOutpasses([]);
        setError(err.message || 'We could not load your outpass history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [accessToken, reloadTick]);

  const metrics = useMemo(() => {
    let approvedCount = 0;
    let pendingCount = 0;
    let rejectedCount = 0;
    let totalDays = 0;
    let approvedDays = 0;

    for (const pass of outpasses) {
      const days = Math.max(0, Number(pass.total_days) || 0);
      totalDays += days;

      if (pass.status === 'Approved') {
        approvedCount += 1;
        approvedDays += days;
      } else if (pass.status === 'Pending') {
        pendingCount += 1;
      } else if (pass.status === 'Rejected') {
        rejectedCount += 1;
      }
    }

    return {
      totalCount: outpasses.length,
      totalDays,
      approvedDays,
      approvedCount,
      pendingCount,
      rejectedCount,
    };
  }, [outpasses]);

  const filteredOutpasses = useMemo(() => {
    const query = cleanText(searchQuery).toLowerCase();

    return outpasses.filter((pass) => {
      if (statusFilter !== 'All' && pass.status !== statusFilter) return false;
      if (!query) return true;

      const haystack = [
        `#${pass.id}`,
        String(pass.id),
        pass.reason,
        pass.destination_address,
        pass.year_semester,
        pass.warden_remarks,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [outpasses, statusFilter, searchQuery]);

  const filterCounts = {
    All: metrics.totalCount,
    Pending: metrics.pendingCount,
    Approved: metrics.approvedCount,
    Rejected: metrics.rejectedCount,
  };

  return (
    <div className="mp-page">
      <style href="my-passes" precedence="default">{STYLES}</style>

      {/* Header --------------------------------------------------------------- */}
      <section className="mp-hero mp-in" aria-labelledby="mp-title">
        <span className="mp-hero__glow" aria-hidden="true" />
        <div className="mp-hero__copy">
          <p className="t-overline mp-eyebrow">Leave history &amp; gate passes</p>
          <h1 className="mp-hero__title" id="mp-title">
            My Leave Passes
          </h1>
          <p className="mp-hero__sub">
            View total leaves taken, live approval status, and open any digital gate pass card.
          </p>
        </div>

        <div className="mp-hero__action">
          <Button
            size="lg"
            onClick={() => navigate(isProfileComplete ? '/student/apply' : '/student/profile')}
          >
            <span className="mp-btn-inner">
              {isProfileComplete ? (
                <Plus size={18} aria-hidden="true" />
              ) : (
                <LockKeyhole size={18} aria-hidden="true" />
              )}
              {isProfileComplete ? 'Apply for Outpass' : 'Complete Profile First'}
            </span>
          </Button>
        </div>
      </section>

      {/* Leave Summary Stats -------------------------------------------------- */}
      <section className="mp-stats mp-in" aria-label="Leave summary statistics">
        <div className="mp-stat">
          <span className="mp-stat__label">Total Passes</span>
          <strong className="mp-stat__value">{metrics.totalCount}</strong>
          <span className="mp-stat__hint">Submitted applications</span>
        </div>

        <div className="mp-stat mp-stat--accent">
          <span className="mp-stat__label">Leave Days Taken</span>
          <strong className="mp-stat__value">{metrics.totalDays}</strong>
          <span className="mp-stat__hint">
            {metrics.approvedDays > 0
              ? `${metrics.approvedDays} approved ${metrics.approvedDays === 1 ? 'day' : 'days'}`
              : 'Total requested days'}
          </span>
        </div>

        <div className="mp-stat mp-stat--success">
          <span className="mp-stat__label">Approved</span>
          <strong className="mp-stat__value">{metrics.approvedCount}</strong>
          <span className="mp-stat__hint">Cleared by Warden</span>
        </div>

        <div className="mp-stat mp-stat--warning">
          <span className="mp-stat__label">Pending</span>
          <strong className="mp-stat__value">{metrics.pendingCount}</strong>
          <span className="mp-stat__hint">Awaiting review</span>
        </div>
      </section>

      {/* Search & Status Filters ---------------------------------------------- */}
      <section className="mp-controls mp-in" aria-label="Filter outpasses">
        <div className="mp-search">
          <Search className="mp-search__icon" size={18} aria-hidden="true" />
          <input
            type="search"
            className="mp-search__input"
            placeholder="Search by Pass ID, reason, or destination…"
            aria-label="Search outpasses"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>

        <div className="mp-filters" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                className={`mp-filter ${active ? 'mp-filter--active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                <span>{status}</span>
                <span className="mp-filter__count">{filterCounts[status]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Passes List / States ------------------------------------------------- */}
      {loading && (
        <div className="mp-list" role="status" aria-live="polite">
          <span className="sr-only">Loading your leave passes…</span>
          {[1, 2, 3].map((item) => (
            <Card key={item} variant="glass" className="mp-card">
              <Skeleton width="34%" height={22} radius="var(--radius-full)" />
              <Skeleton width="68%" height={18} />
              <Skeleton width="90%" height={14} />
              <Skeleton width={160} height={48} radius="var(--radius-full)" />
            </Card>
          ))}
        </div>
      )}

      {!loading && error && (
        <Card variant="glass" className="mp-error" role="alert">
          <AlertCircle size={22} aria-hidden="true" />
          <div className="mp-error__copy">
            <h2>Could not load your passes</h2>
            <p>{error}</p>
          </div>
          <Button variant="secondary" onClick={() => setReloadTick((t) => t + 1)}>
            Try Again
          </Button>
        </Card>
      )}

      {!loading && !error && outpasses.length === 0 && (
        <Card variant="glass">
          <EmptyState
            icon={FileText}
            title="No leave passes yet"
            description="When you apply for an outpass, your leave count, live status, and digital pass cards will appear here."
            action={
              <Button
                onClick={() => navigate(isProfileComplete ? '/student/apply' : '/student/profile')}
              >
                <span className="mp-btn-inner">
                  <FilePlus2 size={18} aria-hidden="true" />
                  {isProfileComplete ? 'Apply for Outpass' : 'Complete Hostel Profile'}
                </span>
              </Button>
            }
          />
        </Card>
      )}

      {!loading && !error && outpasses.length > 0 && filteredOutpasses.length === 0 && (
        <Card variant="glass">
          <EmptyState
            icon={Search}
            title="No matching leave passes"
            description="Try a different search term or switch back to All passes."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setStatusFilter('All');
                  setSearchQuery('');
                }}
              >
                Clear Filters
              </Button>
            }
          />
        </Card>
      )}

      {!loading && !error && filteredOutpasses.length > 0 && (
        <ul className="mp-list">
          {filteredOutpasses.map((pass) => {
            const totalDays = Number(pass.total_days) || 0;
            const createdLabel = formatTimestamp(pass.created_at);
            const RemarkIcon =
              pass.status === 'Approved'
                ? BadgeCheck
                : pass.status === 'Rejected'
                  ? XCircle
                  : Clock3;

            return (
              <li key={pass.id}>
                <Card variant="glass" className="mp-card mp-in">
                  <header className="mp-card__top">
                    <div className="mp-card__idgroup">
                      <span className="mp-card__id">#{pass.id}</span>
                      {createdLabel && <span className="mp-card__date">Applied {createdLabel}</span>}
                    </div>

                    <div className="mp-card__badges">
                      {pass.status === 'Pending' && (
                        <span className="mp-live" aria-hidden="true" />
                      )}
                      <StatusBadge status={pass.status} />
                      {pass.status === 'Approved' && pass.return_status && (
                        <StatusBadge status={pass.return_status} />
                      )}
                    </div>
                  </header>

                  <div className="mp-card__schedule">
                    <span className="mp-card__dates">
                      <CalendarDays size={16} aria-hidden="true" />
                      <strong>{formatDateRange(pass.from_date, pass.to_date)}</strong>
                    </span>
                    <span className="mp-card__days">
                      {totalDays} {totalDays === 1 ? 'Day' : 'Days'}
                    </span>
                    <span className="mp-card__clock">
                      <Clock3 size={15} aria-hidden="true" />
                      {cleanText(pass.out_time) || '—'} – {cleanText(pass.in_time) || '—'}
                    </span>
                  </div>

                  <dl className="mp-card__facts">
                    <div>
                      <dt>Reason</dt>
                      <dd>{cleanText(pass.reason) || 'Not specified'}</dd>
                    </div>
                    <div>
                      <dt>
                        <MapPin size={13} aria-hidden="true" />
                        Destination
                      </dt>
                      <dd>{cleanText(pass.destination_address) || 'Not specified'}</dd>
                    </div>
                    {cleanText(pass.year_semester) && (
                      <div>
                        <dt>Semester</dt>
                        <dd>{cleanText(pass.year_semester)}</dd>
                      </div>
                    )}
                  </dl>

                  <footer className="mp-card__foot">
                    <p className="mp-card__remark">
                      <RemarkIcon size={16} aria-hidden="true" />
                      <span>
                        {cleanText(pass.warden_remarks) ||
                          (pass.status === 'Approved'
                            ? 'Approved. Show this pass card at the hostel gate.'
                            : pass.status === 'Rejected'
                              ? 'Rejected by the hostel warden.'
                              : 'Awaiting Warden approval.')}
                      </span>
                    </p>

                    <Button variant="secondary" onClick={() => setSelectedPass(pass)}>
                      <span className="mp-btn-inner">
                        <Eye size={17} aria-hidden="true" />
                        View Pass Card
                      </span>
                    </Button>
                  </footer>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {/* Full Digital Outpass Card Modal -------------------------------------- */}
      <OutpassCardModal
        open={Boolean(selectedPass)}
        onClose={() => setSelectedPass(null)}
        profile={profile}
        pass={selectedPass}
        mode="saved"
      />
    </div>
  );
}

const STYLES = `/* =============================================================================
   MyPasses.jsx — Student Outpass History, Leave Count & Digital Pass Cards
   ========================================================================== */

.mp-page {
  display: grid;
  gap: var(--space-5);
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  min-width: 0;
}

.mp-in {
  animation: mp-rise 620ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

@keyframes mp-rise {
  from {
    opacity: 0;
    transform: translate3d(0, 12px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

.mp-eyebrow {
  color: var(--accent-text);
}

.mp-btn-inner {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

/* Header ------------------------------------------------------------------- */
.mp-hero {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-4);
  padding: var(--space-6);
  overflow: hidden;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card-lg);
  box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
}

.mp-hero::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background-image: var(--gradient-sync);
}

.mp-hero__glow {
  position: absolute;
  top: -80%;
  right: -10%;
  z-index: -1;
  width: min(440px, 70%);
  aspect-ratio: 1;
  background: radial-gradient(
    circle at 50% 50%,
    color-mix(in srgb, var(--accent-b-400) 22%, transparent) 0%,
    transparent 68%
  );
  pointer-events: none;
}

.mp-hero__copy {
  display: grid;
  gap: var(--space-1);
  min-width: 0;
}

.mp-hero__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: clamp(24px, 3.4vw, 30px);
  font-weight: var(--weight-screen-title);
  letter-spacing: var(--tracking-screen-title);
  line-height: 1.15;
}

.mp-hero__sub {
  max-width: 56ch;
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.45;
}

.mp-hero__action {
  flex: none;
}

/* Summary Stats ------------------------------------------------------------ */
.mp-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-3);
}

.mp-stat {
  display: grid;
  gap: 4px;
  padding: var(--space-4);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-soft), inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
}

.mp-stat__label {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: 700;
}

.mp-stat__value {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 800;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.mp-stat--accent .mp-stat__value {
  color: var(--accent-text);
}

.mp-stat--success .mp-stat__value {
  color: var(--success);
}

.mp-stat--warning .mp-stat__value {
  color: var(--accent-b-text);
}

.mp-stat__hint {
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: 600;
}

/* Controls ----------------------------------------------------------------- */
.mp-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.mp-search {
  position: relative;
  flex: 1 1 280px;
  min-width: 0;
}

.mp-search__icon {
  position: absolute;
  top: 50%;
  left: var(--space-4);
  transform: translateY(-50%);
  color: var(--text-subtle);
  pointer-events: none;
}

.mp-search__input {
  width: 100%;
  min-height: 48px;
  padding: 0 var(--space-4) 0 calc(var(--space-4) + 26px);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  color: var(--text);
  font-family: var(--font-body);
  font-size: var(--text-body);
  transition:
    border-color var(--motion-fade) var(--ease-out),
    box-shadow var(--motion-fade) var(--ease-out);
}

.mp-search__input::placeholder {
  color: var(--text-subtle);
}

.mp-search__input:focus {
  outline: none;
  border-color: var(--accent-text);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.mp-filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.mp-filter {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: 0 var(--space-4);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: 700;
  cursor: pointer;
  transition:
    border-color var(--motion-fade) var(--ease-out),
    background-color var(--motion-fade) var(--ease-out),
    color var(--motion-fade) var(--ease-out);
}

.mp-filter:hover {
  border-color: var(--accent-text);
  color: var(--text);
}

.mp-filter--active {
  background: var(--accent-soft);
  border-color: color-mix(in srgb, var(--accent-a) 45%, transparent);
  color: var(--accent-text);
}

.mp-filter__count {
  padding: 2px 8px;
  border-radius: var(--radius-full);
  background: var(--bg-deep);
  color: inherit;
  font-size: var(--text-caption);
  font-variant-numeric: tabular-nums;
}

/* Pass List ---------------------------------------------------------------- */
.mp-list {
  display: grid;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.mp-card {
  display: grid;
  gap: var(--space-4);
}

.mp-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-3);
}

.mp-card__idgroup {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-3);
}

.mp-card__id {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 800;
}

.mp-card__date {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: 600;
}

.mp-card__badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.mp-live {
  position: relative;
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  background: var(--accent-b-500);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-b-500) 18%, transparent);
}

.mp-live::after {
  content: '';
  position: absolute;
  inset: -2px;
  border-radius: inherit;
  background: color-mix(in srgb, var(--accent-b-500) 55%, transparent);
  animation: mp-radar 2.4s var(--ease-out) infinite;
}

@keyframes mp-radar {
  0% {
    transform: scale(0.7);
    opacity: 0.7;
  }
  70%,
  100% {
    transform: scale(2.5);
    opacity: 0;
  }
}

.mp-card__schedule {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-3) var(--space-4);
  background: color-mix(in srgb, var(--bg-deep) 78%, transparent);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
}

.mp-card__dates,
.mp-card__clock {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text);
  font-size: 14px;
}

.mp-card__dates svg,
.mp-card__clock svg {
  color: var(--accent-text);
  flex: none;
}

.mp-card__clock {
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: 700;
}

.mp-card__days {
  padding: 3px var(--space-3);
  border-radius: var(--radius-full);
  background: var(--success-soft);
  color: var(--success);
  font-size: var(--text-caption);
  font-weight: 800;
}

.mp-card__facts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3) var(--space-4);
  margin: 0;
}

.mp-card__facts > div {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.mp-card__facts dt {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: 700;
}

.mp-card__facts dd {
  margin: 0;
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.mp-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
  padding-top: var(--space-3);
  border-top: 1px dashed var(--line);
}

.mp-card__remark {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  flex: 1 1 240px;
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: 600;
  line-height: 1.45;
}

.mp-card__remark svg {
  flex: none;
  margin-top: 1px;
  color: var(--accent-text);
}

/* Error State -------------------------------------------------------------- */
.mp-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-4);
}

.mp-error svg {
  color: var(--danger);
  flex: none;
}

.mp-error__copy {
  display: grid;
  gap: 2px;
  flex: 1 1 240px;
}

.mp-error__copy h2 {
  color: var(--text);
  font-size: 18px;
}

.mp-error__copy p {
  color: var(--text-muted);
  font-size: var(--text-caption);
}

/* Responsive --------------------------------------------------------------- */
@media (max-width: 900px) {
  .mp-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .mp-card__facts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .mp-hero {
    padding: var(--space-5) var(--space-4);
  }

  .mp-hero__action,
  .mp-hero__action .ui-btn {
    width: 100%;
  }

  .mp-card__facts {
    grid-template-columns: minmax(0, 1fr);
  }

  .mp-card__foot .ui-btn {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mp-in,
  .mp-live::after {
    animation: none;
  }

  .mp-search__input,
  .mp-filter {
    transition: none;
  }
}
`;
