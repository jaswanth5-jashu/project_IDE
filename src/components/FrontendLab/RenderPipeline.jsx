import { useEffect, useMemo, useRef, useState } from 'react';
import { buildFrontendPipelineSteps, extractInteractiveHandlers } from '../../engines/frontendPipeline.js';
import { translatePhrase } from '../../engines/translators.js';
import { hl } from '../../utils/highlight.js';
import { BoltIcon, CheckIcon, PauseIcon, PlayIcon, StepBackIcon, StepForwardIcon } from '../Icons.jsx';

export function RenderPipeline({ mode, code, explainLang = 'en', onFocusTab, lastInteraction }) {
  const steps = useMemo(() => buildFrontendPipelineSteps(mode, code, explainLang), [mode, code, explainLang]);
  const handlers = useMemo(() => extractInteractiveHandlers(code, explainLang), [code, explainLang]);

  const [stepIdx, setStepIdx] = useState(3); // start on React JSX or user-selected stage cleanly
  const [lineCursor, setLineCursor] = useState(0);
  const [playing, setPlaying] = useState(false);

  const [selectedHandlerId, setSelectedHandlerId] = useState('');
  const [clickAnimStep, setClickAnimStep] = useState(-1); // -1 idle, 0..N line index inside handler, N = DOM repaint
  const timerRef = useRef(null);
  const clickTimerRef = useRef(null);

  useEffect(() => {
    setStepIdx((c) => Math.min(Math.max(0, c), Math.max(0, steps.length - 1)));
  }, [steps.length]);

  useEffect(() => {
    if (handlers.length && (!selectedHandlerId || !handlers.some((h) => h.id === selectedHandlerId))) {
      setSelectedHandlerId(handlers[0].id);
    }
  }, [handlers, selectedHandlerId]);

  const safeIdx = steps.length ? Math.min(stepIdx, steps.length - 1) : 0;
  const current = steps[safeIdx] || steps[0];
  const lineCards = (current && current.lineCards) || [];
  const safeLineCursor = lineCards.length ? Math.min(lineCursor, lineCards.length - 1) : 0;

  useEffect(() => {
    clearInterval(timerRef.current);
    if (!playing || !lineCards.length) return;
    timerRef.current = setInterval(() => {
      setLineCursor((c) => {
        if (c < lineCards.length - 1) return c + 1;
        setStepIdx((sIdx) => {
          if (sIdx < steps.length - 1) {
            const nextStepLines = steps[sIdx + 1]?.lineCards || [];
            if (nextStepLines.length && onFocusTab) onFocusTab(steps[sIdx + 1].tab);
            return sIdx + 1;
          }
          setPlaying(false);
          return sIdx;
        });
        return 0;
      });
    }, 1150);
    return () => clearInterval(timerRef.current);
  }, [playing, lineCards.length, steps, onFocusTab]);

  const activeHandler = useMemo(
    () => handlers.find((h) => h.id === selectedHandlerId) || handlers[0] || null,
    [handlers, selectedHandlerId]
  );

  const runClickSimulation = (targetHandler = activeHandler) => {
    clearInterval(clickTimerRef.current);
    if (!targetHandler) return;
    const totalSubSteps = targetHandler.executedLines.length + 1; // lines + DOM repaint final step
    setClickAnimStep(0);
    let stepNum = 0;
    clickTimerRef.current = setInterval(() => {
      stepNum++;
      if (stepNum > totalSubSteps) {
        clearInterval(clickTimerRef.current);
        return;
      }
      setClickAnimStep(stepNum);
    }, 650);
  };

  // Match real iframe click -> auto-highlight the exact JS/React handler lines that ran!
  useEffect(() => {
    if (!lastInteraction || !lastInteraction.ts || !handlers.length) return;
    const matched =
      handlers.find((h) => h.idHint && lastInteraction.id && h.idHint.toLowerCase() === lastInteraction.id.toLowerCase()) ||
      handlers.find((h) => lastInteraction.text && h.textHint && lastInteraction.text.toLowerCase().includes(h.textHint.toLowerCase())) ||
      handlers.find((h) => lastInteraction.tag && h.tag === lastInteraction.tag) ||
      handlers[0];
    if (matched) {
      setSelectedHandlerId(matched.id);
      runClickSimulation(matched);
    }
    return () => clearInterval(clickTimerRef.current);
  }, [lastInteraction]);

  useEffect(() => () => clearInterval(clickTimerRef.current), []);

  const handleSelectStage = (i) => {
    setPlaying(false);
    setStepIdx(i);
    setLineCursor(0);
    if (steps[i] && steps[i].tab && onFocusTab) onFocusTab(steps[i].tab);
  };

  return (
    <div className="fe-pipe-redesign">
      {/* Stage Navigation Header */}
      <div className="lrow">
        <div className="fe-pipe-nodes">
          {steps.map((s, i) => (
            <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <button
                className={`fe-pipe-node ${i < safeIdx ? 'done' : i === safeIdx ? 'act' : ''}`}
                onClick={() => handleSelectStage(i)}
              >
                <span className="fe-pipe-num">{i < safeIdx ? <CheckIcon size={11} /> : i + 1}</span>
                <span>{s.nodeTitle}</span>
              </button>
              {i < steps.length - 1 && (
                <span className={`fe-pipe-wire ${i < safeIdx ? 'done' : i === safeIdx - 1 ? 'flow' : ''}`} />
              )}
            </span>
          ))}
        </div>
        <span className="sp" />
        <button onClick={() => setLineCursor((c) => Math.max(0, c - 1))} title="Previous line">
          <StepBackIcon size={13} />
        </button>
        <button
          className="p"
          onClick={() => {
            if (playing) setPlaying(false);
            else setPlaying(true);
          }}
        >
          {playing ? <><PauseIcon size={13} /> Pause</> : <><PlayIcon size={13} /> Animate Lines</>}
        </button>
        <button onClick={() => setLineCursor((c) => Math.min(Math.max(0, lineCards.length - 1), c + 1))} title="Next line">
          <StepForwardIcon size={13} />
        </button>
      </div>

      {/* Main Two-Column Animated Screen: Left = Line-by-Line Code Explain | Right = Click -> Exact JS Execution */}
      <div className="fe-anim-split">
        {/* Screen A: Line-by-Line Code Explain Screen */}
        <div className="fe-line-screen">
          <div className="fe-screen-head">
            <span className="badge cy">{current?.nodeTitle}</span>
            <span className="note" style={{ marginTop: 0 }}>{current?.summary || current?.why}</span>
          </div>

          <div className="fe-line-list">
            {lineCards.length === 0 ? (
              <p className="note">Write code in the {current?.t} tab on the left to animate line-by-line explanations.</p>
            ) : (
              lineCards.map((lc, idx) => {
                const isAct = idx === safeLineCursor;
                return (
                  <div
                    key={`${current.tab}-${lc.lineNo}`}
                    className={`fe-line-row ${isAct ? 'act' : ''}`}
                    onClick={() => {
                      setPlaying(false);
                      setLineCursor(idx);
                    }}
                  >
                    <span className="fe-ln-num">L{lc.lineNo}</span>
                    <div className="fe-ln-body">
                      <code
                        className="fe-ln-code"
                        dangerouslySetInnerHTML={{ __html: hl(lc.code.trim(), current.editorLang) }}
                      />
                      <div className="fe-ln-exp">
                        <span className="fe-ln-tag">{lc.tag}</span>
                        <span>{lc.explain}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Screen B: If You Click Button -> Exact JS Code Running */}
        <div className="fe-click-sim">
          <div className="fe-screen-head">
            <b style={{ fontSize: 12, color: 'var(--ac)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <BoltIcon size={13} /> If you click a button → this JS / React code runs
            </b>
            {lastInteraction && lastInteraction.target && (
              <span className="badge">
                Live click: &lt;{lastInteraction.tag || lastInteraction.target}&gt;
                {lastInteraction.text ? ` "${lastInteraction.text}"` : ''}
              </span>
            )}
          </div>

          {handlers.length === 0 ? (
            <p className="note" style={{ marginTop: 6 }}>
              Add a button with <code>onClick={'{...}'}</code> in <b>App.jsx</b> or <code>addEventListener(&apos;click&apos;, ...)</code> in <b>app.js</b> to animate its click trace here.
            </p>
          ) : (
            <>
              <div className="fe-btn-pills">
                {handlers.map((h) => (
                  <button
                    key={h.id}
                    className={`fe-btn-pill ${activeHandler && activeHandler.id === h.id ? 'act' : ''}`}
                    onClick={() => {
                      setSelectedHandlerId(h.id);
                      runClickSimulation(h);
                    }}
                  >
                    Click: {h.label}
                  </button>
                ))}
                <span className="sp" />
                <button className="p" onClick={() => runClickSimulation(activeHandler)} style={{ padding: '4px 10px', fontSize: 11 }}>
                  <PlayIcon size={11} /> Trace Click Flow
                </button>
              </div>

              {activeHandler && (
                <div className="fe-click-trace">
                  <div className={`fe-click-stage ${clickAnimStep === 0 ? 'act' : clickAnimStep > 0 ? 'done' : ''}`}>
                    <span className="fe-step-badge">1. UI Click</span>
                    <span>
                      User clicks <b>{activeHandler.label}</b> → Event triggers line <code>L{activeHandler.triggerLineNo}</code> in <b>{activeHandler.triggerFile}</b>
                    </span>
                  </div>

                  <div className="fe-click-lines">
                    <div className="fe-click-lines-title">
                      2. Exact JavaScript / React lines executed:
                    </div>
                    {activeHandler.executedLines.map((ex, i) => {
                      const stepNo = i + 1;
                      const isLineAct = clickAnimStep === stepNo;
                      const isLineDone = clickAnimStep > stepNo;
                      return (
                        <div
                          key={`${ex.tab}-${ex.lineNo}-${i}`}
                          className={`fe-exec-row ${isLineAct ? 'act' : isLineDone ? 'done' : ''}`}
                          onClick={() => onFocusTab && onFocusTab(ex.tab === 'app.js' ? 'js' : 'jsx')}
                        >
                          <span className="fe-exec-file">
                            {ex.tab} · L{ex.lineNo}
                          </span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <code
                              className="fe-ln-code"
                              dangerouslySetInnerHTML={{ __html: hl(ex.code, ex.tab === 'app.js' ? 'javascript' : 'jsx') }}
                            />
                            <div className="fe-exec-exp">{ex.explain}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className={`fe-click-stage ${clickAnimStep > activeHandler.executedLines.length ? 'act' : ''}`}>
                    <span className="fe-step-badge">3. DOM Update</span>
                    <span>{activeHandler.domEffect}</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
