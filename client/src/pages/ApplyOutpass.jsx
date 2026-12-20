import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Home,
  LockKeyhole,
  MapPin,
  MessageSquare,
  Phone,
  RotateCcw,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import OutpassCardModal from '../components/OutpassCardModal';
import { Button, Card, Input, Modal, Select } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const YEAR_SEMESTERS = [
  '(FE) 1st Semester',
  '(FE) 2nd Semester',
  '(SE) 3rd Semester',
  '(SE) 4th Semester',
  '(TE) 5th Semester',
  '(TE) 6th Semester',
  '(BE) 7th Semester',
  '(BE) 8th Semester',
];

const TIME_SLOTS = [
  '06:00 AM',
  '06:30 AM',
  '07:00 AM',
  '07:30 AM',
  '08:00 AM',
  '08:30 AM',
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
  '12:30 PM',
  '01:00 PM',
  '01:30 PM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '03:30 PM',
  '04:00 PM',
  '04:30 PM',
  '05:00 PM',
  '05:30 PM',
  '06:00 PM',
  '06:30 PM',
  '07:00 PM',
  '07:30 PM',
  '08:00 PM',
  '08:30 PM',
  '09:00 PM',
  '09:30 PM',
  '10:00 PM',
];

const QUICK_REASONS = [
  'Documentation',
  'Family function',
  'Medical reason',
  'Semester break',
  'Home visit',
];

const DEFAULT_OUT_TIME = '08:30 AM';
const DEFAULT_IN_TIME = '06:00 PM';

function createInitialForm() {
  return {
    year_semester: '',
    from_date: '',
    to_date: '',
    out_time: DEFAULT_OUT_TIME,
    in_time: DEFAULT_IN_TIME,
    reason: '',
    destination_address: '',
    parent_address: '',
    undertaking_accepted: false,
  };
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function getTodayIsoLocal() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleanText(value));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return utc;
}

function computeInclusiveDays(fromDate, toDate) {
  const fromUtc = parseIsoDate(fromDate);
  const toUtc = parseIsoDate(toDate);
  if (fromUtc === null || toUtc === null || toUtc < fromUtc) return 0;
  return Math.round((toUtc - fromUtc) / 86400000) + 1;
}

