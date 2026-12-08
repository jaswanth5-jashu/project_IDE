import { useMemo, useState } from 'react';
import { analyzeAny } from '../../engines/complexityAnalyzer.js';
import { detectCodeTarget } from '../../utils/crossLabDetector.js';
import { guessLang } from '../../utils/highlight.js';
import { CodeEditor } from '../CodeEditor.jsx';
import { CrossLabBanner } from '../CrossLabBanner.jsx';
import { ClockIcon, MemoryIcon } from '../Icons.jsx';

export function ComplexityAnalyzer({ onSelectAlgo, onCrossNavigate }) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);

  const suggestion = useMemo(() => {
    if (!input.trim()) return null;
    return detectCodeTarget(input, 'dsa');
  }, [input]);

  const handleAnalyze = () => {
    const t = input.trim();
    if (!t) {
      setResult({ empty: true });
      return;
    }
    setResult(analyzeAny(t));
  };

  return (
    <div>
      <div className="ch" style={{ margin: '12px -12px 8px', borderTop: '1px solid var(--ln)' }}>
        Complexity analyzer · any language or DSA name
      </div>
      <CodeEditor
        value={input}
        onChange={setInput}
        language={guessLang(input)}
        minHeight={88}
        placeholder="Paste code (Python, Java, JS, C++, Go…) or type a name like 'dijkstra' or 'n-queens'"
      />
      <div className="lrow" style={{ marginTop: 8 }}>
        <button className="p" onClick={handleAnalyze}>
          Analyze Time &amp; Space
        </button>
        {input && (
          <button
            onClick={() => {
              setInput('');
              setResult(null);
            }}
          >
            Clear
          </button>
        )}
      </div>

      {suggestion && (
        <div style={{ marginTop: 8 }}>
          <CrossLabBanner
            suggestion={suggestion}
            onAction={(s) => {
              if (s.targetLab === 'dsa' && s.targetAlgo) {
                onSelectAlgo(s.targetAlgo);
              } else {
                onCrossNavigate(s, input);
              }
            }}
          />
        </div>
      )}

      {result && result.empty && (
        <p className="note" style={{ marginTop: 8 }}>
          Paste code or type a name such as &quot;dijkstra&quot;, &quot;merge sort&quot;, or &quot;hash map&quot;.
        </p>
      )}

      {result && !result.empty && (
        <div className="fi" style={{ marginTop: 10 }}>
          <div className="cxr">
            <span className="cxb">
              <ClockIcon size={13} /> Time <b>{result.t}</b>
            </span>
            <span className="cxb space">
              <MemoryIcon size={13} /> Space <b>{result.s}</b>
            </span>
            {result.lang && (
              <span className="badge cy" style={{ alignSelf: 'center' }}>
                {result.lang}
              </span>
            )}
          </div>
          <ul className="cxl">
            {(result.allReasons || []).map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
