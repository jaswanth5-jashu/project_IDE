class PF { constructor(v) { this.v = v; } }
class PTup { constructor(a) { this.a = a; } }
class PDict { constructor(k) { this.m = new Map(); this.kind = k || 'dict'; this.df = null; } }
class PSet { constructor() { this.m = new Map(); } }
class PCls { constructor(n, b, ns) { this.name = n; this.base = b; this.ns = ns; } }
class PObj { constructor(c) { this.cls = c; this.a = Object.create(null); } }
class PFn {
  constructor(n, ps, body, cl, lam) {
    this.name = n;
    this.ps = ps;
    this.body = body;
    this.cl = cl;
    this.lam = lam;
    this.cls = null;
    this.memo = null;
  }
}
class PBound { constructor(f, s) { this.f = f; this.s = s; } }
class PMod { constructor(n, ns) { this.name = n; this.ns = ns; } }
class PBi { constructor(n, f) { this.name = n; this.f = f; } }
class PExcT { constructor(n) { this.name = n; } }
class PExcO { constructor(t, m) { this.type = t; this.msg = m; } }
class PSup { constructor(o, c) { this.o = o; this.c = c; } }
class PErr { constructor(t, m, o, line) { this.type = t; this.msg = m; this.obj = o; this.line = line; } }
class PRet { constructor(v) { this.v = v; } }
class PBrk {}
class PCnt {}

const E = (t, m, line) => new PErr(t, m, null, line);
const MK = '\u0001';
const SP = '\u0002';
const mk = (t, r) => MK + t + SP + r;
const isF = (x) => x instanceof PF;
const isN = (x) => typeof x === 'number' || typeof x === 'boolean' || isF(x);
const nv = (x) => (isF(x) ? x.v : typeof x === 'boolean' ? +x : x);
const isI = (x) => typeof x === 'number' || typeof x === 'boolean';
const fstr = (v) =>
  v === Infinity
    ? 'inf'
    : v === -Infinity
      ? '-inf'
      : Number.isNaN(v)
        ? 'nan'
        : Number.isInteger(v) && Math.abs(v) < 1e16
          ? v.toFixed(1)
          : String(v);

const tname = (v) =>
  v === null
    ? 'NoneType'
    : typeof v === 'boolean'
      ? 'bool'
      : typeof v === 'number'
        ? 'int'
        : typeof v === 'string'
          ? 'str'
          : isF(v)
            ? 'float'
            : Array.isArray(v)
              ? v.dq
                ? 'deque'
                : 'list'
              : v instanceof PTup
                ? 'tuple'
                : v instanceof PDict
                  ? v.kind
                  : v instanceof PSet
                    ? 'set'
                    : v instanceof PObj
                      ? v.cls.name
                      : v instanceof PCls
                        ? 'type'
                        : v instanceof PFn || v instanceof PBound || v instanceof PBi
                          ? 'function'
                          : v instanceof PMod
                            ? 'module'
                            : v instanceof PExcO
                              ? v.type
                              : 'object';

let oid = 0;
const ids = new WeakMap();

function hk(v) {
  if (v === null) return 'N';
  if (typeof v === 'string') return 's' + v;
  if (isN(v)) return 'n' + nv(v);
  if (v instanceof PTup) return 't(' + v.a.map(hk).join(',') + ')';
  if (v instanceof PCls || v instanceof PObj || v instanceof PFn) {
    if (!ids.has(v)) ids.set(v, ++oid);
    return 'o' + ids.get(v);
  }
  throw E('TypeError', "unhashable type: '" + tname(v) + "'");
}

function qs(s) {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  return (
    q +
    s
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/\t/g, '\\t')
      .split(q)
      .join('\\' + q) +
    q
  );
}

function repr(v, d = 0) {
  if (d > 4) return '...';
  if (v === null) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (typeof v === 'string') return qs(v);
  if (typeof v === 'number') return String(v);
  if (isF(v)) return fstr(v.v);
  if (Array.isArray(v)) {
    const r = '[' + v.map((x) => repr(x, d + 1)).join(', ') + ']';
    return v.dq ? 'deque(' + r + ')' : r;
  }
  if (v instanceof PTup) {
    return v.a.length === 1
      ? '(' + repr(v.a[0], d + 1) + ',)'
      : '(' + v.a.map((x) => repr(x, d + 1)).join(', ') + ')';
  }
  if (v instanceof PDict) {
    let it = [...v.m.values()];
    if (v.kind === 'Counter') {
      it = it
        .map((x, i) => [x, i])
        .sort((a, b) => nv(b[0][1]) - nv(a[0][1]) || a[1] - b[1])
        .map((x) => x[0]);
    }
    const b = '{' + it.map(([k, x]) => repr(k, d + 1) + ': ' + repr(x, d + 1)).join(', ') + '}';
    if (v.kind === 'Counter') return 'Counter(' + b + ')';
    if (v.kind === 'OrderedDict') {
      return (
        'OrderedDict(' +
        (it.length
          ? '[' + it.map(([k, x]) => '(' + repr(k, d + 1) + ', ' + repr(x, d + 1) + ')').join(', ') + ']'
          : '') +
        ')'
      );
    }
    if (v.kind === 'defaultdict') {
      const dfName = v.df && v.df.name ? v.df.name : 'None';
      return `defaultdict(<class '${dfName}'>, ${b})`;
    }
    return b;
  }
  if (v instanceof PSet) return v.m.size ? '{' + [...v.m.values()].map((x) => repr(x, d + 1)).join(', ') + '}' : 'set()';
  if (v instanceof PObj) {
    const a = Object.entries(v.a);
    return v.cls.name + '(' + a.slice(0, 5).map(([k, x]) => k + '=' + repr(x, d + 1)).join(', ') + ')';
  }
  if (v instanceof PCls) return "<class '" + v.name + "'>";
  if (v instanceof PFn) return '<function ' + v.name + '>';
  if (v instanceof PMod) return "<module '" + v.name + "'>";
  if (v instanceof PExcO) return v.type + '(' + qs(v.msg) + ')';
  return String(v);
}

const str = (v) => (typeof v === 'string' ? v : v instanceof PExcO ? v.msg : repr(v));

function dsp(v, d = 0) {
  if (v === null || typeof v === 'boolean' || typeof v === 'string') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : mk('float', fstr(v));
  if (isF(v)) return mk('float', fstr(v.v));
  if (Array.isArray(v) && !v.dq && d < 3) {
    return v.slice(0, 40).map((x) => dsp(x, d + 1)).concat(v.length > 40 ? [mk('', '…')] : []);
  }
  return mk(tname(v), repr(v));
}

const truthy = (v) =>
  v === null || v === undefined
    ? false
    : typeof v === 'boolean'
      ? v
      : typeof v === 'number'
        ? v !== 0
        : typeof v === 'string'
          ? v.length > 0
          : isF(v)
            ? v.v !== 0
            : Array.isArray(v)
              ? v.length > 0
              : v instanceof PTup
                ? v.a.length > 0
                : v instanceof PDict || v instanceof PSet
                  ? v.m.size > 0
                  : true;

function eq(a, b) {
  if (isN(a) && isN(b)) return nv(a) === nv(b);
  if (typeof a === 'string' || typeof b === 'string' || a === null || b === null) return a === b;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => eq(x, b[i]));
  if (a instanceof PTup && b instanceof PTup) return a.a.length === b.a.length && a.a.every((x, i) => eq(x, b.a[i]));
  if (a instanceof PDict && b instanceof PDict) {
    return a.m.size === b.m.size && [...a.m].every(([h, [, v]]) => b.m.has(h) && eq(v, b.m.get(h)[1]));
  }
  if (a instanceof PSet && b instanceof PSet) return a.m.size === b.m.size && [...a.m.keys()].every((h) => b.m.has(h));
  return a === b;
}

function lt(a, b) {
  if (isN(a) && isN(b)) return nv(a) < nv(b);
  if (typeof a === 'string' && typeof b === 'string') return a < b;
  const x = Array.isArray(a) ? a : a instanceof PTup ? a.a : null;
  const y = Array.isArray(b) ? b : b instanceof PTup ? b.a : null;
  if (x && y) {
    for (let i = 0; i < Math.min(x.length, y.length); i++) {
      if (!eq(x[i], y[i])) return lt(x[i], y[i]);
    }
    return x.length < y.length;
  }
  throw E('TypeError', `'<' not supported between instances of '${tname(a)}' and '${tname(b)}'`);
}

const cmpf = (a, b) => (lt(a, b) ? -1 : lt(b, a) ? 1 : 0);

function arith(op, a, b) {
  if (op === '+') {
    if (typeof a === 'string' && typeof b === 'string') return a + b;
    if (Array.isArray(a) && Array.isArray(b)) return a.concat(b);
    if (a instanceof PTup && b instanceof PTup) return new PTup([...a.a, ...b.a]);
  }
  if (op === '*') {
    const rep = (s, n) => {
      n = nv(n);
      if (typeof s === 'string') return n > 0 ? s.repeat(n) : '';
      let o = [];
      for (let i = 0; i < n; i++) o = o.concat(s);
      return o;
    };
    if ((typeof a === 'string' || Array.isArray(a)) && isI(b)) return rep(a, b);
    if ((typeof b === 'string' || Array.isArray(b)) && isI(a)) return rep(b, a);
  }
  if (a instanceof PSet && b instanceof PSet && '-|&^'.includes(op)) {
    const o = new PSet();
    const A = a.m;
    const B = b.m;
    if (op === '-') A.forEach((v, h) => { if (!B.has(h)) o.m.set(h, v); });
    if (op === '|') { A.forEach((v, h) => o.m.set(h, v)); B.forEach((v, h) => o.m.set(h, v)); }
    if (op === '&') A.forEach((v, h) => { if (B.has(h)) o.m.set(h, v); });
    if (op === '^') {
      A.forEach((v, h) => { if (!B.has(h)) o.m.set(h, v); });
      B.forEach((v, h) => { if (!A.has(h)) o.m.set(h, v); });
    }
    return o;
  }
  if (!isN(a) || !isN(b)) {
    throw E('TypeError', `unsupported operand type(s) for ${op}: '${tname(a)}' and '${tname(b)}'`);
  }
  const x = nv(a);
  const y = nv(b);
  const f = isF(a) || isF(b);
  let r;
  switch (op) {
    case '+': r = x + y; break;
    case '-': r = x - y; break;
    case '*': r = x * y; break;
    case '/':
      if (y === 0) throw E('ZeroDivisionError', 'division by zero');
      return new PF(x / y);
    case '//':
      if (y === 0) throw E('ZeroDivisionError', 'integer division or modulo by zero');
      r = Math.floor(x / y);
      break;
    case '%':
      if (y === 0) throw E('ZeroDivisionError', 'integer modulo by zero');
      r = ((x % y) + y) % y;
      break;
    case '**':
      r = x ** y;
      if (!f && y < 0) return new PF(r);
      break;
    case '&': r = x & y; break;
    case '|': r = x | y; break;
    case '^': r = x ^ y; break;
    case '<<': r = x << y; break;
    case '>>': r = x >> y; break;
    default: throw E('TypeError', 'bad operator ' + op);
  }
  return f ? new PF(r) : r;
}

