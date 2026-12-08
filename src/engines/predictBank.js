import { traceJs } from './jsTracer.js';
import { pyTrace } from './pythonTracer.js';

const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// Curated static Predict Output puzzles (Python & JavaScript) across Easy, Medium, Hard
export const CURATED_PREDICT_PUZZLES = [
  // -------- EASY (Python) --------
  {
    id: 'py-e-01',
    lang: 'Python',
    diff: 'Easy',
    topic: 'Variables',
    code: 'a = 4\nb = a * 3\nprint(b - 2)',
  },
  {
    id: 'py-e-02',
    lang: 'Python',
    diff: 'Easy',
    topic: 'Loops',
    code: 'x = 1\nfor i in range(3):\n    x = x * 2\nprint(x)',
  },
  {
    id: 'py-e-03',
    lang: 'Python',
    diff: 'Easy',
    topic: 'Functions',
    code: 'def f(n):\n    return n + 1\nprint(f(f(5)))',
  },
  {
    id: 'py-e-04',
    lang: 'Python',
    diff: 'Easy',
    topic: 'Lists',
    code: 'nums = [1, 2, 3]\nnums[1] = nums[0] + nums[2]\nprint(nums)',
  },
  {
    id: 'py-e-05',
    lang: 'Python',
    diff: 'Easy',
    topic: 'Conditionals',
    code: 't = 0\ni = 0\nwhile i < 5:\n    i = i + 1\n    if i % 2 == 0:\n        t = t + i\nprint(t)',
  },
  {
    id: 'py-e-06',
    lang: 'Python',
    diff: 'Easy',
    topic: 'String Slice',
    code: 's = "tracelab"\nprint(s[1:5] + s[-2:])',
  },
  {
    id: 'py-e-07',
    lang: 'Python',
    diff: 'Easy',
    topic: 'Tuple Swap',
    code: 'a, b = 7, 12\na, b = b, a + b\nprint(a, b)',
  },
  {
    id: 'py-e-08',
    lang: 'Python',
    diff: 'Easy',
    topic: 'Floor Div & Mod',
    code: 'n = 27\nprint(n // 4, n % 4)',
  },
  {
    id: 'py-e-09',
    lang: 'Python',
    diff: 'Easy',
    topic: 'List Append & Pop',
    code: 'q = [10, 20]\nq.append(30)\nv = q.pop()\nprint(v, len(q))',
  },
  {
    id: 'py-e-10',
    lang: 'Python',
    diff: 'Easy',
    topic: 'Negative Index',
    code: 'arr = [3, 6, 9, 12, 15]\nprint(arr[-1] - arr[-4])',
  },

  // -------- MEDIUM (Python) --------
  {
    id: 'py-m-01',
    lang: 'Python',
    diff: 'Medium',
    topic: 'List Aliasing',
    code: 'a = [1, 2, 3]\nb = a\nc = a[:]\nb[0] = 99\nprint(a[0], c[0])',
  },
  {
    id: 'py-m-02',
    lang: 'Python',
    diff: 'Medium',
    topic: 'Nested Loop Break',
    code: 'tot = 0\nfor i in range(1, 5):\n    for j in range(1, 5):\n        if j == i:\n            break\n        tot += j\nprint(tot)',
  },
  {
    id: 'py-m-03',
    lang: 'Python',
    diff: 'Medium',
    topic: 'Dict Frequency',
    code: 'counts = {}\nfor ch in "abacab":\n    counts[ch] = counts.get(ch, 0) + 1\nprint(counts["a"], counts.get("z", 0))',
  },
  {
    id: 'py-m-04',
    lang: 'Python',
    diff: 'Medium',
    topic: 'Recursion',
    code: 'def calc(n):\n    if n <= 1:\n        return 1\n    return n + calc(n - 2)\nprint(calc(6))',
  },
  {
    id: 'py-m-05',
    lang: 'Python',
    diff: 'Medium',
    topic: 'Comprehension',
    code: 'vals = [x * x for x in range(1, 7) if x % 2 == 1]\nprint(sum(vals))',
  },
  {
    id: 'py-m-06',
    lang: 'Python',
    diff: 'Medium',
    topic: 'Bitwise Ops',
    code: 'a = 5\nb = 3\nprint((a ^ b) << 1)',
  },
  {
    id: 'py-m-07',
    lang: 'Python',
    diff: 'Medium',
    topic: 'Enumerate',
    code: 'res = 0\nfor idx, val in enumerate([4, 1, 7]):\n    res += idx * val\nprint(res)',
  },
  {
    id: 'py-m-08',
    lang: 'Python',
    diff: 'Medium',
    topic: 'Set Operations',
    code: 'a = {1, 2, 3, 4}\nb = {3, 4, 5}\nprint(sorted(a & b), len(a | b))',
  },
  {
    id: 'py-m-09',
    lang: 'Python',
    diff: 'Medium',
    topic: 'Tuple Unpack Loop',
    code: 'pairs = [(1, 4), (2, 3), (5, 1)]\nbest = 0\nfor x, y in pairs:\n    best = max(best, x * y)\nprint(best)',
  },
  {
    id: 'py-m-10',
    lang: 'Python',
    diff: 'Medium',
    topic: 'Stack Simulation',
    code: 'st = []\nfor x in [2, 5, 1, 8]:\n    while st and st[-1] < x:\n        st.pop()\n    st.append(x)\nprint(st)',
  },

  // -------- HARD (Python) --------
  {
    id: 'py-h-01',
    lang: 'Python',
    diff: 'Hard',
    topic: '2D Matrix Independence',
    code: 'g = [[0 for _ in range(3)] for _ in range(3)]\nfor i in range(3):\n    g[i][i] = i + 1\ng[0][2] = 9\nprint(sum(g[0]), g[1][2])',
  },
  {
    id: 'py-h-02',
    lang: 'Python',
    diff: 'Hard',
    topic: 'Pre & Post Recursion',
    code: 'out = []\ndef walk(n):\n    if n == 0:\n        return\n    out.append(n)\n    walk(n - 1)\n    out.append(-n)\nwalk(3)\nprint(out)',
  },
  {
    id: 'py-h-03',
    lang: 'Python',
    diff: 'Hard',
    topic: 'Closure State',
    code: 'def make_acc(start):\n    total = [start]\n    def add(v):\n        total[0] += v\n        return total[0]\n    return add\nfn = make_acc(10)\nfn(4)\nprint(fn(6))',
  },
  {
    id: 'py-h-04',
    lang: 'Python',
    diff: 'Hard',
    topic: 'DP Coin Ways',
    code: 'dp = [0] * 6\ndp[0] = 1\nfor c in [1, 2, 5]:\n    for x in range(c, 6):\n        dp[x] += dp[x - c]\nprint(dp[5])',
  },
  {
    id: 'py-h-05',
    lang: 'Python',
    diff: 'Hard',
    topic: 'Lambda Key Sort',
    code: 'words = ["pear", "fig", "apple", "bat"]\ns = sorted(words, key=lambda w: (len(w), w))\nprint(s[0], s[-1])',
  },
  {
    id: 'py-h-06',
    lang: 'Python',
    diff: 'Hard',
    topic: 'Sliding Window Deque',
    code: 'nums = [4, 2, 7, 1, 5]\nbest = 0\nfor i in range(len(nums) - 2):\n    w = max(nums[i:i + 3])\n    best += w\nprint(best)',
  },
  {
    id: 'py-h-07',
    lang: 'Python',
    diff: 'Hard',
    topic: 'Kadane Trace',
    code: 'arr = [-3, 4, -1, 5, -6, 2]\ncur = best = arr[0]\nfor x in arr[1:]:\n    cur = max(x, cur + x)\n    best = max(best, cur)\nprint(cur, best)',
  },
  {
    id: 'py-h-08',
    lang: 'Python',
    diff: 'Hard',
    topic: 'Try / Finally Flow',
    code: 'res = []\ndef f(k):\n    try:\n        if k == 0:\n            return 10 // k\n        res.append(k)\n    except ZeroDivisionError:\n        res.append(-1)\n    finally:\n        res.append(99)\nf(0)\nprint(res)',
  },
  {
    id: 'py-h-09',
    lang: 'Python',
    diff: 'Hard',
    topic: 'Binary Search Trace',
    code: 'a = [2, 5, 8, 12, 16, 23]\nlo, hi = 0, len(a) - 1\nmids = []\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    mids.append(a[mid])\n    if a[mid] == 16: break\n    if a[mid] < 16: lo = mid + 1\n    else: hi = mid - 1\nprint(mids)',
  },
  {
    id: 'py-h-10',
    lang: 'Python',
    diff: 'Hard',
    topic: 'Monotonic Stack Pop Count',
    code: 'st = []\npops = 0\nfor x in [6, 3, 4, 8, 2]:\n    while st and st[-1] <= x:\n        st.pop()\n        pops += 1\n    st.append(x)\nprint(pops, st)',
  },

  // -------- JAVASCRIPT PUZZLES (Easy / Medium / Hard) --------
  {
    id: 'js-e-01',
    lang: 'JavaScript',
    diff: 'Easy',
    topic: 'Array Sum',
    code: 'const arr = [2, 4, 6, 8];\nlet total = 0;\nfor (let i = 0; i < arr.length; i += 2) {\n  total += arr[i];\n}\nconsole.log(total);',
  },
  {
    id: 'js-e-02',
    lang: 'JavaScript',
    diff: 'Easy',
    topic: 'String Slice',
    code: 'const s = "javascript";\nconsole.log(s.slice(0, 4).toUpperCase());',
  },
  {
    id: 'js-e-03',
    lang: 'JavaScript',
    diff: 'Easy',
    topic: 'Loop Multiply',
    code: 'let r = 1;\nfor (let i = 1; i <= 4; i++) r *= i;\nconsole.log(r);',
  },
  {
    id: 'js-e-04',
    lang: 'JavaScript',
    diff: 'Easy',
    topic: 'Ternary Operator',
    code: 'const n = 15;\nconst tag = n % 3 === 0 ? (n % 5 === 0 ? "FB" : "F") : "X";\nconsole.log(tag);',
  },
  {
    id: 'js-m-01',
    lang: 'JavaScript',
    diff: 'Medium',
    topic: 'Reference vs Copy',
    code: 'const a = [10, 20, 30];\nconst b = a;\nconst c = a.slice();\nb[1] = 77;\nconsole.log(a[1], c[1]);',
  },
  {
    id: 'js-m-02',
    lang: 'JavaScript',
    diff: 'Medium',
    topic: 'Recursion',
    code: 'function tri(n) {\n  if (n <= 1) return n;\n  return n + tri(n - 2);\n}\nconsole.log(tri(7));',
  },
  {
    id: 'js-m-03',
    lang: 'JavaScript',
    diff: 'Medium',
    topic: 'Map Count',
    code: 'const m = {};\nfor (const ch of "banana") m[ch] = (m[ch] || 0) + 1;\nconsole.log(m.a, m.n);',
  },
  {
    id: 'js-m-04',
    lang: 'JavaScript',
    diff: 'Medium',
    topic: 'Stack Filter',
    code: 'const st = [];\nfor (const x of [3, 1, 5, 2]) {\n  while (st.length && st[st.length - 1] < x) st.pop();\n  st.push(x);\n}\nconsole.log(st.join("-"));',
  },
  {
    id: 'js-h-01',
    lang: 'JavaScript',
    diff: 'Hard',
    topic: 'Closures',
    code: 'function counter(seed) {\n  let cur = seed;\n  return (d) => { cur += d; return cur; };\n}\nconst next = counter(5);\nnext(3);\nconsole.log(next(7));',
  },
  {
    id: 'js-h-02',
    lang: 'JavaScript',
    diff: 'Hard',
    topic: 'Kadane Running Max',
    code: 'const nums = [-2, 5, -1, 4, -8, 3];\nlet cur = nums[0], best = nums[0];\nfor (let i = 1; i < nums.length; i++) {\n  cur = Math.max(nums[i], cur + nums[i]);\n  best = Math.max(best, cur);\n}\nconsole.log(cur, best);',
  },
  {
    id: 'js-h-03',
    lang: 'JavaScript',
    diff: 'Hard',
    topic: 'Binary Search Trace',
    code: 'const a = [3, 6, 9, 12, 15, 18];\nlet lo = 0, hi = a.length - 1, picks = [];\nwhile (lo <= hi) {\n  const m = Math.floor((lo + hi) / 2);\n  picks.push(a[m]);\n  if (a[m] === 15) break;\n  if (a[m] < 15) lo = m + 1; else hi = m - 1;\n}\nconsole.log(picks.join(","));',
  },
  {
    id: 'js-h-04',
    lang: 'JavaScript',
    diff: 'Hard',
    topic: 'DP Stairs Ways',
    code: 'const dp = [1, 1];\nfor (let i = 2; i <= 6; i++) dp[i] = dp[i - 1] + dp[i - 2];\nconsole.log(dp[6]);',
  },
];

