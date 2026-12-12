import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Building,
  Check,
  ClipboardList,
  Clock3,
  Download,
  FileCheck,
  FingerprintPattern,
  Moon,
  Search,
  ShieldCheck,
  Smartphone,
  Sun,
} from 'lucide-react';
import { Button, StatusBadge } from '../components/ui';
import { applyTheme, getTheme } from '../theme';

const STUDENT_FEATURES = [
  { icon: FingerprintPattern, text: 'One-tap Google sign in, locked to the hostel roster' },
  { icon: ClipboardList, text: 'Auto-filled leave request, done in about 30 seconds' },
  { icon: Clock3, text: 'Live approval status with the Warden’s remarks' },
  { icon: FileCheck, text: 'Signed PDF gate pass and full leave history' },
];

const WARDEN_FEATURES = [
  { icon: Search, text: 'Search and filter every request across blocks' },
  { icon: BadgeCheck, text: 'One-click approve or reject with a remark' },
  { icon: Clock3, text: 'Return tracking, tagged On Time or Late Return' },
  { icon: Download, text: 'Student directory and formatted Excel exports' },
];

const WORKFLOW = [
  {
    icon: ClipboardList,
    title: 'Submit Leave Request',
    text: 'Verified roster details, dates, times, reason and destination. Under 30 seconds.',
  },
  {
    icon: BadgeCheck,
    title: 'Warden Digital Approval',
    text: 'One click stamps the decision and issues the signed PDF gate pass.',
  },
  {
    icon: ShieldCheck,
    title: 'Gate Clearance & Return Log',
    text: 'The pass clears the gate, and the desk logs the return as On Time or Late Return.',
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
    <span className="gate-pass__qr" aria-hidden="true">
      <svg viewBox="0 0 21 21" shapeRendering="crispEdges" focusable="false">
        <path d={GATE_PASS_QR_PATH} fill="currentColor" />
      </svg>
    </span>
  );
}

