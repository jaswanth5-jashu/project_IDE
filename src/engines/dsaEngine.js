export const DSA_DB = {
  bubble: {
    n: 'Bubble sort',
    time: 'O(n²)',
    space: 'O(1)',
    cx: 'Time O(n²) · Space O(1)',
    use: 'Teaching tool; fine for tiny or nearly-sorted lists.',
    py: `def bubble(a):\n    for i in range(len(a) - 1):\n        for j in range(len(a) - 1 - i):\n            if a[j] > a[j + 1]:\n                a[j], a[j + 1] = a[j + 1], a[j]`,
    jv: `void bubble(int[] a) {\n  for (int i = 0; i < a.length - 1; i++)\n    for (int j = 0; j < a.length - 1 - i; j++)\n      if (a[j] > a[j + 1]) {\n        int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;\n      }\n}`,
  },
  selection: {
    n: 'Selection sort',
    time: 'O(n²)',
    space: 'O(1)',
    cx: 'Time O(n²) · Space O(1) · at most n−1 swaps',
    use: 'When writes are expensive and swaps must be minimal.',
    py: `def selection(a):\n    for i in range(len(a) - 1):\n        m = i\n        for j in range(i + 1, len(a)):\n            if a[j] < a[m]:\n                m = j\n        a[i], a[m] = a[m], a[i]`,
    jv: `void selection(int[] a) {\n  for (int i = 0; i < a.length - 1; i++) {\n    int m = i;\n    for (int j = i + 1; j < a.length; j++)\n      if (a[j] < a[m]) m = j;\n    int t = a[i]; a[i] = a[m]; a[m] = t;\n  }\n}`,
  },
  insertion: {
    n: 'Insertion sort',
    time: 'O(n²) · best O(n)',
    space: 'O(1)',
    cx: 'Time O(n²), O(n) if nearly sorted · Space O(1)',
    use: 'Sorting a hand of cards; small or nearly-sorted data.',
    py: `def insertion(a):\n    for i in range(1, len(a)):\n        key = a[i]\n        j = i - 1\n        while j >= 0 and a[j] > key:\n            a[j + 1] = a[j]\n            j -= 1\n        a[j + 1] = key`,
    jv: `void insertion(int[] a) {\n  for (int i = 1; i < a.length; i++) {\n    int key = a[i], j = i - 1;\n    while (j >= 0 && a[j] > key) {\n      a[j + 1] = a[j]; j--;\n    }\n    a[j + 1] = key;\n  }\n}`,
  },
  merge: {
    n: 'Merge sort',
    time: 'O(n log n)',
    space: 'O(n)',
    cx: 'Time O(n log n) · Space O(n)',
    use: 'Stable sorting; sorting huge data on disk.',
    py: `def merge_sort(a, l, r):\n    if l >= r:\n        return\n    m = (l + r) // 2\n    merge_sort(a, l, m)\n    merge_sort(a, m + 1, r)\n    L, R = a[l:m + 1], a[m + 1:r + 1]\n    i = j = 0\n    for k in range(l, r + 1):\n        if j >= len(R) or (i < len(L) and L[i] <= R[j]):\n            a[k] = L[i]; i += 1\n        else:\n            a[k] = R[j]; j += 1`,
    jv: `void mergeSort(int[] a, int l, int r) {\n  if (l >= r) return;\n  int m = (l + r) / 2;\n  mergeSort(a, l, m);\n  mergeSort(a, m + 1, r);\n  int[] L = Arrays.copyOfRange(a, l, m + 1);\n  int[] R = Arrays.copyOfRange(a, m + 1, r + 1);\n  int i = 0, j = 0;\n  for (int k = l; k <= r; k++)\n    if (j >= R.length || (i < L.length && L[i] <= R[j])) a[k] = L[i++];\n    else a[k] = R[j++];\n}`,
  },
  quick: {
    n: 'Quick sort',
    time: 'O(n log n) avg · O(n²) worst',
    space: 'O(log n)',
    cx: 'Time O(n log n) avg, O(n²) worst · Space O(log n)',
    use: 'Default fast in-memory sort in many libraries.',
    py: `def quick(a, lo, hi):\n    if lo >= hi:\n        return\n    p, i = a[hi], lo\n    for j in range(lo, hi):\n        if a[j] < p:\n            a[i], a[j] = a[j], a[i]\n            i += 1\n    a[i], a[hi] = a[hi], a[i]\n    quick(a, lo, i - 1)\n    quick(a, i + 1, hi)`,
    jv: `void quick(int[] a, int lo, int hi) {\n  if (lo >= hi) return;\n  int p = a[hi], i = lo;\n  for (int j = lo; j < hi; j++)\n    if (a[j] < p) { int t = a[i]; a[i] = a[j]; a[j] = t; i++; }\n  int t = a[i]; a[i] = a[hi]; a[hi] = t;\n  quick(a, lo, i - 1);\n  quick(a, i + 1, hi);\n}`,
  },
  binary: {
    n: 'Binary search',
    time: 'O(log n)',
    space: 'O(1)',
    cx: 'Time O(log n) · Space O(1) · needs sorted data',
    use: 'Lookups in sorted indexes, dictionaries, version bisecting.',
    py: `def binary_search(a, target):\n    lo, hi = 0, len(a) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if a[mid] == target:\n            return mid\n        if a[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1`,
    jv: `int binarySearch(int[] a, int target) {\n  int lo = 0, hi = a.length - 1;\n  while (lo <= hi) {\n    int mid = (lo + hi) / 2;\n    if (a[mid] == target) return mid;\n    if (a[mid] < target) lo = mid + 1;\n    else hi = mid - 1;\n  }\n  return -1;\n}`,
  },
  bfs: {
    n: 'Breadth-first search',
    time: 'O(V + E)',
    space: 'O(V)',
    cx: 'Time O(V+E) · Space O(V)',
    use: 'Shortest path in unweighted graphs, social "degrees of separation".',
    py: `from collections import deque\ndef bfs(g, start):\n    seen, q = {start}, deque([start])\n    while q:\n        u = q.popleft()\n        for v in sorted(g[u]):\n            if v not in seen:\n                seen.add(v)\n                q.append(v)`,
    jv: `void bfs(Map<String, List<String>> g, String s) {\n  Set<String> seen = new HashSet<>(Set.of(s));\n  Deque<String> q = new ArrayDeque<>(List.of(s));\n  while (!q.isEmpty()) {\n    String u = q.poll();\n    for (String v : g.get(u))\n      if (seen.add(v)) q.add(v);\n  }\n}`,
  },
  dfs: {
    n: 'Depth-first search',
    time: 'O(V + E)',
    space: 'O(V)',
    cx: 'Time O(V+E) · Space O(V)',
    use: 'Maze solving, cycle detection, dependency ordering.',
    py: `def dfs(g, start):\n    seen, stack = set(), [start]\n    while stack:\n        u = stack.pop()\n        if u in seen:\n            continue\n        seen.add(u)\n        for v in sorted(g[u], reverse=True):\n            if v not in seen:\n                stack.append(v)`,
    jv: `void dfs(Map<String, List<String>> g, String s) {\n  Set<String> seen = new HashSet<>();\n  Deque<String> st = new ArrayDeque<>(List.of(s));\n  while (!st.isEmpty()) {\n    String u = st.pop();\n    if (!seen.add(u)) continue;\n    for (String v : g.get(u))\n      if (!seen.contains(v)) st.push(v);\n  }\n}`,
  },
  dijkstra: {
    n: 'Dijkstra (shortest path)',
    time: 'O((V + E) log V)',
    space: 'O(V)',
    cx: 'Time O((V+E) log V) with a heap · Space O(V)',
    use: 'GPS routing, network packet routing.',
    py: `import heapq\ndef dijkstra(g, s):\n    d = {s: 0}\n    pq = [(0, s)]\n    while pq:\n        du, u = heapq.heappop(pq)\n        if du > d.get(u, 1e9): continue\n        for v, w in g[u]:\n            if du + w < d.get(v, 1e9):\n                d[v] = du + w\n                heapq.heappush(pq, (d[v], v))\n    return d`,
    jv: `int[] dijkstra(List<int[]>[] g, int s) {\n  int[] d = new int[g.length];\n  Arrays.fill(d, Integer.MAX_VALUE); d[s] = 0;\n  PriorityQueue<int[]> pq = new PriorityQueue<>((x, y) -> x[0] - y[0]);\n  pq.add(new int[]{0, s});\n  while (!pq.isEmpty()) {\n    int[] t = pq.poll(); int u = t[1];\n    if (t[0] > d[u]) continue;\n    for (int[] e : g[u])\n      if (d[u] + e[1] < d[e[0]]) {\n        d[e[0]] = d[u] + e[1];\n        pq.add(new int[]{d[e[0]], e[0]});\n      }\n  }\n  return d;\n}`,
  },
  heap: {
    n: 'Min-heap',
    time: 'O(log n) push/pop',
    space: 'O(n)',
    cx: 'Insert/extract O(log n) · peek O(1) · build O(n) · Space O(n)',
    use: 'Priority queues, task schedulers, top-k queries.',
    py: `def push(h, v):\n    h.append(v)\n    i = len(h) - 1\n    while i and h[i] < h[(i - 1) // 2]:\n        p = (i - 1) // 2\n        h[i], h[p] = h[p], h[i]\n        i = p`,
    jv: `void push(List<Integer> h, int v) {\n  h.add(v);\n  int i = h.size() - 1;\n  while (i > 0 && h.get(i) < h.get((i - 1) / 2)) {\n    int p = (i - 1) / 2;\n    Collections.swap(h, i, p);\n    i = p;\n  }\n}`,
  },
  bst: {
    n: 'Binary search tree',
    time: 'O(log n) avg · O(n) worst',
    space: 'O(n)',
    cx: 'Search/insert O(log n) balanced, O(n) skewed · Space O(n)',
    use: 'Ordered maps, range queries, autocomplete ordering.',
    py: `class Node:\n    def __init__(s, v):\n        s.v, s.l, s.r = v, None, None\ndef insert(n, v):\n    if not n: return Node(v)\n    if v < n.v: n.l = insert(n.l, v)\n    elif v > n.v: n.r = insert(n.r, v)\n    return n\ndef inorder(n):\n    if n:\n        inorder(n.l)\n        print(n.v)\n        inorder(n.r)`,
    jv: `class Node { int v; Node l, r; Node(int v) { this.v = v; } }\nNode insert(Node n, int v) {\n  if (n == null) return new Node(v);\n  if (v < n.v) n.l = insert(n.l, v);\n  else if (v > n.v) n.r = insert(n.r, v);\n  return n;\n}`,
  },
  trie: {
    n: 'Trie (prefix tree)',
    time: 'O(L) per word',
    space: 'O(total chars)',
    cx: 'Insert/search O(L), L = word length · Space O(total characters)',
    use: 'Autocomplete, spell check, IP routing.',
    py: `class Trie:\n    def __init__(self):\n        self.kids, self.end = {}, False\n    def insert(self, w):\n        n = self\n        for ch in w:\n            n = n.kids.setdefault(ch, Trie())\n        n.end = True`,
    jv: `class Trie {\n  Trie[] kids = new Trie[26]; boolean end;\n  void insert(String w) {\n    Trie n = this;\n    for (char c : w.toCharArray()) {\n      if (n.kids[c - 'a'] == null) n.kids[c - 'a'] = new Trie();\n      n = n.kids[c - 'a'];\n    }\n    n.end = true;\n  }\n}`,
  },
  list: {
    n: 'Linked list: reverse',
    time: 'O(n)',
    space: 'O(1)',
    cx: 'Time O(n) · Space O(1)',
    use: 'Undo history, memory allocators, browser tab chains.',
    py: `def reverse(head):\n    prev, cur = None, head\n    while cur:\n        nxt = cur.next\n        cur.next = prev\n        prev, cur = cur, nxt\n    return prev`,
    jv: `Node reverse(Node head) {\n  Node prev = null, cur = head;\n  while (cur != null) {\n    Node nxt = cur.next;\n    cur.next = prev;\n    prev = cur; cur = nxt;\n  }\n  return prev;\n}`,
  },
  stack: {
    n: 'Stack (LIFO)',
    time: 'O(1) push/pop',
    space: 'O(n)',
    cx: 'push/pop/peek O(1) · Space O(n)',
    use: 'Undo/redo, call stack, bracket matching.',
    py: `s = []\ns.append(5)\ns.append(3)\ns.pop()`,
    jv: `Deque<Integer> s = new ArrayDeque<>();\ns.push(5);\ns.push(3);\ns.pop();`,
  },
  queue: {
    n: 'Queue (FIFO)',
    time: 'O(1) enq/deq',
    space: 'O(n)',
    cx: 'enqueue/dequeue O(1) · Space O(n)',
    use: 'Print queues, task scheduling, BFS.',
    py: `from collections import deque\nq = deque()\nq.append(5)\nq.append(3)\nq.popleft()`,
    jv: `Queue<Integer> q = new ArrayDeque<>();\nq.add(5);\nq.add(3);\nq.poll();`,
  },
  kadane: {
    n: "Kadane's max subarray",
    time: 'O(n)',
    space: 'O(1)',
    cx: 'Time O(n) · Space O(1)',
    use: 'Best contiguous profit/gain in a time series.',
    py: `def kadane(a):\n    cur = best = a[0]\n    for x in a[1:]:\n        cur = max(x, cur + x)\n        best = max(best, cur)\n    return best`,
    jv: `int kadane(int[] a) {\n  int cur = a[0], best = a[0];\n  for (int i = 1; i < a.length; i++) {\n    cur = Math.max(a[i], cur + a[i]);\n    best = Math.max(best, cur);\n  }\n  return best;\n}`,
  },
  window: {
    n: 'Sliding window (max sum of 3)',
    time: 'O(n)',
    space: 'O(1)',
    cx: 'Time O(n) · Space O(1)',
    use: 'Moving averages, rate limiting, longest-substring problems.',
    py: `def max_window(a, k):\n    s = sum(a[:k])\n    best = s\n    for i in range(k, len(a)):\n        s += a[i] - a[i - k]\n        best = max(best, s)\n    return best`,
    jv: `int maxWindow(int[] a, int k) {\n  int s = 0;\n  for (int i = 0; i < k; i++) s += a[i];\n  int best = s;\n  for (int i = k; i < a.length; i++) {\n    s += a[i] - a[i - k];\n    best = Math.max(best, s);\n  }\n  return best;\n}`,
  },
  lcs: {
    n: 'Dynamic programming: LCS',
    time: 'O(m · n)',
    space: 'O(m · n)',
    cx: 'Time O(m·n) · Space O(m·n) (O(n) if only the length is needed)',
    use: 'diff tools, DNA sequence comparison.',
    py: `def lcs(x, y):\n    d = [[0] * (len(y) + 1) for _ in range(len(x) + 1)]\n    for i in range(1, len(x) + 1):\n        for j in range(1, len(y) + 1):\n            if x[i - 1] == y[j - 1]:\n                d[i][j] = d[i - 1][j - 1] + 1\n            else:\n                d[i][j] = max(d[i - 1][j], d[i][j - 1])\n    return d[-1][-1]`,
    jv: `int lcs(String x, String y) {\n  int[][] d = new int[x.length() + 1][y.length() + 1];\n  for (int i = 1; i <= x.length(); i++)\n    for (int j = 1; j <= y.length(); j++)\n      d[i][j] = x.charAt(i - 1) == y.charAt(j - 1)\n        ? d[i - 1][j - 1] + 1\n        : Math.max(d[i - 1][j], d[i][j - 1]);\n  return d[x.length()][y.length()];\n}`,
  },
  nqueens: {
    n: 'Backtracking: 4-Queens',
    time: 'O(n!)',
    space: 'O(n)',
    cx: 'Time O(n!) worst case · Space O(n) recursion depth',
    use: 'Constraint solving: scheduling, sudoku, puzzles.',
    py: `def solve(q, n):\n    r = len(q)\n    if r == n: return True\n    for c in range(n):\n        if all(c != x and abs(c - x) != r - i for i, x in enumerate(q)):\n            q.append(c)\n            if solve(q, n): return True\n            q.pop()\n    return False`,
    jv: `boolean solve(int[] q, int r, int n) {\n  if (r == n) return true;\n  for (int c = 0; c < n; c++) {\n    boolean ok = true;\n    for (int i = 0; i < r; i++)\n      if (q[i] == c || Math.abs(q[i] - c) == r - i) ok = false;\n    if (ok) { q[r] = c; if (solve(q, r + 1, n)) return true; }\n  }\n  return false;\n}`,
  },
};

