const W = (s) => new Set(s.split(' '));

export const escHtml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const CSTR = '"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'';
const CCOM = '\\/\\/.*|\\/\\*[\\s\\S]*?(?:\\*\\/|$)';
const NUM = '\\b(?:0x[\\da-fA-F]+|\\d[\\d_]*\\.?\\d*(?:[eE][+-]?\\d+)?)\\b|\\.\\d+\\b';

const JSK1 = W('const let var function class extends new typeof instanceof in of this null true false undefined void delete static public private protected super');
const JSK2 = W('if else for while do switch case break continue return try catch finally throw import export from default await async yield');
const CK1 = W('int long short double float boolean bool char byte void String string var val let fn func def auto struct enum interface class extends implements new this null nil true false True False static final const public private protected abstract package namespace using unsigned signed sizeof typeof in is as mut impl trait type object override virtual readonly lateinit fun');
const CK2 = W('if else for foreach while do switch case break continue return try catch finally throw throws import from default goto defer go select range match when with using yield await async lock');
const SQLK = W('select from where group by having order limit offset join inner left right full outer cross on as and or not in is null like between case when then else end distinct asc desc insert into values update set delete create table drop union all exists with over partition rows range unbounded preceding following current row primary key default references foreign unique index view if recursive');
const SQLF = W('count sum avg min max lag lead rank dense_rank row_number ntile first_value last_value nth_value percent_rank cume_dist upper lower length round coalesce ifnull nullif iif cast substr substring replace trim abs typeof date strftime');

const SPEC = {
  python: {
    com: '#.*',
    str: "(?:[rRbBuUfF]{0,2})(?:'''[\\s\\S]*?(?:'''|$)|\"\"\"[\\s\\S]*?(?:\"\"\"|$)|" + CSTR + ')',
    k1: W('def class lambda and or not in is None True False pass global nonlocal as'),
    k2: W('if elif else for while return break continue try except finally raise import from with yield assert del'),
    bi: W('print len range int float str list dict set tuple sum min max abs sorted enumerate zip map filter any all isinstance input open super round reversed repr bool type self cls lru_cache cache deque Counter defaultdict OrderedDict heapq'),
    ty: true,
  },
  javascript: {
    com: CCOM,
    str: '`(?:\\\\[\\s\\S]|[^`\\\\])*`|' + CSTR,
    k1: JSK1,
    k2: JSK2,
    bi: W('console document window Math JSON Object Array Promise Date setTimeout setInterval parseInt parseFloat require module exports'),
    ty: true,
  },
  jsx: {
    com: CCOM,
    str: '`(?:\\\\[\\s\\S]|[^`\\\\])*`|' + CSTR,
    k1: JSK1,
    k2: JSK2,
    bi: W('console document window Math JSON Object Array Promise React ReactDOM useState useEffect useMemo useRef useCallback'),
    ty: true,
    tag: true,
  },
  clike: {
    com: CCOM,
    str: CSTR,
    k1: CK1,
    k2: CK2,
    bi: W('System out println printf cout cin endl std Console WriteLine fmt Println Math String List Map Set ArrayList HashMap PriorityQueue Arrays Collections'),
    ty: true,
  },
  sql: {
    com: '--.*|\\/\\*[\\s\\S]*?(?:\\*\\/|$)',
    str: "'(?:''|[^'])*'",
    k1: SQLK,
    k2: new Set(),
    bi: SQLF,
    ci: true,
    ty: false,
  },
};

const ALIAS = {
  python: 'python',
  py: 'python',
  javascript: 'javascript',
  js: 'javascript',
  typescript: 'javascript',
  ts: 'javascript',
  jsx: 'jsx',
  react: 'jsx',
  sql: 'sql',
  java: 'clike',
  'c++': 'clike',
  cpp: 'clike',
  'c#': 'clike',
  csharp: 'clike',
  c: 'clike',
  go: 'clike',
  kotlin: 'clike',
  swift: 'clike',
  rust: 'clike',
  php: 'clike',
  ruby: 'python',
  html: 'html',
  css: 'css',
};

const rxCache = {};
const sp = (c, t) => (c ? `<span style="color:var(--${c})">${escHtml(t)}</span>` : escHtml(t));

function getRx(spec, key) {
  if (!rxCache[key]) {
    rxCache[key] = new RegExp(
      `(${spec.com})|(${spec.str})|(${NUM})|([A-Za-z_$][\\w$]*)|([\\s\\S])`,
      'g'
    );
  }
  return rxCache[key];
}

const FN_BUILTINS = /^(count|sum|avg|min|max|lag|lead|rank|dense_rank|row_number|upper|lower|length|round|coalesce|print|len|range|int|float|str|list|dict|set|tuple|abs|sorted|enumerate|zip|map|filter|any|all|isinstance|input|open|reversed|repr|bool|type|log|parseInt|parseFloat|setTimeout|setInterval|require|useState|useEffect|useMemo|useRef|useCallback)$/i;