function formatReadableDate(value) {
  const utc = parseIsoDate(value);
  if (utc === null) return '';
  return new Date(utc).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatDateRange(fromDate, toDate) {
  const fromLabel = formatReadableDate(fromDate);
  const toLabel = formatReadableDate(toDate);
  if (!fromLabel || !toLabel) return '';
  if (fromDate === toDate) return fromLabel;
  return `${fromLabel} – ${toLabel}`;
}

export default function ApplyOutpass() {
  const navigate = useNavigate();
  const { profile, isProfileComplete, accessToken } = useAuth();

  const [form, setForm] = useState(createInitialForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [errorTick, setErrorTick] = useState(0);
  const [previewPass, setPreviewPass] = useState(null);
  const [submittedPass, setSubmittedPass] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const alertRef = useRef(null);
  const reasonId = useId();
  const destinationId = useId();
  const parentAddressId = useId();
  const undertakingId = useId();

  const todayIso = getTodayIsoLocal();

  useEffect(() => {
    if (errorTick > 0) {
      alertRef.current?.focus();
    }
  }, [errorTick]);

  const totalDays = useMemo(
    () => computeInclusiveDays(form.from_date, form.to_date),
    [form.from_date, form.to_date],
  );

  const isMedicalReason = useMemo(
    () => /\b(medical|doctor|hospital|clinic|sick|fever|health|checkup)\b/i.test(form.reason),
    [form.reason],
  );

  const stepStates = useMemo(() => {
    const step1Done = Boolean(cleanText(form.year_semester));
    const step2Done =
      totalDays > 0 &&
      Boolean(cleanText(form.out_time)) &&
      Boolean(cleanText(form.in_time)) &&
      cleanText(form.reason).length >= 3;
    const step3Done =
      cleanText(form.destination_address).length >= 5 &&
      cleanText(form.parent_address).length >= 5;
    const step4Done = Boolean(form.undertaking_accepted);

    return [
      { id: 'apply-step-1', number: 1, title: 'Student Details', done: step1Done },
      { id: 'apply-step-2', number: 2, title: 'Leave Schedule', done: step2Done },
      { id: 'apply-step-3', number: 3, title: 'Contact & Address', done: step3Done },
      { id: 'apply-step-4', number: 4, title: 'Undertaking', done: step4Done },
    ];
  }, [form, totalDays]);

  const activeStepNumber = useMemo(() => {
    const firstIncomplete = stepStates.find((step) => !step.done);
    return firstIncomplete ? firstIncomplete.number : 4;
  }, [stepStates]);

  const verifiedIdentity = useMemo(
    () => [
      { label: 'Full Name of Applicant', value: cleanText(profile?.full_name) || 'Not set' },
      { label: 'Roll / Enrollment Number', value: cleanText(profile?.roll_no) || 'Not set' },
      { label: 'Branch / Department', value: cleanText(profile?.department) || 'Not set' },
      {
        label: 'Leaving Form Card No.',
        value: cleanText(profile?.leaving_form_card_no) || 'Not set',
      },
      { label: 'Hostel Building / Type', value: cleanText(profile?.hostel_type) || 'Not set' },
      { label: 'Room Number', value: cleanText(profile?.room_no) || 'Not set' },
    ],
    [profile],
  );

  const primaryParentContact = useMemo(() => {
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
  }, [profile]);

  const updateField = (key, value) => {
    setForm((previous) => {
      const next = { ...previous, [key]: value };
      if (key === 'from_date' && next.to_date && next.to_date < value) {
        next.to_date = value;
      }
      return next;
    });

    setErrors((previous) => {
      if (!previous[key] && !(key === 'from_date' && previous.to_date)) return previous;
      const next = { ...previous };
      delete next[key];
      if (key === 'from_date') delete next.to_date;
      return next;
    });

    setFormError('');
  };

  const handleQuickReason = (chip) => {
    updateField('reason', chip);
  };

  const handleCopyDestination = () => {
    const destination = cleanText(form.destination_address);
    if (!destination) return;
    updateField('parent_address', destination);
  };

  const handleReset = () => {
    setForm(createInitialForm());
    setErrors({});
    setFormError('');
  };

  const jumpToStep = (elementId) => {
    const node = document.getElementById(elementId);
    if (!node) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const validate = () => {
    const nextErrors = {};
    const fromUtc = parseIsoDate(form.from_date);
    const toUtc = parseIsoDate(form.to_date);
    const todayUtc = parseIsoDate(todayIso);

    if (!YEAR_SEMESTERS.includes(form.year_semester)) {
      nextErrors.year_semester = 'Select your current year and semester.';
    }

    if (fromUtc === null) {
      nextErrors.from_date = 'Select your leave start date.';
    } else if (todayUtc !== null && fromUtc < todayUtc) {
      nextErrors.from_date = 'From Date cannot be in the past.';
    }

    if (toUtc === null) {
      nextErrors.to_date = 'Select your expected return date.';
    } else if (fromUtc !== null && toUtc < fromUtc) {
      nextErrors.to_date = 'To Date must be on or after the From Date.';
    }

    if (!cleanText(form.out_time)) {
      nextErrors.out_time = 'Select your gate exit time.';
    }

    if (!cleanText(form.in_time)) {
      nextErrors.in_time = 'Select your expected return time.';
    }

    const reasonText = cleanText(form.reason);
    if (reasonText.length < 3) {
      nextErrors.reason = 'Enter a brief reason for your leave (at least 3 characters).';
    } else if (reasonText.length > 500) {
      nextErrors.reason = 'Keep your reason under 500 characters.';
    }

    const destinationText = cleanText(form.destination_address);
    if (destinationText.length < 5) {
      nextErrors.destination_address = 'Enter a reachable destination address during leave.';
    } else if (destinationText.length > 400) {
      nextErrors.destination_address = 'Keep the destination address under 400 characters.';
    }

    const parentAddressText = cleanText(form.parent_address);
    if (parentAddressText.length < 5) {
      nextErrors.parent_address = "Enter your parent's residential address.";
    } else if (parentAddressText.length > 400) {
      nextErrors.parent_address = "Keep parent's residential address under 400 characters.";
    }

    if (!form.undertaking_accepted) {
      nextErrors.undertaking_accepted =
        'Confirm the student undertaking before submitting your outpass.';
    }

    return nextErrors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setFormError('Please check the highlighted fields before previewing your leave request.');
      setErrorTick((tick) => tick + 1);
      return;
    }

    setFormError('');
    setSubmitError('');
    setPreviewPass({
      id: 'NEW',
      status: 'Pending',
      submittedAt: new Date().toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }),
      year_semester: form.year_semester,
      from_date: form.from_date,
      to_date: form.to_date,
      total_days: totalDays,
      out_time: form.out_time,
      in_time: form.in_time,
      reason: cleanText(form.reason),
      destination_address: cleanText(form.destination_address),
      parent_address: cleanText(form.parent_address),
      undertaking_accepted: form.undertaking_accepted,
    });
  };

  const handleConfirmSubmit = async () => {
    if (!previewPass || submitting) return;

    if (!accessToken) {
      setSubmitError('Your session has expired. Sign in again to submit your leave.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');

    const apiPayload = {
      year_semester: previewPass.year_semester,
      from_date: previewPass.from_date,
      to_date: previewPass.to_date,
      out_time: previewPass.out_time,
      in_time: previewPass.in_time,
      reason: previewPass.reason,
      destination_address: previewPass.destination_address,
      parent_address: previewPass.parent_address,
      undertaking_accepted: previewPass.undertaking_accepted,
    };

    try {
      const response = await fetch(`${API_BASE}/api/outpasses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(apiPayload),
      });
      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (body.fields && Object.keys(body.fields).length > 0) {
          setErrors(body.fields);
          setFormError(
            body.message || 'Please check the highlighted fields and try again.',
          );
          setErrorTick((tick) => tick + 1);
          setPreviewPass(null);
          return;
        }

        setSubmitError(
          body.message || 'Could not submit your outpass right now. Please try again.',
        );
        return;
      }

      const created = body.outpass ?? {};
      setSubmittedPass({
        id: created.id ?? previewPass.id,
        dates: formatDateRange(
          created.from_date || previewPass.from_date,
          created.to_date || previewPass.to_date,
        ),
        days: created.total_days ?? previewPass.total_days,
        destination: created.destination_address || previewPass.destination_address,
      });
      setPreviewPass(null);
      handleReset();
    } catch {
      setSubmitError(
        'We could not reach the hostel server. Check your connection and try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const dateRangeLabel = formatDateRange(form.from_date, form.to_date);
  const summaryParts = [
    dateRangeLabel && `${dateRangeLabel} (${totalDays} ${totalDays === 1 ? 'Day' : 'Days'})`,
    form.out_time && form.in_time && `${form.out_time} – ${form.in_time}`,
    cleanText(form.destination_address),
  ].filter(Boolean);

  if (!isProfileComplete) {
    return (
      <div className="apply-page">
        <style href="apply-outpass" precedence="default">{STYLES}</style>
        <Card variant="glass" className="apply-gate apply-in">
          <span className="apply-gate__icon" aria-hidden="true">
            <LockKeyhole size={24} />
          </span>
          <div className="apply-gate__copy">
            <p className="t-overline apply-eyebrow">Profile required</p>
            <h1 className="apply-gate__title">Complete your hostel profile first</h1>
            <p className="apply-gate__text">
              Your roll number, room number, hostel block, and parent contacts are attached
              automatically to every leave application. Complete those details once to unlock the
              outpass form.
            </p>
          </div>
          <Link className="apply-gate__link" to="/student/profile">
            <Button size="lg">Go to Hostel Profile</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="apply-page">
      <style href="apply-outpass" precedence="default">{STYLES}</style>

      {/* Header card ---------------------------------------------------------- */}
      <section className="apply-hero apply-in" aria-labelledby="apply-title">
        <span className="apply-hero__glow" aria-hidden="true" />
        <div className="apply-hero__main">
          <span className="apply-hero__tile" aria-hidden="true">
            <Building2 size={24} />
          </span>
          <div className="apply-hero__copy">
            <p className="t-overline apply-eyebrow">Official leave application form</p>
            <h1 className="apply-hero__title" id="apply-title">
              Student Outpass Application
            </h1>
            <p className="apply-hero__sub">
              Govt. College of Engineering &amp; Research, Avasari (Khurd) — Hostel Leave Portal
            </p>
          </div>
        </div>

        <div className="apply-hero__meta">
          <span className="apply-pill apply-pill--preview">
            <ShieldCheck size={15} aria-hidden="true" />
            Direct Warden Sync
          </span>
        </div>
      </section>

      {/* 4-step progress strip ------------------------------------------------ */}
      <nav className="apply-steps apply-in" aria-label="Application sections">
        {stepStates.map((step) => {
          const isCurrent = step.number === activeStepNumber && !step.done;
          return (
            <button
              key={step.id}
              type="button"
              className={[
                'apply-step',
                step.done && 'apply-step--done',
                isCurrent && 'apply-step--active',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => jumpToStep(step.id)}
            >
              <span className="apply-step__num" aria-hidden="true">
                {step.done ? <Check size={14} strokeWidth={2.5} /> : step.number}
              </span>
              <span className="apply-step__text">
                <span className="apply-step__overline">Step {step.number}</span>
                <span className="apply-step__label">{step.title}</span>
              </span>
            </button>
          );
        })}
      </nav>

      {/* Main 4-section form -------------------------------------------------- */}
      <form className="apply-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div ref={alertRef} className="apply-alert" role="alert" tabIndex={-1}>
            <AlertCircle size={18} aria-hidden="true" />
            <p>{formError}</p>
          </div>
        )}

        {/* Section A — 1. Student Details ------------------------------------- */}
        <section id="apply-step-1" className="apply-card apply-in" aria-labelledby="sec-student">
          <header className="apply-card__head">
            <span className="apply-card__badge" aria-hidden="true">
              A
            </span>
            <div className="apply-card__heading">
              <h2 className="apply-card__title" id="sec-student">
                1. Student Details
              </h2>
              <p className="apply-card__note">
                Verified from your hostel profile. Auto-attached to prevent tampering.
              </p>
            </div>
            <Link className="apply-card__edit" to="/student/profile">
              Edit in Profile
            </Link>
          </header>

          <div className="apply-verified">
            <div className="apply-verified__head">
              <span className="apply-verified__tag">
                <LockKeyhole size={14} aria-hidden="true" />
                Verified Hostel Identity
              </span>
              <span className="apply-verified__count">Items 1–5</span>
            </div>

            <dl className="apply-identity">
              {verifiedIdentity.map((item) => (
                <div key={item.label} className="apply-identity__item">
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="apply-grid">
            <Select
              label="Year & Semester"
              name="year_semester"
              placeholder="Select current year & semester"
              value={form.year_semester}
              onChange={(event) => updateField('year_semester', event.target.value)}
              error={errors.year_semester}
              hint="Included on your official leave application sheet."
            >
              {YEAR_SEMESTERS.map((semester) => (
                <option key={semester} value={semester}>
                  {semester}
                </option>
              ))}
            </Select>
          </div>
        </section>

        {/* Section B — 2. Leave Schedule -------------------------------------- */}
        <section id="apply-step-2" className="apply-card apply-in" aria-labelledby="sec-schedule">
          <header className="apply-card__head">
            <span className="apply-card__badge" aria-hidden="true">
              B
            </span>
            <div className="apply-card__heading">
              <h2 className="apply-card__title" id="sec-schedule">
                2. Leave Schedule
              </h2>
              <p className="apply-card__note">
                Specify your exact period of leave, gate exit/return timings, and reason.
              </p>
            </div>
            <span className="apply-card__items">Items 6–8</span>
          </header>

          <div className="apply-subhead">
            <CalendarDays size={15} aria-hidden="true" />
            <span>6 &amp; 7. Period of Leave &amp; Total Days</span>
          </div>

          <div className="apply-grid apply-grid--dates">
            <Input
              label="6. From Date"
              name="from_date"
              type="date"
              min={todayIso}
              value={form.from_date}
              onChange={(event) => updateField('from_date', event.target.value)}
              error={errors.from_date}
            />

            <Input
              label="To Date"
              name="to_date"
              type="date"
              min={form.from_date || todayIso}
              value={form.to_date}
              onChange={(event) => updateField('to_date', event.target.value)}
              error={errors.to_date}
            />

            <div className="apply-days" aria-live="polite">
              <span className="apply-days__label">7. Number of Days</span>
              <div className={`apply-days__box ${totalDays > 0 ? 'apply-days__box--ready' : ''}`}>
                <strong>{totalDays > 0 ? totalDays : '—'}</strong>
                <span>{totalDays === 1 ? 'Day' : 'Days'}</span>
              </div>
              <span className="apply-days__hint">Auto-calculated from selected dates</span>
            </div>
          </div>

          <div className="apply-subhead">
            <Clock3 size={15} aria-hidden="true" />
            <span>Gate Exit &amp; Return Timings</span>
          </div>

          <div className="apply-grid">
            <Select
              label="Outgoing Time (Gate Exit)"
              name="out_time"
              value={form.out_time}
              onChange={(event) => updateField('out_time', event.target.value)}
              error={errors.out_time}
            >
              {TIME_SLOTS.map((slot) => (
                <option key={`out-${slot}`} value={slot}>
                  {slot}
                </option>
              ))}
            </Select>

            <Select
              label="Incoming Time (Expected Return)"
              name="in_time"
              value={form.in_time}
              onChange={(event) => updateField('in_time', event.target.value)}
              error={errors.in_time}
            >
              {TIME_SLOTS.map((slot) => (
                <option key={`in-${slot}`} value={slot}>
                  {slot}
                </option>
              ))}
            </Select>
          </div>

          <div className="apply-subhead">
            <MessageSquare size={15} aria-hidden="true" />
            <span>8. Reason for Leave</span>
          </div>

          <div className="apply-field">
            <label className="apply-field__label" htmlFor={reasonId}>
              Reason
            </label>
            <textarea
              id={reasonId}
              name="reason"
              rows={3}
              maxLength={500}
              className={`apply-textarea ${errors.reason ? 'apply-textarea--invalid' : ''}`}
              placeholder="Explain clearly why you need leave (or tap a Quick Fill option below)…"
              value={form.reason}
              onChange={(event) => updateField('reason', event.target.value)}
              aria-invalid={errors.reason ? true : undefined}
              aria-describedby={errors.reason ? `${reasonId}-error` : undefined}
            />
            {errors.reason && (
              <span className="apply-field__error" id={`${reasonId}-error`} role="alert">
                {errors.reason}
              </span>
            )}
          </div>

          <div className="apply-quick">
            <span className="apply-quick__label">Quick fill:</span>
            <div className="apply-quick__list" role="group" aria-label="Quick fill leave reasons">
              {QUICK_REASONS.map((chip) => {
                const selected = cleanText(form.reason).toLowerCase() === chip.toLowerCase();
                return (
                  <button
                    key={chip}
                    type="button"
                    className={`apply-chip ${selected ? 'apply-chip--active' : ''}`}
                    onClick={() => handleQuickReason(chip)}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section C — 3. Contact & Address Details --------------------------- */}
        <section id="apply-step-3" className="apply-card apply-in" aria-labelledby="sec-contact">
          <header className="apply-card__head">
            <span className="apply-card__badge" aria-hidden="true">
              C
            </span>
            <div className="apply-card__heading">
              <h2 className="apply-card__title" id="sec-contact">
                3. Contact &amp; Address Details
              </h2>
              <p className="apply-card__note">
                Reachable destination address and verified parent numbers for automated gate alerts.
              </p>
            </div>
            <span className="apply-card__items">Items 9–10</span>
          </header>

          <div className="apply-contact-cols">
            {/* 9. Address During Leave */}
            <div className="apply-panel">
              <div className="apply-subhead">
                <MapPin size={15} aria-hidden="true" />
                <span>9. Address During Leave</span>
              </div>

              <div className="apply-field">
                <label className="apply-field__label" htmlFor={destinationId}>
                  Destination Address
                </label>
                <textarea
                  id={destinationId}
                  name="destination_address"
                  rows={3}
                  maxLength={400}
                  className={`apply-textarea ${
                    errors.destination_address ? 'apply-textarea--invalid' : ''
                  }`}
                  placeholder="House / flat no., street, city or village, PIN code…"
                  value={form.destination_address}
                  onChange={(event) => updateField('destination_address', event.target.value)}
                  aria-invalid={errors.destination_address ? true : undefined}
                  aria-describedby={
                    errors.destination_address ? `${destinationId}-error` : undefined
                  }
                />
                {errors.destination_address && (
                  <span
                    className="apply-field__error"
                    id={`${destinationId}-error`}
                    role="alert"
                  >
                    {errors.destination_address}
                  </span>
                )}
              </div>

              <div className="apply-readonly-phone">
                <span className="apply-readonly-phone__label">
                  <Phone size={14} aria-hidden="true" />
                  Student Mobile Number (Verified)
                </span>
                <strong className="apply-readonly-phone__value">
                  {cleanText(profile?.student_phone) || 'Not set'}
                </strong>
              </div>
            </div>

            {/* 10. Parent / Guardian Details */}
            <div className="apply-panel">
              <div className="apply-panel__top">
                <div className="apply-subhead">
                  <Home size={15} aria-hidden="true" />
                  <span>10. Parent / Guardian Details</span>
                </div>
                {cleanText(form.destination_address) && (
                  <button
                    type="button"
                    className="apply-copy-btn"
                    onClick={handleCopyDestination}
                  >
                    Same as destination
                  </button>
                )}
              </div>

              <div className="apply-field">
                <label className="apply-field__label" htmlFor={parentAddressId}>
                  Parent&apos;s Residential Address
                </label>
                <textarea
                  id={parentAddressId}
                  name="parent_address"
                  rows={3}
                  maxLength={400}
                  className={`apply-textarea ${
                    errors.parent_address ? 'apply-textarea--invalid' : ''
                  }`}
                  placeholder="Permanent home address of parent / guardian…"
                  value={form.parent_address}
                  onChange={(event) => updateField('parent_address', event.target.value)}
                  aria-invalid={errors.parent_address ? true : undefined}
                  aria-describedby={errors.parent_address ? `${parentAddressId}-error` : undefined}
                />
                {errors.parent_address && (
                  <span
                    className="apply-field__error"
                    id={`${parentAddressId}-error`}
                    role="alert"
                  >
                    {errors.parent_address}
                  </span>
                )}
              </div>

              <div className="apply-readonly-phone">
                <span className="apply-readonly-phone__label">
                  <UserCheck size={14} aria-hidden="true" />
                  Parent&apos;s Mobile ({primaryParentContact.label})
                </span>
                <strong className="apply-readonly-phone__value">
                  {primaryParentContact.phone}
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* Section D — 4. Student Undertaking & Submission -------------------- */}
        <section id="apply-step-4" className="apply-card apply-in" aria-labelledby="sec-undertaking">
          <header className="apply-card__head">
            <span className="apply-card__badge" aria-hidden="true">
              D
            </span>
            <div className="apply-card__heading">
              <h2 className="apply-card__title" id="sec-undertaking">
                4. Student Undertaking &amp; Submission
              </h2>
              <p className="apply-card__note">
                Read the hostel leave guidelines carefully and confirm the digital undertaking.
              </p>
            </div>
          </header>

          <div
            className={`apply-notes ${isMedicalReason ? 'apply-notes--medical' : ''}`}
            role="note"
          >
            <div className="apply-notes__title">
              <AlertCircle size={17} aria-hidden="true" />
              <span>Mandatory Hostel Leave Notes</span>
            </div>
            <ol className="apply-notes__list">
              <li>
                Leave application shall be granted by the rector/warden at least one day prior to
                the date of leave.
              </li>
              <li>
                Medical certificate is mandatory to be attached / shown at the hostel office in case
                of leave on medical grounds.
              </li>
            </ol>
          </div>

          <div
            className={`apply-consent ${
              errors.undertaking_accepted ? 'apply-consent--invalid' : ''
            } ${form.undertaking_accepted ? 'apply-consent--checked' : ''}`}
          >
            <label className="apply-consent__label" htmlFor={undertakingId}>
              <input
                id={undertakingId}
                name="undertaking_accepted"
                type="checkbox"
                className="apply-consent__checkbox"
                checked={form.undertaking_accepted}
                onChange={(event) => updateField('undertaking_accepted', event.target.checked)}
                aria-invalid={errors.undertaking_accepted ? true : undefined}
                aria-describedby={
                  errors.undertaking_accepted ? `${undertakingId}-error` : undefined
                }
              />
              <span className="apply-consent__copy">
                <strong>
                  Undertaking: I will be solely responsible for any incident during the period of
                  leave.
                </strong>
                <span>
                  I confirm that my parents are informed of this leave request and my digital
                  submission serves as my official student signature.
                </span>
              </span>
            </label>
            {errors.undertaking_accepted && (
              <span className="apply-field__error" id={`${undertakingId}-error`} role="alert">
                {errors.undertaking_accepted}
              </span>
            )}
          </div>

          {/* Live Outpass Summary Strip */}
          <div className="apply-summary" aria-live="polite">
            <span className="apply-summary__tag">
              <span className="apply-summary__dot" aria-hidden="true" />
              Live Outpass Summary
            </span>
            <p className="apply-summary__text">
              {summaryParts.length > 0
                ? summaryParts.join(' · ')
                : 'Fill dates, timings, and destination to see summary…'}
            </p>
          </div>

          <footer className="apply-actions">
            <p className="apply-actions__route">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>Digital application is routed to the Hostel Warden Dashboard.</span>
            </p>
            <div className="apply-actions__btns">
              <Button variant="secondary" size="md" onClick={handleReset}>
                <span className="apply-btn-inner">
                  <RotateCcw size={17} aria-hidden="true" />
                  Reset
                </span>
              </Button>
              <Button type="submit" size="lg">
                <span className="apply-btn-inner">
                  <Send size={17} aria-hidden="true" />
                  Preview Leave Request
                </span>
              </Button>
            </div>
          </footer>
        </section>
      </form>

      {/* Outpass Flash Card Confirmation Modal -------------------------------- */}
      <OutpassCardModal
        open={Boolean(previewPass)}
        onClose={() => {
          setSubmitError('');
          setPreviewPass(null);
        }}
        profile={profile}
        pass={previewPass}
        mode="preview"
        submitting={submitting}
        error={submitError}
        onConfirm={handleConfirmSubmit}
      />

      {/* Leave Submitted Successfully Popup ----------------------------------- */}
      <Modal
        open={Boolean(submittedPass)}
        onClose={() => setSubmittedPass(null)}
        title="Application Status"
        size="sm"
        variant="glass"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setSubmittedPass(null);
                navigate('/student');
              }}
            >
              Go to Dashboard
            </Button>
            <Button onClick={() => setSubmittedPass(null)}>Done</Button>
          </>
        }
      >
        {submittedPass && (
          <div className="apply-success">
            <style href="apply-success-pop" precedence="default">{SUCCESS_STYLES}</style>
            <span className="apply-success__icon" aria-hidden="true">
              <CheckCircle2 size={28} strokeWidth={2.2} />
            </span>
            <h3 className="apply-success__title">Leave Submitted Successfully</h3>
            <p className="apply-success__text">
              Your outpass <strong>#{submittedPass.id}</strong> for{' '}
              <strong>
                {submittedPass.dates} ({submittedPass.days}{' '}
                {submittedPass.days === 1 ? 'Day' : 'Days'})
              </strong>{' '}
              to {submittedPass.destination} has been submitted for Warden approval.
            </p>
            <span className="apply-success__pill">
              <ShieldCheck size={15} aria-hidden="true" />
              Saved to Hostel Portal · Pending Review
            </span>
          </div>
        )}
      </Modal>
    </div>
  );
}

const SUCCESS_STYLES = `/* Leave Submitted Successfully popup --------------------------------------- */
.apply-success {
  display: grid;
  justify-items: center;
  gap: var(--space-3);
  padding: var(--space-2) 0;
  text-align: center;
}

.apply-success__icon {
  display: grid;
  place-items: center;
  width: 60px;
  height: 60px;
  border-radius: var(--radius-full);
  background: var(--success-soft);
  border: 1px solid color-mix(in srgb, var(--success) 35%, transparent);
  color: var(--success);
  animation: apply-success-pop 280ms var(--ease-out) backwards;
}

@keyframes apply-success-pop {
  from {
    opacity: 0;
    transform: scale(0.84);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.apply-success__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 800;
  line-height: 1.2;
}

.apply-success__text {
  color: var(--text-muted);
  font-size: 14px;
  line-height: 1.5;
  max-width: 36ch;
}

.apply-success__text strong {
  color: var(--text);
}

.apply-success__pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px var(--space-3);
  background: var(--verified-soft);
  border: 1px solid color-mix(in srgb, var(--verified) 28%, transparent);
  border-radius: var(--radius-full);
  color: var(--verified);
  font-size: var(--text-caption);
  font-weight: 700;
}

@media (prefers-reduced-motion: reduce) {
  .apply-success__icon {
    animation: none;
  }
}
`;

const STYLES = `/* =============================================================================
   ApplyOutpass.jsx — 4-section Student Outpass Form (tokens.css + Liquid Glass)
   ========================================================================== */

.apply-page {
  display: grid;
  gap: var(--space-5);
  width: 100%;
  max-width: 920px;
  margin: 0 auto;
  min-width: 0;
}

.apply-in {
  animation: apply-rise 680ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

@keyframes apply-rise {
  from {
    opacity: 0;
    transform: translate3d(0, 14px, 0) scale(0.99);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

.apply-eyebrow {
  color: var(--accent-text);
}

/* Header card -------------------------------------------------------------- */
.apply-hero {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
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

.apply-hero::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background-image: var(--gradient-sync);
}

.apply-hero__glow {
  position: absolute;
  top: -90%;
  right: -10%;
  z-index: -1;
  width: min(440px, 70%);
  aspect-ratio: 1;
  background: radial-gradient(
    circle at 50% 50%,
    color-mix(in srgb, var(--accent-a-400) 20%, transparent) 0%,
    transparent 68%
  );
  pointer-events: none;
}

.apply-hero__main {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  min-width: 0;
}

.apply-hero__tile {
  display: grid;
  place-items: center;
  flex: none;
  width: 52px;
  height: 52px;
  border-radius: var(--radius-tile);
  background-image: var(--gradient-primary);
  color: var(--accent-a-ink);
  box-shadow: var(--shadow-primary), inset 0 1px 0 var(--glass-inner);
}

.apply-hero__copy {
  display: grid;
  gap: var(--space-1);
  min-width: 0;
}

.apply-hero__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: clamp(24px, 3.4vw, 30px);
  font-weight: var(--weight-screen-title);
  letter-spacing: var(--tracking-screen-title);
  line-height: 1.15;
}

.apply-hero__sub {
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.45;
}

.apply-hero__meta {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.apply-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 36px;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-full);
  font-size: var(--text-caption);
  font-weight: 700;
  white-space: nowrap;
}

.apply-pill--preview {
  background: var(--verified-soft);
  border: 1px solid color-mix(in srgb, var(--verified) 28%, transparent);
  color: var(--verified);
}

/* 4-step strip ------------------------------------------------------------- */
.apply-steps {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-3);
}

.apply-step {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  min-height: 56px;
  padding: var(--space-2) var(--space-3);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-tile);
  box-shadow: var(--shadow-soft), inset 0 1px 0 var(--glass-inner);
  color: var(--text-muted);
  text-align: left;
  cursor: pointer;
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  transition:
    border-color var(--motion-fade) var(--ease-out),
    transform var(--motion-fade) var(--ease-out),
    background-color var(--motion-fade) var(--ease-out);
}

.apply-step:hover {
  border-color: var(--accent-text);
  transform: translateY(-1px);
}

.apply-step--active {
  border-color: color-mix(in srgb, var(--accent-a) 45%, var(--glass-specular));
  background-color: color-mix(in srgb, var(--accent-soft) 50%, var(--glass-bg));
  color: var(--text);
}

.apply-step--done {
  border-color: color-mix(in srgb, var(--success) 40%, var(--glass-specular));
  color: var(--text);
}

.apply-step__num {
  display: grid;
  place-items: center;
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: var(--radius-full);
  background: var(--bg-deep);
  color: var(--text-muted);
  font-family: var(--font-display);
  font-size: 13px;
  font-weight: 700;
}

.apply-step--active .apply-step__num {
  background-image: var(--gradient-primary);
  color: var(--accent-a-ink);
}

.apply-step--done .apply-step__num {
  background: var(--success-soft);
  color: var(--success);
}

.apply-step__text {
  display: grid;
  min-width: 0;
}

.apply-step__overline {
  font-size: var(--text-caption);
  font-weight: 700;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: var(--text-subtle);
}

.apply-step__label {
  font-size: 14px;
  font-weight: 700;
  color: inherit;
  line-height: 1.25;
}

/* Form & Cards ------------------------------------------------------------- */
.apply-form {
  display: grid;
  gap: var(--space-5);
  min-width: 0;
}

.apply-alert {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background: var(--danger-soft);
  border: 1px solid color-mix(in srgb, var(--danger) 35%, transparent);
  border-radius: var(--radius-tile);
  color: var(--text);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
}

.apply-alert svg {
  flex: none;
  margin-top: 2px;
  color: var(--danger);
}

.apply-card {
  display: grid;
  gap: var(--space-4);
  padding: var(--space-6);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card);
  box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
  scroll-margin-top: var(--space-5);
}

.apply-card__head {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  min-width: 0;
}

.apply-card__badge {
  display: grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-chip);
  background: var(--accent-soft);
  border: 1px solid color-mix(in srgb, var(--accent-a) 22%, transparent);
  color: var(--accent-text);
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 800;
}

.apply-card__heading {
  display: grid;
  gap: 2px;
  flex: 1 1 0%;
  min-width: 180px;
}

.apply-card__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.2px;
  line-height: 1.25;
}

.apply-card__note {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.45;
}

.apply-card__items {
  flex: none;
  padding: 5px var(--space-3);
  background: var(--bg-deep);
  border-radius: var(--radius-full);
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: 700;
  white-space: nowrap;
}

.apply-card__edit {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 var(--space-3);
  border-radius: var(--radius-full);
  background: var(--surface);
  border: 1px solid var(--line);
  color: var(--accent-text);
  font-size: var(--text-caption);
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
  transition: border-color var(--motion-fade) var(--ease-out);
}

.apply-card__edit:hover {
  border-color: var(--accent-text);
}

/* Verified identity panel -------------------------------------------------- */
.apply-verified {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  background: color-mix(in srgb, var(--bg-deep) 70%, transparent);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
}

.apply-verified__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.apply-verified__tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--verified);
  font-size: var(--text-caption);
  font-weight: 700;
}

