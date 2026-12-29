import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { pyTrace } from '../src/engines/pythonTracer.js';
import { traceJs } from '../src/engines/jsTracer.js';
import { analyzeAny, analyzeCode } from '../src/engines/complexityAnalyzer.js';
import { SqlDB } from '../src/engines/sqlEngine.js';
import { inspectQueryTables, synthesizeDemoForQuery } from '../src/engines/sqlDemoSynthesizer.js';
import { DSA_DB, generateDsaFrames } from '../src/engines/dsaEngine.js';
import { compileJsxToJs, buildFrontendPipelineSteps, extractInteractiveHandlers } from '../src/engines/frontendPipeline.js';
import { explainCodeLive } from '../src/engines/liveExplainer.js';
import { LVM, LVM_EMBED, localSteps, aiSteps, parseAiCheckResponse, keyKeep, keyHas, keyWipe, getKeyCipherPreview, pickQuestionSet, PRACTICE_TOPICS, TPL, runJsTests, runPyTests } from '../src/engines/aiEngine.js';
import { makeQuestionFromTemplate } from '../src/engines/practiceBank.js';
import { CURATED_PREDICT_PUZZLES, evaluatePredictExpected, pickPredictBatch } from '../src/engines/predictBank.js';
import { buildRagImportSnippet, parseUploadedDocument, splitAndRetrieveDocs } from '../src/utils/docParser.js';
import { explainStep, translatePhrase, translateSqlStage, uiLabel } from '../src/engines/translators.js';
import { detectCodeTarget } from '../src/utils/crossLabDetector.js';
import {
  AI_EXAMPLES,
  AI_STARTER,
  FE_PRESETS,
  FE_STARTER_CODE,
  SQL_EXAMPLES,
  SQL_SETUP,
  SQL_STARTER,
  TRACE_SAMPLES,
  TRACE_STARTER,
} from '../src/data/samples.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`✔ ${name}`);
}

async function testAsync(name, fn) {
  await fn();
  passed++;
  console.log(`✔ ${name}`);
}

// 1. TRACE LAB — PYTHON HIGH-TASK TESTS
test('Python Tracer: Bubble sort with tuple swap & accurate tgt', () => {
  const r = pyTrace(TRACE_SAMPLES['Bubble sort (DSA)']);
  assert.equal(r.err, null, r.err?.msg);
  assert.equal(r.out.trim(), '[1, 2, 5, 9]');
  const swapStep = r.steps.find((s) => s.src.includes('a[j], a[j + 1]'));
  assert.ok(swapStep && swapStep.tgt, 'swap step should exist with tgt');
  assert.notEqual(swapStep.tgt.nw, null, 'swap tgt value must not be None');
  assert.ok(swapStep.tgt.extra && swapStep.tgt.extra.length >= 1, 'tuple swap should track both slots');
});

test('Python Tracer: Binary search sample', () => {
  const r = pyTrace(TRACE_SAMPLES['Binary search (DSA)']);
  assert.equal(r.err, null);
  assert.equal(r.out.trim(), '3');
});

test('Python Tracer: Recursive Merge Sort', () => {
  const code = `${DSA_DB.merge.py}\narr = [9, 4, 7, 1, 8, 3]\nmerge_sort(arr, 0, len(arr) - 1)\nprint(arr)`;
  const r = pyTrace(code);
  assert.equal(r.err, null, r.err?.msg);
  assert.equal(r.out.trim(), '[1, 3, 4, 7, 8, 9]');
});

test('Python Tracer: Recursive Quick Sort', () => {
  const code = `${DSA_DB.quick.py}\narr = [10, 7, 8, 9, 1, 5]\nquick(arr, 0, len(arr) - 1)\nprint(arr)`;
  const r = pyTrace(code);
  assert.equal(r.err, null, r.err?.msg);
  assert.equal(r.out.trim(), '[1, 5, 7, 8, 9, 10]');
});

test('Python Tracer: @lru_cache Memoized Fibonacci(20)', () => {
  const code = `from functools import lru_cache\n@lru_cache(None)\ndef fib(n):\n    if n <= 1:\n        return n\n    return fib(n - 1) + fib(n - 2)\nprint(fib(20))`;
  const r = pyTrace(code);
  assert.equal(r.err, null, r.err?.msg);
  assert.equal(r.out.trim(), '6765');
});

test('Python Tracer: Dijkstra shortest path with heapq', () => {
  const r = pyTrace(TRACE_SAMPLES['Dijkstra shortest path (Heap)']);
  assert.equal(r.err, null, r.err?.msg);
  assert.ok(r.out.includes("'E': 4") || r.out.includes("'E': 5") || r.out.includes("'D': 9"));
  assert.ok(r.out.includes("'A': 0") && r.out.includes("'B': 4") && r.out.includes("'C': 2") && r.out.includes("'D': 9") && r.out.includes("'E': 5"));
});

test('Python Tracer: BFS with deque & set unpacking', () => {
  const code = `${DSA_DB.bfs.py}\ng = {'A':['B','C'],'B':['D'],'C':['D'],'D':[]}\nbfs(g, 'A')\nprint('ok')`;
  const r = pyTrace(code);
  assert.equal(r.err, null, r.err?.msg);
  assert.equal(r.out.trim(), 'ok');
});

test('Python Tracer: 2D DP LCS matrix', () => {
  const r = pyTrace(TRACE_SAMPLES['2D DP: LCS matrix']);
  assert.equal(r.err, null, r.err?.msg);
  assert.equal(r.out.trim(), '3');
});

test('Python Tracer: 4-Queens backtracking with generator expression', () => {
  const code = `${DSA_DB.nqueens.py}\nq = []\nsolve(q, 4)\nprint(q)`;
  const r = pyTrace(code);
  assert.equal(r.err, null, r.err?.msg);
  assert.equal(r.out.trim(), '[1, 3, 0, 2]');
});

test('Python Tracer: None to List transition & try/except/class', () => {
  const code = `x = None\nx = [1, 2, 3]\ntry:\n    y = 10 // 0\nexcept ZeroDivisionError as e:\n    print('caught', len(x))`;
  const r = pyTrace(code);
  assert.equal(r.err, null, r.err?.msg);
  assert.equal(r.out.trim(), 'caught 3');
});

// 2. TRACE LAB — JAVASCRIPT HIGH-TASK TESTS
test('JS Tracer: Bubble sort, Binary search, Kadane, Recursion', () => {
  const r1 = traceJs(`let a = [5, 2, 9, 1];\nfor (let i = 0; i < a.length; i++) {\n  for (let j = 0; j < a.length - 1 - i; j++) {\n    if (a[j] > a[j + 1]) { let t = a[j]; a[j] = a[j+1]; a[j+1] = t; }\n  }\n}\nconsole.log(a);`);
  assert.equal(r1.err, null, r1.err?.msg);
  assert.equal(r1.out.trim(), '[1, 2, 5, 9]');
  assert.ok(r1.steps.length > 5);

  const r2 = traceJs(`const arr = [2, 5, 8, 12, 16];\nlet lo = 0, hi = 4, ans = -1;\nwhile (lo <= hi) {\n  let mid = Math.floor((lo + hi) / 2);\n  if (arr[mid] === 12) { ans = mid; break; }\n  else if (arr[mid] < 12) lo = mid + 1;\n  else hi = mid - 1;\n}\nconsole.log(ans);`);
  assert.equal(r2.err, null, r2.err?.msg);
  assert.equal(r2.out.trim(), '3');

  const r3 = traceJs(`function fact(n) {\n  if (n <= 1) return 1;\n  return n * fact(n - 1);\n}\nconsole.log(fact(5));`);
  assert.equal(r3.err, null, r3.err?.msg);
  assert.equal(r3.out.trim(), '120');
});

