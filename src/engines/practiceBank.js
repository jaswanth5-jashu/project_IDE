import { callAI, keyHas } from './aiEngine.js';
import { pyTrace } from './pythonTracer.js';

const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const L = (n, a, b) => Array.from({ length: n }, () => R(a, b));
const W = (n, alpha = 'abcdefghio') => Array.from({ length: n }, () => alpha[R(0, alpha.length - 1)]).join('');

export const pr = (v) =>
  typeof v === 'boolean'
    ? v
      ? 'True'
      : 'False'
    : v === null || v === undefined
      ? 'None'
      : typeof v === 'string'
        ? "'" + v + "'"
        : Array.isArray(v)
          ? '[' + v.map(pr).join(', ') + ']'
          : String(v);

const outS = (v) => (typeof v === 'string' ? v : pr(v));
export const argsPy = (a) => a.map(pr).join(', ');
export const nz = (s) => String(s).replace(/\s+/g, ' ').trim();
export const RUNL = { Python: 1, JavaScript: 1 };

export const PRACTICE_LANGUAGES = [
  'Python',
  'JavaScript',
  'Java',
  'C++',
  'C#',
  'Go',
  'TypeScript',
  'Kotlin',
  'Swift',
  'Rust',
  'Ruby',
  'PHP',
  'C',
];

export const PRACTICE_TOPICS = {
  Mixed: {
    label: 'Mixed (All Topics)',
    subtopics: [],
  },
  'Basics & Control Flow': {
    label: 'Basics & Control Flow',
    subtopics: [
      { value: 'conditions', label: 'Conditionals & Branching' },
      { value: 'fizzbuzz', label: 'FizzBuzz & Divisibility' },
      { value: 'loops', label: 'Loops & Step Counters' },
      { value: 'grade', label: 'Score Thresholds & Grades' },
      { value: 'clamp', label: 'Range Clamp & Bounds' },
      { value: 'leap', label: 'Leap Year Logic' },
    ],
  },
  'Math & Number Theory': {
    label: 'Math & Number Theory',
    subtopics: [
      { value: 'prime', label: 'Prime Numbers' },
      { value: 'gcd', label: 'GCD (Euclidean)' },
      { value: 'lcm', label: 'LCM (Least Common Multiple)' },
      { value: 'factorial', label: 'Factorial & Products' },
      { value: 'digits', label: 'Sum & Reverse Digits' },
      { value: 'pow2', label: 'Power of Two & Binary Bits' },
      { value: 'setbits', label: 'Count Set Bits (Popcount)' },
      { value: 'armstrong', label: 'Armstrong Numbers' },
      { value: 'trailing', label: 'Factorial Trailing Zeros' },
    ],
  },
  'Lists & Arrays': {
    label: 'Lists / Arrays',
    subtopics: [
      { value: 'sumdiv', label: 'Sum Divisible by K' },
      { value: 'countgt', label: 'Count Threshold Matches' },
      { value: 'evens', label: 'Filter Even / Odd Values' },
      { value: 'range', label: 'Min / Max Spread' },
      { value: 'secondmax', label: 'Second Largest Element' },
      { value: 'prefix', label: 'Prefix Running Sums' },
      { value: 'rotate', label: 'Rotate List Left / Right' },
      { value: 'missing', label: 'Missing Number in 1..N' },
      { value: 'dedup', label: 'Remove Duplicates Preserving Order' },
      { value: 'merge', label: 'Merge Two Sorted Lists' },
      { value: 'sliding', label: 'Sliding Window Max Sum' },
      { value: 'twosum', label: 'Two-Sum Target Pair Exists' },
      { value: 'product', label: 'Product of Array Except Self' },
      { value: 'trapwater', label: 'Trapping Rain Water' },
    ],
  },
  'Strings & Text': {
    label: 'Strings & Text',
    subtopics: [
      { value: 'vowels', label: 'Vowel & Character Counts' },
      { value: 'palindrome', label: 'Palindrome Symmetry' },
      { value: 'reverse', label: 'Reverse String' },
      { value: 'anagram', label: 'Anagram Check' },
      { value: 'firstuniq', label: 'First Non-Repeating Char' },
      { value: 'compress', label: 'Run-Length String Compress' },
      { value: 'isogram', label: 'Isogram (All Unique Chars)' },
      { value: 'words', label: 'Longest Word & Word Count' },
      { value: 'camel', label: 'Snake Case to Camel Case' },
    ],
  },
  'Searching & Sorting': {
    label: 'Searching & Sorting',
    subtopics: [
      { value: 'binsearch', label: 'Binary Search Target Index' },
      { value: 'issorted', label: 'Check Non-Decreasing Sorted' },
      { value: 'swaps', label: 'Count Adjacent Swaps (Inversions)' },
      { value: 'peak', label: 'Peak Element Index' },
      { value: 'firstlast', label: 'First & Last Match Index Diff' },
    ],
  },
  'Functions & Recursion': {
    label: 'Functions & Recursion',
    subtopics: [
      { value: 'fibonacci', label: 'Fibonacci Number' },
      { value: 'recpow', label: 'Fast Modular / Recursive Power' },
      { value: 'digitalroot', label: 'Digital Root Collapse' },
      { value: 'collatz', label: 'Collatz Steps Count' },
    ],
  },
  'Stacks, Queues & Maps': {
    label: 'Stacks, Queues & Maps',
    subtopics: [
      { value: 'parens', label: 'Valid Parentheses (Stack)' },
      { value: 'majority', label: 'Majority Element (> N/2)' },
      { value: 'freqmax', label: 'Highest Frequency Element' },
      { value: 'nextgreater', label: 'Count Elements With Greater Right' },
      { value: 'rpn', label: 'Evaluate Simple Stack Expressions' },
    ],
  },
  'DP & Greedy': {
    label: 'DP & Greedy',
    subtopics: [
      { value: 'kadane', label: 'Kadane Max Subarray Sum' },
      { value: 'stairs', label: 'Climbing Stairs DP' },
      { value: 'robber', label: 'House Robber (Max Non-Adjacent)' },
      { value: 'stock', label: 'Best Stock Buy-Sell Profit' },
      { value: 'coinchange', label: 'Minimum Coins DP' },
      { value: 'lis', label: 'Longest Increasing Subsequence' },
      { value: 'jump', label: 'Can Reach End (Greedy Jump)' },
    ],
  },
};

