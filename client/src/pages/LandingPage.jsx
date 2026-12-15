import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Clock3,
  FileText,
  Files,
  Fingerprint,
  History,
  KeyRound,
  MonitorSmartphone,
  PhoneCall,
  QrCode,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { StatusBadge } from '../components/ui';

const STEPS = [
  {
    key: 'setup',
    number: '01',
    icon: UserCheck,
    title: 'Sign In & Setup',
    text: 'Verify your Gmail and complete the hostel profile once.',
  },
  {
    key: 'submit',
    number: '02',
    icon: FileText,
    title: 'Submit Outpass',
    text: 'Pick leave dates, destination and reason in seconds.',
  },
  {
    key: 'review',
    number: '03',
    icon: Clock3,
    title: 'Warden Review',
    text: 'Live status updates without waiting outside the office.',
  },
  {
    key: 'pass',
    number: '04',
    icon: QrCode,
    title: 'Digital Gate Pass',
    text: 'Show the approved pass cleanly at the hostel gate.',
  },
];

const BENEFITS = [
  {
    icon: Fingerprint,
    title: 'One-Tap Google Sign-In',
    text: 'Your college Google account, checked against the hostel roster. No new password to remember.',
    span: 'half',
  },
  {
    icon: Activity,
    title: 'Instant Status Tracking',
    text: 'See the moment the Warden approves, rejects or asks for a change — no office visit to find out.',
    span: 'half',
  },
  {
    icon: PhoneCall,
    title: 'Parent Contact Verification',
    text: 'A guardian number confirmed once, so the hostel can reach home when it matters.',
    span: 'third',
  },
  {
    icon: History,
    title: 'Complete Leave History',
    text: 'Every pass, date and remark in one place, searchable for the whole academic year.',
    span: 'third',
  },
  {
    icon: MonitorSmartphone,
    title: 'Built for Phone & Laptop',
    text: 'Apply from the corridor, review from the desk. One account, one record.',
    span: 'third',
  },
  {
    icon: Files,
    title: 'Paperless Hostel Records',
    text: 'Signed digital passes replace the paper register, and the office can audit any term in seconds.',
    span: 'wide',
  },
];

const FAQ = [
  {
    q: 'How do new students register?',
    a: 'Sign in with your college Google account. If your roll number is on the hostel roster, your student record is created automatically — there is no separate registration form.',
  },
  {
    q: 'Which profile details are required before applying?',
    a: 'Hostel block, room number, roll number, department and a parent or guardian contact. You fill this once, and every later outpass opens pre-filled.',
  },
  {
    q: 'Are guardian details mandatory?',
    a: 'Yes. The hostel needs a reachable parent or guardian number on file before an outpass can be approved.',
  },
  {
    q: 'How will I know when my outpass is approved?',
    a: 'The status on your dashboard changes the moment the Warden acts, and the approved pass appears with the Warden’s remark attached.',
  },
  {
    q: 'Do I need a printed copy at the gate?',
    a: 'No. The digital gate pass with its QR code is accepted at the gate. Printing is optional.',
  },
];

/* Fixed 21×21 module pattern — drawn as one crisp SVG path, not an image. */
const GATE_PASS_QR_PATH = (() => {
  const size = 21;
  const grid = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => ((x * 5 + y * 7 + ((x * y) % 3)) % 2 === 0 ? 1 : 0)),
  );

  const placeFinder = (left, top) => {
    for (let y = -1; y <= 7; y += 1) {
      for (let x = -1; x <= 7; x += 1) {
        const row = top + y;
        const col = left + x;
        if (!grid[row] || grid[row][col] === undefined) continue;

        if (x === -1 || y === -1 || x === 7 || y === 7) {
          grid[row][col] = 0;
          continue;
        }

        const ring = x === 0 || y === 0 || x === 6 || y === 6;
        const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        grid[row][col] = ring || core ? 1 : 0;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(size - 7, 0);
  placeFinder(0, size - 7);

  for (let i = 8; i < size - 8; i += 1) {
    grid[6][i] = i % 2 === 0 ? 1 : 0;
    grid[i][6] = i % 2 === 0 ? 1 : 0;
  }

  return grid
    .map((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : '')).join(''))
    .join('');
})();

function GatePassQr() {
  return (
    <span className="ln-pass__qr-code" aria-hidden="true">
      <svg viewBox="0 0 21 21" shapeRendering="crispEdges" focusable="false">
        <path d={GATE_PASS_QR_PATH} fill="currentColor" />
      </svg>
    </span>
  );
}

function PreviewSetup() {
  return (
    <>
      <div className="ln-preview__account">
        <span className="ln-preview__avatar" aria-hidden="true">
          AK
        </span>
        <div className="ln-preview__identity">
          <p className="ln-preview__name">Aditi S. Kulkarni</p>
          <p className="ln-preview__meta">aditi.kulkarni@gcoeara.ac.in</p>
        </div>
        <span className="ln-preview__chip">
          <Check size={14} strokeWidth={2.2} aria-hidden="true" />
          Verified
        </span>
      </div>

      <ul className="ln-preview__checklist">
        <li>
          <Check size={16} strokeWidth={2.2} aria-hidden="true" />
          Hostel roster matched
        </li>
        <li>
          <Check size={16} strokeWidth={2.2} aria-hidden="true" />
          Matoshree A · Room 214
        </li>
        <li>
          <Check size={16} strokeWidth={2.2} aria-hidden="true" />
          Guardian contact saved
        </li>
      </ul>

      <p className="ln-preview__note">Setup is one-time. Every later request opens pre-filled.</p>
    </>
  );
}