// 3. COMPLEXITY ANALYZER TESTS (TRACE LAB & DSA LAB)
test('Complexity Analyzer: Bubble, Binary, Merge, Quick, Memo Fib, Naive Fib, N-Queens, BFS, Dijkstra, 2D LCS', () => {
  const cBubble = analyzeCode(DSA_DB.bubble.py);
  assert.equal(cBubble.t, 'O(n^2)');
  assert.equal(cBubble.s, 'O(1)');

  const cBinary = analyzeCode(DSA_DB.binary.py);
  assert.equal(cBinary.t, 'O(log n)');
  assert.equal(cBinary.s, 'O(1)');

  const cMerge = analyzeCode(DSA_DB.merge.py);
  assert.equal(cMerge.t, 'O(n log n)');
  assert.equal(cMerge.s, 'O(n)');

  const cMemoFib = analyzeCode(TRACE_SAMPLES['Memoized Fibonacci (DP)']);
  assert.equal(cMemoFib.t, 'O(n)');
  assert.equal(cMemoFib.s, 'O(n)');

  const cNaiveFib = analyzeCode(`def fib(n):\n    if n <= 1: return n\n    return fib(n - 1) + fib(n - 2)`);
  assert.equal(cNaiveFib.t, 'O(2^n)');

  const cQueens = analyzeCode(DSA_DB.nqueens.py);
  assert.equal(cQueens.t, 'O(n!)');
  assert.equal(cQueens.s, 'O(n)');

  const cBfs = analyzeCode(DSA_DB.bfs.py);
  assert.ok(cBfs.t.includes('V + E'), `expected BFS O(V+E), got ${cBfs.t}`);
  assert.equal(cBfs.s, 'O(V)');

  const cDijk = analyzeCode(DSA_DB.dijkstra.py);
  assert.equal(cDijk.t, 'O((V + E) log V)');
  assert.equal(cDijk.s, 'O(V + E)');

  const cDijkJava = analyzeCode(DSA_DB.dijkstra.jv);
  assert.equal(cDijkJava.t, 'O((V + E) log V)');

  const cLcs = analyzeCode(TRACE_SAMPLES['2D DP: LCS matrix']);
  assert.equal(cLcs.t, 'O(n^2)');
  assert.equal(cLcs.s, 'O(n^2)');

  const cSql = analyzeCode('SELECT * FROM employees WHERE salary > 60000;');
  assert.equal(cSql.nonAlgo, true);
  assert.equal(cSql.t, 'N/A');

  const lookup = analyzeAny('dijkstra');
  assert.ok(lookup.t.includes('(V + E) log V'));
});

// 4. SQL LAB HIGH-TASK TESTS
test('SQL Engine: All 15 built-in complex queries, block comments & full-table DELETE', () => {
  for (const [label, sql] of SQL_EXAMPLES) {
    const db = new SqlDB();
    db.run(SQL_SETUP);
    const res = db.run(sql);
    assert.ok(res && res.rows && res.rows.length > 0, `SQL example "${label}" should return rows`);
    assert.ok(res.stages && res.stages.length >= 2, `SQL example "${label}" should record stages`);
  }

  const db2 = new SqlDB();
  db2.run(SQL_SETUP);
  const blockRes = db2.run(`/* Find top earners */\nSELECT employee_name, salary FROM employees WHERE salary >= 95000 ORDER BY salary DESC;`);
  assert.equal(blockRes.rows.length, 2);

  const delRes = db2.run(`DELETE FROM projects;`);
  assert.equal(delRes.message, '7 row(s) deleted from projects');
  assert.equal(db2.tables.projects.rows.length, 0);

  // Extended syntax fixes: CAST(x AS DECIMAL(10, 6)), SUBSTRING(... FROM 1 FOR 6), tuple IN, TOP 6, custom CSV/JSON
  const castRes = db2.run(`SELECT CAST(salary AS DECIMAL(10, 6)) AS s, SUBSTRING(employee_name FROM 1 FOR 6) AS nm FROM employees WHERE (department_id, salary) IN ((1, 95000), (2, 61000)) LIMIT 6;`);
  assert.equal(castRes.rows.length, 3);

  const topRes = db2.run(`SELECT TOP 6 employee_name FROM employees ORDER BY employee_id;`);
  assert.equal(topRes.rows.length, 6);

  db2.loadCustomTable('scores', 'id,student,score\n1,Aarav,98\n2,Diya,91');
  const csvRes = db2.run(`SELECT student, score FROM scores WHERE score > 92;`);
  assert.equal(csvRes.rows.length, 1);
  assert.equal(csvRes.rows[0][0], 'Aarav');
});