function has(c, x) {
  if (typeof c === 'string') return typeof x === 'string' && c.includes(x);
  if (Array.isArray(c)) return c.some((y) => eq(x, y));
  if (c instanceof PTup) return c.a.some((y) => eq(x, y));
  if (c instanceof PDict || c instanceof PSet) return c.m.has(hk(x));
  throw E('TypeError', `argument of type '${tname(c)}' is not iterable`);
}

function iter(v) {
  if (Array.isArray(v)) return v.slice();
  if (typeof v === 'string') return [...v];
  if (v instanceof PTup) return v.a.slice();
  if (v instanceof PDict) return [...v.m.values()].map((x) => x[0]);
  if (v instanceof PSet) return [...v.m.values()];
  throw E('TypeError', `'${tname(v)}' object is not iterable`);
}

const dset = (d, k, v) => d.m.set(hk(k), [k, v]);

function lex(src) {
  const L = [];
  const n = src.length;
  let i = 0;
  let line = 1;
  let depth = 0;
  let cur = null;
  let start = true;
  const OP3 = ['**=', '//=', '>>=', '<<=', '...'];
  const OP2 = ['**', '//', '==', '!=', '<=', '>=', '->', '+=', '-=', '*=', '/=', '%=', '<<', '>>', '&=', '|=', ':='];

  while (i < n) {
    const c = src[i];
    if (start && depth === 0) {
      let k = 0;
      while (i < n && (src[i] === ' ' || src[i] === '\t')) {
        k += src[i] === '\t' ? 4 : 1;
        i++;
      }
      if (i >= n || src[i] === '\n' || src[i] === '\r' || src[i] === '#') {
        while (i < n && src[i] !== '\n') i++;
        i++;
        line++;
        continue;
      }
      cur = { ind: k, toks: [], line };
      start = false;
      continue;
    }
    if (c === '\n') {
      i++;
      line++;
      if (depth === 0) {
        if (cur && cur.toks.length) L.push(cur);
        cur = null;
        start = true;
      }
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '\\' && src[i + 1] === '\n') { i += 2; line++; continue; }
    if (c === '#') { while (i < n && src[i] !== '\n') i++; continue; }
    if (!cur) cur = { ind: 0, toks: [], line };
    const s = i;
    const P = (t, v, x) => cur.toks.push({ t, v, s, e: i, line, ...x });

    const m = /^([rRbBuUfF]{0,2})('''|"""|'|")/.exec(src.slice(i, i + 5));
    if (m) {
      const q = m[2];
      const raw = /r/i.test(m[1]);
      const f = /f/i.test(m[1]);
      i += m[0].length;
      let v = '';
      while (i < n && !src.startsWith(q, i)) {
        const ch = src[i];
        if (ch === '\n') {
          if (q.length === 1) throw E('SyntaxError', 'unterminated string literal', line);
          line++;
        }
        if (ch === '\\' && !raw) {
          const nx = src[i + 1];
          const mp = { n: '\n', t: '\t', '\\': '\\', "'": "'", '"': '"', r: '\r', '0': '\0' };
          if (nx in mp) { v += mp[nx]; i += 2; continue; }
          if (nx === '\n') { i += 2; line++; continue; }
        }
        v += ch;
        i++;
      }
      if (i >= n) throw E('SyntaxError', 'unterminated string literal', line);
      i += q.length;
      P('str', v, { f });
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      while (i < n && /\w/.test(src[i])) i++;
      P('name', src.slice(s, i));
      continue;
    }
    const nm = /^(\d[\d_]*\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)/.exec(src.slice(i));
    if (nm) {
      i += nm[0].length;
      P('num', parseFloat(nm[0].replace(/_/g, '')), { fl: /[.eE]/.test(nm[0]) });
      continue;
    }
    const o = OP3.find((x) => src.startsWith(x, i)) || OP2.find((x) => src.startsWith(x, i)) || c;
    if (!/[-+*\/%<>=()\[\]{},:.;@&|^~!]/.test(o[0])) {
      throw E('SyntaxError', 'invalid character ' + JSON.stringify(c), line);
    }
    i += o.length;
    if ('([{'.includes(o)) depth++;
    if (')]}'.includes(o)) depth--;
    P('op', o);
  }
  if (cur && cur.toks.length) L.push(cur);
  return L;
}

function P_(toks, src) {
  let p = 0;
  const pk = () => toks[p];
  const isO = (v) => p < toks.length && toks[p].t === 'op' && toks[p].v === v;
  const isK = (v) => p < toks.length && toks[p].t === 'name' && toks[p].v === v;
  const ln = () => (toks[p] || toks[toks.length - 1] || { line: 0 }).line;
  const err = (m) => E('SyntaxError', m, ln());
  const eatO = (v) => { if (!isO(v)) throw err(`expected '${v}'`); p++; };
  const eatK = (v) => { if (!isK(v)) throw err(`expected '${v}'`); p++; };
  const txt = (a, b) => src.slice(toks[a].s, toks[b].e).replace(/\s+/g, ' ');

  function expr() { return lam(); }
  function lam() {
    if (isK('lambda')) {
      p++;
      const ps = [];
      while (p < toks.length && !isO(':')) {
        const n = toks[p++].v;
        let d = null;
        if (isO('=')) { p++; d = tern(); }
        ps.push({ n, d });
        if (isO(',')) p++;
      }
      eatO(':');
      return { t: 'lam', ps, body: tern() };
    }
    return tern();
  }
  function tern() {
    const a = or();
    if (isK('if')) { p++; const c = or(); eatK('else'); return { t: 'ifx', c, a, b: tern() }; }
    return a;
  }
  function or() {
    let l = and();
    while (isK('or')) { p++; l = { t: 'bool', op: 'or', l, r: and() }; }
    return l;
  }
  function and() {
    let l = not();
    while (isK('and')) { p++; l = { t: 'bool', op: 'and', l, r: not() }; }
    return l;
  }
  function not() {
    if (isK('not')) { p++; return { t: 'not', e: not() }; }
    return cmp();
  }
  function cmp() {
    const e = [bit()];
    const ops = [];
    for (;;) {
      let o = null;
      const t = toks[p];
      if (!t) break;
      if (t.t === 'op' && ['==', '!=', '<', '>', '<=', '>='].includes(t.v)) { o = t.v; p++; }
      else if (isK('in')) { o = 'in'; p++; }
      else if (isK('not') && toks[p + 1] && toks[p + 1].v === 'in') { o = 'not in'; p += 2; }
      else if (isK('is')) { p++; if (isK('not')) { p++; o = 'is not'; } else o = 'is'; }
      else break;
      ops.push(o);
      e.push(bit());
    }
    return ops.length ? { t: 'cmp', ops, e } : e[0];
  }
  function bit() {
    let l = add();
    while (isO('|') || isO('&') || isO('^') || isO('<<') || isO('>>')) {
      const op = toks[p++].v;
      l = { t: 'bin', op, l, r: add() };
    }
    return l;
  }
  function add() {
    let l = mul();
    while (isO('+') || isO('-')) {
      const op = toks[p++].v;
      l = { t: 'bin', op, l, r: mul() };
    }
    return l;
  }
  function mul() {
    let l = un();
    while (isO('*') || isO('/') || isO('//') || isO('%')) {
      const op = toks[p++].v;
      l = { t: 'bin', op, l, r: un() };
    }
    return l;
  }
  function un() {
    if (isO('-') || isO('+') || isO('~')) {
      const op = toks[p++].v;
      return { t: 'un', op, e: un() };
    }
    return pw();
  }
  function pw() {
    const b = post();
    if (isO('**')) { p++; return { t: 'bin', op: '**', l: b, r: un() }; }
    return b;
  }
  function post() {
    let e = atom();
    for (;;) {
      if (isO('(')) { p++; e = { t: 'call', f: e, a: args() }; }
      else if (isO('[')) { p++; e = { t: 'idx', o: e, i: sub() }; }
      else if (isO('.')) {
        p++;
        if (!toks[p] || toks[p].t !== 'name') throw err('expected attribute name');
        e = { t: 'attr', o: e, n: toks[p++].v };
      } else return e;
    }
  }
  function args() {
    const a = [];
    while (p < toks.length && !isO(')')) {
      if (toks[p].t === 'name' && toks[p + 1] && toks[p + 1].t === 'op' && toks[p + 1].v === '=' && !(toks[p + 2] && toks[p + 2].v === '=')) {
        const k = toks[p].v;
        p += 2;
        a.push({ k, e: expr() });
      } else {
        const e = expr();
        if (isK('for')) a.push({ e: comp('gen', e) });
        else a.push({ e });
      }
      if (isO(',')) p++;
      else break;
    }
    eatO(')');
    return a;
  }
  function sub() {
    const parts = [];
    for (;;) {
      let lo = null;
      let hi = null;
      let st = null;
      let sl = false;
      if (!isO(':') && !isO(']') && !isO(',')) lo = expr();
      if (isO(':')) {
        sl = true;
        p++;
        if (!isO(':') && !isO(']') && !isO(',')) hi = expr();
        if (isO(':')) {
          p++;
          if (!isO(']') && !isO(',')) st = expr();
        }
      }
      parts.push(sl ? { t: 'slice', lo, hi, st } : lo);
      if (isO(',')) p++;
      else break;
    }
    eatO(']');
    return parts.length === 1 ? parts[0] : { t: 'tuple', a: parts };
  }
  function targ() {
    const a = [post()];
    if (isO(',')) {
      while (isO(',')) {
        p++;
        if (isK('in') || isO('=') || p >= toks.length) break;
        a.push(post());
      }
      return { t: 'tuple', a };
    }
    return a[0];
  }
  function comp(kind, e, ve) {
    const cl = [];
    while (isK('for')) {
      p++;
      const target = targ();
      eatK('in');
      const it = or();
      const cs = [];
      while (isK('if')) { p++; cs.push(or()); }
      cl.push({ target, it, cs });
    }
    return { t: 'comp', kind, e, ve, cl };
  }
  function atom() {
    const t = toks[p++];
    if (!t) throw err('unexpected end of line');
    if (t.t === 'num') return { t: 'const', v: t.fl ? new PF(t.v) : t.v };
    if (t.t === 'str') {
      let s = t.v;
      let f = t.f;
      while (toks[p] && toks[p].t === 'str') { s += toks[p].v; f = f || toks[p].f; p++; }
      return f ? fs(s, t.line) : { t: 'const', v: s };
    }
    if (t.t === 'name') {
      if (t.v === 'True') return { t: 'const', v: true };
      if (t.v === 'False') return { t: 'const', v: false };
      if (t.v === 'None') return { t: 'const', v: null };
      return { t: 'name', n: t.v, line: t.line };
    }
    if (t.v === '(') {
      if (isO(')')) { p++; return { t: 'tuple', a: [] }; }
      const e = expr();
      if (isK('for')) { const c = comp('gen', e); eatO(')'); return c; }
      if (isO(',')) {
        const a = [e];
        while (isO(',')) { p++; if (isO(')')) break; a.push(expr()); }
        eatO(')');
        return { t: 'tuple', a };
      }
      eatO(')');
      return e;
    }
    if (t.v === '[') {
      if (isO(']')) { p++; return { t: 'list', a: [] }; }
      const e = expr();
      if (isK('for')) { const c = comp('list', e); eatO(']'); return c; }
      const a = [e];
      while (isO(',')) { p++; if (isO(']')) break; a.push(expr()); }
      eatO(']');
      return { t: 'list', a };
    }
    if (t.v === '{') {
      if (isO('}')) { p++; return { t: 'dict', kv: [] }; }
      const k = expr();
      if (isO(':')) {
        p++;
        const v = expr();
        if (isK('for')) { const c = comp('dict', k, v); eatO('}'); return c; }
        const kv = [[k, v]];
        while (isO(',')) { p++; if (isO('}')) break; const k2 = expr(); eatO(':'); kv.push([k2, expr()]); }
        eatO('}');
        return { t: 'dict', kv };
      }
      if (isK('for')) { const c = comp('set', k); eatO('}'); return c; }
      const a = [k];
      while (isO(',')) { p++; if (isO('}')) break; a.push(expr()); }
      eatO('}');
      return { t: 'set', a };
    }
    throw E('SyntaxError', `invalid syntax near '${t.v}'`, t.line);
  }
  function fs(s, line) {
    const parts = [];
    let i = 0;
    let lit = '';
    while (i < s.length) {
      const c = s[i];
      if (c === '{' && s[i + 1] === '{') { lit += '{'; i += 2; }
      else if (c === '}' && s[i + 1] === '}') { lit += '}'; i += 2; }
      else if (c === '{') {
        if (lit) parts.push(lit);
        lit = '';
        let d = 0;
        let j = i + 1;
        while (j < s.length && !(s[j] === '}' && d === 0)) {
          if ('([{'.includes(s[j])) d++;
          if (')]}'.includes(s[j])) d--;
          j++;
        }
        if (j >= s.length) throw E('SyntaxError', 'f-string: expecting }', line);
        let body = s.slice(i + 1, j);
        const mm = /^([\s\S]*?)(?:!([rs]))?(?::([^:}]*))?$/.exec(body);
        body = (mm[1] || '').trim();
        if (!body) throw E('SyntaxError', 'f-string: empty expression not allowed', line);
        const cv = mm[2] || '';
        const fm = mm[3] || '';
        const T = lex(body)[0];
        if (!T) throw E('SyntaxError', 'f-string: invalid expression', line);
        parts.push({ e: P_(T.toks, body).expr(), fm, cv });
        i = j + 1;
      } else { lit += c; i++; }
    }
    if (lit) parts.push(lit);
    return { t: 'fstr', parts };
  }

  return {
    expr,
    targ,
    post,
    isO,
    isK,
    pk,
    get p() { return p; },
    set p(v) { p = v; },
    toks,
    txt,
    err,
    eatO,
    eatK,
    done: () => p >= toks.length,
  };
}

function parseProgram(src) {
  const L = lex(src);
  let i = 0;

  function simple(toks, ln) {
    const P = P_(toks, src);
    const out = [];
    while (!P.done()) {
      out.push(one(P, ln));
      if (!P.done()) {
        if (P.isO(';')) P.p++;
        else throw P.err('invalid syntax near ' + JSON.stringify(P.pk().v));
      }
    }
    return out;
  }

  function one(P) {
    const t = P.pk();
    const st0 = P.p;
    const line = t.line;
    const mk = (o) => ({
      ...o,
      line,
      src: P.toks.length
        ? src.slice(P.toks[st0].s, P.toks[P.toks.length - 1].e).replace(/\s+/g, ' ').slice(0, 90)
        : '',
    });

    if (t.t === 'name') {
      const k = t.v;
      if (k === 'return') { P.p++; return mk({ t: 'ret', e: P.done() || P.isO(';') ? null : tupOrExpr(P) }); }
      if (k === 'pass') { P.p++; return mk({ t: 'pass' }); }
      if (k === 'break') { P.p++; return mk({ t: 'brk' }); }
      if (k === 'continue') { P.p++; return mk({ t: 'cnt' }); }
      if (k === 'import') {
        P.p++;
        const m = [];
        do {
          if (P.isO(',')) P.p++;
          let n = P.pk().v;
          P.p++;
          while (P.isO('.')) { P.p++; n += '.' + P.pk().v; P.p++; }
          let a = n;
          if (P.isK('as')) { P.p++; a = P.pk().v; P.p++; }
          m.push([n, a]);
        } while (P.isO(','));
        return mk({ t: 'imp', m });
      }
      if (k === 'from') {
        P.p++;
        let n = P.pk().v;
        P.p++;
        while (P.isO('.')) { P.p++; n += '.' + P.pk().v; P.p++; }
        P.eatK('import');
        const m = [];
        const par = P.isO('(');
        if (par) P.p++;
        do {
          if (P.isO(',')) P.p++;
          if (par && P.isO(')')) break;
          if (P.isO('*')) { P.p++; m.push(['*', '*']); continue; }
          const x = P.pk().v;
          P.p++;
          let a = x;
          if (P.isK('as')) { P.p++; a = P.pk().v; P.p++; }
          m.push([x, a]);
        } while (P.isO(','));
        if (par) P.eatO(')');
        return mk({ t: 'from', mod: n, m });
      }
      if (k === 'global' || k === 'nonlocal') {
        P.p++;
        const n = [];
        do { if (P.isO(',')) P.p++; n.push(P.pk().v); P.p++; } while (P.isO(','));
        return mk({ t: k, n });
      }
      if (k === 'raise') { P.p++; return mk({ t: 'raise', e: P.done() ? null : P.expr() }); }
      if (k === 'assert') {
        P.p++;
        const c = P.expr();
        let m = null;
        if (P.isO(',')) { P.p++; m = P.expr(); }
        return mk({ t: 'assert', c, m });
      }
      if (k === 'del') { P.p++; return mk({ t: 'del', e: P.targ() }); }
    }

    const e = tupOrExpr(P);
    const augs = ['+=', '-=', '*=', '/=', '//=', '%=', '**=', '&=', '|=', '<<=', '>>='];
    if (P.pk() && P.pk().t === 'op' && augs.includes(P.pk().v)) {
      const op = P.pk().v.slice(0, -1);
      P.p++;
      return mk({ t: 'aug', target: e, op, e: tupOrExpr(P) });
    }
    if (P.isO('=')) {
      const ts = [e];
      let v;
      while (P.isO('=')) {
        P.p++;
        v = tupOrExpr(P);
        if (P.isO('=')) ts.push(v);
      }
      return mk({ t: 'assign', ts, e: v });
    }
    if (P.isO(':') && e.t === 'name') {
      P.p++;
      while (!P.done() && !P.isO('=')) P.p++;
      if (P.isO('=')) { P.p++; return mk({ t: 'assign', ts: [e], e: tupOrExpr(P) }); }
      return mk({ t: 'pass' });
    }
    return mk({ t: 'expr', e });
  }

  function tupOrExpr(P) {
    const e = P.expr();
    if (P.isO(',')) {
      const a = [e];
      while (P.isO(',')) {
        P.p++;
        if (P.done() || P.isO('=') || P.isO(')') || P.isO(';')) break;
        a.push(P.expr());
      }
      return { t: 'tuple', a };
    }
    return e;
  }

  function block(ind) {
    const out = [];
    while (i < L.length && L[i].ind === ind) out.push(...stmt(ind));
    if (i < L.length && L[i].ind > ind) throw E('IndentationError', 'unexpected indent', L[i].line);
    return out;
  }

  function body(ind, hdrP, line) {
    if (!hdrP.done()) return simple(hdrP.toks.slice(hdrP.p), line);
    if (i >= L.length || L[i].ind <= ind) throw E('IndentationError', 'expected an indented block', line);
    return block(L[i].ind);
  }

  function colonSplit(toks, start) {
    let d = 0;
    for (let j = start; j < toks.length; j++) {
      const t = toks[j];
      if (t.t === 'op') {
        if ('([{'.includes(t.v)) d++;
        else if (')]}'.includes(t.v)) d--;
        else if (t.v === ':' && d === 0) return j;
      } else if (t.t === 'name' && t.v === 'lambda' && d === 0) {
        let dd = 0;
        for (j++; j < toks.length; j++) {
          const u = toks[j];
          if (u.t === 'op') {
            if ('([{'.includes(u.v)) dd++;
            else if (')]}'.includes(u.v)) dd--;
            else if (u.v === ':' && dd === 0) break;
          }
        }
      }
    }
    return -1;
  }

  function stmt(ind) {
    const decs = [];
    while (i < L.length && L[i].ind === ind && L[i].toks[0].t === 'op' && L[i].toks[0].v === '@') {
      const dl = L[i++];
      const dp = P_(dl.toks.slice(1), src);
      decs.push(dp.expr());
    }
    if (decs.length && (i >= L.length || L[i].ind !== ind)) {
      throw E('SyntaxError', 'decorator must precede def or class', L[i - 1].line);
    }

    const l = L[i++];
    const toks = l.toks;
    const k = toks[0].t === 'name' ? toks[0].v : '';
    const line = l.line;
    const hdr = (from) => {
      const c = colonSplit(toks, from);
      if (c < 0) throw E('SyntaxError', "expected ':'", line);
      return c;
    };
    const hsrc = (c) => src.slice(toks[0].s, toks[c].s).replace(/\s+/g, ' ').trim();

    if (decs.length && k !== 'def' && k !== 'class') {
      throw E('SyntaxError', 'decorator only supported before def or class', line);
    }

    if (k === 'def') {
      const c = hdr(1);
      if (!toks[1] || toks[1].t !== 'name') throw E('SyntaxError', 'expected function name', line);
      const name = toks[1].v;
      let j = 3;
      const ps = [];
      while (j < c && !(toks[j].t === 'op' && toks[j].v === ')')) {
        const nm = toks[j].v;
        if (nm === '*' || nm === '**') throw E('SyntaxError', '*args / **kwargs are not supported here', line);
        j++;
        let d = null;
        if (j < c && toks[j].v === ':') {
          let dd = 0;
          while (j < c && !(dd === 0 && (toks[j].v === ',' || toks[j].v === ')' || toks[j].v === '='))) {
            if ('([{'.includes(toks[j].v)) dd++;
            if (')]}'.includes(toks[j].v)) dd--;
            j++;
          }
        }
        if (j < c && toks[j].v === '=') {
          j++;
          const s = j;
          let dd = 0;
          while (j < c && !(dd === 0 && (toks[j].v === ',' || toks[j].v === ')'))) {
            if ('([{'.includes(toks[j].v)) dd++;
            if (')]}'.includes(toks[j].v)) dd--;
            j++;
          }
          d = P_(toks.slice(s, j), src).expr();
        }
        ps.push({ n: nm, d });
        if (j < c && toks[j].v === ',') j++;
      }
      const P = P_(toks, src);
      P.p = c + 1;
      return [{ t: 'def', name, ps, body: body(ind, P, line), decs, line, src: hsrc(c) }];
    }

    if (k === 'class') {
      const c = hdr(1);
      const name = toks[1].v;
      let base = null;
      if (toks[2] && toks[2].v === '(' && toks[3] && toks[3].v !== ')') {
        base = P_(toks.slice(3, c - 1), src).expr();
      }
      const P = P_(toks, src);
      P.p = c + 1;
      return [{ t: 'class', name, base, body: body(ind, P, line), decs, line, src: hsrc(c) }];
    }

    if (k === 'if' || k === 'while') {
      const c = hdr(1);
      const cond = P_(toks.slice(1, c), src).expr();
      const cs = src.slice(toks[1].s, toks[c - 1].e).replace(/\s+/g, ' ');
      const P = P_(toks, src);
      P.p = c + 1;
      const b = body(ind, P, line);
      if (k === 'while') return [{ t: 'while', c: cond, cs, body: b, line, src: hsrc(c) }];
      const br = [{ c: cond, cs, body: b, line, src: hsrc(c) }];
      let els = null;
      while (i < L.length && L[i].ind === ind && L[i].toks[0].t === 'name' && (L[i].toks[0].v === 'elif' || L[i].toks[0].v === 'else')) {
        const l2 = L[i++];
        const t2 = l2.toks;
        const c2 = colonSplit(t2, 1);
        if (c2 < 0) throw E('SyntaxError', "expected ':'", l2.line);
        const P2 = P_(t2, src);
        if (t2[0].v === 'else') {
          P2.p = c2 + 1;
          els = body(ind, P2, l2.line);
        } else {
          const cc = P_(t2.slice(1, c2), src).expr();
          const cs2 = src.slice(t2[1].s, t2[c2 - 1].e).replace(/\s+/g, ' ');
          P2.p = c2 + 1;
          br.push({ c: cc, cs: cs2, body: body(ind, P2, l2.line), line: l2.line, src: src.slice(t2[0].s, t2[c2].s).replace(/\s+/g, ' ').trim() });
        }
      }
      return [{ t: 'if', br, els, line }];
    }

    if (k === 'for') {
      const c = hdr(1);
      let q = 1;
      let d = 0;
      for (; q < c; q++) {
        if (toks[q].t === 'op') {
          if ('([{'.includes(toks[q].v)) d++;
          if (')]}'.includes(toks[q].v)) d--;
        } else if (toks[q].v === 'in' && d === 0) break;
      }
      const target = P_(toks.slice(1, q), src).targ();
      const it = P_(toks.slice(q + 1, c), src).expr();
      const P = P_(toks, src);
      P.p = c + 1;
      return [{ t: 'for', target, it, body: body(ind, P, line), line, src: hsrc(c) }];
    }

    if (k === 'try') {
      const c = hdr(1);
      const P = P_(toks, src);
      P.p = c + 1;
      const b = body(ind, P, line);
      const hs = [];
      let fin = null;
      let els = null;
      while (i < L.length && L[i].ind === ind && L[i].toks[0].t === 'name' && ['except', 'else', 'finally'].includes(L[i].toks[0].v)) {
        const l2 = L[i++];
        const t2 = l2.toks;
        const c2 = colonSplit(t2, 1);
        if (c2 < 0) throw E('SyntaxError', "expected ':'", l2.line);
        const P2 = P_(t2, src);
        P2.p = c2 + 1;
        const kk = t2[0].v;
        if (kk === 'except') {
          let ty = null;
          let nm = null;
          if (c2 > 1) {
            let e2 = c2;
            for (let z = 1; z < c2; z++) if (t2[z].v === 'as') { nm = t2[z + 1].v; e2 = z; break; }
            if (e2 > 1) ty = P_(t2.slice(1, e2), src).expr();
          }
          hs.push({ ty, nm, body: body(ind, P2, l2.line) });
        } else if (kk === 'else') els = body(ind, P2, l2.line);
        else fin = body(ind, P2, l2.line);
      }
      return [{ t: 'try', body: b, hs, els, fin, line }];
    }

    if (k === 'with' || k === 'yield' || k === 'async' || k === 'await' || k === 'match') {
      throw E('SyntaxError', `'${k}' is not supported by this tracer`, line);
    }
    return simple(toks, line);
  }

  return block(L.length ? L[0].ind : 0);
}

function mkBuiltins(I) {
  const B = Object.create(null);
  const bi = (n, f) => { B[n] = new PBi(n, f); };
  const kwd = (kw, k, d) => (kw && k in kw ? kw[k] : d);
  const call = (f, a, kw, fr) => I.callv(f, a, kw || {}, fr);

  bi('print', (a, kw) => {
    const s = a.map(str).join(kwd(kw, 'sep', ' ')) + kwd(kw, 'end', '\n');
    I.out += s;
    I.printed = (I.printed || '') + s;
    return null;
  });
  bi('len', (a) => {
    const v = a[0];
    if (typeof v === 'string' || Array.isArray(v)) return v.length;
    if (v instanceof PTup) return v.a.length;
    if (v instanceof PDict || v instanceof PSet) return v.m.size;
    throw E('TypeError', `object of type '${tname(v)}' has no len()`);
  });
  bi('range', (a) => {
    const [s, e, st] = a.length === 1 ? [0, a[0], 1] : [a[0], a[1], a[2] === undefined ? 1 : a[2]];
    const o = [];
    if (Math.abs(e - s) / Math.abs(st || 1) > 2e6) throw E('MemoryError', 'range too large for this tracer');
    if (st === 0) throw E('ValueError', 'range() arg 3 must not be zero');
    for (let i = s; st > 0 ? i < e : i > e; i += st) o.push(i);
    return o;
  });
  bi('int', (a) => {
    const v = a[0];
    if (v === undefined) return 0;
    if (typeof v === 'string') {
      const t = v.trim();
      if (!/^[-+]?\d+$/.test(t)) throw E('ValueError', `invalid literal for int() with base 10: ${qs(v)}`);
      return parseInt(t, 10);
    }
    if (isF(v)) {
      if (!Number.isFinite(v.v)) throw E('OverflowError', 'cannot convert float infinity to integer');
      return Math.trunc(v.v);
    }
    return nv(v);
  });
  bi('float', (a) => {
    const v = a[0];
    if (v === undefined) return new PF(0);
    if (typeof v === 'string') {
      const t = v.trim().toLowerCase();
      if (/^[-+]?inf(inity)?$/.test(t)) return new PF(t[0] === '-' ? -Infinity : Infinity);
      if (t === 'nan') return new PF(NaN);
      if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/.test(t)) throw E('ValueError', `could not convert string to float: ${qs(v)}`);
      return new PF(parseFloat(t));
    }
    return new PF(nv(v));
  });
  bi('str', (a) => (a.length ? str(a[0]) : ''));
  bi('repr', (a) => repr(a[0]));
  bi('bool', (a) => (a.length ? truthy(a[0]) : false));
  bi('abs', (a) => (isF(a[0]) ? new PF(Math.abs(a[0].v)) : Math.abs(nv(a[0]))));
  bi('round', (a) => {
    const v = nv(a[0]);
    const n = a[1] === undefined ? 0 : a[1];
    const m = 10 ** n;
    const r = (Math.round(Math.abs(v) * m) / m) * Math.sign(v);
    return a[1] === undefined ? (Math.abs(v % 1) === 0.5 ? 2 * Math.round(v / 2) : Math.round(v)) : new PF(r);
  });
  const mm = (name, cmpF) =>
    bi(name, (a, kw, fr) => {
      const it = a.length === 1 ? iter(a[0]) : a;
      if (!it.length) {
        if (kw && 'default' in kw) return kw.default;
        throw E('ValueError', name + '() arg is an empty sequence');
      }
      const key = kw && kw.key ? (x) => call(kw.key, [x], null, fr) : (x) => x;
      let best = it[0];
      let bk = key(best);
      for (let i = 1; i < it.length; i++) {
        const k = key(it[i]);
        if (cmpF(k, bk)) { best = it[i]; bk = k; }
      }
      return best;
    });
  mm('min', (k, b) => lt(k, b));
  mm('max', (k, b) => lt(b, k));
  bi('sum', (a) => { let s = a[1] === undefined ? 0 : a[1]; for (const x of iter(a[0])) s = arith('+', s, x); return s; });
  bi('sorted', (a, kw, fr) => {
    const r = iter(a[0]);
    const key = kw && kw.key ? (x) => call(kw.key, [x], null, fr) : (x) => x;
    const d = r.map((x) => [key(x), x]);
    d.sort((p, q) => (kw && truthy(kw.reverse) ? cmpf(q[0], p[0]) : cmpf(p[0], q[0])));
    return d.map((x) => x[1]);
  });
  bi('reversed', (a) => iter(a[0]).reverse());
  bi('enumerate', (a) => iter(a[0]).map((x, i) => new PTup([i + (a[1] || 0), x])));
  bi('zip', (a) => {
    const l = a.map(iter);
    const n = Math.min(...l.map((x) => x.length));
    return Array.from({ length: n }, (_, i) => new PTup(l.map((x) => x[i])));
  });
  bi('list', (a) => (a.length ? iter(a[0]) : []));
  bi('tuple', (a) => new PTup(a.length ? iter(a[0]) : []));
  bi('set', (a) => {
    const s = new PSet();
    if (a.length) for (const x of iter(a[0])) s.m.set(hk(x), x);
    return s;
  });
  bi('dict', (a, kw) => {
    const d = new PDict();
    if (a.length) {
      const s = a[0];
      if (s instanceof PDict) s.m.forEach(([k, v]) => dset(d, k, v));
      else for (const p of iter(s)) { const q = iter(p); dset(d, q[0], q[1]); }
    }
    if (kw) for (const k in kw) dset(d, k, kw[k]);
    return d;
  });
  bi('any', (a) => iter(a[0]).some(truthy));
  bi('all', (a) => iter(a[0]).every(truthy));
  bi('ord', (a) => a[0].codePointAt(0));
  bi('chr', (a) => String.fromCodePoint(a[0]));
  bi('divmod', (a) => new PTup([arith('//', a[0], a[1]), arith('%', a[0], a[1])]));
  bi('pow', (a) => arith('**', a[0], a[1]));
  bi('map', (a, kw, fr) => iter(a[1]).map((x) => call(a[0], [x], null, fr)));
  bi('filter', (a, kw, fr) => iter(a[1]).filter((x) => truthy(a[0] === null ? x : call(a[0], [x], null, fr))));
  bi('isinstance', (a) => {
    const t = a[1];
    const n = tname(a[0]);
    const ok = (x) =>
      x instanceof PBi
        ? x.name === 'int'
          ? n === 'int' || n === 'bool'
          : x.name === 'float'
            ? n === 'float'
            : x.name === 'str'
              ? n === 'str'
              : x.name === 'list'
                ? n === 'list'
                : x.name === 'dict'
                  ? n === 'dict'
                  : x.name === 'bool'
                    ? n === 'bool'
                    : false
        : x instanceof PCls
          ? a[0] instanceof PObj && I.isSub(a[0].cls, x)
          : false;
    return t instanceof PTup ? t.a.some(ok) : ok(t);
  });
  bi('input', () => { throw E('EOFError', 'input() is not available in the tracer'); });
  bi('super', (a, kw, fr) => {
    const f = I.curFn(fr);
    if (!f || !f.cls) throw E('RuntimeError', 'super(): no arguments');
    return new PSup(fr.vars[f.ps[0].n], f.cls.base);
  });
  bi('Counter', (a) => {
    const d = new PDict('Counter');
    if (a.length) for (const x of iter(a[0])) { const h = hk(x); const c = d.m.get(h); d.m.set(h, [x, c ? c[1] + 1 : 1]); }
    return d;
  });
  bi('OrderedDict', (a) => {
    const d = new PDict('OrderedDict');
    if (a.length) for (const p of iter(a[0])) { const q = iter(p); dset(d, q[0], q[1]); }
    return d;
  });
  bi('defaultdict', (a) => {
    const d = new PDict('defaultdict');
    d.df = a[0] || null;
    return d;
  });
  bi('deque', (a) => {
    const r = a.length ? iter(a[0]) : [];
    r.dq = true;
    return r;
  });

  for (const n of [
    'Exception', 'ValueError', 'TypeError', 'KeyError', 'IndexError', 'ZeroDivisionError',
    'NameError', 'RuntimeError', 'AttributeError', 'StopIteration', 'AssertionError',
    'RecursionError', 'ArithmeticError', 'LookupError', 'NotImplementedError', 'OverflowError',
    'MemoryError', 'EOFError', 'ModuleNotFoundError', 'ImportError', 'SyntaxError',
    'IndentationError', 'UnboundLocalError',
  ]) {
    B[n] = new PExcT(n);
  }
  B.__name__ = '__main__';
  return B;
}

const HIER = {
  KeyError: 'LookupError',
  IndexError: 'LookupError',
  LookupError: 'Exception',
  ZeroDivisionError: 'ArithmeticError',
  OverflowError: 'ArithmeticError',
  ArithmeticError: 'Exception',
  UnboundLocalError: 'NameError',
  RecursionError: 'RuntimeError',
  ModuleNotFoundError: 'ImportError',
  IndentationError: 'SyntaxError',
};

function siftd(h, s, pos) {
  const it = h[pos];
  while (pos > s) {
    const pp = (pos - 1) >> 1;
    const par = h[pp];
    if (lt(it, par)) { h[pos] = par; pos = pp; } else break;
  }
  h[pos] = it;
}

function siftu(h, pos) {
  const n = h.length;
  const it = h[pos];
  let c = 2 * pos + 1;
  while (c < n) {
    const r = c + 1;
    if (r < n && !lt(h[c], h[r])) c = r;
    h[pos] = h[c];
    pos = c;
    c = 2 * pos + 1;
  }
  h[pos] = it;
  siftd(h, 0, pos);
}

function mkMemoWrapper(fn) {
  if (!(fn instanceof PFn)) return fn;
  if (!fn.memo) fn.memo = new Map();
  return fn;
}

function mkMods(I) {
  const bi = (n, f) => new PBi(n, f);
  const call = (f, a, kw, fr) => I.callv(f, a, kw || {}, fr);
  const cacheDec = bi('cache', (a) => {
    if (a.length === 1 && a[0] instanceof PFn) return mkMemoWrapper(a[0]);
    return bi('cache_inner', (fnArgs) => mkMemoWrapper(fnArgs[0]));
  });

  return {
    heapq: new PMod('heapq', {
      heappush: bi('heappush', (a) => { a[0].push(a[1]); siftd(a[0], 0, a[0].length - 1); return null; }),
      heappop: bi('heappop', (a) => {
        const h = a[0];
        if (!h.length) throw E('IndexError', 'index out of range');
        const l = h.pop();
        if (!h.length) return l;
        const r = h[0];
        h[0] = l;
        siftu(h, 0);
        return r;
      }),
      heapify: bi('heapify', (a) => { for (let i = (a[0].length >> 1) - 1; i >= 0; i--) siftu(a[0], i); return null; }),
      nlargest: bi('nlargest', (a, kw, fr) => {
        const key = kw && kw.key ? (x) => call(kw.key, [x], null, fr) : (x) => x;
        return iter(a[1]).map((x) => [key(x), x]).sort((p, q) => cmpf(q[0], p[0])).slice(0, a[0]).map((x) => x[1]);
      }),
      nsmallest: bi('nsmallest', (a, kw, fr) => {
        const key = kw && kw.key ? (x) => call(kw.key, [x], null, fr) : (x) => x;
        return iter(a[1]).map((x) => [key(x), x]).sort((p, q) => cmpf(p[0], q[0])).slice(0, a[0]).map((x) => x[1]);
      }),
    }),
    math: new PMod('math', {
      sqrt: bi('sqrt', (a) => { if (nv(a[0]) < 0) throw E('ValueError', 'math domain error'); return new PF(Math.sqrt(nv(a[0]))); }),
      floor: bi('floor', (a) => Math.floor(nv(a[0]))),
      ceil: bi('ceil', (a) => Math.ceil(nv(a[0]))),
      gcd: bi('gcd', (a) => { let x = Math.abs(a[0]); let y = Math.abs(a[1]); while (y) [x, y] = [y, x % y]; return x; }),
      inf: new PF(Infinity),
      pi: new PF(Math.PI),
      log: bi('log', (a) => new PF(a[1] ? Math.log(nv(a[0])) / Math.log(nv(a[1])) : Math.log(nv(a[0])))),
      pow: bi('pow', (a) => new PF(nv(a[0]) ** nv(a[1]))),
      fabs: bi('fabs', (a) => new PF(Math.abs(nv(a[0])))),
    }),
    sys: new PMod('sys', { maxsize: 2 ** 53 - 1 }),
    typing: new PMod('typing', {}),
    functools: new PMod('functools', {
      lru_cache: cacheDec,
      cache: cacheDec,
    }),
  };
}

class Interp {
  constructor() {
    this.out = '';
    this.steps = [];
    this.stack = [];
    this.B = mkBuiltins(this);
    this.mods = mkMods(this);
    this.g = Object.create(null);
    this.gf = { name: 'global', vars: this.g, parent: null, glb: new Set(), nl: new Set() };
    this.stack.push(this.gf);
    this.t0 = Date.now();
    this.last = null;
    this.depth = 0;
  }

  isSub(c, t) {
    for (; c; c = c.base) if (c === t) return true;
    return false;
  }

  curFn(fr) {
    return fr.fn;
  }

  lookup(n, fr) {
    if (fr.glb.has(n) && n in this.g) return this.g[n];
    for (let f = fr; f; f = f.parent) {
      if (n in f.vars) return f.vars[n];
      if (f.parent === null) break;
    }
    if (n in this.g) return this.g[n];
    if (n in this.B) return this.B[n];
    throw E('NameError', `name '${n}' is not defined`);
  }

  store(n, v, fr) {
    if (fr.glb.has(n)) this.g[n] = v;
    else if (fr.nl.has(n)) {
      for (let f = fr.parent; f; f = f.parent) {
        if (n in f.vars) { f.vars[n] = v; return; }
      }
      fr.vars[n] = v;
    } else fr.vars[n] = v;
  }

  snap(node, rec, x) {
    if (this.steps.length >= 3000) throw E('RuntimeError', 'Stopped after 3000 steps (possible infinite loop)');
    if (Date.now() - this.t0 > 2500) throw E('RuntimeError', 'Stopped: the program took too long to trace');
    this.steps.push({
      line: node.line,
      src: node.src || '',
      kind: x.kind,
      reads: rec ? rec.reads.slice(0, 6) : [],
      ops: rec ? rec.ops.slice(0, 6) : [],
      print: rec && rec.print,
      note: rec && rec.note,
      ...x,
      fr: this.stack.map((f) => {
        const vars = {};
        for (const k in f.vars) {
          const v = f.vars[k];
          if (v instanceof PFn || v instanceof PCls || v instanceof PMod || v instanceof PBi || v instanceof PBound) continue;
          vars[k] = dsp(v);
        }
        return { name: f.name, vars };
      }),
      out: this.out,
    });
  }

  R() {
    return { reads: [], ops: [] };
  }

  callv(f, a, kw, fr) {
    if (f instanceof PBi) return f.f(a, kw, fr);
    if (f instanceof PExcT) return new PExcO(f.name, a.length ? str(a[0]) : '');
    if (f instanceof PBound) return this.callv(f.f, [f.s, ...a], kw, fr);
    if (f instanceof PFn) return this.callFn(f, a, kw, fr);
    if (f instanceof PCls) {
      if (this.isSub(f, null)) return null;
      const o = new PObj(f);
      let c = f;
      let init = null;
      for (; c; c = c.base) if ('__init__' in c.ns) { init = c.ns.__init__; break; }
      if (init) this.callFn(init, [o, ...a], kw, fr);
      else if (a.length && this.excBase(f)) o.a.args = a;
      return o;
    }
    throw E('TypeError', `'${tname(f)}' object is not callable`);
  }

  excBase(c) {
    for (; c; c = c.base) if (c.base === null && c.exc) return true;
    return false;
  }

  callFn(f, a, kw, fr) {
    if (f.memo) {
      try {
        const key = a.map(hk).join('|');
        if (f.memo.has(key)) return f.memo.get(key);
      } catch {}
    }

    const vars = Object.create(null);
    const ps = f.ps;
    if (a.length > ps.length) {
      throw E('TypeError', `${f.name}() takes ${ps.length} positional argument${ps.length === 1 ? '' : 's'} but ${a.length} were given`);
    }
    ps.forEach((p, i) => {
      if (i < a.length) vars[p.n] = a[i];
      else if (kw && p.n in kw) vars[p.n] = kw[p.n];
      else if (p.d !== null && p.d !== undefined) vars[p.n] = p.dv;
      else throw E('TypeError', `${f.name}() missing 1 required positional argument: '${p.n}'`);
    });
    if (this.stack.length > 180) throw E('RecursionError', 'maximum recursion depth exceeded');

    const fr2 = { name: f.name, vars, parent: f.cl, fn: f, glb: new Set(), nl: new Set() };
    if (f.lam) return this.ev(f.body, fr2, this.R());

    this.stack.push(fr2);
    this.snap(
      { line: f.line, src: 'call ' + f.name + '(' + a.slice(0, 4).map((x) => repr(x)).join(', ') + ')' },
      null,
      { kind: 'call', fn: f.name, args: a.map((x) => dsp(x)) }
    );
    let rv = null;
    try {
      this.exec(f.body, fr2);
    } catch (e) {
      if (e instanceof PRet) rv = e.v;
      else {
        this.stack.pop();
        throw e;
      }
    }
    this.stack.pop();

    if (f.memo) {
      try {
        const key = a.map(hk).join('|');
        f.memo.set(key, rv);
      } catch {}
    }
    return rv;
  }

  ev(n, fr, rec) {
    switch (n.t) {
      case 'const': return n.v;
      case 'name': {
        const v = this.lookup(n.n, fr);
        if (rec.reads.length < 6 && !(v instanceof PFn || v instanceof PCls || v instanceof PMod || v instanceof PBi)) {
          rec.reads.push({ n: n.n, v: dsp(v) });
        }
        return v;
      }
      case 'fstr':
        return n.parts.map((p) => (typeof p === 'string' ? p : this.fmt(this.ev(p.e, fr, rec), p.fm, p.cv))).join('');
      case 'list': return n.a.map((x) => this.ev(x, fr, rec));
      case 'tuple': return new PTup(n.a.map((x) => this.ev(x, fr, rec)));
      case 'set': {
        const s = new PSet();
        n.a.forEach((x) => { const v = this.ev(x, fr, rec); s.m.set(hk(v), v); });
        return s;
      }
      case 'dict': {
        const d = new PDict();
        n.kv.forEach(([k, v]) => dset(d, this.ev(k, fr, rec), this.ev(v, fr, rec)));
        return d;
      }
      case 'comp': return this.comp(n, fr, rec);
      case 'lam':
        return new PFn('<lambda>', n.ps.map((p) => ({ n: p.n, d: p.d, dv: p.d ? this.ev(p.d, fr, rec) : null })), n.body, fr, true);
      case 'un': {
        const v = this.ev(n.e, fr, rec);
        if (n.op === '-') {
          if (!isN(v)) throw E('TypeError', `bad operand type for unary -: '${tname(v)}'`);
          return isF(v) ? new PF(-v.v) : -nv(v);
        }
        if (n.op === '~') return ~nv(v);
        return isF(v) ? v : nv(v);
      }
      case 'not': return !truthy(this.ev(n.e, fr, rec));
      case 'bool': {
        const l = this.ev(n.l, fr, rec);
        if (n.op === 'and') return truthy(l) ? this.ev(n.r, fr, rec) : l;
        return truthy(l) ? l : this.ev(n.r, fr, rec);
      }
      case 'ifx': return truthy(this.ev(n.c, fr, rec)) ? this.ev(n.a, fr, rec) : this.ev(n.b, fr, rec);
      case 'bin': {
        const l = this.ev(n.l, fr, rec);
        const r = this.ev(n.r, fr, rec);
        const res = arith(n.op, l, r);
        if (rec.ops.length < 6 && isN(res)) rec.ops.push({ l: dsp(l), op: n.op, r: dsp(r), res: dsp(res) });
        return res;
      }
      case 'cmp': {
        let l = this.ev(n.e[0], fr, rec);
        let res = true;
        for (let i = 0; i < n.ops.length; i++) {
          const r = this.ev(n.e[i + 1], fr, rec);
          const op = n.ops[i];
          let b;
          switch (op) {
            case '==': b = eq(l, r); break;
            case '!=': b = !eq(l, r); break;
            case '<': b = lt(l, r); break;
            case '>': b = lt(r, l); break;
            case '<=': b = !lt(r, l); break;
            case '>=': b = !lt(l, r); break;
            case 'in': b = has(r, l); break;
            case 'not in': b = !has(r, l); break;
            case 'is': b = l === r || (isN(l) && isN(r) && nv(l) === nv(r) && !isF(l)); break;
            case 'is not': b = !(l === r || (isN(l) && isN(r) && nv(l) === nv(r) && !isF(l))); break;
          }
          if (rec.ops.length < 6) rec.ops.push({ l: dsp(l), op, r: dsp(r), res: b });
          if (!b) { res = false; break; }
          l = r;
        }
        return res;
      }
      case 'idx': return this.index(this.ev(n.o, fr, rec), n.i, fr, rec);
      case 'attr': return this.getattr(this.ev(n.o, fr, rec), n.n);
      case 'call': return this.call(n, fr, rec);
      case 'slice': throw E('SyntaxError', 'slice outside brackets');
    }
    throw E('SyntaxError', 'unsupported expression ' + n.t);
  }

  fmt(v, spec, cv) {
    if (cv === 'r') v = repr(v);
    else if (cv === 's') v = str(v);
    if (!spec) return str(v);
    const m = /^([<>^])?(0)?(\d+)?(,)?(?:\.(\d+))?([dfsxbe%])?$/.exec(spec);
    if (!m) throw E('ValueError', "Invalid format specifier '" + spec + "'");
    let s;
    const t = m[6];
    if (t === 'f' || t === 'e' || t === '%') {
      const x = nv(v);
      const d = m[5] === undefined ? 6 : +m[5];
      s = t === 'f' ? x.toFixed(d) : t === '%' ? (x * 100).toFixed(d) + '%' : x.toExponential(d);
    } else if (t === 'd') s = String(nv(v));
    else if (t === 'x') s = nv(v).toString(16);
    else if (t === 'b') s = nv(v).toString(2);
    else if (m[5] !== undefined && typeof v === 'string') s = v.slice(0, +m[5]);
    else s = str(v);
    if (m[4]) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const w = +(m[3] || 0);
    if (s.length < w) {
      const a = m[1] || (typeof v === 'string' ? '<' : '>');
      if (m[2] && !m[1]) s = s.padStart(w, '0');
      else s = a === '<' ? s.padEnd(w) : a === '>' ? s.padStart(w) : s.padStart((w + s.length) >> 1).padEnd(w);
    }
    return s;
  }

  comp(n, fr, rec) {
    const out = n.kind === 'dict' ? new PDict() : n.kind === 'set' ? new PSet() : [];
    const fr2 = { name: fr.name, vars: Object.create(null), parent: fr, glb: fr.glb, nl: fr.nl, fn: fr.fn };
    const go = (i) => {
      if (i === n.cl.length) {
        const v = this.ev(n.e, fr2, rec);
        if (n.kind === 'dict') dset(out, v, this.ev(n.ve, fr2, rec));
        else if (n.kind === 'set') out.m.set(hk(v), v);
        else out.push(v);
        return;
      }
      const c = n.cl[i];
      for (const x of iter(this.ev(c.it, i === 0 ? fr : fr2, rec))) {
        this.assignT(c.target, x, fr2, rec, true);
        if (c.cs.every((k) => truthy(this.ev(k, fr2, rec)))) go(i + 1);
      }
    };
    go(0);
    return out;
  }

  index(o, i, fr, rec) {
    if (i && i.t === 'slice') {
      const lo = i.lo ? this.ev(i.lo, fr, rec) : null;
      const hi = i.hi ? this.ev(i.hi, fr, rec) : null;
      const st = i.st ? this.ev(i.st, fr, rec) : 1;
      return this.slice(o, lo, hi, st);
    }
    return this.get(o, this.ev(i, fr, rec));
  }

  slice(o, lo, hi, st) {
    const arr = typeof o === 'string' ? [...o] : Array.isArray(o) ? o : o instanceof PTup ? o.a : null;
    if (!arr) throw E('TypeError', `'${tname(o)}' object is not subscriptable`);
    const n = arr.length;
    const s = st === null ? 1 : nv(st);
    if (s === 0) throw E('ValueError', 'slice step cannot be zero');
    const nm = (v, d) => (v === null ? d : ((v = nv(v)), v < 0 ? Math.max(s > 0 ? 0 : -1, v + n) : Math.min(v, s > 0 ? n : n - 1)));
    const a = nm(lo, s > 0 ? 0 : n - 1);
    const b = nm(hi, s > 0 ? n : -1);
    const r = [];
    if (s > 0) for (let i = a; i < b; i += s) r.push(arr[i]);
    else for (let i = a; i > b; i += s) r.push(arr[i]);
    return typeof o === 'string' ? r.join('') : o instanceof PTup ? new PTup(r) : r;
  }

  get(o, k) {
    if (o instanceof PDict) {
      const h = hk(k);
      if (o.m.has(h)) return o.m.get(h)[1];
      if (o.kind === 'Counter') return 0;
      if (o.kind === 'defaultdict' && o.df) {
        const v = this.callv(o.df, [], {}, this.gf);
        dset(o, k, v);
        return v;
      }
      throw E('KeyError', repr(k));
    }
    const arr = typeof o === 'string' ? o : Array.isArray(o) ? o : o instanceof PTup ? o.a : null;
    if (!arr) throw E('TypeError', `'${tname(o)}' object is not subscriptable`);
    if (!isI(k)) throw E('TypeError', 'indices must be integers or slices, not ' + tname(k));
    let i = nv(k);
    if (i < 0) i += arr.length;
    if (i < 0 || i >= arr.length) throw E('IndexError', (typeof o === 'string' ? 'string' : 'list') + ' index out of range');
    return arr[i];
  }

  setitem(o, k, v) {
    if (o instanceof PDict) { dset(o, k, v); return; }
    if (Array.isArray(o)) {
      let i = nv(k);
      if (i < 0) i += o.length;
      if (i < 0 || i >= o.length) throw E('IndexError', 'list assignment index out of range');
      o[i] = v;
      return;
    }
    throw E('TypeError', `'${tname(o)}' object does not support item assignment`);
  }

  findm(c, n) {
    for (; c; c = c.base) if (n in c.ns) return c.ns[n];
    return null;
  }

  getattr(o, n) {
    if (o instanceof PObj) {
      if (n in o.a) return o.a[n];
      const m = this.findm(o.cls, n);
      if (m) return m instanceof PFn ? new PBound(m, o) : m;
      throw E('AttributeError', `'${o.cls.name}' object has no attribute '${n}'`);
    }
    if (o instanceof PMod) { if (n in o.ns) return o.ns[n]; throw E('AttributeError', `module '${o.name}' has no attribute '${n}'`); }
    if (o instanceof PCls) { const m = this.findm(o, n); if (m) return m; throw E('AttributeError', `type object '${o.name}' has no attribute '${n}'`); }
    if (o instanceof PSup) { const m = this.findm(o.c, n); if (m) return new PBound(m, o.o); throw E('AttributeError', `'super' object has no attribute '${n}'`); }
    if (o instanceof PExcO && n === 'args') return new PTup([o.msg]);
    return new PBi(n, (a, kw, fr) => this.method(o, n, a, kw || {}, fr));
  }

  call(n, fr, rec) {
    const f = n.f;
    const args = [];
    let kw = null;
    for (const a of n.a) {
      const v = this.ev(a.e, fr, rec);
      if (a.k) { kw = kw || {}; kw[a.k] = v; } else args.push(v);
    }
    let fv;
    if (f.t === 'attr') {
      const o = this.ev(f.o, fr, rec);
      fv = this.getattr(o, f.n);
      if (f.n === 'append' || f.n === 'add' || f.n === 'push') {
        rec.note = f.n + ' ' + repr(args[0]) + ' on ' + (f.o.n || 'the collection');
      }
    } else fv = this.ev(f, fr, rec);
    const r = this.callv(fv, args, kw || {}, fr);
    if (fv instanceof PBi && fv.name === 'print') {
      rec.print = (this.printed || '').replace(/\n$/, '');
      this.printed = undefined;
    }
    if (fv instanceof PFn && rec.ops.length < 6) rec.ops.push({ call: fv.name, res: dsp(r) });
    return r;
  }

  method(o, n, a, kw, fr) {
    const bad = () => { throw E('AttributeError', `'${tname(o)}' object has no attribute '${n}'`); };
    if (typeof o === 'string') {
      switch (n) {
        case 'upper': return o.toUpperCase();
        case 'lower': return o.toLowerCase();
        case 'strip': return a.length ? o.replace(new RegExp('^[' + a[0].replace(/[\]\\^-]/g, '\\$&') + ']+|[' + a[0].replace(/[\]\\^-]/g, '\\$&') + ']+$', 'g'), '') : o.trim();
        case 'lstrip': return o.trimStart();
        case 'rstrip': return o.trimEnd();
        case 'split': return a.length && a[0] !== null ? o.split(a[0]) : o.trim() ? o.trim().split(/\s+/) : [];
        case 'join': return iter(a[0]).map((x) => { if (typeof x !== 'string') throw E('TypeError', 'sequence item: expected str instance, ' + tname(x) + ' found'); return x; }).join(o);
        case 'replace': return o.split(a[0]).join(a[1]);
        case 'startswith': return o.startsWith(a[0]);
        case 'endswith': return o.endsWith(a[0]);
        case 'find': return o.indexOf(a[0]);
        case 'index': { const i = o.indexOf(a[0]); if (i < 0) throw E('ValueError', 'substring not found'); return i; }
        case 'count': return a[0] === '' ? o.length + 1 : o.split(a[0]).length - 1;
        case 'isdigit': return /^\d+$/.test(o);
        case 'isalpha': return /^[A-Za-z]+$/.test(o);
        case 'isalnum': return /^[A-Za-z0-9]+$/.test(o);
        case 'title': return o.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
        case 'capitalize': return o ? o[0].toUpperCase() + o.slice(1).toLowerCase() : o;
        case 'zfill': return o.padStart(a[0], '0');
        case 'format': { let i = 0; return o.replace(/\{(\d*)\}/g, (m, d) => str(a[d === '' ? i++ : +d])); }
      }
      bad();
    }
    if (Array.isArray(o)) {
      switch (n) {
        case 'append': o.push(a[0]); return null;
        case 'extend': o.push(...iter(a[0])); return null;
        case 'pop': {
          if (!o.length) throw E('IndexError', 'pop from empty list');
          let i = a.length ? nv(a[0]) : o.length - 1;
          if (i < 0) i += o.length;
          if (i < 0 || i >= o.length) throw E('IndexError', 'pop index out of range');
          return o.splice(i, 1)[0];
        }
        case 'popleft': if (!o.length) throw E('IndexError', 'pop from an empty deque'); return o.shift();
        case 'appendleft': o.unshift(a[0]); return null;
        case 'insert': { let i = nv(a[0]); if (i < 0) i = Math.max(0, i + o.length); o.splice(Math.min(i, o.length), 0, a[1]); return null; }
        case 'remove': { const i = o.findIndex((x) => eq(x, a[0])); if (i < 0) throw E('ValueError', 'list.remove(x): x not in list'); o.splice(i, 1); return null; }
        case 'index': { const i = o.findIndex((x) => eq(x, a[0])); if (i < 0) throw E('ValueError', repr(a[0]) + ' is not in list'); return i; }
        case 'count': return o.filter((x) => eq(x, a[0])).length;
        case 'sort': {
          const key = kw.key ? (x) => this.callv(kw.key, [x], {}, fr) : (x) => x;
          const d = o.map((x) => [key(x), x]);
          d.sort((p, q) => (truthy(kw.reverse) ? cmpf(q[0], p[0]) : cmpf(p[0], q[0])));
          d.forEach((x, i) => { o[i] = x[1]; });
          return null;
        }
        case 'reverse': o.reverse(); return null;
        case 'copy': return o.slice();
        case 'clear': o.length = 0; return null;
      }
      bad();
    }
    if (o instanceof PDict) {
      switch (n) {
        case 'get': { const h = hk(a[0]); return o.m.has(h) ? o.m.get(h)[1] : a.length > 1 ? a[1] : null; }
        case 'items': return [...o.m.values()].map(([k, v]) => new PTup([k, v]));
        case 'keys': return [...o.m.values()].map((x) => x[0]);
        case 'values': return [...o.m.values()].map((x) => x[1]);
        case 'pop': {
          const h = hk(a[0]);
          if (o.m.has(h)) { const v = o.m.get(h)[1]; o.m.delete(h); return v; }
          if (a.length > 1) return a[1];
          throw E('KeyError', repr(a[0]));
        }
        case 'setdefault': { const h = hk(a[0]); if (!o.m.has(h)) dset(o, a[0], a.length > 1 ? a[1] : null); return o.m.get(h)[1]; }
        case 'update': {
          const s = a[0];
          if (s instanceof PDict) {
            s.m.forEach(([k, v]) => {
              if (o.kind === 'Counter') { const c = o.m.get(hk(k)); dset(o, k, (c ? c[1] : 0) + v); } else dset(o, k, v);
            });
          } else if (s) for (const p of iter(s)) { const q = iter(p); dset(o, q[0], q[1]); }
          return null;
        }
        case 'clear': o.m.clear(); return null;
        case 'copy': { const d = new PDict(o.kind); d.df = o.df; o.m.forEach((v, h) => d.m.set(h, [...v])); return d; }
        case 'popitem': {
          if (!o.m.size) throw E('KeyError', 'popitem(): dictionary is empty');
          const last = kw.last === undefined ? true : truthy(kw.last);
          const ks = [...o.m.keys()];
          const h = last ? ks[ks.length - 1] : ks[0];
          const [k, v] = o.m.get(h);
          o.m.delete(h);
          return new PTup([k, v]);
        }
        case 'move_to_end': {
          const h = hk(a[0]);
          if (!o.m.has(h)) throw E('KeyError', repr(a[0]));
          const e = o.m.get(h);
          o.m.delete(h);
          const last = kw.last === undefined && a.length < 2 ? true : truthy(kw.last !== undefined ? kw.last : a[1]);
          if (last) o.m.set(h, e);
          else {
            const rest = [...o.m];
            o.m.clear();
            o.m.set(h, e);
            rest.forEach(([x, y]) => o.m.set(x, y));
          }
          return null;
        }
        case 'most_common': {
          const r = [...o.m.values()]
            .map((x, i) => [x, i])
            .sort((p, q) => nv(q[0][1]) - nv(p[0][1]) || p[1] - q[1])
            .map((x) => new PTup([x[0][0], x[0][1]]));
          return a.length ? r.slice(0, a[0]) : r;
        }
      }
      bad();
    }
    if (o instanceof PSet) {
      switch (n) {
        case 'add': o.m.set(hk(a[0]), a[0]); return null;
        case 'remove': if (!o.m.has(hk(a[0]))) throw E('KeyError', repr(a[0])); o.m.delete(hk(a[0])); return null;
        case 'discard': o.m.delete(hk(a[0])); return null;
        case 'update': for (const x of iter(a[0])) o.m.set(hk(x), x); return null;
        case 'union': { const s = new PSet(); o.m.forEach((v, h) => s.m.set(h, v)); for (const x of iter(a[0])) s.m.set(hk(x), x); return s; }
        case 'intersection': { const s = new PSet(); const b = new Set(iter(a[0]).map(hk)); o.m.forEach((v, h) => { if (b.has(h)) s.m.set(h, v); }); return s; }
        case 'difference': { const s = new PSet(); const b = new Set(iter(a[0]).map(hk)); o.m.forEach((v, h) => { if (!b.has(h)) s.m.set(h, v); }); return s; }
        case 'pop': { if (!o.m.size) throw E('KeyError', 'pop from an empty set'); const h = o.m.keys().next().value; const v = o.m.get(h); o.m.delete(h); return v; }
        case 'copy': { const s = new PSet(); o.m.forEach((v, h) => s.m.set(h, v)); return s; }
        case 'clear': o.m.clear(); return null;
      }
      bad();
    }
    if (o instanceof PTup) {
      if (n === 'count') return o.a.filter((x) => eq(x, a[0])).length;
      if (n === 'index') return o.a.findIndex((x) => eq(x, a[0]));
    }
    bad();
  }

  assignT(t, v, fr, rec, quiet) {
    if (t.t === 'name') { this.store(t.n, v, fr); return; }
    if (t.t === 'tuple' || t.t === 'list') {
      const it = iter(v);
      if (it.length !== t.a.length) {
        throw E('ValueError', it.length > t.a.length ? `too many values to unpack (expected ${t.a.length})` : `not enough values to unpack (expected ${t.a.length}, got ${it.length})`);
      }
      t.a.forEach((x, i) => this.assignT(x, it[i], fr, rec, quiet));
      return;
    }
    if (t.t === 'idx') {
      const o = this.ev(t.o, fr, rec);
      const k = this.ev(t.i, fr, rec);
      this.setitem(o, k, v);
      return;
    }
    if (t.t === 'attr') {
      const o = this.ev(t.o, fr, rec);
      if (!(o instanceof PObj)) throw E('AttributeError', `cannot set attribute on '${tname(o)}'`);
      o.a[t.n] = v;
      return;
    }
    throw E('SyntaxError', 'cannot assign to this expression');
  }

  collectTargets(t, v, fr) {
    if (t.t === 'name') {
      const had = t.n in fr.vars || (fr.glb.has(t.n) && t.n in this.g);
      const old = had ? (fr.glb.has(t.n) ? this.g[t.n] : fr.vars[t.n]) : undefined;
      return [{ n: t.n, old: old === undefined ? undefined : dsp(old), nw: dsp(v), item: false }];
    }
    if (t.t === 'tuple' || t.t === 'list') {
      let it = [];
      try { it = iter(v); } catch {}
      const out = [];
      t.a.forEach((x, idx) => {
        out.push(...this.collectTargets(x, it[idx], fr));
      });
      return out;
    }
    if (t.t === 'idx') {
      try {
        const o = this.ev(t.o, fr, this.R());
        const k = this.ev(t.i, fr, this.R());
        let old;
        try { old = this.get(o, k); } catch { old = undefined; }
        const baseName = t.o.n || (t.o.t === 'idx' && t.o.o && t.o.o.n ? t.o.o.n + '[…]' : 'item');
        return [{ n: baseName + '[' + repr(k) + ']', old: old === undefined ? undefined : dsp(old), nw: dsp(v), item: true }];
      } catch {
        return [{ n: 'item', old: undefined, nw: dsp(v), item: true }];
      }
    }
    if (t.t === 'attr') {
      try {
        const o = this.ev(t.o, fr, this.R());
        const old = o instanceof PObj && t.n in o.a ? o.a[t.n] : undefined;
        return [{ n: (t.o.n || 'obj') + '.' + t.n, old: old === undefined ? undefined : dsp(old), nw: dsp(v), item: true }];
      } catch {
        return [{ n: 'attr', old: undefined, nw: dsp(v), item: true }];
      }
    }
    return [{ n: '?', old: undefined, nw: dsp(v), item: false }];
  }

  buildTgt(entries) {
    if (!entries || !entries.length) return null;
    const [first, ...rest] = entries;
    return rest.length ? { ...first, extra: rest } : first;
  }

  tgtInfo(t, fr) {
    if (t.t === 'name') {
      const had = t.n in fr.vars || (fr.glb.has(t.n) && t.n in this.g);
      const old = had ? (fr.glb.has(t.n) ? this.g[t.n] : fr.vars[t.n]) : undefined;
      return { n: t.n, old, had };
    }
    if (t.t === 'idx') {
      try {
        const o = this.ev(t.o, fr, this.R());
        const k = this.ev(t.i, fr, this.R());
        let old;
        try { old = this.get(o, k); } catch { old = undefined; }
        return { n: (t.o.n || 'item') + '[' + repr(k) + ']', old, item: 1 };
      } catch { return { n: 'item', old: undefined, item: 1 }; }
    }
    if (t.t === 'attr') {
      try {
        const o = this.ev(t.o, fr, this.R());
        return { n: (t.o.n || 'obj') + '.' + t.n, old: o instanceof PObj ? o.a[t.n] : undefined, item: 1 };
      } catch { return { n: 'attr', old: undefined, item: 1 }; }
    }
    return { n: '?', old: undefined };
  }

  exec(b, fr) {
    for (const s of b) this.run1(s, fr);
  }

  run1(s, fr) {
    const rec = this.R();
    switch (s.t) {
      case 'expr': {
        this.ev(s.e, fr, rec);
        this.printed = undefined;
        this.snap(s, rec, { kind: 'expr' });
        break;
      }
      case 'assign': {
        const v = this.ev(s.e, fr, rec);
        const entries = this.collectTargets(s.ts[0], v, fr);
        for (const t of s.ts) this.assignT(t, v, fr, rec);
        const tgt = this.buildTgt(entries);
        this.snap(s, rec, { kind: 'assign', tgt });
        break;
      }
      case 'aug': {
        const info = this.tgtInfo(s.target, fr);
        const cur = this.ev(s.target, fr, rec);
        const rv = this.ev(s.e, fr, rec);
        let nv_;
        if (Array.isArray(cur) && s.op === '+') { cur.push(...iter(rv)); nv_ = cur; }
        else nv_ = arith(s.op, cur, rv);
        rec.reads.unshift({ n: info.n, v: dsp(cur) });
        rec.ops.push({ l: dsp(cur), op: s.op, r: dsp(rv), res: dsp(nv_) });
        this.assignT(s.target, nv_, fr, rec);
        this.snap(s, rec, { kind: 'aug', tgt: { n: info.n, old: dsp(cur), nw: dsp(nv_), item: info.item } });
        break;
      }
      case 'if': {
        for (const b of s.br) {
          const r = this.R();
          const c = truthy(this.ev(b.c, fr, r));
          this.snap(b, r, { kind: 'if', cond: c, cs: b.cs });
          if (c) { this.exec(b.body, fr); return; }
        }
        if (s.els) this.exec(s.els, fr);
        break;
      }
      case 'while': {
        for (;;) {
          const r = this.R();
          const c = truthy(this.ev(s.c, fr, r));
          this.snap(s, r, { kind: 'while', cond: c, cs: s.cs });
          if (!c) break;
          try { this.exec(s.body, fr); }
          catch (e) { if (e instanceof PBrk) break; if (e instanceof PCnt) continue; throw e; }
        }
        break;
      }
      case 'for': {
        const it = iter(this.ev(s.it, fr, rec));
        const itr = repr(it.length > 8 ? [...it.slice(0, 8)] : it).replace(/\]$/, it.length > 8 ? ', …]' : ']');
        for (const v of it) {
          const entries = this.collectTargets(s.target, v, fr);
          this.assignT(s.target, v, fr, rec);
          const tgt = this.buildTgt(entries);
          this.snap(s, null, { kind: 'for', tgt, iter: itr });
          try { this.exec(s.body, fr); }
          catch (e) { if (e instanceof PBrk) break; if (e instanceof PCnt) continue; throw e; }
        }
        break;
      }
      case 'def': {
        let f = new PFn(
          s.name,
          s.ps.map((p) => ({ n: p.n, d: p.d, dv: p.d ? this.ev(p.d, fr, rec) : null })),
          s.body,
          fr,
          false
        );
        f.line = s.line;
        if (s.decs && s.decs.length) {
          for (let di = s.decs.length - 1; di >= 0; di--) {
            const decExpr = s.decs[di];
            try {
              const decObj = this.ev(decExpr, fr, rec);
              f = this.callv(decObj, [f], {}, fr);
            } catch {
              const decName = decExpr.n || (decExpr.f && decExpr.f.n) || (decExpr.f && decExpr.f.n) || '';
              if (/lru_cache|cache/.test(decName)) f = mkMemoWrapper(f);
            }
          }
        }
        this.store(s.name, f, fr);
        this.snap(s, rec, { kind: 'def' });
        break;
      }
      case 'class': {
        const base = s.base ? this.ev(s.base, fr, rec) : null;
        const ns = Object.create(null);
        const cl = new PCls(s.name, base instanceof PCls ? base : null, ns);
        if (base instanceof PExcT) { cl.exc = true; cl.excName = base.name; }
        if (base instanceof PCls && base.exc) { cl.exc = true; cl.excName = base.excName; }
        const fr2 = { name: s.name, vars: ns, parent: fr, glb: new Set(), nl: new Set() };
        this.exec(s.body, fr2);
        for (const k in ns) if (ns[k] instanceof PFn) ns[k].cls = cl;
        this.store(s.name, cl, fr);
        this.snap(s, rec, { kind: 'def' });
        break;
      }
      case 'ret': {
        const v = s.e ? this.ev(s.e, fr, rec) : null;
        this.snap(s, rec, { kind: 'return', ret: dsp(v), fn: fr.name });
        throw new PRet(v);
      }
      case 'pass': break;
      case 'brk': throw new PBrk();
      case 'cnt': throw new PCnt();
      case 'imp': {
        for (const [n, a] of s.m) {
          const m =
            this.mods[n] ||
            (n === 'collections'
              ? new PMod('collections', {
                  Counter: this.B.Counter,
                  OrderedDict: this.B.OrderedDict,
                  defaultdict: this.B.defaultdict,
                  deque: this.B.deque,
                })
              : null);
          if (!m) {
            throw E('ModuleNotFoundError', `No module named '${n}' (tracer supports: heapq, math, collections, sys, typing, functools)`);
          }
          this.store(a.split('.')[0], m, fr);
        }
        rec.note = 'Imported ' + s.m.map((x) => x[0]).join(', ') + '.';
        this.snap(s, rec, { kind: 'expr' });
        break;
      }
      case 'from': {
        const m =
          s.mod === 'collections'
            ? new PMod('collections', {
                Counter: this.B.Counter,
                OrderedDict: this.B.OrderedDict,
                defaultdict: this.B.defaultdict,
                deque: this.B.deque,
              })
            : this.mods[s.mod];
        if (!m) {
          throw E('ModuleNotFoundError', `No module named '${s.mod}' (tracer supports: heapq, math, collections, sys, typing, functools)`);
        }
        for (const [x, a] of s.m) {
          if (x === '*') { for (const k in m.ns) this.store(k, m.ns[k], fr); continue; }
          if (!(x in m.ns)) {
            if (s.mod === 'typing' || s.mod === 'functools') {
              this.store(a, new PBi(x, (args) => args[0]), fr);
              continue;
            }
            throw E('ImportError', `cannot import name '${x}' from '${s.mod}'`);
          }
          this.store(a, m.ns[x], fr);
        }
        rec.note = 'Imported ' + s.m.map((x) => x[0]).join(', ') + ' from ' + s.mod + '.';
        this.snap(s, rec, { kind: 'expr' });
        break;
      }
      case 'global': s.n.forEach((n) => fr.glb.add(n)); break;
      case 'nonlocal': s.n.forEach((n) => fr.nl.add(n)); break;
      case 'raise': {
        let e = s.e ? this.ev(s.e, fr, rec) : null;
        if (e === null) throw E('RuntimeError', 'No active exception to reraise');
        if (e instanceof PExcT) e = new PExcO(e.name, '');
        if (e instanceof PCls) e = this.callv(e, [], {}, fr);
        rec.note = 'raise ' + tname(e);
        this.snap(s, rec, { kind: 'expr' });
        if (e instanceof PExcO) throw E(e.type, e.msg, e);
        if (e instanceof PObj && this.excBase(e.cls)) {
          throw E(e.cls.name, e.a.args && e.a.args.length ? str(e.a.args[0]) : '', e);
        }
        throw E('TypeError', 'exceptions must derive from BaseException');
      }
      case 'assert': {
        if (!truthy(this.ev(s.c, fr, rec))) throw E('AssertionError', s.m ? str(this.ev(s.m, fr, rec)) : '');
        break;
      }
      case 'del': {
        const t = s.e;
        if (t.t === 'idx') {
          const o = this.ev(t.o, fr, rec);
          const k = this.ev(t.i, fr, rec);
          if (o instanceof PDict) { if (!o.m.delete(hk(k))) throw E('KeyError', repr(k)); }
          else if (Array.isArray(o)) { let idx = nv(k); if (idx < 0) idx += o.length; o.splice(idx, 1); }
        } else if (t.t === 'name') delete fr.vars[t.n];
        break;
      }
      case 'try': this.tryS(s, fr); break;
      default: throw E('SyntaxError', 'unsupported statement ' + s.t);
    }
  }

  isExc(err, ty) {
    if (ty === null) return true;
    const m = ty instanceof PTup ? ty.a : [ty];
    return m.some((t) => {
      const chain = [];
      let c = err.type;
      if (err.obj instanceof PObj) {
        for (let k = err.obj.cls; k; k = k.base) chain.push(k.name);
        c = err.obj.cls.excName || 'Exception';
      }
      while (c) { chain.push(c); c = HIER[c] || (c === 'Exception' ? null : 'Exception'); }
      if (t instanceof PExcT) return chain.includes(t.name) || t.name === 'Exception';
      if (t instanceof PCls) return chain.includes(t.name);
      return false;
    });
  }

  tryS(s, fr) {
    try {
      try {
        this.exec(s.body, fr);
        if (s.els) this.exec(s.els, fr);
      } catch (e) {
        if (!(e instanceof PErr)) throw e;
        const h = s.hs.find((x) => this.isExc(e, x.ty ? this.ev(x.ty, fr, this.R()) : null));
        if (!h) throw e;
        if (h.nm) this.store(h.nm, e.obj || new PExcO(e.type, e.msg), fr);
        this.exec(h.body, fr);
      }
    } finally {
      if (s.fin) this.exec(s.fin, fr);
    }
  }
}

export function pyTrace(src) {
  const I = new Interp();
  let err = null;
  try {
    const prog = parseProgram(src);
    I.exec(prog, I.gf);
  } catch (e) {
    if (e instanceof PErr) {
      const ln = I.steps.length ? I.steps[I.steps.length - 1].line : 1;
      err = { msg: e.type + ': ' + e.msg, line: e.line || ln };
    } else if (e instanceof PRet || e instanceof PBrk || e instanceof PCnt) {
      err = { msg: "SyntaxError: 'return', 'break' or 'continue' outside its block", line: 1 };
    } else {
      err = { msg: 'InternalError: ' + (e && e.message ? e.message : e), line: 1 };
    }
  }
  return { steps: I.steps, err, out: I.out };
}
