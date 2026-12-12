import { forwardRef, useId } from 'react';

const Input = forwardRef(function Input(
  { label, hint, error, id, className = '', ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`ui-field ${className}`.trim()}>
      <style href="ui-input" precedence="default">{STYLES}</style>
      {label && (
        <label className="ui-field__label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={`ui-input ${error ? 'ui-input--invalid' : ''}`.trim()}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {hint && !error && (
        <span className="ui-field__hint" id={hintId}>
          {hint}
        </span>
      )}
      {error && (
        <span className="ui-field__error" id={errorId} role="alert">
          {error}
        </span>
      )}
    </div>
  );
});

export default Input;

const STYLES = `.ui-field {
  display: grid;
  gap: var(--space-2);
  width: 100%;
}

.ui-field__label {
  font-family: var(--font-body);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  color: var(--text-muted);
}

.ui-field__hint {
  font-family: var(--font-body);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  color: var(--text-subtle);
}

.ui-field__error {
  font-family: var(--font-body);
  font-size: var(--text-caption);
  font-weight: var(--weight-caption);
  color: var(--danger);
}

.ui-input {
  width: 100%;
  min-height: 48px;
  padding: 0 var(--space-4);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
  color: var(--text);
  font-family: var(--font-body);
  font-size: var(--text-body);
  font-weight: var(--weight-body);
  transition:
    border-color var(--motion-fade) var(--ease-out),
    box-shadow var(--motion-fade) var(--ease-out);
}

.ui-input::placeholder {
  color: var(--text-subtle);
}

.ui-input:hover:not(:disabled) {
  border-color: var(--accent-text);
}

.ui-input:focus {
  outline: none;
  border-color: var(--accent-text);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.ui-input:disabled {
  background: var(--bg-deep);
  color: var(--text-subtle);
  cursor: not-allowed;
}

.ui-input--invalid {
  border-color: var(--danger);
}

.ui-input--invalid:focus {
  border-color: var(--danger);
  box-shadow: 0 0 0 3px var(--danger-soft);
}
`;