function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.16, rootMargin: '0px 0px -8% 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      data-reveal=""
      className={['reveal', shown && 'reveal--in', className].filter(Boolean).join(' ')}
      style={delay ? { '--reveal-delay': `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(getTheme);
  const isDark = theme === 'dark';

  const toggleTheme = () => setTheme(applyTheme(isDark ? 'light' : 'dark'));

  return (
    <div className="landing">
      <style href="landing-page" precedence="default">{STYLES}</style>
      <a className="landing__skip" href="#main">
        Skip to content
      </a>

      <section className="hero" aria-labelledby="hero-title">
        <header className="hero__nav">
          <div className="hero__nav-inner">
            <Link className="hero__brand" to="/" aria-label="GCOEARA Hostel Outpass home">
              <img
                className="hero__brand-crest"
                src="/clg_logo.jpg"
                alt=""
                width="48"
                height="48"
              />
              <span className="hero__brand-text">
                <span className="hero__brand-overline">GCOEARA</span>
                <span className="hero__brand-name">Hostel Outpass</span>
              </span>
            </Link>

            <nav className="hero__nav-links" aria-label="Page sections">
              <a className="hero__nav-link" href="#portals">
                Portals
              </a>
              <a className="hero__nav-link" href="#workflow">
                How It Works
              </a>
            </nav>

            <div className="hero__nav-actions">
              <button
                type="button"
                className="hero__theme"
                onClick={toggleTheme}
                aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
                aria-pressed={isDark}
                title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
              >
                {isDark ? (
                  <Sun size={18} aria-hidden="true" />
                ) : (
                  <Moon size={18} aria-hidden="true" />
                )}
              </button>
              <Link className="hero__nav-link hero__nav-link--warden" to="/warden/login">
                Warden Login
              </Link>
              <Link className="hero__login hero__login--solid" to="/login">
                Student Login
              </Link>
            </div>
          </div>
        </header>

        <div className="hero__inner">
          <div className="hero__copy">
            <p className="hero__institution">
              Government College of Engineering &amp; Research, Avasari Khurd
            </p>

            <h1 id="hero-title" className="hero__title">
              The outpass,
              <br />
              minus the <span className="hero__mark">paperwork</span>.
            </h1>

            <p className="hero__sub">
              One portal for the residents of Matoshree and Sahyadri hostels. Request leave in
              seconds, get the Warden’s digital approval, and carry a signed gate pass.
            </p>

            <div className="hero__ctas">
              <Button size="lg" className="hero__cta-primary" onClick={() => navigate('/login')}>
                <span className="landing__btn-label">
                  Apply for Outpass
                  <ArrowRight size={18} aria-hidden="true" />
                </span>
              </Button>
              <Button
                variant="ghost"
                size="lg"
                className="hero__cta-glass"
                onClick={() => navigate('/warden/login')}
              >
                <span className="landing__btn-label">
                  <Building size={18} aria-hidden="true" />
                  Warden Portal
                </span>
              </Button>
            </div>
          </div>

          <div className="hero__visual">
            <article className="gate-pass" aria-label="Sample digital gate pass, approved">
              <div className="gate-pass__head">
                <div>
                  <p className="gate-pass__eyebrow">Digital gate pass</p>
                  <p className="gate-pass__id">#1001</p>
                </div>
                <StatusBadge status="Approved" />
              </div>

              <div className="gate-pass__student">
                <p className="gate-pass__name">Aditi S. Kulkarni</p>
                <p className="gate-pass__meta">Roll 23121042 · Matoshree A · Room 214</p>
              </div>

              <dl className="gate-pass__grid">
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

              <div className="gate-pass__foot">
                <span className="gate-pass__verified">
                  <FileCheck size={15} aria-hidden="true" />
                  Signed by Warden
                </span>
                <span className="gate-pass__qr-block">
                  <GatePassQr />
                  <span className="gate-pass__qr-label">Sample</span>
                </span>
              </div>
            </article>
          </div>
        </div>
      </section>

      <main id="main">
        <section id="portals" className="portals" aria-labelledby="portals-title">
          <Reveal className="section-head">
            <p className="section-head__eyebrow t-overline">Two portals</p>
            <h2 id="portals-title" className="section-head__title">
              One register, two sides of the gate.
            </h2>
            <p className="section-head__sub">
              Students carry the pass on their phone. Wardens run the desk across four blocks.
            </p>
          </Reveal>

          <div className="portals__grid">
            <Reveal as="article" className="portal portal--student" delay={60}>
              <span className="portal__numeral" aria-hidden="true">
                01
              </span>
              <div className="portal__head">
                <span className="portal__icon">
                  <Smartphone size={22} aria-hidden="true" />
                </span>
                <div>
                  <p className="portal__eyebrow t-overline">For residents</p>
                  <h3 className="portal__title">Student Portal</h3>
                </div>
              </div>
              <p className="portal__line">
                Request leave, follow the decision, and carry the signed pass.
              </p>
              <ul className="portal__list">
                {STUDENT_FEATURES.map(({ icon: Icon, text }) => (
                  <li key={text}>
                    <Icon size={18} aria-hidden="true" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
              <Link className="ui-btn ui-btn--primary ui-btn--lg portal__cta" to="/login">
                <span className="landing__btn-label">
                  Student Login
                  <ArrowRight size={18} aria-hidden="true" />
                </span>
              </Link>
            </Reveal>

            <Reveal as="article" className="portal portal--warden" delay={150}>
              <span className="portal__numeral" aria-hidden="true">
                02
              </span>
              <div className="portal__head">
                <span className="portal__icon">
                  <Building size={22} aria-hidden="true" />
                </span>
                <div>
                  <p className="portal__eyebrow t-overline">For hostel staff</p>
                  <h3 className="portal__title">Warden Portal</h3>
                </div>
              </div>
              <p className="portal__line">
                Review the queue, log returns, and keep the roster current.
              </p>
              <ul className="portal__list">
                {WARDEN_FEATURES.map(({ icon: Icon, text }) => (
                  <li key={text}>
                    <Icon size={18} aria-hidden="true" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
              <Link
                className="ui-btn ui-btn--secondary ui-btn--lg portal__cta"
                to="/warden/login"
              >
                <span className="landing__btn-label">
                  Warden Login
                  <ArrowRight size={18} aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          </div>
        </section>

        <section id="workflow" className="workflow" aria-labelledby="workflow-title">
          <div className="workflow__inner">
            <Reveal className="section-head section-head--center">
              <p className="section-head__eyebrow t-overline">How it works</p>
              <h2 id="workflow-title" className="section-head__title">
                From request to return.
              </h2>
              <p className="section-head__sub">
                Three tracked moments, each stamped by the system.
              </p>
            </Reveal>

            <ol className="workflow__list">
              {WORKFLOW.map(({ icon: Icon, title, text }, index) => (
                <Reveal as="li" key={title} className="workflow-step" delay={index * 90}>
                  <span className="workflow-step__top">
                    <span className="workflow-step__number">0{index + 1}</span>
                    <span className="workflow-step__icon">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                  </span>
                  <h3 className="workflow-step__title">{title}</h3>
                  <p className="workflow-step__text">{text}</p>
                </Reveal>
              ))}
            </ol>

            <Reveal className="workflow__note" delay={240}>
              <Check size={16} aria-hidden="true" />
              No paper register. No queue outside the Warden’s office.
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-footer__inner">
          <div className="site-footer__brand">
            <img src="/clg_logo.jpg" alt="" width="40" height="40" />
            <div>
              <p className="site-footer__title">GCOEARA Hostel Administration</p>
              <p className="site-footer__sub">Matoshree &amp; Sahyadri Hostels</p>
            </div>
          </div>

          <nav className="site-footer__links" aria-label="Quick links">
            <Link to="/login">Student Login</Link>
            <Link to="/warden/login">Warden Login</Link>
            <a href="#portals">Portals</a>
            <a href="#workflow">How It Works</a>
          </nav>
        </div>

        <div className="site-footer__bottom">
          <p>Government College of Engineering &amp; Research, Avasari (Khurd)</p>
          <p>Hostel Leave Portal · v2.0 · 2026</p>
        </div>
      </footer>
    </div>
  );
}

const STYLES = `/* =============================================================================
   LandingPage.jsx — Stage 5.1
   Full-bleed campus hero. Every colour, type, spacing, radius and motion value
   comes from tokens.css; the hero keeps a fixed dark veil in both themes.
   ========================================================================== */

html {
  scroll-behavior: smooth;
}

.landing {
  min-height: 100vh;
  background: var(--bg);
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
  z-index: 60;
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

.landing__btn-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

/* -----------------------------------------------------------------------------
   Hero — full-bleed campus backdrop
   -------------------------------------------------------------------------- */
.hero {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 100vh;
  min-height: 100svh;
  padding: 128px 0 96px;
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

.hero::after {
  content: '';
  position: absolute;
  inset: auto 0 0 0;
  z-index: 1;
  height: 14vh;
  background: linear-gradient(to bottom, transparent 0%, var(--bg) 100%);
  pointer-events: none;
}

.hero a:focus-visible,
.hero button:focus-visible {
  outline-color: var(--hero-on-dark);
}

/* Glass navbar */
.hero__nav {
  position: absolute;
  inset: 0 0 auto 0;
  z-index: 5;
  background: var(--hero-glass);
  -webkit-backdrop-filter: var(--hero-glass-blur);
  backdrop-filter: var(--hero-glass-blur);
  border-bottom: 1px solid var(--hero-hairline);
}

.hero__nav-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-5);
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: var(--space-3) var(--space-7);
}

.hero__brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 48px;
  color: var(--hero-on-dark);
}

.hero__brand-crest {
  width: 48px;
  height: 48px;
  padding: 0;
  object-fit: contain;
  background: var(--hero-on-dark);
  border-radius: var(--radius-chip);
  box-shadow: var(--shadow-soft);
}

.hero__brand-text {
  display: grid;
  gap: 1px;
}

.hero__brand-overline {
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-overline);
  font-weight: var(--weight-overline);
  letter-spacing: var(--tracking-overline);
  line-height: 1.1;
}

