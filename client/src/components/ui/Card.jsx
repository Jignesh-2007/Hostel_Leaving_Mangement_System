
export default function Card({
  variant = 'default',
  as: Tag = 'div',
  className = '',
  children,
  ...props
}) {
  const classes = ['ui-card', `ui-card--${variant}`, className]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag className={classes} {...props}>
      <style href="ui-card" precedence="default">{STYLES}</style>
      {children}
    </Tag>
  );
}

const STYLES = `.ui-card {
  padding: var(--space-6);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-soft);
}

.ui-card--elevated {
  border-color: transparent;
  border-radius: var(--radius-card-lg);
  box-shadow: var(--shadow-lifted);
}

/* Liquid Glass surface (design.md §5): translucent layered fill, crisp
   specular hairline, top inner light and a soft depth shadow. */
.ui-card--glass {
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-card-lg);
  box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
}

/* Champagne is reserved for premium paywall moments — calm, not alarming */
.ui-card--champagne {
  background: var(--champagne);
  border-color: transparent;
  color: var(--champagne-ink);
}

.ui-card--flush {
  padding: 0;
}
`;