// Dynamic parameterized puzzle generators so "More (+6 New)" keeps producing unseen fresh puzzles
const DYNAMIC_GENERATORS = [
  // Python Easy
  {
    lang: 'Python',
    diff: 'Easy',
    topic: 'Loop Accumulator',
    mk() {
      const a = R(2, 9);
      const b = R(4, 12);
      const step = R(2, 4);
      const start = R(1, 5);
      return {
        sig: `py-dyn-loop-${a}-${b}-${step}-${start}`,
        code: `total = ${a}\nfor i in range(${start}, ${start + b}, ${step}):\n    total += i\nprint(total)`,
      };
    },
  },
  {
    lang: 'Python',
    diff: 'Easy',
    topic: 'List Indexing',
    mk() {
      const nums = Array.from({ length: 5 }, () => R(2, 18));
      const idxA = R(0, 2);
      const idxB = R(3, 4);
      const mult = R(2, 5);
      return {
        sig: `py-dyn-list-${nums.join('_')}-${idxA}-${idxB}-${mult}`,
        code: `arr = [${nums.join(', ')}]\narr[${idxA}] = arr[${idxB}] * ${mult}\nprint(arr[${idxA}] + arr[1])`,
      };
    },
  },
  {
    lang: 'Python',
    diff: 'Easy',
    topic: 'While Division',
    mk() {
      const val = R(25, 190);
      const div = R(2, 5);
      return {
        sig: `py-dyn-wdiv-${val}-${div}`,
        code: `n = ${val}\ncnt = 0\nwhile n >= ${div}:\n    n //= ${div}\n    cnt += 1\nprint(n, cnt)`,
      };
    },
  },
  // Python Medium
  {
    lang: 'Python',
    diff: 'Medium',
    topic: 'Conditional Loop & Continue',
    mk() {
      const lim = R(6, 12);
      const skip = R(2, 4);
      const mult = R(2, 3);
      return {
        sig: `py-dyn-cont-${lim}-${skip}-${mult}`,
        code: `s = 0\nfor i in range(1, ${lim}):\n    if i % ${skip} == 0:\n        continue\n    s += i * ${mult}\nprint(s)`,
      };
    },
  },
  {
    lang: 'Python',
    diff: 'Medium',
    topic: 'Recursion Trace',
    mk() {
      const n = R(4, 7);
      const base = R(2, 5);
      const dec = R(1, 2);
      return {
        sig: `py-dyn-rec-${n}-${base}-${dec}`,
        code: `def g(k):\n    if k <= 1:\n        return ${base}\n    return k + g(k - ${dec})\nprint(g(${n}))`,
      };
    },
  },
  {
    lang: 'Python',
    diff: 'Medium',
    topic: 'Tuple & Slice',
    mk() {
      const nums = Array.from({ length: 6 }, () => R(1, 15));
      const cut = R(1, 3);
      return {
        sig: `py-dyn-slice-${nums.join('_')}-${cut}`,
        code: `xs = [${nums.join(', ')}]\na = xs[:${cut}]\nb = xs[-${cut}:]\nprint(sum(b) - sum(a))`,
      };
    },
  },
  // Python Hard
  {
    lang: 'Python',
    diff: 'Hard',
    topic: 'DP Array',
    mk() {
      const arr = Array.from({ length: 5 }, () => R(2, 14));
      return {
        sig: `py-dyn-dp-${arr.join('_')}`,
        code: `vals = [${arr.join(', ')}]\np2, p1 = 0, 0\nfor v in vals:\n    cur = max(p1, p2 + v)\n    p2, p1 = p1, cur\nprint(p1)`,
      };
    },
  },
  {
    lang: 'Python',
    diff: 'Hard',
    topic: 'Monotonic Stack',
    mk() {
      const arr = Array.from({ length: 6 }, () => R(1, 12));
      return {
        sig: `py-dyn-stk-${arr.join('_')}`,
        code: `st = []\nfor x in [${arr.join(', ')}]:\n    while st and st[-1] > x:\n        st.pop()\n    st.append(x)\nprint(st)`,
      };
    },
  },
  {
    lang: 'Python',
    diff: 'Hard',
    topic: 'Closure Counter',
    mk() {
      const init = R(3, 15);
      const a = R(2, 7);
      const b = R(4, 11);
      return {
        sig: `py-dyn-clos-${init}-${a}-${b}`,
        code: `def mk(v):\n    box = [v]\n    def step(d):\n        box[0] = box[0] * 2 - d\n        return box[0]\n    return step\nf = mk(${init})\nf(${a})\nprint(f(${b}))`,
      };
    },
  },
  // JavaScript Easy / Medium / Hard
  {
    lang: 'JavaScript',
    diff: 'Easy',
    topic: 'Loop Sum',
    mk() {
      const a = R(2, 8);
      const limit = R(5, 11);
      return {
        sig: `js-dyn-loop-${a}-${limit}`,
        code: `let s = ${a};\nfor (let i = 1; i < ${limit}; i += 2) s += i;\nconsole.log(s);`,
      };
    },
  },
  {
    lang: 'JavaScript',
    diff: 'Medium',
    topic: 'Array Transform',
    mk() {
      const nums = Array.from({ length: 5 }, () => R(2, 12));
      const thresh = R(4, 9);
      return {
        sig: `js-dyn-arr-${nums.join('_')}-${thresh}`,
        code: `const a = [${nums.join(', ')}];\nlet out = 0;\nfor (const x of a) if (x > ${thresh}) out += x;\nconsole.log(out);`,
      };
    },
  },
  {
    lang: 'JavaScript',
    diff: 'Hard',
    topic: 'DP Kadane Variant',
    mk() {
      const nums = Array.from({ length: 5 }, () => R(-6, 12));
      return {
        sig: `js-dyn-dp-${nums.join('_')}`,
        code: `const a = [${nums.join(', ')}];\nlet cur = a[0], best = a[0];\nfor (let i = 1; i < a.length; i++) {\n  cur = Math.max(a[i], cur + a[i]);\n  best = Math.max(best, cur);\n}\nconsole.log(best);`,
      };
    },
  },
];

