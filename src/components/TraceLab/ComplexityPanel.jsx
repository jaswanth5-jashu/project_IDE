import { translatePhrase } from '../../engines/translators.js';
import { ClockIcon, MemoryIcon } from '../Icons.jsx';

export function ComplexityPanel({ analysis, explainLang = 'en' }) {
  if (!analysis) return null;
  return (
    <div className="cxbar" id="cxbar">
      <div className="cxr">
        <span className="cxb">
          <ClockIcon size={13} /> Time <b>{analysis.t}</b>
        </span>
        <span className="cxb space">
          <MemoryIcon size={13} /> Space <b>{analysis.s}</b>
        </span>
        <span className="badge cy" style={{ alignSelf: 'center' }}>
          {analysis.lang}
        </span>
      </div>
      <ul className="cxl">
        {(analysis.allReasons || analysis.why || []).slice(0, 3).map((w, i) => (
          <li key={i}>{translatePhrase(w, explainLang)}</li>
        ))}
      </ul>
    </div>
  );
}
