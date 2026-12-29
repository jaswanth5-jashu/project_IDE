import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FE_PRESETS, FE_STARTER_CODE } from '../../data/samples.js';
import { compileJsxToJs } from '../../engines/frontendPipeline.js';
import { explainCodeLive } from '../../engines/liveExplainer.js';
import { detectCodeTarget } from '../../utils/crossLabDetector.js';
import { CodeEditor, CodeZoomControls } from '../CodeEditor.jsx';
import { CrossLabBanner } from '../CrossLabBanner.jsx';
import {
  AlertIcon,
  MaximizeIcon,
  MinimizeIcon,
  MobileIcon,
  MonitorIcon,
  PlayIcon,
  SparkIcon,
  TabletIcon,
  TerminalIcon,
  TreeIcon,
} from '../Icons.jsx';
import { LiveExplainStrip } from '../LiveExplainStrip.jsx';
import { DomTree } from './DomTree.jsx';
import { RenderPipeline } from './RenderPipeline.jsx';

const MINI_REACT_RUNTIME = `
(function(){
  var UNITLESS = { opacity:1, zIndex:1, fontWeight:1, lineHeight:1, flex:1, flexGrow:1, flexShrink:1, order:1, zoom:1 };
  function flatten(arr, out) {
    for (var i = 0; i < arr.length; i++) {
      var x = arr[i];
      if (Array.isArray(x)) flatten(x, out);
      else if (x !== null && x !== undefined && x !== false && x !== true) out.push(x);
    }
  }
  var hooks = [];
  var hIdx = 0;
  var rootComp = null;
  var rootEl = null;

  function createElement(type, props) {
    var children = [];
    for (var i = 2; i < arguments.length; i++) children.push(arguments[i]);
    var flat = [];
    flatten(children, flat);
    return { type: type, props: props || {}, children: flat };
  }
  var Fragment = function(props) { return props.children || []; };

  function applyStyle(el, styleObj) {
    Object.keys(styleObj).forEach(function(sk) {
      var sv = styleObj[sk];
      if (typeof sv === 'number' && !UNITLESS[sk]) el.style[sk] = sv + 'px';
      else el.style[sk] = sv;
    });
  }

  function toDom(vnode) {
    if (vnode === null || vnode === undefined || typeof vnode === 'boolean') return document.createTextNode('');
    if (typeof vnode === 'string' || typeof vnode === 'number') return document.createTextNode(String(vnode));
    if (Array.isArray(vnode)) {
      var frag = document.createDocumentFragment();
      vnode.forEach(function(c){ frag.appendChild(toDom(c)); });
      return frag;
    }
    if (typeof vnode.type === 'function') {
      var p = Object.assign({}, vnode.props, { children: vnode.children });
      return toDom(vnode.type(p));
    }
    var el = document.createElement(vnode.type);
    var pr = vnode.props || {};
    Object.keys(pr).forEach(function(k) {
      if (k === 'key' || k === 'children') return;
      var val = pr[k];
      if (k === 'className') el.className = val || '';
      else if (k === 'htmlFor') el.setAttribute('for', String(val || ''));
      else if (k === 'checked') el.checked = !!val;
      else if (k === 'style' && val && typeof val === 'object') applyStyle(el, val);
      else if (k.indexOf('on') === 0 && typeof val === 'function') {
        var ev = k.slice(2).toLowerCase();
        var wrapped = function(e) {
          if (ev === 'submit' && e && e.preventDefault) e.preventDefault();
          try { val(e); } catch(err) { console.error(err.message || err); }
        };
        if (ev === 'change' && (vnode.type === 'input' || vnode.type === 'textarea')) {
          el.addEventListener('input', wrapped);
        } else {
          el.addEventListener(ev, wrapped);
        }
      } else if (k === 'value') {
        el.value = val == null ? '' : val;
      } else if (k === 'defaultValue') {
        el.defaultValue = val == null ? '' : val;
      } else if (typeof val === 'boolean') {
        if (val) el.setAttribute(k, '');
      } else if (val !== undefined && val !== null) {
        el.setAttribute(k, String(val));
      }
    });
    (vnode.children || []).forEach(function(c) { el.appendChild(toDom(c)); });
    return el;
  }

  function renderNow() {
    if (!rootComp || !rootEl) return;
    var active = document.activeElement;
    var tag = active && active.tagName;
    var selStart = active && active.selectionStart;
    var selEnd = active && active.selectionEnd;
    var idxInTag = tag ? Array.prototype.indexOf.call(rootEl.querySelectorAll(tag), active) : -1;

    hIdx = 0;
    var tree = typeof rootComp === 'function' ? rootComp() : rootComp;
    rootEl.innerHTML = '';
    rootEl.appendChild(toDom(tree));

    if (tag && idxInTag >= 0) {
      var candidate = rootEl.querySelectorAll(tag)[idxInTag];
      if (candidate) {
        candidate.focus();
        if (typeof selStart === 'number' && candidate.setSelectionRange) {
          try { candidate.setSelectionRange(selStart, selEnd); } catch(e) {}
        }
      }
    }
  }

  function useState(init) {
    var i = hIdx++;
    if (!(i in hooks)) hooks[i] = typeof init === 'function' ? init() : init;
    var set = function(next) {
      hooks[i] = typeof next === 'function' ? next(hooks[i]) : next;
      renderNow();
    };
    return [hooks[i], set];
  }
  function useRef(init) {
    var i = hIdx++;
    if (!(i in hooks)) hooks[i] = { current: init };
    return hooks[i];
  }
  function useMemo(fn) { return fn(); }
  function useCallback(fn) { return fn; }
  function useEffect(fn, deps) {
    var i = hIdx++;
    var prev = hooks[i];
    var changed = !prev || !Array.isArray(deps) || !Array.isArray(prev.deps) || deps.length !== prev.deps.length || deps.some(function(d, k){ return d !== prev.deps[k]; });
    hooks[i] = { deps: deps, cleanup: prev && prev.cleanup };
    if (changed) {
      setTimeout(function() {
        try {
          if (typeof hooks[i].cleanup === 'function') hooks[i].cleanup();
          var res = fn();
          if (typeof res === 'function') hooks[i].cleanup = res;
        } catch(e) { console.error(e.message || e); }
      }, 0);
    }
  }

  var ReactObj = {
    createElement: createElement,
    Fragment: Fragment,
    useState: useState,
    useRef: useRef,
    useMemo: useMemo,
    useCallback: useCallback,
    useEffect: useEffect
  };
  var ReactDOMObj = {
    createRoot: function(el) {
      rootEl = el;
      return {
        render: function(vnode) {
          rootComp = typeof vnode.type === 'function' ? function(){ return vnode.type(vnode.props || {}); } : function(){ return vnode; };
          renderNow();
        }
      };
    },
    render: function(vnode, el) {
      ReactDOMObj.createRoot(el).render(vnode);
    }
  };
  window.React = ReactObj;
  window.ReactDOM = ReactDOMObj;
  window.useState = useState;
  window.useRef = useRef;
  window.useMemo = useMemo;
  window.useCallback = useCallback;
  window.useEffect = useEffect;
  window.Fragment = Fragment;
  window.createRoot = ReactDOMObj.createRoot;
})();
`;

