import { useEffect, useMemo, useRef, useState } from 'react';
import { SQL_EXAMPLES, SQL_SETUP } from '../../data/samples.js';
import { explainCodeLive } from '../../engines/liveExplainer.js';
import { inspectQueryTables, synthesizeDemoForQuery } from '../../engines/sqlDemoSynthesizer.js';
import { parseSql, SqlDB } from '../../engines/sqlEngine.js';
import { translatePhrase, translateSqlStage } from '../../engines/translators.js';
import { detectCodeTarget } from '../../utils/crossLabDetector.js';
import { hl } from '../../utils/highlight.js';
import { TypewriterText } from '../AnimatedExplanation.jsx';
import { CodeEditor, CodeZoomControls } from '../CodeEditor.jsx';
import { CrossLabBanner } from '../CrossLabBanner.jsx';
import {
  AlertIcon,
  CheckIcon,
  DatabaseIcon,
  InfoIcon,
  PauseIcon,
  PlayIcon,
  SparkIcon,
  StepBackIcon,
  StepForwardIcon,
} from '../Icons.jsx';
import { LiveExplainStrip } from '../LiveExplainStrip.jsx';

function renderCell(v) {
  if (v === null || v === undefined) return <i className="nul">NULL</i>;
  return String(v);
}

function SqlTable({ cols, rows, flags, highlightCols }) {
  const hasFlags = Array.isArray(flags) && flags.some(Boolean);
  const hlSet = new Set(Array.isArray(highlightCols) ? highlightCols : []);
  return (
    <div style={{ overflow: 'auto', maxHeight: 360 }}>
      <table className="ms sqtb">
        <thead>
          <tr>
            {hasFlags && <th className="sql-row-th">Trace</th>}
            {cols.map((c, i) => (
              <th key={i} className={hlSet.has(i) ? 'col-active' : ''}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={Math.max(1, cols.length + (hasFlags ? 1 : 0))}>
                <i>no rows</i>
              </td>
            </tr>
          ) : (
            rows.map((r, i) => {
              const fl = flags && flags[i];
              return (
                <tr
                  key={i}
                  className={fl || ''}
                  style={{ animationDelay: `${Math.min(i, 18) * 0.04}s` }}
                >
                  {hasFlags && (
                    <td className="sql-row-status">
                      {fl === 'keep' ? (
                        <span className="sql-tag keep">✓ kept</span>
                      ) : fl === 'drop' ? (
                        <span className="sql-tag drop">✕ drop</span>
                      ) : fl === 'null' ? (
                        <span className="sql-tag null">∅ NULL</span>
                      ) : (
                        '—'
                      )}
                    </td>
                  )}
                  {r.map((val, j) => (
                    <td key={j} className={hlSet.has(j) ? 'col-active' : ''}>
                      {renderCell(val)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

const DEFAULT_CUSTOM_CSV = `id,name,department,score\n1,Aarav,Engineering,94\n2,Diya,Design,88\n3,Kabir,Engineering,79\n4,Meera,Product,91`;

export function SqlLab({
  query,
  onChangeQuery,
  explainLang = 'en',
  onCrossNavigate,
  autoRunTick,
  codeZoom: controlledCodeZoom,
  onChangeCodeZoom: onControlledCodeZoom,
}) {
  const dbRef = useRef(null);
  const [localCodeZoom, setLocalCodeZoom] = useState(1);
  const codeZoom = controlledCodeZoom ?? localCodeZoom;
  const setCodeZoom = onControlledCodeZoom ?? setLocalCodeZoom;
  const [dataMode, setDataMode] = useState('demo');
  const [customTableName, setCustomTableName] = useState('custom_data');
  const [customRaw, setCustomRaw] = useState(DEFAULT_CUSTOM_CSV);
  const [customMsg, setCustomMsg] = useState('');
  const [schemaSummary, setSchemaSummary] = useState('');
  const [autoDemoNote, setAutoDemoNote] = useState('');
  const [isBuildingDemo, setIsBuildingDemo] = useState(false);
  const [dbRevision, setDbRevision] = useState(0);

  const [frames, setFrames] = useState([]);
  const [fi, setFi] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [execLog, setExecLog] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [cursorLine, setCursorLine] = useState(1);
  const timerRef = useRef(null);

  const syncSchemaSummary = () => {
    if (!dbRef.current) return;
    const parts = Object.values(dbRef.current.tables).map(
      (t) => `${t.name}(${t.cols.map((c) => c.n).join(', ')})`
    );
    setSchemaSummary(parts.join(' · '));
    setDbRevision((v) => v + 1);
  };

  const resetDemoDb = (clearFrames = true) => {
    setPlaying(false);
    const db = new SqlDB();
    db.run(SQL_SETUP);
    dbRef.current = db;
    syncSchemaSummary();
    setAutoDemoNote('');
    if (clearFrames) {
      setFrames([]);
      setFi(0);
    }
    setErrorMsg('');
    setExecLog([]);
    setCustomMsg('');
  };

  useEffect(() => {
    resetDemoDb(false);
    try {
      if (parseSql(query).length > 0) runQuery(query);
    } catch {
      // Leave clean prompt state on starter comments
    }
  }, []);

  const loadUserCustomData = () => {
    if (!dbRef.current) resetDemoDb();
    try {
      const res = dbRef.current.loadCustomTable(customTableName, customRaw);
      syncSchemaSummary();
      setCustomMsg(res.message);
      setErrorMsg('');
      if (!query.toLowerCase().includes(customTableName.toLowerCase()) && !/^\s*(create|insert)/i.test(customRaw)) {
        const nextQ = `SELECT *\nFROM ${customTableName};`;
        onChangeQuery(nextQ);
        runQuery(nextQ);
      } else {
        runQuery(query);
      }
    } catch (e) {
      setCustomMsg('Error: ' + (e.message || e));
    }
  };

  const formatAutoDemoMessage = (res) => {
    const parts = [];
    if (res.inspected && res.inspected.length) {
      parts.push(
        res.inspected.map((t) => `${t.table}(${t.cols.join(', ')}) [${t.rows} rows]`).join(' · ')
      );
    } else if (res.createdTables && res.createdTables.length) {
      parts.push(`Tables: ${res.createdTables.join(', ')}`);
    }
    if (res.addedCols && res.addedCols.length) parts.push(`Cols: ${res.addedCols.join(', ')}`);
    return parts.length
      ? `Auto-created query-matched demo data: ${parts.join(' · ')}`
      : '';
  };

  const buildDemoForCurrentQuery = (forceRebuild = true) => {
    if (!dbRef.current) resetDemoDb(false);
    try {
      if (parseSql(query).length === 0) {
        setAutoDemoNote('Write or paste a SQL query first, then click Demo Data for Query.');
        setErrorMsg('');
        return;
      }
    } catch {
      // let runQuery surface real syntax errors below
    }
    const res = synthesizeDemoForQuery(query, dbRef.current, forceRebuild);
    syncSchemaSummary();
    setAutoDemoNote(formatAutoDemoMessage(res) || 'Using query-matched demo tables.');
    runQuery(query, false);
  };

  const runQuery = (sqlToRun = query, allowAutoDemo = true) => {
    setPlaying(false);
    if (!dbRef.current) resetDemoDb(false);
    try {
      try {
        if (parseSql(sqlToRun).length === 0) {
          setFrames([]);
          setExecLog([]);
          setErrorMsg('');
          return;
        }
      } catch {
        // Parse errors are handled cleanly inside dbRef.current.run(sqlToRun)
      }
      let synthesizedMsg = '';
      if (allowAutoDemo && dataMode === 'demo') {
        const preview = inspectQueryTables(sqlToRun, dbRef.current);
        if (preview.missingTables.length > 0 || preview.missingCols.length > 0) {
          const res = synthesizeDemoForQuery(sqlToRun, dbRef.current, false);
          synthesizedMsg = formatAutoDemoMessage(res);
        }
      }
      let r;
      try {
        r = dbRef.current.run(sqlToRun);
        if (synthesizedMsg) {
          setAutoDemoNote(synthesizedMsg);
        } else {
          const afterInspect = inspectQueryTables(sqlToRun, dbRef.current);
          if (!afterInspect.usedTables.some((t) => t.isSynthesized)) {
            setAutoDemoNote('');
          }
        }
      } catch (firstErr) {
        const msg = String((firstErr && firstErr.message) || '');
        if (allowAutoDemo && /(no such table|no such column)/i.test(msg)) {
          const res = synthesizeDemoForQuery(sqlToRun, dbRef.current, false);
          if (res.createdTables.length || res.addedCols.length) {
            setAutoDemoNote(formatAutoDemoMessage(res));
            r = dbRef.current.run(sqlToRun);
          } else {
            throw firstErr;
          }
        } else {
          throw firstErr;
        }
      }
      syncSchemaSummary();
      setErrorMsg('');
      setExecLog(r.log && r.log.length > 1 ? r.log : []);
      if (r.type === 'select') {
        const nextFrames = r.stages.map((s) => {
          const kept = s.flags ? s.flags.filter((x) => x === 'keep').length : null;
          const drop = s.flags ? s.flags.filter((x) => x === 'drop').length : 0;
          const nul = s.flags ? s.flags.filter((x) => x === 'null').length : 0;
          return {
            t: s.scope && s.scope.startsWith('CTE: ')
              ? `${s.scope.replace('CTE: ', '')}: ${s.name.split(' ')[0]}`
              : s.name.split(' ').slice(0, 2).join(' '),
            stageKey: s.stageKey || s.name,
            name: s.name,
            scope: s.scope || 'Query',
            rawDesc: s.desc,
            meta: s.meta || null,
            lines: s.lines || null,
            highlightCols: s.highlightCols || null,
            cols: s.cols,
            rows: s.rows,
            flags: s.flags,
            kept,
            drop,
            nul,
            total: s.total,
          };
        });
        nextFrames.push({
          t: 'RESULT',
          stageKey: 'RESULT',
          name: `Result · ${r.message}`,
          scope: 'Final Output',
          lines: null,
          highlightCols: null,
          rawDesc: `Final result: ${r.message}. Clause order: WITH -> FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> WINDOW -> SELECT -> DISTINCT -> ORDER BY -> LIMIT.`,
          cols: r.cols,
          rows: r.rows.slice(0, 100),
          total: r.rows.length,
        });
        setFrames(nextFrames);
      } else {
        const tblObj = r.table && dbRef.current.tables[r.table.toLowerCase()];
        setFrames([
          {
            t: r.type === 'ddl' ? 'Schema' : 'Changed',
            stageKey: r.type === 'ddl' ? 'SCHEMA' : 'CHANGED',
            name: r.message,
            scope: 'Statement',
            rawDesc: r.message,
            cols: tblObj ? tblObj.cols.map((c) => c.n) : [],
            rows: tblObj ? tblObj.rows.slice(0, 40) : [],
            total: tblObj ? tblObj.rows.length : 0,
            isSuccess: true,
          },
        ]);
      }
      setFi(0);
    } catch (e) {
      syncSchemaSummary();
      setFrames([]);
      setExecLog([]);
      setErrorMsg(e.message || String(e));
    }
  };

  useEffect(() => {
    if (autoRunTick > 0) runQuery(query);
  }, [autoRunTick]);

  // Automatically analyze pasted queries and generate matching demo tables & columns in Demo mode
  useEffect(() => {
    if (dataMode !== 'demo' || !dbRef.current) return undefined;
    const inspect = inspectQueryTables(query, dbRef.current);
    if (!Object.keys(inspect.specs).length) return undefined;
    if (inspect.missingTables.length === 0 && inspect.missingCols.length === 0) return undefined;

    setIsBuildingDemo(true);
    const tId = setTimeout(() => {
      try {
        const res = synthesizeDemoForQuery(query, dbRef.current, false);
        syncSchemaSummary();
        const note = formatAutoDemoMessage(res);
        if (note) setAutoDemoNote(note);
        runQuery(query, false);
      } finally {
        setIsBuildingDemo(false);
      }
    }, 650);
    return () => {
      clearTimeout(tId);
      setIsBuildingDemo(false);
    };
  }, [query, dataMode]);

  useEffect(() => {
    clearInterval(timerRef.current);
    if (!playing || !frames.length) return;
    timerRef.current = setInterval(() => {
      setFi((cur) => {
        if (cur >= frames.length - 1) {
          setPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, 3200);
    return () => clearInterval(timerRef.current);
  }, [playing, frames]);

  const suggestion = useMemo(() => detectCodeTarget(query, 'sql'), [query]);
  const liveInfo = useMemo(
    () => explainCodeLive(query, cursorLine, 'sql', 'sql', explainLang),
    [query, cursorLine, explainLang]
  );

  const queryDemoInspection = useMemo(
    () => inspectQueryTables(query, dbRef.current),
    [query, dbRevision]
  );

  const safeFi = frames.length ? Math.min(fi, frames.length - 1) : 0;
  const currentFrame = frames[safeFi] || null;
  const queryLines = useMemo(() => String(query || '').split('\n'), [query]);
  const executingLineRange = currentFrame && currentFrame.lines ? currentFrame.lines : null;
  const executingCodeSnippet = useMemo(() => {
    if (!executingLineRange) return '';
    const [sLn, eLn] = executingLineRange;
    return queryLines
      .slice(Math.max(0, sLn - 1), Math.min(queryLines.length, eLn))
      .slice(0, 4)
      .map((ln) => ln.trimEnd())
      .join('\n');
  }, [executingLineRange, queryLines]);

  const currentNarrative = useMemo(() => {
    if (!currentFrame) return '';
    if (currentFrame.isSuccess) return translatePhrase(currentFrame.rawDesc || '', explainLang);
    if (explainLang === 'en') {
      return currentFrame.rawDesc || '';
    }
    return translateSqlStage(
      currentFrame.stageKey || currentFrame.name,
      currentFrame.rawDesc || '',
      currentFrame.kept,
      currentFrame.drop,
      currentFrame.total,
      explainLang
    );
  }, [currentFrame, explainLang]);

  return (
    <section className="sql-lab">
      <div className="lrow">
        <b>
          <DatabaseIcon size={15} /> SQL Lab
        </b>
        <span className="note" style={{ marginTop: 0 }}>
          explain queries step-by-step on demo data or your own dataset
        </span>
        <span className="sp" />
        <select
          value=""
          onChange={(e) => {
            const idx = e.target.value;
            if (idx === '') return;
            const sql = SQL_EXAMPLES[+idx][1];
            onChangeQuery(sql);
            runQuery(sql);
          }}
        >
          <option value="">Load an example query…</option>
          {SQL_EXAMPLES.map(([label], i) => (
            <option key={i} value={i}>
              {label}
            </option>
          ))}
        </select>
        <button className="p" onClick={() => runQuery(query)}>
          <PlayIcon size={13} /> Explain &amp; Run (Ctrl+Enter)
        </button>
        <button onClick={() => buildDemoForCurrentQuery(true)} title="Generate matching demo tables for whatever SQL query you pasted">
          <SparkIcon size={13} /> Demo Data for Query
        </button>
        <button onClick={() => resetDemoDb(false)}>Reset demo data</button>
      </div>

      {suggestion && (
        <CrossLabBanner suggestion={suggestion} onAction={(s) => onCrossNavigate(s, query)} />
      )}

      <div className="sqg">
        <div className="card sql-panel-card">
          <div className="ch">
            Query Editor
            <span className="sp" />
            <CodeZoomControls zoom={codeZoom} onChangeZoom={setCodeZoom} />
            <div className="fe-mode-seg">
              <button className={dataMode === 'demo' ? 'active' : ''} onClick={() => setDataMode('demo')}>
                Demo Data
              </button>
              <button className={dataMode === 'custom' ? 'active' : ''} onClick={() => setDataMode('custom')}>
                Provide Data
              </button>
            </div>
          </div>

          <div className="sql-editor-scroll">
            <CodeEditor
              value={query}
              onChange={onChangeQuery}
              onCursorLineChange={setCursorLine}
              language="sql"
              withGutter
              activeLine={executingLineRange ? executingLineRange[0] : cursorLine}
              highlightLines={executingLineRange}
              minHeight={180}
              onCtrlEnter={() => runQuery(query)}
              zoom={codeZoom}
              onChangeZoom={setCodeZoom}
            />
          </div>

          <LiveExplainStrip liveInfo={liveInfo} />

          {dataMode === 'demo' ? (
            <div className="sql-data-box">
              {isBuildingDemo && (
                <div className="sql-demo-building">
                  <SparkIcon size={12} /> Analyzing your SQL query and generating matching demo columns &amp; rows...
                </div>
              )}
              {autoDemoNote && (
                <div className="sql-auto-note">{autoDemoNote}</div>
              )}
              <div className="note" style={{ marginTop: 0 }}>
                <b>Active tables:</b> {schemaSummary}
              </div>
              {queryDemoInspection.usedTables.length > 0 && (
                <div className="sql-demo-preview">
                  <div className="sql-demo-title">
                    Demo tables matched to this query ({queryDemoInspection.usedTables.length})
                  </div>
                  {queryDemoInspection.usedTables.map((t) => (
                    <details key={t.name} className="sqd" open={t.isSynthesized}>
                      <summary>
                        <b>{t.name}</b> · {t.rows.length} row(s) ({t.cols.join(', ')})
                        {t.isSynthesized && (
                          <span className="sql-synth-pill">
                            <SparkIcon size={10} /> Auto-generated
                          </span>
                        )}
                      </summary>
                      <div style={{ marginTop: 6 }}>
                        <SqlTable cols={t.cols} rows={t.rows.slice(0, 6)} />
                      </div>
                    </details>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="sql-data-box">
              <div className="lrow">
                <label style={{ fontSize: 12 }}>Table name:</label>
                <input
                  value={customTableName}
                  onChange={(e) => setCustomTableName(e.target.value)}
                  size={16}
                />
                <button className="p" onClick={loadUserCustomData}>
                  Load My Data &amp; Query
                </button>
              </div>
              <textarea
                value={customRaw}
                onChange={(e) => setCustomRaw(e.target.value)}
                spellCheck={false}
                placeholder="Paste CSV (with header), JSON array of objects, or CREATE TABLE + INSERT SQL..."
                style={{
                  width: '100%',
                  minHeight: 110,
                  background: 'var(--eb)',
                  color: 'var(--vr)',
                  border: '1px solid var(--ln)',
                  borderRadius: 8,
                  padding: 8,
                  font: '12px/1.5 ui-monospace, Consolas, monospace',
                  resize: 'vertical',
                }}
              />
              {customMsg && <div className="note" style={{ marginTop: 0, color: 'var(--ac)' }}>{customMsg}</div>}
            </div>
          )}
        </div>

        <div className="card sql-panel-card">
          <div className="ch">
            Animated Clause Pipeline
            <span className="sp" />
            {executingLineRange && (
              <span className="badge" style={{ marginRight: 6 }}>
                {executingLineRange[0] === executingLineRange[1]
                  ? `Line ${executingLineRange[0]}`
                  : `Lines ${executingLineRange[0]}–${executingLineRange[1]}`}
              </span>
            )}
            <span>{frames.length ? `step ${safeFi + 1} of ${frames.length}` : ''}</span>
          </div>

          <div className="sql-step-flow">
            {frames.map((s, i) => (
              <button
                key={i}
                className={`sql-step-pill ${i < safeFi ? 'done' : i === safeFi ? 'act' : ''}`}
                onClick={() => {
                  setPlaying(false);
                  setFi(i);
                }}
              >
                <span className="sql-step-num">{i < safeFi ? <CheckIcon size={10} /> : i + 1}</span>
                <span>{s.t}</span>
              </button>
            ))}
          </div>

          <div style={{ padding: 12, minHeight: 280, flex: 1, overflow: 'auto' }}>
            {execLog.length > 0 && (
              <div className="sql-log-list">
                {execLog.map((item, i) => (
                  <div key={i} className="sql-log-item">
                    Statement {i + 1}: {item}
                  </div>
                ))}
              </div>
            )}

            {errorMsg && (
              <div className="fi">
                <p className="err">
                  <AlertIcon size={14} /> <b>{errorMsg}</b>
                </p>
                <details style={{ marginTop: 8 }}>
                  <summary className="note" style={{ cursor: 'pointer' }}>
                    Supported SQL syntax reference
                  </summary>
                  <p className="note">
                    SELECT with JOIN (INNER/LEFT/RIGHT/FULL/CROSS), WHERE, GROUP BY, HAVING, ORDER BY, LIMIT, TOP, DISTINCT, CASE, LIKE, IN (including tuple IN), BETWEEN, EXISTS, subqueries, WITH (CTE), UNION [ALL], Window functions (ROW_NUMBER, RANK, DENSE_RANK, NTILE, LAG, LEAD, FIRST_VALUE, LAST_VALUE, SUM/AVG/COUNT/MIN/MAX OVER); INSERT, UPDATE, DELETE, CREATE TABLE, DROP TABLE.
                  </p>
                </details>
              </div>
            )}

            {!errorMsg && !currentFrame && (
              <p className="note">
                Write a SQL query on the left and press <b>Explain &amp; Run (Ctrl+Enter)</b> to watch each clause animate step by step.
              </p>
            )}

            {!errorMsg && currentFrame && (
              <div key={`sql-fr-${safeFi}`} className="sql-table-stage fi">
                <div className="sql-table-banner">
                  <div className="sql-stage-head" style={{ marginBottom: 6 }}>
                    {currentFrame.scope && <span className="badge">{currentFrame.scope}</span>}
                    <span className="badge cy">{currentFrame.name}</span>
                    {executingLineRange && (
                      <span className="sql-line-badge">
                        Executing {executingLineRange[0] === executingLineRange[1]
                          ? `L${executingLineRange[0]}`
                          : `L${executingLineRange[0]}–L${executingLineRange[1]}`}
                      </span>
                    )}
                    <span className="sp" />
                    {currentFrame.kept !== null && currentFrame.kept !== undefined ? (
                      <span className="badge">
                        {currentFrame.kept} kept{currentFrame.nul ? ` · ${currentFrame.nul} NULL` : ''} · {currentFrame.drop} dropped
                      </span>
                    ) : (
                      <span className="badge">{currentFrame.total} row(s)</span>
                    )}
                  </div>

                  {executingCodeSnippet && (
                    <pre
                      className="sql-exec-code"
                      dangerouslySetInnerHTML={{ __html: hl(executingCodeSnippet, 'sql') }}
                    />
                  )}

                  <div className="sql-on-table-msg">
                    <InfoIcon size={15} />
                    <span>
                      <TypewriterText text={currentNarrative} />
                    </span>
                  </div>
                </div>

                {currentFrame.cols && currentFrame.cols.length > 0 && (
                  <SqlTable
                    cols={currentFrame.cols}
                    rows={currentFrame.rows}
                    flags={currentFrame.flags}
                    highlightCols={currentFrame.highlightCols}
                  />
                )}
              </div>
            )}
          </div>

          <div className="ctl">
            <button onClick={() => { setPlaying(false); setFi((c) => Math.max(0, c - 1)); }}>
              <StepBackIcon size={13} /> Back
            </button>
            <button
              className="p"
              onClick={() => {
                if (!frames.length) return;
                if (playing) setPlaying(false);
                else {
                  if (safeFi >= frames.length - 1) setFi(0);
                  setPlaying(true);
                }
              }}
            >
              {playing ? <><PauseIcon size={13} /> Pause</> : <><PlayIcon size={13} /> Play</>}
            </button>
            <button onClick={() => { setPlaying(false); setFi((c) => Math.min(frames.length - 1, c + 1)); }}>
              Next <StepForwardIcon size={13} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
