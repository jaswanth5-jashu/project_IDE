import { useEffect, useRef } from 'react';
import { hl } from '../utils/highlight.js';
import { ZoomInIcon, ZoomOutIcon } from './Icons.jsx';

export function clampCodeZoom(z) {
  return Math.min(1.8, Math.max(0.7, Number((+z || 1).toFixed(2))));
}

export function CodeZoomControls({ zoom = 1, onChangeZoom }) {
  if (!onChangeZoom) return null;
  const safe = clampCodeZoom(zoom);
  return (
    <div className="code-zoom-seg" role="group" aria-label="Code editor zoom">
      <button
        type="button"
        onClick={() => onChangeZoom(clampCodeZoom(safe - 0.1))}
        title="Zoom out code"
        aria-label="Zoom out code"
      >
        <ZoomOutIcon size={12} />
      </button>
      <button
        type="button"
        className="code-zoom-pct"
        onClick={() => onChangeZoom(1)}
        title="Reset code zoom to 100%"
      >
        {Math.round(safe * 100)}%
      </button>
      <button
        type="button"
        onClick={() => onChangeZoom(clampCodeZoom(safe + 0.1))}
        title="Zoom in code"
        aria-label="Zoom in code"
      >
        <ZoomInIcon size={12} />
      </button>
    </div>
  );
}

const AUTO_PAIRS = {
  '(': ')',
  '[': ']',
  '{': '}',
  '"': '"',
  "'": "'",
  '`': '`',
};
const CLOSE_CHARS = new Set(Object.values(AUTO_PAIRS));

export function computeAutoCloseEdit(text, start, end, key) {
  const src = String(text || '');
  if (key === 'Backspace') {
    if (start === end && start > 0 && start < src.length) {
      const prevCh = src[start - 1];
      const nextCh = src[start];
      if (AUTO_PAIRS[prevCh] === nextCh) {
        return {
          nextText: src.slice(0, start - 1) + src.slice(start + 1),
          selStart: start - 1,
          selEnd: start - 1,
        };
      }
    }
    return null;
  }

  if (start === end && CLOSE_CHARS.has(key) && src[start] === key) {
    return { nextText: src, selStart: start + 1, selEnd: start + 1, moveOnly: true };
  }

  if (Object.prototype.hasOwnProperty.call(AUTO_PAIRS, key)) {
    const closeCh = AUTO_PAIRS[key];
    if (start !== end) {
      return {
        nextText: src.slice(0, start) + key + src.slice(start, end) + closeCh + src.slice(end),
        selStart: start + 1,
        selEnd: end + 1,
      };
    }
    const prev = start > 0 ? src[start - 1] : '';
    const next = start < src.length ? src[start] : '';
    if (key === "'" || key === '"' || key === '`') {
      if (/[A-Za-z0-9_\\]/.test(prev) || /[A-Za-z0-9_]/.test(next)) return null;
    } else if (/[A-Za-z0-9_]/.test(next)) {
      return null;
    }
    return {
      nextText: src.slice(0, start) + key + closeCh + src.slice(end),
      selStart: start + 1,
      selEnd: start + 1,
    };
  }

  return null;
}

export function computeEnterInsertion(text, start, end, language = 'python') {
  const before = String(text || '').slice(0, start);
  const after = String(text || '').slice(end);
  const lastNl = before.lastIndexOf('\n');
  const currentLineBefore = before.slice(lastNl + 1);
  const baseIndent = (currentLineBefore.match(/^[ \t]*/) || [''])[0];
  const trimmedRight = currentLineBefore.trimEnd();
  const afterTrimmed = after.trimStart();
  const isPyLike = language === 'python';
  const opensBlock = isPyLike ? trimmedRight.endsWith(':') : trimmedRight.endsWith('{');
  const closesPairRightAfter =
    (trimmedRight.endsWith('{') && afterTrimmed.startsWith('}')) ||
    (trimmedRight.endsWith('(') && afterTrimmed.startsWith(')')) ||
    (trimmedRight.endsWith('[') && afterTrimmed.startsWith(']'));
  const dedentAfterPy =
    isPyLike &&
    /^(return\b|break\b|continue\b|pass\b|raise\b)/.test(trimmedRight.trim()) &&
    baseIndent.length >= 4;

  if (closesPairRightAfter) {
    const insert = `\n${baseIndent}    \n${baseIndent}`;
    const caret = start + 1 + baseIndent.length + 4;
    return { nextText: before + insert + after, caret };
  }

  const nextIndent = opensBlock
    ? baseIndent + '    '
    : dedentAfterPy
      ? baseIndent.slice(0, baseIndent.length - 4)
      : baseIndent;
  const insert = '\n' + nextIndent;
  return { nextText: before + insert + after, caret: start + insert.length };
}