export const GN = { A: [210, 30], B: [110, 100], C: [310, 100], D: [60, 190], E: [160, 190], F: [260, 190], G: [360, 190] };
export const GE = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['B', 'E'], ['C', 'F'], ['C', 'G'], ['E', 'F']];
export const CL = { cmp: 'var(--am)', swp: 'var(--ac2)', ok: 'var(--ac)', piv: 'var(--cy)', rng: '#6b6b8c' };

const adj = (n) => GE.filter((e) => e.includes(n)).map((e) => (e[0] === n ? e[1] : e[0])).sort();

function genBars(name, a0, tg) {
  const F = [];
  const a = a0.slice();
  const done = new Set();
  let c = 0;
  let s = 0;
  const P = (h, msg, phase = 'Step', ptr = {}) => {
    const hh = Object.assign({}, h || {});
    done.forEach((i) => { if (!hh[i]) hh[i] = 'ok'; });
    F.push({ t: 'bars', a: a.slice(), h: hh, msg, phase, ptr, c, s });
  };
  const n = a.length;

  switch (name) {
    case 'bubble':
      P(0, 'Start: compare neighbours and push the biggest value to the end.', 'Init');
      for (let i = 0; i < n - 1; i++) {
        for (let j = 0; j < n - 1 - i; j++) {
          c++;
          P({ [j]: 'cmp', [j + 1]: 'cmp' }, `Compare ${a[j]} and ${a[j + 1]}.`, 'Compare', { [j]: 'j', [j + 1]: 'j+1' });
          if (a[j] > a[j + 1]) {
            [a[j], a[j + 1]] = [a[j + 1], a[j]];
            s++;
            P({ [j]: 'swp', [j + 1]: 'swp' }, `${a[j + 1]} is bigger than ${a[j]}, so they swap.`, 'Swap', { [j]: 'j', [j + 1]: 'j+1' });
          }
        }
        done.add(n - 1 - i);
      }
      done.add(0);
      P(0, 'Sorted! Every element is now in ascending order.', 'Done');
      break;
    case 'selection':
      for (let i = 0; i < n - 1; i++) {
        let m = i;
        for (let j = i + 1; j < n; j++) {
          c++;
          P({ [m]: 'piv', [j]: 'cmp' }, `Is ${a[j]} smaller than the minimum so far (${a[m]})?`, 'Scan Min', { [m]: 'min', [j]: 'j' });
          if (a[j] < a[m]) m = j;
        }
        if (m !== i) { [a[i], a[m]] = [a[m], a[i]]; s++; }
        P({ [i]: 'swp', [m]: 'swp' }, `Place the minimum ${a[i]} into position ${i}.`, 'Place Min');
        done.add(i);
      }
      done.add(n - 1);
      P(0, 'Sorted!', 'Done');
      break;
    case 'insertion':
      for (let i = 1; i < n; i++) {
        const k = a[i];
        let j = i - 1;
        P({ [i]: 'piv' }, `Take ${k} (the key) and insert it into the sorted part on its left.`, 'Pick Key', { [i]: 'key' });
        while (j >= 0) {
          c++;
          P({ [j]: 'cmp', [j + 1]: 'piv' }, `Is ${a[j]} > ${k}?`, 'Compare');
          if (a[j] > k) {
            a[j + 1] = a[j];
            s++;
            P({ [j + 1]: 'swp' }, `Yes: shift ${a[j]} one place right (key ${k} is held aside).`, 'Shift');
            j--;
          } else break;
        }
        a[j + 1] = k;
        P({ [j + 1]: 'swp' }, `Drop ${k} into position ${j + 1}.`, 'Insert');
      }
      for (let i = 0; i < n; i++) done.add(i);
      P(0, 'Sorted!', 'Done');
      break;
    case 'merge': {
      const ms = (l, r) => {
        if (l >= r) return;
        const m = (l + r) >> 1;
        ms(l, m);
        ms(m + 1, r);
        const L = a.slice(l, m + 1);
        const R = a.slice(m + 1, r + 1);
        const rg = {};
        let i = 0;
        let j = 0;
        let k = l;
        for (let x = l; x <= r; x++) rg[x] = 'rng';
        P(rg, `Merge the sorted halves [${L}] and [${R}].`, 'Merge Range');
        while (i < L.length || j < R.length) {
          let t;
          if (i < L.length && j < R.length) {
            c++;
            P(rg, `Compare ${L[i]} (left) with ${R[j]} (right): the smaller goes first.`, 'Compare');
            t = L[i] <= R[j] ? L[i++] : R[j++];
          } else t = i < L.length ? L[i++] : R[j++];
          a[k] = t;
          s++;
          P({ ...rg, [k]: 'swp' }, `Write ${t} into position ${k}.`, 'Write', { [k]: 'k' });
          k++;
        }
      };
      ms(0, n - 1);
      for (let i = 0; i < n; i++) done.add(i);
      P(0, 'Sorted!', 'Done');
      break;
    }
    case 'quick': {
      const qs = (lo, hi) => {
        if (lo > hi) return;
        if (lo === hi) { done.add(lo); P(0, `${a[lo]} is alone, so it is already in place.`, 'Base Case'); return; }
        const p = a[hi];
        let i = lo;
        P({ [hi]: 'piv' }, `Pivot = ${p} (last item of this partition).`, 'Choose Pivot', { [hi]: 'pivot' });
        for (let j = lo; j < hi; j++) {
          c++;
          P({ [hi]: 'piv', [j]: 'cmp' }, `Is ${a[j]} < pivot ${p}?`, 'Partition', { [i]: 'i', [j]: 'j' });
          if (a[j] < p) {
            [a[i], a[j]] = [a[j], a[i]];
            if (i !== j) s++;
            P({ [i]: 'swp', [j]: 'swp', [hi]: 'piv' }, `Yes: move ${a[i]} to the small side.`, 'Swap');
            i++;
          }
        }
        [a[i], a[hi]] = [a[hi], a[i]];
        s++;
        done.add(i);
        P({ [i]: 'piv' }, `Pivot ${p} lands in its final sorted position ${i}.`, 'Pivot Fixed');
        qs(lo, i - 1);
        qs(i + 1, hi);
      };
      qs(0, n - 1);
      P(0, 'Sorted!', 'Done');
      break;
    }
    case 'binary': {
      a.sort((x, y) => x - y);
      let lo = 0;
      let hi = n - 1;
      P(0, `The array is sorted first (required). Searching for ${tg}.`, 'Sorted Input');
      while (lo <= hi) {
        const m = (lo + hi) >> 1;
        const rg = {};
        for (let x = lo; x <= hi; x++) rg[x] = 'rng';
        c++;
        P({ ...rg, [m]: 'cmp' }, `Middle is index ${m}, value ${a[m]}.`, 'Probe Mid', { [lo]: 'lo', [hi]: 'hi', [m]: 'mid' });
        if (a[m] === tg) {
          P({ [m]: 'ok' }, `Found ${tg} at index ${m}!`, 'Found', { [m]: 'hit' });
          return F;
        }
        if (a[m] < tg) {
          P({ ...rg, [m]: 'cmp' }, `${a[m]} < ${tg}: discard the left half.`, 'Go Right', { [lo]: 'lo', [hi]: 'hi', [m]: 'mid' });
          lo = m + 1;
        } else {
          P({ ...rg, [m]: 'cmp' }, `${a[m]} > ${tg}: discard the right half.`, 'Go Left', { [lo]: 'lo', [hi]: 'hi', [m]: 'mid' });
          hi = m - 1;
        }
      }
      P(0, `${tg} is not in the array.`, 'Not Found');
      break;
    }
  }
  return F;
}