.apply-verified__count {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: 700;
}

.apply-identity {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3) var(--space-4);
  margin: 0;
}

.apply-identity__item {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.apply-identity__item dt {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: 600;
}

.apply-identity__item dd {
  margin: 0;
  color: var(--text);
  font-size: 14px;
  font-weight: 700;
  overflow-wrap: anywhere;
}

/* Section subheads & grids ------------------------------------------------- */
.apply-subhead {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: 700;
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.apply-subhead svg {
  color: var(--accent-text);
  flex: none;
}

.apply-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: var(--space-4);
}

.apply-grid--dates {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(180px, 0.85fr);
}

/* Number of days tile ------------------------------------------------------ */
.apply-days {
  display: grid;
  gap: var(--space-2);
}

.apply-days__label,
.apply-field__label {
  font-family: var(--font-body);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  color: var(--text-muted);
}

.apply-days__box {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  min-height: 48px;
  padding: 0 var(--space-4);
  background: var(--bg-deep);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
  color: var(--text-muted);
}

.apply-days__box strong {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 800;
  color: var(--text);
}

.apply-days__box span {
  font-size: var(--text-caption);
  font-weight: 700;
}

.apply-days__box--ready {
  background: var(--success-soft);
  border-color: color-mix(in srgb, var(--success) 32%, transparent);
  color: var(--success);
}

.apply-days__box--ready strong {
  color: var(--success);
}

.apply-days__hint {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: 600;
}

/* Textarea fields ---------------------------------------------------------- */
.apply-field {
  display: grid;
  gap: var(--space-2);
  width: 100%;
}

.apply-textarea {
  width: 100%;
  min-height: 92px;
  padding: var(--space-3) var(--space-4);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
  color: var(--text);
  font-family: var(--font-body);
  font-size: var(--text-body);
  font-weight: var(--weight-body);
  line-height: var(--leading-body);
  resize: vertical;
  transition:
    border-color var(--motion-fade) var(--ease-out),
    box-shadow var(--motion-fade) var(--ease-out);
}

.apply-textarea::placeholder {
  color: var(--text-subtle);
}

.apply-textarea:hover {
  border-color: var(--accent-text);
}

.apply-textarea:focus {
  outline: none;
  border-color: var(--accent-text);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.apply-textarea--invalid {
  border-color: var(--danger);
}

.apply-textarea--invalid:focus {
  border-color: var(--danger);
  box-shadow: 0 0 0 3px var(--danger-soft);
}

.apply-field__error {
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  color: var(--danger);
}

/* Quick fill chips --------------------------------------------------------- */
.apply-quick {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
}

.apply-quick__label {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: 700;
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.apply-quick__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.apply-chip {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 var(--space-4);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color var(--motion-fade) var(--ease-out),
    background-color var(--motion-fade) var(--ease-out),
    color var(--motion-fade) var(--ease-out);
}

.apply-chip:hover {
  border-color: var(--accent-text);
  color: var(--text);
}

.apply-chip--active {
  background: var(--accent-soft);
  border-color: color-mix(in srgb, var(--accent-a) 45%, transparent);
  color: var(--accent-text);
  font-weight: 700;
}

/* Contact & Address columns ------------------------------------------------ */
.apply-contact-cols {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.apply-panel {
  display: grid;
  align-content: start;
  gap: var(--space-3);
  padding: var(--space-4);
  background: color-mix(in srgb, var(--bg-deep) 58%, transparent);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
}

.apply-panel__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.apply-copy-btn {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 var(--space-3);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  color: var(--accent-text);
  font-size: var(--text-caption);
  font-weight: 700;
  cursor: pointer;
}

.apply-copy-btn:hover {
  border-color: var(--accent-text);
}

.apply-readonly-phone {
  display: grid;
  gap: 4px;
  padding: var(--space-3) var(--space-4);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
}

.apply-readonly-phone__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: 600;
}

.apply-readonly-phone__value {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

/* Mandatory notes & undertaking -------------------------------------------- */
.apply-notes {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-4);
  background: var(--accent-b-soft);
  border: 1px solid color-mix(in srgb, var(--accent-b-500) 32%, transparent);
  border-radius: var(--radius-tile);
}

.apply-notes--medical {
  border-color: color-mix(in srgb, var(--accent-a) 45%, transparent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent-a) 16%, transparent);
}

.apply-notes__title {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--accent-b-text);
  font-size: var(--text-caption);
  font-weight: 800;
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.apply-notes__list {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding-left: var(--space-5);
  color: var(--text);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.5;
}

.apply-consent {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-4);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
  transition:
    border-color var(--motion-fade) var(--ease-out),
    background-color var(--motion-fade) var(--ease-out);
}

.apply-consent--checked {
  background: var(--success-soft);
  border-color: color-mix(in srgb, var(--success) 38%, transparent);
}

.apply-consent--invalid {
  border-color: var(--danger);
  background: var(--danger-soft);
}

.apply-consent__label {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  min-height: 48px;
  cursor: pointer;
}

.apply-consent__checkbox {
  flex: none;
  width: 22px;
  height: 22px;
  margin-top: 2px;
  accent-color: var(--accent-a);
  cursor: pointer;
}

.apply-consent__copy {
  display: grid;
  gap: 2px;
  color: var(--text);
  font-size: 14px;
  line-height: 1.5;
}

.apply-consent__copy span {
  color: var(--text-muted);
  font-size: var(--text-caption);
}

/* Live Outpass Summary ----------------------------------------------------- */
.apply-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-3) var(--space-4);
  background: var(--bg-deep);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
}