const STORAGE_SHIM = `
(function(){
  function mkMemStore() {
    var d = Object.create(null);
    return {
      getItem: function(k) { return Object.prototype.hasOwnProperty.call(d, String(k)) ? d[String(k)] : null; },
      setItem: function(k, v) { d[String(k)] = String(v); },
      removeItem: function(k) { delete d[String(k)]; },
      clear: function() { d = Object.create(null); },
      key: function(i) { return Object.keys(d)[i] || null; },
      get length() { return Object.keys(d).length; }
    };
  }
  ['localStorage', 'sessionStorage'].forEach(function(prop) {
    try {
      var mem = mkMemStore();
      Object.defineProperty(window, prop, {
        configurable: true,
        enumerable: true,
        get: function() { return mem; }
      });
    } catch(e) {}
  });
})();
`;

const IFRAME_BRIDGE = `
(function(){
  var P = function(k, m, extra) { parent.postMessage(Object.assign({ fe: 1, k: k, m: String(m || '') }, extra || {}), '*'); };
  ['log', 'warn', 'error', 'info'].forEach(function(l) {
    var o = console[l];
    console[l] = function() {
      var msg = [].slice.call(arguments).map(function(a) {
        try { return typeof a === 'object' ? JSON.stringify(a) : String(a); }
        catch(e) { return String(a); }
      }).join(' ');
      if (/localStorage|sessionStorage/i.test(msg) && /allow-same-origin/i.test(msg)) return;
      P(l, msg);
      o.apply(console, arguments);
    };
  });
  window.onerror = function(m, s, l) {
    if (/localStorage|sessionStorage/i.test(String(m)) && /allow-same-origin/i.test(String(m))) return true;
    P('error', m + (l ? ' (line ' + l + ')' : ''));
  };
  document.addEventListener('click', function(e) {
    var el = e.target;
    if (!el || !el.tagName) return;
    var btn = el.closest ? (el.closest('button,a,input,select') || el) : el;
    var tag = btn.tagName.toLowerCase();
    var text = (btn.innerText || btn.textContent || btn.value || btn.getAttribute('placeholder') || '').trim().slice(0, 32);
    var label = tag + (btn.id ? '#' + btn.id : btn.className ? '.' + String(btn.className).split(' ')[0] : '');
    P('interaction', label, { event: 'click', target: label, id: btn.id || '', tag: tag, text: text });
  }, true);
  function ser(n, d, inRoot) {
    if (n.nodeType === 3) { var t = n.textContent.trim(); return t ? { text: t.slice(0, 50), zone: inRoot ? 'react' : 'html' } : null; }
    if (n.nodeType !== 1 || d > 7) return null;
    var tag = n.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style') return null;
    var isRoot = n.id === 'root';
    var nextInRoot = inRoot || isRoot;
    var o = {
      tag: tag,
      id: n.id || '',
      cls: n.className && n.className.baseVal === undefined ? String(n.className).trim() : '',
      val: (tag === 'input' || tag === 'textarea' || tag === 'select') && n.value ? String(n.value).slice(0, 32) : '',
      ph: n.getAttribute ? (n.getAttribute('placeholder') || '') : '',
      zone: isRoot ? 'mount' : nextInRoot ? 'react' : 'html',
      kids: []
    };
    for (var i = 0; i < n.childNodes.length; i++) {
      var c = ser(n.childNodes[i], d + 1, nextInRoot);
      if (c) o.kids.push(c);
    }
    return o;
  }
  function dom() { parent.postMessage({ fe: 1, k: 'dom', tree: ser(document.body, 0, false) }, '*'); }
  window.addEventListener('load', function() { setTimeout(dom, 80); });
  new MutationObserver(function() {
    clearTimeout(window.__d);
    window.__d = setTimeout(dom, 120);
  }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
})();
`;

