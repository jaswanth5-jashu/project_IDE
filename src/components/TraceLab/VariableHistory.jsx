import { fmtVal } from '../../engines/translators.js';

export function VariableHistory({ steps, selectedVar, currentIdx, onJump }) {
  if (!selectedVar) return <span className="note">Click any variable box to see its timeline.</span>;

  const events = [];
  (steps || []).forEach((s, j) => {
    if (s.tgt) {
      const base = s.tgt.n.replace(/\[.*/, '');
      const extraMatch = (s.tgt.extra || []).find((ex) => ex.n.replace(/\[.*/, '') === selectedVar);
      if (base === selectedVar) {
        events.push([
          j,
          s.line,
          s.tgt.old === undefined
            ? `created = ${fmtVal(s.tgt.nw)}`
            : `${fmtVal(s.tgt.old)} → ${fmtVal(s.tgt.nw)}`,
        ]);
        return;
      }
      if (extraMatch) {
        events.push([
          j,
          s.line,
          extraMatch.old === undefined
            ? `created = ${fmtVal(extraMatch.nw)}`
            : `${fmtVal(extraMatch.old)} → ${fmtVal(extraMatch.nw)}`,
        ]);
        return;
      }
    }
    if ((s.reads || []).some((r) => r.n === selectedVar || r.n.startsWith(selectedVar + '['))) {
      events.push([j, s.line, 'read']);
    }
  });

  if (!events.length) return <span className="note">No events for {selectedVar}.</span>;

  return (
    <div>
      {events.map(([stepIdx, line, text], i) => (
        <span
          key={i}
          className={`hi ${stepIdx === currentIdx ? 'cur' : ''}`}
          onClick={() => onJump(stepIdx)}
        >
          step {stepIdx + 1} · line {line} · {text}
        </span>
      ))}
    </div>
  );
}
