import { useEffect, useMemo, useRef, useState } from 'react';
import { AI_EXAMPLES, AI_STARTER } from '../../data/samples.js';
import {
  callAI,
  explainErr,
  keyHas,
  localSteps,
  parseAiCheckResponse,
} from '../../engines/aiEngine.js';
import { traceJs } from '../../engines/jsTracer.js';
import { explainCodeLive } from '../../engines/liveExplainer.js';
import { pyTrace } from '../../engines/pythonTracer.js';
import { LANG_NAMES } from '../../engines/translators.js';
import { detectCodeTarget } from '../../utils/crossLabDetector.js';
import {
  buildRagImportSnippet,
  parseUploadedDocument,
  splitAndRetrieveDocs,
} from '../../utils/docParser.js';
import { guessLang, hl } from '../../utils/highlight.js';
import { TypewriterText } from '../AnimatedExplanation.jsx';
import { CodeEditor, CodeZoomControls } from '../CodeEditor.jsx';
import { CrossLabBanner } from '../CrossLabBanner.jsx';
import {
  CheckIcon,
  EditIcon,
  InfoIcon,
  PauseIcon,
  PlayIcon,
  SparkIcon,
  StepBackIcon,
  StepForwardIcon,
  TerminalIcon,
} from '../Icons.jsx';
import { LiveExplainStrip } from '../LiveExplainStrip.jsx';
import { ApiKeyVault } from './ApiKeyVault.jsx';

const PIPELINE_STAGES = [
  'Build prompt',
  'Decrypt key',
  'Send request',
  'High-level trace',
  'Show output',
];

function computeLocalOutput(targetCode, steps, ragCtx = null) {
  const c = String(targetCode || '').trim();
  if (!c) return '';
  if (ragCtx && ragCtx.chunks && ragCtx.chunks.length) {
    const topTxt = ragCtx.topMatches
      .map((m, i) => `Match #${i + 1} [${m.source} chunk ${m.index}]: ${m.text.slice(0, 180)}`)
      .join('\n');
    return [
      `Loaded Documents: ${ragCtx.docNames.join(', ')} (${ragCtx.totalChars} chars)`,
      `Split into ${ragCtx.chunks.length} chunk(s) (chunk_size=${ragCtx.chunkSize}, overlap=${ragCtx.chunkOverlap})`,
      ragCtx.question ? `Query: "${ragCtx.question}"` : '',
      topTxt,
    ]
      .filter(Boolean)
      .join('\n');
  }
  const lang = guessLang(c);
  if (lang === 'python') {
    const r = pyTrace(c);
    if (!r.err && r.out && r.out.trim()) return r.out.trim();
  } else if (lang === 'javascript') {
    const r = traceJs(c);
    if (!r.err && r.out && r.out.trim()) return r.out.trim();
  }
  const lastStep = steps && steps.length ? steps[steps.length - 1] : null;
  return lastStep ? `Conceptual Final Output: ${String(lastStep.o || '').replace(/<[^>]+>/g, '')}` : 'Execution trace ready.';
}

