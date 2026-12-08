const SQL_START_RE = /^\s*(?:--[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*(?:select\b[\s\S]*\bfrom\b|select\s+\*|select\s+distinct\b|select\s+[\w.'"`*]+(?:\s*,\s*[\w.'"`*]+)*\s*;?\s*$|insert\s+into\b|update\s+\w+\s+set\b|delete\s+from\b|create\s+table\b|drop\s+table\b|alter\s+table\b|with\s+[a-z_]\w*\s+as\s*\()/i;
const HTML_RE = /^\s*(?:<!doctype\s+html|<html|<head|<body|<div|<section|<button|<form|<table|<style|<h[1-6]|<p\b|<ul\b)/i;
const JSX_RE = /(?:React\.useState|ReactDOM\.createRoot|\buseState\s*\(|\buseEffect\s*\(|return\s*\(\s*<[\w>])/;
const CSS_RE = /^\s*(?:@media|:root|[.#]?[a-zA-Z][\w-]*)\s*\{[^}]*(?:display|color|background|padding|margin|font|border|grid|flex)\s*:/m;
const AI_RE = /(?:StateGraph|ChatPromptTemplate|PromptTemplate|RecursiveCharacterTextSplitter|ChatOpenAI|ChatAnthropic|ChatGoogleGenerativeAI|StrOutputParser|OpenAIEmbeddings|FAISS|Chroma|MemorySaver|langgraph|langchain|torch\.nn|transformers\b|np\.triu\()/;

const PY_HINT_RE = /(?:^\s*def\s+\w+\s*\([^)]*\)\s*:|^\s*class\s+\w+.*:|^\s*elif\b|\bprint\s*\(|\bfor\s+\w+(?:\s*,\s*\w+)*\s+in\s+)/m;
const JS_HINT_RE = /(?:\bfunction\s+\w*\s*\([^)]*\)\s*\{|\b(?:const|let|var)\s+\w+\s*=|\bconsole\.log\s*\(|=>\s*\{)/;

const DSA_MATCH = [
  ['bubble', /bubble/i, 'Bubble sort'],
  ['selection', /selection/i, 'Selection sort'],
  ['insertion', /insertion/i, 'Insertion sort'],
  ['merge', /merge.?sort/i, 'Merge sort'],
  ['quick', /quick.?sort/i, 'Quick sort'],
  ['binary', /binary\s*search/i, 'Binary search'],
  ['dijkstra', /dijkstra/i, 'Dijkstra'],
  ['bfs', /\bbfs\b|breadth.?first/i, 'Breadth-first search'],
  ['dfs', /\bdfs\b|depth.?first/i, 'Depth-first search'],
  ['heap', /min.?heap|heappush|priority.?queue|\bheap\b/i, 'Min-heap'],
  ['bst', /\bbst\b|binary\s*search\s*tree/i, 'Binary search tree'],
  ['trie', /\btrie\b|prefix\s*tree/i, 'Trie'],
  ['list', /linked\s*list|reverse.*head/i, 'Linked list'],
  ['stack', /\bstack\b|lifo/i, 'Stack'],
  ['queue', /\bqueue\b|fifo/i, 'Queue'],
  ['kadane', /kadane|max\s*subarray/i, "Kadane's max subarray"],
  ['window', /sliding\s*window|max_window/i, 'Sliding window'],
  ['lcs', /\blcs\b|longest\s*common/i, 'LCS (2D DP)'],
  ['nqueens', /n.?queens|4.?queens|backtrack/i, 'N-Queens backtracking'],
];

export function detectCodeTarget(code, currentLab, currentSubLang = '') {
  const s = String(code || '').trim();
  if (!s) return null;

  const isSql = SQL_START_RE.test(s) && !PY_HINT_RE.test(s) && !JS_HINT_RE.test(s);
  const isJsx = JSX_RE.test(s);
  const isHtml = HTML_RE.test(s) && /<\/?[a-z][\s\S]*>/i.test(s);
  const isCss = CSS_RE.test(s) && !JS_HINT_RE.test(s) && !PY_HINT_RE.test(s);
  const isAi = AI_RE.test(s);
  const isPy = PY_HINT_RE.test(s);
  const isJs = JS_HINT_RE.test(s) && !isJsx;

  if (isSql && currentLab !== 'sql') {
    return {
      targetLab: 'sql',
      iconKind: 'sql',
      title: 'SQL query detected — use SQL Lab',
      message:
        'This input is an SQL query. Trace Lab executes Python and JavaScript line-by-line, whereas SQL Lab runs queries against relational tables with animated FROM → JOIN → WHERE → GROUP BY → SELECT explanations.',
      buttonText: 'Open & Run in SQL Lab →',
    };
  }

  if ((isHtml || isCss || isJsx) && currentLab !== 'frontend') {
    return {
      targetLab: 'frontend',
      targetMode: isJsx ? 'react' : 'plain',
      targetTab: isJsx ? 'jsx' : isCss ? 'css' : 'html',
      iconKind: 'frontend',
      title: isJsx ? 'React JSX detected — use Frontend Lab' : isCss ? 'CSS stylesheet detected — use Frontend Lab' : 'HTML markup detected — use Frontend Lab',
      message:
        'This is frontend UI code. Open it in Frontend Lab to see a live responsive preview, DOM tree, console, and animated render pipeline.',
      buttonText: 'Open in Frontend Lab →',
    };
  }

  if (isAi && currentLab !== 'ai') {
    return {
      targetLab: 'ai',
      iconKind: 'ai',
      title: 'AI / LangChain / ML pipeline detected — use AI Labs',
      message:
        'This code uses AI/ML libraries (LangChain, LangGraph, NumPy, or PyTorch) that are explained conceptually in AI Labs with animated architecture flow.',
      buttonText: 'Explain in AI Labs →',
    };
  }

  if (currentLab === 'trace') {
    if (currentSubLang === 'Python' && isJs && !isPy) {
      return {
        targetLab: 'trace',
        targetSubLang: 'JavaScript',
        iconKind: 'bolt',
        title: 'JavaScript code detected',
        message: 'Trace Lab is currently set to Python, but your code uses JavaScript syntax.',
        buttonText: 'Switch to JavaScript Tracer →',
      };
    }
    if (currentSubLang === 'JavaScript' && isPy && !isJs) {
      return {
        targetLab: 'trace',
        targetSubLang: 'Python',
        iconKind: 'code',
        title: 'Python code detected',
        message: 'Trace Lab is currently set to JavaScript, but your code uses Python syntax.',
        buttonText: 'Switch to Python Tracer →',
      };
    }
    return null;
  }

  if (currentLab === 'sql') {
    if (isPy || isJs) {
      return {
        targetLab: 'trace',
        targetSubLang: isPy ? 'Python' : 'JavaScript',
        iconKind: 'code',
        title: `${isPy ? 'Python' : 'JavaScript'} code detected — use Trace Lab`,
        message:
          'SQL Lab runs SQL statements (SELECT, INSERT, UPDATE, DELETE, CREATE TABLE). Use Trace Lab to watch imperative variables and loops execute step-by-step.',
        buttonText: `Open in Trace Lab (${isPy ? 'Python' : 'JS'}) →`,
      };
    }
  }

  if (currentLab === 'frontend') {
    if (isPy) {
      return {
        targetLab: 'trace',
        targetSubLang: 'Python',
        iconKind: 'code',
        title: 'Python code detected — use Trace Lab',
        message: 'Frontend Lab runs HTML, CSS, JavaScript, and React JSX. Use Trace Lab to trace Python code.',
        buttonText: 'Open in Trace Lab →',
      };
    }
    return null;
  }

  if (currentLab === 'dsa') {
    const matchedDsa = DSA_MATCH.find(([, re]) => re.test(s));
    if (matchedDsa) {
      return {
        targetLab: 'dsa',
        targetAlgo: matchedDsa[0],
        iconKind: 'dsa',
        title: `Matched visualization: ${matchedDsa[2]}`,
        message: `You can animate ${matchedDsa[2]} visually right here in DSA Lab.`,
        buttonText: `Load ${matchedDsa[2]} Animation →`,
      };
    }
    if (isPy || isJs) {
      return {
        targetLab: 'trace',
        targetSubLang: isPy ? 'Python' : 'JavaScript',
        iconKind: 'code',
        title: 'Runnable algorithm code detected',
        message: 'Execute this code line-by-line in Trace Lab to inspect every variable frame.',
        buttonText: 'Run in Trace Lab →',
      };
    }
  }

  if (currentLab === 'ai') {
    if ((isPy || isJs) && !isAi && s.split('\n').length <= 50) {
      return {
        targetLab: 'trace',
        targetSubLang: isPy ? 'Python' : 'JavaScript',
        iconKind: 'code',
        title: 'Executable algorithm detected',
        message: 'Run this code live in Trace Lab to inspect stack frames and variable values at every step.',
        buttonText: `Run Live in Trace Lab (${isPy ? 'Python' : 'JS'}) →`,
      };
    }
  }

  return null;
}