.hero__brand-name {
  color: var(--hero-on-dark);
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.2px;
  line-height: 1.15;
}

.hero__nav-links {
  display: none;
  align-items: center;
  gap: var(--space-6);
}

.hero__nav-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 48px;
  color: var(--hero-on-dark-muted);
  font-size: 14px;
  font-weight: 600;
  transition: color var(--motion-fade) var(--ease-out);
}

.hero__nav-link::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: var(--space-2);
  height: 2px;
  border-radius: var(--radius-full);
  background-image: var(--gradient-sync);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--motion-pill) var(--ease-out);
}

.hero__nav-link:hover {
  color: var(--hero-on-dark);
}

.hero__nav-link:hover::after {
  transform: scaleX(1);
}

.hero__nav-actions {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.hero__theme {
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  padding: 0;
  background: var(--hero-glass);
  -webkit-backdrop-filter: var(--hero-glass-blur);
  backdrop-filter: var(--hero-glass-blur);
  border: 1px solid var(--hero-hairline);
  border-radius: var(--radius-full);
  color: var(--hero-on-dark-muted);
  cursor: pointer;
  transition:
    color var(--motion-fade) var(--ease-out),
    background-color var(--motion-fade) var(--ease-out),
    border-color var(--motion-fade) var(--ease-out);
}

.hero__theme:hover {
  background: var(--hero-hairline);
  border-color: var(--hero-hairline-strong);
  color: var(--hero-on-dark);
}

.hero__login {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 var(--space-5);
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  font-family: var(--font-body);
  font-size: 14px;
  font-weight: var(--weight-button);
  white-space: nowrap;
  transition:
    transform var(--motion-fade) var(--ease-out),
    filter var(--motion-fade) var(--ease-out),
    background-color var(--motion-fade) var(--ease-out),
    border-color var(--motion-fade) var(--ease-out);
}

.hero__login--solid {
  background: var(--hero-on-dark);
  color: var(--hero-ink);
}

.hero__login--solid:hover {
  filter: brightness(0.94);
  transform: translate3d(0, -1px, 0);
}

/* Hero content */
.hero__inner {
  position: relative;
  z-index: 2;
  display: grid;
  gap: calc(var(--space-7) * 1.6);
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: 0 var(--space-7);
}

.hero__copy {
  display: grid;
  justify-items: start;
  gap: var(--space-5);
  min-width: 0;
  max-width: 640px;
}

.hero__institution {
  max-width: 100%;
  color: var(--hero-on-dark-subtle);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1.55;
  text-transform: uppercase;
}

.hero__title {
  max-width: 12ch;
  color: var(--hero-on-dark);
  font-family: var(--font-display);
  font-size: clamp(42px, 6.4vw, 78px);
  font-weight: var(--weight-display);
  letter-spacing: calc(var(--tracking-display) * 2.8);
  line-height: 0.98;
}

.hero__mark {
  position: relative;
  white-space: nowrap;
}

.hero__mark::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(var(--space-1) * -0.5);
  height: 5px;
  border-radius: var(--radius-full);
  background-image: var(--gradient-sync);
}