function genGraph(kind) {
  const F = [];
  const vis = new Set();
  const Q = ['A'];
  const G = (cur, e, msg, phase) => F.push({ t: 'graph', vis: [...vis], cur, e, q: Q.slice(), msg, phase, kind });

  if (kind === 'bfs') {
    vis.add('A');
    G(null, null, 'Start at A: mark it visited and enqueue it.', 'Init');
    while (Q.length) {
      const u = Q.shift();
      G(u, null, `Dequeue ${u} from the front of the queue.`, 'Dequeue');
      for (const v of adj(u)) {
        if (vis.has(v)) G(u, [u, v], `${v} was already visited — skip it.`, 'Skip Visited');
        else {
          vis.add(v);
          Q.push(v);
          G(u, [u, v], `Discover ${v}: mark visited and enqueue it.`, 'Discover');
        }
      }
    }
    G(null, null, 'Queue empty: every reachable node was visited level by level.', 'Done');
  } else {
    G(null, null, 'Start at A: push it onto the stack.', 'Init');
    while (Q.length) {
      const u = Q.pop();
      if (vis.has(u)) { G(u, null, `${u} is already visited — skip it.`, 'Skip Visited'); continue; }
      vis.add(u);
      G(u, null, `Pop ${u} and visit it.`, 'Visit');
      for (const v of adj(u).reverse()) {
        if (!vis.has(v)) { Q.push(v); G(u, [u, v], `Push neighbour ${v} onto the stack.`, 'Push'); }
      }
    }
    G(null, null, 'Stack empty: DFS explored deep paths before backtracking.', 'Done');
  }
  return F;
}

