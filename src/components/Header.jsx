import { LANG_NAMES } from '../engines/translators.js';
import {
  CodeIcon,
  DatabaseIcon,
  GraphIcon,
  KeyIcon,
  LayoutIcon,
  SparkIcon,
  ThemeIcon,
} from './Icons.jsx';

const LAB_BUTTONS = [
  { id: 'trace', label: 'Trace Lab', Icon: CodeIcon },
  { id: 'sql', label: 'SQL Lab', Icon: DatabaseIcon },
  { id: 'frontend', label: 'Frontend Lab', Icon: LayoutIcon },
  { id: 'ai', label: 'AI Labs', Icon: SparkIcon },
  { id: 'dsa', label: 'DSA Lab', Icon: GraphIcon },
];

export function Header({
  activeLab,
  onSelectLab,
  traceLang,
  onChangeTraceLang,
  explainLang,
  onChangeExplainLang,
  hasAiKey,
  onRemoveKey,
  onToggleTheme,
  theme,
  onTraceWithAi,
  traceBadgeText,
}) {
  return (
    <header className="tl-header">
      <span className="logo">
        TRACE<b>LAB</b>
      </span>
      <span className="badge">v2.0 React</span>
      <span className="badge cy" title="Execution mode for current Trace Lab language">
        {traceBadgeText}
      </span>
      <span className="sp" />

      {activeLab === 'trace' && (
        <>
          <select
            aria-label="Program language"
            title="Program language"
            value={traceLang}
            onChange={(e) => onChangeTraceLang(e.target.value)}
          >
            {[
              'Python', 'JavaScript', 'Java', 'C++', 'C#', 'Go',
              'TypeScript', 'Kotlin', 'Swift', 'Rust', 'Ruby', 'PHP', 'C',
            ].map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          {traceLang !== 'Python' && traceLang !== 'JavaScript' && (
            <button onClick={onTraceWithAi} title="Simulate this program with your AI key">
              <SparkIcon size={13} /> Trace with AI
            </button>
          )}
        </>
      )}

      <select
        aria-label="Explanation language"
        title="Explanation language across all labs"
        value={explainLang}
        onChange={(e) => onChangeExplainLang(e.target.value)}
      >
        {Object.entries(LANG_NAMES).map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </select>

      <div className="nav-pills">
        {LAB_BUTTONS.map(({ id, label, Icon }) => (
          <button
            key={id}
            className={activeLab === id ? 'active' : 'p'}
            onClick={() => onSelectLab(id)}
          >
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      {hasAiKey && (
        <button
          className="btn-danger-outline"
          onClick={onRemoveKey}
          title="Delete the saved API key from memory"
        >
          <KeyIcon size={13} /> Remove key
        </button>
      )}
      <button
        onClick={onToggleTheme}
        title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      >
        <ThemeIcon size={14} /> {theme === 'light' ? 'Dark' : 'Light'}
      </button>
    </header>
  );
}
