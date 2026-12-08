export class SqlErr extends Error {}

const KW = new Set(
  'select from where group by having order limit offset join inner left outer cross on as and or not in is null like between case when then else end distinct asc desc insert into values update set delete create table drop primary key exists if'.split(
    ' '
  )
);

function lex(s) {
  const T = [];
  let i = 0;
  let line = 1;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      if (c === '\n') line++;
      i++;
      continue;
    }
    if (c === '-' && s[i + 1] === '-') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '/' && s[i + 1] === '*') {
      i += 2;
      while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) {
        if (s[i] === '\n') line++;
        i++;
      }
      if (i >= s.length) throw new SqlErr('unterminated block comment');
      i += 2;
      continue;
    }
    if (c === "'") {
      const tokLine = line;
      let v = '';
      i++;
      for (;;) {
        if (i >= s.length) throw new SqlErr('unterminated string');
        if (s[i] === "'") {
          if (s[i + 1] === "'") { v += "'"; i += 2; continue; }
          i++;
          break;
        }
        if (s[i] === '\n') line++;
        v += s[i++];
      }
      T.push({ t: 'str', v, line: tokLine });
      continue;
    }
    if (c === '"' || c === '`') {
      const tokLine = line;
      const q = c;
      let v = '';
      i++;
      while (i < s.length && s[i] !== q) {
        if (s[i] === '\n') line++;
        v += s[i++];
      }
      if (i >= s.length) throw new SqlErr('unterminated identifier');
      i++;
      T.push({ t: 'id', v, line: tokLine });
      continue;
    }
    let m = /^(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)/.exec(s.slice(i));
    if (m) {
      T.push({ t: 'num', v: parseFloat(m[1]), int: !/[.eE]/.test(m[1]), line });
      i += m[1].length;
      continue;
    }
    m = /^[A-Za-z_][\w]*/.exec(s.slice(i));
    if (m) {
      const w = m[0];
      const lw = w.toLowerCase();
      T.push(KW.has(lw) ? { t: 'kw', v: lw, raw: w, line } : { t: 'id', v: w, line });
      i += w.length;
      continue;
    }
    m = /^(<>|!=|<=|>=|\|\||==|[-+*\/%<>=(),.;])/.exec(s.slice(i));
    if (m) {
      T.push({ t: 'op', v: m[1], line });
      i += m[1].length;
      continue;
    }
    throw new SqlErr('unrecognised character ' + JSON.stringify(c));
  }
  return T;
}

export { parse as parseSql };

