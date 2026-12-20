import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  FileDown,
  IdCard,
  XCircle,
} from 'lucide-react';
import { Button, Modal, StatusBadge } from './ui';

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function initialOf(name) {
  const match = cleanText(name)
    .split(/\s+/)
    .find((part) => /[A-Za-z]/.test(part));

  return match ? match[0].toUpperCase() : 'S';
}

function formatReadableDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleanText(value));
  if (!match) return cleanText(value) || 'Not set';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  return new Date(utc).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatTimestamp(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function primaryParentOf(profile) {
  const fatherPhone = cleanText(profile?.father_phone);
  if (fatherPhone) {
    return {
      label: cleanText(profile?.father_name)
        ? `Father · ${cleanText(profile?.father_name)}`
        : "Father's Mobile",
      phone: fatherPhone,
    };
  }

  const motherPhone = cleanText(profile?.mother_phone);
  if (motherPhone) {
    return {
      label: cleanText(profile?.mother_name)
        ? `Mother · ${cleanText(profile?.mother_name)}`
        : "Mother's Mobile",
      phone: motherPhone,
    };
  }

  const guardianPhone = cleanText(profile?.guardian_phone);
  if (guardianPhone) {
    return {
      label: cleanText(profile?.guardian_name)
        ? `Guardian · ${cleanText(profile?.guardian_name)}`
        : "Guardian's Mobile",
      phone: guardianPhone,
    };
  }

  return { label: 'Parent / Guardian', phone: 'Not provided' };
}

/**
 * Shared Digital Outpass Card modal used by ApplyOutpass (pre-submit review)
 * and MyPasses (inspecting any submitted/approved/rejected leave record).
 */
export default function OutpassCardModal({
  open,
  onClose,
  profile,
  pass,
  mode = 'saved',
  submitting = false,
  error = '',
  onConfirm,
}) {
  const [brokenPhotoUrl, setBrokenPhotoUrl] = useState('');

  if (!open || !pass) return null;

  const fullName = cleanText(profile?.full_name) || 'Hostel Student';
  const rollNo = cleanText(profile?.roll_no) || 'Not set';
  const department = cleanText(profile?.department) || 'Not set';
  const cardNo = cleanText(profile?.leaving_form_card_no) || 'Not set';
  const hostelType = cleanText(profile?.hostel_type) || 'Not set';
  const roomNo = cleanText(profile?.room_no) || 'Not set';
  const studentPhone = cleanText(profile?.student_phone) || 'Not provided';
  const photoUrl = cleanText(profile?.resolved_photo_url);
  const parentContact = primaryParentOf(profile);

  const passId = pass.id ?? 'NEW';
  const status = cleanText(pass.status) || 'Pending';
  const totalDays = Number(pass.total_days) || 0;
  const yearSemester = cleanText(pass.year_semester);
  const parentAddress = cleanText(pass.parent_address);
  const wardenRemarks = cleanText(pass.warden_remarks);
  const returnStatus = cleanText(pass.return_status);
  const timestampText =
    mode === 'preview'
      ? cleanText(pass.submittedAt)
      : formatTimestamp(pass.created_at) || 'Recorded';

  const footer =
    mode === 'preview' ? (
      <>
        <Button variant="secondary" disabled={submitting} onClick={onClose}>
          Edit Form
        </Button>
        <Button loading={submitting} onClick={onConfirm}>
          <span className="ocm-btn-inner">
            {!submitting && <BadgeCheck size={17} aria-hidden="true" />}
            {submitting ? 'Submitting…' : 'Confirm & Submit Leave'}
          </span>
        </Button>
      </>
    ) : (
      <>
        {status === 'Approved' && (
          <Button variant="secondary" disabled title="Signed PDF pass generation is coming later">
            <span className="ocm-btn-inner">
              <FileDown size={17} aria-hidden="true" />
              Signed PDF (Coming Soon)
            </span>
          </Button>
        )}
        <Button onClick={onClose}>Close</Button>
      </>
    );

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose?.();
      }}
      dismissible={!submitting}
      title="Digital Outpass Card"
      variant="glass"
      footer={footer}
    >
      <article className="ocm-card" aria-label="Student outpass flash card">
        <style href="outpass-card-modal" precedence="default">{STYLES}</style>

        <header className="ocm-card__head">
          <div className="ocm-card__org">
            <img
              className="ocm-card__logo"
              src="/clg_logo.jpg"
              alt="GCOEARA crest"
              width="40"
              height="40"
            />
            <div className="ocm-card__orgtext">
              <span className="ocm-card__overline">GCOEARA Hostel Gate Pass</span>
              <span className="ocm-card__college">Avasari (Khurd) · Hostel Portal</span>
            </div>
          </div>

          <div className="ocm-card__idwrap">
            <span className="ocm-card__id">#{passId}</span>
            <StatusBadge status={status} />
          </div>
        </header>

        {error && (
          <div className="ocm-card__error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="ocm-card__hero">
          <div className="ocm-card__photo">
            {photoUrl && brokenPhotoUrl !== photoUrl ? (
              <img
                src={photoUrl}
                alt={`${fullName} passport photo`}
                onError={() => setBrokenPhotoUrl(photoUrl)}
              />
            ) : (
              <span className="ocm-card__initial" aria-hidden="true">
                {initialOf(fullName)}
              </span>
            )}
          </div>

          <div className="ocm-card__identity">
            <h3 className="ocm-card__name">{fullName}</h3>
            <p className="ocm-card__sub">
              Roll {rollNo} · Card {cardNo}
            </p>
            <dl className="ocm-card__meta">
              <div>
                <dt>Department</dt>
                <dd>{department}</dd>
              </div>
              {yearSemester && (
                <div>
                  <dt>Semester</dt>
                  <dd>{yearSemester}</dd>
                </div>
              )}
              <div className={yearSemester ? 'ocm-card__meta-wide' : undefined}>
                <dt>Hostel &amp; Room</dt>
                <dd>
                  {hostelType} · Room {roomNo}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="ocm-card__schedule">
          <div className="ocm-card__time">
            <span className="ocm-card__label">Gate Exit (From)</span>
            <strong>{formatReadableDate(pass.from_date)}</strong>
            <span className="ocm-card__clock">{cleanText(pass.out_time) || '—'}</span>
          </div>

          <div className="ocm-card__duration">
            <span>
              {totalDays} {totalDays === 1 ? 'Day' : 'Days'}
            </span>
            <ArrowRight size={15} aria-hidden="true" />
          </div>

          <div className="ocm-card__time ocm-card__time--end">
            <span className="ocm-card__label">Expected Return (To)</span>
            <strong>{formatReadableDate(pass.to_date)}</strong>
            <span className="ocm-card__clock">{cleanText(pass.in_time) || '—'}</span>
          </div>
        </div>

        <dl className="ocm-card__details">
          <div className="ocm-card__detail ocm-card__detail--wide">
            <dt>Reason for Leave</dt>
            <dd>{cleanText(pass.reason) || 'Not specified'}</dd>
          </div>
          <div className={`ocm-card__detail ${parentAddress ? '' : 'ocm-card__detail--wide'}`}>
            <dt>Destination Address</dt>
            <dd>{cleanText(pass.destination_address) || 'Not specified'}</dd>
          </div>
          {parentAddress && (
            <div className="ocm-card__detail">
              <dt>Parent&apos;s Residential Address</dt>
              <dd>{parentAddress}</dd>
            </div>
          )}
          <div className="ocm-card__detail">
            <dt>Student Mobile</dt>
            <dd>{studentPhone}</dd>
          </div>
          <div className="ocm-card__detail">
            <dt>Parent SMS ({parentContact.label})</dt>
            <dd>{parentContact.phone}</dd>
          </div>
        </dl>

        {mode === 'saved' && (wardenRemarks || (status === 'Approved' && returnStatus)) && (
          <div className="ocm-card__review">
            {wardenRemarks && (
              <div className="ocm-card__remark">
                {status === 'Rejected' ? (
                  <XCircle size={15} aria-hidden="true" />
                ) : (
                  <BadgeCheck size={15} aria-hidden="true" />
                )}
                <span>
                  <strong>Warden remark:</strong> {wardenRemarks}
                </span>
              </div>
            )}
            {status === 'Approved' && returnStatus && (
              <div className="ocm-card__return">
                <span>Return status:</span>
                <StatusBadge status={returnStatus} />
              </div>
            )}
          </div>
        )}

        <footer className="ocm-card__foot">
          <span className="ocm-card__signed">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>
              {mode === 'preview' ? 'Undertaking signed' : 'Submitted'} · {timestampText}
            </span>
          </span>
          <span className="ocm-card__stamp">
            <IdCard size={14} aria-hidden="true" />
            {mode === 'preview' ? 'Review Before Submit' : 'Official Hostel Record'}
          </span>
        </footer>
      </article>
    </Modal>
  );
}