export function FrontendLab({
  feState,
  onChangeFeState,
  explainLang = 'en',
  onCrossNavigate,
  autoRunTick,
  codeZoom: controlledCodeZoom,
  onChangeCodeZoom: onControlledCodeZoom,
}) {
  const [localCodeZoom, setLocalCodeZoom] = useState(1);
  const codeZoom = controlledCodeZoom ?? localCodeZoom;
  const setCodeZoom = onControlledCodeZoom ?? setLocalCodeZoom;
  const { mode = 'connected', tab = 'jsx', code } = feState;
  const [viewport, setViewport] = useState('desktop');
  const [drawerTab, setDrawerTab] = useState('pipeline');
  const [autoRun, setAutoRun] = useState(true);
  const [srcDoc, setSrcDoc] = useState('');
  const [logs, setLogs] = useState([]);
  const [domTree, setDomTree] = useState(null);
  const [domStatus, setDomStatus] = useState('rendering');
  const [lastInteraction, setLastInteraction] = useState(null);
  const [cursorLine, setCursorLine] = useState(1);

  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [previewHeight, setPreviewHeight] = useState(320);
  const [fullPreviewHeight, setFullPreviewHeight] = useState(360);
  const [leftColWidth, setLeftColWidth] = useState(null);
  const [dragAxis, setDragAxis] = useState(null);

  const gridRef = useRef(null);
  const rightStackRef = useRef(null);
  const fullOverlayRef = useRef(null);
  const iframeRef = useRef(null);
  const debRef = useRef(null);

  const buildDoc = useCallback((_, c) => {
    const htmlPart = String(c.html || '');
    const cssPart = String(c.css || '');
    const jsPart = String(c.js || '');
    const jsxPart = String(c.jsx || '');
    const hasJsx = Boolean(jsxPart.trim());

    const hasRoot = /\bid\s*=\s*["']root["']/i.test(htmlPart);
    const connectedHtml = htmlPart
      ? hasRoot || !hasJsx
        ? htmlPart
        : `${htmlPart}\n<div id="root"></div>`
      : '<div id="root"></div>';

    let compiled = '';
    if (hasJsx) {
      try {
        compiled = compileJsxToJs(jsxPart);
      } catch (err) {
        const safeErr = JSON.stringify(String(err.message || err));
        return `<!doctype html><html><head><meta charset="utf-8"><script>${STORAGE_SHIM}<\/script><style>${cssPart}</style></head><body>${connectedHtml}<div style="font-family:monospace;color:#d0185c;padding:12px">JSX Compile Error — see Console tab</div><script>${IFRAME_BRIDGE}console.error('JSX Error: ' + ${safeErr});<\/script></body></html>`;
      }
    }

    return `<!doctype html><html><head><meta charset="utf-8"><script>${STORAGE_SHIM}<\/script><style>${cssPart}</style></head><body>${connectedHtml}<script>${IFRAME_BRIDGE}<\/script><script>${MINI_REACT_RUNTIME}<\/script><script>try {\n${jsPart}\n} catch(err) { console.error('app.js error:', err.message || err); }\n<\/script>${compiled ? `<script>try {\n${compiled}\n} catch(err) { console.error('App.jsx error:', err.message || err); }\n<\/script>` : ''}</body></html>`;
  }, []);

  const runPreview = useCallback(
    (nextMode = mode, nextCode = code) => {
      setLogs([]);
      setDomStatus('rendering');
      setSrcDoc(buildDoc(nextMode, nextCode));
    },
    [mode, code, buildDoc]
  );

  useEffect(() => {
    runPreview(mode, code);
  }, []);

  useEffect(() => {
    if (autoRunTick > 0) runPreview(mode, code);
  }, [autoRunTick]);

  useEffect(() => {
    const onMessage = (e) => {
      if (!e.data || !e.data.fe || !iframeRef.current || e.source !== iframeRef.current.contentWindow) return;
      if (e.data.k === 'dom') {
        setDomTree(e.data.tree);
        setDomStatus('ready');
      } else if (e.data.k === 'interaction') {
        setLastInteraction({
          event: e.data.event,
          target: e.data.target,
          id: e.data.id || '',
          tag: e.data.tag || '',
          text: e.data.text || '',
          ts: Date.now(),
        });
      } else {
        setLogs((prev) => [...prev.slice(-100), { k: e.data.k, m: e.data.m }]);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const updateCode = (val) => {
    const nextCode = { ...code, [tab]: val };
    onChangeFeState({ ...feState, code: nextCode });
    if (autoRun) {
      clearTimeout(debRef.current);
      debRef.current = setTimeout(() => runPreview(mode, nextCode), 550);
    }
  };

  useEffect(() => {
    if (!previewExpanded) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setPreviewExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewExpanded]);

  const loadPreset = (key) => {
    const p = FE_PRESETS[key];
    if (!p) return;
    const nextCode = {
      ...code,
      ...(p.html !== undefined ? { html: p.html } : {}),
      ...(p.css !== undefined ? { css: p.css } : {}),
      ...(p.js !== undefined ? { js: p.js } : {}),
      ...(p.jsx !== undefined ? { jsx: p.jsx } : {}),
    };
    const nextTab = p.jsx && p.jsx.trim() ? 'jsx' : 'html';
    onChangeFeState({ mode: 'connected', tab: nextTab, code: nextCode });
    runPreview('connected', nextCode);
  };

  const runSelfTest = () => {
    const results = [];
    const htmlStr = String(code.html || '');
    const cssStr = String(code.css || '');
    const jsStr = String(code.js || '');
    const jsxStr = String(code.jsx || '');

    results.push({
      k: htmlStr.trim() ? 'log' : 'warn',
      m: htmlStr.trim()
        ? `TEST [HTML]: ${htmlStr.split('\n').length} line(s)${/\bid\s*=\s*["']root["']/i.test(htmlStr) ? ' with #root mount' : ' (#root auto-attached)'}`
        : 'TEST [HTML]: empty',
    });

    const openBraces = (cssStr.match(/\{/g) || []).length;
    const closeBraces = (cssStr.match(/\}/g) || []).length;
    results.push({
      k: openBraces === closeBraces ? 'log' : 'error',
      m: openBraces === closeBraces
        ? `TEST [CSS]: ${openBraces} style block(s) balanced`
        : `TEST [CSS]: unmatched braces (${openBraces} { vs ${closeBraces} })`,
    });

    try {
      new Function(jsStr);
      results.push({ k: 'log', m: `TEST [app.js]: syntax valid (${jsStr.split('\n').length} lines)` });
    } catch (e) {
      results.push({ k: 'error', m: `TEST [app.js]: ${e.message}` });
    }

    if (jsxStr.trim()) {
      try {
        const compiled = compileJsxToJs(jsxStr);
        new Function(compiled);
        results.push({ k: 'log', m: `TEST [App.jsx]: JSX compiled & connected (${compiled.length} bytes)` });
      } catch (e) {
        results.push({ k: 'error', m: `TEST [App.jsx]: ${e.message}` });
      }
    }

    setLogs((prev) => [...prev, ...results].slice(-100));
    setDrawerTab('console');
  };

  const handleColDrag = (e) => {
    e.preventDefault();
    if (!gridRef.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragAxis('col');
    const rect = gridRef.current.getBoundingClientRect();
    const move = (ev) => {
      setLeftColWidth(Math.max(260, Math.min(rect.width - 320, ev.clientX - rect.left)));
    };
    const cleanup = () => {
      setDragAxis(null);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', cleanup, { once: true });
    window.addEventListener('pointercancel', cleanup, { once: true });
  };

  const handlePreviewHeightDrag = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragAxis('height');
    const startY = e.clientY;
    const isFull = previewExpanded;
    const baseH = isFull ? fullPreviewHeight : previewHeight;
    const stackEl = isFull ? fullOverlayRef.current : rightStackRef.current;
    const maxH = stackEl ? Math.max(420, stackEl.getBoundingClientRect().height - 96) : 820;
    const move = (ev) => {
      const next = Math.max(0, Math.min(maxH, baseH + ev.clientY - startY));
      const snapped = next < 16 ? 0 : next;
      if (isFull) setFullPreviewHeight(snapped);
      else setPreviewHeight(snapped);
    };
    const cleanup = () => {
      setDragAxis(null);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', cleanup, { once: true });
    window.addEventListener('pointercancel', cleanup, { once: true });
  };

  const activeText = code[tab] || '';
  const suggestion = useMemo(() => detectCodeTarget(activeText, 'frontend', mode), [activeText, mode]);
  const liveInfo = useMemo(
    () => explainCodeLive(activeText, cursorLine, 'frontend', tab, explainLang),
    [activeText, cursorLine, tab, explainLang]
  );

  const tabs = ['html', 'css', 'js', 'jsx'];
  const tabLabels = { html: 'index.html', css: 'styles.css', js: 'app.js', jsx: 'App.jsx' };
  const editorLang = tab === 'js' ? 'javascript' : tab;
  const errCount = logs.filter((l) => l.k === 'error').length;
  const activePreviewH = previewExpanded ? fullPreviewHeight : previewHeight;
  const isExplanationMaxed = activePreviewH <= 0;

  const toggleExplanationMax = () => {
    if (previewExpanded) {
      setFullPreviewHeight((h) => (h <= 0 ? 360 : 0));
    } else {
      setPreviewHeight((h) => (h <= 0 ? 320 : 0));
    }
  };

  const renderDrawerCard = () => (
    <div className="card" style={{ flex: 1, minHeight: 160, display: 'flex', flexDirection: 'column' }}>
      <div className="fe-drawer-tabs">
        <button
          className={drawerTab === 'pipeline' ? 'active' : ''}
          onClick={() => setDrawerTab('pipeline')}
        >
          <SparkIcon size={13} /> Animated Render Pipeline
        </button>
        <button
          className={drawerTab === 'dom' ? 'active' : ''}
          onClick={() => setDrawerTab('dom')}
        >
          <TreeIcon size={13} /> Live DOM Tree
        </button>
        <button
          className={drawerTab === 'console' ? 'active' : ''}
          onClick={() => setDrawerTab('console')}
        >
          <TerminalIcon size={13} /> Console ({logs.length})
          {errCount ? (
            <span style={{ color: 'var(--ac2)', marginLeft: 4 }}>
              <AlertIcon size={12} /> {errCount}
            </span>
          ) : null}
        </button>
        <span className="sp" />
        {drawerTab === 'console' && logs.length > 0 && (
          <button onClick={() => setLogs([])}>Clear</button>
        )}
        <button
          onClick={toggleExplanationMax}
          title={isExplanationMaxed ? 'Restore live preview above' : 'Expand explanation to full height'}
        >
          {isExplanationMaxed ? <><MinimizeIcon size={12} /> Restore Preview</> : <><MaximizeIcon size={12} /> Max Explanation</>}
        </button>
      </div>
      <div className="fe-drawer-body" style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
        {drawerTab === 'pipeline' && (
          <RenderPipeline
            mode={mode}
            code={code}
            explainLang={explainLang}
            lastInteraction={lastInteraction}
            onFocusTab={(t) => {
              if (tabs.includes(t)) onChangeFeState({ ...feState, tab: t });
            }}
          />
        )}
        {drawerTab === 'dom' && <DomTree tree={domTree} status={domStatus} />}
        {drawerTab === 'console' && (
          <div>
            {logs.length === 0 ? (
              <span className="note">No console output yet. Interact with the preview, run Test Connections, or call console.log(...).</span>
            ) : (
              logs.map((l, i) => (
                <div key={i} className={`fec ${l.k}`}>
                  {l.k === 'error' ? <AlertIcon size={12} /> : '› '} {l.m}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <section className={`fe-studio ${dragAxis ? 'fe-dragging' : ''}`}>
      {dragAxis && (
        <div
          className="fe-drag-shield"
          style={{ cursor: dragAxis === 'col' ? 'col-resize' : 'row-resize' }}
        />
      )}

      <div className="fe-toolbar">
        <b>Frontend Lab Studio</b>
        <span className="badge cy">React + HTML / CSS / JS</span>

        <select value="" onChange={(e) => { if (e.target.value) loadPreset(e.target.value); }}>
          <option value="">Load studio preset…</option>
          {Object.entries(FE_PRESETS).map(([k, p]) => (
            <option key={k} value={k}>
              {p.name}
            </option>
          ))}
        </select>

        <span className="sp" />

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, cursor: 'pointer' }}>
          <input type="checkbox" checked={autoRun} onChange={(e) => setAutoRun(e.target.checked)} />
          Auto-run
        </label>
        <button className="p" onClick={() => runPreview('connected', code)}>
          <PlayIcon size={13} /> Run
        </button>
        <button onClick={runSelfTest} title="Validate HTML + CSS + JS + React JSX connections">
          Test Connections
        </button>
        <button
          onClick={() => {
            const blankCode = { ...FE_STARTER_CODE };
            onChangeFeState({ mode: 'connected', tab: 'jsx', code: blankCode });
            runPreview('connected', blankCode);
          }}
        >
          Reset
        </button>
      </div>

      {suggestion && (
        <CrossLabBanner
          suggestion={suggestion}
          onAction={(s) => onCrossNavigate(s, activeText)}
        />
      )}

      {previewExpanded ? (
        <div className="fe-fullscreen-overlay" ref={fullOverlayRef} role="dialog" aria-label="Fullscreen Preview & Explanation">
          <div className="card" style={{ flex: 'none' }}>
            <div className="fe-device-bar">
              <span className="badge">React + HTML / CSS / JS</span>
              <span className="fe-url-pill">
                preview://tracelab.local/react-web · {viewport === 'desktop' ? '100% Desktop' : viewport === 'tablet' ? '768px Tablet' : '375px Mobile'} · {fullPreviewHeight}px
              </span>
              <div className="fe-mode-seg">
                <button
                  className={viewport === 'desktop' ? 'active' : ''}
                  onClick={() => setViewport('desktop')}
                  title="Desktop View (100%)"
                >
                  <MonitorIcon size={13} /> Desktop
                </button>
                <button
                  className={viewport === 'tablet' ? 'active' : ''}
                  onClick={() => setViewport('tablet')}
                  title="Tablet View (768px)"
                >
                  <TabletIcon size={13} /> Tablet
                </button>
                <button
                  className={viewport === 'mobile' ? 'active' : ''}
                  onClick={() => setViewport('mobile')}
                  title="Mobile View (375px)"
                >
                  <MobileIcon size={13} /> Mobile
                </button>
              </div>
              <button className="p" onClick={() => runPreview('connected', code)}>
                <PlayIcon size={13} /> Run
              </button>
              <button onClick={() => setPreviewExpanded(false)} title="Exit fullscreen view (Esc)">
                <MinimizeIcon size={13} /> Exit Fullscreen
              </button>
            </div>

            {fullPreviewHeight > 0 && (
              <div className="fe-viewport-wrap" style={{ height: fullPreviewHeight, flex: 'none' }}>
                <div className={`fe-frame-shell ${viewport}`}>
                  <iframe
                    ref={iframeRef}
                    sandbox="allow-scripts"
                    title="Frontend Lab Live Preview Fullscreen"
                    srcDoc={srcDoc}
                  />
                </div>
              </div>
            )}
          </div>

          <div
            className="dvh fe-dvh-grip"
            title="Drag up/down to resize preview vs full-height explanation"
            onPointerDown={handlePreviewHeightDrag}
          >
            <span />
          </div>

          {renderDrawerCard()}
        </div>
      ) : (
        <div
          ref={gridRef}
          className="fe-grid"
          style={leftColWidth ? { gridTemplateColumns: `${leftColWidth}px 8px 1fr` } : undefined}
        >
          <div className="card">
            <div className="fe-tabs">
              {tabs.map((t) => (
                <button
                  key={t}
                  className={`fe-tab-btn ${tab === t ? 'active' : ''}`}
                  onClick={() => onChangeFeState({ ...feState, mode: 'connected', tab: t })}
                >
                  <span className={`fe-dot ${t}`} />
                  {tabLabels[t]}
                </button>
              ))}
              <span className="sp" />
              <span className="note" style={{ marginTop: 0 }}>
                4 files connected · {activeText.split('\n').length} lines
              </span>
              <CodeZoomControls zoom={codeZoom} onChangeZoom={setCodeZoom} />
            </div>
            <div style={{ flex: 1, padding: 8, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <CodeEditor
                value={activeText}
                onChange={updateCode}
                onCursorLineChange={setCursorLine}
                language={editorLang}
                withGutter
                activeLine={cursorLine}
                minHeight={360}
                onCtrlEnter={() => runPreview('connected', code)}
                zoom={codeZoom}
                onChangeZoom={setCodeZoom}
              />
            </div>
            <LiveExplainStrip liveInfo={liveInfo} />
          </div>

          <div className="dsplit" title="Drag to resize code / preview split" onPointerDown={handleColDrag} />

          <div className="fe-right-stack" ref={rightStackRef}>
            <div className="card" style={{ flex: 'none' }}>
              <div className="fe-device-bar">
                <span className="badge">React + HTML / CSS / JS</span>
                <span className="fe-url-pill">
                  {viewport === 'desktop' ? '100% Desktop' : viewport === 'tablet' ? '768px Tablet' : '375px Mobile'} · {previewHeight}px
                </span>
                <div className="fe-mode-seg">
                  <button
                    className={viewport === 'desktop' ? 'active' : ''}
                    onClick={() => setViewport('desktop')}
                    title="Desktop View (100%)"
                  >
                    <MonitorIcon size={13} /> Desktop
                  </button>
                  <button
                    className={viewport === 'tablet' ? 'active' : ''}
                    onClick={() => setViewport('tablet')}
                    title="Tablet View (768px)"
                  >
                    <TabletIcon size={13} /> Tablet
                  </button>
                  <button
                    className={viewport === 'mobile' ? 'active' : ''}
                    onClick={() => setViewport('mobile')}
                    title="Mobile View (375px)"
                  >
                    <MobileIcon size={13} /> Mobile
                  </button>
                </div>
                <div className="fe-mode-seg">
                  <button onClick={() => setPreviewHeight((h) => Math.max(0, h - 80))} title="Decrease preview height (shrink to 0 to expand explanation)">
                    −
                  </button>
                  <button onClick={() => setPreviewHeight((h) => Math.min(760, h + 80))} title="Increase preview height">
                    +
                  </button>
                </div>
                <button onClick={() => setPreviewExpanded(true)} title="Open fullscreen view (drag explanation or preview freely)">
                  <MaximizeIcon size={13} /> Expand
                </button>
              </div>

              {previewHeight > 0 && (
                <div className="fe-viewport-wrap" style={{ height: previewHeight, flex: 'none' }}>
                  <div className={`fe-frame-shell ${viewport}`}>
                    <iframe
                      ref={iframeRef}
                      sandbox="allow-scripts"
                      title="Frontend Lab Live Preview"
                      srcDoc={srcDoc}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="dvh fe-dvh-grip" title="Drag up to full screen explanation or down to expand preview" onPointerDown={handlePreviewHeightDrag}>
              <span />
            </div>

            {renderDrawerCard()}
          </div>
        </div>
      )}
    </section>
  );
}