.hero__sub {
  max-width: 44ch;
  color: var(--hero-on-dark-muted);
  font-size: 18px;
  line-height: 1.6;
}

.hero__ctas {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-2);
}

.hero .hero__cta-primary {
  background-image: none;
  background-color: var(--hero-cta-bg);
  color: var(--hero-cta-ink);
  box-shadow: var(--hero-cta-shadow);
}

.hero .hero__cta-primary:hover:not(:disabled) {
  background-color: var(--hero-cta-bg-hover);
  filter: none;
  box-shadow: var(--hero-cta-shadow);
}

.hero .hero__cta-glass {
  background: var(--hero-glass);
  border: 1px solid var(--hero-hairline-strong);
  color: var(--hero-on-dark);
  -webkit-backdrop-filter: var(--hero-glass-blur);
  backdrop-filter: var(--hero-glass-blur);
  box-shadow: none;
}

.hero .hero__cta-glass:hover:not(:disabled) {
  background: var(--hero-hairline);
}

/* Floating frosted pass */
.hero__visual {
  display: flex;
  justify-content: flex-start;
  min-width: 0;
  animation: hero-rise 700ms var(--ease-out) 220ms both;
}

.gate-pass {
  position: relative;
  display: grid;
  gap: var(--space-4);
  width: min(400px, 100%);
  padding: var(--space-6);
  overflow: hidden;
  background: var(--hero-glass-strong);
  -webkit-backdrop-filter: var(--hero-glass-blur);
  backdrop-filter: var(--hero-glass-blur);
  border: 1px solid var(--hero-hairline);
  border-radius: var(--radius-photo);
  box-shadow: var(--hero-shadow);
  color: var(--hero-on-dark);
  animation: gate-float 8s ease-in-out 1.1s infinite both;
}

