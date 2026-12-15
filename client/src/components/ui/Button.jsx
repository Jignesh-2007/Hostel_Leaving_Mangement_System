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
  box-shadow: var(--shadow-primary), inset 0 1px 0 var(--glass-inner);
}

.ui-btn--primary:hover:not(:disabled) {
  filter: brightness(1.06);
  box-shadow: var(--shadow-lifted), inset 0 1px 0 var(--glass-inner);
}

/* Liquid Glass action (design.md §5) for secondary choices on glass surfaces */
.ui-btn--glass {
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border-color: var(--glass-specular);
  color: var(--text);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
}

.ui-btn--glass:hover:not(:disabled) {
  filter: brightness(1.06);
}

/* Official Google action: a solid dark pill that carries the four-colour mark.
   It stays dark in both themes, like every Google-branded button, and white
   ink on near-black keeps the label at full contrast over any backdrop. */
.ui-btn--google {
  background-color: var(--hero-ink);
  border-color: color-mix(in srgb, var(--hero-on-dark) 18%, transparent);
  color: var(--hero-on-dark);
  box-shadow:
    0 10px 26px rgb(var(--shadow-rgb) / 0.28),
    inset 0 1px 0 color-mix(in srgb, var(--hero-on-dark) 14%, transparent);
}

.ui-btn--google:hover:not(:disabled) {
  background-color: color-mix(in srgb, var(--hero-ink) 86%, var(--hero-on-dark));
  border-color: color-mix(in srgb, var(--hero-on-dark) 34%, transparent);
  box-shadow:
    0 14px 32px rgb(var(--shadow-rgb) / 0.34),
    inset 0 1px 0 color-mix(in srgb, var(--hero-on-dark) 20%, transparent);
}

.ui-btn--google:active:not(:disabled) {
  background-color: var(--hero-ink);
  box-shadow:
    0 4px 12px rgb(var(--shadow-rgb) / 0.26),
    inset 0 1px 0 color-mix(in srgb, var(--hero-on-dark) 12%, transparent);
}

.ui-btn--google:focus-visible {
  outline: 2px solid var(--accent-text);
  outline-offset: 2px;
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