export const TPL = [
  // -------- BASICS & CONTROL FLOW --------
  {
    id: 'fizz',
    cat: 'Basics & Control Flow',
    diff: 'Easy',
    tags: 'fizzbuzz divisible conditions if basics loops',
    args: ['n'],
    ty: ['int'],
    ret: 'str',
    mk() {
      const a = R(2, 4);
      const b = R(5, 7);
      return {
        q: `Return "Fizz" if n % ${a} == 0, "Buzz" if n % ${b} == 0, "FizzBuzz" if both, else str(n).`,
        py: `def solve(n):\n    if n % ${a} == 0 and n % ${b} == 0: return 'FizzBuzz'\n    if n % ${a} == 0: return 'Fizz'\n    if n % ${b} == 0: return 'Buzz'\n    return str(n)`,
        js: `function solve(n) {\n  if (n % ${a} === 0 && n % ${b} === 0) return 'FizzBuzz';\n  if (n % ${a} === 0) return 'Fizz';\n  if (n % ${b} === 0) return 'Buzz';\n  return String(n);\n}`,
        g: (i) => [i === 0 ? a * b : R(1, 70)],
      };
    },
  },
  {
    id: 'grade',
    cat: 'Basics & Control Flow',
    diff: 'Easy',
    tags: 'grade score thresholds conditions if else basics',
    args: ['score'],
    ty: ['int'],
    ret: 'str',
    mk() {
      const a = R(80, 95);
      const b = R(50, 75);
      return {
        q: `Return "A" if score >= ${a}, "B" if score >= ${b}, else "C".`,
        py: `def solve(score):\n    if score >= ${a}: return 'A'\n    if score >= ${b}: return 'B'\n    return 'C'`,
        js: `function solve(score) {\n  if (score >= ${a}) return 'A';\n  if (score >= ${b}) return 'B';\n  return 'C';\n}`,
        g: (i) => [i === 0 ? 0 : R(0, 100)],
      };
    },
  },
  {
    id: 'clamp',
    cat: 'Basics & Control Flow',
    diff: 'Easy',
    tags: 'clamp bounds conditions min max range basics',
    args: ['x'],
    ty: ['int'],
    ret: 'int',
    mk() {
      const lo = R(5, 20);
      const hi = lo + R(25, 60);
      return {
        q: `Clamp x into the closed interval [${lo}, ${hi}].`,
        py: `def solve(x):\n    if x < ${lo}: return ${lo}\n    if x > ${hi}: return ${hi}\n    return x`,
        js: `function solve(x) {\n  if (x < ${lo}) return ${lo};\n  if (x > ${hi}) return ${hi};\n  return x;\n}`,
        g: (i) => [i === 0 ? lo - 5 : R(-20, hi + 30)],
      };
    },
  },
  {
    id: 'leap',
    cat: 'Basics & Control Flow',
    diff: 'Easy',
    tags: 'leap year calendar modulo conditions basics',
    args: ['year'],
    ty: ['int'],
    ret: 'bool',
    mk() {
      return {
        q: 'Return True if year is a leap year (divisible by 400, or divisible by 4 and not 100), else False.',
        py: `def solve(year):\n    if year % 400 == 0: return True\n    if year % 100 == 0: return False\n    return year % 4 == 0`,
        js: `function solve(year) {\n  if (year % 400 === 0) return true;\n  if (year % 100 === 0) return false;\n  return year % 4 === 0;\n}`,
        g: (i) => [[1900, 2000, 2024, 2023, 2100, 1600, 2028, 2019, 2004, 1800][i % 10] || R(1800, 2400)],
      };
    },
  },
  {
    id: 'loopstep',
    cat: 'Basics & Control Flow',
    diff: 'Easy',
    tags: 'loops step counters arithmetic sum basics',
    args: ['n'],
    ty: ['int'],
    ret: 'int',
    mk() {
      const k = R(2, 5);
      return {
        q: `Return the sum of every ${k}-th positive integer from ${k} up to n (inclusive, n >= 0).`,
        py: `def solve(n):\n    total = 0\n    i = ${k}\n    while i <= n:\n        total += i\n        i += ${k}\n    return total`,
        js: `function solve(n) {\n  let total = 0;\n  for (let i = ${k}; i <= n; i += ${k}) total += i;\n  return total;\n}`,
        g: (i) => [i === 0 ? 0 : R(1, 50)],
      };
    },
  },

  // -------- MATH & NUMBER THEORY --------
  {
    id: 'fact',
    cat: 'Math & Number Theory',
    diff: 'Easy',
    tags: 'factorial product loop math',
    args: ['n'],
    ty: ['int'],
    ret: 'int',
    mk() {
      return {
        q: 'Return n! (0 <= n <= 10).',
        py: `def solve(n):\n    result = 1\n    for i in range(1, n + 1): result *= i\n    return result`,
        js: `function solve(n) {\n  let result = 1;\n  for (let i = 1; i <= n; i++) result *= i;\n  return result;\n}`,
        g: (i) => [i === 0 ? 0 : R(0, 10)],
      };
    },
  },
  {
    id: 'digits',
    cat: 'Math & Number Theory',
    diff: 'Easy',
    tags: 'digits sum modulo division math',
    args: ['n'],
    ty: ['int'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the sum of digits of non-negative integer n.',
        py: `def solve(n):\n    total = 0\n    while n > 0:\n        total += n % 10\n        n //= 10\n    return total`,
        js: `function solve(n) {\n  let total = 0;\n  while (n > 0) { total += n % 10; n = Math.floor(n / 10); }\n  return total;\n}`,
        g: (i) => [i === 0 ? 0 : R(1, 99999)],
      };
    },
  },
  {
    id: 'revint',
    cat: 'Math & Number Theory',
    diff: 'Easy',
    tags: 'digits reverse modulo integer math',
    args: ['n'],
    ty: ['int'],
    ret: 'int',
    mk() {
      return {
        q: 'Reverse the digits of non-negative integer n (drop leading zeros in the reversed number).',
        py: `def solve(n):\n    ans = 0\n    while n > 0:\n        ans = ans * 10 + n % 10\n        n //= 10\n    return ans`,
        js: `function solve(n) {\n  let ans = 0;\n  while (n > 0) { ans = ans * 10 + (n % 10); n = Math.floor(n / 10); }\n  return ans;\n}`,
        g: (i) => [i === 0 ? 1200 : R(0, 99999)],
      };
    },
  },
  {
    id: 'pow2',
    cat: 'Math & Number Theory',
    diff: 'Easy',
    tags: 'pow2 power two binary bits math',
    args: ['n'],
    ty: ['int'],
    ret: 'bool',
    mk() {
      return {
        q: 'Return True if positive integer n is an exact power of 2, else False.',
        py: `def solve(n):\n    if n <= 0: return False\n    while n % 2 == 0:\n        n //= 2\n    return n == 1`,
        js: `function solve(n) {\n  if (n <= 0) return false;\n  while (n % 2 === 0) n /= 2;\n  return n === 1;\n}`,
        g: (i) => [[0, 1, 2, 3, 4, 6, 8, 12, 16, 32, 48, 64][i % 12] ?? R(1, 100)],
      };
    },
  },
  {
    id: 'prime',
    cat: 'Math & Number Theory',
    diff: 'Medium',
    tags: 'prime number divisor math',
    args: ['n'],
    ty: ['int'],
    ret: 'bool',
    mk() {
      return {
        q: 'Return True if n is prime, else False.',
        py: `def solve(n):\n    if n < 2: return False\n    for i in range(2, n):\n        if n % i == 0: return False\n    return True`,
        js: `function solve(n) {\n  if (n < 2) return false;\n  for (let i = 2; i < n; i++) if (n % i === 0) return false;\n  return true;\n}`,
        g: (i) => [i === 0 ? 1 : R(0, 80)],
      };
    },
  },
  {
    id: 'gcd',
    cat: 'Math & Number Theory',
    diff: 'Medium',
    tags: 'gcd greatest common divisor euclid math',
    args: ['a', 'b'],
    ty: ['int', 'int'],
    ret: 'int',
    mk() {
      return {
        q: 'Return greatest common divisor (GCD) of positive integers a and b.',
        py: `def solve(a, b):\n    while b != 0:\n        a, b = b, a % b\n    return a`,
        js: `function solve(a, b) {\n  while (b !== 0) { const t = b; b = a % b; a = t; }\n  return a;\n}`,
        g: () => [R(1, 80), R(1, 80)],
      };
    },
  },
  {
    id: 'lcm',
    cat: 'Math & Number Theory',
    diff: 'Medium',
    tags: 'lcm least common multiple gcd math',
    args: ['a', 'b'],
    ty: ['int', 'int'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the least common multiple (LCM) of positive integers a and b.',
        py: `def solve(a, b):\n    x, y = a, b\n    while y != 0:\n        x, y = y, x % y\n    return (a * b) // x`,
        js: `function solve(a, b) {\n  let x = a, y = b;\n  while (y !== 0) { const t = y; y = x % y; x = t; }\n  return Math.floor((a * b) / x);\n}`,
        g: () => [R(1, 30), R(1, 30)],
      };
    },
  },
  {
    id: 'setbits',
    cat: 'Math & Number Theory',
    diff: 'Medium',
    tags: 'setbits binary bits popcount bitwise math',
    args: ['n'],
    ty: ['int'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the number of 1 bits in the binary representation of non-negative integer n.',
        py: `def solve(n):\n    c = 0\n    while n > 0:\n        c += n % 2\n        n //= 2\n    return c`,
        js: `function solve(n) {\n  let c = 0;\n  while (n > 0) { c += n % 2; n = Math.floor(n / 2); }\n  return c;\n}`,
        g: (i) => [i === 0 ? 0 : R(1, 255)],
      };
    },
  },
  {
    id: 'armstrong',
    cat: 'Math & Number Theory',
    diff: 'Hard',
    tags: 'armstrong digits power number theory math',
    args: ['n'],
    ty: ['int'],
    ret: 'bool',
    mk() {
      return {
        q: 'Return True if non-negative n equals the sum of its digits raised to the power of digit count.',
        py: `def solve(n):\n    if n < 0: return False\n    s = str(n)\n    k = len(s)\n    t = 0\n    x = n\n    if x == 0: return True\n    while x > 0:\n        d = x % 10\n        t += d ** k\n        x //= 10\n    return t == n`,
        js: `function solve(n) {\n  if (n < 0) return false;\n  if (n === 0) return true;\n  const k = String(n).length;\n  let t = 0, x = n;\n  while (x > 0) { t += (x % 10) ** k; x = Math.floor(x / 10); }\n  return t === n;\n}`,
        g: (i) => [[0, 1, 153, 370, 371, 407, 120, 9474, 9475, 10][i % 10] ?? R(10, 500)],
      };
    },
  },
  {
    id: 'trailing',
    cat: 'Math & Number Theory',
    diff: 'Hard',
    tags: 'trailing zeros factorial factors math',
    args: ['n'],
    ty: ['int'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the number of trailing zeros in n! (0 <= n <= 5000).',
        py: `def solve(n):\n    zeros = 0\n    p = 5\n    while p <= n:\n        zeros += n // p\n        p *= 5\n    return zeros`,
        js: `function solve(n) {\n  let zeros = 0, p = 5;\n  while (p <= n) { zeros += Math.floor(n / p); p *= 5; }\n  return zeros;\n}`,
        g: (i) => [i === 0 ? 0 : R(1, 300)],
      };
    },
  },

  // -------- LISTS / ARRAYS --------
  {
    id: 'sumdiv',
    cat: 'Lists & Arrays',
    diff: 'Easy',
    tags: 'sumdiv sum divisible modulo remainder lists arrays',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      const k = R(2, 9);
      return {
        q: `Return the sum of all numbers in nums divisible by ${k} (0 if none).`,
        py: `def solve(nums):\n    total = 0\n    for x in nums:\n        if x % ${k} == 0:\n            total += x\n    return total`,
        js: `function solve(nums) {\n  let total = 0;\n  for (const x of nums) if (x % ${k} === 0) total += x;\n  return total;\n}`,
        g: (i) => [i === 0 ? [] : L(R(3, 9), 1, 40)],
      };
    },
  },
  {
    id: 'countgt',
    cat: 'Lists & Arrays',
    diff: 'Easy',
    tags: 'countgt count greater compare filter lists arrays',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      const t = R(5, 25);
      return {
        q: `Return how many numbers in nums are greater than ${t}.`,
        py: `def solve(nums):\n    count = 0\n    for x in nums:\n        if x > ${t}:\n            count += 1\n    return count`,
        js: `function solve(nums) {\n  let count = 0;\n  for (const x of nums) if (x > ${t}) count++;\n  return count;\n}`,
        g: (i) => [i === 0 ? [] : L(R(3, 9), 1, 40)],
      };
    },
  },
  {
    id: 'range',
    cat: 'Lists & Arrays',
    diff: 'Easy',
    tags: 'range minimum maximum difference spread lists arrays',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the difference between largest and smallest number in nums (never empty).',
        py: `def solve(nums):\n    lo = nums[0]\n    hi = nums[0]\n    for x in nums:\n        if x < lo: lo = x\n        if x > hi: hi = x\n    return hi - lo`,
        js: `function solve(nums) {\n  let lo = nums[0], hi = nums[0];\n  for (const x of nums) { if (x < lo) lo = x; if (x > hi) hi = x; }\n  return hi - lo;\n}`,
        g: (i) => [L(i === 0 ? 1 : R(2, 8), -20, 50)],
      };
    },
  },
  {
    id: 'evens',
    cat: 'Lists & Arrays',
    diff: 'Easy',
    tags: 'evens filter even list lists arrays',
    args: ['nums'],
    ty: ['list'],
    ret: 'list',
    mk() {
      return {
        q: 'Return a new list with only the even numbers of nums in original order.',
        py: `def solve(nums):\n    result = []\n    for x in nums:\n        if x % 2 == 0: result.append(x)\n    return result`,
        js: `function solve(nums) {\n  const result = [];\n  for (const x of nums) if (x % 2 === 0) result.push(x);\n  return result;\n}`,
        g: (i) => [i === 0 ? [] : L(R(3, 9), 1, 30)],
      };
    },
  },
  {
    id: 'prefix',
    cat: 'Lists & Arrays',
    diff: 'Easy',
    tags: 'prefix running total cumulative sum lists arrays',
    args: ['nums'],
    ty: ['list'],
    ret: 'list',
    mk() {
      return {
        q: 'Return running prefix sums of nums.',
        py: `def solve(nums):\n    result = []\n    total = 0\n    for x in nums:\n        total += x\n        result.append(total)\n    return result`,
        js: `function solve(nums) {\n  const result = []; let total = 0;\n  for (const x of nums) { total += x; result.push(total); }\n  return result;\n}`,
        g: (i) => [i === 0 ? [] : L(R(2, 8), 1, 20)],
      };
    },
  },
  {
    id: 'secondmax',
    cat: 'Lists & Arrays',
    diff: 'Easy',
    tags: 'secondmax second largest distinct lists arrays',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the second largest distinct integer in nums, or -1 if fewer than 2 distinct integers exist.',
        py: `def solve(nums):\n    first = -1000000\n    second = -1000000\n    for x in nums:\n        if x > first:\n            second = first\n            first = x\n        elif x > second and x < first:\n            second = x\n    if second == -1000000: return -1\n    return second`,
        js: `function solve(nums) {\n  let first = -1000000, second = -1000000;\n  for (const x of nums) {\n    if (x > first) { second = first; first = x; }\n    else if (x > second && x < first) second = x;\n  }\n  return second === -1000000 ? -1 : second;\n}`,
        g: (i) => [i === 0 ? [5, 5, 5] : L(R(2, 8), 1, 40)],
      };
    },
  },
  {
    id: 'missing',
    cat: 'Lists & Arrays',
    diff: 'Easy',
    tags: 'missing number sequence gap lists arrays',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      return {
        q: 'nums has n distinct integers taken from 0..n. Return the one missing integer.',
        py: `def solve(nums):\n    n = len(nums)\n    expected = n * (n + 1) // 2\n    actual = 0\n    for x in nums: actual += x\n    return expected - actual`,
        js: `function solve(nums) {\n  const n = nums.length;\n  let actual = 0;\n  for (const x of nums) actual += x;\n  return Math.floor((n * (n + 1)) / 2) - actual;\n}`,
        g: (i) => {
          const n = i === 0 ? 1 : R(3, 8);
          const miss = R(0, n);
          const arr = Array.from({ length: n + 1 }, (_, k) => k).filter((x) => x !== miss);
          arr.sort(() => Math.random() - 0.5);
          return [arr];
        },
      };
    },
  },
  {
    id: 'dedup',
    cat: 'Lists & Arrays',
    diff: 'Medium',
    tags: 'dedup unique remove duplicates lists arrays',
    args: ['nums'],
    ty: ['list'],
    ret: 'list',
    mk() {
      return {
        q: 'Return nums with duplicate integers removed while preserving first-seen order.',
        py: `def solve(nums):\n    seen = set()\n    out = []\n    for x in nums:\n        if x not in seen:\n            seen.add(x)\n            out.append(x)\n    return out`,
        js: `function solve(nums) {\n  const seen = new Set();\n  const out = [];\n  for (const x of nums) {\n    if (!seen.has(x)) { seen.add(x); out.push(x); }\n  }\n  return out;\n}`,
        g: (i) => [i === 0 ? [] : L(R(4, 10), 1, 5)],
      };
    },
  },
  {
    id: 'rotate',
    cat: 'Lists & Arrays',
    diff: 'Medium',
    tags: 'rotate shift circular lists arrays',
    args: ['nums'],
    ty: ['list'],
    ret: 'list',
    mk() {
      const k = R(1, 4);
      return {
        q: `Rotate non-empty list nums to the right by ${k} step(s).`,
        py: `def solve(nums):\n    n = len(nums)\n    if n == 0: return []\n    s = ${k} % n\n    return nums[n - s:] + nums[:n - s]`,
        js: `function solve(nums) {\n  const n = nums.length;\n  if (n === 0) return [];\n  const s = ${k} % n;\n  return nums.slice(n - s).concat(nums.slice(0, n - s));\n}`,
        g: (i) => [L(i === 0 ? 1 : R(2, 8), 1, 20)],
      };
    },
  },
  {
    id: 'merge',
    cat: 'Lists & Arrays',
    diff: 'Medium',
    tags: 'merge sorted two pointers lists arrays',
    args: ['a', 'b'],
    ty: ['list', 'list'],
    ret: 'list',
    mk() {
      return {
        q: 'Merge two non-decreasing sorted lists a and b into one sorted list.',
        py: `def solve(a, b):\n    i = 0\n    j = 0\n    out = []\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            out.append(a[i])\n            i += 1\n        else:\n            out.append(b[j])\n            j += 1\n    while i < len(a):\n        out.append(a[i])\n        i += 1\n    while j < len(b):\n        out.append(b[j])\n        j += 1\n    return out`,
        js: `function solve(a, b) {\n  let i = 0, j = 0;\n  const out = [];\n  while (i < a.length && j < b.length) {\n    if (a[i] <= b[j]) out.push(a[i++]);\n    else out.push(b[j++]);\n  }\n  while (i < a.length) out.push(a[i++]);\n  while (j < b.length) out.push(b[j++]);\n  return out;\n}`,
        g: (i) => {
          const mkS = () => L(R(1, 5), 1, 25).sort((p, q) => p - q);
          return i === 0 ? [[], [1, 3]] : [mkS(), mkS()];
        },
      };
    },
  },
  {
    id: 'sliding',
    cat: 'Lists & Arrays',
    diff: 'Medium',
    tags: 'sliding window max sum subarray lists arrays',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      const k = R(2, 4);
      return {
        q: `Return the maximum sum of any contiguous subarray of length ${k} (0 if len(nums) < ${k}).`,
        py: `def solve(nums):\n    if len(nums) < ${k}: return 0\n    cur = 0\n    for i in range(${k}): cur += nums[i]\n    best = cur\n    for i in range(${k}, len(nums)):\n        cur += nums[i] - nums[i - ${k}]\n        if cur > best: best = cur\n    return best`,
        js: `function solve(nums) {\n  if (nums.length < ${k}) return 0;\n  let cur = 0;\n  for (let i = 0; i < ${k}; i++) cur += nums[i];\n  let best = cur;\n  for (let i = ${k}; i < nums.length; i++) {\n    cur += nums[i] - nums[i - ${k}];\n    if (cur > best) best = cur;\n  }\n  return best;\n}`,
        g: (i) => [L(i === 0 ? k : R(k, 9), -5, 25)],
      };
    },
  },
  {
    id: 'twosum',
    cat: 'Lists & Arrays',
    diff: 'Medium',
    tags: 'twosum pair hash map target lists arrays',
    args: ['nums'],
    ty: ['list'],
    ret: 'bool',
    mk() {
      const target = R(10, 30);
      return {
        q: `Return True if any two distinct indices in nums sum to ${target}, else False.`,
        py: `def solve(nums):\n    seen = set()\n    for x in nums:\n        if ${target} - x in seen: return True\n        seen.add(x)\n    return False`,
        js: `function solve(nums) {\n  const seen = new Set();\n  for (const x of nums) {\n    if (seen.has(${target} - x)) return true;\n    seen.add(x);\n  }\n  return false;\n}`,
        g: (i) => {
          if (i === 1) {
            const x = R(2, target - 2);
            return [[3, x, 7, target - x]];
          }
          return [L(i === 0 ? 1 : R(3, 8), 1, target)];
        },
      };
    },
  },
  {
    id: 'product',
    cat: 'Lists & Arrays',
    diff: 'Hard',
    tags: 'product except self prefix suffix lists arrays',
    args: ['nums'],
    ty: ['list'],
    ret: 'list',
    mk() {
      return {
        q: 'Return an array where answer[i] equals the product of all elements in nums except nums[i].',
        py: `def solve(nums):\n    n = len(nums)\n    res = [1] * n\n    left = 1\n    for i in range(n):\n        res[i] = left\n        left *= nums[i]\n    right = 1\n    for i in range(n - 1, -1, -1):\n        res[i] *= right\n        right *= nums[i]\n    return res`,
        js: `function solve(nums) {\n  const n = nums.length;\n  const res = new Array(n).fill(1);\n  let left = 1;\n  for (let i = 0; i < n; i++) { res[i] = left; left *= nums[i]; }\n  let right = 1;\n  for (let i = n - 1; i >= 0; i--) { res[i] *= right; right *= nums[i]; }\n  return res;\n}`,
        g: (i) => [L(i === 0 ? 2 : R(2, 6), 0, 5)],
      };
    },
  },
  {
    id: 'trapwater',
    cat: 'Lists & Arrays',
    diff: 'Hard',
    tags: 'trapwater rainwater two pointers stacks lists arrays',
    args: ['h'],
    ty: ['list'],
    ret: 'int',
    mk() {
      return {
        q: 'Given elevation map heights h, compute total units of rainwater trapped after raining.',
        py: `def solve(h):\n    if len(h) < 3: return 0\n    l = 0\n    r = len(h) - 1\n    lmax = 0\n    rmax = 0\n    water = 0\n    while l < r:\n        if h[l] < h[r]:\n            if h[l] >= lmax: lmax = h[l]\n            else: water += lmax - h[l]\n            l += 1\n        else:\n            if h[r] >= rmax: rmax = h[r]\n            else: water += rmax - h[r]\n            r -= 1\n    return water`,
        js: `function solve(h) {\n  if (h.length < 3) return 0;\n  let l = 0, r = h.length - 1, lmax = 0, rmax = 0, water = 0;\n  while (l < r) {\n    if (h[l] < h[r]) {\n      if (h[l] >= lmax) lmax = h[l];\n      else water += lmax - h[l];\n      l++;\n    } else {\n      if (h[r] >= rmax) rmax = h[r];\n      else water += rmax - h[r];\n      r--;\n    }\n  }\n  return water;\n}`,
        g: (i) => [L(i === 0 ? 4 : R(4, 9), 0, 6)],
      };
    },
  },

  // -------- STRINGS & TEXT --------
  {
    id: 'vowels',
    cat: 'Strings & Text',
    diff: 'Easy',
    tags: 'vowels count characters string',
    args: ['s'],
    ty: ['str'],
    ret: 'int',
    mk() {
      return {
        q: 'Return count of vowels (a, e, i, o, u) in lowercase string s.',
        py: `def solve(s):\n    count = 0\n    for ch in s:\n        if ch in 'aeiou': count += 1\n    return count`,
        js: `function solve(s) {\n  let count = 0;\n  for (const ch of s) if ('aeiou'.includes(ch)) count++;\n  return count;\n}`,
        g: (i) => [i === 0 ? '' : W(R(1, 10))],
      };
    },
  },
  {
    id: 'palin',
    cat: 'Strings & Text',
    diff: 'Easy',
    tags: 'palindrome string compare symmetry',
    args: ['s'],
    ty: ['str'],
    ret: 'bool',
    mk() {
      return {
        q: 'Return True if s is a palindrome, else False.',
        py: `def solve(s):\n    n = len(s)\n    for i in range(n // 2):\n        if s[i] != s[n - 1 - i]: return False\n    return True`,
        js: `function solve(s) {\n  const n = s.length;\n  for (let i = 0; i < Math.floor(n / 2); i++) if (s[i] !== s[n - 1 - i]) return false;\n  return true;\n}`,
        g: (i) => {
          if (i === 0) return [''];
          if (i % 2) {
            const h = W(R(1, 4));
            return [h + (R(0, 1) ? 'a' : '') + [...h].reverse().join('')];
          }
          return [W(R(2, 6))];
        },
      };
    },
  },
  {
    id: 'rev',
    cat: 'Strings & Text',
    diff: 'Easy',
    tags: 'reverse string characters',
    args: ['s'],
    ty: ['str'],
    ret: 'str',
    mk() {
      return {
        q: 'Return string s reversed.',
        py: `def solve(s):\n    result = ''\n    for ch in s: result = ch + result\n    return result`,
        js: `function solve(s) {\n  let result = '';\n  for (const ch of s) result = ch + result;\n  return result;\n}`,
        g: (i) => [i === 0 ? '' : W(R(1, 9))],
      };
    },
  },
  {
    id: 'anagram',
    cat: 'Strings & Text',
    diff: 'Medium',
    tags: 'anagram char frequency match string',
    args: ['a', 'b'],
    ty: ['str', 'str'],
    ret: 'bool',
    mk() {
      return {
        q: 'Return True if lowercase strings a and b are anagrams, else False.',
        py: `def solve(a, b):\n    if len(a) != len(b): return False\n    cnt = {}\n    for ch in a: cnt[ch] = cnt.get(ch, 0) + 1\n    for ch in b:\n        if cnt.get(ch, 0) == 0: return False\n        cnt[ch] -= 1\n    return True`,
        js: `function solve(a, b) {\n  if (a.length !== b.length) return false;\n  const cnt = {};\n  for (const ch of a) cnt[ch] = (cnt[ch] || 0) + 1;\n  for (const ch of b) {\n    if (!cnt[ch]) return false;\n    cnt[ch]--;\n  }\n  return true;\n}`,
        g: (i) => {
          if (i === 0) return ['', ''];
          const s = W(R(3, 6));
          if (i % 2) return [s, [...s].sort().join('')];
          return [s, W(s.length)];
        },
      };
    },
  },
  {
    id: 'firstuniq',
    cat: 'Strings & Text',
    diff: 'Medium',
    tags: 'firstuniq unique non repeating char string',
    args: ['s'],
    ty: ['str'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the index of the first non-repeating character in s, or -1 if all characters repeat.',
        py: `def solve(s):\n    cnt = {}\n    for ch in s: cnt[ch] = cnt.get(ch, 0) + 1\n    for i in range(len(s)):\n        if cnt[s[i]] == 1: return i\n    return -1`,
        js: `function solve(s) {\n  const cnt = {};\n  for (const ch of s) cnt[ch] = (cnt[ch] || 0) + 1;\n  for (let i = 0; i < s.length; i++) if (cnt[s[i]] === 1) return i;\n  return -1;\n}`,
        g: (i) => [i === 0 ? 'aabbcc' : W(R(3, 8), 'abcd')],
      };
    },
  },
  {
    id: 'isogram',
    cat: 'Strings & Text',
    diff: 'Easy',
    tags: 'isogram unique letters string',
    args: ['s'],
    ty: ['str'],
    ret: 'bool',
    mk() {
      return {
        q: 'Return True if string s has no repeated characters (isogram), else False.',
        py: `def solve(s):\n    seen = set()\n    for ch in s:\n        if ch in seen: return False\n        seen.add(ch)\n    return True`,
        js: `function solve(s) {\n  const seen = new Set();\n  for (const ch of s) { if (seen.has(ch)) return false; seen.add(ch); }\n  return true;\n}`,
        g: (i) => [i === 0 ? '' : W(R(2, 6), 'abcdefg')],
      };
    },
  },
  {
    id: 'compress',
    cat: 'Strings & Text',
    diff: 'Hard',
    tags: 'compress run length encoding rle string',
    args: ['s'],
    ty: ['str'],
    ret: 'str',
    mk() {
      return {
        q: 'Run-length encode string s (e.g. "aaabb" -> "a3b2", "" -> "").',
        py: `def solve(s):\n    if len(s) == 0: return ''\n    out = ''\n    cur = s[0]\n    cnt = 1\n    for i in range(1, len(s)):\n        if s[i] == cur:\n            cnt += 1\n        else:\n            out += cur + str(cnt)\n            cur = s[i]\n            cnt = 1\n    return out + cur + str(cnt)`,
        js: `function solve(s) {\n  if (!s.length) return '';\n  let out = '', cur = s[0], cnt = 1;\n  for (let i = 1; i < s.length; i++) {\n    if (s[i] === cur) cnt++;\n    else { out += cur + cnt; cur = s[i]; cnt = 1; }\n  }\n  return out + cur + cnt;\n}`,
        g: (i) => [i === 0 ? '' : W(R(3, 9), 'abc')],
      };
    },
  },
  {
    id: 'words',
    cat: 'Strings & Text',
    diff: 'Medium',
    tags: 'words longest word split string',
    args: ['s'],
    ty: ['str'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the length of the longest space-separated word in s (0 if empty).',
        py: `def solve(s):\n    parts = s.split()\n    best = 0\n    for w in parts:\n        if len(w) > best: best = len(w)\n    return best`,
        js: `function solve(s) {\n  const parts = s.trim() ? s.trim().split(/\\s+/) : [];\n  let best = 0;\n  for (const w of parts) if (w.length > best) best = w.length;\n  return best;\n}`,
        g: (i) => {
          if (i === 0) return [''];
          const words = Array.from({ length: R(1, 5) }, () => W(R(2, 8)));
          return [words.join(' ')];
        },
      };
    },
  },
  {
    id: 'camel',
    cat: 'Strings & Text',
    diff: 'Medium',
    tags: 'camel snake case split string formatting',
    args: ['s'],
    ty: ['str'],
    ret: 'str',
    mk() {
      return {
        q: 'Convert snake_case string s to camelCase (e.g. "hello_world_app" -> "helloWorldApp").',
        py: `def solve(s):\n    parts = s.split('_')\n    if not s: return ''\n    out = parts[0]\n    for i in range(1, len(parts)):\n        w = parts[i]\n        if len(w) > 0:\n            out += w[0].upper() + w[1:]\n    return out`,
        js: `function solve(s) {\n  if (!s) return '';\n  const parts = s.split('_');\n  let out = parts[0];\n  for (let i = 1; i < parts.length; i++) {\n    const w = parts[i];\n    if (w.length) out += w[0].toUpperCase() + w.slice(1);\n  }\n  return out;\n}`,
        g: (i) => {
          if (i === 0) return [''];
          const segs = Array.from({ length: R(1, 4) }, () => W(R(2, 5)));
          return [segs.join('_')];
        },
      };
    },
  },

  // -------- SEARCHING & SORTING --------
  {
    id: 'binsearch',
    cat: 'Searching & Sorting',
    diff: 'Medium',
    tags: 'binsearch binary search sorted target',
    args: ['nums', 'target'],
    ty: ['list', 'int'],
    ret: 'int',
    mk() {
      return {
        q: 'Using binary search on sorted list nums, return index of target or -1 if missing.',
        py: `def solve(nums, target):\n    lo = 0\n    hi = len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target: return mid\n        if nums[mid] < target: lo = mid + 1\n        else: hi = mid - 1\n    return -1`,
        js: `function solve(nums, target) {\n  let lo = 0, hi = nums.length - 1;\n  while (lo <= hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[mid] < target) lo = mid + 1;\n    else hi = mid - 1;\n  }\n  return -1;\n}`,
        g: (i) => {
          const s = [...new Set(L(R(3, 9), 1, 40))].sort((a, b) => a - b);
          const target = i % 2 === 0 && s.length ? s[R(0, s.length - 1)] : R(1, 42);
          return [i === 0 ? [] : s, target];
        },
      };
    },
  },
  {
    id: 'issorted',
    cat: 'Searching & Sorting',
    diff: 'Easy',
    tags: 'issorted check sorted array searching',
    args: ['nums'],
    ty: ['list'],
    ret: 'bool',
    mk() {
      return {
        q: 'Return True if nums is sorted in non-decreasing order, else False.',
        py: `def solve(nums):\n    for i in range(1, len(nums)):\n        if nums[i] < nums[i - 1]: return False\n    return True`,
        js: `function solve(nums) {\n  for (let i = 1; i < nums.length; i++) if (nums[i] < nums[i - 1]) return false;\n  return true;\n}`,
        g: (i) => {
          const arr = L(R(2, 7), 1, 30);
          if (i % 2 === 0) arr.sort((a, b) => a - b);
          return [i === 0 ? [] : arr];
        },
      };
    },
  },
  {
    id: 'swaps',
    cat: 'Searching & Sorting',
    diff: 'Hard',
    tags: 'swaps inversions bubble sort searching sorting',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the number of inversion pairs (i < j and nums[i] > nums[j]) in nums.',
        py: `def solve(nums):\n    inv = 0\n    n = len(nums)\n    for i in range(n):\n        for j in range(i + 1, n):\n            if nums[i] > nums[j]: inv += 1\n    return inv`,
        js: `function solve(nums) {\n  let inv = 0;\n  for (let i = 0; i < nums.length; i++) {\n    for (let j = i + 1; j < nums.length; j++) if (nums[i] > nums[j]) inv++;\n  }\n  return inv;\n}`,
        g: (i) => [L(i === 0 ? 1 : R(3, 7), 1, 20)],
      };
    },
  },
  {
    id: 'peak',
    cat: 'Searching & Sorting',
    diff: 'Medium',
    tags: 'peak element mountain binary search sorting',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the index of the first element in non-empty nums that is strictly >= both neighbors.',
        py: `def solve(nums):\n    n = len(nums)\n    for i in range(n):\n        okL = (i == 0 or nums[i] >= nums[i - 1])\n        okR = (i == n - 1 or nums[i] >= nums[i + 1])\n        if okL and okR: return i\n    return 0`,
        js: `function solve(nums) {\n  const n = nums.length;\n  for (let i = 0; i < n; i++) {\n    if ((i === 0 || nums[i] >= nums[i - 1]) && (i === n - 1 || nums[i] >= nums[i + 1])) return i;\n  }\n  return 0;\n}`,
        g: () => [L(R(1, 8), 1, 30)],
      };
    },
  },
  {
    id: 'firstlast',
    cat: 'Searching & Sorting',
    diff: 'Medium',
    tags: 'firstlast span target binary search sorting',
    args: ['nums', 'target'],
    ty: ['list', 'int'],
    ret: 'int',
    mk() {
      return {
        q: 'Return (last_index - first_index + 1) of target in sorted list nums (0 if not present).',
        py: `def solve(nums, target):\n    cnt = 0\n    for x in nums:\n        if x == target: cnt += 1\n    return cnt`,
        js: `function solve(nums, target) {\n  let cnt = 0;\n  for (const x of nums) if (x === target) cnt++;\n  return cnt;\n}`,
        g: () => {
          const s = L(R(3, 9), 1, 6).sort((a, b) => a - b);
          return [s, s[R(0, s.length - 1)]];
        },
      };
    },
  },

  // -------- FUNCTIONS & RECURSION --------
  {
    id: 'fib',
    cat: 'Functions & Recursion',
    diff: 'Medium',
    tags: 'fibonacci sequence loop recursion dp',
    args: ['n'],
    ty: ['int'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the n-th Fibonacci number: fib(0)=0, fib(1)=1 (0 <= n <= 15).',
        py: `def solve(n):\n    a, b = 0, 1\n    for i in range(n):\n        a, b = b, a + b\n    return a`,
        js: `function solve(n) {\n  let a = 0, b = 1;\n  for (let i = 0; i < n; i++) { const c = a + b; a = b; b = c; }\n  return a;\n}`,
        g: (i) => [i === 0 ? 0 : R(0, 15)],
      };
    },
  },
  {
    id: 'recpow',
    cat: 'Functions & Recursion',
    diff: 'Medium',
    tags: 'recpow power recursion divide conquer mod',
    args: ['base', 'exp'],
    ty: ['int', 'int'],
    ret: 'int',
    mk() {
      const mod = 1000;
      return {
        q: `Compute (base ** exp) % ${mod} using fast recursive or binary exponentiation (exp >= 0).`,
        py: `def solve(base, exp):\n    if exp == 0: return 1\n    half = solve(base, exp // 2)\n    ans = (half * half) % ${mod}\n    if exp % 2 == 1: ans = (ans * base) % ${mod}\n    return ans`,
        js: `function solve(base, exp) {\n  if (exp === 0) return 1;\n  const half = solve(base, Math.floor(exp / 2));\n  let ans = (half * half) % ${mod};\n  if (exp % 2 === 1) ans = (ans * (base % ${mod})) % ${mod};\n  return ans;\n}`,
        g: (i) => [R(2, 9), i === 0 ? 0 : R(1, 15)],
      };
    },
  },
  {
    id: 'digitalroot',
    cat: 'Functions & Recursion',
    diff: 'Easy',
    tags: 'digitalroot collapse digits recursion',
    args: ['n'],
    ty: ['int'],
    ret: 'int',
    mk() {
      return {
        q: 'Repeatedly sum the digits of non-negative integer n until a single digit remains (digital root).',
        py: `def solve(n):\n    if n < 10: return n\n    s = 0\n    while n > 0:\n        s += n % 10\n        n //= 10\n    return solve(s)`,
        js: `function solve(n) {\n  if (n < 10) return n;\n  let s = 0;\n  while (n > 0) { s += n % 10; n = Math.floor(n / 10); }\n  return solve(s);\n}`,
        g: (i) => [i === 0 ? 0 : R(1, 99999)],
      };
    },
  },
  {
    id: 'collatz',
    cat: 'Functions & Recursion',
    diff: 'Medium',
    tags: 'collatz steps recursion loops math',
    args: ['n'],
    ty: ['int'],
    ret: 'int',
    mk() {
      return {
        q: 'Return steps to reach 1 from positive n (even -> n//2, odd -> 3*n+1).',
        py: `def solve(n):\n    if n <= 1: return 0\n    if n % 2 == 0: return 1 + solve(n // 2)\n    return 1 + solve(3 * n + 1)`,
        js: `function solve(n) {\n  if (n <= 1) return 0;\n  return n % 2 === 0 ? 1 + solve(n / 2) : 1 + solve(3 * n + 1);\n}`,
        g: (i) => [i === 0 ? 1 : R(2, 40)],
      };
    },
  },

  // -------- STACKS, QUEUES & HASHMAPS --------
  {
    id: 'parens',
    cat: 'Stacks, Queues & Maps',
    diff: 'Medium',
    tags: 'parens brackets stack valid',
    args: ['s'],
    ty: ['str'],
    ret: 'bool',
    mk() {
      return {
        q: 'Return True if string s of ()[]{} brackets is balanced and properly nested.',
        py: `def solve(s):\n    st = []\n    mp = {')': '(', ']': '[', '}': '{'}\n    for ch in s:\n        if ch in mp:\n            if not st or st.pop() != mp[ch]: return False\n        else:\n            st.append(ch)\n    return len(st) == 0`,
        js: `function solve(s) {\n  const st = [], mp = { ')': '(', ']': '[', '}': '{' };\n  for (const ch of s) {\n    if (mp[ch]) { if (!st.length || st.pop() !== mp[ch]) return false; }\n    else st.push(ch);\n  }\n  return st.length === 0;\n}`,
        g: (i) => [
          ['', '()', '({[]})', '([)]', '((())', '{[]}()', '][', '[({})]', '(()', '([]){}'][i % 10],
        ],
      };
    },
  },
  {
    id: 'majority',
    cat: 'Stacks, Queues & Maps',
    diff: 'Medium',
    tags: 'majority element hashmap boyer moore',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the element appearing strictly more than len(nums) // 2 times, or -1 if none exists.',
        py: `def solve(nums):\n    cnt = {}\n    for x in nums: cnt[x] = cnt.get(x, 0) + 1\n    half = len(nums) // 2\n    for k in cnt:\n        if cnt[k] > half: return k\n    return -1`,
        js: `function solve(nums) {\n  const cnt = {};\n  for (const x of nums) cnt[x] = (cnt[x] || 0) + 1;\n  const half = Math.floor(nums.length / 2);\n  for (const k of Object.keys(cnt)) if (cnt[k] > half) return Number(k);\n  return -1;\n}`,
        g: (i) => {
          if (i % 2 === 0) {
            const maj = R(1, 5);
            const arr = [maj, maj, maj, R(6, 9), R(6, 9)];
            return [arr.sort(() => Math.random() - 0.5)];
          }
          return [L(R(2, 7), 1, 5)];
        },
      };
    },
  },
  {
    id: 'freqmax',
    cat: 'Stacks, Queues & Maps',
    diff: 'Easy',
    tags: 'freqmax frequency hashmap count',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the maximum frequency count of any single integer in nums (0 if empty).',
        py: `def solve(nums):\n    cnt = {}\n    best = 0\n    for x in nums:\n        cnt[x] = cnt.get(x, 0) + 1\n        if cnt[x] > best: best = cnt[x]\n    return best`,
        js: `function solve(nums) {\n  const cnt = {};\n  let best = 0;\n  for (const x of nums) { cnt[x] = (cnt[x] || 0) + 1; if (cnt[x] > best) best = cnt[x]; }\n  return best;\n}`,
        g: (i) => [i === 0 ? [] : L(R(3, 9), 1, 5)],
      };
    },
  },
  {
    id: 'nextgreater',
    cat: 'Stacks, Queues & Maps',
    diff: 'Hard',
    tags: 'nextgreater monotonic stack',
    args: ['nums'],
    ty: ['list'],
    ret: 'list',
    mk() {
      return {
        q: 'For each element in nums, return the next strictly greater element to its right (-1 if none).',
        py: `def solve(nums):\n    n = len(nums)\n    res = [-1] * n\n    st = []\n    for i in range(n):\n        while st and nums[st[-1]] < nums[i]:\n            idx = st.pop()\n            res[idx] = nums[i]\n        st.append(i)\n    return res`,
        js: `function solve(nums) {\n  const res = new Array(nums.length).fill(-1);\n  const st = [];\n  for (let i = 0; i < nums.length; i++) {\n    while (st.length && nums[st[st.length - 1]] < nums[i]) res[st.pop()] = nums[i];\n    st.push(i);\n  }\n  return res;\n}`,
        g: (i) => [L(i === 0 ? 1 : R(3, 8), 1, 20)],
      };
    },
  },
  {
    id: 'rpn',
    cat: 'Stacks, Queues & Maps',
    diff: 'Hard',
    tags: 'rpn postfix expression stack',
    args: ['expr'],
    ty: ['str'],
    ret: 'int',
    mk() {
      return {
        q: 'Evaluate space-separated Reverse Polish Notation string with integers and +, -, * operators.',
        py: `def solve(expr):\n    st = []\n    for tok in expr.split():\n        if tok == '+':\n            b = st.pop()\n            a = st.pop()\n            st.append(a + b)\n        elif tok == '-':\n            b = st.pop()\n            a = st.pop()\n            st.append(a - b)\n        elif tok == '*':\n            b = st.pop()\n            a = st.pop()\n            st.append(a * b)\n        else:\n            st.append(int(tok))\n    return st[0] if st else 0`,
        js: `function solve(expr) {\n  const st = [];\n  for (const tok of expr.trim().split(/\\s+/)) {\n    if (tok === '+') { const b = st.pop(); st.push(st.pop() + b); }\n    else if (tok === '-') { const b = st.pop(); st.push(st.pop() - b); }\n    else if (tok === '*') { const b = st.pop(); st.push(st.pop() * b); }\n    else if (tok) st.push(parseInt(tok, 10));\n  }\n  return st.length ? st[0] : 0;\n}`,
        g: (i) => [
          [
            '2 3 +',
            '5 1 2 + 4 * + 3 -',
            '4 13 5 - +',
            '10 2 - 3 *',
            '7 8 * 4 +',
            '9 3 - 2 +',
            '3 4 + 5 6 + *',
            '15 3 2 * -',
            '1 2 + 3 + 4 +',
            '8 2 3 * - 5 +',
          ][i % 10],
        ],
      };
    },
  },

  // -------- DP & GREEDY --------
  {
    id: 'kadane',
    cat: 'DP & Greedy',
    diff: 'Hard',
    tags: 'kadane subarray max dp greedy',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      return {
        q: 'Return the maximum possible sum of a non-empty contiguous subarray in nums (Kadane).',
        py: `def solve(nums):\n    cur = nums[0]\n    best = nums[0]\n    for i in range(1, len(nums)):\n        if cur + nums[i] > nums[i]: cur = cur + nums[i]\n        else: cur = nums[i]\n        if cur > best: best = cur\n    return best`,
        js: `function solve(nums) {\n  let cur = nums[0], best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    cur = Math.max(nums[i], cur + nums[i]);\n    best = Math.max(best, cur);\n  }\n  return best;\n}`,
        g: (i) => [L(i === 0 ? 1 : R(3, 9), -12, 15)],
      };
    },
  },
  {
    id: 'stairs',
    cat: 'DP & Greedy',
    diff: 'Medium',
    tags: 'stairs climbing steps dp',
    args: ['n'],
    ty: ['int'],
    ret: 'int',
    mk() {
      return {
        q: 'You can climb 1 or 2 steps at a time. Return distinct ways to climb n stairs (0 <= n <= 20).',
        py: `def solve(n):\n    if n <= 1: return 1\n    a, b = 1, 1\n    for i in range(2, n + 1):\n        a, b = b, a + b\n    return b`,
        js: `function solve(n) {\n  if (n <= 1) return 1;\n  let a = 1, b = 1;\n  for (let i = 2; i <= n; i++) { const c = a + b; a = b; b = c; }\n  return b;\n}`,
        g: (i) => [i === 0 ? 0 : R(1, 20)],
      };
    },
  },
  {
    id: 'robber',
    cat: 'DP & Greedy',
    diff: 'Hard',
    tags: 'robber house non-adjacent max sum dp',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      return {
        q: 'Return maximum sum of non-negative nums without picking two adjacent elements.',
        py: `def solve(nums):\n    prev2 = 0\n    prev1 = 0\n    for x in nums:\n        pick = prev2 + x\n        best = pick if pick > prev1 else prev1\n        prev2 = prev1\n        prev1 = best\n    return prev1`,
        js: `function solve(nums) {\n  let prev2 = 0, prev1 = 0;\n  for (const x of nums) {\n    const best = Math.max(prev1, prev2 + x);\n    prev2 = prev1;\n    prev1 = best;\n  }\n  return prev1;\n}`,
        g: (i) => [L(i === 0 ? 0 : R(1, 8), 1, 25)],
      };
    },
  },
  {
    id: 'stock',
    cat: 'DP & Greedy',
    diff: 'Medium',
    tags: 'stock profit buy sell greedy dp',
    args: ['prices'],
    ty: ['list'],
    ret: 'int',
    mk() {
      return {
        q: 'Return maximum profit from 1 buy followed by 1 sell in prices (0 if no profit possible).',
        py: `def solve(prices):\n    if len(prices) < 2: return 0\n    min_p = prices[0]\n    best = 0\n    for p in prices:\n        if p < min_p: min_p = p\n        elif p - min_p > best: best = p - min_p\n    return best`,
        js: `function solve(prices) {\n  if (prices.length < 2) return 0;\n  let minP = prices[0], best = 0;\n  for (const p of prices) {\n    if (p < minP) minP = p;\n    else if (p - minP > best) best = p - minP;\n  }\n  return best;\n}`,
        g: (i) => [L(i === 0 ? 1 : R(2, 8), 1, 40)],
      };
    },
  },
  {
    id: 'coinchange',
    cat: 'DP & Greedy',
    diff: 'Hard',
    tags: 'coinchange minimum coins amount dp',
    args: ['coins', 'amount'],
    ty: ['list', 'int'],
    ret: 'int',
    mk() {
      return {
        q: 'Return minimum number of coins needed to make amount (0 for 0, or -1 if impossible).',
        py: `def solve(coins, amount):\n    dp = [amount + 1] * (amount + 1)\n    dp[0] = 0\n    for a in range(1, amount + 1):\n        for c in coins:\n            if a >= c and dp[a - c] + 1 < dp[a]:\n                dp[a] = dp[a - c] + 1\n    return -1 if dp[amount] > amount else dp[amount]`,
        js: `function solve(coins, amount) {\n  const dp = new Array(amount + 1).fill(amount + 1);\n  dp[0] = 0;\n  for (let a = 1; a <= amount; a++) {\n    for (const c of coins) if (a >= c && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;\n  }\n  return dp[amount] > amount ? -1 : dp[amount];\n}`,
        g: (i) => [i === 0 ? [2] : [1, R(2, 4), R(5, 7)], i === 0 ? 3 : R(0, 22)],
      };
    },
  },
  {
    id: 'lis',
    cat: 'DP & Greedy',
    diff: 'Hard',
    tags: 'lis longest increasing subsequence dp',
    args: ['nums'],
    ty: ['list'],
    ret: 'int',
    mk() {
      return {
        q: 'Return length of the longest strictly increasing subsequence in nums.',
        py: `def solve(nums):\n    n = len(nums)\n    if n == 0: return 0\n    dp = [1] * n\n    best = 1\n    for i in range(n):\n        for j in range(i):\n            if nums[j] < nums[i] and dp[j] + 1 > dp[i]:\n                dp[i] = dp[j] + 1\n        if dp[i] > best: best = dp[i]\n    return best`,
        js: `function solve(nums) {\n  const n = nums.length;\n  if (!n) return 0;\n  const dp = new Array(n).fill(1);\n  let best = 1;\n  for (let i = 0; i < n; i++) {\n    for (let j = 0; j < i; j++) if (nums[j] < nums[i] && dp[j] + 1 > dp[i]) dp[i] = dp[j] + 1;\n    if (dp[i] > best) best = dp[i];\n  }\n  return best;\n}`,
        g: (i) => [L(i === 0 ? 0 : R(2, 8), 1, 20)],
      };
    },
  },
  {
    id: 'jump',
    cat: 'DP & Greedy',
    diff: 'Hard',
    tags: 'jump reach end greedy dp',
    args: ['nums'],
    ty: ['list'],
    ret: 'bool',
    mk() {
      return {
        q: 'Each value nums[i] is max forward jump from index i. Return True if last index is reachable from 0.',
        py: `def solve(nums):\n    reach = 0\n    for i in range(len(nums)):\n        if i > reach: return False\n        if i + nums[i] > reach: reach = i + nums[i]\n    return True`,
        js: `function solve(nums) {\n  let reach = 0;\n  for (let i = 0; i < nums.length; i++) {\n    if (i > reach) return false;\n    if (i + nums[i] > reach) reach = i + nums[i];\n  }\n  return true;\n}`,
        g: (i) => {
          if (i === 0) return [[0]];
          if (i % 2) return [[3, 2, 1, 0, 4]];
          return [L(R(3, 7), 0, 3)];
        },
      };
    },
  },
];