.gate-pass__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  margin-top: var(--space-1);
}

.gate-pass__eyebrow {
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-overline);
  font-weight: var(--weight-overline);
  letter-spacing: var(--tracking-overline);
  line-height: 1.3;
  text-transform: uppercase;
}

.gate-pass__id {
  margin-top: var(--space-1);
  color: var(--hero-on-dark);
  font-family: var(--font-display);
  font-size: 40px;
  font-weight: var(--weight-display);
  letter-spacing: var(--tracking-display);
  line-height: 1;
}

.gate-pass__name {
  color: var(--hero-on-dark);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.25;
}

.gate-pass__meta {
  margin-top: var(--space-1);
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.45;
}

.gate-pass__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: var(--space-4) 0;
  border-top: 1px dashed var(--hero-hairline-strong);
  border-bottom: 1px dashed var(--hero-hairline-strong);
}

.gate-pass__grid div {
  display: grid;
  gap: 2px;
}

.gate-pass__grid dt {
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-overline);
  font-weight: var(--weight-overline);
  letter-spacing: var(--tracking-overline);
  line-height: 1.3;
  text-transform: uppercase;
}

.gate-pass__grid dd {
  margin: 0;
  color: var(--hero-on-dark);
  font-size: var(--text-caption);
  font-weight: var(--weight-body-strong);
  line-height: 1.4;
}

.gate-pass__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.gate-pass__verified {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--hero-on-dark-muted);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
}

.gate-pass__verified svg {
  color: var(--accent-b-300);
}

.gate-pass__qr-block {
  display: grid;
  justify-items: center;
  gap: var(--space-1);
}

.gate-pass__qr {
  display: grid;
  padding: 3px;
  background: var(--hero-on-dark);
  border-radius: 6px;
  color: var(--hero-ink);
}

.gate-pass__qr svg {
  width: 42px;
  height: 42px;
}

.gate-pass__qr-label {
  color: var(--hero-on-dark-subtle);
  font-size: 9px;
  font-weight: var(--weight-overline);
  letter-spacing: 0.12em;
  line-height: 1;
  text-transform: uppercase;
}

@keyframes gate-float {
  0%,
  100% {
    transform: translate3d(0, 0, 0);
  }
  50% {
    transform: translate3d(0, -10px, 0);
  }
}

/* -----------------------------------------------------------------------------
   Shared below-the-fold type
   -------------------------------------------------------------------------- */
