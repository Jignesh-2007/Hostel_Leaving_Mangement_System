import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';

const Select = forwardRef(function Select(
  { label, hint, error, placeholder, id, className = '', children, ...props },
  ref,
) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const hintId = hint ? `${selectId}-hint` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`ui-field ${className}`.trim()}>
      <style href="ui-select" precedence="default">{STYLES}</style>
      {label && (
        <label className="ui-field__label" htmlFor={selectId}>
          {label}
        </label>
      )}
      <div className="ui-select__wrap">
        <select
          ref={ref}
          id={selectId}
          className={`ui-select ${error ? 'ui-select--invalid' : ''}`.trim()}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {children}
        </select>
        <ChevronDown className="ui-select__chevron" size={18} aria-hidden="true" />
      </div>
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

export default Select;

const STYLES = `.ui-select__wrap {
  position: relative;
  width: 100%;
}

.ui-select {
  width: 100%;
  min-height: 48px;
  padding: 0 calc(var(--space-7) + var(--space-1)) 0 var(--space-4);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-tile);
  color: var(--text);
  font-family: var(--font-body);
  font-size: var(--text-body);
  font-weight: var(--weight-body);
  appearance: none;
  cursor: pointer;
  transition:
    border-color var(--motion-fade) var(--ease-out),
    box-shadow var(--motion-fade) var(--ease-out);
}

.ui-select:hover:not(:disabled) {
  border-color: var(--accent-text);
}

.ui-select:focus {
  outline: none;
  border-color: var(--accent-text);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.ui-select:disabled {
  background: var(--bg-deep);
  color: var(--text-subtle);
  cursor: not-allowed;
}

.ui-select--invalid {
  border-color: var(--danger);
}

.ui-select--invalid:focus {
  border-color: var(--danger);
  box-shadow: 0 0 0 3px var(--danger-soft);
}

.ui-select__chevron {
  position: absolute;
  top: 50%;
  right: var(--space-4);
  transform: translateY(-50%);
  color: var(--text-subtle);
  pointer-events: none;
}
`;