export function makeQuestionFromTemplate(t) {
  const m = t.mk();
  // eslint-disable-next-line no-new-func
  const f = new Function(m.js + '\nreturn solve;')();
  const n = R(10, 14);
  const tests = [];
  for (let i = 0; i < n; i++) {
    const a = m.g(i);
    tests.push({ a, exp: outS(f(...JSON.parse(JSON.stringify(a)))) });
  }
  return {
    id: t.id,
    cat: t.cat,
    diff: t.diff || 'Medium',
    args: t.args,
    ty: t.ty,
    ret: t.ret,
    q: m.q,
    py: m.py,
    js: m.js,
    tests,
    sig: t.id + '|' + m.q,
  };
}

const TYM = {
  Java: { int: 'int', list: 'int[]', str: 'String', bool: 'boolean' },
  'C++': { int: 'int', list: 'vector<int>', str: 'string', bool: 'bool' },
  'C#': { int: 'int', list: 'int[]', str: 'string', bool: 'bool' },
  Go: { int: 'int', list: '[]int', str: 'string', bool: 'bool' },
  TypeScript: { int: 'number', list: 'number[]', str: 'string', bool: 'boolean' },
  Kotlin: { int: 'Int', list: 'List<Int>', str: 'String', bool: 'Boolean' },
  Swift: { int: 'Int', list: '[Int]', str: 'String', bool: 'Bool' },
  Rust: { int: 'i32', list: 'Vec<i32>', str: '&str', bool: 'bool' },
  C: { int: 'int', list: 'int*', str: 'const char*', bool: 'int' },
};

