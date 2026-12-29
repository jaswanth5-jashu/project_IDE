import { useState } from 'react';
import {
  argsPy,
  badge,
  keyHas,
  pickQuestionSet,
  PRACTICE_LANGUAGES,
  PRACTICE_TOPICS,
  RUNL,
  runAiTests,
  runJsTests,
  runPyTests,
  stub,
} from '../../engines/aiEngine.js';
import { hl } from '../../utils/highlight.js';
import { CodeEditor, CodeZoomControls } from '../CodeEditor.jsx';
import { AlertIcon, CheckIcon, CloseIcon, PlayIcon, ShuffleIcon, StepBackIcon, StepForwardIcon } from '../Icons.jsx';

export function CodingPractice({ aiConfig, hasKey, onNeedKey, codeZoom: controlledCodeZoom, onChangeCodeZoom: onControlledCodeZoom }) {
  const [localCodeZoom, setLocalCodeZoom] = useState(1);
  const codeZoom = controlledCodeZoom ?? localCodeZoom;
  const setCodeZoom = onControlledCodeZoom ?? setLocalCodeZoom;
  const [langChoice, setLangChoice] = useState('Python');
  const [customLang, setCustomLang] = useState('');
  const [topic, setTopic] = useState('Mixed');
  const [subtopicChoice, setSubtopicChoice] = useState('');
  const [subtopicKeyword, setSubtopicKeyword] = useState('');
  const [difficulty, setDifficulty] = useState('all'); // 'all' | 'Easy' | 'Medium' | 'Hard'
  const [phase, setPhase] = useState('setup');
  const [questions, setQuestions] = useState([]);
  const [qi, setQi] = useState(0);
  const [repeatWarn, setRepeatWarn] = useState(false);
  const [running, setRunning] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  const effectiveLang = langChoice === '*' ? customLang.trim() || 'Other' : langChoice;
  const activeSubtopic = (subtopicKeyword.trim() || subtopicChoice || '').trim();
  const topicMeta = PRACTICE_TOPICS[topic] || PRACTICE_TOPICS.Mixed;
  const allTopicEntries = Object.entries(PRACTICE_TOPICS).filter(([k]) => k !== 'Mixed');

  const startQuiz = (
    nextTopic = topic,
    nextSub = activeSubtopic,
    nextDiff = difficulty,
    noteText = ''
  ) => {
    let seen = [];
    try {
      seen = JSON.parse(localStorage.getItem('tl_seen') || '[]');
    } catch {}
    const { out, rep, nextSeen } = pickQuestionSet(nextTopic, nextSub, seen, nextDiff, 10);
    try {
      localStorage.setItem('tl_seen', JSON.stringify(nextSeen));
    } catch {}
    setQuestions(
      out.map((q) => ({
        ...q,
        stub: stub(effectiveLang, q),
        code: stub(effectiveLang, q),
        res: null,
      }))
    );
    setRepeatWarn(rep);
    setQi(0);
    setPhase('quiz');
    setStatusNote(noteText);
  };

  const runQuestionTests = async (index, currentList = questions) => {
    const q = currentList[index];
    if (!q.code.trim() || q.code.trim() === q.stub.trim()) {
      const updated = currentList.map((item, idx) => (idx === index ? { ...item, res: { mode: 'empty' } } : item));
      setQuestions(updated);
      return updated;
    }
    let rows;
    let mode;
    if (effectiveLang === 'Python') {
      rows = runPyTests(q.code, q);
      mode = 'run';
    } else if (effectiveLang === 'JavaScript') {
      rows = await runJsTests(q.code, q);
      mode = 'run';
    } else if (hasKey || keyHas()) {
      rows = await runAiTests(q.code, q, effectiveLang, aiConfig.provider, aiConfig.model);
      mode = 'ai';
    } else {
      const updated = currentList.map((item, idx) => (idx === index ? { ...item, res: { mode: 'none' } } : item));
      setQuestions(updated);
      return updated;
    }
    const res = { mode, rows, passed: rows.filter((r) => r.ok).length, total: rows.length };
    const updated = currentList.map((item, idx) => (idx === index ? { ...item, res } : item));
    setQuestions(updated);
    return updated;
  };

  const handleFinish = async () => {
    setRunning(true);
    let working = [...questions];
    for (let i = 0; i < working.length; i++) {
      if (
        !working[i].res &&
        RUNL[effectiveLang] &&
        working[i].code.trim() &&
        working[i].code.trim() !== working[i].stub.trim()
      ) {
        working = await runQuestionTests(i, working);
      }
    }
    setRunning(false);
    setPhase('sheet');
  };

  const clsFor = (q) => {
    const r = q.res;
    if (!r || !r.total) return '';
    return r.passed === r.total ? 'ok' : r.passed ? 'part' : '';
  };

  const currentQ = questions[qi];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="lrow">
        <select
          aria-label="Practice language"
          value={langChoice}
          onChange={(e) => {
            const nextL = e.target.value;
            setLangChoice(nextL);
            const eff = nextL === '*' ? customLang.trim() || 'Other' : nextL;
            if (questions.length) {
              setQuestions((prev) =>
                prev.map((q) => {
                  const nextStub = stub(eff, q);
                  const keepCode = q.code && q.code.trim() !== q.stub.trim();
                  return { ...q, stub: nextStub, code: keepCode ? q.code : nextStub, res: null };
                })
              );
            }
          }}
        >
          {PRACTICE_LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
          <option value="*">Other…</option>
        </select>

        {langChoice === '*' && (
          <input placeholder="language" size={12} value={customLang} onChange={(e) => setCustomLang(e.target.value)} />
        )}

        <select
          aria-label="Topic"
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            setSubtopicChoice('');
          }}
        >
          {Object.entries(PRACTICE_TOPICS).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Sub-topic"
          value={subtopicChoice}
          onChange={(e) => setSubtopicChoice(e.target.value)}
        >
          <option value="">All Sub-topics</option>
          {topic === 'Mixed'
            ? allTopicEntries.map(([tKey, meta]) => (
                <optgroup key={tKey} label={meta.label}>
                  {meta.subtopics.map((st) => (
                    <option key={`${tKey}-${st.value}`} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </optgroup>
              ))
            : topicMeta.subtopics.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
        </select>

        <select
          aria-label="Difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
        >
          <option value="all">All Levels (Easy / Med / Hard)</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>

        <input
          placeholder="custom filter (optional)…"
          size={20}
          value={subtopicKeyword}
          onChange={(e) => setSubtopicKeyword(e.target.value)}
        />

        <button
          className="p"
          onClick={() => startQuiz(topic, activeSubtopic, difficulty, 'Loaded 10 unseen challenges (no repeats).')}
        >
          <PlayIcon size={13} /> Start 10 questions
        </button>
        <button
          onClick={() => {
            try {
              localStorage.removeItem('tl_seen');
            } catch {}
            setStatusNote('history cleared');
          }}
        >
          Reset question history
        </button>
        {statusNote && <span className="badge">{statusNote}</span>}
      </div>

      <div className="card" style={{ padding: 14 }}>
        {phase === 'setup' && (
          <div className="fi">
            <p>
              <b>Practice mode</b>: 50+ sub-topics across Basics, Math, Arrays/Lists, Strings, Searching &amp; Sorting,
              Recursion, Stacks/HashMaps, and DP/Greedy — with Easy, Medium &amp; Hard challenges and zero repeats.
            </p>
            <p className="note">
              Language status: {effectiveLang} · {badge(effectiveLang)}. Python and JavaScript execute directly
              in-browser; other languages use your optional AI key or self-check mode.
            </p>
          </div>
        )}

        {phase === 'quiz' && currentQ && (
          <div className="fi">
            {repeatWarn && (
              <p className="note">
                <AlertIcon size={12} /> Unique parameter variants for this narrow sub-topic cycled — widen the topic/sub-topic or click Reset history.
              </p>
            )}
            <div className="rail" style={{ padding: '0 0 8px' }}>
              {questions.map((x, i) => (
                <button key={i} className={`qc ${clsFor(x)} ${i === qi ? 'cur' : ''}`} onClick={() => setQi(i)}>
                  {i + 1}
                </button>
              ))}
              <span className="sp" />
              <button
                onClick={() => startQuiz(topic, activeSubtopic, difficulty, 'Loaded 10 brand-new unseen programs.')}
                title="Load 10 completely new programs without repeating"
              >
                <ShuffleIcon size={12} /> More (+10 New)
              </button>
            </div>
            <div className="lrow" style={{ marginBottom: 4 }}>
              <span className="note" style={{ marginTop: 0 }}>
                Question {qi + 1} of {questions.length} · {currentQ.cat} · {currentQ.tests.length} test cases ·{' '}
                {effectiveLang} · {badge(effectiveLang)}
              </span>
              <span className={`diff-badge ${String(currentQ.diff || 'Medium').toLowerCase()}`}>
                {currentQ.diff || 'Medium'}
              </span>
              <span className="sp" />
              <CodeZoomControls zoom={codeZoom} onChangeZoom={setCodeZoom} />
            </div>
            <p style={{ fontSize: 15 }}>
              <b>{currentQ.q}</b>
            </p>
            <div className="note">
              Write a function named <code>solve({currentQ.args.join(', ')})</code> that <b>returns</b> the answer:
            </div>
            <pre className="pcode" style={{ margin: '6px 0' }}>
              {currentQ.tests.slice(0, 3).map((T) => `solve(${argsPy(T.a)})  ->  ${T.exp}`).join('\n')}
            </pre>

            <CodeEditor
              value={currentQ.code}
              onChange={(val) =>
                setQuestions((prev) => prev.map((item, idx) => (idx === qi ? { ...item, code: val } : item)))
              }
              language={effectiveLang.toLowerCase()}
              minHeight={170}
              zoom={codeZoom}
              onChangeZoom={setCodeZoom}
            />

            <div className="lrow" style={{ margin: '8px 0' }}>
              <button
                className="p"
                disabled={running}
                onClick={async () => {
                  setRunning(true);
                  try {
                    await runQuestionTests(qi);
                  } catch (e) {
                    onNeedKey && onNeedKey(e);
                  } finally {
                    setRunning(false);
                  }
                }}
              >
                <PlayIcon size={13} /> {running ? 'Running…' : `Run ${currentQ.tests.length} tests`}
              </button>
              <button
                onClick={() =>
                  setQuestions((prev) =>
                    prev.map((item, idx) => (idx === qi ? { ...item, code: item.stub, res: null } : item))
                  )
                }
              >
                Reset code
              </button>
              <button onClick={() => setQi((qi + questions.length - 1) % questions.length)}>
                <StepBackIcon size={13} /> Prev
              </button>
              <button onClick={() => setQi((qi + 1) % questions.length)}>
                Next <StepForwardIcon size={13} />
              </button>
              <button
                onClick={() => startQuiz(topic, activeSubtopic, difficulty, 'Loaded 10 brand-new unseen programs.')}
                title="Load 10 fresh unseen questions"
              >
                <ShuffleIcon size={12} /> More Programs
              </button>
              <span className="sp" />
              <button className="p" onClick={handleFinish}>
                Finish &amp; show marksheet
              </button>
            </div>

            {!currentQ.res && (
              <p className="note">
                Press <b>Run tests</b> to check your code against all {currentQ.tests.length} test cases.
              </p>
            )}
            {currentQ.res && currentQ.res.mode === 'empty' && <p className="err">Write some code first.</p>}
            {currentQ.res && currentQ.res.mode === 'none' && (
              <div className="fi">
                <p className="note">
                  No direct browser runner for <b>{effectiveLang}</b>. Save an API key below for AI judging, or self-check:
                </p>
                <button
                  onClick={() =>
                    setQuestions((prev) =>
                      prev.map((item, idx) => (idx === qi ? { ...item, res: { ...item.res, shown: true } } : item))
                    )
                  }
                >
                  Self-check: show reference &amp; tests
                </button>
                {currentQ.res.shown && (
                  <div className="sw" style={{ marginTop: 8 }}>
                    <b>Reference (Python)</b>
                    <pre dangerouslySetInnerHTML={{ __html: hl(currentQ.py, 'python') }} />
                    <b>First tests</b>
                    <pre>{currentQ.tests.slice(0, 6).map((T) => `solve(${argsPy(T.a)}) -> ${T.exp}`).join('\n')}</pre>
                    <div className="lrow">
                      <button
                        className="p"
                        onClick={() =>
                          setQuestions((prev) =>
                            prev.map((item, idx) =>
                              idx === qi
                                ? {
                                    ...item,
                                    res: {
                                      mode: 'self',
                                      passed: item.tests.length,
                                      total: item.tests.length,
                                      rows: item.tests.map((T) => ({ ...T, got: T.exp, ok: true })),
                                    },
                                  }
                                : item
                            )
                          )
                        }
                      >
                        <CheckIcon size={13} /> Mine behaves the same
                      </button>
                      <button
                        onClick={() =>
                          setQuestions((prev) =>
                            prev.map((item, idx) =>
                              idx === qi
                                ? {
                                    ...item,
                                    res: {
                                      mode: 'self',
                                      passed: 0,
                                      total: item.tests.length,
                                      rows: item.tests.map((T) => ({ ...T, got: '(self-marked)', ok: false })),
                                    },
                                  }
                                : item
                            )
                          )
                        }
                      >
                        <CloseIcon size={13} /> Not yet
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {currentQ.res && currentQ.res.total !== undefined && (
              <div className="fi">
                <p>
                  <b>
                    {currentQ.res.passed}/{currentQ.res.total} tests passed
                  </b>{' '}
                  <span className="note">{currentQ.res.mode === 'ai' ? '· AI-judged' : '· executed here'}</span>
                </p>
                <div>
                  {currentQ.res.rows.map((x, i) => (
                    <span key={i} className={`tc ${x.ok ? 'p' : 'f'}`} title={`test ${i + 1}`}>
                      {i + 1}
                    </span>
                  ))}
                </div>
                {currentQ.res.rows
                  .map((x, i) => ({ ...x, i }))
                  .filter((x) => !x.ok)
                  .slice(0, 4)
                  .map((x) => (
                    <div key={x.i} className="note" style={{ marginTop: 6 }}>
                      <CloseIcon size={11} /> Test {x.i + 1}: <code>solve({argsPy(x.a)})</code> expected{' '}
                      <code>{x.exp}</code>, got <code>{x.got}</code>
                    </div>
                  ))}
                {currentQ.res.passed === currentQ.res.total && (
                  <p style={{ color: 'var(--ac)' }}>
                    <b>
                      <CheckIcon size={13} /> All tests passed!
                    </b>
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {phase === 'sheet' && (
          <div className="fi">
            {(() => {
              let tot = 0;
              const rows = questions.map((q, i) => {
                const r = q.res;
                const ok = r && r.total ? r.passed : 0;
                const m = r && r.total ? +((10 * ok) / q.tests.length).toFixed(1) : 0;
                tot += m;
                return { q, i, r, ok, m };
              });
              const gr = tot >= 90 ? 'A' : tot >= 75 ? 'B' : tot >= 60 ? 'C' : tot >= 40 ? 'D' : 'F';
              return (
                <>
                  <h3 style={{ margin: '0 0 4px' }}>
                    Marksheet · {effectiveLang} · {topic}
                    {activeSubtopic ? ` (${activeSubtopic})` : ''}
                  </h3>
                  <div className="note">{new Date().toLocaleString()}</div>
                  <p style={{ fontSize: 20, margin: '8px 0' }}>
                    <b style={{ color: 'var(--ac)' }}>{tot.toFixed(1)} / 100</b> &nbsp; Grade <b>{gr}</b>
                  </p>
                  <table className="ms">
                    <thead>
                      <tr>
                        <th>Q</th>
                        <th>Level</th>
                        <th>Question</th>
                        <th>Tests</th>
                        <th>Marks</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((x) => (
                        <tr key={x.i}>
                          <td>{x.i + 1}</td>
                          <td>
                            <span className={`diff-badge ${String(x.q.diff || 'Medium').toLowerCase()}`}>
                              {x.q.diff || 'Medium'}
                            </span>
                          </td>
                          <td>
                            {x.q.q.slice(0, 70)}
                            {x.q.q.length > 70 ? '…' : ''}
                          </td>
                          <td>{x.r && x.r.total ? `${x.ok}/${x.q.tests.length}` : '—'}</td>
                          <td>{x.m}/10</td>
                          <td>{x.r && x.r.total ? (x.ok === x.q.tests.length ? 'PASS' : 'FAIL') : 'not run'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="lrow" style={{ marginTop: 12 }}>
                    <button
                      className="p"
                      onClick={() => startQuiz(topic, activeSubtopic, difficulty, 'Loaded 10 brand-new unseen programs.')}
                    >
                      <ShuffleIcon size={13} /> More Programs (+10 Unseen, No Repeats)
                    </button>
                    <button onClick={() => setPhase('quiz')}>Review my answers</button>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