function highlightGen(code, lang, spec) {
  const re = getRx(spec, lang);
  re.lastIndex = 0;
  let out = '';
  let m;
  while ((m = re.exec(code))) {
    if (m[0] === '') {
      re.lastIndex++;
      continue;
    }
    if (m[1]) out += sp('cm', m[1]);
    else if (m[2]) out += sp('st', m[2]);
    else if (m[3]) out += sp('nm', m[3]);
    else if (m[4]) {
      const w = m[4];
      const lw = spec.ci ? w.toLowerCase() : w;
      let c = null;
      if (spec.k2.has(lw)) c = 'k2';
      else if (spec.k1.has(lw)) c = 'k1';
      else if (spec.bi.has(lw)) c = FN_BUILTINS.test(w) || spec.ci ? 'fn' : 'ty';
      else {
        let k = re.lastIndex;
        while (code[k] === ' ') k++;
        if (code[k] === '(') c = 'fn';
        else if (spec.ty && /^[A-Z][a-z]/.test(w)) c = 'ty';
        else c = 'vr';
      }
      out += sp(c, w);
    } else {
      const ch = m[5];
      if (spec.tag && ch === '<') {
        const t = /^<\/?[A-Za-z][\w.]*/.exec(code.slice(m.index));
        if (t) {
          out += sp('k1', t[0]);
          re.lastIndex = m.index + t[0].length;
          continue;
        }
      }
      out += escHtml(ch);
    }
  }
  return out;
}

function highlightHtml(code) {
  let out = '';
  let i = 0;
  const re = /<!--[\s\S]*?(?:-->|$)|<\/?[A-Za-z][^>]*>?/g;
  let m;
  while ((m = re.exec(code))) {
    out += escHtml(code.slice(i, m.index));
    const t = m[0];
    if (t.startsWith('<!--')) {
      out += sp('cm', t);
    } else {
      const h = /^(<\/?)([A-Za-z][\w:-]*)([\s\S]*?)(\/?>?)$/.exec(t);
      out += escHtml(h[1]) + sp('k1', h[2]);
      out += h[3].replace(
        /([\w:@.-]+)(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'>]+)?|([\s\S])/g,
        (x, n, eq, v, o) =>
          n ? sp('vr', n) + escHtml(eq || '') + (v ? sp('st', v) : '') : escHtml(o)
      );
      out += escHtml(h[4]);
    }
    i = re.lastIndex;
  }
  return out + escHtml(code.slice(i));
}

function highlightCss(code) {
  let out = '';
  let depth = 0;
  const re = /(\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(@[\w-]+)|(#[\da-fA-F]{3,8}\b)|(-?\d*\.?\d+(?:px|em|rem|%|vh|vw|s|ms|deg|fr)?\b)|([A-Za-z_-][\w-]*)|([\s\S])/g;
  let m;
  while ((m = re.exec(code))) {
    if (m[1]) out += sp('cm', m[1]);
    else if (m[2]) out += sp('st', m[2]);
    else if (m[3]) out += sp('k2', m[3]);
    else if (m[4] || m[5]) out += sp('nm', m[4] || m[5]);
    else if (m[6]) {
      let k = re.lastIndex;
      while (code[k] === ' ') k++;
      out += sp(depth > 0 ? (code[k] === ':' ? 'vr' : 'k1') : 'fn', m[6]);
    } else {
      const c = m[7];
      if (c === '{') depth++;
      if (c === '}') depth = Math.max(0, depth - 1);
      out += escHtml(c);
    }
  }
  return out;
}

export function hl(code, lang = 'python') {
  const str = String(code ?? '');
  const k = ALIAS[String(lang).toLowerCase()] || 'python';
  if (k === 'html') return highlightHtml(str);
  if (k === 'css') return highlightCss(str);
  return highlightGen(str, k, SPEC[k]);
}

export function guessLang(code) {
  const c = String(code || '');
  if (/^\s*<!doctype|^\s*<(html|div|section|main|header|body|style|script|h1|form|table|ul)\b/im.test(c) && /<\/?[a-z][\s\S]*>/i.test(c)) {
    return 'html';
  }
  if (/^\s*(?:with\s+[\w]+\s+as\s*\(|select\b[\s\S]*\bfrom\b|select\s+\*|insert\s+into\b|update\s+\w+\s+set\b|delete\s+from\b|create\s+table\b|drop\s+table\b)/im.test(c)) {
    return 'sql';
  }
  if (/#include|std::|cout\s*<</.test(c)) return 'c++';
  if (/System\.out|public\s+(static|class)|\bString\[\]/.test(c)) return 'java';
  if (/console\.log|=>|\b(let|const)\b|\bfunction\b/.test(c)) return 'javascript';
  if (/\bfunc\s+\w+|:=/.test(c)) return 'go';
  if (/\bfn\s+\w+|let\s+mut\b/.test(c)) return 'rust';
  return 'python';
}
