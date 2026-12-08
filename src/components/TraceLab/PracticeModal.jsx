import { useEffect, useState } from 'react';
import { pickPredictBatch } from '../../engines/predictBank.js';
import { hl } from '../../utils/highlight.js';
import { CheckIcon, PlayIcon, ShuffleIcon } from '../Icons.jsx';

const SEEN_STORAGE_KEY = 'tl_predict_seen';

function loadPredictSeen() {
  try {
    const arr = JSON.parse(localStorage.getItem(SEEN_STORAGE_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function PracticeModal(props) {
  if (!props.open) return null;
  return <PracticeModalContent {...props} />;
}

function PracticeModalContent({
  onClose,
  solved,
  onMarkSolved,
  onWatchCode,
  defaultLang = 'Python',
}) {
  const initialLang = defaultLang === 'JavaScript' ? 'JavaScript' : 'Python';
  const [lang, setLang] = useState(initialLang);
  const [difficulty, setDifficulty] = useState('all'); // 'all' | 'Easy' | 'Medium' | 'Hard'
  const [initialPick] = useState(() =>
    pickPredictBatch({
      lang: initialLang,
      difficulty: 'all',
      seenIds: loadPredictSeen(),
      count: 6,
    })
  );
  const [items, setItems] = useState(initialPick.items);
  const [inputs, setInputs] = useState({});
  const [feedback, setFeedback] = useState({});
  const [seenCount, setSeenCount] = useState(initialPick.nextSeen.length);
  const [statusNote, setStatusNote] = useState(
    initialPick.items.length
      ? `Loaded ${initialPick.items.length} unseen Easy / Medium / Hard programs (no repeats).`
      : ''
  );

  useEffect(() => {
    try {
      localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(initialPick.nextSeen));
    } catch {}
  }, [initialPick]);

  const loadBatch = (nextLang = lang, nextDiff = difficulty, resetHistory = false) => {
    const currentSeen = resetHistory ? [] : loadPredictSeen();
    if (resetHistory) {
      try { localStorage.removeItem(SEEN_STORAGE_KEY); } catch {}
    }
    const { items: nextItems, nextSeen } = pickPredictBatch({
      lang: nextLang,
      difficulty: nextDiff,
      seenIds: currentSeen,
      count: 6,
    });
    try { localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(nextSeen)); } catch {}
    setItems(nextItems);
    setInputs({});
    setFeedback({});
    setSeenCount(nextSeen.length);
    setStatusNote(
      resetHistory
        ? 'History reset — serving fresh puzzles.'
        : nextItems.length
          ? `Loaded ${nextItems.length} unseen ${nextDiff === 'all' ? 'Easy / Medium / Hard' : nextDiff} programs (no repeats).`
          : 'No puzzles available.'
    );
  };

  const checkAnswer = (item) => {
    const actual = String(inputs[item.id] || '').trim();
    const expected = String(item.expected || '').trim();
    if (actual === expected) {
      onMarkSolved(item.id);
      setFeedback((f) => ({ ...f, [item.id]: { ok: true, msg: 'Correct!' } }));
    } else {
      setFeedback((f) => ({
        ...f,
        [item.id]: { ok: false, msg: 'Not yet. Try "Watch it run" to step through it.' },
      }));
    }
  };

  const diffClass = (d) => String(d || 'Medium').toLowerCase();

  return (
    <div className="pr-modal" role="dialog" aria-modal="true" aria-label="Predict the output challenges">
      <div className="pbox">
        <div className="ch">
          Predict Output · {solved.size} solved · {seenCount} seen
          <span className="sp" />
          <div className="fe-mode-seg">
            {['Python', 'JavaScript'].map((l) => (
              <button
                key={l}
                className={lang === l ? 'active' : ''}
                onClick={() => {
                  setLang(l);
                  loadBatch(l, difficulty, false);
                }}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="fe-mode-seg">
            {[
              ['all', 'All Levels'],
              ['Easy', 'Easy'],
              ['Medium', 'Medium'],
              ['Hard', 'Hard'],
            ].map(([val, label]) => (
              <button
                key={val}
                className={difficulty === val ? 'active' : ''}
                onClick={() => {
                  setDifficulty(val);
                  loadBatch(lang, val, false);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            className="p"
            onClick={() => loadBatch(lang, difficulty, false)}
            title="Load 6 brand-new unseen programs with zero repeats"
          >
            <ShuffleIcon size={12} /> More (+6 New)
          </button>
          <button onClick={() => loadBatch(lang, difficulty, true)} title="Clear seen puzzle history">
            Reset History
          </button>
          <button onClick={onClose}>Close</button>
        </div>

        {statusNote && (
          <div className="note" style={{ padding: '6px 12px', borderBottom: '1px solid var(--ln)', marginTop: 0 }}>
            {statusNote}
          </div>
        )}

        <div>
          {items.map((item, i) => {
            const fb = feedback[item.id];
            const isSolved = solved.has(item.id);
            return (
              <div key={item.id} className="pc">
                <div className="lrow" style={{ marginBottom: 6 }}>
                  <b>
                    #{i + 1} · {item.topic}
                  </b>
                  <span className={`diff-badge ${diffClass(item.diff)}`}>{item.diff}</span>
                  <span className="badge">{item.lang}</span>
                  {item.isGenerated && <span className="badge cy">Fresh Variant</span>}
                  {isSolved && (
                    <span className="badge" style={{ borderColor: 'var(--ac)', color: 'var(--ac)' }}>
                      <CheckIcon size={11} /> Solved
                    </span>
                  )}
                </div>
                <pre
                  className="pr-code"
                  dangerouslySetInnerHTML={{
                    __html: hl(item.code, item.lang.toLowerCase()),
                  }}
                />
                <div className="lrow">
                  <input
                    value={inputs[item.id] || ''}
                    placeholder="Type exact output"
                    onChange={(e) => setInputs((p) => ({ ...p, [item.id]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') checkAnswer(item);
                    }}
                  />
                  <button className="p" onClick={() => checkAnswer(item)}>
                    Check
                  </button>
                  <button
                    onClick={() => {
                      onWatchCode(item.code, item.lang);
                      onClose();
                    }}
                  >
                    <PlayIcon size={12} /> Watch it run
                  </button>
                  {fb && <span className={`pm ${fb.ok ? 'ok' : 'no'}`}>{fb.msg}</span>}
                </div>
              </div>
            );
          })}
        </div>

        <div className="lrow" style={{ padding: '10px 12px' }}>
          <button className="p" onClick={() => loadBatch(lang, difficulty, false)}>
            <ShuffleIcon size={13} /> More Programs (+6 Unseen, No Repeats)
          </button>
          <span className="note" style={{ marginTop: 0 }}>
            Verified by real browser step execution. Click More anytime for fresh Easy, Medium &amp; Hard challenges.
          </span>
        </div>
      </div>
    </div>
  );
}
