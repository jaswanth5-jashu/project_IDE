import { fmtVal } from './translators.js';

const fmtV = (v) =>
  v === undefined || typeof v === 'function'
    ? undefined
    : typeof v === 'object' && v && !Array.isArray(v)
      ? JSON.parse(JSON.stringify(v))
      : v;

function inferStepDetails(lineText, ch, vars, prev, pout, outStr) {
  const t = lineText.trim();
  const reads = [];
  const ops = [];
  let kind = ch.length ? 'assign' : 'expr';
  let cond;
  let cs;
  let note = 'Statement executed.';

  const idMatches = t.match(/\b[A-Za-z_$][\w$]*\b/g) || [];
  const seenR = new Set();
  for (const id of idMatches) {
    if (seenR.has(id)) continue;
    if (id in prev && ch[0] !== id) {
      seenR.add(id);
      if (reads.length < 4) reads.push({ n: id, v: prev[id] });
    }
  }

  const ifMatch = t.match(/^(?:\}\s*else\s+)?(?:if|while)\s*\((.+)\)\s*\{?/);
  if (ifMatch && !ch.length) {
    kind = t.startsWith('while') ? 'while' : 'if';
    cs = ifMatch[1];
    cond = true;
    note = `Evaluates condition (${cs}).`;
  } else if (/^for\s*\(/.test(t)) {
    kind = ch.length ? 'for' : 'expr';
    note = 'Loop step.';
  } else if (/^return\b/.test(t)) {
    kind = 'return';
    note = 'Returns from function.';
  } else if (t.startsWith('function ')) {
    kind = 'def';
  }

  const assignM = t.match(/^[\w$\s\[\].]+\s*([+\-*/%]=)\s*(.+?);?$/);
  if (assignM && ch.length) {
    kind = 'aug';
  }

  let tgt = null;
  if (ch.length) {
    tgt = {
      n: ch[0],
      old: prev[ch[0]],
      nw: vars[ch[0]],
      extra: ch.slice(1).map((k) => ({ n: k, old: prev[k], nw: vars[k] })),
    };
  }

  const step = {
    reads,
    ops,
    kind,
    cond,
    cs,
    note,
    tgt,
  };
  if (outStr !== pout) step.print = outStr.split('\n').pop();
  return step;
}

export function mkSteps(items, lineCount, lines = []) {
  const out = [];
  let prev = {};
  for (const s of items.slice(0, 1500)) {
    const vars = {};
    for (const k in s.vars || {}) {
      const v = fmtV(s.vars[k]);
      if (v !== undefined) vars[k] = JSON.parse(JSON.stringify(v));
    }
    const ch = Object.keys(vars).filter((k) => JSON.stringify(vars[k]) !== JSON.stringify(prev[k]));
    const line = Math.max(1, Math.min(lineCount, parseInt(s.line, 10) || 1));
    const pout = out.length ? out[out.length - 1].out : '';
    const lineText = lines[line - 1] || '';
    const extra = inferStepDetails(lineText, ch, vars, prev, pout, s.out || '');
    out.push({
      line,
      src: lineText.trim(),
      ...extra,
      fr: [{ name: 'variables', vars }],
      out: s.out || '',
    });
    prev = vars;
  }
  return out;
}

export function traceJs(src) {
  const lines = String(src || '').split('\n');
  const names = new Set();
  const items = [];
  const outL = [];

  src.replace(/\b(?:let|const|var)\s+([^;\n]+)/g, (m, decl) => {
    decl.split(',').forEach((part) => {
      const nm = part.trim().split(/\s*=/)[0].trim();
      if (/^[A-Za-z_$][\w$]*$/.test(nm)) names.add(nm);
    });
    return m;
  });
  src.replace(/function\s*[\w$]*\s*\(([^)]*)\)/g, (m, p) => {
    p.split(',')
      .map((x) => x.trim().replace(/=.*/, ''))
      .filter((x) => /^[A-Za-z_$][\w$]*$/.test(x))
      .forEach((n) => names.add(n));
    return m;
  });
  src.replace(/\(([^()]*)\)\s*=>/g, (m, p) => {
    p.split(',')
      .map((x) => x.trim())
      .filter((x) => /^[A-Za-z_$][\w$]*$/.test(x))
      .forEach((n) => names.add(n));
    return m;
  });

  const nm = [...names].filter((n) => n !== 'console' && !n.startsWith('__'));
  const probe =
    '()=>{const o={};' +
    nm.map((n) => `try{o[${JSON.stringify(n)}]=${n}}catch(e){}`).join('') +
    'return o}';

  let openBrace = 0;
  let openParen = 0;
  const inst = lines.map((ln, i) => {
    const t = ln.trim();
    const cleaned = t.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '').replace(/\/\/.*$/, '');
    for (const c of cleaned) {
      if (c === '{') openBrace++;
      else if (c === '}') openBrace--;
      else if (c === '(') openParen++;
      else if (c === ')') openParen--;
    }

    if (!t || (/^(\/\/|\}|\/\*|\*)/.test(t) && !/^\}\s*else/.test(t))) return ln;
    const call = `__t(${i + 1},${probe})`;

    if (/\{\s*$/.test(t) && (/^(\}\s*)?(for|while|if|else|function|do|try|catch|finally)\b/.test(t) || /=>\s*\{$/.test(t))) {
      return ln + ' ' + call + ';';
    }
    if (/^(return|throw)\b/.test(t)) {
      return call + '; ' + ln;
    }
    if (/^(break|continue)\b/.test(t)) {
      return ln;
    }
    if (
      openParen === 0 &&
      !/^(for|while|if|else|function|class|switch)\b/.test(t) &&
      (/;\s*$/.test(t) || /^[A-Za-z_$][\w$.\[\]]*(?:\+\+|--|\s*(?:[+\-*/%]?=|\())/.test(t) || /^(?:let|const|var)\s+/.test(t))
    ) {
      return ln + (/;\s*$/.test(t) ? ' ' : '; ') + call + ';';
    }
    return ln;
  });

  let last = 1;
  let err = null;
  const __t = (line, p) => {
    if (items.length >= 1500) throw new Error('Stopped after 1500 steps (possible infinite loop)');
    last = line;
    items.push({ line, vars: p(), out: outL.join('\n') });
  };
  const fake = {
    log: (...a) => { outL.push(a.map((x) => (typeof x === 'string' ? x : fmtVal(x))).join(' ')); },
    warn: (...a) => { outL.push('WARN: ' + a.map((x) => (typeof x === 'string' ? x : fmtVal(x))).join(' ')); },
    error: (...a) => { outL.push('ERR: ' + a.map((x) => (typeof x === 'string' ? x : fmtVal(x))).join(' ')); },
  };

  try {
    // eslint-disable-next-line no-new-func
    new Function('__t', 'console', '"use strict";\n' + inst.join('\n'))(__t, fake);
  } catch (e) {
    err = { msg: String((e && e.message) || e), line: last };
  }

  return {
    steps: mkSteps(items, lines.length, lines),
    err,
    out: outL.join('\n'),
  };
}