export function stub(lang, q) {
  const n = q.args;
  const T = q.ty;
  const c = 'write your code here';
  const M = TYM[lang];
  const ty = (x) => (M && M[x]) || 'var';
  const pa = (f) => n.map((a, i) => f(a, T[i])).join(', ');
  switch (lang) {
    case 'Python':
      return `def solve(${n.join(', ')}):\n    # ${c}\n    pass`;
    case 'JavaScript':
      return `function solve(${n.join(', ')}) {\n  // ${c}\n}`;
    case 'Ruby':
      return `def solve(${n.join(', ')})\n  # ${c}\nend`;
    case 'PHP':
      return `function solve(${n.map((a) => '$' + a).join(', ')}) {\n  // ${c}\n}`;
    case 'Java':
    case 'C#':
      return `static ${ty(q.ret)} solve(${pa((a, t) => ty(t) + ' ' + a)}) {\n    // ${c}\n}`;
    case 'C++':
    case 'C':
      return `${ty(q.ret)} solve(${pa((a, t) => ty(t) + ' ' + a)}) {\n    // ${c}\n}`;
    case 'Go':
      return `func solve(${pa((a, t) => a + ' ' + ty(t))}) ${ty(q.ret)} {\n    // ${c}\n}`;
    case 'TypeScript':
      return `function solve(${pa((a, t) => a + ': ' + ty(t))}): ${ty(q.ret)} {\n  // ${c}\n}`;
    case 'Kotlin':
      return `fun solve(${pa((a, t) => a + ': ' + ty(t))}): ${ty(q.ret)} {\n    // ${c}\n}`;
    case 'Swift':
      return `func solve(${pa((a, t) => '_ ' + a + ': ' + ty(t))}) -> ${ty(q.ret)} {\n    // ${c}\n}`;
    case 'Rust':
      return `fn solve(${pa((a, t) => a + ': ' + ty(t))}) -> ${ty(q.ret)} {\n    // ${c}\n}`;
    default:
      return `// ${c}: a function named solve(${n.join(', ')}) in ${lang}`;
  }
}

