import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="ui-empty">
      <style href="ui-empty" precedence="default">{STYLES}</style>
      <span className="ui-empty__icon" aria-hidden="true">
        <Icon size={24} />
      </span>
      <h3 className="ui-empty__title t-section-title">{title}</h3>
      {description && <p className="ui-empty__description t-body">{description}</p>}
      {action && <div className="ui-empty__action">{action}</div>}
    </div>
  );
}

const STYLES = `.ui-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--space-3);
  padding: var(--space-7) var(--space-6);
}

.ui-empty__icon {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: var(--radius-full);
  background: var(--accent-soft);
  color: var(--accent-text);
}

.ui-empty__title {
  color: var(--text);
}

.ui-empty__description {
  max-width: 46ch;
  color: var(--text-muted);
}

.ui-empty__action {
  margin-top: var(--space-2);
}
`;
