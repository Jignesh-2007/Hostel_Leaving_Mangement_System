import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Camera,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FilePlus2,
  IdCard,
  Loader2,
  LockKeyhole,
  Megaphone,
  Phone,
  Plus,
  Save,
  ShieldCheck,
  UserCheck,
  UserPen,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Card, EmptyState, Input, Select, Skeleton, StatusBadge } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import {
  DEPARTMENTS,
  FORM_FIELDS,
  HOSTEL_TYPES,
  normalizeDepartment,
  PROFILE_FIELDS,
} from '../lib/studentOptions';
import { compressProfilePhoto } from '../lib/studentPhoto';

const API_BASE = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const COUNT_UP_MS = 1100;
const NAME_PATTERN = /^[A-Za-z][A-Za-z .'-]{1,79}$/;
const PHONE_PATTERN = /^\d{10}$/;
const ROLL_NO_PATTERN = /^\d{8}$/;
const ROOM_NO_MAX = 20;
const SAME_PHONE_MESSAGE =
  "Student phone number and Father's phone number cannot be the same.";
const ROLL_NO_TAKEN_MESSAGE = 'This roll number already exists.';

const REQUIRED_KEYS = new Set(PROFILE_FIELDS.map(({ key }) => key));

/* Compact chip wording for the dashboard reminder. One per missing column. */
const PROFILE_CHIP_LABELS = {
  full_name: 'Full name',
  roll_no: 'Roll no',
  department: 'Department',
  leaving_form_card_no: 'Card no',
  hostel_type: 'Hostel type',
  room_no: 'Room no',
  student_phone: 'Mobile',
  father_name: "Father's details",
  father_phone: "Father's phone",
  mother_name: "Mother's details",
  mother_phone: "Mother's phone",
};

const REMINDER_CHIP_LIMIT = 4;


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

// The avatar fallback is the student's own initial letter.
function initialOf(name) {
  const match = cleanText(name)
    .split(/\s+/)
    .find((part) => /[A-Za-z]/.test(part));

  return match ? match[0].toUpperCase() : 'S';
}

function firstNameOf(name) {
  return cleanText(name).split(/\s+/)[0] || 'Student';
}

function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '');
}

// Mirrors the server: strips spaces, a leading +91 and a trunk 0.
function normalizePhone(value) {
  let digits = digitsOnly(value);

  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);

  return digits;
}

function formatRecordDate(value) {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function shortId(value) {
  const text = String(value ?? '');
  return text ? `${text.slice(0, 8)}…` : '';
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

/* Every value below comes straight from a real student_profiles column. */
function profileDetails(profile) {
  return {
    rollNo: cleanText(profile?.roll_no),
    department: cleanText(profile?.department),
    hostelType: cleanText(profile?.hostel_type),
    roomNo: cleanText(profile?.room_no),
    cardNo: cleanText(profile?.leaving_form_card_no),
  };
}

/* Only the columns the form writes are read into the form, so what is shown is
   what is stored. Imported department spellings map to the current option; other
   roster values (for example a legacy hostel block name) stay visible and are
   left untouched unless the student changes them. */
function formFromProfile(profile) {
  const form = {};

  for (const { key } of FORM_FIELDS) {
    const raw = key === 'department' ? normalizeDepartment(profile?.[key]) : profile?.[key];
    form[key] = cleanText(raw);
  }

  return form;
}

function missingProfileFields(profile) {
  return PROFILE_FIELDS.filter(({ key }) => cleanText(profile?.[key]) === '');
}

// Mirrors server/routes/student.routes.js so most mistakes never leave the page.
function validateProfileField(key, value) {
  switch (key) {
    case 'full_name':
      return NAME_PATTERN.test(value) ? '' : 'Enter your full name as printed on your college ID.';
    case 'department':
      return DEPARTMENTS.includes(value) ? '' : 'Choose your department.';
    case 'roll_no':
      return ROLL_NO_PATTERN.test(value)
        ? ''
        : 'Enter the 8-digit roll number from your college ID.';
    case 'leaving_form_card_no':
      return value !== ''
        ? ''
        : 'Enter the leaving form card number, for example BE/COMP/11.';
    case 'hostel_type':
      return HOSTEL_TYPES.includes(value) ? '' : 'Choose Regular or Staff B.';
    case 'room_no':
      // Any normal hostel format (104, B-203, G-12, 305A) is accepted.
      return value !== '' && value.length <= ROOM_NO_MAX
        ? ''
        : 'Enter your room number, for example 104, B-203 or 305A.';
    case 'student_phone':
    case 'father_phone':
    case 'mother_phone':
      return PHONE_PATTERN.test(value) ? '' : 'Enter the 10-digit phone number.';
    case 'father_name':
      return NAME_PATTERN.test(value) ? '' : "Enter your father's full name.";
    case 'mother_name':
      return NAME_PATTERN.test(value) ? '' : "Enter your mother's full name.";
    case 'guardian_name':
      return value === '' || NAME_PATTERN.test(value)
        ? ''
        : "Enter your guardian's full name, or leave it blank.";
    case 'guardian_phone':
      return value === '' || PHONE_PATTERN.test(value)
        ? ''
        : 'Enter the 10-digit guardian phone number, or leave it blank.';
    default:
      return 'This field cannot be edited here.';
  }
}

/* -----------------------------------------------------------------------------
   Profile completion reminder — a cool sapphire → cyan Liquid Glass highlight.
   Not a warning: it is the one onboarding surface on the dashboard, so it keeps
   its own colour family (see --onboarding-* in tokens.css) and shares none of
   the page cards' neutral glass. Guardian fields are optional and never listed.
   -------------------------------------------------------------------------- */
function ProfileReminder({ missing, savedCount, total, onOpen }) {
  const percent = total > 0 ? Math.round((savedCount / total) * 100) : 0;
  const [fill, setFill] = useState(0);

  const shown = missing.slice(0, REMINDER_CHIP_LIMIT);
  const extra = missing.length - shown.length;

  // Grow the bar from zero once the card is on screen, unless motion is reduced.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setFill(percent);
      return undefined;
    }

    const frame = window.requestAnimationFrame(() => setFill(percent));
    return () => window.cancelAnimationFrame(frame);
  }, [percent]);

  return (
    <section
      className="dash-banner dash-in"
      aria-labelledby="dash-banner-title"
      onClick={() => onOpen()}
    >
      <header className="dash-banner__head">
        <span className="dash-banner__icon" aria-hidden="true">
          <UserCheck size={22} strokeWidth={2} />
        </span>

        <div className="dash-banner__heading">
          <h2 className="dash-banner__title" id="dash-banner-title">
            Complete your hostel profile
          </h2>
          <p className="dash-banner__text">
            Finish your remaining details to unlock instant outpass requests.
          </p>
        </div>

        <span className="dash-banner__score" aria-hidden="true">
          {percent}%
        </span>
      </header>

      <Button
        variant="secondary"
        size="md"
        className="dash-banner__cta"
        onClick={(event) => {
          event.stopPropagation();
          onOpen();
        }}
      >
        <span className="dash-banner__cta-label">
          <UserPen size={19} aria-hidden="true" />
          Complete Profile
          <ArrowRight className="dash-banner__arrow" size={18} aria-hidden="true" />
        </span>
      </Button>

      <div className="dash-banner__progress">
        <div
          className="dash-banner__track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={savedCount}
          aria-valuetext={`${percent}% complete`}
          aria-label="Required profile details completed"
        >
          <span className="dash-banner__fill" style={{ width: `${fill}%` }} />
        </div>
        <p className="dash-banner__count">
          {savedCount} of {total} details done
        </p>
      </div>

      <ul className="dash-banner__chips" aria-label="Details still missing">
        {shown.map(({ key, label }) => (
          <li key={key}>
            <button
              type="button"
              className="dash-banner__chip"
              onClick={(event) => {
                event.stopPropagation();
                onOpen(key);
              }}
            >
              {PROFILE_CHIP_LABELS[key] || label}
            </button>
          </li>
        ))}

        {extra > 0 && (
          <li>
            <button
              type="button"
              className="dash-banner__chip dash-banner__chip--more"
              onClick={(event) => {
                event.stopPropagation();
                onOpen(missing[REMINDER_CHIP_LIMIT]?.key);
              }}
            >
              +{extra} more
            </button>
          </li>
        )}
      </ul>
    </section>
  );
}