function parse(sql) {
  const T = lex(sql);
  let p = 0;
  const RESV = [
    'union', 'right', 'full', 'intersect', 'except', 'with', 'over',
    'partition', 'rows', 'range', 'groups', 'window', 'fetch', 'returning',
  ];
  const isAl = () => T[p] && T[p].t === 'id' && !RESV.includes(String(T[p].v).toLowerCase());
  const isK = (v) => T[p] && T[p].t === 'kw' && T[p].v === v;
  const isO = (v) => T[p] && T[p].t === 'op' && T[p].v === v;
  const isW = (v) => T[p] && (T[p].t === 'id' || T[p].t === 'kw') && String(T[p].raw || T[p].v).toLowerCase() === v;
  const lnAt = (idx = p) => (T[idx] && T[idx].line) || (T.length ? T[T.length - 1].line : 1);
  const prevLn = (fallback = 1) => (p > 0 && T[p - 1] && T[p - 1].line) || fallback;

  const eatK = (v) => {
    if (!isK(v)) throw new SqlErr('expected ' + v.toUpperCase() + (T[p] ? ' near ' + JSON.stringify(T[p].raw || T[p].v) : ''));
    p++;
  };
  const eatO = (v) => {
    if (!isO(v)) throw new SqlErr("expected '" + v + "'" + (T[p] ? ' near ' + JSON.stringify(T[p].raw || T[p].v) : ''));
    p++;
  };
  const name = () => {
    const t = T[p++];
    if (!t || (t.t !== 'id' && t.t !== 'kw')) throw new SqlErr('expected a name');
    return t.t === 'kw' ? t.raw : t.v;
  };

  function expr() { return or(); }
  function or() {
    let l = and();
    while (isK('or')) { p++; l = { t: 'or', l, r: and() }; }
    return l;
  }
  function and() {
    let l = not();
    while (isK('and')) { p++; l = { t: 'and', l, r: not() }; }
    return l;
  }
  function not() {
    if (isK('not')) { p++; return { t: 'not', e: not() }; }
    return cmp();
  }
  function cmp() {
    let l = add();
    for (;;) {
      let neg = false;
      if (isK('is')) {
        p++;
        if (isK('not')) { p++; neg = true; }
        eatK('null');
        l = { t: 'isnull', e: l, not: neg };
        continue;
      }
      const save = p;
      if (isK('not')) { p++; neg = true; }
      if (isK('in')) {
        p++;
        eatO('(');
        if (isK('select') || isW('with')) {
          const q = query();
          eatO(')');
          l = { t: 'in', e: l, sub: q, not: neg };
        } else {
          const a = [expr()];
          while (isO(',')) { p++; a.push(expr()); }
          eatO(')');
          l = { t: 'in', e: l, list: a, not: neg };
        }
        continue;
      }
      if (isK('between')) {
        p++;
        const a = add();
        eatK('and');
        const b = add();
        l = { t: 'between', e: l, a, b, not: neg };
        continue;
      }
      if (isK('like')) {
        p++;
        l = { t: 'like', e: l, pat: add(), not: neg };
        continue;
      }
      if (neg) p = save;
      const t = T[p];
      if (t && t.t === 'op' && ['=', '==', '<>', '!=', '<', '>', '<=', '>='].includes(t.v)) {
        p++;
        l = { t: 'bin', op: t.v === '==' ? '=' : t.v === '<>' ? '!=' : t.v, l, r: add() };
        continue;
      }
      break;
    }
    return l;
  }
  function add() {
    let l = mul();
    while (isO('+') || isO('-') || isO('||')) { const op = T[p++].v; l = { t: 'bin', op, l, r: mul() }; }
    return l;
  }
  function mul() {
    let l = un();
    while (isO('*') || isO('/') || isO('%')) { const op = T[p++].v; l = { t: 'bin', op, l, r: un() }; }
    return l;
  }
  function un() {
    if (isO('-')) { p++; return { t: 'un', e: un() }; }
    if (isO('+')) { p++; return un(); }
    return atom();
  }
  function atom() {
    const t = T[p++];
    if (!t) throw new SqlErr('unexpected end of query');
    if (t.t === 'num') return { t: 'num', v: t.v, int: t.int };
    if (t.t === 'str') return { t: 'str', v: t.v };
    if (t.t === 'kw' && t.v === 'null') return { t: 'null' };
    if (t.t === 'kw' && t.v === 'case') {
      const w = [];
      let el = null;
      let base = null;
      if (!isK('when')) base = expr();
      while (isK('when')) { p++; const c = expr(); eatK('then'); w.push([c, expr()]); }
      if (isK('else')) { p++; el = expr(); }
      eatK('end');
      return { t: 'case', base, w, el };
    }
    if (t.t === 'kw' && t.v === 'exists' && isO('(')) {
      p++;
      const q = query();
      eatO(')');
      return { t: 'exists', q };
    }
    if (t.t === 'op' && t.v === '(') {
      if (isK('select') || isW('with')) {
        const q = query();
        eatO(')');
        return { t: 'sub', q };
      }
      const first = expr();
      if (isO(',')) {
        const items = [first];
        while (isO(',')) { p++; items.push(expr()); }
        eatO(')');
        return { t: 'tuple', items };
      }
      eatO(')');
      return first;
    }
    if (t.t === 'op' && t.v === '*') return { t: 'star' };
    if ((t.t === 'id' || t.t === 'kw') && (t.raw || t.v).toLowerCase() === 'interval') {
      const amtNode = atom();
      let unit = 'day';
      if (
        T[p] &&
        (T[p].t === 'id' || T[p].t === 'kw') &&
        /^(year|years|month|months|week|weeks|day|days|hour|hours|minute|minutes|second|seconds)$/i.test(
          T[p].raw || T[p].v
        )
      ) {
        unit = String(T[p++].raw || T[p - 1].v).toLowerCase();
      }
      return { t: 'interval', amt: amtNode, unit };
    }
    if (
      (t.t === 'id' || t.t === 'kw') &&
      !isO('(') &&
      /^(current_date|current_timestamp|current_time)$/i.test(t.raw || t.v)
    ) {
      return { t: 'fn', fn: (t.raw || t.v).toLowerCase(), args: [], distinct: false, star: false, ctype: null };
    }
    if ((t.t === 'id' || t.t === 'kw') && isO('(')) {
      p++;
      const fn = (t.raw || t.v).toLowerCase();
      let distinct = false;
      const args = [];
      let star = false;
      let ctype = null;
      if (fn === 'extract' && !isO(')')) {
        const part = name().toUpperCase();
        eatK('from');
        args.push({ t: 'str', v: part }, expr());
      } else if (
        (fn === 'timestampdiff' || fn === 'timestampadd' || fn === 'dateadd' || fn === 'datediff') &&
        !isO(')')
      ) {
        const nxt = T[p];
        const nxtRaw = nxt ? String(nxt.raw || nxt.v || '') : '';
        const looksLikeUnit =
          nxt &&
          (nxt.t === 'id' || nxt.t === 'kw') &&
          /^(year|quarter|month|week|day|hour|minute|second|millisecond|microsecond|sql_tsi_\w+)s?$/i.test(nxtRaw) &&
          !(T[p + 1] && (T[p + 1].v === '(' || T[p + 1].v === '.'));
        if (looksLikeUnit && (fn !== 'datediff' || (T[p + 1] && T[p + 1].v === ','))) {
          // Only treat arg 0 as a unit for DATEDIFF if 3 comma-separated args follow (SQL Server style)
          if (fn === 'datediff') {
            let commas = 0;
            let depth = 0;
            for (let k = p; k < T.length; k++) {
              if (T[k].v === '(') depth++;
              else if (T[k].v === ')') {
                if (depth === 0) break;
                depth--;
              } else if (depth === 0 && T[k].v === ',') commas++;
            }
            if (commas >= 2) {
              p++;
              args.push({ t: 'str', v: nxtRaw.toUpperCase() });
              while (isO(',')) { p++; args.push(expr()); }
            } else {
              args.push(expr());
              while (isO(',')) { p++; args.push(expr()); }
            }
          } else {
            p++;
            args.push({ t: 'str', v: nxtRaw.toUpperCase() });
            while (isO(',')) { p++; args.push(expr()); }
          }
        } else {
          if (isK('distinct')) { p++; distinct = true; }
          if (isO('*')) { p++; star = true; }
          else {
            args.push(expr());
            while (isO(',')) { p++; args.push(expr()); }
          }
        }
      } else if ((fn === 'substring' || fn === 'substr') && !isO(')')) {
        args.push(expr());
        if (isK('from')) {
          p++;
          args.push(expr());
          if (isW('for')) { p++; args.push(expr()); }
        } else {
          while (isO(',')) { p++; args.push(expr()); }
        }
      } else {
        if (isK('distinct')) { p++; distinct = true; }
        if (isO('*')) { p++; star = true; }
        else if (!isO(')')) {
          args.push(expr());
          while (isO(',')) { p++; args.push(expr()); }
        }
        if (fn === 'cast' && isK('as')) {
          p++;
          ctype = name().toUpperCase();
          if (isO('(')) {
            p++;
            while (p < T.length && !isO(')')) p++;
            eatO(')');
          }
        }
      }
      eatO(')');
      const node = { t: 'fn', fn, args, distinct, star, ctype };
      if (isW('over')) {
        const wStart = (t && t.line) || lnAt();
        p++;
        node.over = wspec();
        node.span = [wStart, prevLn(wStart)];
      }
      return node;
    }
    if (t.t === 'id' || (t.t === 'kw' && !['select', 'from', 'where'].includes(t.v))) {
      const n = t.t === 'kw' ? t.raw : t.v;
      if (isO('.')) {
        p++;
        if (isO('*')) { p++; return { t: 'star', tbl: n }; }
        const c = name();
        return { t: 'col', tbl: n, n: c };
      }
      return { t: 'col', n };
    }
    throw new SqlErr('unexpected ' + JSON.stringify(t.raw || t.v));
  }
  function bound() {
    if (isW('unbounded')) { p++; const d = T[p++].v.toLowerCase(); return { k: d === 'preceding' ? 'up' : 'uf' }; }
    if (isW('current')) { p++; p++; return { k: 'cur' }; }
    const n = expr();
    const d = String(T[p++].v).toLowerCase();
    return { k: d === 'preceding' ? 'pre' : 'fol', n };
  }
  function wspec() {
    eatO('(');
    const o = { part: [], order: [], frame: null };
    if (isW('partition')) {
      p++;
      eatK('by');
      do { if (isO(',')) p++; o.part.push(expr()); } while (isO(','));
    }
    if (isK('order')) {
      p++;
      eatK('by');
      do {
        if (isO(',')) p++;
        const e = expr();
        let desc = false;
        if (isK('desc')) { p++; desc = true; }
        else if (isK('asc')) p++;
        o.order.push({ e, desc });
      } while (isO(','));
    }
    if (isW('rows') || isW('range') || isW('groups')) {
      const mode = String(T[p++].v).toLowerCase();
      let a;
      let b;
      if (isK('between')) { p++; a = bound(); eatK('and'); b = bound(); }
      else { a = bound(); b = { k: 'cur' }; }
      o.frame = { mode, a, b };
    }
    eatO(')');
    return o;
  }
  function query() {
    const ctes = [];
    if (isW('with')) {
      const withLine = lnAt();
      p++;
      if (isW('recursive')) throw new SqlErr('WITH RECURSIVE is not supported');
      do {
        if (isO(',')) p++;
        const cteStart = lnAt();
        const n = name();
        let cols = null;
        if (isO('(')) {
          p++;
          cols = [name()];
          while (isO(',')) { p++; cols.push(name()); }
          eatO(')');
        }
        eatK('as');
        eatO('(');
        const q = query();
        eatO(')');
        const cteEnd = prevLn(cteStart);
        ctes.push({ n, cols, q, withLine: ctes.length === 0 ? withLine : cteStart, span: [ctes.length === 0 ? withLine : cteStart, cteEnd] });
      } while (isO(','));
    }
    const first = select();
    const parts = [first];
    const ops = [];
    while (isW('union')) {
      p++;
      let all = false;
      if (isW('all')) { p++; all = true; }
      ops.push(all);
      parts.push(select());
    }
    if (!ops.length) { first.ctes = ctes; return first; }
    const last = parts[parts.length - 1];
    const cq = { union: true, parts, ops, ctes, order: last.order, limit: last.limit, offset: last.offset };
    last.order = [];
    last.limit = null;
    last.offset = null;
    return cq;
  }
  function select() {
    const selStart = lnAt();
    eatK('select');
    const q = {
      distinct: false,
      cols: [],
      from: null,
      joins: [],
      where: null,
      group: [],
      having: null,
      order: [],
      limit: null,
      offset: null,
      spans: { queryStart: selStart },
    };
    if (isK('distinct')) { p++; q.distinct = true; }
    if (isW('top')) { p++; q.limit = expr(); }
    do {
      if (isO(',')) p++;
      const e = expr();
      let alias = null;
      if (isK('as')) { p++; alias = name(); }
      else if (isAl()) alias = T[p++].v;
      q.cols.push({ e, alias });
    } while (isO(','));
    q.spans.select = [selStart, prevLn(selStart)];
    if (isK('from')) {
      const fromStart = lnAt();
      p++;
      q.from = tref();
      q.spans.from = [fromStart, prevLn(fromStart)];
      for (;;) {
        if (isO(',')) {
          const jStart = lnAt();
          p++;
          q.joins.push({ kind: 'cross', ...tref(), span: [jStart, prevLn(jStart)] });
          continue;
        }
        const jStart = lnAt();
        let kind = null;
        if (isK('join')) kind = 'inner';
        else if (isK('inner')) { p++; kind = 'inner'; }
        else if (isK('left')) { p++; if (isK('outer')) p++; kind = 'left'; }
        else if (isK('cross')) { p++; kind = 'cross'; }
        else if (isW('right')) { p++; if (isK('outer')) p++; kind = 'right'; }
        else if (isW('full')) { p++; if (isK('outer')) p++; kind = 'full'; }
        if (!kind) break;
        eatK('join');
        const r = tref();
        let on = null;
        if (kind !== 'cross') { eatK('on'); on = expr(); }
        q.joins.push({ kind, ...r, on, span: [jStart, prevLn(jStart)] });
      }
    }
    if (isK('where')) {
      const wStart = lnAt();
      p++;
      q.where = expr();
      q.spans.where = [wStart, prevLn(wStart)];
    }
    if (isK('group')) {
      const gStart = lnAt();
      p++;
      eatK('by');
      do { if (isO(',')) p++; q.group.push(expr()); } while (isO(','));
      q.spans.group = [gStart, prevLn(gStart)];
    }
    if (isK('having')) {
      const hStart = lnAt();
      p++;
      q.having = expr();
      q.spans.having = [hStart, prevLn(hStart)];
    }
    if (isK('order')) {
      const oStart = lnAt();
      p++;
      eatK('by');
      do {
        if (isO(',')) p++;
        const e = expr();
        let desc = false;
        if (isK('desc')) { p++; desc = true; }
        else if (isK('asc')) p++;
        q.order.push({ e, desc });
      } while (isO(','));
      q.spans.order = [oStart, prevLn(oStart)];
    }
    if (isK('limit')) {
      const lStart = lnAt();
      p++;
      q.limit = expr();
      if (isK('offset')) { p++; q.offset = expr(); }
      else if (isO(',')) { p++; q.offset = q.limit; q.limit = expr(); }
      q.spans.limit = [lStart, prevLn(lStart)];
    }
    q.spans.queryEnd = prevLn(selStart);
    return q;
  }
  function tref() {
    if (isO('(')) {
      p++;
      const q = query();
      eatO(')');
      let alias = null;
      if (isK('as')) { p++; alias = name(); }
      else if (isAl()) alias = T[p++].v;
      return { sub: q, table: alias || 'subquery', alias: alias || 'subquery' };
    }
    const table = name();
    let alias = null;
    if (isK('as')) { p++; alias = name(); }
    else if (isAl()) alias = T[p++].v;
    return { table, alias: alias || table };
  }

  const out = [];
  while (p < T.length) {
    if (isO(';')) { p++; continue; }
    if (isK('select') || isW('with')) out.push({ k: 'select', q: query() });
    else if (isK('insert')) {
      p++;
      eatK('into');
      const table = name();
      let cols = null;
      if (isO('(')) { p++; cols = [name()]; while (isO(',')) { p++; cols.push(name()); } eatO(')'); }
      eatK('values');
      const rows = [];
      do {
        if (isO(',')) p++;
        eatO('(');
        const r = [expr()];
        while (isO(',')) { p++; r.push(expr()); }
        eatO(')');
        rows.push(r);
      } while (isO(','));
      out.push({ k: 'insert', table, cols, rows });
    } else if (isK('update')) {
      p++;
      const table = name();
      eatK('set');
      const sets = [];
      do { if (isO(',')) p++; const c = name(); eatO('='); sets.push([c, expr()]); } while (isO(','));
      let where = null;
      if (isK('where')) { p++; where = expr(); }
      out.push({ k: 'update', table, sets, where });
    } else if (isK('delete')) {
      p++;
      eatK('from');
      const table = name();
      let where = null;
      if (isK('where')) { p++; where = expr(); }
      out.push({ k: 'delete', table, where });
    } else if (isK('create')) {
      p++;
      eatK('table');
      if (isK('if')) { p++; eatK('not'); eatK('exists'); }
      const table = name();
      eatO('(');
      const cols = [];
      do {
        if (isO(',')) p++;
        if (isW('constraint') || isK('primary') || isW('foreign') || isW('unique') || isW('check')) {
          let depth = 0;
          while (p < T.length && !(depth === 0 && (isO(',') || isO(')')))) {
            if (isO('(')) depth++;
            else if (isO(')')) depth--;
            p++;
          }
          continue;
        }
        const n = name();
        let ty = '';
        while (p < T.length && !isO(',') && !isO(')')) {
          if (isO('(')) {
            p++;
            let depth = 1;
            while (p < T.length && depth > 0) {
              if (isO('(')) depth++;
              else if (isO(')')) depth--;
              p++;
            }
            continue;
          }
          ty += (T[p].raw || T[p].v) + ' ';
          p++;
        }
        cols.push({ n, ty: ty.trim().toUpperCase() });
      } while (isO(','));
      eatO(')');
      out.push({ k: 'create', table, cols });
    } else if (isK('drop')) {
      p++;
      eatK('table');
      if (isK('if')) { p++; eatK('exists'); }
      out.push({ k: 'drop', table: name() });
    } else {
      throw new SqlErr(
        'Unsupported or invalid statement near ' +
          JSON.stringify(T[p].raw || T[p].v)
      );
    }
  }
  return out;
}

