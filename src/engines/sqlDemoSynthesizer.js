import { parseSql } from './sqlEngine.js';

function baseDateStr(daysAgo = 0) {
  return new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
}

function makeTimestampStr(daysAgo, hour, minute, second = 0) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${baseDateStr(daysAgo)} ${pad(hour)}:${pad(minute)}:${pad(second)}`;
}

const TIME_FN_RE = /^(timestampdiff|timestampadd|dateadd|time|now|current_timestamp|current_time)$/i;
const SUBDAY_UNIT_RE = /^(hour|minute|second|millisecond|microsecond)s?$/i;
const DATE_NAME_RE = /(_date|^date|_at)$/i;
const DATETIME_NAME_RE = /(_time|_ts|timestamp|^created_at$|^updated_at$)/i;

function recordNumHint(bucket, colLow, val) {
  if (!Number.isFinite(val)) return;
  if (!bucket[colLow]) bucket[colLow] = [];
  if (!bucket[colLow].includes(val)) bucket[colLow].push(val);
}

function recordStrHint(bucket, colLow, val) {
  if (val === undefined || val === null) return;
  if (!bucket[colLow]) bucket[colLow] = [];
  if (!bucket[colLow].includes(val)) bucket[colLow].push(val);
}

function collectExprInfo(e, scopeInfo) {
  if (!e || typeof e !== 'object') return;
  if (Array.isArray(e)) {
    e.forEach((x) => collectExprInfo(x, scopeInfo));
    return;
  }
  if (e.t === 'interval') {
    if (SUBDAY_UNIT_RE.test(String(e.unit || ''))) {
      scopeInfo.global.hasTimePrecision = true;
    }
    if (e.amt) collectExprInfo(e.amt, scopeInfo);
    return;
  }
  if (e.t === 'col') {
    scopeInfo.cols.push({ tbl: e.tbl || '', col: e.n });
    return;
  }
  if (e.t === 'bin') {
    collectExprInfo(e.l, scopeInfo);
    collectExprInfo(e.r, scopeInfo);
    if (e.op === '=' && e.l && e.l.t === 'col' && e.r && e.r.t === 'col') {
      scopeInfo.joinPairs.push([e.l, e.r]);
    }
    const checkColLiteral = (colNode, otherNode, op) => {
      if (!colNode || colNode.t !== 'col') return;
      const colLow = colNode.n.toLowerCase();
      if (otherNode && otherNode.t === 'str') {
        scopeInfo.strHints.push({ tbl: colNode.tbl || '', col: colNode.n, val: otherNode.v });
        recordStrHint(scopeInfo.global.globalStrHints, colLow, otherNode.v);
      } else if (otherNode && otherNode.t === 'num') {
        scopeInfo.numHints.push({ tbl: colNode.tbl || '', col: colNode.n, op, val: otherNode.v });
        recordNumHint(scopeInfo.global.globalNumHints, colLow, otherNode.v);
      } else if (
        otherNode &&
        otherNode.t === 'bin' &&
        (otherNode.l?.fn === 'current_date' || otherNode.r?.t === 'interval')
      ) {
        scopeInfo.dateCols.add(colLow);
        scopeInfo.global.dateCols.add(colLow);
        if (otherNode.r?.t === 'interval' && SUBDAY_UNIT_RE.test(String(otherNode.r.unit || ''))) {
          scopeInfo.datetimeCols.add(colLow);
          scopeInfo.global.datetimeCols.add(colLow);
        }
      }
    };
    checkColLiteral(e.l, e.r, e.op);
    checkColLiteral(e.r, e.l, e.op);
    return;
  }
  if (e.t === 'between') {
    collectExprInfo(e.e, scopeInfo);
    collectExprInfo(e.a, scopeInfo);
    collectExprInfo(e.b, scopeInfo);
    if (e.e && e.e.t === 'col') {
      const colLow = e.e.n.toLowerCase();
      if (e.a?.t === 'num') {
        scopeInfo.numHints.push({ tbl: e.e.tbl || '', col: e.e.n, op: '>=', val: e.a.v });
        recordNumHint(scopeInfo.global.globalNumHints, colLow, e.a.v);
      }
      if (e.b?.t === 'num') {
        scopeInfo.numHints.push({ tbl: e.e.tbl || '', col: e.e.n, op: '<=', val: e.b.v });
        recordNumHint(scopeInfo.global.globalNumHints, colLow, e.b.v);
      }
    }
    return;
  }
  if (e.t === 'in' && e.e && e.e.t === 'col' && Array.isArray(e.list)) {
    const colLow = e.e.n.toLowerCase();
    e.list.forEach((item) => {
      if (item.t === 'str') {
        scopeInfo.strHints.push({ tbl: e.e.tbl || '', col: e.e.n, val: item.v, isMulti: e.list.length > 1 });
        recordStrHint(scopeInfo.global.globalStrHints, colLow, item.v);
      }
      if (item.t === 'num') {
        scopeInfo.numHints.push({ tbl: e.e.tbl || '', col: e.e.n, op: '=', val: item.v });
        recordNumHint(scopeInfo.global.globalNumHints, colLow, item.v);
      }
    });
    return;
  }
  if (e.t === 'fn') {
    const fnName = String(e.fn || '');
    if (TIME_FN_RE.test(fnName)) {
      scopeInfo.global.hasTimePrecision = true;
    }
    if (fnName.toLowerCase() === 'timestampdiff' && e.args?.[0]?.t === 'str') {
      if (SUBDAY_UNIT_RE.test(e.args[0].v)) scopeInfo.global.hasTimePrecision = true;
    }
    (e.args || []).forEach((a) => collectExprInfo(a, scopeInfo));
    if (e.over) {
      scopeInfo.global.hasWindow = true;
      (e.over.part || []).forEach((p) => {
        collectExprInfo(p, scopeInfo);
        if (p && p.t === 'col') scopeInfo.partitionCols.add(p.n.toLowerCase());
      });
      (e.over.order || []).forEach((o) => collectExprInfo(o.e, scopeInfo));
      if (e.over.frame) collectExprInfo(e.over.frame, scopeInfo);
    }
    if (/date|timestamp/i.test(fnName)) {
      (e.args || []).forEach((a) => {
        if (a && a.t === 'col') {
          const colLow = a.n.toLowerCase();
          scopeInfo.dateCols.add(colLow);
          scopeInfo.global.dateCols.add(colLow);
          if (/timestamp/i.test(fnName)) {
            scopeInfo.datetimeCols.add(colLow);
            scopeInfo.global.datetimeCols.add(colLow);
          }
        }
      });
    }
    return;
  }
  if (e.t === 'sub' || e.t === 'exists') {
    walkQueryAst(e.q, scopeInfo.global);
    return;
  }
  for (const k in e) {
    if (e[k] && typeof e[k] === 'object') collectExprInfo(e[k], scopeInfo);
  }
}

function walkSelectAst(q, globalInfo) {
  if (!q) return;
  if (q.union) {
    (q.parts || []).forEach((p) => walkSelectAst(p, globalInfo));
    return;
  }

  const scopeInfo = {
    aliasMap: {},
    tables: [],
    cols: [],
    joinPairs: [],
    strHints: [],
    numHints: [],
    dateCols: new Set(),
    datetimeCols: new Set(),
    partitionCols: new Set(),
    global: globalInfo,
  };

  const addRef = (ref) => {
    if (!ref) return;
    if (ref.sub) {
      walkQueryAst(ref.sub, globalInfo);
      if (ref.alias) globalInfo.cteCols.add(ref.alias.toLowerCase());
      return;
    }
    const low = ref.table.toLowerCase();
    if (!globalInfo.cteNames.has(low)) {
      if (!globalInfo.tableSpecs[low]) {
        globalInfo.tableSpecs[low] = {
          name: ref.table,
          cols: new Set(),
          strHints: {},
          numHints: {},
          dateCols: new Set(),
          datetimeCols: new Set(),
          fkCols: new Set(),
          pkCols: new Set(),
          groupCols: new Set(),
        };
      }
      const al = (ref.alias || ref.table).toLowerCase();
      scopeInfo.aliasMap[al] = low;
      scopeInfo.aliasMap[low] = low;
      scopeInfo.tables.push(low);
    } else {
      const al = (ref.alias || ref.table).toLowerCase();
      scopeInfo.aliasMap[al] = `__cte__${low}`;
    }
  };

  addRef(q.from);
  (q.joins || []).forEach((j) => {
    addRef(j);
    if (j.on) collectExprInfo(j.on, scopeInfo);
  });
  (q.cols || []).forEach((c) => collectExprInfo(c.e, scopeInfo));
  if (q.where) collectExprInfo(q.where, scopeInfo);
  (q.group || []).forEach((g) => {
    collectExprInfo(g, scopeInfo);
    if (g && g.t === 'col') scopeInfo.partitionCols.add(g.n.toLowerCase());
  });
  if (q.having) collectExprInfo(q.having, scopeInfo);
  (q.order || []).forEach((o) => collectExprInfo(o.e, scopeInfo));

  if ((q.group || []).length > 0 || (q.joins || []).length > 0) {
    globalInfo.hasAnalytics = true;
  }

  const hasCteInScope = Object.values(scopeInfo.aliasMap).some((v) => v.startsWith('__cte__'));
  const fallbackTable = hasCteInScope ? null : scopeInfo.tables[0] || null;
  const resolveTable = (tblOrAlias) => {
    if (!tblOrAlias) return fallbackTable;
    const mapped = scopeInfo.aliasMap[tblOrAlias.toLowerCase()];
    if (mapped && !mapped.startsWith('__cte__')) return mapped;
    return null;
  };

  scopeInfo.cols.forEach((c) => {
    const tName = resolveTable(c.tbl);
    if (!tName || !globalInfo.tableSpecs[tName]) return;
    const spec = globalInfo.tableSpecs[tName];
    const colLow = c.col.toLowerCase();
    spec.cols.add(c.col);
    if (scopeInfo.datetimeCols.has(colLow) || DATETIME_NAME_RE.test(c.col)) {
      spec.datetimeCols.add(colLow);
      spec.dateCols.add(colLow);
    } else if (scopeInfo.dateCols.has(colLow) || DATE_NAME_RE.test(c.col)) {
      spec.dateCols.add(colLow);
    }
    if (scopeInfo.partitionCols.has(colLow)) {
      spec.groupCols.add(colLow);
    }
  });

  scopeInfo.strHints.forEach((h) => {
    const tName = resolveTable(h.tbl);
    if (!tName || !globalInfo.tableSpecs[tName]) return;
    const key = h.col.toLowerCase();
    if (!globalInfo.tableSpecs[tName].strHints[key]) globalInfo.tableSpecs[tName].strHints[key] = [];
    if (!globalInfo.tableSpecs[tName].strHints[key].includes(h.val)) {
      globalInfo.tableSpecs[tName].strHints[key].push(h.val);
    }
  });

  scopeInfo.numHints.forEach((h) => {
    const tName = resolveTable(h.tbl);
    if (!tName || !globalInfo.tableSpecs[tName]) return;
    const key = h.col.toLowerCase();
    recordNumHint(globalInfo.tableSpecs[tName].numHints, key, h.val);
  });

  scopeInfo.joinPairs.forEach(([l, r]) => {
    const lt = resolveTable(l.tbl);
    const rt = resolveTable(r.tbl);
    const lLow = l.n.toLowerCase();
    const rLow = r.n.toLowerCase();
    const isOwnPk = (tblLow, colLow) => {
      if (!tblLow) return false;
      const stem = tblLow.replace(/ies$/, 'y').replace(/s$/, '');
      return colLow === 'id' || colLow === `${stem}_id`;
    };
    if (lt && globalInfo.tableSpecs[lt]) {
      if (isOwnPk(lt, lLow) && rt && !isOwnPk(rt, rLow)) {
        globalInfo.tableSpecs[lt].pkCols.add(lLow);
        globalInfo.tableSpecs[rt].fkCols.add(rLow);
      } else if (!isOwnPk(lt, lLow)) {
        globalInfo.tableSpecs[lt].fkCols.add(lLow);
      }
    }
    if (rt && globalInfo.tableSpecs[rt]) {
      if (isOwnPk(rt, rLow) && lt && !isOwnPk(lt, lLow)) {
        globalInfo.tableSpecs[rt].pkCols.add(rLow);
        globalInfo.tableSpecs[lt].fkCols.add(lLow);
      } else if (!isOwnPk(rt, rLow)) {
        globalInfo.tableSpecs[rt].fkCols.add(rLow);
      }
    }
  });
}

function walkQueryAst(q, globalInfo) {
  if (!q) return;
  (q.ctes || []).forEach((c) => {
    globalInfo.cteNames.add(c.n.toLowerCase());
    walkQueryAst(c.q, globalInfo);
  });
  walkSelectAst(q, globalInfo);
}

function finalizeSpecs(globalInfo) {
  Object.values(globalInfo.tableSpecs).forEach((spec) => {
    spec.cols.forEach((colName) => {
      const colLow = colName.toLowerCase();
      if (globalInfo.globalNumHints[colLow] && !spec.numHints[colLow]) {
        spec.numHints[colLow] = [...globalInfo.globalNumHints[colLow]];
      }
      if (globalInfo.globalStrHints[colLow] && !spec.strHints[colLow]) {
        spec.strHints[colLow] = [...globalInfo.globalStrHints[colLow]];
      }
      if (globalInfo.datetimeCols.has(colLow) || (globalInfo.hasTimePrecision && (spec.dateCols.has(colLow) || DATETIME_NAME_RE.test(colName)))) {
        spec.datetimeCols.add(colLow);
        spec.dateCols.add(colLow);
      }
    });
  });
}

export function inspectQueryTables(sql, db) {
  const specs = {
    cteNames: new Set(),
    cteCols: new Set(),
    tableSpecs: {},
    globalNumHints: {},
    globalStrHints: {},
    dateCols: new Set(),
    datetimeCols: new Set(),
    hasTimePrecision: false,
    hasWindow: false,
    hasAnalytics: false,
  };
  try {
    const stmts = parseSql(sql);
    stmts.forEach((s) => {
      if (s.k === 'select') walkQueryAst(s.q, specs);
      else if (s.table) {
        const low = s.table.toLowerCase();
        if (!specs.tableSpecs[low]) {
          specs.tableSpecs[low] = {
            name: s.table,
            cols: new Set(),
            strHints: {},
            numHints: {},
            dateCols: new Set(),
            datetimeCols: new Set(),
            fkCols: new Set(),
            pkCols: new Set(),
            groupCols: new Set(),
          };
        }
      }
    });
    finalizeSpecs(specs);
  } catch {
    // partial query syntax fallback
  }

  const usedTables = [];
  const missingTables = [];
  const missingCols = [];

  Object.entries(specs.tableSpecs).forEach(([low, spec]) => {
    const existing = db && db.tables && db.tables[low];
    if (!existing) {
      missingTables.push(spec.name);
    } else {
      usedTables.push({
        name: existing.name,
        cols: existing.cols.map((c) => c.n),
        rows: existing.rows,
        isSynthesized: !!existing.isSynthesized,
      });
      const existingSet = new Set(existing.cols.map((c) => c.n.toLowerCase()));
      spec.cols.forEach((col) => {
        if (!existingSet.has(col.toLowerCase())) {
          missingCols.push({ table: existing.name, col });
        }
      });
    }
  });

  return {
    specs: specs.tableSpecs,
    meta: specs,
    usedTables,
    missingTables,
    missingCols,
  };
}

// Group profile across 10 rows for analytical/fact tables:
// Rows 0..4 -> Group 1 (5 rows, e.g., high activity + burst + spike)
// Rows 5..7 -> Group 2 (3 rows, medium activity + 1 filtered status row)
// Rows 8..9 -> Group 3 (2 rows, low baseline values filtered by HAVING/WHERE)
const CHILD_GROUP_SEQ = [1, 1, 1, 1, 1, 2, 2, 2, 3, 3];

// Timestamp schedule for CHILD_GROUP_SEQ when sub-day / time-window precision is active:
// Group 1 rows 0..3 happen 3 minutes apart on day 0 (09:00..09:09) to exercise RANGE INTERVAL 10 MINUTE & TIMESTAMPDIFF <= 10!
const CHILD_DATETIME_SLOTS = [
  [0, 9, 0, 0],
  [0, 9, 3, 0],
  [0, 9, 6, 0],
  [0, 9, 9, 0],
  [1, 14, 20, 0],
  [0, 11, 0, 0],
  [0, 11, 25, 0],
  [0, 11, 40, 0],
  [1, 10, 15, 0],
  [0, 13, 30, 0],
];

function guessCellValue(colName, rowIdx, spec, isRichChildTable, rowCount) {
  const low = colName.toLowerCase();
  const strVals = spec.strHints[low];
  if (strVals && strVals.length > 0) {
    // If query filters a single exact status/category (e.g. status = 'SUCCESS'), keep almost all rows matching and make row 7 fail the filter cleanly
    if (strVals.length === 1 && rowCount >= 5) {
      const failIdx = isRichChildTable ? 7 : rowCount - 1;
      if (rowIdx === failIdx) {
        if (/active/i.test(strVals[0])) return 'Inactive';
        if (/complete/i.test(strVals[0])) return 'Pending';
        if (/success/i.test(strVals[0])) return 'FAILED';
        return 'Other_' + strVals[0];
      }
      return strVals[0];
    }
    return strVals[rowIdx % strVals.length];
  }

  if (spec.datetimeCols.has(low)) {
    if (isRichChildTable) {
      const [d, h, m, s] = CHILD_DATETIME_SLOTS[rowIdx % CHILD_DATETIME_SLOTS.length];
      return makeTimestampStr(d, h, m, s);
    }
    const offsets = [0, 0, 1, 2, 5];
    const hours = [9, 12, 10, 15, 11];
    return makeTimestampStr(offsets[rowIdx % offsets.length], hours[rowIdx % hours.length], (rowIdx * 17) % 60, 0);
  }

  if (spec.dateCols.has(low) || DATE_NAME_RE.test(low)) {
    const days = isRichChildTable ? [5, 12, 24, 38, 60, 18, 45, 95, 130, 240] : [20, 45, 70, 110, 260];
    return baseDateStr(days[rowIdx % days.length]);
  }

  const isOwnPk =
    low === 'id' ||
    low === `${spec.name.toLowerCase().replace(/ies$/, 'y').replace(/s$/, '')}_id`;

  if (low === 'id' || low.endsWith('_id')) {
    if (isOwnPk) return rowIdx + 1;
    if (spec.fkCols.has(low) || spec.groupCols.has(low)) {
      return isRichChildTable ? CHILD_GROUP_SEQ[rowIdx % CHILD_GROUP_SEQ.length] : [1, 1, 2, 2, 3][rowIdx % 5];
    }
    return rowIdx + 1;
  }

  const numHintArr = spec.numHints[low];
  if ((numHintArr && numHintArr.length) || /(salary|amount|price|cost|budget|total|score|qty|quantity|count|age|rank|rating|balance|revenue)/i.test(low)) {
    const maxHint = numHintArr && numHintArr.length ? Math.max(...numHintArr.map((x) => Math.abs(Number(x) || 0))) : 0;
    const base = maxHint > 0 ? maxHint : /(age|qty|count|rank|rating)/i.test(low) ? 10 : 10000;
    const roundNice = (v) => (base >= 100 ? Math.round(v / 100) * 100 : Math.max(1, Math.round(v)));
    if (isRichChildTable) {
      // Group 1 ramp: modest -> >2x step -> >2x step -> spike > 1.45*base (>50k and >3x avg) -> small baseline
      // Group 2 medium: moderate -> spike > 1.12*base -> small (filtered status row)
      // Group 3 low: small normal values
      const factors = [0.05, 0.13, 0.39, 1.45, 0.08, 0.064, 1.12, 0.082, 0.03, 0.044];
      return roundNice(base * factors[rowIdx % factors.length]);
    }
    const factors = [1.4, 1.2, 1.05, 0.85, 0.55];
    return roundNice(base * factors[rowIdx % factors.length]);
  }

  if (/customer_name|employee_name|user_name|full_name|^name$/i.test(low)) {
    const people = ['Aarav Mehta', 'Diya Sharma', 'Kabir Patel', 'Meera Nair', 'Rohan Verma', 'Ananya Iyer'];
    return people[rowIdx % people.length];
  }
  if (/type/i.test(low)) {
    const types = ['UPI', 'CARD', 'CARD', 'WIRE', 'UPI', 'CARD', 'WIRE', 'UPI', 'CARD', 'ACH'];
    return types[rowIdx % types.length];
  }
  if (/location|city|branch|region/i.test(low)) {
    const cities = ['Mumbai', 'Mumbai', 'Delhi', 'Singapore', 'Mumbai', 'Bengaluru', 'Bengaluru', 'Pune', 'Chennai', 'Hyderabad'];
    return cities[rowIdx % cities.length];
  }
  if (/status|tier|category|dept|department|title|label/i.test(low)) {
    const labels = ['Active', 'Standard', 'Premium', 'Core', 'Plus'];
    return labels[rowIdx % labels.length];
  }
  return `${colName}_${rowIdx + 1}`;
}

export function synthesizeDemoForQuery(sql, db, forceRebuild = false) {
  if (!db) return { createdTables: [], addedCols: [], inspected: [] };
  const { specs, meta } = inspectQueryTables(sql, db);
  const createdTables = [];
  const addedCols = [];
  const inspected = [];

  Object.entries(specs).forEach(([low, spec]) => {
    const existing = db.tables[low];
    const missingFromExisting = existing
      ? [...spec.cols].some((col) => !existing.cols.some((ec) => ec.n.toLowerCase() === col.toLowerCase()))
      : false;
    const isRichChildTable =
      spec.fkCols.size > 0 ||
      ((meta.hasWindow || meta.hasAnalytics || meta.hasTimePrecision) && Object.keys(specs).length === 1);

    if (!existing || forceRebuild || (existing.isSynthesized && missingFromExisting)) {
      const colNames = [...spec.cols];
      if (!colNames.some((c) => c.toLowerCase() === 'id' || c.toLowerCase().endsWith('_id'))) {
        colNames.unshift('id');
      }
      const cols = colNames.map((n) => {
        const nl = n.toLowerCase();
        const isNum =
          nl === 'id' ||
          nl.endsWith('_id') ||
          nl in spec.numHints ||
          /(salary|amount|price|cost|budget|total|score|qty|quantity|age|balance|revenue)/i.test(nl);
        return { n, ty: isNum ? 'REAL' : 'TEXT' };
      });
      const rowCount = isRichChildTable ? 10 : 5;
      const rows = Array.from({ length: rowCount }, (_, ri) =>
        cols.map((c) => guessCellValue(c.n, ri, spec, isRichChildTable, rowCount))
      );
      db.tables[low] = { name: spec.name, cols, rows, isSynthesized: true };
      createdTables.push(spec.name);
      inspected.push({ table: spec.name, cols: colNames, rows: rowCount });
      return;
    }

    const existingColNames = new Set(existing.cols.map((c) => c.n.toLowerCase()));
    spec.cols.forEach((colName) => {
      if (!existingColNames.has(colName.toLowerCase())) {
        const isNum =
          colName.toLowerCase() in spec.numHints ||
          /(salary|amount|price|cost|budget|total|score|qty|quantity|age|balance|revenue)/i.test(colName);
        existing.cols.push({ n: colName, ty: isNum ? 'REAL' : 'TEXT' });
        existing.rows.forEach((r, ri) => {
          r.push(guessCellValue(colName, ri, spec, existing.rows.length > 6, existing.rows.length));
        });
        existingColNames.add(colName.toLowerCase());
        addedCols.push(`${existing.name}.${colName}`);
      }
    });
  });

  return { createdTables, addedCols, inspected };
}
