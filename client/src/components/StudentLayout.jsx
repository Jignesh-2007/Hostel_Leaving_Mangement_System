import { useState } from 'react';
import { Bell, FilePlus2, FileText, Home, IdCard, LogOut } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/student', label: 'Home', tabLabel: 'Home', icon: Home, end: true },
  { to: '/student/profile', label: 'Profile', tabLabel: 'Profile', icon: IdCard },
  { to: '/student/apply', label: 'Apply', tabLabel: 'Apply', icon: FilePlus2 },
  { to: '/student/passes', label: 'My Passes', tabLabel: 'Passes', icon: FileText },
  { to: '/student/notices', label: 'Notices', tabLabel: 'Notices', icon: Bell },
];

// The fallback avatar is a single letter, matching the Profile page.
function initialOf(name) {
  const match = String(name || '')
    .split(/\s+/)
    .find((part) => /[A-Za-z]/.test(part));

  return match ? match[0].toUpperCase() : 'S';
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
  const initial = initialOf(name);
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

      {/* Desktop: left sidebar ------------------------------------------------ */}
      <aside className="sl-side">
        <Link className="sl-brand" to="/student" aria-label="GCOEARA Hostel Outpass home">
          <img className="sl-brand__crest" src="/clg_logo.jpg" alt="" width="40" height="40" />
          <span className="sl-brand__text">
            <span className="sl-brand__overline">GCOEARA</span>
            <span className="sl-brand__name">Hostel Outpass</span>
          </span>
        </Link>

        <nav className="sl-nav" aria-label="Student portal">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={navClass}>
              <span className="sl-nav__iconwrap" aria-hidden="true">
                <Icon size={18} />
              </span>
              <span className="sl-nav__label">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sl-side__foot">
          <span className="sl-user__pill" title={name}>
            <span className="sl-user__avatar" aria-hidden="true">
              {showPhoto ? (
                <img src={photoUrl} alt="" onError={() => setBrokenPhoto(photoUrl)} />
              ) : (
                initial
              )}
            </span>
            <span className="sl-user__name">{name}</span>
          </span>
          <Link className="sl-logout" to="/login" onClick={handleSignOut}>
            <LogOut size={18} aria-hidden="true" />
            Logout
          </Link>
        </div>
      </aside>

      {/* Mobile: compact top bar ---------------------------------------------- */}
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
            initial
          )}
        </span>
        <Link className="sl-mhead__logout" to="/login" onClick={handleSignOut} aria-label="Logout">
          <LogOut size={18} aria-hidden="true" />
        </Link>
      </header>

      <div className="sl-body">
        <main className="sl-main">{children}</main>
      </div>

      {/* Mobile: fixed bottom tab bar ----------------------------------------- */}
      <nav className="sl-tabs" aria-label="Student portal">
        {NAV_ITEMS.map(({ to, tabLabel, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={tabClass}>
            <span className="sl-tab__iconwrap" aria-hidden="true">
              <Icon size={20} />
            </span>
            <span className="sl-tab__label">{tabLabel}</span>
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

/* Desktop sidebar — floating Liquid Glass rail (design.md §4) --------------- */
.sl-side {
  position: fixed;
  inset: var(--space-3) auto var(--space-3) var(--space-3);
  z-index: 40;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  width: 252px;
  padding: var(--space-5) var(--space-4);
  overflow-y: auto;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card-lg);
  box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
}

.sl-brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  flex: none;
  padding: 0 var(--space-2);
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
  box-shadow: var(--shadow-soft), 0 0 0 1px var(--glass-specular);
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
  display: grid;
  gap: var(--space-1);
  align-content: start;
}

.sl-nav__link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 52px;
  padding: var(--space-1);
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  color: var(--text-muted);
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background-color var(--motion-pill) cubic-bezier(0.33, 1, 0.68, 1),
    border-color var(--motion-fade) var(--ease-out),
    color var(--motion-fade) var(--ease-out),
    transform 140ms var(--ease-out);
}

/* Refined Liquid Glass icon container — never a flat grey circle */
.sl-nav__iconwrap {
  display: grid;
  place-items: center;
  flex: none;
  width: 38px;
  height: 38px;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--text-subtle);
  transition:
    background-color var(--motion-fade) var(--ease-out),
    border-color var(--motion-fade) var(--ease-out),
    color var(--motion-fade) var(--ease-out);
}

.sl-nav__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sl-nav__link:hover {
  color: var(--text);
}

.sl-nav__link:hover .sl-nav__iconwrap {
  border-color: var(--glass-specular-strong);
  color: var(--text);
}

.sl-nav__link:active {
  transform: scale(0.985);
}

.sl-nav__link--active {
  background-color: color-mix(in srgb, var(--accent-soft) 62%, transparent);
  background-image: var(--glass-layer);
  border-color: var(--glass-specular);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--accent-text);
  font-weight: 700;
  animation: sl-pill-in 300ms cubic-bezier(0.33, 1, 0.68, 1);
}