export const badge = (L) =>
  RUNL[L] ? 'runs locally (real execution)' : keyHas() ? 'AI-judged (not executed)' : 'self-check (no browser runner)';

export function pickQuestionSet(topic, subtopic, seenList, difficulty = 'all', count = 10) {
  const S = String(subtopic || '').trim().toLowerCase();
  const D = String(difficulty || 'all').toLowerCase();
  let pool = TPL.filter((t) => topic === 'Mixed' || t.cat === topic);
  if (D !== 'all') {
    const df = pool.filter((t) => String(t.diff || '').toLowerCase() === D);
    if (df.length) pool = df;
  }
  if (S) {
    const sf = pool.filter(
      (t) =>
        t.id.toLowerCase() === S ||
        t.tags.split(' ').some((w) => S.includes(w) || w.includes(S))
    );
    if (sf.length) pool = sf;
  }
  if (!pool.length) pool = TPL;

  const used = new Set(seenList || []);
  const seenIdsCount = {};
  used.forEach((sig) => {
    const tid = String(sig).split('|')[0];
    seenIdsCount[tid] = (seenIdsCount[tid] || 0) + 1;
  });

  // Prioritize templates the user hasn't seen yet so each new batch maximizes variety with zero repeats
  const ordered = [...pool].sort((a, b) => {
    const ca = seenIdsCount[a.id] || 0;
    const cb = seenIdsCount[b.id] || 0;
    if (ca !== cb) return ca - cb;
    return Math.random() - 0.5;
  });

  const out = [];
  const batchIds = new Set();
  let tries = 0;
  let rep = false;

  // First pass: prefer distinct template IDs + strictly unseen signatures
  while (out.length < count && tries++ < ordered.length * 4) {
    const t = ordered[(tries - 1) % ordered.length];
    if (batchIds.has(t.id) && batchIds.size < ordered.length) continue;
    const q = makeQuestionFromTemplate(t);
    if (used.has(q.sig) || out.some((o) => o.sig === q.sig)) continue;
    used.add(q.sig);
    batchIds.add(t.id);
    out.push(q);
  }

  // Fallback pass only if exact narrow sub-topic has fewer parameterized combinations remaining
  let guard = 0;
  while (out.length < count && guard++ < 40) {
    const q = makeQuestionFromTemplate(ordered[out.length % ordered.length]);
    if (!out.some((o) => o.sig === q.sig)) {
      used.add(q.sig);
      out.push(q);
      rep = true;
    } else if (guard > 30) {
      out.push(q);
      rep = true;
    }
  }

  return {
    out,
    rep,
    nextSeen: [...used].slice(-2500),
  };
}