.section-head {
  display: grid;
  gap: var(--space-3);
  max-width: 62ch;
}

.section-head__eyebrow {
  color: var(--accent-text);
}

.section-head__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: clamp(30px, 3.6vw, 44px);
  font-weight: var(--weight-display);
  letter-spacing: calc(var(--tracking-display) * 1.8);
  line-height: 1.06;
}

.section-head__sub {
  max-width: 52ch;
  color: var(--text-muted);
  font-size: 17px;
  line-height: 1.6;
}

.section-head--center {
  justify-items: center;
  margin: 0 auto;
  text-align: center;
}

/* -----------------------------------------------------------------------------
   Portals
   -------------------------------------------------------------------------- */
.portals {
  max-width: 1320px;
  margin: 0 auto;
  padding: calc(var(--space-7) * 2.4) var(--space-7);
  scroll-margin-top: var(--space-6);
}

.portals__grid {
  display: grid;
  gap: var(--space-5);
  margin-top: calc(var(--space-7) * 1.1);
}

.portal {
  position: relative;
  display: grid;
  align-content: start;
  gap: var(--space-5);
  padding: calc(var(--space-6) * 1.25);
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-sheet);
  box-shadow: var(--shadow-soft);
  transition:
    transform var(--motion-push) var(--ease-out),
    box-shadow var(--motion-push) var(--ease-out),
    border-color var(--motion-push) var(--ease-out);
}

.portal::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background-image: var(--gradient-primary);
}

.portal--warden::before {
  background-image: linear-gradient(90deg, var(--accent-b-500) 0%, var(--accent-b-300) 100%);
}

.portal:hover {
  transform: translate3d(0, -4px, 0);
  box-shadow: var(--shadow-lifted);
}

.portal--student:hover {
  border-color: color-mix(in srgb, var(--accent-a) 28%, var(--line));
}

.portal--warden:hover {
  border-color: color-mix(in srgb, var(--accent-b-500) 34%, var(--line));
}

.portal__numeral {
  position: absolute;
  top: var(--space-4);
  right: var(--space-5);
  color: var(--bg-deep);
  font-family: var(--font-display);
  font-size: 88px;
  font-weight: var(--weight-display);
  letter-spacing: calc(var(--tracking-display) * 4);
  line-height: 1;
  user-select: none;
  pointer-events: none;
}

.portal__head {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.portal__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 52px;
  height: 52px;
  border-radius: var(--radius-tile);
  background: var(--accent-soft);
  color: var(--accent-text);
}

.portal--warden .portal__icon {
  background: var(--accent-b-soft);
  color: var(--accent-b-text);
}

.portal__eyebrow {
  margin-bottom: var(--space-1);
  color: var(--accent-text);
}

.portal--warden .portal__eyebrow {
  color: var(--accent-b-text);
}

.portal__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: clamp(24px, 2.6vw, 30px);
  font-weight: 700;
  letter-spacing: calc(var(--tracking-screen-title) * 0.7);
  line-height: 1.1;
}

.portal__line {
  position: relative;
  max-width: 34ch;
  color: var(--text-muted);
  font-size: 17px;
  line-height: 1.55;
}

.portal__list {
  position: relative;
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.portal__list li {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  color: var(--text-muted);
  font-size: 15px;
  line-height: 1.45;
}

.portal__list svg {
  flex: none;
  margin-top: 2px;
  color: var(--accent-text);
}

.portal--warden .portal__list svg {
  color: var(--accent-b-text);
}

.portal__cta {
  justify-self: start;
  margin-top: var(--space-1);
}

.portal__cta svg {
  transition: transform var(--motion-fade) var(--ease-out);
}

.portal__cta:hover svg {
  transform: translate3d(3px, 0, 0);
}

/* -----------------------------------------------------------------------------
   Workflow
   -------------------------------------------------------------------------- */
.workflow {
  background: var(--bg-deep);
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  scroll-margin-top: var(--space-6);
}

.workflow__inner {
  max-width: 1320px;
  margin: 0 auto;
  padding: calc(var(--space-7) * 2.4) var(--space-7);
}

.workflow__list {
  display: grid;
  gap: var(--space-6);
  margin: calc(var(--space-7) * 1.1) 0 0;
  padding: 0;
  list-style: none;
}

.workflow-step {
  position: relative;
  display: grid;
  align-content: start;
  gap: var(--space-2);
}

.workflow-step__top {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-2);
}