export function CodeEditor({
  value,
  onChange,
  language = 'python',
  breakpoints,
  onToggleBreakpoint,
  activeLine,
  highlightLines = null,
  withGutter = false,
  minHeight = 200,
  placeholder = '',
  onCtrlEnter,
  onCursorLineChange,
  zoom = 1,
  onChangeZoom,
}) {
  const preRef = useRef(null);
  const gutRef = useRef(null);
  const hlRef = useRef(null);
  const taRef = useRef(null);

  const safeZoom = clampCodeZoom(zoom);
  const fontSizePx = Math.round(13 * safeZoom);
  const lineHeightPx = Math.round(22 * safeZoom);

  const lines = String(value || '').split('\n');
  const highlightedHtml = hl(value, language) + '\n';

  const bandStart = highlightLines && Array.isArray(highlightLines) ? Math.max(1, highlightLines[0]) : null;
  const bandEnd = bandStart ? Math.max(bandStart, highlightLines[1] || bandStart) : null;

  const syncVisualScroll = (ta) => {
    if (!ta) return;
    if (preRef.current) preRef.current.style.transform = `translate(${-ta.scrollLeft}px, ${-ta.scrollTop}px)`;
    if (hlRef.current) hlRef.current.style.transform = `translateY(${-ta.scrollTop}px)`;
    if (gutRef.current) gutRef.current.scrollTop = ta.scrollTop;
  };

  useEffect(() => {
    if (!withGutter || !bandStart || !taRef.current) return;
    const ta = taRef.current;
    const targetY = Math.max(0, (bandStart - 1) * lineHeightPx - Math.floor(ta.clientHeight * 0.25));
    if (ta.scrollTop > (bandStart - 1) * lineHeightPx || ta.scrollTop + ta.clientHeight < bandEnd * lineHeightPx + 12) {
      ta.scrollTop = targetY;
    }
    syncVisualScroll(ta);
  }, [withGutter, bandStart, bandEnd, lineHeightPx]);

  const emitCursorLine = (ta, explicitText, explicitPos) => {
    if (!onCursorLineChange) return;
    const text = explicitText !== undefined ? explicitText : String((ta && ta.value) || '');
    const pos = explicitPos !== undefined ? explicitPos : (ta && ta.selectionStart) || 0;
    const lineNum = text.slice(0, pos).split('\n').length;
    onCursorLineChange(lineNum);
  };

  const syncScroll = (e) => {
    syncVisualScroll(e.target);
  };

  const applyEditAndCaret = (nextText, caretStart, caretEnd = caretStart, moveOnly = false) => {
    if (!moveOnly) onChange(nextText);
    emitCursorLine(null, nextText, caretStart);
    requestAnimationFrame(() => {
      if (taRef.current) {
        taRef.current.selectionStart = caretStart;
        taRef.current.selectionEnd = caretEnd;
        emitCursorLine(taRef.current);
      }
    });
  };

  const handleKeyDown = (e) => {
    if (onCtrlEnter && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onCtrlEnter();
      return;
    }

    const ta = e.target;
    const text = String(value || '');
    const start = ta.selectionStart ?? text.length;
    const end = ta.selectionEnd ?? start;

    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        const lineStart = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
        const linePrefix = text.slice(lineStart, start);
        const removeCount = Math.min(4, (linePrefix.match(/^[ ]+/) || [''])[0].length);
        if (removeCount > 0) {
          const next = text.slice(0, lineStart) + text.slice(lineStart + removeCount);
          applyEditAndCaret(next, Math.max(lineStart, start - removeCount));
        }
        return;
      }
      const next = text.slice(0, start) + '    ' + text.slice(end);
      applyEditAndCaret(next, start + 4);
      return;
    }

    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const { nextText, caret } = computeEnterInsertion(text, start, end, language);
      applyEditAndCaret(nextText, caret);
      return;
    }

    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const auto = computeAutoCloseEdit(text, start, end, e.key);
      if (auto) {
        e.preventDefault();
        applyEditAndCaret(auto.nextText, auto.selStart, auto.selEnd, Boolean(auto.moveOnly));
      }
    }
  };

  const handleWheelZoom = (e) => {
    if (onChangeZoom && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      onChangeZoom(clampCodeZoom(safeZoom + (e.deltaY < 0 ? 0.1 : -0.1)));
    }
  };

  if (withGutter) {
    const scrollTop = taRef.current ? taRef.current.scrollTop : 0;
    const hlTop = 10 + ((activeLine || 1) - 1) * lineHeightPx;
    const bandTop = bandStart ? 10 + (bandStart - 1) * lineHeightPx : 0;
    const bandHeight = bandStart ? (bandEnd - bandStart + 1) * lineHeightPx : 0;
    return (
      <div
        className="ed"
        style={{ minHeight, fontSize: `${fontSizePx}px`, lineHeight: `${lineHeightPx}px` }}
        onWheel={handleWheelZoom}
      >
        <div className="gut" ref={gutRef}>
          {lines.map((_, i) => {
            const ln = i + 1;
            const hasBp = breakpoints && breakpoints.has(ln);
            const inExecBand = bandStart && ln >= bandStart && ln <= bandEnd;
            const isCurLine = !inExecBand && activeLine === ln;
            return (
              <div
                key={ln}
                style={{ height: `${lineHeightPx}px` }}
                className={`${hasBp ? 'bp ' : ''}${inExecBand ? 'exec-ln' : isCurLine ? 'cur-ln' : ''}`}
                onClick={() => onToggleBreakpoint && onToggleBreakpoint(ln)}
              >
                {ln}
              </div>
            );
          })}
        </div>
        <div className="ed-body">
          {bandStart ? (
            <div
              ref={hlRef}
              className="hl hl-band"
              style={{
                top: `${bandTop}px`,
                height: `${bandHeight}px`,
                transform: `translateY(${-scrollTop}px)`,
              }}
            />
          ) : activeLine ? (
            <div
              ref={hlRef}
              className="hl"
              style={{
                top: `${hlTop}px`,
                height: `${lineHeightPx}px`,
                transform: `translateY(${-scrollTop}px)`,
              }}
            />
          ) : null}
          <pre className="epre" aria-hidden="true">
            <div ref={preRef} dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
          </pre>
          <textarea
            ref={taRef}
            value={value}
            spellCheck={false}
            placeholder={placeholder}
            onChange={(e) => {
              onChange(e.target.value);
              emitCursorLine(e.target);
            }}
            onClick={(e) => emitCursorLine(e.target)}
            onKeyUp={(e) => emitCursorLine(e.target)}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="hlw-box"
      style={{ minHeight, fontSize: `${fontSizePx}px`, lineHeight: `${lineHeightPx}px` }}
      onWheel={handleWheelZoom}
    >
      <pre className="hlp" aria-hidden="true">
        <div ref={preRef} dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
      </pre>
      <textarea
        ref={taRef}
        value={value}
        spellCheck={false}
        placeholder={placeholder}
        style={{ minHeight }}
        onChange={(e) => {
          onChange(e.target.value);
          emitCursorLine(e.target);
        }}
        onClick={(e) => emitCursorLine(e.target)}
        onKeyUp={(e) => emitCursorLine(e.target)}
        onScroll={syncScroll}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}