test('SQL Engine: Exact EmployeeStats CTE + 10 High-Task Complex Queries', () => {
  const fresh = () => {
    const d = new SqlDB();
    d.run(SQL_SETUP);
    return d;
  };

  // Query 0 (Exact user query with CTE + INNER JOIN + LEFT JOIN + INTERVAL 6 MONTH + GROUP BY + Window + CASE)
  const employeeStatsSql = SQL_EXAMPLES.find(([, q]) => q.includes('EmployeeStats'))[1];
  const r0 = fresh().run(employeeStatsSql);
  assert.equal(r0.cols.length, 8);
  assert.equal(r0.rows.length, 2, 'Sai (Engineering) and Meena (Sales) meet salary_rank=1 & completed_projects>=2');
  assert.equal(r0.rows[0][1], 'Sai');
  assert.equal(r0.rows[0][4], 2);
  assert.equal(r0.rows[0][7], 'High Performer');
  assert.equal(r0.rows[1][1], 'Meena');
  assert.equal(r0.rows[1][4], 2);

  // Verify full CTE animated stages & metadata for EmployeeStats
  const stageNames = r0.stages.map((s) => s.name);
  assert.ok(stageNames.includes('WITH EmployeeStats'), 'Missing WITH EmployeeStats intro stage');
  assert.ok(stageNames.includes('CTE EmployeeStats Ready'), 'Missing CTE materialized stage');
  assert.ok(stageNames.some((n) => n.startsWith('LEFT JOIN projects')), 'Missing LEFT JOIN inside CTE stages');
  assert.ok(stageNames.includes('WINDOW'), 'Missing WINDOW stage inside CTE stages');
  assert.ok(r0.stages.some((s) => s.scope === 'CTE: EmployeeStats' && Array.isArray(s.lines) && s.lines.length === 2), 'CTE stages must include executing line spans');
  const cteWhere = r0.stages.find((s) => s.scope === 'CTE: EmployeeStats' && s.name === 'WHERE');
  const outerWhere = r0.stages.find((s) => s.scope === 'Outer Query' && s.name === 'WHERE');
  assert.ok(cteWhere && outerWhere && cteWhere.lines[0] < outerWhere.lines[0], 'CTE WHERE and Outer WHERE must highlight distinct lines');
  const winStage = r0.stages.find((s) => s.name === 'WINDOW');
  assert.ok(winStage && Array.isArray(winStage.highlightCols) && winStage.highlightCols.length === 2, 'WINDOW stage must flag computed columns');
  assert.ok(r0.stages.some((s) => s.scope === 'Outer Query'), 'Outer query stages must be tagged Outer Query');

  const complexQueries = [
    // 1. Multi-CTE chaining + LEFT JOIN
    `WITH dept_spend AS (
       SELECT department_id, SUM(salary) AS total_sal, COUNT(*) AS headcount
       FROM employees WHERE status = 'Active' GROUP BY department_id
     ),
     proj_counts AS (
       SELECT department_id, COUNT(*) AS done_cnt
       FROM projects WHERE status = 'Completed' GROUP BY department_id
     )
     SELECT d.department_name, COALESCE(s.total_sal, 0) AS sal, COALESCE(p.done_cnt, 0) AS done_cnt
     FROM departments d
     LEFT JOIN dept_spend s ON d.department_id = s.department_id
     LEFT JOIN proj_counts p ON d.department_id = p.department_id
     ORDER BY sal DESC;`,

    // 2. DATE_SUB / CURRENT_DATE - INTERVAL / DATEDIFF
    `SELECT title, completed_date, DATEDIFF(CURRENT_DATE, completed_date) AS days_ago
     FROM projects
     WHERE completed_date IS NOT NULL AND completed_date >= DATE_SUB(CURRENT_DATE, INTERVAL 120 DAY)
     ORDER BY days_ago ASC;`,

    // 3. Window LAG, LEAD, FIRST_VALUE, NTILE(2)
    `SELECT employee_name, department_id, salary,
       LAG(salary, 1, 0) OVER (PARTITION BY department_id ORDER BY salary DESC) AS prev_sal,
       LEAD(salary, 1, 0) OVER (PARTITION BY department_id ORDER BY salary DESC) AS next_sal,
       FIRST_VALUE(employee_name) OVER (PARTITION BY department_id ORDER BY salary DESC) AS top_emp,
       NTILE(2) OVER (ORDER BY salary DESC) AS half_bucket
     FROM employees WHERE department_id IS NOT NULL;`,

    // 4. Correlated EXISTS and NOT EXISTS
    `SELECT d.department_name
     FROM departments d
     WHERE EXISTS (SELECT 1 FROM employees e WHERE e.department_id = d.department_id AND e.salary > 80000);`,

    // 5. FULL OUTER JOIN + COALESCE
    `SELECT COALESCE(e.employee_name, 'Unassigned') AS emp, COALESCE(d.department_name, 'No Dept') AS dept
     FROM employees e
     FULL OUTER JOIN departments d ON e.department_id = d.department_id;`,

    // 6. Derived subquery table + HAVING
    `SELECT sub.city, COUNT(*) AS high_earners
     FROM (SELECT employee_name, city, salary FROM employees WHERE salary >= 58000) sub
     GROUP BY sub.city
     HAVING COUNT(*) >= 2
     ORDER BY high_earners DESC;`,

    // 7. UNION ALL + OFFSET pagination
    `SELECT employee_name AS label FROM employees
     UNION ALL
     SELECT department_name FROM departments
     ORDER BY label LIMIT 5 OFFSET 2;`,

    // 8. Tuple IN + CAST DECIMAL + SUBSTRING FROM FOR + ROUND
    `SELECT CAST(salary AS DECIMAL(10, 2)) AS dec_sal, SUBSTRING(employee_name FROM 1 FOR 3) AS prefix, ROUND(salary / 12.0, 1) AS monthly
     FROM employees
     WHERE (department_id, salary) IN ((1, 105000), (2, 61000));`,

    // 9. Aggregate FILTER / DISTINCT COUNT + CASE expression inside SUM
    `SELECT e.city,
       COUNT(DISTINCT e.department_id) AS dept_variety,
       SUM(CASE WHEN e.salary >= 80000 THEN 1 ELSE 0 END) AS senior_count
     FROM employees e
     GROUP BY e.city;`,

    // 10. Multi-statement DML + DDL + DROP TABLE cleanup
    `CREATE TABLE bonus_pool (emp_id INTEGER, bonus REAL);
     INSERT INTO bonus_pool VALUES (1, 5000), (6, 9000);
     UPDATE bonus_pool SET bonus = bonus * 1.1 WHERE emp_id = 6;
     SELECT e.employee_name, b.bonus FROM bonus_pool b INNER JOIN employees e ON e.employee_id = b.emp_id ORDER BY b.bonus DESC;`,
  ];

  complexQueries.forEach((sql, idx) => {
    const res = fresh().run(sql);
    assert.ok(res && res.rows && res.rows.length > 0, `Complex query #${idx + 1} returned empty result`);
    assert.ok(res.stages && res.stages.length >= 2, `Complex query #${idx + 1} missing stages`);
  });

  // Auto-synthesized Demo Tables for arbitrary custom SQL query
  const customDb = fresh();
  const customQuery = `WITH OrderStats AS (
    SELECT o.customer_id, c.region, COUNT(*) AS paid_orders, SUM(o.amount) AS total_spend
    FROM custom_orders o
    INNER JOIN custom_customers c ON o.customer_id = c.customer_id
    WHERE o.status = 'Paid' AND o.order_date >= CURRENT_DATE - INTERVAL 3 MONTH
    GROUP BY o.customer_id, c.region
  )
  SELECT customer_id, region, paid_orders, total_spend FROM OrderStats ORDER BY total_spend DESC;`;
  const preCheck = inspectQueryTables(customQuery, customDb);
  assert.ok(preCheck.missingTables.includes('custom_orders') && preCheck.missingTables.includes('custom_customers'));
  const synth = synthesizeDemoForQuery(customQuery, customDb);
  assert.ok(synth.createdTables.includes('custom_orders') && synth.createdTables.includes('custom_customers'));
  const synthRes = customDb.run(customQuery);
  assert.ok(synthRes.rows.length > 0 && synthRes.stages.some((s) => s.name === 'WITH OrderStats'));

  // Exact TransactionAnalysis -> RiskCalculation -> CustomerRisk Fraud Query + TIMESTAMPDIFF + RANGE INTERVAL 10 MINUTE
  const fraudDb = fresh();
  const fraudQuery = `WITH TransactionAnalysis AS (
    SELECT
      t.transaction_id,
      t.customer_id,
      c.customer_name,
      t.transaction_amount,
      t.transaction_time,
      t.transaction_type,
      t.location,
      LAG(t.transaction_amount) OVER (PARTITION BY t.customer_id ORDER BY t.transaction_time) AS previous_amount,
      LAG(t.transaction_time) OVER (PARTITION BY t.customer_id ORDER BY t.transaction_time) AS previous_transaction_time,
      AVG(t.transaction_amount) OVER (PARTITION BY t.customer_id) AS customer_avg_amount,
      SUM(t.transaction_amount) OVER (PARTITION BY t.customer_id, DATE(t.transaction_time)) AS daily_total,
      COUNT(*) OVER (PARTITION BY t.customer_id, DATE(t.transaction_time)) AS daily_transaction_count,
      COUNT(*) OVER (
        PARTITION BY t.customer_id
        ORDER BY t.transaction_time
        RANGE BETWEEN INTERVAL 10 MINUTE PRECEDING AND CURRENT ROW
      ) AS transactions_last_10_minutes
    FROM transactions t
    INNER JOIN customers c ON t.customer_id = c.customer_id
    WHERE t.status = 'SUCCESS'
  ),
  RiskCalculation AS (
    SELECT *,
      (
        CASE WHEN transaction_amount > 50000 THEN 40 ELSE 0 END +
        CASE WHEN transactions_last_10_minutes >= 3 THEN 30 ELSE 0 END +
        CASE WHEN transaction_amount > customer_avg_amount * 3 THEN 20 ELSE 0 END +
        CASE
          WHEN previous_transaction_time IS NOT NULL
           AND TIMESTAMPDIFF(MINUTE, previous_transaction_time, transaction_time) <= 10
           AND transaction_amount > previous_amount * 2
          THEN 10 ELSE 0
        END
      ) AS risk_score
    FROM TransactionAnalysis
  ),
  CustomerRisk AS (
    SELECT
      customer_id,
      customer_name,
      COUNT(*) AS total_transactions,
      SUM(transaction_amount) AS total_amount,
      MAX(risk_score) AS maximum_risk_score,
      SUM(CASE WHEN risk_score >= 40 THEN 1 ELSE 0 END) AS suspicious_transactions,
      CASE
        WHEN MAX(risk_score) >= 70 THEN 'HIGH'
        WHEN MAX(risk_score) >= 40 THEN 'MEDIUM'
        ELSE 'LOW'
      END AS risk_category
    FROM RiskCalculation
    GROUP BY customer_id, customer_name
  )
  SELECT customer_id, customer_name, total_transactions, total_amount, maximum_risk_score, suspicious_transactions, risk_category
  FROM CustomerRisk
  WHERE maximum_risk_score >= 40
  ORDER BY maximum_risk_score DESC, suspicious_transactions DESC
  LIMIT 5;`;
  const fraudPre = inspectQueryTables(fraudQuery, fraudDb);
  assert.ok(fraudPre.missingTables.includes('transactions') && fraudPre.missingTables.includes('customers'));
  const fraudSynth = synthesizeDemoForQuery(fraudQuery, fraudDb);
  assert.ok(fraudSynth.createdTables.includes('transactions') && fraudSynth.createdTables.includes('customers'));
  const fraudRes = fraudDb.run(fraudQuery);
  assert.deepEqual(fraudRes.cols, [
    'customer_id',
    'customer_name',
    'total_transactions',
    'total_amount',
    'maximum_risk_score',
    'suspicious_transactions',
    'risk_category',
  ]);
  assert.ok(fraudRes.rows.length >= 2, `Expected at least 2 risky customers, got ${fraudRes.rows.length}`);
  assert.equal(fraudRes.rows[0][6], 'HIGH');
  assert.ok(fraudRes.rows[0][4] >= 70, `Expected top customer max risk >= 70, got ${fraudRes.rows[0][4]}`);
  assert.ok(fraudRes.stages.some((s) => s.name === 'WITH TransactionAnalysis'));
  assert.ok(fraudRes.stages.some((s) => s.name === 'WITH RiskCalculation'));
  assert.ok(fraudRes.stages.some((s) => s.name === 'WITH CustomerRisk'));
});