.workflow-step__number {
  color: var(--accent-text);
  font-family: var(--font-body);
  font-size: var(--text-overline);
  font-weight: var(--weight-overline);
  letter-spacing: var(--tracking-overline);
}

.workflow-step__icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: var(--radius-full);
  background-image: var(--gradient-sync);
  color: var(--accent-b-ink);
  box-shadow: var(--shadow-soft);
}

.workflow-step__title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 700;
  line-height: 1.2;
}

.workflow-step__text {
  max-width: 40ch;
  color: var(--text-muted);
  font-size: 15px;
  line-height: 1.55;
}

.workflow__note {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-top: calc(var(--space-7) * 1.1);
  color: var(--text-muted);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
}

.workflow__note svg {
  color: var(--success);
}

/* -----------------------------------------------------------------------------
   Institutional footer
   -------------------------------------------------------------------------- */
.site-footer {
  background: var(--hero-ink);
  color: var(--hero-on-dark);
}

.site-footer a:focus-visible {
  outline-color: var(--hero-on-dark);
}

.site-footer__inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-6);
  max-width: 1320px;
  margin: 0 auto;
  padding: calc(var(--space-7) * 1.6) var(--space-7) var(--space-7);
  border-bottom: 1px solid var(--hero-hairline);
}

.site-footer__brand {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.site-footer__brand img {
  width: 40px;
  height: 40px;
  padding: var(--space-1);
  object-fit: contain;
  background: var(--hero-on-dark);
  border-radius: var(--radius-tile);
}

.site-footer__title {
  color: var(--hero-on-dark);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
}

.site-footer__sub {
  margin-top: 2px;
  color: var(--hero-on-dark-muted);
  font-size: 14px;
}

.site-footer__links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-5);
}

.site-footer__links a {
  display: inline-flex;
  align-items: center;
  min-height: 48px;
  color: var(--hero-on-dark-muted);
  font-size: 14px;
  font-weight: 600;
  transition: color var(--motion-fade) var(--ease-out);
}

.site-footer__links a:hover {
  color: var(--hero-on-dark);
}

.site-footer__bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  max-width: 1320px;
  margin: 0 auto;
  padding: var(--space-5) var(--space-7) var(--space-7);
  color: var(--hero-on-dark-subtle);
  font-size: var(--text-caption);
}

/* -----------------------------------------------------------------------------
   Motion — opacity + transform only, so animation stays on the compositor
   -------------------------------------------------------------------------- */
.reveal {
  opacity: 0;
  transform: translate3d(0, 24px, 0);
  transition:
    opacity 600ms var(--ease-out),
    transform 600ms var(--ease-out);
  transition-delay: var(--reveal-delay, 0ms);
  will-change: opacity, transform;
}

.reveal--in {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}

.hero__copy > * {
  animation: hero-rise 650ms var(--ease-out) both;
}

.hero__copy > *:nth-child(1) {
  animation-delay: 40ms;
}

.hero__copy > *:nth-child(2) {
  animation-delay: 110ms;
}

.hero__copy > *:nth-child(3) {
  animation-delay: 180ms;
}

.hero__copy > *:nth-child(4) {
  animation-delay: 250ms;
}

