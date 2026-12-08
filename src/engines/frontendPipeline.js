import { transform } from 'sucrase';
import { explainCodeLive } from './liveExplainer.js';
import { translatePhrase } from './translators.js';

export function compileJsxToJs(jsxCode) {
  let cleaned = String(jsxCode || '');
  cleaned = cleaned.replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '');
  cleaned = cleaned.replace(/^\s*import\s+['"][^'"]+['"];?\s*$/gm, '');

  let rootName = null;
  const expDefaultFn = cleaned.match(/export\s+default\s+function\s+([A-Z]\w*)/);
  if (expDefaultFn) rootName = expDefaultFn[1];
  cleaned = cleaned.replace(/export\s+default\s+function\b/g, 'function');
  cleaned = cleaned.replace(/export\s+default\s+class\b/g, 'class');

  const expDefaultId = cleaned.match(/export\s+default\s+([A-Z]\w*)\s*;?/);
  if (expDefaultId && !rootName) rootName = expDefaultId[1];
  cleaned = cleaned.replace(/^\s*export\s+default\s+[A-Z]\w*\s*;?\s*$/gm, '');
  cleaned = cleaned.replace(/^\s*export\s+(?=(function|const|let|var|class)\b)/gm, '');

  if (!rootName) {
    if (/\b(?:function|const|let|var|class)\s+App\b/.test(cleaned)) {
      rootName = 'App';
    } else {
      const compMatch = cleaned.match(/(?:function|const|let|var|class)\s+([A-Z]\w*)/);
      if (compMatch) rootName = compMatch[1];
    }
  }

  const alreadyRenders = /(?:ReactDOM\.createRoot|createRoot|ReactDOM\.render)\s*\(/.test(cleaned);
  const tail =
    !alreadyRenders && rootName
      ? `\nReactDOM.createRoot(document.getElementById('root')).render(<${rootName} />);`
      : '';

  const result = transform(cleaned + tail, {
    transforms: ['jsx'],
    jsxPragma: 'React.createElement',
    jsxFragmentPragma: 'React.Fragment',
  });
  return result.code;
}

function buildLineCards(text, tab, explainLang) {
  const raw = String(text || '');
  if (!raw.trim()) return [];
  const subLang = tab === 'js' ? 'javascript' : tab;
  const lines = raw.split('\n');
  const cards = [];
  for (let i = 0; i < lines.length && cards.length < 18; i++) {
    const lineText = lines[i];
    if (!lineText.trim()) continue;
    const info = explainCodeLive(raw, i + 1, 'frontend', subLang, explainLang);
    cards.push({
      lineNo: i + 1,
      code: lineText,
      tag: info.tag,
      explain: info.summary,
    });
  }
  return cards;
}

function extractBraceBlock(lines, startLineIdx) {
  let depth = 0;
  let started = false;
  const picked = [];
  for (let i = startLineIdx; i < lines.length && picked.length < 18; i++) {
    const ln = lines[i];
    for (const ch of ln) {
      if (ch === '{') {
        depth++;
        started = true;
      } else if (ch === '}') {
        depth--;
      }
    }
    if (ln.trim()) picked.push({ lineNo: i + 1, code: ln.trim() });
    if (started && depth <= 0) break;
  }
  return picked;
}

function findFnLines(sourceText, fnName) {
  const lines = String(sourceText || '').split('\n');
  const escaped = fnName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const defRe = new RegExp(`(?:function\\s+${escaped}\\b|(?:const|let|var)\\s+${escaped}\\s*=|${escaped}\\s*\\([^)]*\\)\\s*\\{)`);
  const idx = lines.findIndex((ln) => defRe.test(ln));
  if (idx < 0) return [];
  return extractBraceBlock(lines, idx);
}

const BUILTIN_JS_OBJS = new Set(['console', 'Math', 'JSON', 'Object', 'Array', 'String', 'Number', 'Date', 'React', 'ReactDOM', 'document', 'window']);

function extractBraceExpr(str, openBraceIdx) {
  let depth = 0;
  for (let i = openBraceIdx; i < str.length; i++) {
    if (str[i] === '{') depth++;
    else if (str[i] === '}') {
      depth--;
      if (depth === 0) return { expr: str.slice(openBraceIdx + 1, i).trim(), endIdx: i };
    }
  }
  return { expr: str.slice(openBraceIdx + 1).trim(), endIdx: str.length - 1 };
}

