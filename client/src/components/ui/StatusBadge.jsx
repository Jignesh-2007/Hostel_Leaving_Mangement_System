
const TONE_BY_STATUS = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  'not returned': 'warning',
  'on time': 'success',
  'late return': 'danger',
};

export default function StatusBadge({ status, tone, className = '' }) {
  const resolvedTone =
    tone || TONE_BY_STATUS[String(status).trim().toLowerCase()] || 'neutral';

  return (
    <span className={`ui-badge ui-badge--${resolvedTone} ${className}`.trim()}>
      <style href="ui-badge" precedence="default">{STYLES}</style>
      <span className="ui-badge__dot" aria-hidden="true" />
      {status}
    </span>
  );
}

const STYLES = `.ui-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-full);
  font-family: var(--font-body);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  line-height: 1.5;
  white-space: nowrap;
}

.ui-badge__dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  background: currentColor;
}

.ui-badge--neutral {
  background: var(--bg-deep);
  color: var(--text-muted);
}

.ui-badge--warning {
  background: var(--accent-b-soft);
  color: var(--accent-b-text);
}

.ui-badge--success {
  background: var(--success-soft);
  color: var(--success);
}

.ui-badge--danger {
  background: var(--danger-soft);
  color: var(--danger);
}

.ui-badge--verified {
  background: var(--verified-soft);
  color: var(--verified);
}
`;