/* -----------------------------------------------------------------------------
   Profile page — required student, hostel and parent columns + optional guardian
   -------------------------------------------------------------------------- */
function ProfilePanel() {
  const { profile, email, updateProfile, updatePhoto, checkRollNumber, isProfileComplete } =
    useAuth();
  const location = useLocation();

  const [form, setForm] = useState(() => formFromProfile(profile));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [brokenPhoto, setBrokenPhoto] = useState('');
  const fileInputRef = useRef(null);
  const syncedSignature = useRef('');
  const rollCheckRef = useRef(0);

  // Reset the form only when a stored column actually changes. A photo upload
  // refreshes resolved_photo_url, and that must never wipe typed-in edits.
  useEffect(() => {
    const signature = FORM_FIELDS.map(({ key }) => cleanText(profile?.[key])).join('|');
    if (syncedSignature.current === signature) return;
    syncedSignature.current = signature;
    setForm(formFromProfile(profile));
  }, [profile]);

  // The toast floats over content, so it clears itself after a few seconds.
  useEffect(() => {
    if (!savedMessage) return undefined;
    const timer = window.setTimeout(() => setSavedMessage(''), 6000);
    return () => window.clearTimeout(timer);
  }, [savedMessage]);

  // A chip on the dashboard reminder asks for one specific field: scroll it into
  // view and put the cursor there, so the student can type straight away.
  useEffect(() => {
    const field = location.state?.focusField;
    if (!field) return undefined;

    const frame = window.requestAnimationFrame(() => {
      const input = document.querySelector(`[name="${field}"]`);
      if (!input) return;

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      input.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' });
      input.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [location.state]);

  // A roll number is unique per resident. Once 8 digits are typed, ask the server
  // (debounced) so the message appears under the field before Save is pressed.
  useEffect(() => {
    // Bump on every keystroke so an in-flight answer for an old value is ignored.
    const ticket = rollCheckRef.current + 1;
    rollCheckRef.current = ticket;

    const rollNo = cleanText(form.roll_no);

    if (!ROLL_NO_PATTERN.test(rollNo) || rollNo === cleanText(profile?.roll_no)) {
      return undefined;
    }

    const timer = window.setTimeout(async () => {
      const available = await checkRollNumber(rollNo);
      if (rollCheckRef.current !== ticket || available !== false) return;

      setErrors((previous) => ({ ...previous, roll_no: ROLL_NO_TAKEN_MESSAGE }));
    }, 500);

    return () => window.clearTimeout(timer);
  }, [form.roll_no, profile?.roll_no, checkRollNumber]);

  const fullName = cleanText(profile?.full_name) || 'Hostel Student';
  const complete = isProfileComplete;
  const missing = missingProfileFields(profile);
  const savedCount = PROFILE_FIELDS.length - missing.length;

  const storedPhoto = cleanText(profile?.resolved_photo_url);
  const shownPhoto = photoPreview || (storedPhoto && brokenPhoto !== storedPhoto ? storedPhoto : '');

  const storedHostelType = cleanText(profile?.hostel_type);
  const hostelOptions =
    storedHostelType && !HOSTEL_TYPES.includes(storedHostelType)
      ? [...HOSTEL_TYPES, storedHostelType]
      : HOSTEL_TYPES;

  // Auto / read-only columns, shown exactly as stored.
  const record = [
    {
      label: 'Student record ID',
      value: cleanText(profile?.id),
      display: shortId(profile?.id),
    },
    {
      label: 'Auth user ID',
      value: cleanText(profile?.auth_user_id),
      display: shortId(profile?.auth_user_id),
    },
    { label: 'Gmail', value: email, display: email },
    {
      label: 'Account status',
      value: profile?.is_active ? 'Active' : 'Inactive',
      display: profile?.is_active ? 'Active' : 'Inactive',
    },
    {
      label: 'Created',
      value: cleanText(profile?.created_at),
      display: formatRecordDate(profile?.created_at),
    },
  ].filter((fact) => fact.value);

  const updateField = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      const next = { ...previous };
      delete next[key];

      // The same-number error belongs to both phone fields.
      if (key === 'student_phone' || key === 'father_phone') {
        const partner = key === 'student_phone' ? 'father_phone' : 'student_phone';
        if (next[partner] === SAME_PHONE_MESSAGE) delete next[partner];
      }

      return next;
    });
    setFormError('');
    setSavedMessage('');
  };

  const handlePhoneChange = (key, raw) => {
    const digits = digitsOnly(raw);
    updateField(key, digits.length > 10 ? normalizePhone(digits).slice(0, 10) : digits.slice(0, 10));
  };

  const handlePhotoPick = () => {
    if (!photoBusy) fileInputRef.current?.click();
  };

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file || photoBusy) return;

    setPhotoError('');

    let dataUrl;
    try {
      dataUrl = await compressProfilePhoto(file);
    } catch (error) {
      setPhotoError(error.message);
      return;
    }

    // Preview immediately, then persist the compressed image.
    setPhotoPreview(dataUrl);
    setBrokenPhoto('');
    setPhotoBusy(true);
    const result = await updatePhoto(dataUrl);
    setPhotoBusy(false);

    if (!result.ok) {
      setPhotoPreview('');
      setPhotoError(result.message);
      return;
    }

    setPhotoPreview('');
    setSavedMessage('Profile photo updated.');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    // Only changed fields are sent, so an imported roster value that is not one
    // of the current options never blocks saving the rest of the form.
    const stored = formFromProfile(profile);
    const payload = {};
    const nextErrors = {};

    for (const { key } of FORM_FIELDS) {
      const value =
        key === 'full_name'
          ? cleanText(form[key]).replace(/\s+/g, ' ')
          : cleanText(form[key]);

      if (REQUIRED_KEYS.has(key) && !value) {
        nextErrors[key] = 'This detail is needed to complete your profile.';
        continue;
      }

      if (value === stored[key]) continue;

      const message = validateProfileField(key, value);
      if (message) nextErrors[key] = message;
      else payload[key] = value;
    }

    const studentPhone = normalizePhone(form.student_phone);
    const fatherPhone = normalizePhone(form.father_phone);

    if (studentPhone && studentPhone === fatherPhone) {
      nextErrors.student_phone = SAME_PHONE_MESSAGE;
      nextErrors.father_phone = SAME_PHONE_MESSAGE;
    }

    setErrors(nextErrors);
    setFormError('');
    setSavedMessage('');

    if (Object.keys(nextErrors).length > 0) {
      setFormError('Check the highlighted fields and try again.');
      return;
    }

    if (Object.keys(payload).length === 0) {
      setFormError('Nothing new to save yet. Update a detail, then save again.');
      return;
    }

    setSaving(true);
    const result = await updateProfile(payload);
    setSaving(false);

    if (!result.ok) {
      if (result.fields && Object.keys(result.fields).length > 0) setErrors(result.fields);
      setFormError(result.message);
      return;
    }

    setSavedMessage('Details saved successfully');
  };

  return (
    <>
      <div className="profile-page">
        <section className="pf-header" aria-labelledby="profile-name">
          <span className="pf-header__glow" aria-hidden="true" />

          <div className="pf-avatar">
            <span className="pf-avatar__ring" aria-hidden="true">
              <span className="pf-avatar__media">
                {shownPhoto ? (
                  <img
                    src={shownPhoto}
                    alt=""
                    onError={() => {
                      if (!photoPreview) setBrokenPhoto(storedPhoto);
                    }}
                  />
                ) : (
                  <span className="pf-avatar__initial">{initialOf(fullName)}</span>
                )}
              </span>
            </span>

            <button
              type="button"
              className="pf-avatar__camera"
              onClick={handlePhotoPick}
              disabled={photoBusy}
              aria-label={shownPhoto ? 'Change profile photo' : 'Add a profile photo'}
            >
              {photoBusy ? (
                <Loader2 className="pf-avatar__spinner" size={18} aria-hidden="true" />
              ) : (
                <Camera size={18} aria-hidden="true" />
              )}
            </button>

            <input
              ref={fileInputRef}
              className="sr-only"
              type="file"
              accept="image/*"
              aria-label="Upload profile photo"
              onChange={handlePhotoChange}
            />
          </div>

          <p className="t-overline pf-header__eyebrow">Student profile</p>
          <h1 className="pf-header__name" id="profile-name">
            {fullName}
          </h1>
          <p className="pf-header__meta">
            {[
              cleanText(profile?.roll_no) && `Roll ${cleanText(profile.roll_no)}`,
              cleanText(profile?.department),
              cleanText(profile?.room_no) && `Room ${cleanText(profile.room_no)}`,
            ]
              .filter(Boolean)
              .join(' · ') || 'Add your details below to finish your hostel record.'}
          </p>

          <div className="pf-badges">
            <span className="pf-lock">
              <LockKeyhole size={15} aria-hidden="true" />
              <span className="pf-lock__text">{email || 'Gmail linked'}</span>
            </span>
            <span className={`pf-pill ${complete ? 'pf-pill--ok' : 'pf-pill--todo'}`}>
              {complete ? (
                <CheckCircle2 size={15} aria-hidden="true" />
              ) : (
                <CircleAlert size={15} aria-hidden="true" />
              )}
              {complete
                ? 'Profile complete'
                : `${missing.length} ${missing.length === 1 ? 'detail' : 'details'} left`}
            </span>
          </div>

          <div className="pf-progress">
            <div
              className="pf-progress__track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={PROFILE_FIELDS.length}
              aria-valuenow={savedCount}
              aria-label="Required profile details completed"
            >
              <span
                className="pf-progress__fill"
                style={{ width: `${(savedCount / PROFILE_FIELDS.length) * 100}%` }}
              />
            </div>
            <p className="pf-progress__text">
              {savedCount} of {PROFILE_FIELDS.length} required details saved
            </p>
          </div>

          {photoError && (
            <p className="pf-photo-error" role="alert">
              <CircleAlert size={15} aria-hidden="true" />
              <span>{photoError}</span>
            </p>
          )}

          {missing.length > 0 && (
            <p className="pf-missing">Still needed: {missing.map(({ label }) => label).join(', ')}.</p>
          )}
        </section>

        <form id="profile-form" className="pf-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="pf-alert" role="alert">
              <CircleAlert size={18} aria-hidden="true" />
              <p>{formError}</p>
            </div>
          )}

          <section className="pf-card" aria-labelledby="pf-college">
            <header className="pf-card__head">
              <span className="pf-card__tile" aria-hidden="true">
                <Building2 size={20} />
              </span>
              <div className="pf-card__heading">
                <h2 className="pf-card__title" id="pf-college">
                  College &amp; Hostel Details
                </h2>
                <p className="pf-card__note">
                  Keep these matching your college ID and hostel record.
                </p>
              </div>
            </header>

            <div className="pf-grid">
              <Input
                label="Full name"
                name="full_name"
                autoComplete="name"
                maxLength={80}
                placeholder="Rohan Patil"
                value={form.full_name}
                onChange={(event) => updateField('full_name', event.target.value)}
                error={errors.full_name}
              />

              <Input
                label="Roll number"
                name="roll_no"
                inputMode="numeric"
                autoComplete="off"
                maxLength={8}
                placeholder="23121042"
                value={form.roll_no}
                onChange={(event) =>
                  updateField('roll_no', event.target.value.replace(/\D/g, '').slice(0, 8))
                }
                error={errors.roll_no}
              />

              <Select
                label="Department"
                name="department"
                placeholder="Choose department"
                value={form.department}
                onChange={(event) => updateField('department', event.target.value)}
                error={errors.department}
              >
                {DEPARTMENTS.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </Select>

              <Input
                label="Leaving form card no."
                name="leaving_form_card_no"
                autoComplete="off"
                maxLength={40}
                placeholder="BE/COMP/11"
                value={form.leaving_form_card_no}
                onChange={(event) => updateField('leaving_form_card_no', event.target.value)}
                error={errors.leaving_form_card_no}
              />

              <Select
                label="Hostel type"
                name="hostel_type"
                placeholder="Choose hostel type"
                value={form.hostel_type}
                onChange={(event) => updateField('hostel_type', event.target.value)}
                error={errors.hostel_type}
              >
                {hostelOptions.map((type) => (
                  <option key={type} value={type}>
                    {HOSTEL_TYPES.includes(type) ? type : `${type} (from hostel record)`}
                  </option>
                ))}
              </Select>

              <Input
                label="Room number"
                name="room_no"
                autoComplete="off"
                maxLength={20}
                placeholder="104, B-203 or 305A"
                value={form.room_no}
                onChange={(event) => updateField('room_no', event.target.value)}
                error={errors.room_no}
              />
            </div>
          </section>

          <section className="pf-card" aria-labelledby="pf-contact">
            <header className="pf-card__head">
              <span className="pf-card__tile" aria-hidden="true">
                <Phone size={20} />
              </span>
              <div className="pf-card__heading">
                <h2 className="pf-card__title" id="pf-contact">
                  Contact &amp; Parent Details
                </h2>
                <p className="pf-card__note">
                  The hostel office calls these numbers in an emergency.
                </p>
              </div>
            </header>

            <div className="pf-grid">
              <Input
                className="pf-field--wide"
                label="Your mobile number"
                name="student_phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="9876543210"
                value={form.student_phone}
                onChange={(event) => handlePhoneChange('student_phone', event.target.value)}
                error={errors.student_phone}
                hint="10 digits. Add +91 only if you paste a full number."
              />

              <Input
                label="Father's name"
                name="father_name"
                autoComplete="off"
                maxLength={80}
                placeholder="Ramesh Kulkarni"
                value={form.father_name}
                onChange={(event) => updateField('father_name', event.target.value)}
                error={errors.father_name}
              />

              <Input
                label="Father's phone"
                name="father_phone"
                type="tel"
                inputMode="numeric"
                autoComplete="off"
                placeholder="9822041567"
                value={form.father_phone}
                onChange={(event) => handlePhoneChange('father_phone', event.target.value)}
                error={errors.father_phone}
                hint="Must be different from your own number."
              />

              <Input
                label="Mother's name"
                name="mother_name"
                autoComplete="off"
                maxLength={80}
                placeholder="Sunita Kulkarni"
                value={form.mother_name}
                onChange={(event) => updateField('mother_name', event.target.value)}
                error={errors.mother_name}
              />

              <Input
                label="Mother's phone"
                name="mother_phone"
                type="tel"
                inputMode="numeric"
                autoComplete="off"
                placeholder="9822041568"
                value={form.mother_phone}
                onChange={(event) => handlePhoneChange('mother_phone', event.target.value)}
                error={errors.mother_phone}
              />
            </div>
          </section>

          <section className="pf-card" aria-labelledby="pf-guardian">
            <header className="pf-card__head">
              <span className="pf-card__tile" aria-hidden="true">
                <ShieldCheck size={20} />
              </span>
              <div className="pf-card__heading">
                <h2 className="pf-card__title" id="pf-guardian">
                  Local Guardian — Optional
                </h2>
                <p className="pf-card__note">
                  Add only if someone local should be contacted. You can leave both blank.
                </p>
              </div>
            </header>

            <div className="pf-grid">
              <Input
                label="Guardian Name (Optional)"
                name="guardian_name"
                autoComplete="off"
                maxLength={80}
                placeholder="Only if someone local should be called"
                value={form.guardian_name}
                onChange={(event) => updateField('guardian_name', event.target.value)}
                error={errors.guardian_name}
              />

              <Input
                label="Guardian Phone (Optional)"
                name="guardian_phone"
                type="tel"
                inputMode="numeric"
                autoComplete="off"
                placeholder="10 digits, or leave blank"
                value={form.guardian_phone}
                onChange={(event) => handlePhoneChange('guardian_phone', event.target.value)}
                error={errors.guardian_phone}
              />
            </div>
          </section>

          <section className="pf-card pf-card--record" aria-labelledby="pf-record">
            <header className="pf-card__head">
              <span className="pf-card__tile" aria-hidden="true">
                <IdCard size={20} />
              </span>
              <div className="pf-card__heading">
                <h2 className="pf-card__title" id="pf-record">
                  Account Record
                </h2>
                <p className="pf-card__note">
                  Set by Google sign-in and the hostel office. Read-only.
                </p>
              </div>
            </header>

            <dl className="pf-record">
              {record.map((fact) => (
                <div className="pf-record__fact" key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd title={fact.value}>{fact.display}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="pf-actions">
            <Button type="submit" size="lg" loading={saving} className="pf-save">
              <span className="profile__save">
                {!saving && <Save size={18} aria-hidden="true" />}
                Save Details
              </span>
            </Button>
            <p className="pf-actions__hint">
              Saves straight to your hostel record. You can come back and update it anytime.
            </p>
          </div>
        </form>
      </div>

      {/* Floating so the confirmation is visible above the mobile task bar. */}
      {savedMessage && (
        <div className="profile__toast" role="status">
          <BadgeCheck size={18} aria-hidden="true" />
          <p>{savedMessage}</p>
        </div>
      )}
    </>
  );
}

/* -----------------------------------------------------------------------------
   Dashboard
   -------------------------------------------------------------------------- */
export default function StudentDashboard({ view = 'overview' }) {
  const navigate = useNavigate();
  const { profile, accessToken, isProfileComplete } = useAuth();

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
  const initial = initialOf(fullName);
  const details = profileDetails(profile);

  const profileCompleted = isProfileComplete;
  const missing = missingProfileFields(profile);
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
    details.roomNo ? `Room ${details.roomNo}` : '',
    details.rollNo ? `Roll ${details.rollNo}` : '',
  ].filter(Boolean);

  const contacts = [];
  [
    { key: 'father', relation: 'Father', name: profile?.father_name, phone: profile?.father_phone },
    { key: 'mother', relation: 'Mother', name: profile?.mother_name, phone: profile?.mother_phone },
    {
      key: 'guardian',
      relation: 'Guardian',
      name: profile?.guardian_name,
      phone: profile?.guardian_phone,
    },
  ].forEach((contact) => {
    const name = cleanText(contact.name);
    const phone = cleanText(contact.phone);
    if (!name && !phone) return;
    if (phone && contacts.some((existing) => existing.phone === phone)) return;
    contacts.push({ ...contact, name, phone });
  });

  const openProfile = (field) =>
    navigate('/student/profile', field ? { state: { focusField: field } } : undefined);

  return (
    <div className="dash">
      <style href="student-dashboard" precedence="default">{STYLES}</style>

      {view === 'profile' ? (
        <ProfilePanel />
      ) : (
        <>
          {!profileCompleted && (
            <ProfileReminder
              missing={missing}
              savedCount={PROFILE_FIELDS.length - missing.length}
              total={PROFILE_FIELDS.length}
              onOpen={openProfile}
            />
          )}

          {/* 1. Welcome + primary action ---------------------------------------- */}
          <section className="dash-hero dash-in" aria-labelledby="dash-title">
            <span className="dash-hero__glow" aria-hidden="true" />
            <div className="dash-hero__copy">
              <span className="dash-hero__avatar" aria-hidden="true">
                {showPhoto ? (
                  <img src={photoUrl} alt="" onError={() => setBrokenPhoto(photoUrl)} />
                ) : (
                  initial
                )}
              </span>
              <div className="dash-hero__intro">
                <p className="t-overline dash-hero__eyebrow">Student portal</p>
                <h1 id="dash-title" className="dash-hero__title">
                  Welcome back, {firstName}.
                </h1>
                {welcomeMeta.length > 0 && (
                  <p className="dash-hero__sub">{welcomeMeta.join(' · ')}</p>
                )}
              </div>
            </div>

            <div className="dash-hero__action">
              <Button
                size="lg"
                className="dash-hero__cta"
                onClick={() => navigate('/student/apply')}
                disabled={!profileCompleted}
                aria-describedby={!profileCompleted ? 'dash-lock-hint' : undefined}
              >
                <span className="dash-hero__cta-label">
                  <Plus size={19} aria-hidden="true" />
                  Apply for Outpass
                </span>
              </Button>

              {!profileCompleted && (
                <p className="dash-hero__lock" id="dash-lock-hint">
                  <LockKeyhole size={14} aria-hidden="true" />
                  Complete your profile to unlock outpasses.
                </p>
              )}
            </div>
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
                      initial
                    )}
                  </span>
                  <div className="id-card__id">
                    <p className="t-overline id-card__eyebrow">Hostel digital ID</p>
                    <h2 className="id-card__name">{fullName}</h2>
                    <p className="id-card__meta">
                      {[
                        details.rollNo && `Roll ${details.rollNo}`,
                        details.department,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Hostel resident'}
                    </p>
                  </div>
                </div>
                <StatusBadge status="Verified" tone="verified" className="id-card__badge" />
              </header>

              <dl className="id-facts">
                <div className="id-fact">
                  <dt>Roll number</dt>
                  <dd>{details.rollNo || 'Not provided'}</dd>
                </div>
                <div className="id-fact">
                  <dt>Department</dt>
                  <dd>{details.department || 'Not provided'}</dd>
                </div>
                <div className="id-fact">
                  <dt>Room number</dt>
                  <dd>{details.roomNo || 'Not provided'}</dd>
                </div>
                <div className="id-fact">
                  <dt>Hostel type</dt>
                  <dd>{details.hostelType || 'Not provided'}</dd>
                </div>
                <div className="id-fact">
                  <dt>Leaving form card</dt>
                  <dd>{details.cardNo || 'Not provided'}</dd>
                </div>
              </dl>

              <section className="id-emergency" aria-labelledby="emergency-title">
                <p className="id-emergency__title" id="emergency-title">
                  <Users size={16} aria-hidden="true" />
                  Emergency parent contacts
                </p>
                <div className="id-emergency__grid">
                  {contacts.length === 0 && (
                    <p className="id-emergency__empty">
                      Add your parent or guardian in your profile.
                    </p>
                  )}

                  {contacts.map((contact) => {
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
              {/* 3a. Mini stats ------------------------------------------------ */}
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

              {/* 3b. Latest outpass status ------------------------------------- */}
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
                    description={
                      profileCompleted
                        ? 'Apply for your first outpass and its live status will appear here.'
                        : 'Complete your profile to apply for your first outpass.'
                    }
                    action={
                      <Button
                        size="md"
                        onClick={profileCompleted ? () => navigate('/student/apply') : openProfile}
                      >
                        {profileCompleted ? 'Apply for outpass' : 'Complete profile'}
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
        </>
      )}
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

/* Profile completion reminder — sapphire → cyan Liquid Glass highlight -------- */
.dash-banner {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas:
    'head cta'
    'progress progress'
    'chips chips';
  align-items: center;
  column-gap: var(--space-6);
  row-gap: var(--space-4);
  padding: var(--space-6);
  overflow: hidden;
  background-color: var(--onboarding-tint);
  background-image: var(--onboarding-glass);
  border: 1px solid var(--onboarding-hairline);
  border-radius: var(--radius-card-lg);
  box-shadow:
    inset 0 1px 0 var(--onboarding-inner),
    var(--onboarding-shadow);
  color: var(--onboarding-ink);
  cursor: pointer;
  transition:
    transform var(--motion-fade) var(--ease-out),
    box-shadow var(--motion-fade) var(--ease-out);
  -webkit-backdrop-filter: var(--onboarding-blur);
  backdrop-filter: var(--onboarding-blur);
}

/* Crisp specular edge along the top, just inside the hairline border */
.dash-banner::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--onboarding-inner) 22%,
    var(--onboarding-inner) 78%,
    transparent 100%
  );
  pointer-events: none;
}

/* Soft ambient glow drifting behind the copy, never over it */
.dash-banner::after {
  content: '';
  position: absolute;
  z-index: -1;
  top: -68%;
  right: 8%;
  width: min(420px, 56%);
  aspect-ratio: 1;
  background: radial-gradient(circle at 50% 50%, var(--onboarding-glow) 0%, transparent 68%);
  pointer-events: none;
  will-change: transform;
  animation: dash-banner-drift 18s ease-in-out infinite alternate;
}

@keyframes dash-banner-drift {
  from {
    transform: translate3d(0, 0, 0) scale(0.94);
    opacity: 0.55;
  }
  to {
    transform: translate3d(-6%, 8%, 0) scale(1.08);
    opacity: 0.85;
  }
}

.dash-banner:hover {
  transform: translateY(-2px);
  box-shadow:
    inset 0 1px 0 var(--onboarding-inner),
    var(--onboarding-shadow-hover);
}

.dash-banner__head {
  grid-area: head;
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

/* Liquid Glass icon tile with a cyan accent tint — an identity mark, not a warning */
.dash-banner__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 48px;
  height: 48px;
  border: 1px solid var(--onboarding-tile-border);
  border-radius: var(--radius-chip);
  background-color: var(--onboarding-tile-bg);
  background-image: var(--glass-layer);
  box-shadow:
    inset 0 1px 0 var(--onboarding-inner),
    0 10px 22px -14px var(--onboarding-glow);
  color: var(--onboarding-accent);
}

.dash-banner__heading {
  display: grid;
  gap: 2px;
  flex: 1 1 auto;
  min-width: 0;
}

.dash-banner__title {
  color: var(--onboarding-ink);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.3px;
  line-height: 1.25;
}

.dash-banner__text {
  color: var(--onboarding-ink-muted);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.45;
}

.dash-banner__score {
  flex: none;
  padding: 6px var(--space-3);
  border: 1px solid var(--onboarding-chip-border);
  border-radius: var(--radius-full);
  background-color: var(--onboarding-chip-fill);
  box-shadow: inset 0 1px 0 var(--onboarding-inner);
  color: var(--onboarding-ink);
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.dash-banner__progress {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-3);
}

.dash-banner__track {
  height: 8px;
  overflow: hidden;
  background-color: var(--onboarding-track);
  border-radius: var(--radius-full);
  box-shadow: inset 0 1px 2px var(--onboarding-track-shade);
}

.dash-banner__fill {
  display: block;
  height: 100%;
  background-image: var(--onboarding-progress);
  border-radius: inherit;
  box-shadow: 0 0 12px var(--onboarding-glow);
  transition: width 900ms var(--ease-out);
}

.dash-banner__count {
  color: var(--onboarding-ink-muted);
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.dash-banner__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.dash-banner__chip {
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  padding: 0 var(--space-3);
  border: 1px solid var(--onboarding-chip-border);
  border-radius: var(--radius-full);
  background-color: var(--onboarding-chip-fill);
  box-shadow: inset 0 1px 0 var(--onboarding-inner);
  color: var(--onboarding-ink);
  font-family: var(--font-body);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--motion-fade) var(--ease-out),
    border-color var(--motion-fade) var(--ease-out),
    transform var(--motion-fade) var(--ease-out);
}

.dash-banner__chip:hover {
  background-color: var(--onboarding-chip-fill-hover);
  border-color: var(--onboarding-inner);
  transform: translateY(-1px);
}

.dash-banner__chip:focus-visible {
  outline: 2px solid var(--onboarding-accent);
  outline-offset: 2px;
}

.dash-banner__chip--more {
  color: var(--onboarding-accent);
  font-weight: 700;
}

/* Own CTA style: frosted white pill, deep indigo ink — never the pink-orange fill */
.dash-banner .dash-banner__cta {
  position: relative;
  z-index: 1;
  padding: 0 var(--space-5);
  background: var(--onboarding-btn-bg);
  border-color: var(--onboarding-btn-border);
  color: var(--onboarding-btn-ink);
  box-shadow:
    inset 0 1px 0 var(--onboarding-btn-shine),
    var(--onboarding-btn-shadow);
}

.dash-banner .dash-banner__cta:hover:not(:disabled) {
  transform: translateY(-2px);
  background: var(--onboarding-btn-bg);
  border-color: var(--onboarding-btn-border);
  color: var(--onboarding-btn-ink);
  box-shadow:
    inset 0 1px 0 var(--onboarding-btn-shine),
    var(--onboarding-btn-shadow-hover);
  filter: none;
}

.dash-banner .dash-banner__cta:active:not(:disabled) {
  transform: translateY(0);
}

.dash-banner .dash-banner__cta:focus-visible {
  outline: 2px solid var(--onboarding-accent);
  outline-offset: 3px;
}

.dash-banner__cta-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.dash-banner__arrow {
  transition: transform var(--motion-fade) var(--ease-out);
}

.dash-banner .dash-banner__cta:hover .dash-banner__arrow {
  transform: translateX(3px);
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
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  min-width: 0;
}

/* Saved photo_url avatar in the welcome header, with the initial fallback */
.dash-hero__avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 64px;
  height: 64px;
  overflow: hidden;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  box-shadow:
    0 0 0 3px var(--accent-soft),
    inset 0 1px 0 var(--glass-inner);
  color: var(--accent-text);
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 800;
  line-height: 1;
}

.dash-hero__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: inherit;
}

.dash-hero__intro {
  display: grid;
  gap: var(--space-1);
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

.dash-hero__action {
  position: relative;
  z-index: 1;
  display: grid;
  justify-items: end;
  gap: var(--space-2);
  flex: none;
}

.dash-hero__lock {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-subtle);
  font-size: 13px;
  font-weight: 600;
  text-align: right;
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

/* Profile page -------------------------------------------------------------- */
.profile-page {
  display: grid;
  gap: var(--space-5);
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
  min-width: 0;
}

/* Header: circular avatar above the name, locked Gmail badge, completion pill */
.pf-header {
  position: relative;
  isolation: isolate;
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-6) var(--space-5);
  overflow: hidden;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card-lg);
  box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
  text-align: center;
}

.pf-header::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background-image: var(--gradient-sync);
}