// 5. DSA LAB ALL 19 VISUALIZATIONS
test('DSA Engine: All 19 algorithms generate valid animated frames & correct results', () => {
  const input = [5, 2, 9, 1, 7, 3, 8];
  for (const key of Object.keys(DSA_DB)) {
    const arr = key === 'kadane' ? [-2, 1, -3, 4, -1, 2, 1, -5, 4] : input.slice();
    const frames = generateDsaFrames(key, arr, 7);
    assert.ok(frames.length >= 2, `${key} should generate multiple frames`);
    frames.forEach((f) => {
      assert.ok(f.msg && f.phase, `${key} frame missing msg or phase`);
    });
    if (['bubble', 'selection', 'insertion', 'merge', 'quick'].includes(key)) {
      assert.deepEqual(frames[frames.length - 1].a, [1, 2, 3, 5, 7, 8, 9], `${key} final array should be sorted`);
    }
  }
  const dijkFrames = generateDsaFrames('dijkstra', input);
  assert.equal(dijkFrames[dijkFrames.length - 1].d.E, 5);
  const lcsFrames = generateDsaFrames('lcs', input);
  assert.ok(lcsFrames[lcsFrames.length - 1].msg.includes('length = 3'));
});

// 6. FRONTEND LAB STUDIO PIPELINE & JSX COMPILER
test('Frontend Lab: Connected HTML/CSS/JS/JSX compile & localized Render Pipeline', () => {
  const compiled = compileJsxToJs(`${FE_PRESETS.reactCounter.jsx}\nReactDOM.createRoot(document.getElementById('root')).render(<App />);`);
  assert.ok(compiled.includes('React.createElement'));

  const modernJsx = `import React, { useState } from 'react';\nexport default function Counter() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}>{n}</button>;\n}`;
  const compiledModern = compileJsxToJs(modernJsx);
  assert.ok(!compiledModern.includes('import ') && !compiledModern.includes('export default'));
  assert.ok(compiledModern.includes('React.createElement(Counter'));

  const commentOnly = compileJsxToJs('// comment without trailing newline');
  assert.doesNotThrow(() => new Function(`try {\n${commentOnly}\n} catch(e) {}`), 'Comment without newline must not break iframe wrapper');

  const steps = buildFrontendPipelineSteps('connected', FE_PRESETS.reactCounter, 'hi');
  assert.equal(steps.length, 4);
  assert.ok(steps[0].lineCards.length >= 2 && steps[3].lineCards.length >= 4, 'Line-by-line screen needs lineCards');
  assert.ok(steps[3].in.includes('useState'));
  assert.ok(steps[0].why.includes('[हिन्दी]') || /[\u0900-\u097F]/.test(steps[0].why));

  const reactHandlers = extractInteractiveHandlers(FE_PRESETS.reactCounter);
  assert.ok(reactHandlers.some((h) => h.textHint === 'Add' && h.executedLines.some((l) => l.tab === 'app.js')), 'Add button trace should follow React into app.js');

  const counterHandlers = extractInteractiveHandlers(FE_PRESETS.counter);
  assert.ok(counterHandlers.some((h) => h.idHint === 'inc' && h.executedLines.some((l) => l.code.includes('function update'))), 'Counter #inc click should trace update()');
});