export function extractInteractiveHandlers(code, explainLang = 'en') {
  const html = String(code.html || '');
  const js = String(code.js || '');
  const jsx = String(code.jsx || '');
  const handlers = [];
  const seenKeys = new Set();

  // 1. Scan React JSX onClick / onChange / onSubmit handlers
  if (jsx.trim()) {
    const jLines = jsx.split('\n');
    jLines.forEach((rawLn, idx) => {
      const attrM = rawLn.match(/\bon(Click|Change|Submit)\s*=\s*\{/);
      if (!attrM) return;

      const ev = attrM[1];
      const openIdx = attrM.index + attrM[0].length - 1;
      const { expr: handlerExpr } = extractBraceExpr(rawLn, openIdx);

      // Find enclosing opening tag on current or previous lines
      const lookBack = jLines.slice(Math.max(0, idx - 3), idx + 1).join(' ');
      const tagMatches = [...lookBack.matchAll(/<(button|input|form|a|select)\b/gi)];
      const tag = tagMatches.length ? tagMatches[tagMatches.length - 1][1].toLowerCase() : 'button';

      // Extract visible caption between >...< on current or adjacent line (ignoring => arrows)
      const sliceJoin = jLines.slice(idx, Math.min(jLines.length, idx + 4)).join(' ').replace(/=>/g, '  ');
      const capM = sliceJoin.match(/>([^<>{}]+)</) || lookBack.match(/placeholder\s*=\s*["']([^"']+)["']/);
      const caption = capM ? capM[1].trim() : '';
      const key = `jsx-${idx}-${handlerExpr.slice(0, 20)}`;
      if (seenKeys.has(key)) return;
      seenKeys.add(key);

      const execSteps = [];
      const isNamedRef = /^[A-Za-z_$][\w$]*$/.test(handlerExpr);

      if (isNamedRef) {
        const fnLines = findFnLines(jsx, handlerExpr);
        if (fnLines.length) {
          fnLines.forEach((fl) => {
            const info = explainCodeLive(jsx, fl.lineNo, 'frontend', 'jsx', explainLang);
            execSteps.push({ tab: 'App.jsx', lineNo: fl.lineNo, code: fl.code, tag: info.tag, explain: info.summary });

            // Trace ALL cross-file method calls into app.js (e.g., window.AppBridge.formatStamp(...))
            for (const bm of fl.code.matchAll(/([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)\s*\(/g)) {
              const objName = bm[1];
              const fnName = bm[2];
              if (BUILTIN_JS_OBJS.has(objName) || !js.trim()) continue;
              const targetJsFn = findFnLines(js, fnName);
              targetJsFn.forEach((jl) => {
                const jInfo = explainCodeLive(js, jl.lineNo, 'frontend', 'javascript', explainLang);
                execSteps.push({
                  tab: 'app.js',
                  lineNo: jl.lineNo,
                  code: jl.code,
                  tag: 'app.js Helper',
                  explain: jInfo.summary,
                });
              });
            }
          });
        }
      }

      if (!execSteps.length) {
        const info = explainCodeLive(jsx, idx + 1, 'frontend', 'jsx', explainLang);
        execSteps.push({
          tab: 'App.jsx',
          lineNo: idx + 1,
          code: handlerExpr.slice(0, 90),
          tag: `on${ev}`,
          explain: info.summary,
        });
      }

      handlers.push({
        id: key,
        tag,
        event: ev.toLowerCase(),
        textHint: caption || handlerExpr,
        label: caption ? `<${tag}> "${caption}"` : `<${tag} on${ev}={${handlerExpr.slice(0, 18)}}>`,
        triggerFile: 'App.jsx',
        triggerLineNo: idx + 1,
        triggerCode: rawLn.trim(),
        executedLines: execSteps,
        domEffect: translatePhrase(
          'Updates React state via setState -> re-renders Virtual DOM inside #root -> patches changed HTML nodes!',
          explainLang
        ),
      });
    });
  }

  // 2. Scan Vanilla JS addEventListener / .onclick in app.js
  if (js.trim()) {
    const jsLines = js.split('\n');
    jsLines.forEach((rawLn, idx) => {
      const evM = rawLn.match(/getElementById\(\s*['"]([^'"]+)['"]\s*\)\.addEventListener\(\s*['"](\w+)['"]\s*,\s*(.+?)\)\s*;?$/)
        || rawLn.match(/(\w+)\.(?:addEventListener\(\s*['"](\w+)['"]\s*,|on(click|input|change)\s*=)\s*(.+)/);
      if (!evM) return;

      const elemRef = evM[1];
      const ev = (evM[2] || evM[3] || 'click').toLowerCase();
      const bodyExpr = (evM[4] || evM[3] || rawLn).trim();

      // Match caption in index.html if ID exists
      const htmlCapM = html.match(new RegExp(`id\\s*=\\s*["']${elemRef}["'][^>]*>([^<]+)<`, 'i'));
      const caption = htmlCapM ? htmlCapM[1].trim() : `#${elemRef}`;
      const key = `js-${idx}-${elemRef}`;
      if (seenKeys.has(key)) return;
      seenKeys.add(key);

      const execSteps = [];
      const infoLine = explainCodeLive(js, idx + 1, 'frontend', 'javascript', explainLang);
      execSteps.push({
        tab: 'app.js',
        lineNo: idx + 1,
        code: rawLn.trim(),
        tag: infoLine.tag,
        explain: infoLine.summary,
      });

      // Check if listener invokes a helper function defined in app.js (e.g. update(1) or render())
      const callM = bodyExpr.match(/\b([A-Za-z_$][\w$]*)\s*\(/);
      if (callM && !['function', 'updateState'].includes(callM[1])) {
        const helperLines = findFnLines(js, callM[1]);
        helperLines.forEach((hlItem) => {
          const hInfo = explainCodeLive(js, hlItem.lineNo, 'frontend', 'javascript', explainLang);
          execSteps.push({
            tab: 'app.js',
            lineNo: hlItem.lineNo,
            code: hlItem.code,
            tag: `${callM[1]}()`,
            explain: hInfo.summary,
          });
        });
      }

      handlers.push({
        id: key,
        tag: 'button',
        idHint: elemRef,
        event: ev,
        textHint: caption,
        label: htmlCapM ? `#${elemRef} "${caption}"` : `${elemRef} (${ev})`,
        triggerFile: htmlCapM ? 'index.html' : 'app.js',
        triggerLineNo: idx + 1,
        triggerCode: rawLn.trim(),
        executedLines: execSteps,
        domEffect: translatePhrase(
          'Updates JavaScript variables -> mutates target DOM node (.textContent / .innerHTML) -> browser repaints immediately!',
          explainLang
        ),
      });
    });
  }

  return handlers;
}

export function buildFrontendPipelineSteps(mode, code, explainLang = 'en') {
  const html = String(code.html || '');
  const css = String(code.css || '');
  const js = String(code.js || '');
  const jsx = String(code.jsx || '');

  const tags = [...new Set([...html.matchAll(/<([a-zA-Z][\w-]*)/g)].map((m) => `<${m[1]}>`))].slice(0, 6);
  const selectors = [...css.matchAll(/([^{}@\n]+)\s*\{/g)].map((m) => m[1].trim()).filter(Boolean).slice(0, 5);
  const hooks = [...new Set([...jsx.matchAll(/\b(useState|useEffect|useMemo|useRef|useCallback)\s*\(/g)].map((m) => m[1]))];

  return [
    {
      t: '1. index.html',
      tab: 'html',
      editorLang: 'html',
      nodeTitle: 'index.html · DOM Structure',
      in: `${html.split('\n').length} line(s) · ${tags.join(' ') || '#root'}`,
      out: 'Builds live HTML shell + #root container',
      why: translatePhrase(
        `The browser parses index.html top-to-bottom into real DOM nodes (${tags.slice(0, 4).join(', ') || '#root'}) before CSS styling and JavaScript attach to them.`,
        explainLang
      ),
      lineCards: buildLineCards(html, 'html', explainLang),
    },
    {
      t: '2. styles.css',
      tab: 'css',
      editorLang: 'css',
      nodeTitle: 'styles.css · Layout & Paint',
      in: `${selectors.length} selector rule(s)`,
      out: 'Styles HTML & React elements visually',
      why: translatePhrase(
        `CSSOM parses ${selectors.length} rule(s) (${selectors.slice(0, 3).join(', ') || 'body'}) and applies colors, spacing, and flex/grid geometry across both HTML and React #root elements.`,
        explainLang
      ),
      lineCards: buildLineCards(css, 'css', explainLang),
    },
    {
      t: '3. app.js',
      tab: 'js',
      editorLang: 'javascript',
      nodeTitle: 'app.js · Shared JS & Events',
      in: `${js.trim() ? js.split('\n').length + ' line(s) of JS' : 'Optional helper script'}`,
      out: 'Registers helpers & browser event listeners',
      why: translatePhrase(
        js.trim()
          ? 'app.js executes once DOM nodes exist, exposing shared helpers (like window.AppBridge) and wiring click/input event listeners.'
          : 'app.js is ready for shared helper functions or vanilla DOM listeners.',
        explainLang
      ),
      lineCards: buildLineCards(js, 'js', explainLang),
    },
    {
      t: '4. App.jsx',
      tab: 'jsx',
      editorLang: 'jsx',
      nodeTitle: 'App.jsx · React VDOM & Updates',
      in: hooks.length ? `Hooks: ${hooks.join(', ')}` : 'React component JSX',
      out: 'Compiles JSX -> mounts #root -> diffs state updates',
      why: translatePhrase(
        `Sucrase compiles JSX tags into React.createElement() calls, mounts your component into #root, and re-renders only changed DOM nodes on user clicks.`,
        explainLang
      ),
      lineCards: buildLineCards(jsx, 'jsx', explainLang),
    },
  ];
}
