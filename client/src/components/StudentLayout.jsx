import { useState } from 'react';
import { Bell, FilePlus2, FileText, Home, LogOut } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/student', label: 'Home', tabLabel: 'Home', icon: Home, end: true },
  { to: '/student/apply', label: 'Apply', tabLabel: 'Apply', icon: FilePlus2 },
  { to: '/student/passes', label: 'My Passes', tabLabel: 'Passes', icon: FileText },
  { to: '/student/notices', label: 'Notices', tabLabel: 'Notices', icon: Bell },
];

function initialsOf(name) {
  const parts = String(name || '')
    .split(/\s+/)
    .filter((part) => /[A-Za-z]/.test(part));

  if (parts.length === 0) return 'ST';

  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

const navClass = ({ isActive }) =>
  ['sl-nav__link', isActive && 'sl-nav__link--active'].filter(Boolean).join(' ');

const tabClass = ({ isActive }) =>
  ['sl-tab', isActive && 'sl-tab--active'].filter(Boolean).join(' ');

export default function StudentLayout({ children }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [brokenPhoto, setBrokenPhoto] = useState('');

  const name = profile?.full_name?.trim() || 'Hostel Student';
  const initials = initialsOf(name);
  const photoUrl = profile?.resolved_photo_url || '';
  const showPhoto = Boolean(photoUrl) && brokenPhoto !== photoUrl;

  const handleSignOut = async (event) => {
    event.preventDefault();
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="sl">
      <style href="student-layout" precedence="default">{STYLES}</style>

      {/* Heritage backdrop: jali lattice + two slow ambient light orbs -------- */}
      <div className="sl-backdrop" aria-hidden="true">
        <svg className="sl-jali" focusable="false">
          <defs>
            <pattern id="sl-jali-tile" width="96" height="96" patternUnits="userSpaceOnUse">
              <g
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M48 0 96 48 48 96 0 48Z" />
                <path d="M24 24h48v48H24Z" />
                <path d="M48 24 60 36 72 48 60 60 48 72 36 60 24 48 36 36Z" />
                <circle cx="48" cy="48" r="10" />
                <path d="M0 20a20 20 0 0 1 20-20" />
                <path d="M76 0a20 20 0 0 1 20 20" />
                <path d="M96 76a20 20 0 0 1-20 20" />
                <path d="M20 96a20 20 0 0 1-20-20" />
                <circle cx="48" cy="0" r="2" fill="currentColor" stroke="none" />
                <circle cx="96" cy="48" r="2" fill="currentColor" stroke="none" />
                <circle cx="48" cy="96" r="2" fill="currentColor" stroke="none" />
                <circle cx="0" cy="48" r="2" fill="currentColor" stroke="none" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#sl-jali-tile)" />
        </svg>
        <span className="sl-orb sl-orb--gold" />
        <span className="sl-orb sl-orb--indigo" />
      </div>

      <header className="sl-top">
        <div className="sl-top__inner">
          <Link className="sl-brand" to="/student" aria-label="GCOEARA Hostel Outpass home">
            <img
              className="sl-brand__crest"
              src="/clg_logo.jpg"
              alt=""
              width="40"
              height="40"
            />
            <span className="sl-brand__text">
              <span className="sl-brand__overline">GCOEARA</span>
              <span className="sl-brand__name">Hostel Outpass</span>
            </span>
          </Link>

          <nav className="sl-nav" aria-label="Student portal">
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className={navClass}>
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="sl-user">
            <span className="sl-user__pill" title={name}>
              <span className="sl-user__avatar" aria-hidden="true">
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
              <span className="sl-user__name">{name}</span>
            </span>
            <Link className="sl-logout" to="/login" onClick={handleSignOut}>
              <LogOut size={16} aria-hidden="true" />
              Logout
            </Link>
          </div>
        </div>
      </header>

      <header className="sl-mhead">
        <Link className="sl-brand" to="/student" aria-label="GCOEARA Hostel Outpass home">
          <img className="sl-brand__crest" src="/clg_logo.jpg" alt="" width="32" height="32" />
          <span className="sl-brand__text">
            <span className="sl-brand__overline">GCOEARA</span>
            <span className="sl-brand__name">Hostel Outpass</span>
          </span>
        </Link>
        <span className="sl-user__avatar sl-mhead__avatar" title={name} aria-label={name}>
          {showPhoto ? (
            <img src={photoUrl} alt="" onError={() => setBrokenPhoto(photoUrl)} />
          ) : (
            initials
          )}
        </span>
        <Link className="sl-mhead__logout" to="/login" onClick={handleSignOut} aria-label="Logout">
          <LogOut size={18} aria-hidden="true" />
        </Link>
      </header>

      <main className="sl-main">{children}</main>

      <nav className="sl-tabs" aria-label="Student portal">
        {NAV_ITEMS.map(({ to, tabLabel, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={tabClass}>
            <Icon size={20} aria-hidden="true" />
            <span>{tabLabel}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

const STYLES = `
.sl {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  min-height: 100svh;
  background: var(--bg);
  color: var(--text);
}

/* Heritage backdrop --------------------------------------------------------- */
.sl-backdrop {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

/* Delicate jali lattice, faint enough to frame content without touching it */
.sl-jali {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  color: var(--text);
  opacity: 0.05;
  -webkit-mask-image: radial-gradient(
    120% 100% at 50% 32%,
    transparent 24%,
    black 82%
  );
  mask-image: radial-gradient(
    120% 100% at 50% 32%,
    transparent 24%,
    black 82%
  );
}

/* Two breathing ambient washes: saffron-gold and deep indigo-slate */
.sl-orb {
  position: absolute;
  width: 52vmax;
  height: 52vmax;
  border-radius: 50%;
  pointer-events: none;
  will-change: transform;
}

.sl-orb--gold {
  top: -16vmax;
  left: -14vmax;
  background: radial-gradient(
    circle at 50% 50%,
    color-mix(in srgb, var(--accent-b-400) 58%, var(--ember)) 0%,
    transparent 66%
  );
  opacity: 0.3;
  animation: sl-orb-gold 22s ease-in-out infinite alternate;
}

.sl-orb--indigo {
  right: -18vmax;
  bottom: -20vmax;
  background: radial-gradient(
    circle at 50% 50%,
    color-mix(in srgb, var(--hero-ink) 74%, var(--verified)) 0%,
    transparent 66%
  );
  opacity: 0.2;
  animation: sl-orb-indigo 18s ease-in-out infinite alternate;
}

@keyframes sl-orb-gold {
  from {
    transform: translate3d(0, 0, 0) scale(1);
  }
  to {
    transform: translate3d(7%, 6%, 0) scale(1.14);
  }
}

@keyframes sl-orb-indigo {
  from {
    transform: translate3d(0, 0, 0) scale(1.06);
  }
  to {
    transform: translate3d(-8%, -5%, 0) scale(1);
  }
}

/* Desktop top bar ---------------------------------------------------------- */
.sl-top {
  position: sticky;
  top: 0;
  z-index: 40;
  background: var(--glass-bg);
  border-bottom: 1px solid var(--line);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
}

.sl-top__inner {
  display: flex;
  align-items: center;
  gap: var(--space-5);
  width: 100%;
  max-width: 1140px;
  margin: 0 auto;
  padding: var(--space-3) var(--space-5);
}

.sl-brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  flex: none;
  color: inherit;
  text-decoration: none;
}

.sl-brand__crest {
  width: 40px;
  height: 40px;
  padding: 2px;
  object-fit: contain;
  background: var(--hero-on-dark);
  border-radius: var(--radius-chip);
  box-shadow: var(--shadow-soft);
}

.sl-brand__text {
  display: grid;
  gap: 1px;
}

.sl-brand__overline {
  color: var(--text-subtle);
  font-size: 13px;
  font-weight: var(--weight-overline);
  letter-spacing: var(--tracking-overline);
  line-height: 1.1;
}

.sl-brand__name {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.2px;
  line-height: 1.15;
}

.sl-nav {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  margin: 0 auto;
}

.sl-nav__link {
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  padding: 0 var(--space-4);
  border-radius: var(--radius-full);
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background-color var(--motion-pill) cubic-bezier(0.22, 1, 0.36, 1),
    color var(--motion-fade) var(--ease-out),
    transform 140ms var(--ease-out);
}

.sl-nav__link:hover {
  background: var(--bg-deep);
  color: var(--text);
}

.sl-nav__link:active {
  transform: scale(0.97);
}

.sl-nav__link--active {
  background: var(--accent-soft);
  color: var(--accent-text);
  font-weight: 700;
  animation: sl-pill-in 300ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes sl-pill-in {
  from {
    transform: scale(0.94);
  }
  to {
    transform: scale(1);
  }
}

.sl-user {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex: none;
}

.sl-user__pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 40px;
  padding: 4px var(--space-4) 4px 4px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  color: var(--text);
  font-size: 13px;
  font-weight: 650;
}

.sl-user__avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  overflow: hidden;
  border-radius: var(--radius-full);
  background-image: var(--gradient-sync);
  color: var(--hero-on-dark);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.3px;
}

.sl-user__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: inherit;
}

.sl-user__name {
  max-width: 148px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sl-logout {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 0 var(--space-3);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color var(--motion-fade) var(--ease-out),
    border-color var(--motion-fade) var(--ease-out),
    color var(--motion-fade) var(--ease-out);
}

.sl-logout:hover {
  background: var(--danger-soft);
  border-color: color-mix(in srgb, var(--danger) 30%, transparent);
  color: var(--danger);
}

/* Compact mobile header ---------------------------------------------------- */
.sl-mhead {
  position: sticky;
  top: 0;
  z-index: 40;
  display: none;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background: var(--glass-bg);
  border-bottom: 1px solid var(--line);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
}

.sl-mhead .sl-brand__crest {
  width: 32px;
  height: 32px;
}

.sl-mhead__avatar {
  margin-left: auto;
  width: 34px;
  height: 34px;
}

.sl-mhead__logout {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: var(--radius-full);
  color: var(--text-muted);
  transition: background-color var(--motion-fade) var(--ease-out);
}

.sl-mhead__logout:hover {
  background: var(--danger-soft);
  color: var(--danger);
}

/* Content ------------------------------------------------------------------ */
.sl-main {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 1140px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-5) var(--space-7);
}

/* Fixed bottom tab bar ------------------------------------------------------ */
.sl-tabs {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 50;
  display: none;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 2px;
  padding: var(--space-2) var(--space-2) calc(var(--space-2) + env(safe-area-inset-bottom));
  background: var(--glass-bg);
  border-top: 1px solid var(--line);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
}

.sl-tab {
  display: grid;
  justify-items: center;
  gap: 2px;
  min-height: 52px;
  padding: var(--space-2) 0;
  border-radius: var(--radius-tile);
  color: var(--text-subtle);
  font-size: var(--text-tab);
  font-weight: var(--weight-tab);
  text-decoration: none;
  transition:
    background-color var(--motion-pill) cubic-bezier(0.22, 1, 0.36, 1),
    color var(--motion-fade) var(--ease-out),
    transform 140ms var(--ease-out);
}

.sl-tab:active {
  transform: scale(0.97);
}

.sl-tab--active {
  background: var(--accent-soft);
  color: var(--accent-text);
  font-weight: var(--weight-tab-active);
  animation: sl-tab-in 300ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes sl-tab-in {
  from {
    transform: scale(0.94);
  }
  to {
    transform: scale(1);
  }
}

/* Responsive --------------------------------------------------------------- */
@media (max-width: 1020px) {
  .sl-top__inner {
    gap: var(--space-3);
  }

  .sl-nav__link {
    padding: 0 var(--space-3);
  }

  .sl-user__name {
    display: none;
  }
}

@media (max-width: 900px) {
  .sl-top {
    display: none;
  }

  .sl-mhead {
    display: flex;
  }

  .sl-tabs {
    display: grid;
  }

  .sl-main {
    padding: var(--space-5) var(--space-4) calc(88px + env(safe-area-inset-bottom));
  }

  .sl-orb {
    width: 76vmax;
    height: 76vmax;
  }
}

/* Dark theme: the ambient washes can carry a touch more presence ------------- */
[data-theme='dark'] .sl-orb--gold {
  opacity: 0.24;
}

[data-theme='dark'] .sl-orb--indigo {
  opacity: 0.32;
}

/* Honour the OS "reduce motion" setting ------------------------------------ */
@media (prefers-reduced-motion: reduce) {
  .sl-orb,
  .sl-nav__link--active,
  .sl-tab--active {
    animation: none;
  }

  .sl-nav__link,
  .sl-tab {
    transition: none;
  }

  .sl-nav__link:active,
  .sl-tab:active {
    transform: none;
  }
}
`;