export function evaluatePredictExpected(code, lang = 'Python') {
  if (lang === 'JavaScript') {
    const res = traceJs(code);
    if (res.err) return { err: res.err.msg, expected: '' };
    const out = res.steps.length ? String(res.steps[res.steps.length - 1].out || '').trim() : '';
    return { err: null, expected: out };
  }
  const res = pyTrace(code);
  if (res.err) return { err: res.err.msg, expected: '' };
  const out = res.steps.length ? String(res.steps[res.steps.length - 1].out || '').trim() : '';
  return { err: null, expected: out };
}

export function pickPredictBatch({
  lang = 'Python',
  difficulty = 'all',
  seenIds = [],
  count = 6,
} = {}) {
  const targetLang = lang === 'JavaScript' ? 'JavaScript' : 'Python';
  const diffNorm = String(difficulty || 'all').toLowerCase();
  const seen = new Set(seenIds);

  const curatedPool = CURATED_PREDICT_PUZZLES.filter((p) => {
    if (p.lang !== targetLang) return false;
    if (seen.has(p.id)) return false;
    if (diffNorm !== 'all' && p.diff.toLowerCase() !== diffNorm) return false;
    return true;
  });

  const picked = [];

  if (diffNorm === 'all') {
    // Try balanced Easy / Medium / Hard spread first
    const byDiff = {
      Easy: curatedPool.filter((p) => p.diff === 'Easy').sort(() => Math.random() - 0.5),
      Medium: curatedPool.filter((p) => p.diff === 'Medium').sort(() => Math.random() - 0.5),
      Hard: curatedPool.filter((p) => p.diff === 'Hard').sort(() => Math.random() - 0.5),
    };
    const perBucket = Math.ceil(count / 3);
    for (let r = 0; r < perBucket && picked.length < count; r++) {
      for (const d of ['Easy', 'Medium', 'Hard']) {
        if (byDiff[d][r] && picked.length < count) {
          const item = byDiff[d][r];
          const ev = evaluatePredictExpected(item.code, targetLang);
          if (!ev.err && ev.expected !== '') {
            seen.add(item.id);
            picked.push({ ...item, expected: ev.expected });
          }
        }
      }
    }
  } else {
    const shuffled = [...curatedPool].sort(() => Math.random() - 0.5);
    for (const item of shuffled) {
      if (picked.length >= count) break;
      const ev = evaluatePredictExpected(item.code, targetLang);
      if (!ev.err && ev.expected !== '') {
        seen.add(item.id);
        picked.push({ ...item, expected: ev.expected });
      }
    }
  }

  // Top up any remaining slots with fresh unseen dynamic puzzles across Easy/Medium/Hard
  const genPool = DYNAMIC_GENERATORS.filter(
    (g) => g.lang === targetLang && (diffNorm === 'all' || g.diff.toLowerCase() === diffNorm)
  );
  let attempts = 0;
  const diffsCycle = ['Easy', 'Medium', 'Hard'];
  while (picked.length < count && genPool.length > 0 && attempts < 120) {
    attempts++;
    const wantDiff = diffNorm === 'all' ? diffsCycle[picked.length % 3] : null;
    const subPool = wantDiff ? genPool.filter((g) => g.diff === wantDiff) : genPool;
    const srcPool = subPool.length ? subPool : genPool;
    const gen = srcPool[attempts % srcPool.length];
    const variant = gen.mk();
    if (seen.has(variant.sig) || picked.some((p) => p.id === variant.sig)) continue;
    const ev = evaluatePredictExpected(variant.code, targetLang);
    if (ev.err || ev.expected === '') continue;
    seen.add(variant.sig);
    picked.push({
      id: variant.sig,
      lang: targetLang,
      diff: gen.diff,
      topic: gen.topic,
      code: variant.code,
      expected: ev.expected,
      isGenerated: true,
    });
  }

  return {
    items: picked,
    nextSeen: [...seen].slice(-2500),
    curatedTotal: CURATED_PREDICT_PUZZLES.filter((p) => p.lang === targetLang).length,
  };
}