export function AiLab({
  code,
  onChangeCode,
  explainLang = 'en',
  aiConfig,
  onChangeAiConfig,
  hasKey,
  onKeyChanged,
  onCrossNavigate,
  autoExplainTick,
  codeZoom: controlledCodeZoom,
  onChangeCodeZoom: onControlledCodeZoom,
}) {
  const [localCodeZoom, setLocalCodeZoom] = useState(1);
  const codeZoom = controlledCodeZoom ?? localCodeZoom;
  const setCodeZoom = onControlledCodeZoom ?? setLocalCodeZoom;
  // Separate interfaces: 'studio' (offline AI Code Studio) vs 'check' (Check Your Code with API key & high-level visualization + output)
  const [aiTab, setAiTab] = useState('studio');

  // Studio state
  const [steps, setSteps] = useState([]);
  const [fi, setFi] = useState(0);
  const [viewMode, setViewMode] = useState('edit');
  const [playing, setPlaying] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [studioOutput, setStudioOutput] = useState('');
  const [cursorLine, setCursorLine] = useState(1);

  // Check Your Code separate interface state
  const [checkCode, setCheckCode] = useState(code);
  const [checkSteps, setCheckSteps] = useState([]);
  const [checkFi, setCheckFi] = useState(0);
  const [checkViewMode, setCheckViewMode] = useState('edit');
  const [checkPlaying, setCheckPlaying] = useState(false);
  const [checkOutput, setCheckOutput] = useState('');
  const [checkVerdict, setCheckVerdict] = useState('');
  const [checkCursorLine, setCheckCursorLine] = useState(1);
  const [pipeState, setPipeState] = useState([]);
  const [vaultMsg, setVaultMsg] = useState('');
  const [errorInfo, setErrorInfo] = useState(null);
  const [busy, setBusy] = useState(false);

  // Pinned RAG uploaded documents (.txt, .md, .csv, .json, .pdf, .docx, .doc, .xlsx, .xls)
  const [pinnedDocs, setPinnedDocs] = useState([]);
  const [previewDocName, setPreviewDocName] = useState('');
  const [uploadMsg, setUploadMsg] = useState('');
  const uploadRef = useRef(null);

  const timerRef = useRef(null);
  const checkTimerRef = useRef(null);
  const cviewRef = useRef(null);
  const checkViewRef = useRef(null);

  const handleUploadFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setUploadMsg('Parsing uploaded document(s)…');
    const parsedList = [];
    for (const f of files) {
      try {
        const buf = await f.arrayBuffer();
        const item = await parseUploadedDocument(f.name, buf);
        parsedList.push(item);
      } catch (e) {
        setUploadMsg(`Failed to read ${f.name}: ${e.message}`);
      }
    }
    if (parsedList.length) {
      setPinnedDocs((prev) => {
        const byName = new Map(prev.map((d) => [d.name, d]));
        parsedList.forEach((d) => byName.set(d.name, d));
        return [...byName.values()];
      });
      setUploadMsg(`Pinned ${parsedList.map((d) => `${d.name} (${d.kind}, ${d.chars} chars)`).join(', ')}`);
    }
  };

  const handleImportDocIntoCode = (docName) => {
    if (aiTab === 'check') {
      const next = buildRagImportSnippet(docName, checkCode);
      setCheckCode(next);
      setCheckViewMode('edit');
    } else {
      const next = buildRagImportSnippet(docName, code);
      onChangeCode(next);
      setViewMode('edit');
    }
    setUploadMsg(`Imported "${docName}" into code — click Execute to trace RAG chunks & output.`);
  };

  const runExecuteStudio = (targetCode = code, lang = explainLang) => {
    setPlaying(false);
    const cleaned = String(targetCode || '').replace(/\s+$/, '');
    if (!cleaned.trim()) {
      setSteps([]);
      setStudioOutput('');
      setStatusMsg('Write or paste your code on the left, then click Execute.');
      return;
    }
    try {
      const ragCtx = splitAndRetrieveDocs(pinnedDocs, cleaned);
      const next = localSteps(cleaned, lang, ragCtx);
      if (!next.length) {
        setSteps([]);
        setStudioOutput('');
        setStatusMsg('No statements found to explain.');
        return;
      }
      setSteps(next);
      setFi(0);
      setViewMode('view');
      setStatusMsg('');
      setStudioOutput(computeLocalOutput(cleaned, next, ragCtx));
    } catch (e) {
      setStatusMsg('Could not analyse this code: ' + e.message);
    }
  };

  useEffect(() => {
    if (autoExplainTick > 0) {
      setAiTab('studio');
      runExecuteStudio(code, explainLang);
    }
  }, [autoExplainTick]);

  // Re-localize studio offline steps whenever header language changes
  useEffect(() => {
    if (viewMode === 'view' && steps.length) {
      runExecuteStudio(code, explainLang);
    }
  }, [explainLang]);

  useEffect(() => {
    clearInterval(timerRef.current);
    if (!playing || !steps.length) return;
    timerRef.current = setInterval(() => {
      setFi((cur) => {
        if (cur >= steps.length - 1) {
          setPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, 4200);
    return () => clearInterval(timerRef.current);
  }, [playing, steps]);

  useEffect(() => {
    clearInterval(checkTimerRef.current);
    if (!checkPlaying || !checkSteps.length) return;
    checkTimerRef.current = setInterval(() => {
      setCheckFi((cur) => {
        if (cur >= checkSteps.length - 1) {
          setCheckPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, 4200);
    return () => clearInterval(checkTimerRef.current);
  }, [checkPlaying, checkSteps]);

  const startCheckYourCode = async () => {
    if (busy) return;
    const c = String(checkCode || '').replace(/\s+$/, '');
    if (!c.trim()) {
      setErrorInfo({ t: 'Paste your code first', tips: ['Write or paste your code in the left box before checking.'], raw: '' });
      return;
    }
    if (!hasKey && !keyHas()) {
      setErrorInfo({ t: 'API key needed', tips: ['Paste and encrypt your Gemini or OpenRouter API key in the vault above first.'], raw: '' });
      return;
    }
    if (!aiConfig.model.trim()) {
      setErrorInfo({ t: 'Enter a model name', tips: ['Pick or type a model name above.'], raw: '' });
      return;
    }

    setBusy(true);
    setCheckPlaying(false);
    setErrorInfo(null);
    setPipeState(['on', '', '', '', '']);
    const langHint = explainLang === 'en' ? '' : ` Write every text field in ${LANG_NAMES[explainLang]}.`;
    const num = c.slice(0, 12000).split('\n').map((t, n) => `${n + 1} | ${t}`).join('\n');
    const ragCtx = splitAndRetrieveDocs(pinnedDocs, c);
    const ragSnippetPrompt = ragCtx
      ? `\n\nUPLOADED RAG DOCUMENTS GROUNDED CONTEXT (${ragCtx.docNames.join(', ')}):\n${ragCtx.topMatches.map((m) => `[${m.source} chunk ${m.index}]: ${m.text.slice(0, 450)}`).join('\n')}`
      : '';
    const prompt = `You are a senior code reviewer and architecture teacher. Check the user's code, compute the expected output (using uploaded RAG documents if referenced), and return high-level animated visualization stages. Return ONLY a JSON object with no markdown: {"verdict": "1-sentence code check verdict or any bug/improvement found", "output": "simulated stdout or final RAG answer", "steps": [{"title": short high-level node title, "lines":[startLine,endLine], "in": brief input, "out": brief output, "why": clear explanation of how this stage executes, "details": [{"line": N, "what": "what line does", "example": "tiny example"}]}]}.${langHint}\n\nCODE:\n${num}${ragSnippetPrompt}`;

    try {
      setPipeState(['ok', 'ok', 'on', '', '']);
      const out = await callAI(aiConfig.provider, aiConfig.model.trim(), prompt);
      setPipeState(['ok', 'ok', 'ok', 'on', '']);
      const parsed = parseAiCheckResponse(out, c.split('\n').length);
      setCheckSteps(parsed.steps);
      setCheckFi(0);
      setCheckViewMode('view');
      setCheckVerdict(parsed.verdict || `Checked cleanly with ${aiConfig.model}.`);
      setCheckOutput(parsed.output || computeLocalOutput(c, parsed.steps, ragCtx));
      setPipeState(['ok', 'ok', 'ok', 'ok', 'ok']);
      setVaultMsg('');
    } catch (e) {
      setPipeState(['ok', 'ok', 'ok', 'bad', '']);
      setErrorInfo(explainErr(e && e.kind ? e : { kind: 'empty', msg: String(e.message || e) }, aiConfig.provider));
    } finally {
      setBusy(false);
    }
  };

  const suggestion = useMemo(() => detectCodeTarget(aiTab === 'check' ? checkCode : code, 'ai'), [aiTab, checkCode, code]);
  const codeLang = guessLang(code);
  const checkCodeLang = guessLang(checkCode);

  const liveInfo = useMemo(
    () => explainCodeLive(code, cursorLine, 'ai', codeLang, explainLang),
    [code, cursorLine, codeLang, explainLang]
  );
  const checkLiveInfo = useMemo(
    () => explainCodeLive(checkCode, checkCursorLine, 'ai', checkCodeLang, explainLang),
    [checkCode, checkCursorLine, checkCodeLang, explainLang]
  );

  const safeFi = steps.length ? Math.min(fi, steps.length - 1) : 0;
  const currentStep = steps[safeFi] || null;
  const codeLines = String(code || '').split('\n');

  const safeCheckFi = checkSteps.length ? Math.min(checkFi, checkSteps.length - 1) : 0;
  const currentCheckStep = checkSteps[safeCheckFi] || null;
  const checkCodeLines = String(checkCode || '').split('\n');

  useEffect(() => {
    if (viewMode !== 'view' || !cviewRef.current || !currentStep) return;
    const activeEl = cviewRef.current.querySelector('.cl.on');
    if (activeEl) {
      cviewRef.current.scrollTo({
        top: Math.max(0, activeEl.offsetTop - cviewRef.current.clientHeight / 3),
        behavior: 'smooth',
      });
    }
  }, [safeFi, viewMode, currentStep]);

  useEffect(() => {
    if (checkViewMode !== 'view' || !checkViewRef.current || !currentCheckStep) return;
    const activeEl = checkViewRef.current.querySelector('.cl.on');
    if (activeEl) {
      checkViewRef.current.scrollTo({
        top: Math.max(0, activeEl.offsetTop - checkViewRef.current.clientHeight / 3),
        behavior: 'smooth',
      });
    }
  }, [safeCheckFi, checkViewMode, currentCheckStep]);

  return (
    <section className="ai-lab">
      {/* Unified Top Studio Bar + Separate Interface Switcher */}
      <div className="lrow ai-topbar">
        <div className="fe-mode-seg">
          <button
            className={aiTab === 'studio' ? 'active' : ''}
            onClick={() => setAiTab('studio')}
          >
            AI Code Studio
          </button>
          <button
            className={aiTab === 'check' ? 'active' : ''}
            onClick={() => {
              setAiTab('check');
              const isStarter = (s) => !s.trim() || s.trim() === AI_STARTER.trim();
              if (isStarter(checkCode) && !isStarter(code)) setCheckCode(code);
            }}
          >
            <SparkIcon size={12} /> Check Your Code
          </button>
        </div>

        <select
          value=""
          onChange={(e) => {
            const v = e.target.value;
            if (!v) return;
            if (aiTab === 'check') {
              setCheckCode(AI_EXAMPLES[v]);
              setCheckViewMode('edit');
            } else {
              onChangeCode(AI_EXAMPLES[v]);
              runExecuteStudio(AI_EXAMPLES[v], explainLang);
            }
          }}
        >
          <option value="">Load an example…</option>
          <option value="rag">RAG (LangChain)</option>
          <option value="lc">LangChain chain</option>
          <option value="lg">LangGraph</option>
          <option value="llm">Attention (NumPy)</option>
        </select>

        <button
          onClick={() => {
            if (aiTab === 'check') {
              setCheckPlaying(false);
              setCheckSteps([]);
              setCheckOutput('');
              setCheckVerdict('');
              setCheckViewMode('edit');
              setCheckCode('');
            } else {
              setPlaying(false);
              setSteps([]);
              setStudioOutput('');
              setViewMode('edit');
              onChangeCode('');
            }
          }}
        >
          Blank Code
        </button>

        {hasKey && (
          <span className="ai-encrypted-pill">
            <CheckIcon size={12} /> Your API key is encrypted
          </span>
        )}
      </div>

      {/* Pinned Document Upload & RAG Import Bar (PDF, Excel, Word, CSV, Text) */}
      <div className="ai-pinned-docs">
        <input
          ref={uploadRef}
          type="file"
          multiple
          accept=".txt,.md,.csv,.tsv,.json,.pdf,.docx,.doc,.xlsx,.xls,.log,.py,.js"
          style={{ display: 'none' }}
          onChange={(e) => {
            handleUploadFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <span className="ai-pin-label">Pinned RAG Docs:</span>
        <button
          className="p"
          style={{ padding: '4px 10px', fontSize: 11 }}
          onClick={() => uploadRef.current && uploadRef.current.click()}
        >
          + Upload Doc / PDF / Excel / Text
        </button>
        {pinnedDocs.length === 0 ? (
          <span className="note" style={{ marginTop: 0 }}>
            Upload .pdf, .xlsx/.xls, .docx/.doc, .csv, or .txt to import and run in your RAG code
          </span>
        ) : (
          pinnedDocs.map((d) => (
            <span key={d.name} className="ai-doc-chip">
              <b>{d.kind}:</b> {d.name} ({d.chars} chars)
              <button
                onClick={() => handleImportDocIntoCode(d.name)}
                title={`Import ${d.name} directly into active code`}
              >
                Import in Code
              </button>
              <button
                onClick={() => setPreviewDocName((p) => (p === d.name ? '' : d.name))}
                title="Preview extracted text"
              >
                {previewDocName === d.name ? 'Hide' : 'View'}
              </button>
              <button
                onClick={() => {
                  setPinnedDocs((prev) => prev.filter((x) => x.name !== d.name));
                  if (previewDocName === d.name) setPreviewDocName('');
                }}
                title="Remove pinned file"
              >
                ×
              </button>
            </span>
          ))
        )}
        {uploadMsg && <span className="note" style={{ marginTop: 0, color: 'var(--cy)' }}>{uploadMsg}</span>}
      </div>

      {previewDocName && (
        <div className="ai-doc-preview">
          <div className="ch" style={{ padding: '4px 10px' }}>
            Extracted Content · {previewDocName}
            <span className="sp" />
            <button onClick={() => setPreviewDocName('')}>Close</button>
          </div>
          <pre>
            {(pinnedDocs.find((d) => d.name === previewDocName) || {}).text || ''}
          </pre>
        </div>
      )}

      {suggestion && (
        <CrossLabBanner
          suggestion={suggestion}
          onAction={(s) => onCrossNavigate(s, aiTab === 'check' ? checkCode : code)}
        />
      )}

      {/* INTERFACE 1: AI CODE STUDIO (Left Edit/Execute + Fixed-Height Scrollable Code | Right Animated Explanation + Output) */}
      {aiTab === 'studio' && (
        <div className="agrid">
          <div className="card ai-panel-card">
            <div className="ch">
              Your code
              <span className="sp" />
              <CodeZoomControls zoom={codeZoom} onChangeZoom={setCodeZoom} />
              <button
                onClick={() => {
                  setPlaying(false);
                  setViewMode('edit');
                }}
                className={viewMode === 'edit' ? 'p' : ''}
              >
                <EditIcon size={12} /> Edit
              </button>
              <button
                className="p"
                onClick={() => runExecuteStudio(code, explainLang)}
                title="Execute & animate step-by-step code explanation"
              >
                <PlayIcon size={12} /> Execute
              </button>
            </div>

            <div className="ai-code-scroll">
              {viewMode === 'edit' ? (
                <div className="ai-ed-fill">
                  <CodeEditor
                    value={code}
                    onChange={onChangeCode}
                    onCursorLineChange={setCursorLine}
                    language={codeLang}
                    withGutter
                    activeLine={cursorLine}
                    minHeight={220}
                    placeholder="Write or paste long Python, LangChain, LangGraph, or JS code here (scrolls inside desktop height)..."
                    zoom={codeZoom}
                    onChangeZoom={setCodeZoom}
                  />
                </div>
              ) : (
                <div
                  ref={cviewRef}
                  className="cv2 ai-cv-fill"
                  style={{
                    fontSize: `${Math.round(13 * codeZoom)}px`,
                    lineHeight: `${Math.round(21 * codeZoom)}px`,
                  }}
                >
                  {codeLines.map((lineText, idx) => {
                    const ln = idx + 1;
                    const on = currentStep && ln >= currentStep.l[0] && ln <= currentStep.l[1];
                    return (
                      <div
                        key={ln}
                        className={`cl ${on ? 'on' : currentStep ? 'dim' : ''}`}
                        onClick={() => {
                          const target = steps.findIndex((s) => ln >= s.l[0] && ln <= s.l[1]);
                          if (target >= 0) {
                            setPlaying(false);
                            setFi(target);
                          }
                        }}
                      >
                        <b>{ln}</b>
                        <span dangerouslySetInnerHTML={{ __html: hl(lineText, codeLang) || ' ' }} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <LiveExplainStrip liveInfo={liveInfo} />
          </div>

          <div className="card ai-panel-card">
            <div className="ch">
              Animated Code Explanation ({LANG_NAMES[explainLang]})
              <span className="sp" />
              <span>{steps.length ? `step ${safeFi + 1} of ${steps.length}` : ''}</span>
            </div>

            {steps.length > 0 && (
              <div className="ai-step-flow">
                {steps.map((s, i) => (
                  <button
                    key={i}
                    className={`ai-step-pill ${i < safeFi ? 'done' : i === safeFi ? 'act' : ''}`}
                    onClick={() => {
                      setPlaying(false);
                      setFi(i);
                    }}
                  >
                    <span className="ai-step-num">{i < safeFi ? <CheckIcon size={10} /> : i + 1}</span>
                    <span>{s.t}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="ai-stage-scroll">
              {statusMsg && <p className="note">{statusMsg}</p>}
              {!steps.length && !statusMsg && (
                <div className="fi">
                  <p style={{ marginTop: 0 }}>
                    Click <b>Execute</b> on the left panel to animate the explanation stage-by-stage, or switch to <b>Check Your Code</b> to check &amp; visualize with your API key.
                  </p>
                </div>
              )}
              {currentStep && (
                <div key={`ai-st-${safeFi}-${explainLang}`} className="ai-anim-stage fi">
                  <div className="ai-flow-strip">
                    <span className="chip read" dangerouslySetInnerHTML={{ __html: `In: ${currentStep.i || '—'}` }} />
                    <span className="ar">➜</span>
                    <span className="chip op">{currentStep.t}</span>
                    <span className="ar">➜</span>
                    <span className="chip store" dangerouslySetInnerHTML={{ __html: `Out: ${currentStep.o || '—'}` }} />
                    <span className="sp" />
                    {currentStep.l && (
                      <span className="badge cy">
                        {currentStep.l[1] > currentStep.l[0]
                          ? `Lines ${currentStep.l[0]}–${currentStep.l[1]}`
                          : `Line ${currentStep.l[0]}`}
                      </span>
                    )}
                  </div>

                  <div className="ai-nar-box">
                    <InfoIcon size={16} />
                    <div>
                      <TypewriterText text={currentStep.w || ''} />
                    </div>
                  </div>

                  {currentStep.d && currentStep.d.length > 0 && (
                    <div className="ai-lines-list">
                      {currentStep.d.map((x, idx) => {
                        const rawLine = x.code !== undefined ? x.code : codeLines[x.n - 1] || '';
                        return (
                          <div
                            key={idx}
                            className="ai-line-card"
                            style={{ animationDelay: `${0.06 + idx * 0.05}s` }}
                          >
                            <span className="ai-line-no">L{x.n}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div
                                className="lc"
                                dangerouslySetInnerHTML={{ __html: hl(rawLine, codeLang) }}
                              />
                              <div className="ai-line-why">{x.w}</div>
                              {x.e && <div className="ai-line-ex">Example: {x.e}</div>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {studioOutput && (
                <div className="ai-output-card">
                  <div className="ai-output-head">
                    <TerminalIcon size={12} /> Output
                  </div>
                  <pre>{studioOutput}</pre>
                </div>
              )}
            </div>

            <div className="ctl">
              <button onClick={() => { setPlaying(false); setFi((c) => Math.max(0, c - 1)); }}>
                <StepBackIcon size={13} /> Back
              </button>
              <button
                className="p"
                onClick={() => {
                  if (!steps.length) {
                    runExecuteStudio(code, explainLang);
                    return;
                  }
                  if (playing) setPlaying(false);
                  else {
                    if (safeFi >= steps.length - 1) setFi(0);
                    setPlaying(true);
                  }
                }}
              >
                {playing ? <><PauseIcon size={13} /> Pause</> : <><PlayIcon size={13} /> Play all</>}
              </button>
              <button onClick={() => { setPlaying(false); setFi((c) => Math.min(steps.length - 1, c + 1)); }}>
                Next <StepForwardIcon size={13} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INTERFACE 2: SEPARATE CHECK YOUR CODE WORKSPACE (Paste Code + Give API Key + Start High-Level Animated Visualization + Output) */}
      {aiTab === 'check' && (
        <div className="ai-check-shell">
          <ApiKeyVault
            aiConfig={aiConfig}
            onChangeAiConfig={onChangeAiConfig}
            hasKey={hasKey}
            onKeyChanged={onKeyChanged}
            vaultMsg={vaultMsg}
            onClearVaultMsg={() => setVaultMsg('')}
            isOpen
            errorInfo={errorInfo}
            onRetryAi={startCheckYourCode}
          />

          <div className="agrid">
            <div className="card ai-panel-card">
              <div className="ch">
                Paste Code to Check
                <span className="sp" />
                <CodeZoomControls zoom={codeZoom} onChangeZoom={setCodeZoom} />
                <button
                  onClick={() => {
                    setCheckPlaying(false);
                    setCheckViewMode('edit');
                  }}
                  className={checkViewMode === 'edit' ? 'p' : ''}
                >
                  <EditIcon size={12} /> Edit
                </button>
                <button
                  className="p"
                  onClick={startCheckYourCode}
                  disabled={busy}
                  title="Check your code & start high-level animated explanation with your API key"
                >
                  <SparkIcon size={12} /> {busy ? 'Checking…' : 'Execute & Explain'}
                </button>
              </div>

              <div className="ai-code-scroll">
                {checkViewMode === 'edit' ? (
                  <div className="ai-ed-fill">
                    <CodeEditor
                      value={checkCode}
                      onChange={setCheckCode}
                      onCursorLineChange={setCheckCursorLine}
                      language={checkCodeLang}
                      withGutter
                      activeLine={checkCursorLine}
                      minHeight={200}
                      placeholder="Paste any long code here, enter your Gemini / OpenRouter API key above, and click Execute & Explain..."
                      zoom={codeZoom}
                      onChangeZoom={setCodeZoom}
                    />
                  </div>
                ) : (
                  <div
                    ref={checkViewRef}
                    className="cv2 ai-cv-fill"
                    style={{
                      fontSize: `${Math.round(13 * codeZoom)}px`,
                      lineHeight: `${Math.round(21 * codeZoom)}px`,
                    }}
                  >
                    {checkCodeLines.map((lineText, idx) => {
                      const ln = idx + 1;
                      const on = currentCheckStep && ln >= currentCheckStep.l[0] && ln <= currentCheckStep.l[1];
                      return (
                        <div
                          key={ln}
                          className={`cl ${on ? 'on' : currentCheckStep ? 'dim' : ''}`}
                          onClick={() => {
                            const target = checkSteps.findIndex((s) => ln >= s.l[0] && ln <= s.l[1]);
                            if (target >= 0) {
                              setCheckPlaying(false);
                              setCheckFi(target);
                            }
                          }}
                        >
                          <b>{ln}</b>
                          <span dangerouslySetInnerHTML={{ __html: hl(lineText, checkCodeLang) || ' ' }} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <LiveExplainStrip liveInfo={checkLiveInfo} />
            </div>

            <div className="card ai-panel-card">
              <div className="ch">
                High-Level Animated Visualization &amp; Output ({LANG_NAMES[explainLang]})
                <span className="sp" />
                <span>{checkSteps.length ? `stage ${safeCheckFi + 1} of ${checkSteps.length}` : ''}</span>
              </div>

              {pipeState.some(Boolean) && (
                <div className="lrow" style={{ padding: '6px 12px', borderBottom: '1px solid var(--ln)' }}>
                  {PIPELINE_STAGES.map((p, i) => (
                    <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {i > 0 && <span className="ca">→</span>}
                      <span className={`pp ${pipeState[i] || ''}`}>
                        {i + 1}. {p}
                      </span>
                    </span>
                  ))}
                </div>
              )}

              <div className="ai-stage-scroll">
                {!checkSteps.length ? (
                  <div className="fi">
                    <p style={{ marginTop: 0 }}>
                      Paste your code on the left, enter &amp; encrypt your Gemini or OpenRouter API key above, and press <b>Execute &amp; Explain</b> to generate a high-level animated architecture visualization and inspect the output.
                    </p>
                  </div>
                ) : (
                  <div className="ai-anim-stage fi">
                    {/* High-Level Interactive Architecture Node Graph */}
                    <div className="ai-hl-graph">
                      {checkSteps.map((s, idx) => (
                        <span key={idx} className="ai-hl-item">
                          {idx > 0 && (
                            <span className={`ai-hl-wire ${idx <= safeCheckFi ? 'flow' : ''}`} />
                          )}
                          <button
                            className={`ai-hl-node ${idx < safeCheckFi ? 'done' : idx === safeCheckFi ? 'act' : ''}`}
                            onClick={() => {
                              setCheckPlaying(false);
                              setCheckFi(idx);
                            }}
                          >
                            <span className="ai-hl-idx">{idx + 1}</span>
                            <span>{s.t}</span>
                          </button>
                        </span>
                      ))}
                    </div>

                    {currentCheckStep && (
                      <div key={`chk-${safeCheckFi}`} className="ai-anim-stage fi">
                        <div className="ai-flow-strip">
                          <span className="chip read" dangerouslySetInnerHTML={{ __html: `In: ${currentCheckStep.i || '—'}` }} />
                          <span className="ar">➜</span>
                          <span className="chip op">{currentCheckStep.t}</span>
                          <span className="ar">➜</span>
                          <span className="chip store" dangerouslySetInnerHTML={{ __html: `Out: ${currentCheckStep.o || '—'}` }} />
                        </div>

                        <div className="ai-nar-box">
                          <InfoIcon size={16} />
                          <div>
                            <TypewriterText text={currentCheckStep.w || ''} />
                          </div>
                        </div>

                        {currentCheckStep.d && currentCheckStep.d.length > 0 && (
                          <div className="ai-lines-list">
                            {currentCheckStep.d.map((x, idx) => {
                              const rawLine = x.code !== undefined ? x.code : checkCodeLines[x.n - 1] || '';
                              return (
                                <div key={idx} className="ai-line-card">
                                  <span className="ai-line-no">L{x.n}</span>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div
                                      className="lc"
                                      dangerouslySetInnerHTML={{ __html: hl(rawLine, checkCodeLang) }}
                                    />
                                    <div className="ai-line-why">{x.w}</div>
                                    {x.e && <div className="ai-line-ex">Example: {x.e}</div>}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {(checkVerdict || checkOutput) && (
                      <div className="ai-output-card">
                        <div className="ai-output-head">
                          <TerminalIcon size={12} /> Code Check Verdict &amp; Output
                        </div>
                        {checkVerdict && <div className="ai-verdict">{checkVerdict}</div>}
                        {checkOutput && <pre>{checkOutput}</pre>}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="ctl">
                <button onClick={() => { setCheckPlaying(false); setCheckFi((c) => Math.max(0, c - 1)); }}>
                  <StepBackIcon size={13} /> Back
                </button>
                <button
                  className="p"
                  onClick={() => {
                    if (!checkSteps.length) {
                      startCheckYourCode();
                      return;
                    }
                    if (checkPlaying) setCheckPlaying(false);
                    else {
                      if (safeCheckFi >= checkSteps.length - 1) setCheckFi(0);
                      setCheckPlaying(true);
                    }
                  }}
                >
                  {checkPlaying ? <><PauseIcon size={13} /> Pause</> : <><PlayIcon size={13} /> Play all</>}
                </button>
                <button onClick={() => { setCheckPlaying(false); setCheckFi((c) => Math.min(checkSteps.length - 1, c + 1)); }}>
                  Next <StepForwardIcon size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