test('Live Explainer & Translators: Real-time explanations & global localization across labs', () => {
  assert.equal(explainCodeLive('for i in range(5):\n    print(i)', 1, 'trace', 'python').tag, 'Loop');
  assert.equal(explainCodeLive('SELECT employee_name\nFROM employees\nWHERE salary > 50000;', 3, 'sql', 'sql').tag, 'WHERE');
  assert.equal(explainCodeLive('<button id="inc">+1</button>', 1, 'frontend', 'html').tag, '<button>');
  assert.equal(explainCodeLive('const [n, setN] = useState(0);', 1, 'frontend', 'jsx').tag, 'React Hook');
  assert.equal(explainCodeLive('g = StateGraph(State)', 1, 'ai', 'python').tag, 'LangGraph');

  for (const lang of ['en', 'hi', 'te', 'ta', 'kn', 'ml']) {
    const live = explainCodeLive('WHERE salary > 50000', 1, 'sql', 'sql', lang);
    assert.ok(live.summary && live.summary.length > 5);
    const sqlTxt = translateSqlStage('WHERE', 'Keep rows.', 3, 2, 5, lang);
    assert.ok(sqlTxt && sqlTxt.length > 5);
    const lbl = uiLabel('clickToRun', lang);
    assert.ok(lbl && lbl.length > 5);
  }
  assert.ok(translatePhrase('Compare 5 & 2', 'te').length > 5);
});

// 7. AI LABS, KEY VAULT ENCRYPTION & MALFORMED FRAME RECOVERY
await testAsync('AI Labs: localSteps (localized), malformed frame recovery, AES-GCM Vault & Practice', async () => {
  for (const [k, code] of Object.entries(AI_EXAMPLES)) {
    const steps = localSteps(code, 'hi');
    assert.ok(steps.length >= 3, `AI example ${k} should have >=3 steps`);
    steps.forEach((s) => {
      assert.ok(s.t && s.w && s.a && s.x, `AI step in ${k} missing fields`);
    });
  }

  // Malformed JSON recovery checks
  const fenced = '```json\n[{"t":"Step 1","l":[1,2],"i":"in","o":"out","w":"works"},]\n```';
  const r1 = aiSteps(fenced);
  assert.equal(r1.length, 1);
  assert.equal(r1[0].t, 'Step 1');

  const singleObj = 'Here is your trace:\n{"t":"Solo","w":"Wrapped into array"}';
  const r2 = aiSteps(singleObj);
  assert.equal(r2.length, 1);
  assert.equal(r2[0].t, 'Solo');

  const parsedFull = parseAiCheckResponse('{"verdict":"Clean code","output":"Result: 42","steps":[{"title":"Compute","lines":[1,1],"in":"x","out":"42","why":"runs ok"}]}', 4);
  assert.equal(parsedFull.verdict, 'Clean code');
  assert.equal(parsedFull.output, 'Result: 42');
  assert.equal(parsedFull.steps[0].t, 'Compute');

  assert.throws(() => aiSteps('not valid json {broken'), /malformed/i);
  assert.throws(() => aiSteps('[{broken: ]'), /malformed/i);

  // AES-GCM Key Encryption test
  await keyKeep('AIzaSy-TestVaultSecretKey-123456789');
  assert.equal(keyHas(), true);
  const cipher = getKeyCipherPreview();
  assert.ok(cipher && cipher.ivHex && cipher.ctHex);
  keyWipe();
  assert.equal(keyHas(), false);

  assert.ok(LVM.gemini.includes('gemini-2.5-pro') && LVM.gemini.includes('gemini-2.0-flash') && LVM.gemini.includes('gemini-1.5-pro'));
  assert.ok(LVM_EMBED.gemini.includes('gemini-embedding-001') && LVM_EMBED.openrouter.includes('openai/text-embedding-3-small'));

  // Multi-format document upload & RAG import checks (Text, CSV, PDF, ZIP-based Word/Excel XML)
  const txtDoc = await parseUploadedDocument('notes.txt', new TextEncoder().encode('Vector search matches embeddings by cosine similarity.'));
  assert.equal(txtDoc.kind, 'Text');
  assert.ok(txtDoc.text.includes('cosine similarity'));

  const csvDoc = await parseUploadedDocument('sales.csv', new TextEncoder().encode('quarter,revenue\nQ1,45000\nQ2,62000'));
  assert.equal(csvDoc.kind, 'CSV');
  assert.ok(csvDoc.text.includes('quarter | revenue') && csvDoc.text.includes('Q2 | 62000'));

  const pdfBytes = new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<< /Length 44 >>\nstream\nBT (Employees receive 20 PTO days per year.) Tj ET\nendstream\nendobj\n');
  const pdfDoc = await parseUploadedDocument('policy.pdf', pdfBytes);
  assert.equal(pdfDoc.kind, 'PDF');
  assert.ok(pdfDoc.text.includes('20 PTO days'), `Expected extracted PDF text, got: ${pdfDoc.text}`);

  const importedCode = buildRagImportSnippet('policy.pdf', AI_EXAMPLES.rag);
  assert.ok(importedCode.includes('from tracelab_docs import load_doc') && importedCode.includes('PyPDFLoader("policy.pdf").load()'));
  const ragCtx = splitAndRetrieveDocs([pdfDoc], importedCode + '\nprint(chain.invoke("How many PTO days do employees get?"))');
  assert.ok(ragCtx && ragCtx.chunks.length >= 1 && ragCtx.topMatches[0].text.includes('20 PTO days'));
  const ragSteps = localSteps(importedCode, 'en', ragCtx);
  assert.ok(ragSteps.some((s) => s.o.includes('chars loaded') || s.w.includes('policy.pdf')));

  // Practice Bank: verify EVERY template (40+) passes BOTH Python tracer and JS runner
  assert.ok(TPL.length >= 40, `Expected 40+ practice templates, got ${TPL.length}`);
  assert.ok(Object.keys(PRACTICE_TOPICS).length >= 8, 'Practice must organize rich sub-topics');
  for (const tpl of TPL) {
    const q = makeQuestionFromTemplate(tpl);
    const pyRes = runPyTests(q.py, q);
    assert.ok(pyRes.every((r) => r.ok), `Python ref solution failed for Practice template "${tpl.id}": ${JSON.stringify(pyRes.find((r) => !r.ok))}`);
    const jsRes = await runJsTests(q.js, q);
    assert.ok(jsRes.every((r) => r.ok), `JS ref solution failed for Practice template "${tpl.id}"`);
  }

  // Non-repeating sequential batches across difficulties & sub-topics
  let seen = [];
  const allSigs = new Set();
  for (let b = 0; b < 3; b++) {
    const batch = pickQuestionSet('Mixed', '', seen, 'all', 10);
    assert.equal(batch.out.length, 10);
    assert.equal(batch.rep, false, `Batch ${b + 1} repeated unnecessarily`);
    batch.out.forEach((q) => {
      assert.ok(!allSigs.has(q.sig), `Duplicate question across batches: ${q.sig}`);
      allSigs.add(q.sig);
    });
    seen = batch.nextSeen;
  }
  const hardDp = pickQuestionSet('DP & Greedy', 'kadane', [], 'Hard', 4);
  assert.ok(hardDp.out.every((q) => q.diff === 'Hard'));

  // Predict Output Bank: verify EVERY curated puzzle across Easy/Medium/Hard & non-repeating batches
  assert.ok(CURATED_PREDICT_PUZZLES.length >= 36, `Expected 36+ curated predict puzzles, got ${CURATED_PREDICT_PUZZLES.length}`);
  for (const p of CURATED_PREDICT_PUZZLES) {
    const ev = evaluatePredictExpected(p.code, p.lang);
    assert.equal(ev.err, null, `Predict puzzle ${p.id} errored: ${ev.err}`);
    assert.ok(ev.expected.length > 0, `Predict puzzle ${p.id} produced empty output`);
  }
  let pSeen = [];
  const pIds = new Set();
  for (let round = 0; round < 4; round++) {
    const batch = pickPredictBatch({ lang: 'Python', difficulty: 'all', seenIds: pSeen, count: 6 });
    assert.equal(batch.items.length, 6);
    batch.items.forEach((it) => {
      assert.ok(!pIds.has(it.id), `Repeated predict puzzle: ${it.id}`);
      pIds.add(it.id);
    });
    pSeen = batch.nextSeen;
  }
});