function PreviewSubmit() {
  return (
    <>
      <dl className="ln-preview__rows">
        <div>
          <dt>Leave dates</dt>
          <dd>12 – 14 Dec 2026</dd>
        </div>
        <div>
          <dt>Out / In</dt>
          <dd>08:30 AM – 06:00 PM</dd>
        </div>
        <div>
          <dt>Destination</dt>
          <dd>Pune, Maharashtra</dd>
        </div>
        <div>
          <dt>Reason</dt>
          <dd>Family function</dd>
        </div>
      </dl>

      <p className="ln-preview__note">
        <FileText size={16} strokeWidth={1.9} aria-hidden="true" />
        Draft saved — submit when the details are right.
      </p>
    </>
  );
}

function PreviewReview() {
  return (
    <>
      <ol className="ln-preview__timeline">
        <li data-state="done">
          <span className="ln-preview__dot" aria-hidden="true">
            <Check size={14} strokeWidth={2.4} />
          </span>
          <div>
            <p>Request submitted</p>
            <span>Today · 09:12 AM</span>
          </div>
        </li>
        <li data-state="active">
          <span className="ln-preview__dot" aria-hidden="true">
            <Clock3 size={14} strokeWidth={2.2} />
          </span>
          <div>
            <p>Warden review</p>
            <span>In progress · 18 minutes</span>
          </div>
        </li>
        <li data-state="todo">
          <span className="ln-preview__dot" aria-hidden="true" />
          <div>
            <p>Gate pass issued</p>
            <span>Appears here once approved</span>
          </div>
        </li>
      </ol>

      <p className="ln-preview__note">No queue outside the office — the status updates here.</p>
    </>
  );
}

function PreviewPass() {
  return (
    <>
      <div className="ln-preview__pass">
        <div className="ln-preview__pass-head">
          <div>
            <p className="ln-preview__pass-label">Digital gate pass</p>
            <p className="ln-preview__pass-id">#1001</p>
          </div>
          <StatusBadge status="Approved" />
        </div>

        <dl className="ln-preview__rows ln-preview__rows--pass">
          <div>
            <dt>Leave</dt>
            <dd>12 – 14 Dec 2026</dd>
          </div>
          <div>
            <dt>Out / In</dt>
            <dd>08:30 AM – 06:00 PM</dd>
          </div>
        </dl>

        <div className="ln-preview__pass-foot">
          <span className="ln-preview__pass-verified">
            <ShieldCheck size={16} strokeWidth={1.9} aria-hidden="true" />
            Warden signed
          </span>
          <GatePassQr />
        </div>
      </div>

      <p className="ln-preview__note">Show it at the gate. The QR stays valid for the approved window.</p>
    </>
  );
}

function StepPreview({ step }) {
  return (
    <>
      <div className="ln-preview__head">
        <p className="ln-preview__eyebrow">Live preview · Step {step.number}</p>
        <h3 className="ln-preview__title">{step.title}</h3>
      </div>

      {step.key === 'setup' && <PreviewSetup />}
      {step.key === 'submit' && <PreviewSubmit />}
      {step.key === 'review' && <PreviewReview />}
      {step.key === 'pass' && <PreviewPass />}
    </>
  );
}

