import { Loader2 } from 'lucide-react';

export default function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const classes = [
    'ui-btn',
    `ui-btn--${variant}`,
    `ui-btn--${size}`,
    fullWidth && 'ui-btn--full',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      <style href="ui-button" precedence="default">{STYLES}</style>
      {loading && <Loader2 className="ui-btn__spinner" size={18} aria-hidden="true" />}
      <span className="ui-btn__label">{children}</span>
    </button>
  );
}

const STYLES = `.ui-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: 48px;
  padding: 0 var(--space-6);
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  font-family: var(--font-body);
  font-size: var(--text-button);
  font-weight: var(--weight-button);
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition:
    transform var(--motion-fade) var(--ease-out),
    box-shadow var(--motion-fade) var(--ease-out),
    background-color var(--motion-fade) var(--ease-out),
    filter var(--motion-fade) var(--ease-out);
}

.ui-btn:active:not(:disabled) {
  transform: translateY(1px);
}

.ui-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.ui-btn--full {
  width: 100%;
}

.ui-btn--md {
  min-height: 48px;
}

.ui-btn--lg {
  min-height: 56px;
  padding: 0 var(--space-7);
}

/* Primary runs accent → ember so it reads as brand, not a flat fill */
.ui-btn--primary {
  background-image: var(--gradient-primary);
  color: var(--accent-a-ink);
  box-shadow: var(--shadow-primary);
}

.ui-btn--primary:hover:not(:disabled) {
  filter: brightness(1.06);
  box-shadow: var(--shadow-lifted);
}

.ui-btn--secondary {
  background: var(--surface);
  border-color: var(--line);
  color: var(--text);
  box-shadow: var(--shadow-soft);
}

.ui-btn--secondary:hover:not(:disabled) {
  background: var(--bg-deep);
}

.ui-btn--ghost {
  background: transparent;
  color: var(--text);
}

.ui-btn--ghost:hover:not(:disabled) {
  background: var(--bg-deep);
}

.ui-btn--danger {
  background: var(--danger);
  color: var(--on-danger);
  box-shadow: var(--shadow-soft);
}

.ui-btn--danger:hover:not(:disabled) {
  filter: brightness(1.06);
}

.ui-btn__spinner {
  animation: ui-btn-spin 800ms linear infinite;
}

@keyframes ui-btn-spin {
  to {
    transform: rotate(360deg);
  }
}
`;
