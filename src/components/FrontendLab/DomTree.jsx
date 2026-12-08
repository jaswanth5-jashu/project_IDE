import { useState } from 'react';

const TAG_ROLES = {
  body: 'Page Root',
  header: 'Top Header',
  main: 'Main Content',
  section: 'Section',
  div: 'Container Box',
  h1: 'Heading 1',
  h2: 'Heading 2',
  h3: 'Heading 3',
  p: 'Paragraph',
  span: 'Inline Text',
  strong: 'Bold Value',
  b: 'Bold Label',
  button: 'Clickable Button',
  input: 'Text Input',
  textarea: 'Text Area',
  select: 'Dropdown',
  ul: 'Bullet List',
  li: 'List Item',
  form: 'Form',
  a: 'Link',
};

const INTERACTIVE_TAGS = new Set(['button', 'input', 'textarea', 'select', 'a']);

function countStats(node, acc = { elements: 0, reactNodes: 0, interactive: 0, textNodes: 0 }) {
  if (!node) return acc;
  if (node.text !== undefined) {
    acc.textNodes++;
    return acc;
  }
  acc.elements++;
  if (node.zone === 'react') acc.reactNodes++;
  if (INTERACTIVE_TAGS.has(node.tag)) acc.interactive++;
  (node.kids || []).forEach((k) => countStats(k, acc));
  return acc;
}

function summarizeOwnText(node) {
  if (!node || !node.kids) return '';
  if (node.kids.length === 1 && node.kids[0].text !== undefined) {
    return node.kids[0].text;
  }
  return '';
}

function TreeNode({ node, depth }) {
  const [collapsed, setCollapsed] = useState(false);
  if (!node) return null;

  if (node.text !== undefined) {
    return (
      <div className="dom-row dom-text" style={{ marginLeft: depth * 16 }}>
        <span className="dom-leaf-dot" />
        <span className="dom-role text">Text</span>
        <span className="fet">&quot;{node.text}&quot;</span>
      </div>
    );
  }

  const kids = node.kids || [];
  const inlineText = summarizeOwnText(node);
  const onlySingleTextKid = inlineText !== '';
  const hasNestedKids = kids.length > 0 && !onlySingleTextKid;
  const isInteractive = INTERACTIVE_TAGS.has(node.tag);
  const isMount = node.id === 'root' || node.zone === 'mount';
  const roleLabel = isMount ? 'React Mount Root' : TAG_ROLES[node.tag] || 'Element';
  const clsShort = node.cls ? node.cls.split(/\s+/).slice(0, 2).join('.') : '';

  return (
    <div className="dom-branch">
      <div
        className={`dom-row ${isMount ? 'zone-mount' : node.zone === 'react' ? 'zone-react' : 'zone-html'} ${isInteractive ? 'is-interactive' : ''}`}
        style={{ marginLeft: depth * 16 }}
      >
        {hasNestedKids ? (
          <button
            type="button"
            className="dom-toggle"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Expand child elements' : 'Collapse child elements'}
          >
            {collapsed ? '▸' : '▾'}
          </button>
        ) : (
          <span className="dom-toggle-spacer" />
        )}

        <span className="fen">
          &lt;{node.tag}
          {node.id ? <em className="dom-id">#{node.id}</em> : null}
          {clsShort ? <em className="dom-cls">.{clsShort}</em> : null}
          &gt;
        </span>

        <span className={`dom-role ${isMount ? 'mount' : isInteractive ? 'act' : node.zone === 'react' ? 'react' : 'html'}`}>
          {roleLabel}
        </span>

        {node.zone === 'react' && !isMount && (
          <span className="dom-source-tag">via App.jsx</span>
        )}

        {onlySingleTextKid && (
          <span className="dom-inline-txt">&quot;{inlineText}&quot;</span>
        )}
        {node.val && <span className="dom-attr">value=&quot;{node.val}&quot;</span>}
        {!node.val && node.ph && <span className="dom-attr">placeholder=&quot;{node.ph}&quot;</span>}
        {collapsed && hasNestedKids && (
          <span className="dom-attr">({kids.length} child nodes)</span>
        )}
      </div>

      {hasNestedKids && !collapsed && (
        <div className="dom-children">
          {kids.map((k, idx) => (
            <TreeNode key={idx} node={k} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function DomTree({ tree, status }) {
  if (status === 'rendering') {
    return <span className="note">Building live DOM tree from HTML + React render…</span>;
  }
  if (!tree) {
    return <span className="note">Empty document body.</span>;
  }

  const stats = countStats(tree);

  return (
    <div className="dom-wrap">
      <div className="dom-summary-bar">
        <span className="badge">{stats.elements} DOM elements</span>
        <span className="badge cy">{stats.reactNodes} React #root nodes</span>
        <span className="badge">{stats.interactive} interactive controls</span>
        <span className="sp" />
        <span className="dom-legend-item">
          <i className="dot html" /> HTML Shell
        </span>
        <span className="dom-legend-item">
          <i className="dot react" /> React Virtual DOM
        </span>
        <span className="dom-legend-item">
          <i className="dot act" /> Click / Input
        </span>
      </div>

      <div className="dom-tree-box">
        <TreeNode node={tree} depth={0} />
      </div>
    </div>
  );
}