@keyframes hero-rise {
  from {
    opacity: 0;
    transform: translate3d(0, 18px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

/* -----------------------------------------------------------------------------
   Responsive
   -------------------------------------------------------------------------- */
@media (min-width: 1000px) {
  .hero__nav-links {
    display: flex;
  }

  .hero__inner {
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
    align-items: center;
  }

  .hero__visual {
    justify-content: flex-end;
  }
}

@media (min-width: 900px) {
  .portals__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-6);
  }

  .workflow__list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-7);
  }

  .workflow-step:not(:last-child)::after {
    content: '';
    position: absolute;
    top: 24px;
    left: 100%;
    width: var(--space-7);
    height: 1px;
    background: var(--line);
  }
}

@media (max-width: 999px) {
  .hero__inner {
    grid-template-columns: minmax(0, 1fr);
    gap: calc(var(--space-7) * 1.4);
  }

  .hero__copy {
    max-width: 680px;
  }

  .hero__title {
    max-width: 14ch;
  }
}

@media (max-width: 780px) {
  .hero {
    background-image:
      linear-gradient(
        180deg,
        var(--hero-veil-strong) 0%,
        var(--hero-veil-strong) 46%,
        var(--hero-veil-mid) 100%
      ),
      url('/GOV.webp');
  }

  .hero::after {
    height: 10vh;
  }

  .hero__nav-inner {
    padding: var(--space-2) var(--space-5);
  }

  .hero__inner {
    padding: 0 var(--space-5);
  }

  .hero__title {
    font-size: clamp(42px, 9vw, 64px);
  }

  .hero__sub {
    font-size: 16px;
  }

  .portals,
  .workflow__inner {
    padding-left: var(--space-5);
    padding-right: var(--space-5);
  }

  .site-footer__inner {
    padding-left: var(--space-5);
    padding-right: var(--space-5);
  }

  .site-footer__bottom {
    padding-left: var(--space-5);
    padding-right: var(--space-5);
  }
}

@media (max-width: 720px) {
  .hero__nav-link--warden {
    display: none;
  }

  .hero__brand-overline {
    display: none;
  }
}

@media (max-width: 560px) {
  .hero {
    padding: 104px 0 64px;
  }

  .hero__nav-inner {
    gap: var(--space-3);
    padding: var(--space-2) var(--space-4);
  }

  .hero__brand-crest {
    width: 40px;
    height: 40px;
  }

  .hero__brand-name {
    font-size: 15px;
  }

  .hero__login {
    padding: 0 var(--space-4);
    font-size: 13px;
  }

  .hero__theme {
    width: 40px;
    height: 40px;
  }

  .hero__inner {
    padding: 0 var(--space-4);
  }

  .hero__ctas {
    width: 100%;
  }

  .hero__ctas .ui-btn {
    width: 100%;
  }

  .portal__cta {
    width: 100%;
  }

  .gate-pass {
    padding: var(--space-5);
  }

  .gate-pass__id {
    font-size: 34px;
  }

  .portals,
  .workflow__inner {
    padding-left: var(--space-4);
    padding-right: var(--space-4);
  }

  .portal {
    padding: var(--space-6);
  }

  .portal__numeral {
    font-size: 72px;
  }

  .site-footer__inner {
    padding-left: var(--space-4);
    padding-right: var(--space-4);
  }

  .site-footer__bottom {
    padding-left: var(--space-4);
    padding-right: var(--space-4);
  }
}

@media (max-width: 400px) {
  .hero__title {
    font-size: 40px;
  }

  .hero__brand-name {
    font-size: 14px;
  }

  .hero__login {
    padding: 0 var(--space-3);
  }
}

/* -----------------------------------------------------------------------------
   Reduced motion — content is simply there, no travel or floating
   -------------------------------------------------------------------------- */
@media (prefers-reduced-motion: reduce) {
  .reveal {
    opacity: 1;
    transform: none;
  }

  .hero__copy > *,
  .hero__visual,
  .gate-pass {
    animation: none;
  }

  .portal:hover,
  .hero__login--solid:hover,
  .hero__nav-link::after,
  .portal__cta:hover svg {
    transform: none;
  }
}
`;