const STRUCT_GEN = {
  heap(a) {
    const F = [];
    const h = [];
    const P = (hi, msg, phase) =>
      F.push({
        t: 'tree',
        root: h.length ? 0 : null,
        n: Object.fromEntries(h.map((v, i) => [i, { l: v, k: [2 * i + 1, 2 * i + 2].filter((x) => x < h.length) }])),
        arr: h.map((v, i) => ({ v, c: hi[i] })),
        h: hi,
        msg,
        phase,
        st: 'min-heap (array form below)',
      });
    const sw = (i, j) => { [h[i], h[j]] = [h[j], h[i]]; };
    for (const v of a) {
      h.push(v);
      let i = h.length - 1;
      P({ [i]: 'ok' }, `Insert ${v} at the end (next free slot).`, 'Push');
      while (i > 0) {
        const p = (i - 1) >> 1;
        P({ [i]: 'cmp', [p]: 'cmp' }, `Compare ${h[i]} with its parent ${h[p]}.`, 'Compare');
        if (h[i] < h[p]) {
          sw(i, p);
          P({ [i]: 'swp', [p]: 'swp' }, `${h[p]} is smaller than its parent, so sift up.`, 'Sift Up');
          i = p;
        } else break;
      }
    }
    for (let r = 0; r < 2 && h.length; r++) {
      const m = h[0];
      if (h.length === 1) { h.pop(); P({}, `Extract min ${m}: the heap is now empty.`, 'Extract'); break; }
      h[0] = h.pop();
      P({ 0: 'swp' }, `Extract min ${m}: move last item ${h[0]} to root.`, 'Extract');
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const rr = l + 1;
        let s = i;
        if (l < h.length && h[l] < h[s]) s = l;
        if (rr < h.length && h[rr] < h[s]) s = rr;
        P({ [i]: 'cmp', ...(l < h.length ? { [l]: 'cmp' } : {}), ...(rr < h.length ? { [rr]: 'cmp' } : {}) }, `Compare ${h[i]} with its children.`, 'Compare');
        if (s === i) break;
        sw(i, s);
        P({ [i]: 'swp', [s]: 'swp' }, 'Swap down with the smaller child.', 'Sift Down');
        i = s;
      }
    }
    P({}, 'Smallest value stays at the root: peek O(1), insert/extract O(log n).', 'Done');
    return F;
  },
  bst(a) {
    const F = [];
    let root = null;
    const seen = new Set();
    const ser = () => {
      const n = {};
      (function w(x) {
        if (!x) return;
        n[x.v] = { l: x.v, k: [x.l, x.r].filter(Boolean).map((y) => y.v) };
        w(x.l);
        w(x.r);
      })(root);
      return n;
    };
    const P = (hi, msg, phase) => F.push({ t: 'tree', root: root ? root.v : null, n: ser(), h: hi, msg, phase, st: 'binary search tree' });
    for (const v of a) {
      if (seen.has(v)) continue;
      seen.add(v);
      if (!root) { root = { v }; P({ [v]: 'ok' }, `${v} becomes the root.`, 'Insert Root'); continue; }
      let c = root;
      const path = {};
      for (;;) {
        path[c.v] = 'cmp';
        const left = v < c.v;
        P({ ...path }, `${v} ${left ? '<' : '>'} ${c.v}: branch ${left ? 'left' : 'right'}.`, 'Traverse');
        const nx = left ? c.l : c.r;
        if (!nx) {
          const nn = { v };
          if (left) c.l = nn;
          else c.r = nn;
          P({ ...path, [v]: 'ok' }, `Empty slot found: insert ${v} here.`, 'Insert');
          break;
        }
        c = nx;
      }
    }
    const out = [];
    const hi = {};
    (function w(x) {
      if (!x) return;
      w(x.l);
      out.push(x.v);
      hi[x.v] = 'ok';
      P({ ...hi }, `In-order (left, node, right): visit ${x.v}. Output: ${out.join(', ')}`, 'In-Order');
      w(x.r);
    })(root);
    P({ ...hi }, `In-order traversal yields sorted sequence: ${out.join(', ')}.`, 'Done');
    return F;
  },
  trie() {
    const F = [];
    const N = { 0: { l: '•', k: [] } };
    let id = 1;
    const P = (hi, msg, phase) => F.push({ t: 'tree', root: 0, n: JSON.parse(JSON.stringify(N)), h: hi, msg, phase, st: 'trie' });
    for (const w of ['cat', 'car', 'cow', 'dog']) {
      let cur = 0;
      const path = { 0: 'cmp' };
      P({ ...path }, `Insert "${w}": start at root.`, 'Start Word');
      for (const ch of w) {
        let nx = N[cur].k.find((k) => N[k].l.replace('*', '') === ch);
        if (nx === undefined) {
          nx = id++;
          N[nx] = { l: ch, k: [] };
          N[cur].k.push(nx);
          path[nx] = 'ok';
          P({ ...path }, `No "${ch}" edge yet: create node.`, 'Create Node');
        } else {
          path[nx] = 'cmp';
          P({ ...path }, `"${ch}" exists: reuse shared prefix.`, 'Reuse Prefix');
        }
        cur = nx;
      }
      N[cur].l = N[cur].l.replace('*', '') + '*';
      P({ ...path }, `Mark end of "${w}" with *.`, 'Mark Word');
    }
    P({}, 'Words sharing prefixes share nodes, so lookup costs O(word length).', 'Done');
    return F;
  },
  list(a) {
    const F = [];
    const n = a.length;
    const ar = Array(n).fill('→');
    let prev = -1;
    let cur = 0;
    const P = (msg, lab, cls, phase) =>
      F.push({
        t: 'chips',
        it: [...a.map((v, i) => ({ v, c: (cls || {})[i], l: lab[i] || '' })), { v: 'null', c: 'nul' }],
        ar: [...ar],
        msg,
        phase,
        st: 'singly linked list',
      });
    P('Each node points to the next one. We flip every pointer in-place.', { 0: 'head' }, null, 'Init');
    while (cur < n) {
      const nx = cur + 1 < n ? cur + 1 : -1;
      P(
        `Save next = ${nx < 0 ? 'null' : a[nx]} before reversing link.`,
        { [cur]: 'cur', ...(prev >= 0 ? { [prev]: 'prev' } : {}), ...(nx >= 0 ? { [nx]: 'next' } : {}) },
        { [cur]: 'cmp' },
        'Save Next'
      );
      if (cur > 0) ar[cur - 1] = '←';
      P(`Point ${a[cur]} back to ${prev < 0 ? 'null' : a[prev]}.`, { [cur]: 'cur' }, { [cur]: 'swp' }, 'Flip Link');
      prev = cur;
      cur++;
    }
    P(`Done: new head is ${a[n - 1]} and ${a[0]} points to null.`, { [n - 1]: 'head' }, { [n - 1]: 'ok' }, 'Done');
    return F;
  },
  stack() {
    const F = [];
    const s = [];
    const P = (msg, c, phase) =>
      F.push({
        t: 'chips',
        it: s.map((v, i) => ({ v, c: i === s.length - 1 ? c : '', l: i === s.length - 1 ? 'top' : '' })),
        ar: '',
        msg,
        phase,
        st: 'stack (last in, first out)',
      });
    P('Empty stack.', '', 'Init');
    for (const o of ['push 5', 'push 3', 'push 8', 'pop', 'push 2', 'pop', 'pop']) {
      if (o[1] === 'u') {
        const v = +o.split(' ')[1];
        s.push(v);
        P(`push(${v}): place it on top.`, 'ok', 'Push');
      } else {
        const v = s.pop();
        P(`pop(): remove top item ${v}. Newest item leaves first.`, '', 'Pop');
      }
    }
    return F;
  },
  queue() {
    const F = [];
    const s = [];
    const P = (msg, c, phase) =>
      F.push({
        t: 'chips',
        it: s.map((v, i) => ({
          v,
          c: i === s.length - 1 ? c : '',
          l: s.length === 1 ? 'front·back' : i === 0 ? 'front' : i === s.length - 1 ? 'back' : '',
        })),
        ar: '→',
        msg,
        phase,
        st: 'queue (first in, first out)',
      });
    P('Empty queue.', '', 'Init');
    for (const o of ['add 5', 'add 3', 'add 8', 'take', 'add 2', 'take', 'take']) {
      if (o[0] === 'a') {
        const v = +o.split(' ')[1];
        s.push(v);
        P(`enqueue(${v}): join the back of the line.`, 'ok', 'Enqueue');
      } else {
        const v = s.shift();
        P(`dequeue(): front item ${v} leaves first.`, '', 'Dequeue');
      }
    }
    return F;
  },
  kadane(a) {
    const F = [];
    const n = a.length;
    let cur = a[0];
    let s = 0;
    let best = a[0];
    let bs = 0;
    let be = 0;
    const P = (msg, i, phase) =>
      F.push({
        t: 'chips',
        it: a.map((v, j) => ({ v, c: j >= bs && j <= be ? 'ok' : j >= s && j <= i ? 'rng' : '', l: j === i ? 'i' : '' })),
        ar: '',
        msg,
        phase,
        st: `current ${cur} · best ${best}`,
      });
    P(`Start: current sum = best sum = ${a[0]}.`, 0, 'Init');
    for (let i = 1; i < n; i++) {
      const ext = cur + a[i];
      let m;
      if (a[i] > ext) { cur = a[i]; s = i; m = `${a[i]} alone beats ${ext}: start new subarray here.`; }
      else { cur = ext; m = `Extend subarray: sum becomes ${cur}.`; }
      if (cur > best) { best = cur; bs = s; be = i; m += ' New best!'; }
      P(m, i, a[i] > ext ? 'Reset' : 'Extend');
    }
    P(`Maximum subarray sum = ${best} (highlighted green).`, n - 1, 'Done');
    return F;
  },
  window(a) {
    const k = Math.min(3, a.length - 1);
    const n = a.length;
    const F = [];
    let sum = 0;
    let best = -1;
    let bi = 0;
    const P = (msg, lo, hi, phase) =>
      F.push({
        t: 'chips',
        it: a.map((v, j) => ({
          v,
          c: best >= 0 && j >= bi && j < bi + k ? 'ok' : j >= lo && j <= hi ? 'rng' : '',
          l: j === lo ? 'L' : j === hi ? 'R' : '',
        })),
        ar: '',
        msg,
        phase,
        st: `window sum ${sum} · best ${best}`,
      });
    for (let i = 0; i < k; i++) sum += a[i];
    best = sum;
    bi = 0;
    P(`First window of ${k} items: sum = ${sum}.`, 0, k - 1, 'Initial Window');
    for (let i = k; i < n; i++) {
      sum += a[i] - a[i - k];
      let m = `Slide right: add ${a[i]}, drop ${a[i - k]}. Sum = ${sum} (O(1) update).`;
      if (sum > best) { best = sum; bi = i - k + 1; m += ' New best!'; }
      P(m, i - k + 1, i, 'Slide');
    }
    P(`Best window sum = ${best}.`, bi, bi + k - 1, 'Done');
    return F;
  },
  lcs() {
    const X = 'ABCBD';
    const Y = 'BDCAB';
    const m = X.length;
    const n = Y.length;
    const D = Array.from({ length: m + 1 }, () => Array(n + 1).fill(null));
    const F = [];
    D[0].fill(0);
    D.forEach((r) => { r[0] = 0; });
    const P = (msg, cl = {}, phase = 'DP Fill') =>
      F.push({
        t: 'grid',
        cells: [
          [{ t: '', c: 'h' }, { t: '∅', c: 'h' }, ...[...Y].map((ch) => ({ t: ch, c: 'h' }))],
          ...D.map((r, i) => [{ t: i ? X[i - 1] : '∅', c: 'h' }, ...r.map((v, j) => ({ t: v === null ? '' : v, c: cl[i + ',' + j] || '' }))]),
        ],
        msg,
        phase,
        st: 'LCS table of ABCBD and BDCAB',
      });
    P('Rows are prefixes of ABCBD, columns are prefixes of BDCAB. Border is 0.', {}, 'Init Table');
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (X[i - 1] === Y[j - 1]) {
          D[i][j] = D[i - 1][j - 1] + 1;
          P(`${X[i - 1]} = ${Y[j - 1]}: take diagonal ${D[i - 1][j - 1]} + 1 = ${D[i][j]}.`, { [i + ',' + j]: 'swp', [i - 1 + ',' + (j - 1)]: 'cmp' }, 'Match');
        } else {
          D[i][j] = Math.max(D[i - 1][j], D[i][j - 1]);
          P(`${X[i - 1]} ≠ ${Y[j - 1]}: take max(up ${D[i - 1][j]}, left ${D[i][j - 1]}) = ${D[i][j]}.`, { [i + ',' + j]: 'swp', [i - 1 + ',' + j]: 'cmp', [i + ',' + (j - 1)]: 'cmp' }, 'Max');
        }
      }
    }
    let i = m;
    let j = n;
    const tb = {};
    let s = '';
    while (i > 0 && j > 0) {
      tb[i + ',' + j] = 'ok';
      if (X[i - 1] === Y[j - 1]) { s = X[i - 1] + s; i--; j--; }
      else if (D[i - 1][j] >= D[i][j - 1]) i--;
      else j--;
    }
    P(`LCS length = ${D[m][n]}. Backtrack path (green) spells "${s}".`, tb, 'Done');
    return F;
  },
  nqueens() {
    const N = 4;
    const q = [];
    const F = [];
    const P = (msg, cl = {}, phase = 'Search') =>
      F.push({
        t: 'grid',
        cells: Array.from({ length: N }, (_, r) =>
          Array.from({ length: N }, (_, c) => ({ t: q[r] === c ? '♛' : '', c: cl[r + ',' + c] || (q[r] === c ? 'ok' : '') }))
        ),
        msg,
        phase,
        st: `queens placed: ${q.filter((x) => x !== undefined).length}`,
      });
    let found = false;
    const ok = (r, c) => q.slice(0, r).every((x, i) => x !== c && Math.abs(x - c) !== r - i);
    const go = (r) => {
      if (r === N) { found = true; P('All 4 queens placed safely: solution found!', {}, 'Solved'); return; }
      for (let c = 0; c < N && !found; c++) {
        if (ok(r, c)) {
          q[r] = c;
          P(`Row ${r}, column ${c} is safe: place queen.`, {}, 'Place');
          go(r + 1);
          if (!found) {
            q[r] = undefined;
            P(`Dead end below: backtrack and remove queen at (${r}, ${c}).`, { [r + ',' + c]: 'swp' }, 'Backtrack');
          }
        } else {
          P(`Row ${r}, column ${c} is attacked: skip.`, { [r + ',' + c]: 'swp' }, 'Conflict');
        }
      }
    };
    go(0);
    return F;
  },
  dijkstra() {
    const W = [['A', 'B', 4], ['A', 'C', 2], ['B', 'D', 5], ['B', 'E', 1], ['C', 'F', 7], ['C', 'G', 3], ['E', 'F', 2]];
    const ids = 'ABCDEFG';
    const d = {};
    ids.split('').forEach((x) => { d[x] = Infinity; });
    d.A = 0;
    const vis = [];
    const F = [];
    const P = (cur, e, msg, phase) =>
      F.push({ t: 'wg', W, d: { ...d }, vis: [...vis], cur, e, msg, phase, st: 'distance from A shown under each node' });
    P(null, null, 'All distances start at ∞ except start node A = 0.', 'Init');
    while (vis.length < 7) {
      let u = null;
      for (const x of ids) if (!vis.includes(x) && d[x] < Infinity && (u === null || d[x] < d[u])) u = x;
      if (u === null) break;
      vis.push(u);
      P(u, null, `Pick unvisited node with smallest distance: ${u} (${d[u]}).`, 'Extract Min');
      for (const [x, y, w] of W) {
        if (x !== u && y !== u) continue;
        const v = x === u ? y : x;
        if (vis.includes(v)) continue;
        const nd = d[u] + w;
        if (nd < d[v]) {
          P(u, [x, y], `Via ${u}: ${d[u]} + ${w} = ${nd}, better than ${d[v] === Infinity ? '∞' : d[v]}. Relax ${v}.`, 'Relax Edge');
          d[v] = nd;
          P(u, [x, y], `Updated distance of ${v} to ${nd}.`, 'Update');
        } else {
          P(u, [x, y], `Via ${u}: ${nd} is not better than ${d[v]} for ${v}.`, 'No Change');
        }
      }
    }
    P(null, null, 'Done: every node holds its shortest path distance from A.', 'Done');
    return F;
  },
};

export function generateDsaFrames(key, arr, target) {
  if (STRUCT_GEN[key]) return STRUCT_GEN[key](arr);
  if (key === 'bfs' || key === 'dfs') return genGraph(key);
  return genBars(key, arr, target);
}
