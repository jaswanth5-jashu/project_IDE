import { CloseIcon, LabIcon } from './Icons.jsx';

export function CrossLabBanner({ suggestion, onAction, onDismiss }) {
  if (!suggestion) return null;
  return (
    <div className="cross-banner" role="alert">
      <span className="cb-icon">
        <LabIcon kind={suggestion.iconKind || 'bolt'} size={16} />
      </span>
      <div className="cb-msg">
        <b>{suggestion.title}:</b> {suggestion.message}
      </div>
      <button className="p" onClick={() => onAction(suggestion)}>
        {suggestion.buttonText}
      </button>
      {onDismiss && (
        <button className="ghost" onClick={onDismiss} title="Dismiss suggestion">
          <CloseIcon size={13} />
        </button>
      )}
    </div>
  );
}
