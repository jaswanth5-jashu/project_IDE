import { useEffect, useState } from 'react';
import { uiLabel } from '../engines/translators.js';
import { hl } from '../utils/highlight.js';
import { AlertIcon, CheckIcon, InfoIcon, SparkIcon } from './Icons.jsx';

export function AnimatedStepRail({ steps, currentIdx, onSelect }) {
  if (!steps || !steps.length) return null;
  return (
    <div className="rail">
      {steps.map((s, i) => (
        <span key={i} style={{ display: 'inline-flex', alignItems: 'center' }}>
          <button
            className={`rs ${i < currentIdx ? 'done' : i === currentIdx ? 'act' : ''}`}
            onClick={() => onSelect(i)}
          >
            <span>{i < currentIdx ? <CheckIcon size={11} /> : i + 1}</span>
            {s.t}
          </button>
          {i < steps.length - 1 && (
            <i className={`rl ${i < currentIdx ? 'done' : ''} ${i === currentIdx - 1 ? 'flow' : ''}`} />
          )}
        </span>
      ))}
    </div>
  );
}

export function TypewriterText({ text }) {
  const [shown, setShown] = useState('');
  useEffect(() => {
    const str = String(text || '');
    let i = 0;
    setShown('');
    if (!str) return;
    const id = setInterval(() => {
      i += 4;
      if (i >= str.length) {
        setShown(str);
        clearInterval(id);
      } else {
        setShown(str.slice(0, i));
      }
    }, 12);
    return () => clearInterval(id);
  }, [text]);

  return <span>{shown}</span>;
}

export function AnimatedStepCard({ step, codeLines = [], lang = 'python', explainLang = 'en', stepKey }) {
  if (!step) return null;
  const lineRange = step.l
    ? `line${step.l[1] > step.l[0] ? 's' : ''} ${step.l[0]}${step.l[1] > step.l[0] ? '–' + step.l[1] : ''}`
    : step.tab
      ? `${step.tab.toUpperCase()} stage`
      : 'stage';

  return (
    <div key={stepKey} className="fi story-card">
      <div className="fl">
        <div className="fbox in">
          <h5>{uiLabel('goesIn', explainLang)}</h5>
          <div dangerouslySetInnerHTML={{ __html: step.i || '—' }} />
        </div>
        <div className="fmid">
          <i />
          <i />
          <i />
          <span>{lineRange}</span>
        </div>
        <div className="fbox out">
          <h5>{uiLabel('comesOut', explainLang)}</h5>
          <div dangerouslySetInnerHTML={{ __html: step.o || '—' }} />
        </div>
      </div>

      <div className="nar">
        <span className="ic">
          <InfoIcon size={18} />
        </span>
        <div style={{ flex: 1 }}>
          <div className="story-title">{step.t}</div>
          <p>
            <TypewriterText text={step.w || step.why || ''} />
          </p>
        </div>
      </div>

      {(step.a || step.analogy || step.x || step.removed) && (
        <div className="story-meta-grid">
          {(step.a || step.analogy) && (
            <div className="story-meta analogy">
              <b>
                <SparkIcon size={12} /> {uiLabel('analogy', explainLang)}
              </b>
              <div>{step.a || step.analogy}</div>
            </div>
          )}
          {(step.x || step.removed) && (
            <div className="story-meta impact">
              <b>
                <AlertIcon size={12} /> {uiLabel('withoutStep', explainLang)}
              </b>
              <div>{step.x || step.removed}</div>
            </div>
          )}
        </div>
      )}

      {step.d && step.d.length > 0 && (
        <div className="ld">
          <div className="note" style={{ margin: '4px 0' }}>
            <b>{uiLabel('lineByLine', explainLang)}</b>
          </div>
          {step.d.map((x, idx) => {
            const rawLine = x.code !== undefined ? x.code : codeLines[x.n - 1] || '';
            return (
              <div
                key={idx}
                className="lr"
                style={{ animationDelay: `${0.1 + idx * 0.08}s` }}
              >
                <code>L{x.n}</code>
                <div>
                  <div
                    className="lc"
                    dangerouslySetInnerHTML={{ __html: hl(rawLine, lang) }}
                  />
                  <div className="lw">{x.w}</div>
                  {x.e && (
                    <div className="le">
                      Example: {x.e}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
