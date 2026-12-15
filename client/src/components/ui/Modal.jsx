import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function Modal({
  open,
  onClose,
  title,
  size = 'md',
  variant = 'solid',
  footer,
  dismissible = true,
  children,
}) {
  const titleId = useId();
  const panelRef = useRef(null);
  const restoreFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const dismissibleRef = useRef(dismissible);
  dismissibleRef.current = dismissible;

  useEffect(() => {
    if (!open) return undefined;

    restoreFocusRef.current = document.activeElement;
    const panel = panelRef.current;
    const getFocusable = () =>
      panel ? Array.from(panel.querySelectorAll(FOCUSABLE)) : [];

    const firstItem = getFocusable()[0];
    (firstItem || panel)?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (dismissibleRef.current) onCloseRef.current?.();
        return;
      }

      if (event.key !== 'Tab' || !panel) return;

      const items = getFocusable();
      if (items.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (restoreFocusRef.current instanceof HTMLElement) {
        restoreFocusRef.current.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="ui-modal">
      <style href="ui-modal" precedence="default">{STYLES}</style>
      <div
        className="ui-modal__overlay"
        onClick={() => {
          if (dismissible) onCloseRef.current?.();
        }}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        className={`ui-modal__panel ui-modal__panel--${size} ${
          variant === 'glass' ? 'ui-modal__panel--glass' : ''
        }`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
      >
        <header className="ui-modal__header">
          {title && (
            <h2 className="ui-modal__title t-section-title" id={titleId}>
              {title}
            </h2>
          )}
          {dismissible && (
            <button
              type="button"
              className="ui-modal__close"
              onClick={() => onCloseRef.current?.()}
              aria-label="Close dialog"
            >
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </header>

        <div className="ui-modal__body">{children}</div>

        {footer && <footer className="ui-modal__footer">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

const STYLES = `.ui-modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 0;
}

.ui-modal__overlay {
  position: absolute;
  inset: 0;
  background: var(--overlay);
  -webkit-backdrop-filter: blur(8px) saturate(120%);
  backdrop-filter: blur(8px) saturate(120%);
  animation: ui-modal-overlay-in var(--motion-fade) var(--ease-out);
}

/* Bottom sheet on phones — opens from the bottom edge */
.ui-modal__panel {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 560px;
  max-height: 88vh;
  background: var(--sheet);
  border-radius: var(--radius-sheet) var(--radius-sheet) 0 0;
  box-shadow: var(--shadow-lifted);
  animation: ui-modal-sheet-in var(--motion-sheet) var(--ease-out);
}

.ui-modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-6) var(--space-6) var(--space-3);
}

/* Short, decision-only dialogs */
.ui-modal__panel--sm {
  max-width: 440px;
}

/* Liquid Glass sheet: translucent wash, specular hairline, top inner light */
.ui-modal__panel--glass {
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-inner);
  -webkit-backdrop-filter: var(--glass-blur-strong);
  backdrop-filter: var(--glass-blur-strong);
}

.ui-modal__title {
  color: var(--text);
}

.ui-modal__close {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  margin: calc(var(--space-3) * -1) calc(var(--space-3) * -1) calc(var(--space-3) * -1) 0;
  padding: 0;
  background-color: var(--glass-bg);
  background-image: var(--glass-layer);
  border: 1px solid var(--glass-specular);
  border-radius: var(--radius-full);
  box-shadow: inset 0 1px 0 var(--glass-inner);
  color: var(--text-muted);
  cursor: pointer;
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  transition:
    background-color var(--motion-fade) var(--ease-out),
    color var(--motion-fade) var(--ease-out);
}

.ui-modal__close:hover {
  color: var(--text);
  filter: brightness(1.08);
}

.ui-modal__body {
  padding: 0 var(--space-6) var(--space-6);
  overflow-y: auto;
  color: var(--text-muted);
}

.ui-modal__footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-6);
  padding-bottom: calc(var(--space-6) + env(safe-area-inset-bottom));
  border-top: 1px solid var(--line);
}

/* Centred dialog on tablets and desktop */
@media (min-width: 640px) {
  .ui-modal {
    align-items: center;
    padding: var(--space-6);
  }

  .ui-modal__panel {
    max-height: 84vh;
    border-radius: var(--radius-sheet);
    animation: ui-modal-dialog-in var(--motion-sheet) var(--ease-out);
  }
}

/* Keep the sheet's last row clear of the home indicator on phones */
@media (max-width: 639px) {
  .ui-modal__panel {
    padding-bottom: env(safe-area-inset-bottom);
  }
}

@keyframes ui-modal-overlay-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes ui-modal-sheet-in {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}

@keyframes ui-modal-dialog-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
`;