function Reveal({ as = 'div', delay = 0, className = '', children, ...rest }) {
  const reduced = useReducedMotion();
  const Tag = motion[as] || motion.div;

  return (
    <Tag
      className={className}
      initial={reduced ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2, margin: '0px 0px -6% 0px' }}
      transition={{ duration: 0.24, ease: [0.33, 1, 0.68, 1], delay: delay / 1000 }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export default function LandingPage() {
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const reduced = useReducedMotion();
  const step = STEPS[activeStep];

  return (
    <div className="landing" id="top" data-theme="dark">
      <style href="landing-page" precedence="default">{STYLES}</style>
      <a className="landing__skip" href="#main">
        Skip to content
      </a>

      <header className="ln-nav">
        <div className="ln-shell ln-nav__inner">
          <Link className="ln-brand" to="/" aria-label="GCOEARA Hostel Outpass home">
            <span className="ln-brand__logo">
              <img src="/clg_logo.jpg" alt="" width="44" height="44" decoding="async" />
            </span>
            <span className="ln-brand__text">
              <span className="ln-brand__eyebrow">GCOEARA</span>
              <span className="ln-brand__name">Hostel Outpass</span>
            </span>
          </Link>

          <nav className="ln-nav__actions" aria-label="Portal access">
            <button
              type="button"
              className="ln-nav__link"
              onClick={(event) => event.preventDefault()}
              aria-disabled="true"
              title="Warden Portal — Coming Soon"
            >
              Warden Login
            </button>
            <Link className="ln-nav__cta" to="/login">
              <span>Student Login</span>
              <ArrowRight size={17} strokeWidth={1.9} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="ln-hero" aria-labelledby="hero-title">
          <img
            className="ln-hero__media"
            src="/GOV.webp"
            alt="Campus of Government College of Engineering and Research, Avasari Khurd"
            width="1920"
            height="1440"
            loading="eager"
            decoding="async"
            fetchPriority="high"
          />
          <div className="ln-hero__scrim" aria-hidden="true" />
          <div className="ln-hero__fade" aria-hidden="true" />

          <div className="ln-shell ln-hero__inner">
            <div className="ln-hero__copy">
              <p className="ln-eyebrow">
                <span className="ln-eyebrow__rule" aria-hidden="true" />
                Student hostel outpass portal
              </p>

              <h1 className="ln-hero__title" id="hero-title">
                The outpass,
                <br />
                minus the <span className="ln-hero__accent">paperwork</span>.
              </h1>

              <p className="ln-hero__sub">
                Request leave from your phone, get Warden approval, and carry a signed gate
                pass. No paper register needed.
              </p>

              <div className="ln-hero__ctas">
                <Link className="ln-cta ln-cta--primary ln-hero__cta" to="/login">
                  <span className="ln-btn-label">
                    Open Student Portal
                    <ArrowRight
                      className="ln-btn-arrow"
                      size={18}
                      strokeWidth={1.9}
                      aria-hidden="true"
                    />
                  </span>
                </Link>
                <button
                  type="button"
                  className="ln-cta ln-cta--glass ln-cta--idle ln-hero__cta"
                  onClick={(event) => event.preventDefault()}
                  aria-disabled="true"
                  title="Warden Portal — Coming Soon"
                >
                  <span className="ln-btn-label">
                    <KeyRound size={18} strokeWidth={1.9} aria-hidden="true" />
                    Warden Login
                  </span>
                </button>
              </div>

              <p className="ln-hero__trust">
                <ShieldCheck size={16} strokeWidth={1.9} aria-hidden="true" />
                Google sign-in, verified against the hostel roster.
              </p>
            </div>

            <div className="ln-hero__visual">
              <article className="ln-pass" aria-label="Sample approved digital gate pass">
                <div className="ln-pass__head">
                  <div>
                    <p className="ln-pass__eyebrow">
                      <Clock3 size={14} strokeWidth={1.9} aria-hidden="true" />
                      Digital gate pass
                    </p>
                    <p className="ln-pass__id">#1001</p>
                  </div>
                  <StatusBadge status="Approved" />
                </div>

                <div className="ln-pass__student">
                  <p className="ln-pass__name">Aditi S. Kulkarni</p>
                  <p className="ln-pass__meta">Roll 23121042 · Matoshree A · Room 214</p>
                </div>

                <dl className="ln-pass__grid">
                  <div>
                    <dt>Leave</dt>
                    <dd>12 – 14 Dec 2026</dd>
                  </div>
                  <div>
                    <dt>Out / In</dt>
                    <dd>08:30 AM – 06:00 PM</dd>
                  </div>
                  <div>
                    <dt>Destination</dt>
                    <dd>Pune, Maharashtra</dd>
                  </div>
                  <div>
                    <dt>Issued</dt>
                    <dd>10 Dec 2026</dd>
                  </div>
                </dl>

                <div className="ln-pass__foot">
                  <span className="ln-pass__verified">
                    <UserCheck size={16} strokeWidth={1.9} aria-hidden="true" />
                    Warden verified
                  </span>
                  <span className="ln-pass__qr">
                    <GatePassQr />
                    <span className="ln-pass__qr-label">Sample pass</span>
                  </span>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="ln-steps" id="how-it-works" aria-labelledby="steps-title">
          <div className="ln-shell">
            <Reveal className="ln-section-head">
              <p className="ln-eyebrow">How outpass works</p>
              <h2 className="ln-section-title" id="steps-title">
                Four steps from your phone to the gate.
              </h2>
              <p className="ln-section-sub">
                Tap a step to see exactly what the portal shows you at that moment.
              </p>
            </Reveal>

            <div className="ln-steps__layout">
              <div className="ln-steps__list" role="group" aria-label="Outpass steps">
                {STEPS.map(({ key, number, icon: Icon, title, text }, index) => (
                  <button
                    type="button"
                    key={key}
                    className="ln-steps__item"
                    aria-pressed={index === activeStep}
                    aria-controls="outpass-preview"
                    onClick={() => setActiveStep(index)}
                  >
                    <span className="ln-steps__icon" aria-hidden="true">
                      <Icon size={20} strokeWidth={1.9} />
                    </span>
                    <span className="ln-steps__copy">
                      <span className="ln-steps__number">Step {number}</span>
                      <span className="ln-steps__title">{title}</span>
                      <span className="ln-steps__text">{text}</span>
                    </span>
                  </button>
                ))}
              </div>

              <Reveal className="ln-preview" delay={80}>
                <div
                  className="ln-preview__live"
                  id="outpass-preview"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={step.key}
                      className="ln-preview__body"
                      initial={reduced ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
                      transition={{ duration: reduced ? 0 : 0.22, ease: [0.33, 1, 0.68, 1] }}
                    >
                      <StepPreview step={step} />
                    </motion.div>
                  </AnimatePresence>
                </div>
                <p className="ln-preview__foot">Sample record · shown for illustration</p>
              </Reveal>
            </div>
          </div>
        </section>

        <section className="ln-bento" aria-labelledby="bento-title">
          <div className="ln-shell">
            <Reveal className="ln-section-head">
              <p className="ln-eyebrow">Portal highlights</p>
              <h2 className="ln-section-title" id="bento-title">
                Everything the paper register never did.
              </h2>
              <p className="ln-section-sub">
                Practical pieces built around how a hostel actually runs.
              </p>
            </Reveal>

            <div className="ln-bento__grid">
              {BENEFITS.map(({ icon: Icon, title, text, span }, index) => (
                <Reveal
                  as="article"
                  key={title}
                  className={`ln-bento__card ln-bento__card--${span}`}
                  delay={index * 50}
                >
                  <span className="ln-bento__icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={1.9} />
                  </span>
                  <h3 className="ln-bento__title">{title}</h3>
                  <p className="ln-bento__text">{text}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="ln-faq" aria-labelledby="faq-title">
          <div className="ln-shell">
            <Reveal className="ln-section-head">
              <p className="ln-eyebrow">Questions</p>
              <h2 className="ln-section-title" id="faq-title">
                Before you apply.
              </h2>
              <p className="ln-section-sub">
                The short answers students ask the hostel office most often.
              </p>
            </Reveal>

            <div className="ln-faq__list">
              {FAQ.map(({ q, a }, index) => {
                const open = openFaq === index;

                return (
                  <Reveal
                    key={q}
                    className={`ln-faq__item${open ? ' ln-faq__item--open' : ''}`}
                    delay={index * 40}
                  >
                    <h3 className="ln-faq__heading">
                      <button
                        type="button"
                        className="ln-faq__trigger"
                        id={`faq-trigger-${index}`}
                        aria-expanded={open}
                        aria-controls={`faq-panel-${index}`}
                        onClick={() => setOpenFaq(open ? -1 : index)}
                      >
                        <span>{q}</span>
                        <ChevronDown
                          className="ln-faq__chevron"
                          size={20}
                          strokeWidth={1.9}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    <div
                      className="ln-faq__panel"
                      id={`faq-panel-${index}`}
                      role="region"
                      aria-labelledby={`faq-trigger-${index}`}
                      aria-hidden={!open}
                    >
                      <div className="ln-faq__panel-inner">
                        <p className="ln-faq__answer">{a}</p>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="ln-footer">
        <div className="ln-shell ln-footer__inner">
          <div className="ln-footer__brand">
            <span className="ln-footer__logo">
              <img src="/clg_logo.jpg" alt="" width="36" height="36" decoding="async" />
            </span>
            <div className="ln-footer__text">
              <p className="ln-footer__name">Hostel Outpass Portal</p>
              <p className="ln-footer__meta">
                Government College of Engineering &amp; Research, Avasari Khurd · 2026
              </p>
            </div>
          </div>

          <nav className="ln-footer__links" aria-label="Footer">
            <Link to="/login">Student Portal</Link>
            <button
              type="button"
              onClick={(event) => event.preventDefault()}
              aria-disabled="true"
              title="Warden Portal — Coming Soon"
            >
              Warden Login
            </button>
            <a className="ln-footer__top" href="#top">
              <ArrowUp size={16} strokeWidth={2} aria-hidden="true" />
              Back to top
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

const STYLES = `/* =============================================================================
   LandingPage.jsx — dark Liquid Glass marketing page
   Every colour, type, spacing, radius and motion value comes from tokens.css.
   The pages scopes the dark token set so the marketing surface stays dark while
   the rest of the app keeps its own theme.
   ========================================================================== */

html {
  scroll-behavior: smooth;
}

.landing {
  min-height: 100vh;
  background: var(--bg-deep);
  color: var(--text);
  overflow-x: clip;
}

.landing a {
  text-decoration: none;
}

.landing__skip {
  position: fixed;
  top: var(--space-4);
  left: var(--space-4);
  z-index: 80;
  padding: var(--space-3) var(--space-5);
  background: var(--hero-on-dark);
  color: var(--hero-ink);
  border-radius: var(--radius-full);
  box-shadow: var(--hero-shadow);
  transform: translate3d(0, -220%, 0);
  transition: transform var(--motion-fade) var(--ease-out);
}

.landing__skip:focus {
  transform: none;
}

/* Shared container: nav, hero, every section and the footer use the same rails */
.ln-shell {
  width: 100%;
  max-width: 1160px;
  margin: 0 auto;
  padding: 0 var(--space-7);
}

/* -----------------------------------------------------------------------------
   Sticky Liquid Glass navbar
   -------------------------------------------------------------------------- */
.ln-nav {
  position: sticky;
  top: 0;
  z-index: 50;
  background-color: var(--hero-glass-strong);
  background-image: var(--glass-layer);
  border-bottom: 1px solid var(--hero-hairline);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
}

.ln-nav__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  min-height: 68px;
  padding-top: var(--space-2);
  padding-bottom: var(--space-2);
}

.ln-brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 44px;
  color: var(--hero-on-dark);
}

.ln-brand__logo {
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  padding: 3px;
  background: var(--hero-on-dark);
  border: 1px solid var(--hero-hairline);
  border-radius: var(--radius-chip);
  box-shadow:
    var(--shadow-soft),
    inset 0 1px 0 var(--glass-inner);
}

.ln-brand__logo img,
.ln-footer__logo img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center;
}

.ln-brand__text {
  display: grid;
  gap: 1px;
  min-width: 0;
}

.ln-brand__eyebrow {
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-overline);
  letter-spacing: 1.2px;
  line-height: 1.2;
  text-transform: uppercase;
}

.ln-brand__name {
  color: var(--hero-on-dark);
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.2px;
  line-height: 1.2;
  white-space: nowrap;
}

.ln-nav__actions {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.ln-nav__link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 var(--space-3);
  background: none;
  border: 0;
  color: var(--hero-on-dark-muted);
  font-family: var(--font-body);
  font-size: 14px;
  font-weight: 600;
  cursor: default;
  transition: color var(--motion-fade) var(--ease-out);
}

.ln-nav__link:hover {
  color: var(--hero-on-dark);
}

.ln-nav__cta {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: 0 var(--space-4);
  background: var(--hero-on-dark);
  border: 1px solid var(--hero-on-dark);
  border-radius: var(--radius-full);
  color: var(--hero-ink);
  font-family: var(--font-body);
  font-size: 14px;
  font-weight: var(--weight-button);
  white-space: nowrap;
  transition:
    transform var(--motion-fade) var(--ease-out),
    filter var(--motion-fade) var(--ease-out);
}

.ln-nav__cta svg {
  transition: transform var(--motion-fade) var(--ease-out);
}

.ln-nav__cta:hover {
  filter: brightness(0.94);
  transform: translate3d(0, -1px, 0);
}

.ln-nav__cta:hover svg {
  transform: translate3d(2px, 0, 0);
}

/* -----------------------------------------------------------------------------
   Hero — campus photograph with a fixed dark scrim
   -------------------------------------------------------------------------- */
.ln-hero {
  position: relative;
  display: flex;
  align-items: center;
  min-height: clamp(560px, calc(100svh - 68px), 780px);
  padding: clamp(40px, 6vh, 64px) 0 clamp(56px, 8vh, 80px);
  overflow: hidden;
  background: var(--hero-ink);
  color: var(--hero-on-dark);
}

.ln-hero__media {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  pointer-events: none;
  user-select: none;
}

.ln-hero__scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background-image:
    linear-gradient(
      96deg,
      var(--hero-veil-strong) 0%,
      var(--hero-veil-mid) 48%,
      var(--hero-veil-soft) 100%
    ),
    radial-gradient(110% 85% at 78% 6%, transparent 38%, var(--hero-veil-mid) 100%);
}

.ln-hero__fade {
  position: absolute;
  inset: auto 0 0;
  z-index: 2;
  height: 88px;
  pointer-events: none;
  background: linear-gradient(to bottom, transparent 0%, var(--bg-deep) 100%);
}

.ln-hero__inner {
  position: relative;
  z-index: 3;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  align-items: center;
  gap: clamp(32px, 5vw, 72px);
}

.ln-hero__copy {
  display: grid;
  justify-items: start;
  gap: var(--space-4);
  min-width: 0;
}

.ln-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--accent-a-300);
  font-family: var(--font-body);
  font-size: var(--text-caption);
  font-weight: var(--weight-overline);
  letter-spacing: var(--tracking-overline);
  line-height: 1.4;
  text-transform: uppercase;
}

.ln-eyebrow__rule {
  width: 24px;
  height: 2px;
  border-radius: var(--radius-full);
  background-image: var(--gradient-sync);
}

.ln-hero__title {
  max-width: 12ch;
  color: var(--hero-on-dark);
  font-family: var(--font-display);
  font-size: clamp(31px, 8.2vw, 36px);
  font-weight: var(--weight-display);
  letter-spacing: -0.028em;
  line-height: 1.03;
  text-wrap: balance;
}

.ln-hero__accent {
  background-image: var(--gradient-sync);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}

.ln-hero__sub {
  max-width: 46ch;
  color: var(--hero-on-dark-muted);
  font-size: clamp(16px, 1.25vw, 17px);
  font-weight: var(--weight-body);
  line-height: 1.6;
  text-wrap: pretty;
}

.ln-hero__ctas {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-2);
}

.ln-btn-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.ln-btn-arrow {
  transition: transform var(--motion-fade) var(--ease-out);
}

/* Landing CTAs: the shared Button component is not mounted on this page, so the
   same token recipe is declared here instead of relying on .ui-btn. */
.ln-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: 56px;
  padding: 0 var(--space-7);
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  font-family: var(--font-body);
  font-size: var(--text-button);
  font-weight: var(--weight-button);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    transform var(--motion-fade) var(--ease-out),
    filter var(--motion-fade) var(--ease-out),
    box-shadow var(--motion-fade) var(--ease-out),
    background-color var(--motion-fade) var(--ease-out);
}

.ln-cta--primary {
  background-image: var(--gradient-primary);
  color: var(--accent-a-ink);
  box-shadow:
    var(--shadow-primary),
    inset 0 1px 0 var(--glass-inner);
}

.ln-cta--primary:hover {
  filter: brightness(1.06);
  box-shadow:
    var(--shadow-lifted),
    inset 0 1px 0 var(--glass-inner);
}

.ln-cta--primary:hover .ln-btn-arrow {
  transform: translate3d(3px, 0, 0);
}

.ln-cta--glass {
  background-color: var(--hero-glass-strong);
  background-image: var(--glass-layer);
  border-color: var(--hero-hairline-strong);
  color: var(--hero-on-dark);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
}

.ln-cta--glass:hover {
  background-color: var(--hero-hairline);
  border-color: var(--glass-specular-strong);
}

/* Warden entry points stay idle until that portal ships — no hover promise. */
.ln-cta--idle {
  cursor: default;
}

.ln-cta--idle:hover {
  background-color: var(--hero-glass-strong);
  border-color: var(--hero-hairline-strong);
}

.ln-hero__trust {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-1);
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
}

.ln-hero__trust svg {
  flex: none;
  color: var(--accent-b-300);
}

/* Sample pass — the one Liquid Glass object that floats over the photo */
.ln-hero__visual {
  display: flex;
  justify-content: flex-end;
  min-width: 0;
}

.ln-pass {
  position: relative;
  display: grid;
  gap: var(--space-4);
  width: min(392px, 100%);
  padding: var(--space-6);
  background-color: var(--hero-glass-strong);
  background-image: var(--glass-layer);
  border: 1px solid var(--hero-hairline-strong);
  border-radius: var(--radius-card-lg);
  box-shadow:
    var(--hero-shadow),
    inset 0 1px 0 var(--glass-inner);
  color: var(--hero-on-dark);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
}

.ln-pass__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

/* A glass finish for the status chip, so it belongs to the pass surface. */
.ln-pass .ui-badge {
  background-color: color-mix(in srgb, var(--success) 18%, transparent);
  border: 1px solid var(--hero-hairline-strong);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
}

.ln-pass__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-overline);
  letter-spacing: 1.2px;
  line-height: 1.4;
  text-transform: uppercase;
}

.ln-pass__eyebrow svg {
  color: var(--accent-b-300);
}

.ln-pass__id {
  margin-top: var(--space-1);
  color: var(--hero-on-dark);
  font-family: var(--font-display);
  font-size: 38px;
  font-weight: var(--weight-display);
  letter-spacing: var(--tracking-display);
  line-height: 1;
}

.ln-pass__name {
  color: var(--hero-on-dark);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.25;
}

.ln-pass__meta {
  margin-top: var(--space-1);
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.45;
}

.ln-pass__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: var(--space-4) 0;
  border-top: 1px dashed var(--hero-hairline-strong);
  border-bottom: 1px dashed var(--hero-hairline-strong);
}

.ln-pass__grid div {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.ln-pass__grid dt {
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-overline);
  letter-spacing: 0.8px;
  line-height: 1.4;
  text-transform: uppercase;
}

.ln-pass__grid dd {
  margin: 0;
  color: var(--hero-on-dark);
  font-size: var(--text-caption);
  font-weight: var(--weight-body-strong);
  line-height: 1.4;
}

.ln-pass__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.ln-pass__verified {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--hero-on-dark-muted);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.4;
}

.ln-pass__verified svg {
  flex: none;
  color: var(--accent-b-300);
}

.ln-pass__qr {
  display: grid;
  justify-items: center;
  gap: var(--space-1);
}

.ln-pass__qr-code {
  display: grid;
  padding: 3px;
  background: var(--hero-on-dark);
  border-radius: 6px;
  color: var(--hero-ink);
}

.ln-pass__qr-code svg {
  width: 44px;
  height: 44px;
}

.ln-pass__qr-label {
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.2;
}

/* -----------------------------------------------------------------------------
   Sections — one shared rail, generous vertical rhythm
   -------------------------------------------------------------------------- */
.ln-steps,
.ln-bento,
.ln-faq {
  padding: calc(var(--space-7) * 3) 0;
  scroll-margin-top: 88px;
}

.ln-bento {
  padding-top: 0;
}

.ln-faq {
  padding-bottom: calc(var(--space-7) * 3.5);
}

.ln-section-head {
  display: grid;
  gap: var(--space-3);
  max-width: 620px;
  margin-bottom: var(--space-7);
}

.ln-section-title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: clamp(28px, 3.4vw, 40px);
  font-weight: var(--weight-display);
  letter-spacing: calc(var(--tracking-display) * 1.6);
  line-height: 1.08;
  text-wrap: balance;
}

.ln-section-sub {
  max-width: 52ch;
  color: var(--text-muted);
  font-size: 17px;
  line-height: 1.6;
}

/* --- Interactive four-step switcher --------------------------------------- */
.ln-steps__layout {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  align-items: stretch;
  gap: clamp(24px, 4vw, 56px);
}

.ln-steps__list {
  display: grid;
  gap: var(--space-3);
}

.ln-steps__item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: var(--space-4);
  width: 100%;
  min-height: 88px;
  padding: var(--space-5);
  text-align: left;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--text);
  font-family: var(--font-body);
  cursor: pointer;
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
  transition:
    transform var(--motion-card) var(--ease-out),
    border-color var(--motion-card) var(--ease-out),
    background-color var(--motion-card) var(--ease-out),
    box-shadow var(--motion-card) var(--ease-out);
}

.ln-steps__item:hover {
  border-color: var(--glass-specular-strong);
  transform: translate3d(0, -1px, 0);
}

.ln-steps__item[aria-pressed='true'] {
  background-color: color-mix(in srgb, var(--accent-a-500) 14%, var(--glass-bg));
  border-color: var(--accent-a-400);
  box-shadow:
    var(--glass-shadow),
    inset 0 1px 0 var(--glass-inner);
}

.ln-steps__item:focus-visible {
  outline: 2px solid var(--accent-a-300);
  outline-offset: 3px;
}

.ln-steps__icon {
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
  color: var(--accent-a-300);
  transition:
    background-color var(--motion-card) var(--ease-out),
    color var(--motion-card) var(--ease-out);
}

.ln-steps__item[aria-pressed='true'] .ln-steps__icon {
  background-color: var(--accent-a-500);
  background-image: var(--gradient-primary);
  border-color: var(--accent-a-400);
  color: var(--accent-a-ink);
}

.ln-steps__copy {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.ln-steps__number {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-overline);
  letter-spacing: 1.2px;
  line-height: 1.4;
  text-transform: uppercase;
}

.ln-steps__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: var(--text-section-title);
  font-weight: var(--weight-section-title);
  letter-spacing: -0.2px;
  line-height: 1.2;
}

.ln-steps__text {
  margin-top: 2px;
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
}

/* --- Live preview --------------------------------------------------------- */
.ln-preview {
  position: relative;
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  gap: var(--space-5);
  padding: var(--space-6);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card-lg);
  box-shadow:
    var(--glass-shadow),
    inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
  overflow: hidden;
}

.ln-preview__foot {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding-top: var(--space-4);
  border-top: 1px solid var(--line);
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.4;
}

.ln-preview__live {
  min-width: 0;
}

.ln-preview__body {
  display: grid;
  align-content: start;
  gap: var(--space-5);
}

.ln-preview__head {
  display: grid;
  gap: var(--space-1);
}

.ln-preview__eyebrow {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-overline);
  letter-spacing: 1.2px;
  line-height: 1.4;
  text-transform: uppercase;
}

.ln-preview__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: var(--text-section-title);
  font-weight: var(--weight-section-title);
  letter-spacing: -0.2px;
  line-height: 1.2;
}

.ln-preview__account {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4);
  background-color: var(--surface);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card);
}

.ln-preview__avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 40px;
  background-color: var(--accent-soft);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  color: var(--accent-text);
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: 700;
}

.ln-preview__identity {
  min-width: 0;
}

.ln-preview__name {
  color: var(--text);
  font-size: var(--text-body);
  font-weight: var(--weight-body-strong);
  line-height: 1.3;
}

.ln-preview__meta {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.ln-preview__chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  margin-left: auto;
  padding: 2px var(--space-2);
  background-color: var(--success-soft);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  color: var(--success);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  white-space: nowrap;
}

.ln-preview__checklist {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ln-preview__checklist li {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  color: var(--text);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.4;
}

.ln-preview__checklist svg {
  flex: none;
  color: var(--success);
}

.ln-preview__note {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  padding-top: var(--space-4);
  border-top: 1px dashed var(--line);
  color: var(--text-subtle);
  font-size: var(--text-caption);
  line-height: 1.5;
}

.ln-preview__note svg {
  flex: none;
  color: var(--accent-a-300);
}

.ln-preview__rows {
  display: grid;
  gap: var(--space-3);
  margin: 0;
}

.ln-preview__rows div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-4);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--line);
}

.ln-preview__rows div:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.ln-preview__rows dt {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-overline);
  letter-spacing: 0.8px;
  line-height: 1.4;
  text-transform: uppercase;
}

.ln-preview__rows dd {
  margin: 0;
  color: var(--text);
  font-size: var(--text-caption);
  font-weight: var(--weight-body-strong);
  line-height: 1.4;
  text-align: right;
}

.ln-preview__timeline {
  display: grid;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ln-preview__timeline li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: var(--space-3);
}

.ln-preview__timeline p {
  color: var(--text);
  font-size: var(--text-caption);
  font-weight: var(--weight-body-strong);
  line-height: 1.4;
}

.ln-preview__timeline div span {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  line-height: 1.4;
}

.ln-preview__dot {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  background-color: var(--surface);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  color: var(--text-subtle);
}

.ln-preview__timeline li[data-state='done'] .ln-preview__dot {
  background-color: var(--success-soft);
  border-color: var(--glass-specular-strong);
  color: var(--success);
}

.ln-preview__timeline li[data-state='active'] .ln-preview__dot {
  background-color: var(--accent-soft);
  border-color: var(--accent-a-400);
  color: var(--accent-text);
}

.ln-preview__timeline li[data-state='todo'] {
  opacity: 0.72;
}

.ln-preview__pass {
  display: grid;
  gap: var(--space-4);
  padding: var(--space-5);
  background-color: var(--surface);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card);
}

.ln-preview__pass-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.ln-preview__pass-label {
  color: var(--text-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-overline);
  letter-spacing: 1.2px;
  line-height: 1.4;
  text-transform: uppercase;
}

.ln-preview__pass-id {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: var(--weight-display);
  letter-spacing: var(--tracking-display);
  line-height: 1.1;
}

.ln-preview__rows--pass div {
  padding-bottom: var(--space-2);
}

.ln-preview__pass-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding-top: var(--space-3);
  border-top: 1px dashed var(--line);
}

.ln-preview__pass-verified {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.4;
}

.ln-preview__pass-verified svg {
  flex: none;
  color: var(--accent-a-300);
}

/* The QR keeps its white tile inside the preview pass */
.ln-preview__pass .ln-pass__qr-code {
  color: var(--hero-ink);
}

/* --- Bento highlights ----------------------------------------------------- */
.ln-bento__grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: var(--space-4);
}

.ln-bento__card {
  display: grid;
  align-content: start;
  gap: var(--space-3);
  padding: var(--space-6);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
  transition:
    translate var(--motion-card) var(--ease-out),
    border-color var(--motion-card) var(--ease-out),
    box-shadow var(--motion-card) var(--ease-out);
}

.ln-bento__card--half {
  grid-column: span 3;
}

.ln-bento__card--third {
  grid-column: span 2;
}

.ln-bento__card--wide {
  grid-column: span 6;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  column-gap: var(--space-5);
}

.ln-bento__card--wide .ln-bento__icon {
  grid-row: span 2;
}

.ln-bento__icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-chip);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--accent-a-300);
}

.ln-bento__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: var(--text-section-title);
  font-weight: var(--weight-section-title);
  letter-spacing: -0.2px;
  line-height: 1.2;
  text-wrap: balance;
}

.ln-bento__text {
  color: var(--text-muted);
  font-size: var(--text-body);
  font-weight: var(--weight-body);
  line-height: 1.55;
}

@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .ln-bento__card:hover {
    translate: 0 -3px;
    border-color: var(--glass-specular-strong);
    box-shadow:
      var(--glass-shadow),
      inset 0 1px 0 var(--glass-inner);
  }
}

/* --- FAQ ------------------------------------------------------------------ */
.ln-faq__list {
  display: grid;
  gap: var(--space-3);
}

.ln-faq__item {
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
  transition: border-color var(--motion-card) var(--ease-out);
}

.ln-faq__item:hover,
.ln-faq__item--open {
  border-color: var(--glass-specular-strong);
}

.ln-faq__heading {
  margin: 0;
  font: inherit;
}

.ln-faq__trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  width: 100%;
  min-height: 60px;
  padding: var(--space-4) var(--space-5);
  background: none;
  border: 0;
  color: var(--text);
  font-family: var(--font-body);
  font-size: var(--text-body);
  font-weight: var(--weight-body-strong);
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}

.ln-faq__trigger:focus-visible {
  outline: 2px solid var(--accent-a-300);
  outline-offset: -2px;
  border-radius: var(--radius-card);
}

.ln-faq__chevron {
  flex: none;
  color: var(--text-subtle);
  transition: transform var(--motion-card) var(--ease-out);
}

.ln-faq__item--open .ln-faq__chevron {
  color: var(--accent-a-300);
  transform: rotate(180deg);
}

.ln-faq__panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--motion-card) var(--ease-out);
}

.ln-faq__item--open .ln-faq__panel {
  grid-template-rows: 1fr;
}

.ln-faq__panel-inner {
  overflow: hidden;
  opacity: 0;
  transition: opacity var(--motion-card) var(--ease-out);
}

.ln-faq__item--open .ln-faq__panel-inner {
  opacity: 1;
}

.ln-faq__answer {
  max-width: 68ch;
  padding: 0 var(--space-5) var(--space-5);
  color: var(--text-muted);
  font-size: var(--text-body);
  font-weight: var(--weight-body);
  line-height: 1.6;
}

/* -----------------------------------------------------------------------------
   Minimal matte footer — quiet, textured, one row
   -------------------------------------------------------------------------- */
.ln-footer {
  background-color: var(--footer-surface);
  background-image: var(--footer-grain);
  background-size: var(--footer-grain-size);
  border-top: 1px solid var(--footer-hairline);
  color: var(--footer-ink-muted);
}

.ln-footer__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-6);
  padding-top: calc(var(--space-7) * 1.25);
  padding-bottom: calc(var(--space-7) * 1.25);
}

.ln-footer__brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.ln-footer__logo {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  padding: 3px;
  background: var(--hero-on-dark);
  border-radius: var(--radius-chip);
}

.ln-footer__text {
  min-width: 0;
}

.ln-footer__name {
  color: var(--footer-ink);
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.1px;
  line-height: 1.3;
}

.ln-footer__meta {
  margin-top: 2px;
  color: var(--footer-ink-subtle);
  font-size: var(--text-caption);
  line-height: 1.45;
}

.ln-footer__links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-5);
}

.ln-footer__links a,
.ln-footer__links button {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: 0;
  background: none;
  border: 0;
  color: var(--footer-ink-muted);
  font-family: var(--font-body);
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: color var(--motion-fade) var(--ease-out);
}

.ln-footer__links button {
  cursor: default;
}

.ln-footer__links a:hover {
  color: var(--footer-ink);
}

.ln-footer__top svg {
  transition: transform var(--motion-fade) var(--ease-out);
}

.ln-footer__top:hover svg {
  transform: translate3d(0, -2px, 0);
}

/* -----------------------------------------------------------------------------
   Motion — short, ease-out entries; only opacity and transform
   -------------------------------------------------------------------------- */
@media (prefers-reduced-motion: no-preference) {
  .ln-hero__copy > * {
    animation: ln-rise 260ms var(--ease-out) both;
  }

  .ln-hero__copy > *:nth-child(1) {
    animation-delay: 20ms;
  }

  .ln-hero__copy > *:nth-child(2) {
    animation-delay: 70ms;
  }

  .ln-hero__copy > *:nth-child(3) {
    animation-delay: 120ms;
  }

  .ln-hero__copy > *:nth-child(4) {
    animation-delay: 170ms;
  }

  .ln-hero__copy > *:nth-child(5) {
    animation-delay: 210ms;
  }

  .ln-hero__visual {
    animation: ln-rise 280ms var(--ease-out) 90ms both;
  }
}

@keyframes ln-rise {
  from {
    opacity: 0;
    transform: translate3d(0, 12px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

/* -----------------------------------------------------------------------------
   Desktop
   -------------------------------------------------------------------------- */
@media (min-width: 1024px) {
  .ln-hero__title {
    font-size: clamp(48px, 4.5vw, 58px);
    letter-spacing: -0.03em;
  }

  .ln-hero__copy {
    gap: var(--space-5);
  }
}

/* -----------------------------------------------------------------------------
   Tablet and mobile
   -------------------------------------------------------------------------- */
@media (max-width: 900px) {
  .ln-hero {
    min-height: 0;
    padding: var(--space-7) 0 calc(var(--space-7) * 1.6);
  }

  .ln-hero__scrim {
    background-image: linear-gradient(
      180deg,
      var(--hero-veil-strong) 0%,
      var(--hero-veil-strong) 44%,
      var(--hero-veil-mid) 100%
    );
  }

  .ln-hero__inner {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-7);
  }

  .ln-hero__visual {
    justify-content: flex-start;
  }

  .ln-pass {
    width: min(430px, 100%);
  }

  .ln-steps__layout {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-6);
  }

  .ln-bento__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .ln-bento__card--half,
  .ln-bento__card--third {
    grid-column: span 1;
  }

  .ln-bento__card--third:nth-child(5),
  .ln-bento__card--wide {
    grid-column: span 2;
  }

  .ln-footer__inner {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-4);
  }

  .ln-section-head {
    max-width: 540px;
  }
}

@media (max-width: 720px) {
  .ln-nav__link {
    display: none;
  }
}

@media (max-width: 640px) {
  .ln-shell {
    padding: 0 var(--space-4);
  }

  .ln-nav__inner {
    min-height: 60px;
  }

  .ln-brand__eyebrow {
    display: none;
  }

  .ln-brand__name {
    font-size: 16px;
  }

  .ln-hero {
    padding-top: var(--space-6);
    padding-bottom: calc(var(--space-7) * 1.5);
  }

  .ln-hero__title {
    max-width: 100%;
  }

  .ln-hero__ctas {
    display: grid;
    width: 100%;
  }

  .ln-hero__cta {
    width: 100%;
  }

  .ln-hero__trust {
    align-items: flex-start;
  }

  .ln-steps,
  .ln-bento,
  .ln-faq {
    padding: calc(var(--space-7) * 2) 0;
  }

  .ln-faq {
    padding-bottom: calc(var(--space-7) * 2.5);
  }

  .ln-section-head {
    margin-bottom: var(--space-6);
  }

  .ln-section-sub {
    font-size: 16px;
  }

  .ln-steps__item {
    gap: var(--space-3);
    padding: var(--space-4);
  }

  .ln-steps__text {
    font-size: var(--text-body);
    line-height: 1.5;
  }

  .ln-preview {
    padding: var(--space-5);
  }

  .ln-bento__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .ln-bento__card--half,
  .ln-bento__card--third,
  .ln-bento__card--third:nth-child(5),
  .ln-bento__card--wide {
    grid-column: span 1;
  }

  .ln-bento__card {
    padding: var(--space-5);
  }

  .ln-bento__card--wide {
    grid-template-columns: minmax(0, 1fr);
  }

  .ln-bento__card--wide .ln-bento__icon {
    grid-row: auto;
  }

  .ln-faq__trigger {
    min-height: 56px;
    padding: var(--space-4);
  }

  .ln-faq__answer {
    padding: 0 var(--space-4) var(--space-4);
  }

  .ln-footer__inner {
    flex-direction: column;
    align-items: center;
    gap: var(--space-5);
    padding-top: var(--space-6);
    padding-bottom: var(--space-6);
  }

  .ln-footer__brand {
    flex-direction: column;
    text-align: center;
  }

  .ln-footer__name,
  .ln-footer__meta {
    text-align: center;
  }

  .ln-footer__links {
    justify-content: center;
    gap: var(--space-4);
  }
}

@media (max-width: 400px) {
  .ln-pass {
    padding: var(--space-5);
  }

  .ln-pass__id {
    font-size: 34px;
  }

  .ln-nav__cta {
    padding: 0 var(--space-3);
  }
}

/* -----------------------------------------------------------------------------
   Reduced motion
   -------------------------------------------------------------------------- */
@media (prefers-reduced-motion: reduce) {
  .ln-hero__copy > *,
  .ln-hero__visual {
    animation: none;
  }

  .ln-nav__cta:hover,
  .ln-btn-arrow,
  .ln-steps__item:hover,
  .ln-bento__card:hover,
  .ln-footer__top:hover svg {
    transform: none;
    translate: none;
  }

  .ln-faq__panel,
  .ln-faq__panel-inner,
  .ln-faq__chevron {
    transition: none;
  }
}
`;
