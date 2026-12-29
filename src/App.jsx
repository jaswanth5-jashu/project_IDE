import { useCallback, useEffect, useState } from 'react';
import { AiLab } from './components/AiLab/AiLab.jsx';
import { DsaLab } from './components/DsaLab/DsaLab.jsx';
import { FrontendLab } from './components/FrontendLab/FrontendLab.jsx';
import { Header } from './components/Header.jsx';
import { SqlLab } from './components/SqlLab/SqlLab.jsx';
import { TraceLab } from './components/TraceLab/TraceLab.jsx';
import {
  AI_STARTER,
  FE_STARTER_CODE,
  SQL_STARTER,
  TRACE_EX_TEMPLATE,
  TRACE_STARTER,
} from './data/samples.js';
import { LVM, keyHas, keyWipe } from './engines/aiEngine.js';

export function App() {
  const [activeLab, setActiveLab] = useState('trace');
  const [theme, setTheme] = useState('dark');
  const [explainLang, setExplainLang] = useState('en');
  const [codeZoom, setCodeZoom] = useState(1);

  // Trace Lab state — always starts cleanly with Python / DSA with Python prompt
  const [traceLang, setTraceLang] = useState('Python');
  const [traceCode, setTraceCode] = useState(() => TRACE_STARTER('Python'));
  const [traceBadgeText, setTraceBadgeText] = useState('Actual execution · Python-subset tracer');
  const [aiTraceTrigger, setAiTraceTrigger] = useState(0);

  // SQL Lab state — clean SQL comment starter (no default query)
  const [sqlQuery, setSqlQuery] = useState(SQL_STARTER);
  const [sqlAutoRunTick, setSqlAutoRunTick] = useState(0);

  // Frontend Lab state — clean HTML/CSS/JS/JSX comment starters (no default app code)
  const [feState, setFeState] = useState(() => ({
    mode: 'connected',
    tab: 'jsx',
    code: { ...FE_STARTER_CODE },
  }));
  const [feAutoRunTick, setFeAutoRunTick] = useState(0);

  // AI Lab state — clean Python AI comment starter (no default script)
  const [aiCode, setAiCode] = useState(AI_STARTER);
  const [aiAutoExplainTick, setAiAutoExplainTick] = useState(0);
  const [aiConfig, setAiConfig] = useState({ provider: 'gemini', model: LVM.gemini[0] });
  const [hasKey, setHasKey] = useState(() => keyHas());

  // DSA Lab external jump
  const [dsaAlgoJump, setDsaAlgoJump] = useState(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const wipe = () => {
      keyWipe();
      setHasKey(false);
    };
    window.addEventListener('pagehide', wipe);
    return () => window.removeEventListener('pagehide', wipe);
  }, []);

  const handleChangeTraceLang = (nextLang) => {
    const prevStarter = TRACE_STARTER(traceLang).trim();
    const prevTemplate = TRACE_EX_TEMPLATE(traceLang).trim();
    const curTrim = String(traceCode || '').trim();
    if (!curTrim || curTrim === prevStarter || curTrim === prevTemplate) {
      setTraceCode(TRACE_STARTER(nextLang));
    }
    setTraceLang(nextLang);
  };

  const handleCrossNavigate = useCallback(
    (suggestion, codeToTransfer) => {
      if (!suggestion) return;
      const text = String(codeToTransfer || '').trim();

      if (suggestion.targetLab === 'sql') {
        setSqlQuery(text);
        setActiveLab('sql');
        setSqlAutoRunTick((t) => t + 1);
        return;
      }

      if (suggestion.targetLab === 'frontend') {
        const nextTab = suggestion.targetTab || 'jsx';
        setFeState((prev) => ({
          mode: 'connected',
          tab: nextTab,
          code: { ...prev.code, [nextTab]: text },
        }));
        setActiveLab('frontend');
        setFeAutoRunTick((t) => t + 1);
        return;
      }

      if (suggestion.targetLab === 'ai') {
        setAiCode(text);
        setActiveLab('ai');
        setAiAutoExplainTick((t) => t + 1);
        return;
      }

      if (suggestion.targetLab === 'trace') {
        if (suggestion.targetSubLang) setTraceLang(suggestion.targetSubLang);
        setTraceCode(text);
        setActiveLab('trace');
        return;
      }

      if (suggestion.targetLab === 'dsa' && suggestion.targetAlgo) {
        setDsaAlgoJump(suggestion.targetAlgo);
        setActiveLab('dsa');
      }
    },
    []
  );

  return (
    <div className="app-shell">
      <Header
        activeLab={activeLab}
        onSelectLab={setActiveLab}
        traceLang={traceLang}
        onChangeTraceLang={handleChangeTraceLang}
        explainLang={explainLang}
        onChangeExplainLang={setExplainLang}
        hasAiKey={hasKey}
        onRemoveKey={() => {
          keyWipe();
          setHasKey(false);
        }}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        theme={theme}
        onTraceWithAi={() => setAiTraceTrigger((n) => n + 1)}
        traceBadgeText={traceBadgeText}
      />

      {activeLab === 'trace' && (
        <TraceLab
          code={traceCode}
          onChangeCode={setTraceCode}
          traceLang={traceLang}
          onChangeTraceLang={setTraceLang}
          explainLang={explainLang}
          aiConfig={aiConfig}
          hasKey={hasKey}
          onCrossNavigate={handleCrossNavigate}
          aiTraceTrigger={aiTraceTrigger}
          onBadgeChange={setTraceBadgeText}
          codeZoom={codeZoom}
          onChangeCodeZoom={setCodeZoom}
        />
      )}

      {activeLab === 'sql' && (
        <SqlLab
          query={sqlQuery}
          onChangeQuery={setSqlQuery}
          explainLang={explainLang}
          onCrossNavigate={handleCrossNavigate}
          autoRunTick={sqlAutoRunTick}
          codeZoom={codeZoom}
          onChangeCodeZoom={setCodeZoom}
        />
      )}

      {activeLab === 'frontend' && (
        <FrontendLab
          feState={feState}
          onChangeFeState={setFeState}
          explainLang={explainLang}
          onCrossNavigate={handleCrossNavigate}
          autoRunTick={feAutoRunTick}
          codeZoom={codeZoom}
          onChangeCodeZoom={setCodeZoom}
        />
      )}

      {activeLab === 'ai' && (
        <AiLab
          code={aiCode}
          onChangeCode={setAiCode}
          explainLang={explainLang}
          aiConfig={aiConfig}
          onChangeAiConfig={setAiConfig}
          hasKey={hasKey}
          onKeyChanged={setHasKey}
          onCrossNavigate={handleCrossNavigate}
          autoExplainTick={aiAutoExplainTick}
          codeZoom={codeZoom}
          onChangeCodeZoom={setCodeZoom}
        />
      )}

      {activeLab === 'dsa' && (
        <DsaLab
          explainLang={explainLang}
          aiConfig={aiConfig}
          onCrossNavigate={handleCrossNavigate}
          selectedAlgoExternal={dsaAlgoJump}
          codeZoom={codeZoom}
          onChangeCodeZoom={setCodeZoom}
        />
      )}
    </div>
  );
}
export default App;