// 8. CROSS-LAB CODE DETECTOR
test('Cross-Lab Detector: SQL, HTML/CSS/JSX, AI, Python/JS mismatches across all labs', () => {
  const sqlInTrace = detectCodeTarget('SELECT employee_name FROM employees WHERE salary > 50000;', 'trace', 'Python');
  assert.equal(sqlInTrace?.targetLab, 'sql');

  const htmlInTrace = detectCodeTarget('<!DOCTYPE html><html><body><h1>Hi</h1></body></html>', 'trace', 'Python');
  assert.equal(htmlInTrace?.targetLab, 'frontend');

  const pyInFe = detectCodeTarget('def hello(n):\n    print(n)', 'frontend', 'connected');
  assert.equal(pyInFe?.targetLab, 'trace');

  const aiInTrace = detectCodeTarget(AI_EXAMPLES.lg, 'trace', 'Python');
  assert.equal(aiInTrace?.targetLab, 'ai');

  const jsInPy = detectCodeTarget('const x = 10;\nconsole.log(x);', 'trace', 'Python');
  assert.equal(jsInPy?.targetLab, 'trace');
  assert.equal(jsInPy?.targetSubLang, 'JavaScript');

  const pyInSql = detectCodeTarget('def solve(n):\n    print(n)', 'sql');
  assert.equal(pyInSql?.targetLab, 'trace');

  const dsaName = detectCodeTarget('dijkstra', 'dsa');
  assert.equal(dsaName?.targetLab, 'dsa');
  assert.equal(dsaName?.targetAlgo, 'dijkstra');
});

// 9. MULTILINGUAL EXPLANATIONS
test('Translators: English (Beginner/Technical) & Telugu/Hindi/Tamil/Kannada/Malayalam', () => {
  const st = pyTrace('x = 10\ny = x + 5\nprint(y)').steps[1];
  for (const lang of ['en', 'te', 'hi', 'ta', 'kn', 'ml']) {
    const out = explainStep(st, 'b', lang);
    assert.ok(out && out.length > 5, `Empty explanation for ${lang}`);
  }
  const tech = explainStep(st, 'a', 'en');
  assert.ok(tech.includes('immutable') || tech.includes('Evaluates'));
});

