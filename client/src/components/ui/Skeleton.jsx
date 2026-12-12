export default function Skeleton({
  width = '100%',
  height = 16,
  radius,
  variant = 'block',
  className = '',
  style,
}) {
  const classes = ['ui-skeleton', `ui-skeleton--${variant}`, className]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <style href="ui-skeleton" precedence="default">{STYLES}</style>
      <span
        className={classes}
        aria-hidden="true"
        style={{
          width,
          height,
          borderRadius: radius,
          ...style,
        }}
      />
    </>
  );
}

const STYLES = `
.ui-skeleton {
  display: block;
  background: linear-gradient(
    90deg,
    var(--bg-deep) 25%,
    var(--surface-2) 37%,
    var(--bg-deep) 63%
  );
  background-size: 400% 100%;
  border-radius: var(--radius-chip);
  animation: ui-skeleton-shimmer 1.4s ease infinite;
}

.ui-skeleton--circle {
  border-radius: var(--radius-full);
}

@keyframes ui-skeleton-shimmer {
  from {
    background-position: 100% 50%;
  }
  to {
    background-position: 0 50%;
  }
}
`;
