import { useEffect, useMemo, useRef, useState } from 'react';
import { JS_SAMPLES, TRACE_SAMPLES } from '../../data/samples.js';
import { callAI, explainErr, keyHas } from '../../engines/aiEngine.js';
import { analyzeCode } from '../../engines/complexityAnalyzer.js';
import { mkSteps, traceJs } from '../../engines/jsTracer.js';
import { explainCodeLive } from '../../engines/liveExplainer.js';
import { pyTrace } from '../../engines/pythonTracer.js';
import { explainStep } from '../../engines/translators.js';
import { detectCodeTarget } from '../../utils/crossLabDetector.js';
import { hl } from '../../utils/highlight.js';
import { CodingPractice } from '../AiLab/CodingPractice.jsx';
import { CodeEditor, CodeZoomControls } from '../CodeEditor.jsx';
import { CrossLabBanner } from '../CrossLabBanner.jsx';
import {
  AlertIcon,
  LabIcon,
  MaximizeIcon,
  MinimizeIcon,
  PauseIcon,
  PlayIcon,
  SkipEndIcon,
  SkipStartIcon,
  StepBackIcon,
  StepForwardIcon,
} from '../Icons.jsx';
import { LiveExplainStrip } from '../LiveExplainStrip.jsx';
import { ComplexityPanel } from './ComplexityPanel.jsx';
import { FlowStage } from './FlowStage.jsx';
import { MemoryCanvas } from './MemoryCanvas.jsx';
import { PracticeModal } from './PracticeModal.jsx';
import { VariableHistory } from './VariableHistory.jsx';