// 10. REACT COMPONENT RENDER SMOKE TESTS (ALL 5 LABS via Vite SSR Loader)
await testAsync('React Components: App + all 5 labs render cleanly via Vite SSR', async () => {
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  try {
    const { default: App } = await vite.ssrLoadModule('/src/App.jsx');
    const { TraceLab } = await vite.ssrLoadModule('/src/components/TraceLab/TraceLab.jsx');
    const { SqlLab } = await vite.ssrLoadModule('/src/components/SqlLab/SqlLab.jsx');
    const { FrontendLab } = await vite.ssrLoadModule('/src/components/FrontendLab/FrontendLab.jsx');
    const { AiLab } = await vite.ssrLoadModule('/src/components/AiLab/AiLab.jsx');
    const { DsaLab } = await vite.ssrLoadModule('/src/components/DsaLab/DsaLab.jsx');

    const appHtml = renderToString(React.createElement(App));
    assert.ok(appHtml.includes('TRACE') && appHtml.includes('LAB'));
    assert.ok(!appHtml.includes('Practice 0/5'), 'Header must not show Practice 0/5 anymore');
    assert.ok(!appHtml.includes('Python-subset tracer'), 'Header must not show Python-subset tracer badge');
    assert.ok(appHtml.includes('# Write any code language or DSA here'), 'TraceLab initial view must show any-language & DSA starter');
    assert.ok(!appHtml.includes('x = x * 2'), 'Initial load must not pre-fill default sample code');
    assert.ok(appHtml.includes('Time') && appHtml.includes('Space'), 'TraceLab should render Time & Space complexity');
    assert.ok(appHtml.includes('Practice') && appHtml.includes('Predict Output'), 'Practice moved into Trace Lab');
    assert.ok(
      appHtml.includes('trace-dvh-grip') && appHtml.includes('dsplit') && appHtml.includes('Full Screen'),
      'TraceLab must include draggable splitters and Full Screen animation/explanation controls'
    );
    assert.ok(appHtml.includes('code-zoom-seg') && appHtml.includes('100%'), 'TraceLab must show left-side live code zoom controls');

    const traceExecHtml = renderToString(
      React.createElement(TraceLab, {
        code: TRACE_SAMPLES['Replace value in place'],
        onChangeCode: () => {},
        traceLang: 'Python',
        onChangeTraceLang: () => {},
        explainLang: 'en',
        aiConfig: { provider: 'gemini', model: 'gemini-2.5-flash' },
        hasKey: false,
        onCrossNavigate: () => {},
        aiTraceTrigger: 0,
        onBadgeChange: () => {},
      })
    );
    assert.ok(
      traceExecHtml.includes('hl-band') && traceExecHtml.includes('exec-ln') && traceExecHtml.includes('trace-exec-line'),
      'TraceLab must highlight the executing code line in both the editor and Animated explanation card'
    );

    const sqlHtml = renderToString(
      React.createElement(SqlLab, {
        query: SQL_EXAMPLES[0][1],
        onChangeQuery: () => {},
        explainLang: 'hi',
        onCrossNavigate: () => {},
        autoRunTick: 0,
      })
    );
    assert.ok(sqlHtml.includes('SQL Lab') && sqlHtml.includes('Animated Clause Pipeline') && sqlHtml.includes('Demo Data for Query'));
    assert.ok(!sqlHtml.includes('Tables (click to inspect'), 'Old tables accordion should be removed');
    assert.ok(!sqlHtml.includes('Everyday Analogy') && !sqlHtml.includes('Input / Trigger'), 'Old heavy cards must not appear in SQL Lab');
    assert.ok(sqlHtml.includes('Demo Data') && sqlHtml.includes('Provide Data'));
    assert.ok(
      sqlHtml.includes('sql-panel-card') && sqlHtml.includes('sql-editor-scroll') && sqlHtml.includes('sql-data-box') && sqlHtml.includes('code-zoom-seg'),
      'SQL Lab must lock panel height, scroll query editor internally, and include code zoom controls'
    );

    const { CodeEditor, computeEnterInsertion, computeAutoCloseEdit } = await vite.ssrLoadModule('/src/components/CodeEditor.jsx');
    const multiHlHtml = renderToString(
      React.createElement(CodeEditor, {
        value: 'SELECT *\nFROM employees\nWHERE salary > 50000;',
        onChange: () => {},
        language: 'sql',
        withGutter: true,
        highlightLines: [2, 3],
        zoom: 1.5,
      })
    );
    assert.ok(multiHlHtml.includes('hl-band') && multiHlHtml.includes('exec-ln'), 'SQL editor must highlight executing line range');
    assert.ok(multiHlHtml.includes('font-size:20px') && multiHlHtml.includes('line-height:33px'), 'CodeEditor must scale font and line height cleanly when zoomed');

    // Auto-close brackets & quotes across all labs
    assert.deepEqual(computeAutoCloseEdit('print', 5, 5, '('), { nextText: 'print()', selStart: 6, selEnd: 6 });
    assert.deepEqual(computeAutoCloseEdit('nums = ', 7, 7, '['), { nextText: 'nums = []', selStart: 8, selEnd: 8 });
    assert.deepEqual(computeAutoCloseEdit('d = ', 4, 4, '{'), { nextText: 'd = {}', selStart: 5, selEnd: 5 });
    assert.deepEqual(computeAutoCloseEdit('s = ', 4, 4, '"'), { nextText: 's = ""', selStart: 5, selEnd: 5 });
    assert.deepEqual(computeAutoCloseEdit('s = ', 4, 4, "'"), { nextText: "s = ''", selStart: 5, selEnd: 5 });
    assert.deepEqual(computeAutoCloseEdit('s = ', 4, 4, '`'), { nextText: 's = ``', selStart: 5, selEnd: 5 });
    assert.deepEqual(computeAutoCloseEdit('hello', 0, 5, '('), { nextText: '(hello)', selStart: 1, selEnd: 6 });
    assert.deepEqual(computeAutoCloseEdit('print(x)', 7, 7, ')'), { nextText: 'print(x)', selStart: 8, selEnd: 8, moveOnly: true });
    assert.deepEqual(computeAutoCloseEdit('print()', 6, 6, 'Backspace'), { nextText: 'print', selStart: 5, selEnd: 5 });
    assert.equal(computeAutoCloseEdit('don', 3, 3, "'"), null);
    assert.equal(computeEnterInsertion('arr = []', 7, 7, 'python').nextText, 'arr = [\n    \n]');

    // Trace Lab auto-indentation + Live Line 2 Animated Visual checks
    const { FlowStage } = await vite.ssrLoadModule('/src/components/TraceLab/FlowStage.jsx');
    const entPyBlock = computeEnterInsertion('for i in range(3):', 18, 18, 'python');
    assert.equal(entPyBlock.nextText, 'for i in range(3):\n    ');
    const entPyPreserve = computeEnterInsertion('if x > 0:\n    a = 1', 19, 19, 'python');
    assert.equal(entPyPreserve.nextText, 'if x > 0:\n    a = 1\n    ');
    const entJsBrace = computeEnterInsertion('function go() {', 15, 15, 'javascript');
    assert.equal(entJsBrace.nextText, 'function go() {\n    ');
    const liveLine2 = explainCodeLive('x = 10\n', 2, 'trace', 'python', 'en');
    assert.equal(liveLine2.line, 2, 'Pressing Enter onto Line 2 must stay on Line 2 in liveExplainer');
    const stepLine1 = pyTrace('x = 10').steps[0];
    const flowHtml = renderToString(
      React.createElement(FlowStage, {
        step: stepLine1,
        stepKey: 0,
        cursorLine: 2,
        cursorCode: '',
        liveInfo: liveLine2,
        followCursor: true,
        isTypingPartial: false,
      })
    ).replace(/<!--[\s\S]*?-->/g, '');
    assert.ok(flowHtml.includes('L2 Live') && flowHtml.includes('Line 2'), 'Animated visual must show Line 2 live indicator');

    const feHtml = renderToString(
      React.createElement(FrontendLab, {
        feState: { mode: 'connected', tab: 'jsx', code: FE_PRESETS.reactCounter },
        onChangeFeState: () => {},
        explainLang: 'en',
        onCrossNavigate: () => {},
        autoRunTick: 0,
      })
    );
    assert.ok(feHtml.includes('Frontend Lab Studio') && feHtml.includes('Animated Render Pipeline'));
    assert.ok(!feHtml.includes('>HTML / CSS / JS</button>'), 'Old plain HTML/CSS/JS toggle must be removed');
    assert.ok(feHtml.includes('React + HTML / CSS / JS') && feHtml.includes('Test Connections'));
    assert.ok(feHtml.includes('index.html') && feHtml.includes('styles.css') && feHtml.includes('app.js') && feHtml.includes('App.jsx'));
    assert.ok(feHtml.includes('Desktop') && feHtml.includes('Tablet') && feHtml.includes('Mobile'));
    assert.ok(feHtml.includes('If you click a button') && feHtml.includes('Animate Lines') && feHtml.includes('Max Explanation'));
    assert.ok(feHtml.includes('code-zoom-seg'), 'Frontend Lab must show left-side code zoom controls');

    const { DomTree } = await vite.ssrLoadModule('/src/components/FrontendLab/DomTree.jsx');
    const domHtml = renderToString(
      React.createElement(DomTree, {
        status: 'ready',
        tree: {
          tag: 'body',
          id: '',
          cls: '',
          zone: 'html',
          kids: [
            { tag: 'div', id: 'root', cls: '', zone: 'mount', kids: [{ tag: 'button', id: 'add-btn', cls: '', zone: 'react', kids: [{ text: 'Add', zone: 'react' }] }] },
          ],
        },
      })
    ).replace(/<!--[\s\S]*?-->/g, '');
    assert.ok(domHtml.includes('React Mount Root') && domHtml.includes('Clickable Button') && domHtml.includes('via App.jsx'));

    const aiHtml = renderToString(
      React.createElement(AiLab, {
        code: AI_EXAMPLES.rag,
        onChangeCode: () => {},
        explainLang: 'en',
        aiConfig: { provider: 'gemini', model: 'gemini-2.5-flash' },
        onChangeAiConfig: () => {},
        hasKey: false,
        onKeyChanged: () => {},
        onCrossNavigate: () => {},
        autoExplainTick: 0,
      })
    );
    assert.ok(aiHtml.includes('AI Code Studio') && aiHtml.includes('Check Your Code') && aiHtml.includes('Animated Code Explanation'));
    assert.ok(aiHtml.includes('Pinned RAG Docs') && aiHtml.includes('Upload Doc / PDF / Excel / Text'));
    assert.ok(aiHtml.includes('Edit') && aiHtml.includes('Execute'));
    assert.ok(!aiHtml.includes('Encrypted API Key Vault'), 'Vault stays inside Check Your Code interface');
    assert.ok(!aiHtml.includes('Practice (10 questions)'), 'Practice must be removed from AI Labs');
    assert.ok(aiHtml.includes('code-zoom-seg'), 'AI Labs must show left-side code zoom controls');

    const { ApiKeyVault } = await vite.ssrLoadModule('/src/components/AiLab/ApiKeyVault.jsx');
    const vaultAskHtml = renderToString(
      React.createElement(ApiKeyVault, {
        aiConfig: { provider: 'gemini', model: 'gemini-2.5-flash' },
        onChangeAiConfig: () => {},
        hasKey: false,
        onKeyChanged: () => {},
        vaultMsg: '',
        isOpen: true,
        onClose: () => {},
        onRetryAi: () => {},
      })
    );
    assert.ok(vaultAskHtml.includes('Encrypted API Key Vault') && vaultAskHtml.includes('gemini-embedding-001'));
    assert.ok(!vaultAskHtml.includes('Test Malformed Frames'), 'Test Malformed Frames must be removed');

    const vaultDoneHtml = renderToString(
      React.createElement(ApiKeyVault, {
        aiConfig: { provider: 'gemini', model: 'gemini-2.5-flash' },
        onChangeAiConfig: () => {},
        hasKey: true,
        onKeyChanged: () => {},
        vaultMsg: '',
        isOpen: true,
        onClose: () => {},
        onRetryAi: () => {},
      })
    );
    assert.ok(vaultDoneHtml.includes('Your API key is encrypted') && vaultDoneHtml.includes('Check Embeddings') && vaultDoneHtml.includes('Fetch All Models'));
    assert.ok(!vaultDoneHtml.includes('Paste your Gemini or OpenRouter API key'));

    const dsaHtml = renderToString(
      React.createElement(DsaLab, {
        explainLang: 'en',
        aiConfig: { provider: 'gemini', model: 'gemini-2.5-flash' },
        onCrossNavigate: () => {},
        selectedAlgoExternal: 'dijkstra',
      })
    );
    assert.ok(dsaHtml.includes('Time') && dsaHtml.includes('Space') && dsaHtml.includes('Animated Visualization'));
    assert.ok(dsaHtml.includes('Complexity Analyzer') && dsaHtml.includes('Use Trace Lab') && dsaHtml.includes('100%'));
    assert.ok(!dsaHtml.includes('Blank IDE') && !dsaHtml.includes('Fullscreen IDE'), 'Blank IDE & Fullscreen IDE removed from DSA Lab');
    assert.ok(!dsaHtml.includes('Complexity analyzer · any language'), 'Complexity analyzer must open only via button modal');
    assert.ok(dsaHtml.includes('code-zoom-seg'), 'DSA Lab must show left-side code zoom controls');

    const blankSqlHtml = renderToString(
      React.createElement(SqlLab, {
        query: SQL_STARTER,
        onChangeQuery: () => {},
        explainLang: 'en',
        onCrossNavigate: () => {},
        autoRunTick: 0,
      })
    );
    assert.ok(blankSqlHtml.includes('-- Write or paste SQL query here') && !blankSqlHtml.includes('Syntax error'));

    const blankFeHtml = renderToString(
      React.createElement(FrontendLab, {
        feState: { mode: 'connected', tab: 'jsx', code: FE_STARTER_CODE },
        onChangeFeState: () => {},
        explainLang: 'en',
        onCrossNavigate: () => {},
        autoRunTick: 0,
      })
    );
    assert.ok(blankFeHtml.includes('// Write React App.jsx code here') && !blankFeHtml.includes('React Task Board'));

    const blankAiHtml = renderToString(
      React.createElement(AiLab, {
        code: AI_STARTER,
        onChangeCode: () => {},
        explainLang: 'en',
        aiConfig: { provider: 'gemini', model: 'gemini-2.5-flash' },
        onChangeAiConfig: () => {},
        hasKey: false,
        onKeyChanged: () => {},
        onCrossNavigate: () => {},
        autoExplainTick: 0,
      })
    );
    assert.ok(blankAiHtml.includes('# Write Python AI, RAG, LangChain, LangGraph codes here') && !blankAiHtml.includes('langchain_text_splitters'));
    assert.equal(TRACE_STARTER('Python'), '# Write any code language or DSA here\n');

    const { CodingPractice } = await vite.ssrLoadModule('/src/components/AiLab/CodingPractice.jsx');
    const practiceHtml = renderToString(
      React.createElement(CodingPractice, { aiConfig: { provider: 'gemini', model: 'gemini-2.5-flash' }, hasKey: false })
    );
    assert.ok(
      practiceHtml.includes('All Sub-topics') && practiceHtml.includes('Climbing Stairs DP') && practiceHtml.includes('All Levels'),
      'CodingPractice must expose structured sub-topics and Easy/Med/Hard levels'
    );

    const { PracticeModal } = await vite.ssrLoadModule('/src/components/TraceLab/PracticeModal.jsx');
    const predictHtml = renderToString(
      React.createElement(PracticeModal, {
        open: true,
        onClose: () => {},
        solved: new Set(),
        onMarkSolved: () => {},
        onWatchCode: () => {},
        defaultLang: 'Python',
      })
    );
    assert.ok(
      predictHtml.includes('More (+6 New)') && predictHtml.includes('Easy') && predictHtml.includes('Hard'),
      'PracticeModal must expose Easy/Medium/Hard filters and non-repeating More button'
    );

    const traceSqlBannerHtml = renderToString(
      React.createElement(TraceLab, {
        code: 'SELECT employee_name FROM employees WHERE salary > 50000;',
        onChangeCode: () => {},
        traceLang: 'Python',
        onChangeTraceLang: () => {},
        explainLang: 'en',
        aiConfig: { provider: 'gemini', model: 'gemini-2.5-flash' },
        hasKey: false,
        onCrossNavigate: () => {},
        aiTraceTrigger: 0,
        onBadgeChange: () => {},
      })
    );
    assert.ok(traceSqlBannerHtml.includes('SQL query detected') && traceSqlBannerHtml.includes('Open &amp; Run in SQL Lab'));
    assert.ok(!traceSqlBannerHtml.includes('SyntaxError'), 'Trace Lab must not show SyntaxError when SQL is pasted');
  } finally {
    await vite.close();
  }
});

console.log(`\nALL ${passed} TEST SUITES PASSED ✔`);
