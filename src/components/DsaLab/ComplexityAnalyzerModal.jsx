import { useEffect } from 'react';
import { ClockIcon } from '../Icons.jsx';
import { ComplexityAnalyzer } from './ComplexityAnalyzer.jsx';

export function ComplexityAnalyzerModal({ open, onClose, onSelectAlgo, onCrossNavigate }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="ca-modal"
      role="dialog"
      aria-label="Complexity Analyzer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pbox ca-box">
        <div className="ch">
          <ClockIcon size={14} /> Complexity Analyzer · Any Language or DSA Name
          <span className="sp" />
          <button onClick={onClose}>Close</button>
        </div>
        <div style={{ padding: '4px 12px 14px' }}>
          <ComplexityAnalyzer
            onSelectAlgo={(k) => {
              onSelectAlgo(k);
              onClose();
            }}
            onCrossNavigate={(s, code) => {
              onClose();
              onCrossNavigate(s, code);
            }}
          />
        </div>
      </div>
    </div>
  );
}