const STYLES = `/* Shared Digital Outpass Card ---------------------------------------------- */
.ocm-btn-inner {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.ocm-card {
  position: relative;
  isolation: isolate;
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-soft);
  animation: ocm-pop 240ms var(--ease-out) backwards;
}

.ocm-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background-image: var(--gradient-sync);
}

@keyframes ocm-pop {
  from {
    opacity: 0;
    transform: translateY(6px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.ocm-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-3);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--line);
}

.ocm-card__org {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.ocm-card__logo {
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-full);
  object-fit: cover;
  border: 1px solid var(--line);
}

.ocm-card__orgtext {
  display: grid;
  gap: 1px;
  min-width: 0;
}

.ocm-card__overline {
  color: var(--accent-text);
  font-size: var(--text-caption);
  font-weight: 800;
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.ocm-card__college {
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: 600;
  line-height: 1.3;
}

.ocm-card__idwrap {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.ocm-card__id {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 800;
}

.ocm-card__error {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  background: var(--danger-soft);
  border: 1px solid color-mix(in srgb, var(--danger) 35%, transparent);
  border-radius: var(--radius-tile);
  color: var(--text);
  font-size: var(--text-caption);
  font-weight: 600;
  line-height: 1.45;
}

.ocm-card__error svg {
  flex: none;
  margin-top: 1px;
  color: var(--danger);
}

.ocm-card__hero {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  min-width: 0;
}

.ocm-card__photo {
  display: grid;
  place-items: center;
  flex: none;
  width: 88px;
  height: 110px;
  overflow: hidden;
  background: var(--bg-deep);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
  box-shadow: var(--shadow-soft);
}

.ocm-card__photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 18%;
}

.ocm-card__initial {
  color: var(--accent-text);
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 800;
}

.ocm-card__identity {
  display: grid;
  gap: var(--space-1);
  flex: 1 1 0%;
  min-width: 0;
}

.ocm-card__name {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 800;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.ocm-card__sub {
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: 700;
}

.ocm-card__meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2) var(--space-3);
  margin: var(--space-1) 0 0;
  padding-top: var(--space-2);
  border-top: 1px dashed var(--line);
}

.ocm-card__meta > div {
  display: grid;
  gap: 1px;
  min-width: 0;
}

.ocm-card__meta-wide {
  grid-column: 1 / -1;
}

.ocm-card__meta dt {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: 600;
}

.ocm-card__meta dd {
  margin: 0;
  color: var(--text);
  font-size: var(--text-caption);
  font-weight: 700;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.ocm-card__schedule {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background: var(--bg-deep);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
}

.ocm-card__time {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.ocm-card__time--end {
  text-align: right;
}

.ocm-card__label {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: 600;
}

.ocm-card__time strong {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 800;
}

.ocm-card__clock {
  color: var(--accent-text);
  font-size: var(--text-caption);
  font-weight: 700;
}

.ocm-card__duration {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px var(--space-3);
  background: var(--success-soft);
  border: 1px solid color-mix(in srgb, var(--success) 32%, transparent);
  border-radius: var(--radius-full);
  color: var(--success);
  font-size: var(--text-caption);
  font-weight: 800;
  white-space: nowrap;
}

.ocm-card__details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3) var(--space-4);
  margin: 0;
  padding: var(--space-3) var(--space-4);
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
}

.ocm-card__detail {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.ocm-card__detail--wide {
  grid-column: 1 / -1;
}

.ocm-card__detail dt {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: 700;
}

.ocm-card__detail dd {
  margin: 0;
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.ocm-card__review {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  background: var(--bg-deep);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
}

.ocm-card__remark {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  color: var(--text);
  font-size: var(--text-caption);
  line-height: 1.45;
}

.ocm-card__remark svg {
  flex: none;
  margin-top: 2px;
  color: var(--accent-text);
}

.ocm-card__return {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: 700;
}

.ocm-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-3);
  padding-top: var(--space-2);
  border-top: 1px dashed var(--line);
}

.ocm-card__signed {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--success);
  font-size: var(--text-caption);
  font-weight: 700;
}

.ocm-card__stamp {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px var(--space-3);
  background: var(--verified-soft);
  border-radius: var(--radius-full);
  color: var(--verified);
  font-size: var(--text-caption);
  font-weight: 700;
}

@media (max-width: 560px) {
  .ocm-card {
    padding: var(--space-3);
  }

  .ocm-card__hero {
    gap: var(--space-3);
  }

  .ocm-card__photo {
    width: 76px;
    height: 95px;
  }

  .ocm-card__meta,
  .ocm-card__details {
    grid-template-columns: minmax(0, 1fr);
  }

  .ocm-card__schedule {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
  }

  .ocm-card__time--end {
    text-align: left;
  }

  .ocm-card__duration {
    justify-self: start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ocm-card {
    animation: none;
  }
}
`;