.apply-summary__tag {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: 800;
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.apply-summary__dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  background: var(--success);
}

.apply-summary__text {
  color: var(--text);
  font-size: var(--text-caption);
  font-weight: 600;
}

/* Actions ------------------------------------------------------------------ */
.apply-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-4);
  padding-top: var(--space-2);
  border-top: 1px dashed var(--line);
}

.apply-actions__route {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: 600;
}

.apply-actions__route svg {
  color: var(--verified);
  flex: none;
}

.apply-actions__btns {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.apply-btn-inner {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

/* Incomplete profile gate -------------------------------------------------- */
.apply-gate {
  display: grid;
  justify-items: start;
  gap: var(--space-4);
  padding: var(--space-6);
}

.apply-gate__icon {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: var(--radius-tile);
  background: var(--accent-soft);
  color: var(--accent-text);
}

.apply-gate__copy {
  display: grid;
  gap: var(--space-2);
  max-width: 56ch;
}

.apply-gate__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 800;
}

.apply-gate__text {
  color: var(--text-muted);
  font-size: var(--text-body);
  line-height: var(--leading-body);
}

.apply-gate__link {
  text-decoration: none;
}

/* Responsive --------------------------------------------------------------- */
@media (max-width: 900px) {
  .apply-steps {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .apply-identity {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .apply-grid--dates {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .apply-days {
    grid-column: 1 / -1;
  }

  .apply-contact-cols {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 600px) {
  .apply-hero {
    padding: var(--space-5) var(--space-4);
  }

  .apply-card {
    padding: var(--space-5) var(--space-4);
  }

  .apply-grid,
  .apply-grid--dates,
  .apply-identity {
    grid-template-columns: minmax(0, 1fr);
  }

  .apply-card__head {
    flex-wrap: wrap;
  }

  .apply-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .apply-actions__btns {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    width: 100%;
  }

  .apply-actions__btns .ui-btn {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .apply-in {
    animation: none;
  }

  .apply-step,
  .apply-textarea,
  .apply-chip,
  .apply-consent,
  .apply-card__edit {
    transition: none;
  }

  .apply-step:hover {
    transform: none;
  }
}
`;