function parseSqlDateTime(val) {
  if (val === null || val === undefined) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : new Date(val.getTime());
  const s = String(val).trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const d = new Date(s + 'T00:00:00Z');
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const normalized = s.includes(' ') && !s.includes('T') ? s.replace(' ', 'T') : s;
  const withTz = /(Z|[+-]\d{2}:?\d{2})$/i.test(normalized) ? normalized : normalized + 'Z';
  const d = new Date(withTz);
  if (!Number.isNaN(d.getTime())) return d;
  const fallback = new Date(s);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

function formatSqlDateTime(d, withTime) {
  const iso = d.toISOString();
  return withTime ? iso.slice(0, 19).replace('T', ' ') : iso.slice(0, 10);
}

function shiftUtcDateByInterval(dateVal, iv, sign) {
  const d = parseSqlDateTime(dateVal);
  if (!d) return null;
  const n = (iv.n || 0) * sign;
  const u = String(iv.u || 'day').replace(/^sql_tsi_/i, '').replace(/s$/, '').toLowerCase();
  if (u === 'year') d.setUTCFullYear(d.getUTCFullYear() + n);
  else if (u === 'quarter') d.setUTCMonth(d.getUTCMonth() + n * 3);
  else if (u === 'month') d.setUTCMonth(d.getUTCMonth() + n);
  else if (u === 'week') d.setUTCDate(d.getUTCDate() + n * 7);
  else if (u === 'day') d.setUTCDate(d.getUTCDate() + n);
  else if (u === 'hour') d.setUTCHours(d.getUTCHours() + n);
  else if (u === 'minute') d.setUTCMinutes(d.getUTCMinutes() + n);
  else if (u === 'second') d.setUTCSeconds(d.getUTCSeconds() + n);
  else d.setUTCDate(d.getUTCDate() + n);
  return d;
}

const c0 = (c) => ({ cols: c.cols, row: c.row, group: c.group });
const isNum = (x) => typeof x === 'number';
const tr = (v) => (v === null ? null : isNum(v) ? v !== 0 : (parseFloat(v) || 0) !== 0);
const typ = (v) => (v === null ? 0 : isNum(v) ? 1 : 2);
const cmpv = (a, b) => {
  if (Array.isArray(a) && Array.isArray(b)) {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      const c = cmpv(a[i], b[i]);
      if (c !== 0) return c;
    }
    return a.length - b.length;
  }
  const x = typ(a);
  const y = typ(b);
  if (x !== y) return x - y;
  if (x === 0) return 0;
  return a < b ? -1 : a > b ? 1 : 0;
};
const like = (s, p) =>
  new RegExp('^' + String(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'is').test(String(s));
const AGG = new Set(['count', 'sum', 'avg', 'min', 'max']);
const hasAgg = (e) =>
  e &&
  typeof e === 'object' &&
  ((e.t === 'fn' && AGG.has(e.fn) && !e.over) ||
    Object.values(e).some((v) =>
      Array.isArray(v)
        ? v.some((x) => hasAgg(x) || (Array.isArray(x) && x.some(hasAgg)))
        : v && typeof v === 'object' && v.t !== undefined && v.t !== 'sub' && hasAgg(v)
    ));

export class SqlDB {
  constructor() {
    this.tables = {};
    this.cte = {};
    this.ost = [];
  }

  tbl(n) {
    const t = this.tables[n.toLowerCase()];
    if (!t) throw new SqlErr('no such table: ' + n);
    return t;
  }

  isReal(e, ctx) {
    if (!e || typeof e !== 'object') return false;
    switch (e.t) {
      case 'num': return !e.int;
      case 'un': return this.isReal(e.e, ctx);
      case 'bin': return this.isReal(e.l, ctx) || this.isReal(e.r, ctx);
      case 'fn':
        return (
          (e.fn === 'cast' && /REAL|FLOA|DOUB|DEC|NUM/.test(e.ctype || '')) ||
          e.fn === 'avg' ||
          e.fn === 'round' ||
          (e.fn === 'sum' && e.args[0] && this.isReal(e.args[0], ctx))
        );
      case 'col': {
        const c = ctx.cols.find(
          (x) => x.n.toLowerCase() === e.n.toLowerCase() && (!e.tbl || (x.a && x.a.toLowerCase() === e.tbl.toLowerCase()))
        );
        return !!(c && /REAL|FLOA|DOUB/.test(c.ty || ''));
      }
    }
    return false;
  }

  ev(e, ctx) {
    switch (e.t) {
      case 'num':
      case 'str': return e.v;
      case 'null': return null;
      case 'tuple': return e.items.map((x) => this.ev(x, ctx));
      case 'interval': {
        const rawAmt = this.ev(e.amt, ctx);
        let n = 0;
        let u = e.unit || 'day';
        if (typeof rawAmt === 'string') {
          const m = rawAmt.trim().match(/^(-?\d+(?:\.\d+)?)\s*([a-zA-Z]+)?$/);
          if (m) { n = parseFloat(m[1]); if (m[2]) u = m[2].toLowerCase(); }
        } else n = Number(rawAmt) || 0;
        return { __interval: true, n, u };
      }
      case 'col': {
        const find = (c) => {
          const m = [];
          c.cols.forEach((x, i) => {
            if (x.n.toLowerCase() === e.n.toLowerCase() && (!e.tbl || (x.a && x.a.toLowerCase() === e.tbl.toLowerCase()))) m.push(i);
          });
          return m;
        };
        let m = find(ctx);
        let c = ctx;
        if (!m.length) {
          for (let k = this.ost.length - 1; k >= 0 && !m.length; k--) {
            m = find(this.ost[k]);
            c = this.ost[k];
          }
        }
        if (!m.length && ctx.al && ctx.al[e.n.toLowerCase()] && !e.tbl) {
          const ex = ctx.al[e.n.toLowerCase()];
          return this.ev(ex, { ...ctx, al: undefined });
        }
        if (!m.length) {
          const all = [...new Set(ctx.cols.map((x) => x.n))];
          throw new SqlErr('no such column: ' + (e.tbl ? e.tbl + '.' : '') + e.n + (all.length ? '. Available: ' + all.join(', ') : ''));
        }
        if (m.length > 1 && !e.tbl) throw new SqlErr('ambiguous column name: ' + e.n);
        const row = c.row || (c.group && c.group[0]) || [];
        return row[m[0]] === undefined ? null : row[m[0]];
      }
      case 'un': { const v = this.ev(e.e, ctx); return v === null ? null : -v; }
      case 'not': { const v = tr(this.ev(e.e, ctx)); return v === null ? null : v ? 0 : 1; }
      case 'and': {
        const a = tr(this.ev(e.l, ctx));
        if (a === false) return 0;
        const b = tr(this.ev(e.r, ctx));
        if (b === false) return 0;
        return a === null || b === null ? null : 1;
      }
      case 'or': {
        const a = tr(this.ev(e.l, ctx));
        if (a === true) return 1;
        const b = tr(this.ev(e.r, ctx));
        if (b === true) return 1;
        return a === null || b === null ? null : 0;
      }
      case 'isnull': { const v = this.ev(e.e, ctx); return (e.not ? v !== null : v === null) ? 1 : 0; }
      case 'bin': {
        const a = this.ev(e.l, ctx);
        const b = this.ev(e.r, ctx);
        if ((e.op === '+' || e.op === '-') && b && typeof b === 'object' && b.__interval) {
          return this.applyInterval(a, b, e.op === '-' ? -1 : 1);
        }
        if (e.op === '+' && a && typeof a === 'object' && a.__interval) {
          return this.applyInterval(b, a, 1);
        }
        const real = e.op === '/' && (this.isReal(e.l, ctx) || this.isReal(e.r, ctx));
        if (['=', '!=', '<', '>', '<=', '>='].includes(e.op)) {
          if (a === null || b === null) return null;
          const c = cmpv(a, b);
          return (e.op === '=' ? c === 0 : e.op === '!=' ? c !== 0 : e.op === '<' ? c < 0 : e.op === '>' ? c > 0 : e.op === '<=' ? c <= 0 : c >= 0) ? 1 : 0;
        }
        if (e.op === '||') return a === null || b === null ? null : String(a) + String(b);
        if (a === null || b === null) return null;
        const x = isNum(a) ? a : parseFloat(a) || 0;
        const y = isNum(b) ? b : parseFloat(b) || 0;
        switch (e.op) {
          case '+': return x + y;
          case '-': return x - y;
          case '*': return x * y;
          case '/': if (y === 0) return null; return Number.isInteger(x) && Number.isInteger(y) && !real ? Math.trunc(x / y) : x / y;
          case '%': if (y === 0) return null; return x % y;
        }
        break;
      }
      case 'between': {
        const v = this.ev(e.e, ctx);
        const a = this.ev(e.a, ctx);
        const b = this.ev(e.b, ctx);
        if (v === null || a === null || b === null) return null;
        const r = cmpv(v, a) >= 0 && cmpv(v, b) <= 0;
        return (e.not ? !r : r) ? 1 : 0;
      }
      case 'like': {
        const v = this.ev(e.e, ctx);
        const p = this.ev(e.pat, ctx);
        if (v === null || p === null) return null;
        const r = like(v, p);
        return (e.not ? !r : r) ? 1 : 0;
      }
      case 'in': {
        const v = this.ev(e.e, ctx);
        const L = e.sub
          ? this.sq(e.sub, ctx).rows.map((r) => (r.length > 1 ? r : r[0]))
          : e.list.map((x) => this.ev(x, ctx));
        if (v === null) return null;
        let nul = false;
        for (const x of L) {
          if (x === null) { nul = true; continue; }
          if (cmpv(v, x) === 0) return e.not ? 0 : 1;
        }
        return nul ? null : e.not ? 1 : 0;
      }
      case 'sub': { const r = this.sq(e.q, ctx); return r.rows.length ? r.rows[0][0] : null; }
      case 'exists': return this.sq(e.q, ctx).rows.length ? 1 : 0;
      case 'case': {
        const b = e.base ? this.ev(e.base, ctx) : undefined;
        for (const [c, r] of e.w) {
          const cv = this.ev(c, ctx);
          if (e.base ? cv !== null && b !== null && cmpv(b, cv) === 0 : tr(cv) === true) return this.ev(r, ctx);
        }
        return e.el ? this.ev(e.el, ctx) : null;
      }
      case 'fn': return this.fn(e, ctx);
      case 'star': throw new SqlErr("'*' is not allowed here");
    }
    throw new SqlErr('cannot evaluate ' + e.t);
  }

  sq(q, ctx) {
    this.ost.push(ctx);
    try { return this.runq(q); }
    finally { this.ost.pop(); }
  }

  fn(e, ctx) {
    const f = e.fn;
    if (e.over) {
      if (!ctx.win) throw new SqlErr('window functions are only allowed in the SELECT list or ORDER BY');
      return ctx.win.map.get(e)[ctx.win.i];
    }
    if (AGG.has(f) && !(['min', 'max'].includes(f) && e.args.length > 1)) {
      const rows = ctx.group;
      if (!rows) throw new SqlErr('misuse of aggregate function ' + f + '()');
      if (f === 'count' && e.star) return rows.length;
      let vals = rows.map((r) => this.ev(e.args[0], { cols: ctx.cols, row: r })).filter((v) => v !== null);
      if (e.distinct) {
        const s = new Set();
        vals = vals.filter((v) => { const k = typ(v) + ':' + v; if (s.has(k)) return false; s.add(k); return true; });
      }
      if (f === 'count') return vals.length;
      if (!vals.length) return null;
      if (f === 'min') return vals.reduce((a, b) => (cmpv(b, a) < 0 ? b : a));
      if (f === 'max') return vals.reduce((a, b) => (cmpv(b, a) > 0 ? b : a));
      const n = vals.map((v) => (isNum(v) ? v : parseFloat(v) || 0));
      const s = n.reduce((a, b) => a + b, 0);
      return f === 'sum' ? s : s / n.length;
    }
    const a = e.args.map((x) => this.ev(x, ctx));
    switch (f) {
      case 'upper': return a[0] === null ? null : String(a[0]).toUpperCase();
      case 'lower': return a[0] === null ? null : String(a[0]).toLowerCase();
      case 'length':
      case 'len':
      case 'char_length': return a[0] === null ? null : String(a[0]).length;
      case 'abs': return a[0] === null ? null : Math.abs(a[0]);
      case 'round': { if (a[0] === null) return null; const d = a[1] || 0; const m = 10 ** d; return Math.round((a[0] + Number.EPSILON * Math.sign(a[0])) * m) / m; }
      case 'coalesce': return a.find((x) => x !== null) ?? null;
      case 'ifnull': return a[0] !== null ? a[0] : a[1];
      case 'trim': return a[0] === null ? null : String(a[0]).trim();
      case 'concat': return a.filter((x) => x !== null).map(String).join('');
      case 'substr':
      case 'substring': {
        if (a[0] === null) return null;
        const s = String(a[0]);
        const st = a[1] > 0 ? a[1] - 1 : a[1] < 0 ? Math.max(0, s.length + a[1]) : 0;
        return a.length > 2 ? s.substr(st, a[2]) : s.slice(st);
      }
      case 'extract': {
        if (a[1] === null) return null;
        const d = parseSqlDateTime(a[1]);
        if (!d) return null;
        const p = String(a[0]).toUpperCase();
        if (p === 'YEAR') return d.getUTCFullYear();
        if (p === 'QUARTER') return Math.floor(d.getUTCMonth() / 3) + 1;
        if (p === 'MONTH') return d.getUTCMonth() + 1;
        if (p === 'DAY') return d.getUTCDate();
        if (p === 'HOUR') return d.getUTCHours();
        if (p === 'MINUTE') return d.getUTCMinutes();
        if (p === 'SECOND') return d.getUTCSeconds();
        if (p === 'DOW') return d.getUTCDay();
        return null;
      }
      case 'replace': return a[0] === null ? null : String(a[0]).split(a[1]).join(a[2]);
      case 'nullif': return a[0] !== null && a[1] !== null && cmpv(a[0], a[1]) === 0 ? null : a[0];
      case 'iif': return tr(a[0]) === true ? a[1] : a[2];
      case 'cast': {
        const v = a[0];
        if (v === null) return null;
        const t = e.ctype || '';
        if (/INT/.test(t)) return Math.trunc(parseFloat(v) || 0);
        if (/REAL|FLOA|DOUB|NUM|DEC/.test(t)) return parseFloat(v) || 0;
        return String(v);
      }
      case 'max':
      case 'min': {
        if (a.length < 2) break;
        if (a.includes(null)) return null;
        return a.reduce((x, y) => ((f === 'max' ? cmpv(y, x) > 0 : cmpv(y, x) < 0) ? y : x));
      }
      case 'typeof': return a[0] === null ? 'null' : isNum(a[0]) ? (Number.isInteger(a[0]) ? 'integer' : 'real') : 'text';
      case 'current_date': return new Date().toISOString().slice(0, 10);
      case 'current_timestamp':
      case 'now': return new Date().toISOString().slice(0, 19).replace('T', ' ');
      case 'current_time': return new Date().toISOString().slice(11, 19);
      case 'date': {
        if (a[0] === null) return null;
        if (String(a[0]).toLowerCase() === 'now') {
          let dStr = new Date().toISOString().slice(0, 10);
          for (let k = 1; k < a.length; k++) {
            const m = String(a[k]).trim().match(/^([+-]?\d+)\s*([a-zA-Z]+)$/);
            if (m) dStr = this.applyInterval(dStr, { n: parseFloat(m[1]), u: m[2].toLowerCase() }, 1);
          }
          return dStr;
        }
        const parsed = parseSqlDateTime(a[0]);
        return parsed ? parsed.toISOString().slice(0, 10) : String(a[0]).slice(0, 10);
      }
      case 'time': {
        if (a[0] === null) return null;
        const parsed = parseSqlDateTime(a[0]);
        return parsed ? parsed.toISOString().slice(11, 19) : String(a[0]).slice(11, 19);
      }
      case 'date_sub':
      case 'date_add': {
        if (a[0] === null || !a[1]) return null;
        const iv = typeof a[1] === 'object' && a[1].__interval ? a[1] : { n: parseFloat(a[1]) || 0, u: 'day' };
        return this.applyInterval(a[0], iv, f === 'date_sub' ? -1 : 1);
      }
      case 'timestampadd':
      case 'dateadd': {
        if (a[0] === null || a[1] === null || a[2] === null) return null;
        return this.applyInterval(a[2], { n: parseFloat(a[1]) || 0, u: String(a[0]) }, 1);
      }
      case 'timestampdiff': {
        if (a[0] === null || a[1] === null || a[2] === null) return null;
        const u = String(a[0]).replace(/^sql_tsi_/i, '').replace(/s$/, '').toUpperCase();
        const d1 = parseSqlDateTime(a[1]);
        const d2 = parseSqlDateTime(a[2]);
        if (!d1 || !d2) return null;
        const diffMs = d2.getTime() - d1.getTime();
        if (u === 'SECOND') return Math.trunc(diffMs / 1000);
        if (u === 'MINUTE') return Math.trunc(diffMs / 60000);
        if (u === 'HOUR') return Math.trunc(diffMs / 3600000);
        if (u === 'DAY') return Math.trunc(diffMs / 86400000);
        if (u === 'WEEK') return Math.trunc(diffMs / (7 * 86400000));
        if (u === 'MONTH' || u === 'QUARTER' || u === 'YEAR') {
          const sign = diffMs < 0 ? -1 : 1;
          const s = diffMs < 0 ? d2 : d1;
          const e = diffMs < 0 ? d1 : d2;
          let months = (e.getUTCFullYear() - s.getUTCFullYear()) * 12 + (e.getUTCMonth() - s.getUTCMonth());
          if (e.getUTCDate() < s.getUTCDate()) months--;
          months *= sign;
          if (u === 'MONTH') return months;
          if (u === 'QUARTER') return Math.trunc(months / 3);
          return Math.trunc(months / 12);
        }
        return Math.trunc(diffMs / 86400000);
      }
      case 'datediff': {
        if (a.length >= 3) {
          if (a[0] === null || a[1] === null || a[2] === null) return null;
          return this.fn({ ...e, fn: 'timestampdiff', args: e.args }, ctx);
        }
        if (a[0] === null || a[1] === null) return null;
        const d1 = new Date(String(a[0]).slice(0, 10) + 'T00:00:00Z');
        const d2 = new Date(String(a[1]).slice(0, 10) + 'T00:00:00Z');
        if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return null;
        return Math.round((d1 - d2) / 86400000);
      }
    }
    throw new SqlErr('no such function: ' + f);
  }

  applyInterval(dateVal, iv, sign) {
    if (dateVal === null || dateVal === undefined) return null;
    const u = String(iv.u || 'day').replace(/^sql_tsi_/i, '').replace(/s$/, '').toLowerCase();
    const hasTime = /\d{2}:\d{2}/.test(String(dateVal)) || u === 'hour' || u === 'minute' || u === 'second';
    const d = shiftUtcDateByInterval(dateVal, iv, sign);
    if (!d) return null;
    return formatSqlDateTime(d, hasTime);
  }

  src(ref) {
    const n = ref.table.toLowerCase();
    if (ref.sub) { const r = this.runq(ref.sub); return { cols: r.cols, rows: r.rows }; }
    if (this.cte[n] && !ref.sub) { const t = this.cte[n]; return { cols: t.cols, rows: t.rows }; }
    const t = this.tbl(ref.table);
    return { cols: t.cols.map((c) => c.n), tys: t.cols.map((c) => c.ty || ''), rows: t.rows };
  }

  runq(q, st, scopeName = '') {
    const saved = { ...this.cte };
    try {
      const hasOuterCte = !scopeName && (q.ctes || []).length > 0;
      for (const c of q.ctes || []) {
        const cteSt = st ? [] : null;
        const r = this.runq(c.q, cteSt, c.n);
        const cteCols = c.cols || r.cols;
        this.cte[c.n.toLowerCase()] = { cols: cteCols, rows: r.rows };
        if (st) {
          const sourcePreview = cteSt[0];
          st.push({
            name: `WITH ${c.n}`,
            stageKey: 'WITH',
            scope: `CTE: ${c.n}`,
            lines: [c.withLine || (c.span && c.span[0]) || 1, (c.span && c.span[0]) || 1],
            desc: `Define CTE "${c.n}" first so the outer query can use computed aggregates & window columns.`,
            cols: sourcePreview ? sourcePreview.cols : cteCols,
            rows: sourcePreview ? sourcePreview.rows : r.rows.slice(0, 40),
            total: sourcePreview ? sourcePreview.total : r.rows.length,
            meta: { clause: `WITH ${c.n} AS (...)`, inSummary: `Table "${c.n}" declaration` },
          });
          cteSt.forEach((step) => st.push(step));
          st.push({
            name: `CTE ${c.n} Ready`,
            stageKey: 'CTE_READY',
            scope: `CTE: ${c.n}`,
            lines: c.span || null,
            desc: `Temporary table "${c.n}" materialized (${r.rows.length} rows × ${cteCols.length} cols) for outer query.`,
            cols: cteCols,
            rows: r.rows.slice(0, 40),
            total: r.rows.length,
            meta: { clause: `Temporary Table ${c.n}` },
          });
        }
      }
      const nextScope = scopeName || (hasOuterCte ? 'Outer Query' : '');
      if (q.union) {
        let cols = null;
        let rows = [];
        q.parts.forEach((pt, i) => {
          const r = this.select(pt, st, nextScope);
          if (!cols) cols = r.cols;
          else if (r.cols.length !== cols.length) {
            throw new SqlErr('SELECTs to the left and right of UNION do not have the same number of result columns');
          }
          if (i === 0) rows = r.rows;
          else {
            rows = rows.concat(r.rows);
            if (!q.ops[i - 1]) {
              const seen = new Set();
              rows = rows.filter((x) => { const k = JSON.stringify(x); if (seen.has(k)) return false; seen.add(k); return true; });
            }
          }
        });
        if (st) {
          st.push({
            name: 'UNION',
            scope: nextScope || 'Query',
            desc: 'Combine query result sets' + (q.ops.every((x) => x) ? ' (UNION ALL keeps duplicates).' : ', removing duplicate rows.'),
            cols,
            rows: rows.slice(0, 40),
            total: rows.length,
            meta: {
              clause: q.ops.every((x) => x) ? 'UNION ALL' : 'UNION',
              inSummary: `${q.parts.length} SELECT branches`,
              outSummary: `${rows.length} combined row(s)`,
              analogy: 'merging two spreadsheets vertically into one list.',
              withoutStep: 'Only the first query rows would appear.',
            },
          });
        }
        if (q.order && q.order.length) {
          const ctx = (r) => ({ cols: cols.map((n) => ({ n, a: '' })), row: r });
          rows = rows.map((r, i) => ({
            r,
            i,
            k: q.order.map((o) => (o.e.t === 'num' && o.e.int ? r[o.e.v - 1] : this.ev(o.e, ctx(r)))),
          }));
          rows.sort((a, b) => {
            for (let j = 0; j < q.order.length; j++) {
              const c = cmpv(a.k[j], b.k[j]);
              if (c) return q.order[j].desc ? -c : c;
            }
            return a.i - b.i;
          });
          rows = rows.map((x) => x.r);
        }
        if (q.limit) {
          const off = q.offset ? this.ev(q.offset, { cols: [], row: [] }) : 0;
          const lim = this.ev(q.limit, { cols: [], row: [] });
          rows = rows.slice(off, lim < 0 ? undefined : off + lim);
        }
        return { cols, rows };
      }
      return this.select(q, st, nextScope);
    } finally {
      this.cte = saved;
    }
  }

  winNodes(e, out) {
    if (!e || typeof e !== 'object') return out;
    if (Array.isArray(e)) { e.forEach((x) => this.winNodes(x, out)); return out; }
    if (e.t === 'fn' && e.over) { out.push(e); return out; }
    if (e.t === 'sub' || e.t === 'exists') return out;
    for (const k in e) { const v = e[k]; if (v && typeof v === 'object') this.winNodes(v, out); }
    return out;
  }

  computeWin(nodes, ctxs) {
    const map = new Map();
    for (const nd of nodes) {
      const o = nd.over;
      const vals = new Array(ctxs.length).fill(null);
      const parts = new Map();
      ctxs.forEach((c, i) => {
        const k = JSON.stringify(o.part.map((x) => { const v = this.ev(x, c); return [typ(v), v]; }));
        if (!parts.has(k)) parts.set(k, []);
        parts.get(k).push(i);
      });

      for (const idxs of parts.values()) {
        const arr = idxs.map((i) => ({ i, k: o.order.map((x) => this.ev(x.e, c0(ctxs[i]))) }));
        if (o.order.length) {
          arr.sort((a, b) => {
            for (let j = 0; j < o.order.length; j++) {
              const c = cmpv(a.k[j], b.k[j]);
              if (c) return o.order[j].desc ? -c : c;
            }
            return a.i - b.i;
          });
        }
        const n = arr.length;
        const same = (a, b) => a.k.every((v, j) => cmpv(v, b.k[j]) === 0);
        const peerLast = (i) => { let j = i; while (j + 1 < n && same(arr[j + 1], arr[i])) j++; return j; };
        const peerFirst = (i) => { let j = i; while (j > 0 && same(arr[j - 1], arr[i])) j--; return j; };
        const frame = (i) => {
          const f = o.frame;
          if (!f) return o.order.length ? [0, peerLast(i)] : [0, n - 1];
          if (f.mode === 'range') {
            const desc = o.order.length > 0 && !!o.order[0].desc;
            const curVal = o.order.length > 0 ? arr[i].k[0] : null;
            const resolveRangeBound = (b, isUpperEdge) => {
              if (b.k === 'up') return 0;
              if (b.k === 'uf') return n - 1;
              if (b.k === 'cur') return isUpperEdge ? peerLast(i) : peerFirst(i);
              const off = this.ev(b.n, { cols: [], row: [] });
              const dir = (b.k === 'pre' ? -1 : 1) * (desc ? -1 : 1);
              if (curVal === null || curVal === undefined) {
                return isUpperEdge ? peerLast(i) : peerFirst(i);
              }
              if (off && typeof off === 'object' && off.__interval) {
                const targetDt = shiftUtcDateByInterval(curVal, off, dir);
                if (!targetDt) return isUpperEdge ? peerLast(i) : peerFirst(i);
                const targetMs = targetDt.getTime();
                if (!isUpperEdge) {
                  for (let t = 0; t < n; t++) {
                    const rt = parseSqlDateTime(arr[t].k[0]);
                    if (rt && (!desc ? rt.getTime() >= targetMs : rt.getTime() <= targetMs)) return t;
                  }
                  return n;
                }
                for (let t = n - 1; t >= 0; t--) {
                  const rt = parseSqlDateTime(arr[t].k[0]);
                  if (rt && (!desc ? rt.getTime() <= targetMs : rt.getTime() >= targetMs)) return t;
                }
                return -1;
              }
              if (isNum(curVal) && isNum(off)) {
                const targetNum = curVal + off * dir;
                if (!isUpperEdge) {
                  for (let t = 0; t < n; t++) {
                    const rv = arr[t].k[0];
                    if (isNum(rv) && (!desc ? rv >= targetNum : rv <= targetNum)) return t;
                  }
                  return n;
                }
                for (let t = n - 1; t >= 0; t--) {
                  const rv = arr[t].k[0];
                  if (isNum(rv) && (!desc ? rv <= targetNum : rv >= targetNum)) return t;
                }
                return -1;
              }
              return isUpperEdge ? peerLast(i) : peerFirst(i);
            };
            const lo = resolveRangeBound(f.a, false);
            const hi = resolveRangeBound(f.b, true);
            return [Math.max(0, lo), Math.min(n - 1, hi)];
          }
          const evB = (b) =>
            b.k === 'up'
              ? 0
              : b.k === 'uf'
                ? n - 1
                : b.k === 'cur'
                  ? i
                  : b.k === 'pre'
                    ? i - this.ev(b.n, { cols: [], row: [] })
                    : i + this.ev(b.n, { cols: [], row: [] });
          const lo = evB(f.a);
          const hi = evB(f.b);
          return [Math.max(0, lo), Math.min(n - 1, hi)];
        };

        let dense = 0;
        arr.forEach((it, pos) => {
          if (pos === 0 || !same(arr[pos - 1], it)) dense++;
          const c = ctxs[it.i];
          let v = null;
          const f = nd.fn;
          const A = nd.args;
          switch (f) {
            case 'row_number': v = pos + 1; break;
            case 'rank': v = peerFirst(pos) + 1; break;
            case 'dense_rank': v = dense; break;
            case 'percent_rank': v = n > 1 ? peerFirst(pos) / (n - 1) : 0; break;
            case 'cume_dist': v = (peerLast(pos) + 1) / n; break;
            case 'ntile': {
              const k = this.ev(A[0], c);
              const sz = Math.floor(n / k);
              const ex = n % k;
              let b = 0;
              let cnt = 0;
              for (let g = 0; g < k; g++) {
                cnt += sz + (g < ex ? 1 : 0);
                if (pos < cnt) { b = g + 1; break; }
              }
              v = b;
              break;
            }
            case 'lag':
            case 'lead': {
              const off = A[1] ? this.ev(A[1], c) : 1;
              const t = f === 'lag' ? pos - off : pos + off;
              v = t >= 0 && t < n ? this.ev(A[0], c0(ctxs[arr[t].i])) : A[2] ? this.ev(A[2], c) : null;
              break;
            }
            case 'first_value': { const [lo] = frame(pos); v = this.ev(A[0], c0(ctxs[arr[lo].i])); break; }
            case 'last_value': { const [, hi] = frame(pos); v = this.ev(A[0], c0(ctxs[arr[hi].i])); break; }
            case 'nth_value': {
              const [lo, hi] = frame(pos);
              const k = this.ev(A[1], c) - 1;
              v = lo + k <= hi ? this.ev(A[0], c0(ctxs[arr[lo + k].i])) : null;
              break;
            }
            case 'sum':
            case 'avg':
            case 'count':
            case 'min':
            case 'max': {
              const [lo, hi] = frame(pos);
              let vs = [];
              for (let t = lo; t <= hi; t++) vs.push(nd.star ? 1 : this.ev(A[0], c0(ctxs[arr[t].i])));
              if (!nd.star) vs = vs.filter((x) => x !== null);
              if (f === 'count') v = vs.length;
              else if (!vs.length) v = null;
              else if (f === 'min') v = vs.reduce((a, b) => (cmpv(b, a) < 0 ? b : a));
              else if (f === 'max') v = vs.reduce((a, b) => (cmpv(b, a) > 0 ? b : a));
              else {
                const s = vs.reduce((a, b) => a + (isNum(b) ? b : parseFloat(b) || 0), 0);
                v = f === 'sum' ? s : s / vs.length;
              }
              break;
            }
            default: throw new SqlErr('unsupported window function: ' + f);
          }
          vals[it.i] = v;
        });
      }
      map.set(nd, vals);
    }
    return map;
  }

  select(q, st, scopeName = '') {
    const S = st || null;
    const sp = q.spans || {};
    const scopeTag = scopeName ? (scopeName === 'Outer Query' ? 'Outer Query' : `CTE: ${scopeName}`) : 'Query';
    const rec = (name, desc, cols, rows, flags, meta = null, lines = null, highlightCols = null) => {
      if (S) {
        S.push({
          name,
          scope: scopeTag,
          desc,
          cols: cols.map((c) => c.n),
          rows: rows.slice(0, 40),
          flags: flags && flags.slice(0, 40),
          total: rows.length,
          lines: lines || null,
          highlightCols: highlightCols || null,
          meta,
        });
      }
    };

    const AL = {};
    q.cols.forEach((c) => { if (c.alias) AL[c.alias.toLowerCase()] = c.e; });

    let cols = [];
    let rows = [[]];
    if (q.from) {
      const t = this.src(q.from);
      const fromAlias = q.from.alias || q.from.table || '';
      cols = t.cols.map((n, i) => ({ n, a: fromAlias, ty: t.tys && t.tys[i] }));
      rows = t.rows.map((r) => r.slice());
      const srcIsCte = !!this.cte[q.from.table.toLowerCase()];
      rec(
        'FROM ' + q.from.table,
        srcIsCte
          ? `Read temporary CTE "${q.from.table}" (${rows.length} rows) as input for the outer query.`
          : `Load all ${rows.length} row(s) from demo table "${q.from.table}".`,
        cols,
        rows,
        null,
        { clause: `FROM ${q.from.table}` },
        sp.from
      );
    }

    for (const j of q.joins) {
      const beforeRows = rows.length;
      const beforeColsLen = cols.length;
      const t = this.src(j);
      const joinAlias = j.alias || j.table || '';
      const rc = t.cols.map((n, i) => ({ n, a: joinAlias, ty: t.tys && t.tys[i] }));
      const nc = cols.concat(rc);
      const res = [];
      const fl = [];
      const usedR = new Set();
      let matchedCount = 0;
      let nullCount = 0;
      for (const l of rows) {
        let hit = false;
        t.rows.forEach((r, ri) => {
          const row = l.concat(r);
          if (j.kind === 'cross' || tr(this.ev(j.on, { cols: nc, row })) === true) {
            res.push(row);
            fl.push('keep');
            matchedCount++;
            hit = true;
            usedR.add(ri);
          }
        });
        if (!hit && (j.kind === 'left' || j.kind === 'full')) {
          res.push(l.concat(rc.map(() => null)));
          fl.push('null');
          nullCount++;
        }
      }
      if (j.kind === 'right' || j.kind === 'full') {
        t.rows.forEach((r, ri) => {
          if (!usedR.has(ri)) {
            res.push(cols.map(() => null).concat(r));
            fl.push('null');
            nullCount++;
          }
        });
      }
      cols = nc;
      rows = res;
      const onStr = j.on ? this.exprText(j.on) : '';
      const joinLabel = { inner: 'INNER JOIN ', left: 'LEFT JOIN ', right: 'RIGHT JOIN ', full: 'FULL JOIN ', cross: 'CROSS JOIN ' }[j.kind] + j.table;
      const joinedColIdxs = Array.from({ length: rc.length }, (_, k) => beforeColsLen + k);
      rec(
        joinLabel,
        j.kind === 'cross'
          ? `CROSS JOIN paired ${beforeRows} × ${t.rows.length} rows -> ${res.length} rows.`
          : `${j.kind.toUpperCase()} JOIN "${j.table}" (${onStr}): ${matchedCount} row(s) matched (green)${
              j.kind !== 'inner' ? `, ${nullCount} left row(s) kept with NULLs (amber).` : `; unmatched rows removed.`
            }`,
        cols,
        rows,
        fl,
        { clause: `${j.kind.toUpperCase()} JOIN ${j.table}${onStr ? ' ON ' + onStr : ''}` },
        j.span,
        joinedColIdxs
      );
    }

    if (q.where) {
      const whereStr = this.exprText(q.where);
      const fl = rows.map((r) => (tr(this.ev(q.where, { cols, row: r, al: AL })) === true ? 'keep' : 'drop'));
      const keptRows = rows.filter((_, i) => fl[i] === 'keep');
      const droppedCount = rows.length - keptRows.length;
      rec(
        'WHERE',
        `Filter rows where (${whereStr}): ${keptRows.length} kept (green), ${droppedCount} dropped (pink strikethrough).`,
        cols,
        rows,
        fl,
        { clause: `WHERE ${whereStr}` },
        sp.where
      );
      rows = keptRows;
    }

    const wn = [...q.cols.map((c) => c.e), ...q.order.map((o) => o.e)].flatMap((e) => this.winNodes(e, []));
    const agg = q.cols.some((c) => hasAgg(c.e)) || q.group.length || hasAgg(q.having) || q.order.some((o) => hasAgg(o.e));
    let groups = null;

    const gkey = (g, r) => {
      if (g.t === 'num' && g.int && q.cols[g.v - 1]) return this.ev(q.cols[g.v - 1].e, { cols, row: r });
      try { return this.ev(g, { cols, row: r }); }
      catch (err) {
        const a = q.cols.find((c) => c.alias && g.t === 'col' && c.alias.toLowerCase() === g.n.toLowerCase());
        if (a) return this.ev(a.e, { cols, row: r });
        if (g.t === 'num' && g.int) return this.ev(q.cols[g.v - 1].e, { cols, row: r });
        throw err;
      }
    };
    const glabel = (g) => (q.group.length ? q.group.map((x) => gkey(x, g[0])).join(', ') : '(all rows)');

    if (agg) {
      const beforeGroupRows = rows.length;
      if (q.group.length) {
        const m = new Map();
        for (const r of rows) {
          const k = JSON.stringify(q.group.map((g) => { const v = gkey(g, r); return [typ(v), v]; }));
          if (!m.has(k)) m.set(k, []);
          m.get(k).push(r);
        }
        groups = [...m.values()];
      } else groups = [rows];

      const groupColsText = q.group.map((g) => this.exprText(g)).join(', ') || '(single whole-table group)';
      if (S) {
        rec(
          'GROUP BY',
          q.group.length
            ? `Collapse ${beforeGroupRows} joined row(s) into ${groups.length} group(s) by (${groupColsText}) for aggregate calculation.`
            : `Aggregate all ${beforeGroupRows} row(s) into 1 group.`,
          [{ n: 'group' }, { n: 'rows in group' }],
          groups.map((g) => [glabel(g), g.length]),
          null,
          { clause: q.group.length ? `GROUP BY ${groupColsText}` : 'Aggregate summary' },
          sp.group
        );
      }

      if (q.having) {
        const hvStr = this.exprText(q.having);
        const fl = groups.map((g) => (tr(this.ev(q.having, { cols, group: g, al: AL })) === true ? 'keep' : 'drop'));
        const keptG = groups.filter((_, i) => fl[i] === 'keep');
        rec(
          'HAVING',
          `Keep groups matching (${hvStr}): ${keptG.length} kept, ${groups.length - keptG.length} dropped.`,
          [{ n: 'group' }, { n: 'rows in group' }],
          groups.map((g) => [glabel(g), g.length]),
          fl,
          { clause: `HAVING ${hvStr}` },
          sp.having
        );
        groups = keptG;
      }
    }

    const outCols = [];
    const proj = [];
    for (const c of q.cols) {
      if (c.e.t === 'star') {
        const ix = cols.map((x, i) => i).filter((i) => !c.e.tbl || (cols[i].a && cols[i].a.toLowerCase() === c.e.tbl.toLowerCase()));
        if (!ix.length) throw new SqlErr('no such table: ' + c.e.tbl);
        ix.forEach((i) => { outCols.push({ n: cols[i].n }); proj.push({ idx: i }); });
      } else {
        outCols.push({ n: c.alias || (c.e.t === 'col' ? c.e.n : this.label(c.e)) });
        proj.push({ e: c.e, alias: c.alias });
      }
    }

    let ctxs = agg ? groups.map((g) => ({ cols, group: g })) : rows.map((r) => ({ cols, row: r }));
    if (wn.length) {
      const map = this.computeWin(wn, ctxs);
      ctxs = ctxs.map((c, i) => ({ ...c, win: { map, i } }));
      const winList = wn.map((n) => this.exprText(n));
      const winSpans = wn.map((n) => n.span).filter(Boolean);
      const winLineRange = winSpans.length
        ? [Math.min(...winSpans.map((s) => s[0])), Math.max(...winSpans.map((s) => s[1]))]
        : sp.select;
      const winColsBase = agg ? (q.group.length ? q.group.slice(0, 3) : cols.slice(0, 3)) : cols.slice(0, 3);
      const winHeaders = [
        ...winColsBase.map((g, gi) => ({ n: g.n || (agg && q.group[gi] ? this.exprText(q.group[gi]) : `col_${gi}`) })),
        ...wn.map((n) => ({ n: this.label(n) + ' OVER(…)' })),
      ];
      const winHighlightIdxs = Array.from({ length: wn.length }, (_, k) => winColsBase.length + k);
      if (S) {
        rec(
          'WINDOW',
          `Window functions (${winList.join('; ')}) compute partition values on every row without collapsing rows.`,
          winHeaders,
          ctxs.map((c, i) => [
            ...winColsBase.map((g, gi) =>
              agg && q.group[gi]
                ? this.ev(q.group[gi], { cols: c.cols, row: c.group[0] })
                : (c.row || (c.group && c.group[0]) || [])[gi]
            ),
            ...wn.map((n) => map.get(n)[i]),
          ]),
          null,
          { clause: winList.join(' | ') },
          winLineRange,
          winHighlightIdxs
        );
      }
    }

    let work = ctxs.map((ctx) => ({
      out: proj.map((p) => (p.idx !== undefined ? ((ctx.row || ctx.group[0]) || [])[p.idx] : this.ev(p.e, ctx))),
      ctx,
    }));
    const computedSelCols = proj
      .map((p, pi) => (p.e && (p.e.t === 'fn' || p.e.t === 'case' || p.e.t === 'bin') ? pi : -1))
      .filter((pi) => pi >= 0);
    if (S) {
      rec(
        'SELECT',
        `Project ${outCols.length} columns (${outCols.slice(0, 4).map((c) => c.n).join(', ')}${outCols.length > 4 ? ', …' : ''}) and evaluate CASE / ROUND expressions.`,
        outCols,
        work.map((w) => w.out),
        null,
        { clause: `SELECT ${outCols.map((c) => c.n).join(', ')}` },
        sp.select,
        computedSelCols
      );
    }

    if (wn.length && !q.order.length && !agg) {
      const nd = wn[wn.length - 1].over;
      const kk = (w) => [...nd.part.map((x) => this.ev(x, c0(w.ctx))), ...nd.order.map((x) => this.ev(x.e, c0(w.ctx)))];
      work = work.map((w, i) => ({ w, i, k: kk(w) }));
      work.sort((a, b) => {
        for (let j = 0; j < a.k.length; j++) {
          const c = cmpv(a.k[j], b.k[j]);
          if (c) return j >= nd.part.length && nd.order[j - nd.part.length].desc ? -c : c;
        }
        return a.i - b.i;
      });
      work = work.map((x) => x.w);
    }

    if (q.distinct) {
      const beforeD = work.length;
      const seen = new Set();
      work = work.filter((w) => {
        const k = JSON.stringify(w.out);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      if (S) {
        rec('DISTINCT', `Remove duplicate rows (${beforeD} -> ${work.length}).`, outCols, work.map((w) => w.out), null, {
          clause: 'SELECT DISTINCT',
        }, sp.select);
      }
    }

    if (q.order.length) {
      const key = (w, o) => {
        if (o.e.t === 'num' && o.e.int) return w.out[o.e.v - 1];
        if (o.e.t === 'col' && !o.e.tbl) {
          const i = outCols.findIndex((c) => c.n.toLowerCase() === o.e.n.toLowerCase());
          if (i >= 0 && q.cols.some((c) => c.alias && c.alias.toLowerCase() === o.e.n.toLowerCase())) return w.out[i];
        }
        return this.ev(o.e, w.ctx);
      };
      work = work.map((w, i) => ({ w, i, k: q.order.map((o) => key(w, o)) }));
      work.sort((a, b) => {
        for (let j = 0; j < q.order.length; j++) {
          const c = cmpv(a.k[j], b.k[j]);
          if (c) return q.order[j].desc ? -c : c;
        }
        return a.i - b.i;
      });
      work = work.map((x) => x.w);
      const ordStr = q.order.map((o) => `${this.exprText(o.e)}${o.desc ? ' DESC' : ' ASC'}`).join(', ');
      if (S) {
        rec('ORDER BY', `Sort the final ${work.length} row(s) by (${ordStr}).`, outCols, work.map((w) => w.out), null, {
          clause: `ORDER BY ${ordStr}`,
        }, sp.order);
      }
    }

    if (q.limit) {
      const off = q.offset ? this.ev(q.offset, { cols: [], row: [] }) : 0;
      const lim = this.ev(q.limit, { cols: [], row: [] });
      work = work.slice(off, lim < 0 ? undefined : off + lim);
      if (S) {
        rec('LIMIT', `Keep only the first ${lim} row(s)${off ? ` after skipping ${off}` : ''}.`, outCols, work.map((w) => w.out), null, {
          clause: `LIMIT ${lim}${off ? ' OFFSET ' + off : ''}`,
        }, sp.limit);
      }
    }

    return { cols: outCols.map((c) => c.n), rows: work.map((w) => w.out) };
  }

  exprText(e) {
    if (!e || typeof e !== 'object') return '';
    switch (e.t) {
      case 'col': return (e.tbl ? `${e.tbl}.` : '') + e.n;
      case 'str': return `'${e.v}'`;
      case 'num': return String(e.v);
      case 'null': return 'NULL';
      case 'star': return e.tbl ? `${e.tbl}.*` : '*';
      case 'tuple': return `(${e.items.map((x) => this.exprText(x)).join(', ')})`;
      case 'interval': return `INTERVAL ${this.exprText(e.amt || e.n)} ${String(e.unit || 'day').toUpperCase()}`;
      case 'un': return `-${this.exprText(e.e)}`;
      case 'not': return `NOT ${this.exprText(e.e)}`;
      case 'is': return `${this.exprText(e.e)} IS ${e.not ? 'NOT ' : ''}NULL`;
      case 'between': return `${this.exprText(e.e)} ${e.not ? 'NOT ' : ''}BETWEEN ${this.exprText(e.a)} AND ${this.exprText(e.b)}`;
      case 'like': return `${this.exprText(e.e)} ${e.not ? 'NOT ' : ''}LIKE ${this.exprText(e.pat)}`;
      case 'in': return `${this.exprText(e.e)} ${e.not ? 'NOT ' : ''}IN (${e.sub ? 'SELECT …' : e.list.map((x) => this.exprText(x)).join(', ')})`;
      case 'bin': return `${this.exprText(e.l)} ${e.op} ${this.exprText(e.r)}`;
      case 'and': return `${this.exprText(e.l)} AND ${this.exprText(e.r)}`;
      case 'or': return `${this.exprText(e.l)} OR ${this.exprText(e.r)}`;
      case 'case': return `CASE WHEN ... THEN ... END`;
      case 'exists': return `EXISTS (SELECT …)`;
      case 'sub': return `(SELECT …)`;
      case 'fn': {
        const body = `${e.fn.toUpperCase()}(${e.dist ? 'DISTINCT ' : ''}${e.star ? '*' : (e.args || []).map((a) => this.exprText(a)).join(', ')})`;
        if (!e.over) return body;
        const p = e.over.part && e.over.part.length ? `PARTITION BY ${e.over.part.map((x) => this.exprText(x)).join(', ')}` : '';
        const o = e.over.order && e.over.order.length ? `ORDER BY ${e.over.order.map((x) => this.exprText(x.e) + (x.desc ? ' DESC' : '')).join(', ')}` : '';
        return `${body} OVER (${[p, o].filter(Boolean).join(' ')})`;
      }
      default: return this.label(e);
    }
  }

  label(e) {
    return e.t === 'fn'
      ? e.fn.toUpperCase() + '(' + (e.star ? '*' : e.args.map((a) => this.label(a)).join(', ')) + ')'
      : e.t === 'col'
        ? e.n
        : e.t === 'num' || e.t === 'str'
          ? String(e.v)
          : e.t === 'bin'
            ? this.label(e.l) + e.op + this.label(e.r)
            : 'expr';
  }

  loadCustomTable(tableName, rawText) {
    const cleanName = String(tableName || 'custom_data').replace(/[^A-Za-z0-9_]/g, '_') || 'custom_data';
    const text = String(rawText || '').trim();
    if (!text) throw new SqlErr('Paste CSV, JSON array, or CREATE TABLE + INSERT SQL data.');

    if (/^\s*(create|insert|drop)\b/i.test(text)) {
      return this.run(text);
    }

    let headers = [];
    let parsedRows = [];

    if (text.startsWith('[')) {
      let arr;
      try { arr = JSON.parse(text); } catch { throw new SqlErr('Invalid JSON array format.'); }
      if (!Array.isArray(arr) || !arr.length || typeof arr[0] !== 'object') {
        throw new SqlErr('JSON data must be a non-empty array of row objects.');
      }
      headers = Object.keys(arr[0]);
      parsedRows = arr.map((obj) => headers.map((h) => (obj[h] === undefined ? null : obj[h])));
    } else {
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) throw new SqlErr('CSV data needs a header line and at least one data row.');
      const splitLine = (ln) => ln.split(',').map((x) => x.trim().replace(/^["']|["']$/g, ''));
      headers = splitLine(lines[0]);
      parsedRows = lines.slice(1).map((ln) =>
        splitLine(ln).map((cell) => {
          if (cell === '' || cell.toUpperCase() === 'NULL') return null;
          if (/^-?\d+(\.\d+)?$/.test(cell)) return Number(cell);
          return cell;
        })
      );
    }

    const cols = headers.map((n, idx) => {
      const sample = parsedRows.find((r) => r[idx] !== null);
      const ty = sample && typeof sample[idx] === 'number' ? (Number.isInteger(sample[idx]) ? 'INTEGER' : 'REAL') : 'TEXT';
      return { n, ty };
    });
    this.tables[cleanName.toLowerCase()] = { name: cleanName, cols, rows: parsedRows };
    return { type: 'ddl', message: `Loaded ${parsedRows.length} rows into table "${cleanName}".`, table: cleanName };
  }

  run(sql) {
    const stmts = parse(sql);
    if (!stmts.length) throw new SqlErr('Type a SQL statement first.');
    let res = null;
    const all = [];
    for (const s of stmts) {
      res = this.one(s);
      all.push(res);
    }
    return { ...res, log: all.map((x) => x.message) };
  }

  one(s) {
    if (s.k === 'select') {
      const st = [];
      const r = this.runq(s.q, st);
      return { type: 'select', cols: r.cols, rows: r.rows, stages: st, message: r.rows.length + ' row' + (r.rows.length === 1 ? '' : 's') };
    }
    if (s.k === 'create') {
      if (this.tables[s.table.toLowerCase()]) throw new SqlErr('table ' + s.table + ' already exists');
      this.tables[s.table.toLowerCase()] = { name: s.table, cols: s.cols, rows: [] };
      return { type: 'ddl', message: 'Table ' + s.table + ' created.', table: s.table };
    }
    if (s.k === 'drop') {
      this.tbl(s.table);
      delete this.tables[s.table.toLowerCase()];
      return { type: 'ddl', message: 'Table ' + s.table + ' dropped.' };
    }
    const t = this.tbl(s.table);
    const cols = t.cols.map((c) => ({ n: c.n, a: t.name }));
    if (s.k === 'insert') {
      const names = s.cols || t.cols.map((c) => c.n);
      let n = 0;
      for (const r of s.rows) {
        if (r.length !== names.length) throw new SqlErr(r.length + ' values for ' + names.length + ' columns');
        const row = t.cols.map(() => null);
        names.forEach((c, i) => {
          const ix = t.cols.findIndex((x) => x.n.toLowerCase() === c.toLowerCase());
          if (ix < 0) throw new SqlErr('table ' + t.name + ' has no column named ' + c);
          let v = this.ev(r[i], { cols: [], row: [] });
          const ty = t.cols[ix].ty;
          if (v !== null && /INT|REAL|FLOA|DOUB|NUM|DEC/.test(ty) && typeof v === 'string' && v.trim() !== '' && !isNaN(v)) {
            v = parseFloat(v);
          }
          row[ix] = v;
        });
        t.rows.push(row);
        n++;
      }
      return { type: 'dml', message: n + ' row(s) inserted into ' + t.name, table: t.name };
    }
    if (s.k === 'update') {
      let n = 0;
      for (const r of t.rows) {
        if (!s.where || tr(this.ev(s.where, { cols, row: r })) === true) {
          const ctx = { cols, row: r.slice() };
          for (const [c, e] of s.sets) {
            const ix = t.cols.findIndex((x) => x.n.toLowerCase() === c.toLowerCase());
            if (ix < 0) throw new SqlErr('no such column: ' + c);
            r[ix] = this.ev(e, ctx);
          }
          n++;
        }
      }
      return { type: 'dml', message: n + ' row(s) updated in ' + t.name, table: t.name };
    }
    if (s.k === 'delete') {
      const before = t.rows.length;
      if (!s.where) t.rows = [];
      else t.rows = t.rows.filter((r) => tr(this.ev(s.where, { cols, row: r })) !== true);
      return { type: 'dml', message: before - t.rows.length + ' row(s) deleted from ' + t.name, table: t.name };
    }
    throw new SqlErr('Unsupported SQL operation: ' + s.k);
  }
}