/* Quiet brand breath behind the avatar, never behind form content */
.pf-header__glow {
  position: absolute;
  top: -130%;
  left: 50%;
  z-index: -1;
  width: min(520px, 92%);
  aspect-ratio: 1;
  transform: translateX(-50%);
  background: radial-gradient(
    circle at 50% 50%,
    color-mix(in srgb, var(--accent-a-400) 18%, transparent) 0%,
    transparent 66%
  );
  pointer-events: none;
}

.pf-avatar {
  position: relative;
  width: 112px;
  height: 112px;
  margin-bottom: var(--space-2);
}

.pf-avatar__ring {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  padding: 4px;
  border-radius: var(--radius-full);
  background-image: var(--gradient-sync);
  box-shadow: var(--shadow-primary);
}

.pf-avatar__media {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--accent-text);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
}

.pf-avatar__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: inherit;
}

.pf-avatar__initial {
  font-family: var(--font-display);
  font-size: 44px;
  font-weight: 800;
  line-height: 1;
}

/* Camera trigger — 44px glass orb on the avatar edge */
.pf-avatar__camera {
  position: absolute;
  right: -2px;
  bottom: -2px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-lifted), inset 0 1px 0 var(--glass-inner);
  color: var(--accent-text);
  cursor: pointer;
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
  transition:
    transform var(--motion-fade) var(--ease-out),
    background-color var(--motion-fade) var(--ease-out);
}