export function runPyTests(code, q) {
  return q.tests.map((T) => {
    const r = pyTrace(code + '\nprint(solve(' + argsPy(T.a) + '))');
    if (r.err) return { ...T, got: 'Error: ' + r.err.msg, ok: false };
    const got = (r.steps.length ? r.steps[r.steps.length - 1].out : '').replace(/\n$/, '').split('\n').pop();
    return { ...T, got, ok: nz(got) === nz(T.exp) };
  });
}

export function runJsTests(code, q) {
  return new Promise((res) => {
    const tests = q.tests.map((T) => T.a);
    const fin = (arr, err) =>
      res(
        q.tests.map((T, i) => {
          const o = arr && arr[i];
          if (err) return { ...T, got: err, ok: false };
          if (!o) return { ...T, got: 'No result (timeout / infinite loop?)', ok: false };
          if (o.e) return { ...T, got: 'Error: ' + o.e, ok: false };
          const got = outS(o.r);
          return { ...T, got, ok: nz(got) === nz(T.exp) };
        })
      );
    try {
      const gd = code.replace(
        /\b(while|for)\s*\(([^)]*)\)\s*\{/g,
        '$1($2){if(++__n>3e6)throw new Error("too many loop iterations");'
      );
      // eslint-disable-next-line no-new-func
      const [f, rs] = new Function('var __n=0;' + gd + '\nreturn [solve,()=>{__n=0}];')();
      const out = [];
      for (const a of tests) {
        rs();
        try {
          out.push({ r: f(...JSON.parse(JSON.stringify(a))) });
        } catch (x) {
          out.push({ e: String(x.message || x) });
        }
      }
      fin(out);
    } catch (x) {
      fin(null, 'Error: ' + (x.message || x));
    }
  });
}

export async function runAiTests(code, q, langName, prov, model) {
  const txt = await callAI(
    prov,
    model,
    `Act as a ${langName} interpreter. The code below defines a function named solve. Work out what each numbered call returns in Python format (True/False, [1, 2], raw string, None). Return ONLY a JSON array of strings.\n\nCODE:\n${code}\n\nCALLS:\n${q.tests.map((T, i) => `${i + 1}. solve(${argsPy(T.a)})`).join('\n')}`
  );
  const a = txt.indexOf('[');
  const b = txt.lastIndexOf(']');
  if (a < 0) throw Error('The AI reply was not a JSON list.');
  const arr = JSON.parse(txt.slice(a, b + 1));
  return q.tests.map((T, i) => {
    const got = String(arr[i] === undefined ? '' : arr[i]);
    return { ...T, got, ok: nz(got) === nz(T.exp) };
  });
}
