import { fmtVal } from '../../engines/translators.js';

export function FlowStage({
  step,
  stepKey,
  cursorLine = 1,
  cursorCode = '',
  liveInfo = null,
  followCursor = true,
  isTypingPartial = false,
}) {
  const chips = [];
  if (step) {
    (step.reads || []).forEach((r) => {
      chips.push({ cls: 'read', html: `${r.n} <b>${fmtVal(r.v)}</b>` });
    });
    (step.ops || []).forEach((o) => {
      const txt = o.call
        ? `${o.call}() → ${fmtVal(o.res)}`
        : o.un
          ? `${o.op} ${fmtVal(o.r)} = ${fmtVal(o.res)}`
          : `${fmtVal(o.l)} ${o.op} ${fmtVal(o.r)} = ${fmtVal(o.res)}`;
      chips.push({ cls: 'op', text: txt });
    });
    if (step.cond !== undefined) {
      chips.push({ cls: step.cond ? 'yes' : 'no', text: step.cond ? 'TRUE' : 'FALSE' });
    }
    if (step.tgt) {
      chips.push({ cls: 'store', text: `→ ${step.tgt.n} = ${fmtVal(step.tgt.nw)}` });
      if (step.tgt.extra) {
        step.tgt.extra.slice(0, 2).forEach((ex) => {
          chips.push({ cls: 'store', text: `→ ${ex.n} = ${fmtVal(ex.nw)}` });
        });
      }
    }
    if (step.print !== undefined) {
      chips.push({ cls: 'out', text: `▸ output: ${step.print}` });
    }
    if (step.kind === 'call') {
      chips.push({ cls: 'read', text: `new stack frame: ${step.fn}` });
    }
    if (step.kind === 'return') {
      chips.push({ cls: 'store', text: `return ${fmtVal(step.ret)}` });
    }
  }

  const showLivePreview =
    followCursor &&
    liveInfo &&
    (!step || step.line !== cursorLine || isTypingPartial);

  return (
    <div className="stage-wrap" key={stepKey}>
      <div className="stage" id="stage">
        {chips.length > 0 ? (
          chips.map((c, i) => (
            <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {i > 0 && (
                <span className="ar" style={{ animationDelay: `${i * 0.14 - 0.05}s` }}>
                  ➜
                </span>
              )}
              <span
                className={`chip ${c.cls}`}
                style={{ animationDelay: `${i * 0.14}s` }}
              >
                {c.text ? c.text : <span dangerouslySetInnerHTML={{ __html: c.html }} />}
              </span>
            </span>
          ))
        ) : !showLivePreview ? (
          <span className="note">Write or pick a sample program to begin tracing.</span>
        ) : null}

        {showLivePreview && (
          <span key={`live-${cursorLine}-${liveInfo.tag}`} className="stage-live-group">
            {chips.length > 0 && <span className="ar">➜</span>}
            <span className="chip live-ln">
              {`L${cursorLine} Live · ${liveInfo.tag}`}
            </span>
          </span>
        )}
      </div>

      {liveInfo && (followCursor || !step) && (
        <div key={`stage-live-bar-${cursorLine}-${liveInfo.summary}`} className="stage-live-bar fi">
          <span className="ex-pill" style={{ marginBottom: 0 }}>
            {`Line ${liveInfo.line}`}
          </span>
          {String(cursorCode || '').trim() && (
            <code className="stage-live-code">{String(cursorCode).trim().slice(0, 48)}</code>
          )}
          <span className="stage-live-msg">{liveInfo.summary}</span>
        </div>
      )}
    </div>
  );
}