.pf-avatar__camera:hover:not(:disabled) {
  transform: scale(1.06);
}

.pf-avatar__camera:active:not(:disabled) {
  transform: scale(0.96);
}

.pf-avatar__camera:disabled {
  opacity: 0.7;
  cursor: progress;
}

.pf-avatar__spinner {
  animation: pf-spin 800ms linear infinite;
}

@keyframes pf-spin {
  to {
    transform: rotate(360deg);
  }
}

.pf-header__eyebrow {
  color: var(--accent-text);
}

.pf-header__name {
  max-width: 100%;
  color: var(--text);
  font-family: var(--font-display);
  font-size: clamp(26px, 4vw, 34px);
  font-weight: var(--weight-display);
  letter-spacing: var(--tracking-display);
  line-height: 1.1;
  overflow-wrap: anywhere;
}

.pf-header__meta {
  max-width: 60ch;
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.pf-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  margin-top: var(--space-1);
  max-width: 100%;
}

.pf-lock {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  max-width: 100%;
  min-height: 34px;
  padding: var(--space-1) var(--space-3);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 600;
}

.pf-lock svg {
  flex: none;
  color: var(--accent-text);
}

.pf-lock__text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pf-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 34px;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-full);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
}

.pf-pill svg {
  flex: none;
}

