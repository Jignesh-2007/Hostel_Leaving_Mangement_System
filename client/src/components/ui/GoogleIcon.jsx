// =============================================================================
// GoogleIcon.jsx — the official four-colour Google "G"
//
// Google's sign-in branding rules allow the mark in its own four colours only:
// never monochrome, never recoloured, never redrawn. The fills therefore read
// brand tokens that are identical in light and dark themes, and the mark is
// sized in whole pixels so it stays crisp from 16px to 20px.
//
// It is decorative: the button label already says "Google", so screen readers
// must hear the label once, not twice.
// =============================================================================

export default function GoogleIcon({ size = 20, className = '' }) {
  return (
    <>
      <style href="ui-google-icon" precedence="default">{STYLES}</style>
      <svg
        className={['ui-google-icon', className].filter(Boolean).join(' ')}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        <path
          fill="var(--google-blue)"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="var(--google-green)"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="var(--google-yellow)"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="var(--google-red)"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
    </>
  );
}

const STYLES = `.ui-google-icon {
  display: block;
  flex: none;
}
`;
