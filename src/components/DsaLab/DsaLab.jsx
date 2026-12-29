import { useEffect, useMemo, useRef, useState } from 'react';
import { callAI, keyHas } from '../../engines/aiEngine.js';
import { DSA_DB, generateDsaFrames } from '../../engines/dsaEngine.js';
import { explainCodeLive } from '../../engines/liveExplainer.js';
import { LANG_NAMES, translatePhrase } from '../../engines/translators.js';
import { hl } from '../../utils/highlight.js';
import { TypewriterText } from '../AnimatedExplanation.jsx';
import { CodeZoomControls } from '../CodeEditor.jsx';
import {
  ClockIcon,
  CodeIcon,
  GlobeIcon,
  MaximizeIcon,
  MemoryIcon,
  MinimizeIcon,
  PauseIcon,
  PlayIcon,
  ShuffleIcon,
  SkipStartIcon,
  StepBackIcon,
  StepForwardIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from '../Icons.jsx';
import { LiveExplainStrip } from '../LiveExplainStrip.jsx';
import { ComplexityAnalyzerModal } from './ComplexityAnalyzerModal.jsx';
import { DsaVisualizer } from './DsaVisualizer.jsx';

const GRAPH_MODE_KEYS = new Set(['bfs', 'dfs', 'dijkstra', 'trie', 'stack', 'queue', 'lcs', 'nqueens']);

function parseArrInput(str, allowNeg) {
  const a = String(str || '')
    .split(',')
    .map((x) => parseInt(x, 10))
    .filter((x) => !Number.isNaN(x) && x >= (allowNeg ? -99 : 1) && x <= 99)
    .slice(0, 12);
  return a.length >= 2 ? a : [5, 2, 9, 1, 7, 3, 8];
}

export function DsaLab({
  explainLang = 'en',
  aiConfig,
  onCrossNavigate,
  selectedAlgoExternal,
  codeZoom: controlledCodeZoom,
  onChangeCodeZoom: onControlledCodeZoom,
}) {
  const [localCodeZoom, setLocalCodeZoom] = useState(1);
  const codeZoom = controlledCodeZoom ?? localCodeZoom;
  const setCodeZoom = onControlledCodeZoom ?? setLocalCodeZoom;
  const [algoKey, setAlgoKey] = useState('bubble');
  const [arrStr, setArrStr] = useState('5,2,9,1,7,3,8');
  const [targetStr, setTargetStr] = useState('');
  const [codeLang, setCodeLang] = useState('py');
  const [customLang, setCustomLang] = useState('');
  const [translatedCodeCache, setTranslatedCodeCache] = useState({});
  const [translatedMsgs, setTranslatedMsgs] = useState(null);
  const [aiError, setAiError] = useState('');

  const [analyzerOpen, setAnalyzerOpen] = useState(false);
  const [refLine, setRefLine] = useState(1);
  const [vizZoom, setVizZoom] = useState(1);
  const [vizFullscreen, setVizFullscreen] = useState(false);

  const [fi, setFi] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(700);
  const [leftWidth, setLeftWidth] = useState(null);
  const [stageHeight, setStageHeight] = useState(null);

  const labRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (selectedAlgoExternal && DSA_DB[selectedAlgoExternal]) {
      setAlgoKey(selectedAlgoExternal);
      setRefLine(1);
    }
  }, [selectedAlgoExternal]);

  const meta = DSA_DB[algoKey];

  const parsedArr = useMemo(() => parseArrInput(arrStr, algoKey === 'kadane'), [arrStr, algoKey]);
  const effectiveTarget = useMemo(() => {
    const t = parseInt(targetStr, 10);
    if (!Number.isNaN(t) && t > 0) return t;
    return parsedArr[Math.floor(parsedArr.length / 2)];
  }, [targetStr, parsedArr]);

  const frames = useMemo(
    () => generateDsaFrames(algoKey, parsedArr, effectiveTarget),
    [algoKey, parsedArr, effectiveTarget]
  );

  useEffect(() => {
    setFi(0);
    setPlaying(false);
    setTranslatedMsgs(null);
    setAiError('');
  }, [frames]);

  useEffect(() => {
    setTranslatedMsgs(null);
  }, [explainLang]);

  useEffect(() => {
    clearInterval(timerRef.current);
    if (!playing || !frames.length) return;
    timerRef.current = setInterval(() => {
      setFi((cur) => {
        if (cur >= frames.length - 1) {
          setPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, speedMs);
    return () => clearInterval(timerRef.current);
  }, [playing, speedMs, frames]);

  const safeFi = frames.length ? Math.min(fi, frames.length - 1) : 0;
  const frame = frames[safeFi] || null;
  const isGraphMode = GRAPH_MODE_KEYS.has(algoKey);

  const editorLangName = codeLang === 'jv' ? 'java' : codeLang === 'x' ? customLang || 'python' : 'python';

  const displayedCode = useMemo(() => {
    if (codeLang === 'jv') return meta.jv;
    if (codeLang === 'x') {
      const k = `${algoKey}|${customLang}`;
      return translatedCodeCache[k] || `// Click a language under More... (with AI key saved) to translate into ${customLang}`;
    }
    return meta.py;
  }, [algoKey, codeLang, customLang, meta, translatedCodeCache]);

  const liveInfo = useMemo(
    () => explainCodeLive(displayedCode, refLine, 'dsa', editorLangName.toLowerCase(), explainLang),
    [displayedCode, refLine, editorLangName, explainLang]
  );

  const handleTranslateCode = async (langName) => {
    if (!langName) {
      setCodeLang('py');
      setCustomLang('');
      return;
    }
    setCustomLang(langName);
    setCodeLang('x');
    const key = `${algoKey}|${langName}`;
    if (translatedCodeCache[key]) return;
    if (!keyHas()) {
      setTranslatedCodeCache((p) => ({
        ...p,
        [key]: `// Save an API key in AI Labs first to translate code into ${langName}`,
      }));
      return;
    }
    setTranslatedCodeCache((p) => ({ ...p, [key]: '// Translating with AI…' }));
    try {
      const out = await callAI(
        aiConfig.provider,
        aiConfig.model,
        `Translate this Python code to ${langName}. Keep the same logic and names. Return ONLY the code, no markdown fences.\n\n${meta.py}`
      );
      const clean = out.replace(/^```\w*\n?/, '').replace(/```\s*$/, '').trim();
      setTranslatedCodeCache((p) => ({ ...p, [key]: clean }));
    } catch (e) {
      setTranslatedCodeCache((p) => ({
        ...p,
        [key]: '// Error: ' + (e.message || e.msg || 'AI failed'),
      }));
    }
  };

  const handleTranslateSteps = async () => {
    if (explainLang === 'en') {
      setTranslatedMsgs(null);
      setAiError('');
      return;
    }
    if (!keyHas()) {
      setTranslatedMsgs(frames.map((f) => translatePhrase(f.msg, explainLang)));
      return;
    }
    const msgs = [...new Set(frames.map((f) => f.msg))];
    setAiError('Translating steps…');
    try {
      const t = await callAI(
        aiConfig.provider,
        aiConfig.model,
        `Translate each of these ${msgs.length} short algorithm-step sentences into ${LANG_NAMES[explainLang]}. Keep numbers and symbols unchanged. Return ONLY a JSON array of ${msgs.length} strings.\n${JSON.stringify(msgs)}`
      );
      const a = JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1));
      if (!Array.isArray(a) || a.length !== msgs.length) throw Error('Unexpected translation count');
      const map = new Map(msgs.map((m, i) => [m, String(a[i])]));
      setTranslatedMsgs(frames.map((f) => map.get(f.msg)));
      setAiError('');
    } catch (e) {
      setAiError('');
      setTranslatedMsgs(frames.map((f) => translatePhrase(f.msg, explainLang)));
    }
  };

  const handleColDrag = (e) => {
    e.preventDefault();
    if (!labRef.current) return;
    const rect = labRef.current.getBoundingClientRect();
    const move = (ev) => {
      setLeftWidth(Math.max(280, Math.min(rect.width - 300, ev.clientX - rect.left - 10)));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', () => window.removeEventListener('pointermove', move), { once: true });
  };

  const handleRowDrag = (e) => {
    e.preventDefault();
    const startY = e.clientY;
    const baseH = stageHeight || 260;
    const move = (ev) => {
      setStageHeight(Math.max(160, Math.min(620, baseH + ev.clientY - startY)));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', () => window.removeEventListener('pointermove', move), { once: true });
  };

  const statusText = frame
    ? frame.t === 'graph'
      ? `visited ${frame.vis.length}/7`
      : frame.st
        ? frame.st
        : `comparisons ${frame.c} · writes/swaps ${frame.s}`
    : '';

  const rawMsg = (frame && frame.msg) || '';
  const stepText = aiError || (translatedMsgs && translatedMsgs[safeFi]) || translatePhrase(rawMsg, explainLang);
  const codeLines = displayedCode.split('\n');

  return (
    <section className="dsa-lab" ref={labRef}>
      {!vizFullscreen && (
        <>
          <div
            className="card dsa-left"
            style={{ width: leftWidth ? `${leftWidth}px` : 'min(43%, 520px)' }}
          >
            <div className="ch">
              Algorithm &amp; Complexity
              <span className="sp" />
              <button
                onClick={() => setAnalyzerOpen(true)}
                title="Open Complexity Analyzer modal for any language or DSA algorithm"
                style={{ padding: '3px 9px', fontSize: 11 }}
              >
                <ClockIcon size={12} /> Complexity Analyzer
              </button>
            </div>

            <div className="dsa-cx-pinned" id="dinfo">
              <div className="cxr">
                <span className="cxb">
                  <ClockIcon size={13} /> Time <b>{meta.time}</b>
                </span>
                <span className="cxb space">
                  <MemoryIcon size={13} /> Space <b>{meta.space}</b>
                </span>
              </div>
              <div className="note" style={{ marginTop: 5 }}>
                <b>{meta.cx}</b> — {translatePhrase(meta.use, explainLang)}
              </div>
            </div>

            <div className="bx" style={{ flex: 'none', borderBottom: '1px solid var(--ln)' }}>
              <div className="lrow">
                <select
                  value={algoKey}
                  onChange={(e) => {
                    const k = e.target.value;
                    if (k === 'kadane' && arrStr === '5,2,9,1,7,3,8') {
                      setArrStr('-2,1,-3,4,-1,2,1,-5,4');
                    }
                    setAlgoKey(k);
                    setRefLine(1);
                  }}
                >
                  {Object.entries(DSA_DB).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.n}
                    </option>
                  ))}
                </select>
                {!isGraphMode && (
                  <>
                    <input
                      value={arrStr}
                      size={13}
                      title="Comma-separated values"
                      onChange={(e) => setArrStr(e.target.value)}
                    />
                    {algoKey === 'binary' && (
                      <input
                        value={targetStr}
                        size={5}
                        placeholder="target"
                        onChange={(e) => setTargetStr(e.target.value)}
                      />
                    )}
                    <button
                      title="Random array"
                      onClick={() =>
                        setArrStr(Array.from({ length: 8 }, () => 1 + Math.floor(Math.random() * 30)).join(','))
                      }
                    >
                      <ShuffleIcon size={13} />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="ch">
              Reference Code
              <span className="sp" />
              <CodeZoomControls zoom={codeZoom} onChangeZoom={setCodeZoom} />
              <button
                className={codeLang === 'py' ? 'p' : ''}
                onClick={() => {
                  setCodeLang('py');
                  setCustomLang('');
                  setRefLine(1);
                }}
              >
                Python
              </button>
              <button
                className={codeLang === 'jv' ? 'p' : ''}
                onClick={() => {
                  setCodeLang('jv');
                  setCustomLang('');
                  setRefLine(1);
                }}
              >
                Java
              </button>
              <select
                value={customLang}
                title="Translate topic code with AI"
                onChange={(e) => handleTranslateCode(e.target.value)}
              >
                <option value="">More…</option>
                {['C++', 'C#', 'Go', 'TypeScript', 'Kotlin', 'Swift', 'Rust', 'Ruby', 'PHP', 'C'].map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div className="bx">
              <div
                className="dc-code"
                role="region"
                aria-label="Algorithm reference code"
                style={{
                  fontSize: `${Math.round(13 * codeZoom)}px`,
                  lineHeight: `${Math.round(21 * codeZoom)}px`,
                }}
              >
                {codeLines.map((ln, idx) => (
                  <div
                    key={idx}
                    className={`dc-line ${refLine === idx + 1 ? 'act' : ''}`}
                    onClick={() => setRefLine(idx + 1)}
                  >
                    <span className="dc-ln">{idx + 1}</span>
                    <span dangerouslySetInnerHTML={{ __html: hl(ln || ' ', editorLangName.toLowerCase()) }} />
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 8 }}>
                <LiveExplainStrip liveInfo={liveInfo} />
              </div>

              <div className="dsa-trace-cta">
                <span>Want to write &amp; trace DSA code yourself? Use Trace Lab</span>
                <button
                  className="p"
                  onClick={() =>
                    onCrossNavigate(
                      { targetLab: 'trace', targetSubLang: codeLang === 'jv' ? 'Java' : 'Python' },
                      displayedCode
                    )
                  }
                >
                  <CodeIcon size={12} /> Use Trace Lab
                </button>
              </div>
            </div>
          </div>

          <div className="dsplit" title="Drag to resize" onPointerDown={handleColDrag} />
        </>
      )}

      <div className="card" style={{ flex: 1, minWidth: 0 }}>
        <div className="ch">
          Animated Visualization
          <span className="sp" />
          <span>{statusText}</span>
          <div className="fe-mode-seg">
            <button onClick={() => setVizZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))} title="Zoom Out">
              <ZoomOutIcon size={13} />
            </button>
            <button onClick={() => setVizZoom(1)} title="Reset Zoom">
              {Math.round(vizZoom * 100)}%
            </button>
            <button onClick={() => setVizZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))} title="Zoom In">
              <ZoomInIcon size={13} />
            </button>
          </div>
          <button onClick={handleTranslateSteps} title="Translate step explanation using header language">
            <GlobeIcon size={13} /> Translate
          </button>
          <button
            onClick={() => setVizFullscreen((v) => !v)}
            title={vizFullscreen ? 'Exit fullscreen visualization' : 'Fullscreen visualization'}
          >
            {vizFullscreen ? <MinimizeIcon size={13} /> : <MaximizeIcon size={13} />}
          </button>
        </div>

        <div className="dv-zoom-wrap">
          <div
            className="dv-zoom-inner"
            style={{
              transform: `scale(${vizZoom})`,
              transformOrigin: 'top center',
              width: vizZoom < 1 ? `${Math.round(100 / vizZoom)}%` : '100%',
            }}
          >
            <DsaVisualizer frame={frame} stageHeight={vizFullscreen ? 420 : stageHeight} />
          </div>
        </div>

        {!vizFullscreen && (
          <div className="dvh" title="Drag to change stage height" onPointerDown={handleRowDrag} />
        )}

        {frame && frame.t === 'graph' && (
          <div className="dq-bar">
            <b style={{ color: 'var(--mu)' }}>
              {frame.kind === 'bfs' ? 'Queue (front -> back)' : 'Stack (top = right)'}:
            </b>
            {frame.q.map((x, i) => (
              <span key={i}>{x}</span>
            ))}
          </div>
        )}

        <div className="dsa-legend">
          <span>
            <i style={{ background: 'var(--am)' }} /> Compare / Inspect
          </span>
          <span>
            <i style={{ background: 'var(--ac2)' }} /> Swap / Active Write
          </span>
          <span>
            <i style={{ background: 'var(--cy)' }} /> Pivot / Current
          </span>
          <span>
            <i style={{ background: 'var(--ac)' }} /> Sorted / Visited / Match
          </span>
          <span>
            <i style={{ background: '#6b6b8c' }} /> Active Window / Range
          </span>
        </div>

        <div className="dsa-explain-box" id="dm">
          <div key={`dsa-msg-${safeFi}-${explainLang}`} className="fi">
            {frame && frame.phase && <span className="dsa-step-tag">{frame.phase}</span>}
            <TypewriterText text={stepText} />
          </div>
        </div>

        <div className="ctl">
          <button onClick={() => { setPlaying(false); setFi(0); }}>
            <SkipStartIcon size={13} />
          </button>
          <button onClick={() => { setPlaying(false); setFi((c) => Math.max(0, c - 1)); }}>
            <StepBackIcon size={13} />
          </button>
          <button
            className="p"
            onClick={() => {
              if (!frames.length) return;
              if (playing) setPlaying(false);
              else {
                if (safeFi >= frames.length - 1) setFi(0);
                setPlaying(true);
              }
            }}
          >
            {playing ? <><PauseIcon size={13} /> Pause</> : <><PlayIcon size={13} /> Play</>}
          </button>
          <button onClick={() => { setPlaying(false); setFi((c) => Math.min(frames.length - 1, c + 1)); }}>
            <StepForwardIcon size={13} />
          </button>
          <input
            type="range"
            min={0}
            max={Math.max(0, frames.length - 1)}
            value={safeFi}
            onChange={(e) => { setPlaying(false); setFi(+e.target.value); }}
          />
          <span>
            {safeFi + 1}/{frames.length}
          </span>
          <select value={speedMs} onChange={(e) => setSpeedMs(+e.target.value)}>
            <option value="1400">0.5×</option>
            <option value="700">1×</option>
            <option value="300">2×</option>
          </select>
        </div>
      </div>

      <ComplexityAnalyzerModal
        open={analyzerOpen}
        onClose={() => setAnalyzerOpen(false)}
        onSelectAlgo={(k) => {
          setAlgoKey(k);
          setRefLine(1);
        }}
        onCrossNavigate={onCrossNavigate}
      />
    </section>
  );
}