.pf-pill--ok {
  background: var(--success-soft);
  color: var(--success);
}

.pf-pill--todo {
  background: var(--accent-b-soft);
  color: var(--accent-b-text);
}

.pf-progress {
  display: grid;
  gap: var(--space-2);
  width: min(100%, 460px);
  margin-top: var(--space-2);
}

.pf-progress__track {
  position: relative;
  height: 8px;
  overflow: hidden;
  background: var(--bg-deep);
  border-radius: var(--radius-full);
}

.pf-progress__fill {
  position: absolute;
  inset: 0 auto 0 0;
  background-image: var(--gradient-sync);
  border-radius: inherit;
  transition: width 320ms var(--ease-out);
}

.pf-progress__text {
  color: var(--text-subtle);
  font-size: 13px;
  font-weight: 600;
}

.pf-photo-error {
  display: inline-flex;
  align-items: flex-start;
  gap: var(--space-2);
  max-width: 100%;
  padding: var(--space-2) var(--space-3);
  background: var(--danger-soft);
  border: 1px solid color-mix(in srgb, var(--danger) 32%, transparent);
  border-radius: var(--radius-chip);
  color: var(--danger);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.45;
  text-align: left;
}

.pf-photo-error svg {
  flex: none;
  margin-top: 1px;
}