.sl-nav__link--active .sl-nav__iconwrap {
  background-color: color-mix(in srgb, var(--accent-soft) 82%, transparent);
  border-color: var(--glass-specular-strong);
  color: var(--accent-text);
}

@keyframes sl-pill-in {
  from {
    transform: scale(0.96);
  }
  to {
    transform: scale(1);
  }
}

.sl-side__foot {
  display: grid;
  gap: var(--space-2);
  margin-top: auto;
  padding-top: var(--space-4);
  border-top: 1px dashed var(--line);
}

.sl-user__pill {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  min-height: 48px;
  padding: 4px var(--space-3) 4px 4px;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--text);
  font-size: 13px;
  font-weight: 650;
}

.sl-user__avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 34px;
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
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sl-logout {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 48px;
  padding: 0 var(--space-3);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  box-shadow: inset 0 1px 0 var(--glass-inner);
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
  background-color: var(--danger-soft);
  border-color: color-mix(in srgb, var(--danger) 30%, transparent);
  color: var(--danger);
}

/* Content ------------------------------------------------------------------ */
.sl-body {
  position: relative;
  z-index: 1;
  margin-left: calc(252px + (var(--space-3) * 2));
  overflow-x: clip;
}

.sl-main {
  width: 100%;
  max-width: 1040px;
  margin: 0 auto;
  padding: var(--space-7) var(--space-7) var(--space-7);
}

/* Compact mobile header — floating Liquid Glass pill ---------------------- */
.sl-mhead {
  position: sticky;
  top: calc(var(--space-2) + env(safe-area-inset-top));
  z-index: 40;
  display: none;
  align-items: center;
  gap: var(--space-2);
  margin: var(--space-2) var(--space-3) 0;
  padding: var(--space-1) var(--space-1) var(--space-1) var(--space-2);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
}

.sl-mhead .sl-brand {
  padding: 0;
}

.sl-mhead .sl-brand__crest {
  width: 32px;
  height: 32px;
}

.sl-mhead__avatar {
  margin-left: auto;
  width: 38px;
  height: 38px;
  box-shadow:
    0 0 0 1px var(--glass-specular),
    inset 0 1px 0 var(--glass-inner);
}

.sl-mhead__logout {
  display: grid;
  place-items: center;
  flex: none;
  width: 48px;
  height: 48px;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--text-muted);
  transition:
    background-color var(--motion-fade) var(--ease-out),
    color var(--motion-fade) var(--ease-out);
}

.sl-mhead__logout:hover {
  background-color: var(--danger-soft);
  color: var(--danger);
}

/* Floating bottom task bar — Liquid Glass pill above the content edge ------ */
.sl-tabs {
  position: fixed;
  left: var(--space-3);
  right: var(--space-3);
  bottom: calc(var(--space-3) + env(safe-area-inset-bottom));
  z-index: 50;
  display: none;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--space-1);
  padding: var(--space-1);
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
}

.sl-tab {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 2px;
  min-width: 0;
  min-height: 56px;
  padding: var(--space-1) 2px;
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  color: var(--text-subtle);
  font-size: var(--text-tab);
  font-weight: var(--weight-tab);
  text-decoration: none;
  transition:
    background-color var(--motion-pill) cubic-bezier(0.33, 1, 0.68, 1),
    border-color var(--motion-fade) var(--ease-out),
    color var(--motion-fade) var(--ease-out),
    transform 140ms var(--ease-out);
}

.sl-tab__iconwrap {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: var(--radius-full);
  transition:
    background-color var(--motion-fade) var(--ease-out),
    box-shadow var(--motion-fade) var(--ease-out);
}

.sl-tab__label {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sl-tab:hover .sl-tab__iconwrap {
  background-color: var(--glass-bg);
}

.sl-tab:active {
  transform: scale(0.97);
}

.sl-tab--active {
  background-color: color-mix(in srgb, var(--accent-soft) 66%, transparent);
  background-image: var(--glass-layer);
  border-color: var(--glass-specular);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--accent-text);
  font-weight: var(--weight-tab-active);
  animation: sl-tab-in 300ms cubic-bezier(0.33, 1, 0.68, 1);
}

.sl-tab--active .sl-tab__iconwrap {
  background-color: color-mix(in srgb, var(--accent-soft) 80%, transparent);
  box-shadow: inset 0 1px 0 var(--glass-inner);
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
@media (max-width: 1023px) {
  .sl-side {
    display: none;
  }

  .sl-body {
    margin-left: 0;
  }

  .sl-mhead {
    display: flex;
  }

  .sl-tabs {
    display: grid;
  }

  .sl-main {
    padding: var(--space-5) var(--space-4) calc(112px + env(safe-area-inset-bottom));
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
  .sl-nav__iconwrap,
  .sl-tab,
  .sl-tab__iconwrap,
  .sl-mhead__logout,
  .sl-logout {
    transition: none;
  }

  .sl-nav__link:active,
  .sl-tab:active {
    transform: none;
  }
}
`;
