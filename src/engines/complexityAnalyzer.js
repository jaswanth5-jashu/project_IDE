const HALF = /\/=\s*2|\/\/=\s*2|>>=\s*1|>>\s*1|\/\/\s*2\b|\/\s*2\b|\bmid\b|\*=\s*2|<<=?\s*1/;
const LOOP_RE = /^\s*(?:}\s*)?(for|foreach|while|do|loop|repeat)\b/;
const SORT_RE = /\.sort\(|\bsorted\(|Arrays\.sort|Collections\.sort|std::sort|\.stable_sort|\bsort\(/;

const cmpC = (a, b) =>
  a.exp || b.exp
    ? (a.exp || 0) - (b.exp || 0)
    : a.fact || b.fact
      ? (a.fact ? 1 : 0) - (b.fact ? 1 : 0)
      : a.n !== b.n
        ? a.n - b.n
        : a.l - b.l;

function fmtC(c) {
  if (c.custom) return c.custom;
  if (c.fact) return 'O(n!)';
  if (c.exp) return `O(${c.exp}^n)`;
  if (!c.n && !c.l) return 'O(1)';
  return (
    'O(' +
    [
      c.n ? (c.n === 1 ? 'n' : 'n^' + c.n) : '',
      c.l ? (c.l === 1 ? 'log n' : '(log n)^' + c.l) : '',
    ]
      .filter(Boolean)
      .join(' ') +
    ')'
  );
}

function guessLang(code) {
  if (/^\s*(select|insert|update|delete|create|with)\b[\s\S]*(from|into|set|table|as)\b/im.test(code)) return 'SQL';
  if (/^\s*<!doctype|<html|<div|<style/im.test(code)) return 'HTML / CSS';
  if (/#include|std::|cout/.test(code)) return 'C / C++';
  if (/System\.out|public\s+(static|class)|\bString\[\]/.test(code)) return 'Java';
  if (/console\.log|=>|\b(let|const)\b|\bfunction\b/.test(code)) return 'JavaScript / TypeScript';
  if (/\bfunc\s|:=/.test(code)) return 'Go';
  if (/\bdef\s+\w+\s*\(|\bimport\s+\w+|:\s*$/m.test(code)) return 'Python';
  return 'Generic';
}

function braceDelta(line) {
  const cleaned = line.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '');
  let d = 0;
  for (const ch of cleaned) {
    if (ch === '{') d++;
    else if (ch === '}') d--;
  }
  return d;
}

export function analyzeCode(code) {
  const src = String(code || '');
  const lang = guessLang(src);

  if (lang === 'SQL' || lang === 'HTML / CSS') {
    const msg = `${lang} code is declarative rather than an algorithmic loop program; open it in ${lang === 'SQL' ? 'SQL Lab' : 'Frontend Lab'}.`;
    return {
      lang,
      t: 'N/A',
      s: 'N/A',
      why: [msg],
      spaceWhy: [],
      nonAlgo: true,
    };
  }

  const lines = src.replace(/\t/g, '    ').split('\n');
  const txt = lines.map((s) => s.replace(/\/\/.*$|#.*$/, ''));
  const ind = (s) => s.match(/^ */)[0].length;
  const usesBraces = /[{}]/.test(src) && lang !== 'Python';

  const body = (i) => {
    if (usesBraces && txt[i].includes('{')) {
      let d = braceDelta(txt[i]);
      let j = i + 1;
      while (j < lines.length && d > 0) {
        d += braceDelta(txt[j]);
        j++;
      }
      return j;
    }
    let j = i + 1;
    while (j < lines.length && (!txt[j].trim() || ind(lines[j]) > ind(lines[i]))) j++;
    return j;
  };

  const why = [];
  const st = [];
  const D = [];
  let T = { n: 0, l: 0 };
  let Tl = 0;
  let bDepth = 0;

  lines.forEach((ln, i) => {
    const t = txt[i];
    if (!t.trim()) {
      D[i] = { n: 0, l: 0 };
      return;
    }
    const ig = ind(ln);
    const scopeKey = usesBraces ? bDepth : ig;
    while (st.length && st[st.length - 1].scope >= scopeKey) st.pop();

    const isL = LOOP_RE.test(t);
    if (isL) {
      const bEnd = body(i);
      const b = txt.slice(i + 1, bEnd).join('\n');
      const w = /\bwhile\b/.test(t);
      const cst =
        (/range\(\s*\d+\s*\)|[<>]=?\s*\d+\s*;|\bin\s*\[/.test(t) &&
          !/length|len\(|size\(/.test(t));
      const lg =
        !cst &&
        (/\*=|\/=|<<|>>|\/\s*2\b|\*\s*2\b/.test(t) || (w && HALF.test(b)));
      const guard = /\bnot in\b|\bseen\b|\bvisited\b/.test(b);
      const am = w && /\bin\b/.test(t) && st.some((x) => x.guard);
      st.push({ scope: scopeKey, cst: cst || am, lg, guard });
    }

    const ex =
      (!isL && /\[[^\]]*\bfor\b[^\]]*\bin\b/.test(t) ? 1 : 0) +
      (t.match(/\.(map|forEach|filter|reduce|flatMap)\(|\.stream\(\)/g) || []).length;

    let n = st.filter((x) => !x.cst && !x.lg).length + ex;
    let l = st.filter((x) => x.lg).length;

    if (SORT_RE.test(t)) {
      n++;
      l++;
      why.push(`Line ${i + 1}: sorting costs n log n${st.length ? ' per enclosing loop pass' : ''}.`);
    }
    if (!SORT_RE.test(t) && !/^\s*def\b/.test(t)) {
      if (/\bn(largest|smallest)\(/.test(t)) {
        n++;
        l++;
      } else if (
        /\b(Counter|set|list|tuple|dict)\(\s*[A-Za-z_]|\b(sum|min|max)\(\s*[A-Za-z_]\w*\s*\)|\.join\(|\bheapify\(/.test(
          t
        )
      ) {
        n++;
      }
    }

    D[i] = { n, l };
    if (cmpC(D[i], T) > 0) {
      T = { n, l };
      Tl = i + 1;
    }
    if (usesBraces) bDepth = Math.max(0, bDepth + braceDelta(t));
  });

  // Check functions & recursion
  const fns = [];
  lines.forEach((ln, i) => {
    const t = txt[i];
    const m =
      t.match(/\b(?:def|function|func|fn|fun)\s+(\w+)/) ||
      (!/^\s*(return|else|new)\b/.test(t) &&
        t.match(
          /^\s*(?:(?:public|private|protected|static|final|async|inline)\s+)*[\w:<>\[\],*&]+\s+\**(\w+)\s*\([^;]*\)\s*(?:const\s*)?(?:\{|$)/
        ));
    if (m && !/^(if|for|while|switch|return|else|catch|new)$/.test(m[1])) {
      const prevLines = lines.slice(Math.max(0, i - 3), i).join('\n');
      const hasCacheDecorator = /@(?:functools\.)?(?:lru_cache|cache)\b/.test(prevLines);
      fns.push({ n: m[1], i, e: body(i), cached: hasCacheDecorator });
    }
  });

  let Rc = null;
  let stk = null;
  const hasGlobalMemo = /\bmemo\b|\bcache\b/.test(src) && /\bif\b[\s\S]*\bin\s+(?:memo|cache)\b/.test(src);

  for (const f of fns) {
    const bLines = txt.slice(f.i + 1, f.e);
    const b = bLines.join('\n');
    const callRe = new RegExp('\\b' + f.n + '\\s*\\(([^)]*)\\)', 'g');
    const calls = [...b.matchAll(callRe)];
    const k = calls.length;
    if (!k) continue;

    const half = HALF.test(b);
    const args = calls.map((c) => c[1]).join(' ');
    const memoized = f.cached || hasGlobalMemo || /\bmemo\b|\bdp\b/.test(b) && /\bin\s+(?:memo|dp)\b/.test(b);

    let d = { n: 0, l: 0 };
    let callInLoop = false;
    for (let j = f.i + 1; j < f.e; j++) {
      if (D[j] && cmpC(D[j], d) > 0) d = D[j];
      if (D[j] && D[j].n >= 1 && new RegExp('\\b' + f.n + '\\s*\\(').test(txt[j])) {
        callInLoop = true;
      }
    }

    let r;
    let w;
    let sk;
    if (memoized) {
      const twoD = /memo\s*\[\s*\(|dp\s*\[[^\]]+\]\s*\[/.test(b) || calls.some((c) => c[1].includes(','));
      r = twoD ? { n: 2, l: 0 } : { n: 1, l: 0 };
      w = `uses memoization/caching so each subproblem computes once → ${twoD ? 'O(n²) / O(m·n)' : 'O(n)'}`;
      sk = { n: 1, l: 0 };
    } else if (callInLoop && !half) {
      r = { n: 0, l: 0, fact: true };
      w = `recurses inside a loop (backtracking / branching over choices) → exponential / factorial O(n!) worst case`;
      sk = { n: 1, l: 0 };
    } else if (half && k === 1) {
      r = d.n ? { n: d.n, l: d.l } : { n: 0, l: 1 };
      w = 'halves the problem on every call';
      sk = { n: 0, l: 1 };
    } else if (half) {
      r = d.n === 0 ? { n: 1, l: 0 } : d.n === 1 ? { n: 1, l: d.l + 1 } : { n: d.n, l: d.l };
      w = `splits the problem in half and recurses ${k}×`;
      sk = { n: 0, l: 1 };
    } else if (k === 1) {
      r = { n: d.n + 1, l: d.l };
      w = 'recurses once on a smaller input (depth about n)';
      sk = { n: 1, l: 0 };
    } else if (d.n >= 1) {
      r = { n: d.n, l: d.l + (d.n === 1 ? 1 : 0) };
      w = `recurses ${k}× on partitions with a loop per call: n log n if balanced, n² if unbalanced`;
      sk = { n: 0, l: 1 };
    } else if (/\w\s*-\s*\d/.test(args)) {
      r = { n: 0, l: 0, exp: k };
      w = `calls itself ${k}× on n−1 / n−2 without memoization → exponential`;
      sk = { n: 1, l: 0 };
    } else {
      r = { n: 1, l: 0 };
      w = `recurses ${k}× into sub-parts, each visited once (tree/graph style) → linear in the number of nodes`;
      sk = { n: 1, l: 0 };
    }

    why.push(`Function ${f.n}() ${w}.`);
    if (!Rc || cmpC(r, Rc) > 0) Rc = r;
    if (!stk || cmpC(sk, stk) > 0) stk = sk;
  }

  // Space Complexity Analysis
  let S = { n: 0, l: 0 };
  const sw = [];
  const up = (c, w) => {
    sw.push(w);
    if (cmpC(c, S) > 0) S = c;
  };

  const empt = new Set();
  txt.forEach((t) => {
    const m = t.match(
      /^\s*([\w,\s]+?)\s*=\s*(.+)$/
    );
    if (m && /(\{\}|\[\]|set\(\)|dict\(\)|defaultdict|OrderedDict|Counter|deque|new\s+Set|new\s+Map)/.test(m[2])) {
      m[1].split(',').forEach((nm) => {
        const clean = nm.trim();
        if (/^\w+$/.test(clean)) empt.add(clean);
      });
    }
  });

  lines.forEach((ln, i) => {
    const t = txt[i];
    const d = D[i] || { n: 0, l: 0 };
    if (
      /new\s+\w+(<[^>]*>)?\s*(\[[^\]]+\]\s*){2,}|\[\s*\[[^\]]*\]\s*\*|\[\s*\[[^\]]*\bfor\b[^\]]*\]\s*\bfor\b|make\(\[\]\[\]|vector<vector|Array\.from\([^)]*Array\(/.test(
        t
      )
    ) {
      up({ n: 2, l: 0 }, `Line ${i + 1} builds a 2-D table → n² (or m·n) storage.`);
    } else if (
      /new\s+\w+(<[^>]*>)?\s*\[\s*[a-zA-Z_][^\]]*\]|\]\s*\*\s*[\w(]|\bset\(\s*[A-Za-z_]|\bCounter\(|\bdict\(\s*[A-Za-z_]|\btuple\(\s*[A-Za-z_]|[\[{][^\]}]*\bfor\b[^\]}]*\bin\b|\blist\(|\bsorted\(|\.copy\(\)|[A-Za-z_)\]]\s*\[[^\]\n:]*:[^\]\n]*\]|\.slice\(|Arrays\.copyOf|make\(\[\]|\.toArray|\.split\(/.test(
        t
      )
    ) {
      up({ n: 1, l: 0 }, `Line ${i + 1} allocates storage proportional to the input → n.`);
    }
    if (d.n && /\.(append|add|push|put|push_back|offer|insert|extend|setdefault|update)\(/.test(t)) {
      up({ n: Math.min(d.n, 2), l: 0 }, `Line ${i + 1} adds to a collection inside a loop → grows up to ${d.n >= 2 ? 'n²' : 'n'}.`);
    }
  });

  lines.forEach((ln, i) => {
    const t = txt[i];
    const d = D[i] || { n: 0, l: 0 };
    if (
      d.n &&
      empt.size &&
      [...empt].some((nm) => new RegExp('\\b' + nm + '\\s*\\[[^\\]]+\\]\\s*=(?!=)').test(t))
    ) {
      up({ n: Math.min(d.n, 2), l: 0 }, `Line ${i + 1} stores into a dynamic collection inside a loop.`);
    }
  });

  if (stk) up(stk, `Recursion keeps about ${stk.l ? 'log n' : 'n'} stack frames alive at once.`);
  if (T.n || T.l) {
    why.unshift(
      `Deepest loop nesting near line ${Tl}: ${T.n} linear loop(s)${T.l ? ` + ${T.l} halving loop(s)` : ''}.`
    );
  }

  // Domain-specific graph/heap recognizers
  const isDijkstra =
    (/(heappush|heappop)/.test(src) || (/PriorityQueue|priority_queue/.test(src) && /\.(poll|pop|top|add|push)\(/.test(src))) &&
    T.n >= 2;
  const isGraphBfsDfs =
    !isDijkstra &&
    T.n >= 2 &&
    /\bwhile\s+(?:q|queue|stack|st|dq)\b|\bwhile\s+!?\s*(?:q|queue|stack|st)\.isEmpty/.test(src) &&
    /\b(?:seen|visited|vis)\b/.test(src) &&
    /\b(?:popleft|pop|poll|shift)\(/.test(src);

  let Tf = Rc && cmpC(Rc, T) > 0 ? Rc : T;
  let timeStr = fmtC(Tf);
  let spaceStr = fmtC(S);

  if (isDijkstra) {
    const hasSorted = SORT_RE.test(src);
    timeStr = hasSorted ? 'O((V + E) log V)' : 'O((V + E) log V)';
    spaceStr = 'O(V + E)';
    why.unshift('Heap-driven graph traversal (Dijkstra style): each edge triggers at most one heap push/pop costing log V.');
  } else if (isGraphBfsDfs) {
    const hasSort = SORT_RE.test(src);
    timeStr = hasSort ? 'O(V + E log V)' : 'O(V + E)';
    spaceStr = 'O(V)';
    why.unshift('Graph BFS/DFS with visited guard: each vertex enters the queue/stack once and each edge is inspected once.');
    sw.unshift('Visited set and queue/stack hold at most O(V) vertices.');
  }

  return {
    lang,
    t: timeStr,
    s: spaceStr,
    why: why.length ? why : ['No loops, recursion, or heavy allocations found → constant work O(1).'],
    spaceWhy: sw,
    allReasons: [...why, ...sw],
  };
}

const TBL = [
  ['heap.?sort', 'O(n log n)', 'O(1)'],
  ['binary search tree|\\bbst\\b', 'Search/insert/delete O(log n) balanced, O(n) skewed', 'O(n)'],
  ['avl|red.?black|balanced tree', 'Search/insert/delete O(log n)', 'O(n)'],
  ['merge.?sort', 'O(n log n) in all cases', 'O(n)'],
  ['quick.?sort', 'O(n log n) average, O(n²) worst', 'O(log n) stack'],
  ['bubble|selection|insertion', 'O(n²) (insertion sort best case O(n))', 'O(1)'],
  ['counting|radix|bucket', 'O(n + k) / O(d(n + k))', 'O(n + k)'],
  ['binary search', 'O(log n), needs sorted input', 'O(1)'],
  ['dijkstra', 'O((V + E) log V) with a heap', 'O(V)'],
  ['bellman', 'O(V · E)', 'O(V)'],
  ['floyd', 'O(V³)', 'O(V²)'],
  ['kruskal', 'O(E log E)', 'O(V)'],
  ['prim', 'O(E log V)', 'O(V)'],
  ['topological', 'O(V + E)', 'O(V)'],
  ['union.?find|disjoint', '≈ O(α(n)) per operation', 'O(n)'],
  ['bfs|dfs|breadth|depth.?first', 'O(V + E)', 'O(V)'],
  ['heap|priority queue', 'Insert/extract O(log n), peek O(1), build O(n)', 'O(n)'],
  ['trie', 'Insert/search O(L), L = word length', 'O(total characters)'],
  ['linked list', 'Access/search O(n), insert/delete at known node O(1)', 'O(n)'],
  ['stack|queue|deque', 'Push/pop/enqueue/dequeue O(1)', 'O(n)'],
  ['hash|dictionary|\\bset\\b', 'Insert/lookup/delete O(1) average, O(n) worst', 'O(n)'],
  ['two.?pointer|sliding window|kadane|prefix', 'O(n)', 'O(1) (prefix sums: O(n))'],
  ['knapsack', 'O(n · W)', 'O(n · W), or O(W) optimised'],
  ['lcs|longest common|edit distance', 'O(m · n)', 'O(m · n)'],
  ['fibonacci', 'Naive recursion O(2^n), DP/memo O(n)', 'O(n) memo, O(1) iterative'],
  ['queens|permutation|subset|backtrack', 'Exponential/factorial: permutations O(n! · n), subsets O(2^n · n)', 'O(n) recursion depth'],
  ['array', 'Access O(1), search O(n), insert/delete O(n)', 'O(n)'],
];

export function analyzeAny(input) {
  const t = String(input || '').trim();
  if (!t) return null;
  if (/[{};=()]|\n/.test(t)) {
    const r = analyzeCode(t);
    return { kind: 'code', ...r };
  }
  for (const [k, time, space] of TBL) {
    if (new RegExp(k, 'i').test(t)) {
      return {
        kind: 'lookup',
        query: t,
        t: time,
        s: space,
        allReasons: ['From reference complexity table (n = input size, V/E = vertices/edges).'],
      };
    }
  }
  return {
    kind: 'unknown',
    query: t,
    t: '—',
    s: '—',
    allReasons: ['Not in reference table. Paste actual code (Python, JS, Java, C++, Go) for static estimation.'],
  };
}