.pf-missing {
  width: 100%;
  padding: var(--space-3) var(--space-4);
  background: var(--accent-b-soft);
  border: 1px solid color-mix(in srgb, var(--accent-b-500) 30%, transparent);
  border-radius: var(--radius-tile);
  color: var(--text);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
  text-align: left;
}

/* Form --------------------------------------------------------------------- */
.pf-form {
  display: grid;
  gap: var(--space-5);
  min-width: 0;
}

.pf-card {
  display: grid;
  gap: var(--space-5);
  padding: var(--space-5) var(--space-6);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card);
  box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
}

.pf-card--record {
  gap: var(--space-4);
}

.pf-card__head {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  min-width: 0;
}

.pf-card__tile {
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-chip);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--accent-text);
}

.pf-card__heading {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.pf-card__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.2px;
  line-height: 1.25;
}

.pf-card__note {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
}

.pf-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: var(--space-4);
}

.pf-field--wide {
  grid-column: 1 / -1;
}

.pf-alert {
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

.pf-alert svg {
  flex: none;
  margin-top: 1px;
  color: var(--danger);
}

.pf-record {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: var(--space-3) var(--space-5);
  margin: 0;
}

.pf-record__fact {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.pf-record__fact dt {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  letter-spacing: 0.4px;
  text-transform: uppercase;
}

.pf-record__fact dd {
  margin: 0;
  color: var(--text);
  font-size: 14px;
  font-weight: 650;
  overflow-wrap: anywhere;
}

.pf-actions {
  display: grid;
  gap: var(--space-2);
}

.pf-save {
  width: 100%;
}

.pf-actions__hint {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
}

.profile__save {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

/* Confirmation toast: Liquid Glass, docked above the mobile task bar ---------- */
.profile__toast {
  position: fixed;
  left: 50%;
  bottom: calc(88px + env(safe-area-inset-bottom));
  z-index: 60;
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  width: min(440px, calc(100vw - 32px));
  padding: var(--space-3) var(--space-4);
  transform: translateX(-50%);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid color-mix(in srgb, var(--success) 42%, var(--glass-specular));
  border-radius: var(--radius-tile);
  box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
  color: var(--text);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
  animation: profile-toast-in 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.profile__toast svg {
  flex: none;
  margin-top: 1px;
  color: var(--success);
}

.profile__toast p {
  min-width: 0;
}

@keyframes profile-toast-in {
  from {
    opacity: 0;
    transform: translate(-50%, 10px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}

@media (min-width: 1024px) {
  .profile__toast {
    bottom: var(--space-6);
  }
}

@media (min-width: 721px) {
  .pf-actions {
    justify-items: end;
  }

  .pf-save {
    width: auto;
    min-width: 260px;
  }
}

/* Responsive ---------------------------------------------------------------- */
@media (max-width: 1023px) {
  /* Same breakpoint as the shell: the reminder becomes a portrait glass card */
  .dash-banner {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
    padding: var(--space-5) var(--space-4);
  }

  .dash-banner::after {
    top: -46%;
    right: -14%;
    width: min(340px, 80%);
  }

  .dash-banner__icon {
    width: 44px;
    height: 44px;
  }

  .dash-banner__head {
    align-items: flex-start;
  }

  .dash-banner__title {
    font-size: 18px;
  }

  .dash-banner__progress {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
  }

  .dash-banner__chip {
    min-height: 44px;
    padding: 0 var(--space-4);
  }

  .dash-banner .dash-banner__cta {
    width: 100%;
  }

  .dash-banner__cta-label {
    justify-content: center;
  }
}

@media (max-width: 960px) {
  .dash-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 720px) {
  .pf-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .pf-field--wide {
    grid-column: auto;
  }
}

@media (max-width: 560px) {
  .dash {
    gap: var(--space-5);
  }

  .dash-banner {
    padding: var(--space-4);
  }

  .dash-hero {
    padding: var(--space-5);
  }

  .dash-hero__copy {
    gap: var(--space-3);
  }

  .dash-hero__avatar {
    width: 56px;
    height: 56px;
    font-size: 23px;
  }

  .dash-hero__action {
    justify-items: stretch;
    width: 100%;
  }

  .dash-hero__cta {
    width: 100%;
  }

  .dash-hero__cta-label {
    justify-content: center;
  }

  .dash-hero__lock {
    text-align: left;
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

  /* Profile: single-column portrait cards with full-width 48px controls */
  .profile-page {
    gap: var(--space-4);
  }

  .pf-header {
    padding: var(--space-5) var(--space-4);
  }

  .pf-avatar {
    width: 96px;
    height: 96px;
  }

  .pf-avatar__initial {
    font-size: 38px;
  }

  .pf-card {
    padding: var(--space-4);
  }

  .pf-card__title {
    font-size: 17px;
  }

  .pf-lock {
    width: 100%;
    justify-content: center;
  }

  .pf-pill {
    width: 100%;
    justify-content: center;
  }
}

/* Honour the OS "reduce motion" setting ------------------------------------ */
@media (prefers-reduced-motion: reduce) {
  .dash-in,
  .dash-hero__glow,
  .dash-hero::after,
  .dash-banner::after,
  .id-card__sheen,
  .pass__live::after,
  .pf-avatar__spinner {
    animation: none;
  }

  .id-card__sheen {
    opacity: 0;
  }

  .dash-banner,
  .dash-banner__chip,
  .dash-banner__fill,
  .dash-banner__arrow,
  .dash .dash-banner__cta {
    transition: none;
  }

  .dash-banner:hover,
  .dash-banner__chip:hover,
  .dash .dash-banner__cta:hover:not(:disabled),
  .dash-banner .dash-banner__cta:hover .dash-banner__arrow {
    transform: none;
  }

  .dash .dash-hero__cta {
    transition: none;
  }

  .dash .dash-hero__cta:active:not(:disabled) {
    transform: none;
  }

  .pf-progress__fill {
    transition: none;
  }

  .pf-avatar__camera {
    transition: none;
  }

  .pf-avatar__camera:hover:not(:disabled),
  .pf-avatar__camera:active:not(:disabled) {
    transform: none;
  }

  .profile__toast {
    animation: none;
  }
}
`;
