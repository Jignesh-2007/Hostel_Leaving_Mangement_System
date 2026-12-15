import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Skeleton from './ui/Skeleton';

export default function ProtectedRoute({ children }) {
  const { authStatus } = useAuth();

  if (authStatus === 'loading') {
    return (
      <div className="route-guard" role="status" aria-live="polite">
        <span className="sr-only">Checking your hostel record…</span>
        <div className="route-guard__card">
          <style href="route-guard" precedence="default">{STYLES}</style>
          <Skeleton width={56} height={56} radius="var(--radius-tile)" />
          <Skeleton width="62%" height={22} radius="var(--radius-chip)" />
          <Skeleton width="92%" height={14} />
          <Skeleton width="78%" height={14} />
          <Skeleton height={48} radius="var(--radius-full)" style={{ marginTop: 'var(--space-3)' }} />
        </div>
      </div>
    );
  }

  if (authStatus === 'unregistered') {
    return <Navigate to="/onboarding" replace />;
  }

  if (authStatus !== 'student') {
    return <Navigate to="/login" replace />;
  }

  return children;
}

const STYLES = `/* =============================================================================
   ProtectedRoute.jsx — skeleton gate while the JWT is verified
   All values read from tokens.css.
   ========================================================================== */

.route-guard {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  min-height: 100svh;
  padding: var(--screen-padding);
  background: var(--bg);
}

.route-guard__card {
  display: grid;
  gap: var(--space-4);
  width: 100%;
  max-width: 420px;
  padding: var(--space-6);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-soft);
}
`;