export function TraceLab({
  code,
  onChangeCode,
  traceLang,
  onChangeTraceLang,
  explainLang,
  aiConfig,
  hasKey,
  onCrossNavigate,
  aiTraceTrigger,
  onBadgeChange,
  codeZoom: controlledCodeZoom,
  onChangeCodeZoom: onControlledCodeZoom,
}) {
  const [localCodeZoom, setLocalCodeZoom] = useState(1);
  const codeZoom = controlledCodeZoom ?? localCodeZoom;
  const setCodeZoom = onControlledCodeZoom ?? setLocalCodeZoom;
  const [traceSubView, setTraceSubView] = useState('tracer'); // 'tracer' | 'practice'
  const [predictOpen, setPredictOpen] = useState(false);
  const [solved, setSolved] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem('tl_prog') || '[]')); }
    catch { return new Set(); }
  });

  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [mode, setMode] = useState('b');
  const [selectedVar, setSelectedVar] = useState(null);
  const [breakpoints, setBreakpoints] = useState(() => new Set());
  const [dismissedBanner, setDismissedBanner] = useState('');
  const [aiTraceCache, setAiTraceCache] = useState(null);
  const [cursorLine, setCursorLine] = useState(1);
  const [followCursor, setFollowCursor] = useState(true);
  const [leftColWidth, setLeftColWidth] = useState(null);
  const [rightSplitPct, setRightSplitPct] = useState(36);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [fullSplitPct, setFullSplitPct] = useState(34);
  const [focusPanel, setFocusPanel] = useState('all'); // 'all' | 'explain' | 'out' | 'hist'
  const [dragAxis, setDragAxis] = useState(null);
  const timerRef = useRef(null);
  const mainGridRef = useRef(null);
  const rightStackRef = useRef(null);
  const fullBodyRef = useRef(null);

  const rawSuggestion = useMemo(() => detectCodeTarget(code, 'trace', traceLang), [code, traceLang]);
  const foreignLabRedirect = rawSuggestion && rawSuggestion.targetLab !== 'trace' ? rawSuggestion : null;

  const traceResult = useMemo(() => {
    if (foreignLabRedirect) return { steps: [], err: null, out: '' };
    const runNative = (src) => (traceLang === 'Python' ? pyTrace(src) : traceLang === 'JavaScript' ? traceJs(src) : null);
    if (traceLang === 'Python' || traceLang === 'JavaScript') {
      const res = runNative(code);
      if (!res.err) return { ...res, partial: false };
      if (res.err.line >= 2 && res.err.line >= cursorLine) {
        const prefixLines = String(code || '').split('\n').slice(0, Math.min(cursorLine - 1, res.err.line - 1));
        if (prefixLines.length > 0 && prefixLines.some((l) => l.trim())) {
          const prevRes = runNative(prefixLines.join('\n'));
          if (prevRes && !prevRes.err && prevRes.steps && prevRes.steps.length > 0) {
            return { ...prevRes, partial: true, liveErr: res.err };
          }
        }
      }
      return { ...res, partial: false };
    }
    if (aiTraceCache && aiTraceCache.s === code && aiTraceCache.l === traceLang) {
      return aiTraceCache.r;
    }
    return {
      steps: [],
      err: {
        msg: `Press "Trace with AI" to simulate this ${traceLang} program step-by-step (uses your API key in AI Labs).`,
        line: 1,
      },
      out: '',
    };
  }, [code, traceLang, aiTraceCache, foreignLabRedirect, cursorLine]);

  const complexity = useMemo(() => analyzeCode(code), [code]);

  const suggestion = useMemo(() => {
    if (!rawSuggestion) return null;
    if (dismissedBanner === `${rawSuggestion.targetLab}|${rawSuggestion.targetSubLang || ''}|${code.slice(0, 60)}`) {
      return null;
    }
    return rawSuggestion;
  }, [rawSuggestion, code, dismissedBanner]);

  const liveInfo = useMemo(
    () => explainCodeLive(code, cursorLine, 'trace', traceLang.toLowerCase(), explainLang),
    [code, cursorLine, traceLang, explainLang]
  );

  const codeLines = useMemo(() => String(code || '').split('\n'), [code]);

  const steps = foreignLabRedirect ? [] : traceResult.steps || [];
  const safeIdx = steps.length ? Math.min(idx, steps.length - 1) : 0;
  const currentStep = steps[safeIdx] || null;
  const prevStep = safeIdx > 0 ? steps[safeIdx - 1] : null;

  useEffect(() => {
    setSelectedVar(null);
  }, [traceLang]);

  useEffect(() => {
    if (!followCursor || playing || !steps.length) return;
    let best = -1;
    for (let i = 0; i < steps.length; i++) {
      if (steps[i].line === cursorLine) best = i;
    }
    if (best < 0) {
      for (let i = 0; i < steps.length; i++) {
        if (steps[i].line <= cursorLine) best = i;
      }
    }
    setIdx(best >= 0 ? best : 0);
  }, [code, traceLang, cursorLine, steps, followCursor, playing]);

  useEffect(() => {
    const text =
      traceLang === 'Python'
        ? 'Actual execution · Python-subset tracer'
        : traceLang === 'JavaScript'
          ? 'Actual execution · JavaScript tracer'
          : 'AI-simulated trace, not executed';
    onBadgeChange(text);
  }, [traceLang, onBadgeChange]);

  useEffect(() => {
    if (!aiTraceTrigger) return;
    let cancelled = false;
    (async () => {
      if (!code.trim()) return;
      if (!keyHas()) {
        setAiTraceCache({
          s: code,
          l: traceLang,
          r: {
            steps: [],
            err: {
              msg: 'No API key saved. Open AI Labs, encrypt & save a Gemini/OpenRouter key, then try again.',
              line: 1,
            },
          },
        });
        return;
      }
      onBadgeChange('Asking AI…');
      try {
        const lines = code.split('\n');
        const t = await callAI(
          aiConfig.provider,
          aiConfig.model,
          `Act as a ${traceLang} debugger. Simulate this program step by step. Return ONLY JSON: {"steps":[{"line":N,"vars":{"name":value},"output":"everything printed so far"}]} with at most 60 steps. Line numbers are 1-based.\n\nCODE:\n${lines.map((x, i) => `${i + 1} | ${x}`).join('\n')}`
        );
        if (cancelled) return;
        const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
        if (!j.steps || !j.steps.length) throw Error('The AI returned no steps.');
        const mapped = mkSteps(
          j.steps.map((x) => ({ line: x.line, vars: x.vars || {}, out: String(x.output || '') })),
          lines.length,
          lines
        ).map((z) => ({ ...z, note: 'AI-simulated step (not executed).' }));
        setAiTraceCache({ s: code, l: traceLang, r: { steps: mapped, err: null } });
        setIdx(0);
      } catch (e) {
        if (cancelled) return;
        const msg = e && e.kind ? explainErr(e, aiConfig.provider).t : String((e && e.message) || e);
        setAiTraceCache({ s: code, l: traceLang, r: { steps: [], err: { msg, line: 1 } } });
      } finally {
        if (!cancelled) onBadgeChange('AI-simulated trace, not executed');
      }
    })();
    return () => { cancelled = true; };
  }, [aiTraceTrigger]);

  useEffect(() => {
    clearInterval(timerRef.current);
    if (!playing || !steps.length) return;
    timerRef.current = setInterval(() => {
      setIdx((cur) => {
        if (cur >= steps.length - 1) {
          setPlaying(false);
          return cur;
        }
        const next = cur + 1;
        if (breakpoints.has(steps[next].line)) setPlaying(false);
        return next;
      });
    }, 1700 * speed);
    return () => clearInterval(timerRef.current);
    return () => {
      clearInterval(timerRef.current);
    };
  }, [playing, speed, steps, breakpoints]);

  useEffect(() => {
    if (!fullscreenOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setFullscreenOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreenOpen]);

  const handleColDrag = (e) => {
    e.preventDefault();
    if (!mainGridRef.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragAxis('col');
    const rect = mainGridRef.current.getBoundingClientRect();
    const move = (ev) => {
      setLeftColWidth(Math.max(260, Math.min(rect.width - 320, ev.clientX - rect.left)));
    };
    const cleanup = () => {
      setDragAxis(null);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', cleanup, { once: true });
    window.addEventListener('pointercancel', cleanup, { once: true });
  };

  const handleRightVertDrag = (e, isFull = false) => {
    if (e.target.closest('button')) return;
    e.preventDefault();
    const stackEl = isFull ? fullBodyRef.current : rightStackRef.current;
    if (!stackEl) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragAxis('vert');
    const rect = stackEl.getBoundingClientRect();
    const applyPct = (ev) => {
      if (rect.height <= 0) return;
      const rawPct = ((rect.bottom - ev.clientY) / rect.height) * 100;
      const snapped = rawPct <= 6 ? 0 : rawPct >= 92 ? 100 : Math.round(rawPct);
      if (isFull) setFullSplitPct(snapped);
      else setRightSplitPct(snapped);
    };
    const cleanup = () => {
      setDragAxis(null);
      window.removeEventListener('pointermove', applyPct);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
    };
    window.addEventListener('pointermove', applyPct);
    window.addEventListener('pointerup', cleanup, { once: true });
    window.addEventListener('pointercancel', cleanup, { once: true });
  };

  const togglePlay = () => {
    if (!steps.length) return;
    if (playing) { setPlaying(false); return; }
    setFollowCursor(false);
    if (safeIdx >= steps.length - 1) setIdx(0);
    setPlaying(true);
  };

  const toggleBp = (ln) => {
    setBreakpoints((prev) => {
      const next = new Set(prev);
      if (next.has(ln)) next.delete(ln);
      else next.add(ln);
      return next;
    });
  };

  const markSolved = (i) => {
    setSolved((prev) => {
      const next = new Set(prev);
      next.add(i);
      try { localStorage.setItem('tl_prog', JSON.stringify([...next])); } catch {}
      return next;
    });
  };

  const activeAutoVar = useMemo(() => {
    if (selectedVar) return selectedVar;
    if (!currentStep) return null;
    if (currentStep.tgt) return currentStep.tgt.n.replace(/\[.*/, '');
    const topFr = currentStep.fr[currentStep.fr.length - 1];
    return topFr ? Object.keys(topFr.vars)[0] || null : null;
  }, [selectedVar, currentStep]);

  const explanationHtml = currentStep
    ? explainStep(currentStep, mode, explainLang)
    : traceResult.err
      ? ''
      : '<span class="note">Write some code to begin.</span>';

  const activeLine = followCursor
    ? cursorLine
    : currentStep
      ? currentStep.line
      : traceResult.err && !foreignLabRedirect
        ? traceResult.err.line
        : cursorLine;

  const isHighlightingExec =
    Boolean(currentStep && currentStep.line) && (playing || !followCursor || activeLine === currentStep.line);
  const executingLineRange = isHighlightingExec ? [currentStep.line, currentStep.line] : null;

  if (traceSubView === 'practice') {
    return (
      <section className="ai-lab">
        <div className="lrow">
          <div className="fe-mode-seg">
            <button onClick={() => setTraceSubView('tracer')}>Tracer IDE</button>
            <button className="active">Practice (10 Questions)</button>
          </div>
          <button onClick={() => setPredictOpen(true)}>
            Predict Output ({solved.size} solved)
          </button>
        </div>
        <CodingPractice
          aiConfig={aiConfig}
          hasKey={hasKey}
          codeZoom={codeZoom}
          onChangeCodeZoom={setCodeZoom}
        />
        <PracticeModal
          open={predictOpen}
          onClose={() => setPredictOpen(false)}
          solved={solved}
          onMarkSolved={markSolved}
          defaultLang={traceLang === 'JavaScript' ? 'JavaScript' : 'Python'}
          onWatchCode={(c, lang) => {
            onChangeTraceLang(lang === 'JavaScript' ? 'JavaScript' : 'Python');
            setFollowCursor(false);
            setIdx(0);
            onChangeCode(c);
            setTraceSubView('tracer');
          }}
        />
      </section>
    );
  }

  const renderAnimationPanel = ({ isFull, pct, setPct }) => {
    if (pct >= 96) return null;
    const isAnimFull = pct <= 4;
    return (
      <section className="card trace-anim-card">
        <div className="ch">
          Memory &amp; data flow
          <span className="sp" />
          <span>conceptual model, not physical RAM</span>
          <button
            className="trace-ch-btn"
            onClick={() => setPct(isAnimFull ? (isFull ? 34 : 36) : 0)}
            title={isAnimFull ? 'Restore bottom explanation split' : 'Expand animation to full height'}
          >
            {isAnimFull ? <><MinimizeIcon size={11} /> Restore Split</> : <><MaximizeIcon size={11} /> Max</>}
          </button>
          {!isFull && (
            <button
              className="trace-ch-btn"
              onClick={() => {
                setFullSplitPct(0);
                setFullscreenOpen(true);
              }}
              title="Open Memory & Data Flow animation in Full Screen"
            >
              <MaximizeIcon size={11} /> Full Screen
            </button>
          )}
        </div>

        {foreignLabRedirect ? (
          <div className="stage" id="stage">
            <span className="chip op">
              <LabIcon kind={foreignLabRedirect.iconKind} size={13} /> {foreignLabRedirect.title}
            </span>
          </div>
        ) : (
          <FlowStage
            step={currentStep}
            stepKey={safeIdx}
            cursorLine={cursorLine}
            cursorCode={codeLines[cursorLine - 1] || ''}
            liveInfo={liveInfo}
            followCursor={followCursor}
            isTypingPartial={Boolean(traceResult.partial)}
          />
        )}

        <div className="canvas">
          {foreignLabRedirect ? (
            <div className="nar fi" style={{ borderColor: 'var(--am)' }}>
              <span className="ic">
                <LabIcon kind={foreignLabRedirect.iconKind} size={18} />
              </span>
              <div style={{ flex: 1 }}>
                <div className="story-title">{foreignLabRedirect.title}</div>
                <p>{foreignLabRedirect.message}</p>
                <div style={{ marginTop: 10 }}>
                  <button className="p" onClick={() => onCrossNavigate(foreignLabRedirect, code)}>
                    {foreignLabRedirect.buttonText}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <MemoryCanvas
                step={currentStep}
                prevStep={prevStep}
                stepIdx={safeIdx}
                selectedVar={activeAutoVar}
                onSelectVar={setSelectedVar}
              />
              <div className="note">Click any variable box to inspect its full history.</div>
            </>
          )}
        </div>

        <div className="ctl">
          <button onClick={() => { setPlaying(false); setFollowCursor(false); setIdx(0); }} title="First step">
            <SkipStartIcon size={13} />
          </button>
          <button onClick={() => { setPlaying(false); setFollowCursor(false); setIdx((c) => Math.max(0, c - 1)); }}>
            <StepBackIcon size={13} /> Back
          </button>
          <button className="p" onClick={togglePlay}>
            {playing ? <><PauseIcon size={13} /> Pause</> : <><PlayIcon size={13} /> Play</>}
          </button>
          <button onClick={() => { setPlaying(false); setFollowCursor(false); setIdx((c) => Math.min(steps.length - 1, c + 1)); }}>
            Step <StepForwardIcon size={13} />
          </button>
          <button onClick={() => { setPlaying(false); setFollowCursor(false); setIdx(Math.max(0, steps.length - 1)); }} title="Jump to end">
            <SkipEndIcon size={13} />
          </button>
          <input
            type="range"
            min={0}
            max={Math.max(0, steps.length - 1)}
            value={safeIdx}
            onChange={(e) => {
              setPlaying(false);
              setFollowCursor(false);
              setIdx(+e.target.value);
            }}
          />
          <span>{steps.length ? `${safeIdx + 1}/${steps.length}` : '0/0'}</span>
          <select value={speed} onChange={(e) => setSpeed(parseFloat(e.target.value))}>
            <option value="2">0.5×</option>
            <option value="1">1×</option>
            <option value="0.5">2×</option>
          </select>
        </div>
      </section>
    );
  };

  const renderBottomDrawer = ({ isFull, pct, setPct }) => {
    if (pct <= 4) return null;
    const isExpMax = pct >= 96;
    const effectiveFocus = focusPanel !== 'all' ? focusPanel : isExpMax ? 'explain' : 'all';
    const bottomStyle = isExpMax
      ? { flex: '1 1 0%', minHeight: 0 }
      : { height: `${pct}%`, minHeight: 130, flex: 'none' };

    const renderExplainCard = () => (
      <section className="card">
        <div className="ch">
          Animated explanation
          <span className="sp" />
          <span className="mode-pills">
            <button className={mode === 'b' ? 'p' : ''} onClick={() => setMode('b')}>
              Beginner
            </button>
            <button className={mode === 'a' ? 'p' : ''} onClick={() => setMode('a')}>
              Technical
            </button>
          </span>
          {(effectiveFocus !== 'all' || isExpMax) && (
            <span className="mode-pills">
              <button className={effectiveFocus === 'explain' ? 'p' : ''} onClick={() => setFocusPanel('explain')}>
                Explain
              </button>
              <button className={effectiveFocus === 'out' ? 'p' : ''} onClick={() => setFocusPanel('out')}>
                Output
              </button>
              <button className={effectiveFocus === 'hist' ? 'p' : ''} onClick={() => setFocusPanel('hist')}>
                History
              </button>
              <button
                onClick={() => {
                  setFocusPanel('all');
                  if (isExpMax) setPct(isFull ? 34 : 36);
                }}
              >
                3-Col
              </button>
            </span>
          )}
          <button
            className="trace-ch-btn"
            onClick={() => {
              if (isExpMax) {
                setFocusPanel('all');
                setPct(isFull ? 34 : 36);
              } else {
                setFocusPanel('explain');
                setPct(100);
              }
            }}
            title={isExpMax ? 'Restore Memory animation above' : 'Expand explanation to full right-side height'}
          >
            {isExpMax ? <><MinimizeIcon size={11} /> Restore</> : <><MaximizeIcon size={11} /> Max</>}
          </button>
          {!isFull && (
            <button
              className="trace-ch-btn"
              onClick={() => {
                setFocusPanel('explain');
                setFullSplitPct(100);
                setFullscreenOpen(true);
              }}
              title="Open Animated Explanation in Full Screen"
            >
              <MaximizeIcon size={11} /> Full Screen
            </button>
          )}
        </div>
        <div className="bx">
          {foreignLabRedirect ? (
            <div className="fi">
              <span className="ex-pill" style={{ borderColor: 'var(--am)', color: 'var(--am)' }}>
                Redirect · {foreignLabRedirect.title}
              </span>
              <p style={{ margin: '4px 0 8px' }}>{foreignLabRedirect.message}</p>
              <button className="p" onClick={() => onCrossNavigate(foreignLabRedirect, code)}>
                {foreignLabRedirect.buttonText}
              </button>
            </div>
          ) : effectiveFocus === 'out' ? (
            <pre>{currentStep ? currentStep.out : ''}</pre>
          ) : effectiveFocus === 'hist' ? (
            <VariableHistory
              steps={steps}
              selectedVar={activeAutoVar}
              currentIdx={safeIdx}
              onJump={(j) => {
                setPlaying(false);
                setFollowCursor(false);
                setIdx(j);
              }}
            />
          ) : (
            <>
              {followCursor && liveInfo && (!currentStep || currentStep.line !== cursorLine || traceResult.partial) && (
                <div key={`live-exp-${cursorLine}-${liveInfo.tag}`} className="fi" style={{ marginBottom: currentStep ? 8 : 0 }}>
                  <span className="ex-pill" style={{ borderColor: 'var(--ac)', color: 'var(--ac)' }}>
                    Line {cursorLine} Live · {liveInfo.tag}
                  </span>
                  <div>{liveInfo.summary}</div>
                </div>
              )}
              {currentStep && (
                <div key={`exp-${safeIdx}`} className="fi">
                  <span className="ex-pill">
                    Line {currentStep.line} · {currentStep.kind || 'step'}
                  </span>
                  {codeLines[currentStep.line - 1] !== undefined && (
                    <div className="trace-exec-line">
                      <span className="trace-exec-ln">L{currentStep.line}</span>
                      <code
                        dangerouslySetInnerHTML={{
                          __html: hl(codeLines[currentStep.line - 1].trim() || ' ', traceLang.toLowerCase()),
                        }}
                      />
                    </div>
                  )}
                  <div dangerouslySetInnerHTML={{ __html: explanationHtml }} />
                </div>
              )}
              {!currentStep && !traceResult.err && (
                <div dangerouslySetInnerHTML={{ __html: explanationHtml }} />
              )}
              {traceResult.err && !traceResult.partial && (safeIdx === steps.length - 1 || !currentStep) && (
                <p className="err">
                  <AlertIcon size={13} /> Line {traceResult.err.line}: {traceResult.err.msg}
                </p>
              )}
            </>
          )}
        </div>
      </section>
    );

    if (effectiveFocus !== 'all') {
      return (
        <div className="trace-bottom single-focus" style={bottomStyle}>
          {renderExplainCard()}
        </div>
      );
    }

    return (
      <div className="trace-bottom" style={bottomStyle}>
        {renderExplainCard()}

        <section className="card">
          <div className="ch">Output</div>
          <div className="bx">
            <pre>{currentStep ? currentStep.out : ''}</pre>
          </div>
        </section>

        <section className="card">
          <div className="ch">
            How did this happen?
            <span className="sp" />
            <span>{activeAutoVar || ''}</span>
          </div>
          <div className="bx">
            <VariableHistory
              steps={steps}
              selectedVar={activeAutoVar}
              currentIdx={safeIdx}
              onJump={(j) => {
                setPlaying(false);
                setFollowCursor(false);
                setIdx(j);
              }}
            />
          </div>
        </section>
      </div>
    );
  };

  return (
    <main
      ref={mainGridRef}
      className={`trace-main ${dragAxis ? 'trace-dragging' : ''}`}
      style={leftColWidth ? { gridTemplateColumns: `${leftColWidth}px 8px 1fr` } : undefined}
    >
      {dragAxis && (
        <div
          className="trace-drag-shield"
          style={{ cursor: dragAxis === 'col' ? 'col-resize' : 'row-resize' }}
        />
      )}

      {fullscreenOpen && (
        <div
          className={`trace-fullscreen-overlay ${dragAxis ? 'trace-dragging' : ''}`}
          role="dialog"
          aria-label="Trace Lab Full Screen View"
        >
          <div className="trace-fs-bar">
            <b>Trace Lab · Full Screen</b>
            <span className="badge cy">
              {steps.length ? `Step ${safeIdx + 1}/${steps.length} · Line ${currentStep?.line || cursorLine}` : `Line ${cursorLine}`}
            </span>
            <div className="fe-mode-seg">
              <button
                className={fullSplitPct <= 4 ? 'active' : ''}
                onClick={() => setFullSplitPct(0)}
              >
                Animation Full Screen
              </button>
              <button
                className={fullSplitPct > 4 && fullSplitPct < 96 ? 'active' : ''}
                onClick={() => {
                  setFocusPanel('all');
                  setFullSplitPct(34);
                }}
              >
                Split View
              </button>
              <button
                className={fullSplitPct >= 96 ? 'active' : ''}
                onClick={() => {
                  setFocusPanel('explain');
                  setFullSplitPct(100);
                }}
              >
                Explanation Full Screen
              </button>
            </div>
            <span className="sp" />
            <button className="p" onClick={() => setFullscreenOpen(false)}>
              <MinimizeIcon size={13} /> Exit Full Screen (Esc)
            </button>
          </div>
          <div className="trace-fs-body" ref={fullBodyRef}>
            {renderAnimationPanel({ isFull: true, pct: fullSplitPct, setPct: setFullSplitPct })}
            <div
              className="dvh trace-dvh-grip"
              title="Drag up for Full Screen Explanation, or drag down for Full Screen Animation"
              onPointerDown={(e) => handleRightVertDrag(e, true)}
            >
              {fullSplitPct <= 4 ? (
                <span>Drag up for Explanation</span>
              ) : fullSplitPct >= 96 ? (
                <span>Drag down for Animation</span>
              ) : (
                <span className="trace-dvh-bar" />
              )}
            </div>
            {renderBottomDrawer({ isFull: true, pct: fullSplitPct, setPct: setFullSplitPct })}
          </div>
        </div>
      )}

      <section className="card">
        <div className="ch">
          <div className="fe-mode-seg">
            <button className="active">Tracer</button>
            <button onClick={() => { setPlaying(false); setTraceSubView('practice'); }}>
              Practice
            </button>
          </div>
          <button
            style={{ padding: '2px 8px', fontSize: 11 }}
            onClick={() => setPredictOpen(true)}
          >
            Predict Output ({solved.size} solved)
          </button>
          <select
            aria-label="Load sample code"
            value=""
            onChange={(e) => {
              const k = e.target.value;
              if (!k) return;
              setPlaying(false);
              setBreakpoints(new Set());
              setCursorLine(1);
              setIdx(0);
              if (k === '__blank__') {
                setFollowCursor(true);
                onChangeCode('');
                return;
              }
              setFollowCursor(false);
              if (k in TRACE_SAMPLES) {
                if (traceLang !== 'Python') onChangeTraceLang('Python');
                onChangeCode(TRACE_SAMPLES[k]);
              } else if (k in JS_SAMPLES) {
                if (traceLang !== 'JavaScript') onChangeTraceLang('JavaScript');
                onChangeCode(JS_SAMPLES[k]);
              }
            }}
          >
            <option value="">Samples / Blank…</option>
            <option value="__blank__">Blank IDE (Start fresh)</option>
            <optgroup label="Python samples">
              {Object.keys(TRACE_SAMPLES).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </optgroup>
            <optgroup label="JavaScript samples">
              {Object.keys(JS_SAMPLES).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </optgroup>
          </select>
          <span className="sp" />
          <CodeZoomControls zoom={codeZoom} onChangeZoom={setCodeZoom} />
          <span style={{ fontSize: 10 }}>click gutter = bp</span>
        </div>

        {suggestion && (
          <div style={{ padding: '8px 10px 0' }}>
            <CrossLabBanner
              suggestion={suggestion}
              onAction={(s) => onCrossNavigate(s, code)}
              onDismiss={() =>
                setDismissedBanner(`${suggestion.targetLab}|${suggestion.targetSubLang || ''}|${code.slice(0, 60)}`)
              }
            />
          </div>
        )}

        <CodeEditor
          value={code}
          onChange={(v) => {
            setPlaying(false);
            setFollowCursor(true);
            onChangeCode(v);
          }}
          onCursorLineChange={(ln) => {
            if (!playing) setFollowCursor(true);
            setCursorLine(ln);
          }}
          language={traceLang.toLowerCase()}
          breakpoints={breakpoints}
          onToggleBreakpoint={toggleBp}
          activeLine={activeLine}
          highlightLines={executingLineRange}
          withGutter
          zoom={codeZoom}
          onChangeZoom={setCodeZoom}
        />

        <LiveExplainStrip liveInfo={liveInfo} />
        <ComplexityPanel analysis={complexity} explainLang={explainLang} />
      </section>

      <div className="dsplit" title="Drag left/right to resize editor and right view" onPointerDown={handleColDrag} />

      <div className="trace-right" ref={rightStackRef}>
        {renderAnimationPanel({ isFull: false, pct: rightSplitPct, setPct: setRightSplitPct })}

        <div
          className="dvh trace-dvh-grip"
          title="Drag up to expand Explanation to full height, or drag down to expand Animation"
          onPointerDown={(e) => handleRightVertDrag(e, false)}
        >
          {rightSplitPct <= 4 ? (
            <>
              <span>Drag up for Explanation</span>
              <button
                className="trace-ch-btn"
                onClick={() => setRightSplitPct(36)}
              >
                Restore Explanation
              </button>
            </>
          ) : rightSplitPct >= 96 ? (
            <>
              <span>Drag down for Animation</span>
              <button
                className="trace-ch-btn"
                onClick={() => {
                  setFocusPanel('all');
                  setRightSplitPct(36);
                }}
              >
                Restore Animation
              </button>
            </>
          ) : (
            <span className="trace-dvh-bar" />
          )}
        </div>

        {renderBottomDrawer({ isFull: false, pct: rightSplitPct, setPct: setRightSplitPct })}
      </div>

      <PracticeModal
        open={predictOpen}
        onClose={() => setPredictOpen(false)}
        solved={solved}
        onMarkSolved={markSolved}
        defaultLang={traceLang === 'JavaScript' ? 'JavaScript' : 'Python'}
        onWatchCode={(c, lang) => {
          onChangeTraceLang(lang === 'JavaScript' ? 'JavaScript' : 'Python');
          setFollowCursor(false);
          setIdx(0);
          onChangeCode(c);
        }}
      />
    </main>
  );
}
