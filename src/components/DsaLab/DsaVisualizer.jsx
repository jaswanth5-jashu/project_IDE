import { CL, GE, GN } from '../../engines/dsaEngine.js';

function ChipsView({ items, ar }) {
  return (
    <div className="ckr">
      {items.map((x, i) => (
        <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          {i > 0 && ar ? (
            <span className="ca">{Array.isArray(ar) ? ar[i - 1] : ar}</span>
          ) : null}
          <div className={`ck ${x.c || ''}`}>
            <u>{x.l || ''}</u>
            <b>{x.v}</b>
          </div>
        </span>
      ))}
    </div>
  );
}

function GridView({ cells }) {
  return (
    <table className="gt">
      <tbody>
        {cells.map((row, ri) => (
          <tr key={ri}>
            {row.map((c, ci) => (
              <td key={ci} className={c.c || ''}>
                {c.t}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TreeView({ f }) {
  if (f.root === null) return <div className="note">empty</div>;
  const N = f.n;
  const pos = {};
  let lf = 0;
  let dp = 0;
  const lay = (id, d) => {
    dp = Math.max(dp, d);
    const k = N[id].k;
    if (!k.length) pos[id] = [lf++, d];
    else {
      k.forEach((c) => lay(c, d + 1));
      pos[id] = [k.reduce((s, c) => s + pos[c][0], 0) / k.length, d];
    }
  };
  lay(f.root, 0);
  const X = (id) => pos[id][0] * 50 + 34;
  const Y = (id) => pos[id][1] * 62 + 30;
  const Wd = Math.max(lf, 1) * 50 + 34;
  const H = dp * 62 + 60;

  return (
    <div style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${Wd} ${H}`} style={{ width: '100%' }}>
        {Object.keys(pos).map((id) =>
          N[id].k.map((c) => (
            <line
              key={`${id}-${c}`}
              x1={X(id)}
              y1={Y(id)}
              x2={X(c)}
              y2={Y(c)}
              style={{ stroke: 'var(--ln)' }}
              strokeWidth="2"
            />
          ))
        )}
        {Object.keys(pos).map((id) => {
          const c = CL[f.h[id]];
          return (
            <g key={id}>
              <circle
                cx={X(id)}
                cy={Y(id)}
                r="18"
                style={{ fill: c || 'var(--pn2)', stroke: 'var(--ln)' }}
                strokeWidth="2"
              />
              <text
                x={X(id)}
                y={Y(id) + 5}
                textAnchor="middle"
                fontWeight="700"
                style={{ fill: c ? '#0a0a0f' : 'var(--tx)' }}
              >
                {N[id].l}
              </text>
            </g>
          );
        })}
      </svg>
      {f.arr ? <ChipsView items={f.arr} ar="" /> : null}
    </div>
  );
}

function WeightedGraphView({ f }) {
  return (
    <svg viewBox="0 0 420 250" style={{ width: '100%' }}>
      {f.W.map(([x, y, w], idx) => {
        const on = f.e && f.e[0] === x && f.e[1] === y;
        const mx = (GN[x][0] + GN[y][0]) / 2;
        const my = (GN[x][1] + GN[y][1]) / 2;
        return (
          <g key={idx}>
            <line
              x1={GN[x][0]}
              y1={GN[x][1]}
              x2={GN[y][0]}
              y2={GN[y][1]}
              style={{ stroke: on ? 'var(--cy)' : 'var(--ln)' }}
              strokeWidth={on ? 5 : 2}
            />
            <text x={mx} y={my - 4} textAnchor="middle" fontSize="12" style={{ fill: 'var(--am)' }}>
              {w}
            </text>
          </g>
        );
      })}
      {Object.entries(GN).map(([n, [x, y]]) => {
        const v = f.vis.includes(n);
        const c = f.cur === n;
        return (
          <g key={n}>
            <circle
              cx={x}
              cy={y}
              r="22"
              style={{ fill: c ? 'var(--ac2)' : v ? 'var(--ac)' : 'var(--pn2)', stroke: 'var(--ln)' }}
              strokeWidth="3"
            />
            <text
              x={x}
              y={y + 5}
              textAnchor="middle"
              fontWeight="700"
              style={{ fill: c || v ? '#0a0a0f' : 'var(--tx)' }}
            >
              {n}
            </text>
            <text x={x} y={y + 40} textAnchor="middle" fontSize="12" style={{ fill: 'var(--cy)' }}>
              {f.d[n] === Infinity ? '∞' : f.d[n]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function GraphView({ f }) {
  return (
    <svg viewBox="0 0 420 240" style={{ width: '100%' }}>
      {GE.map(([x, y], idx) => {
        const on = f.e && f.e.includes(x) && f.e.includes(y);
        return (
          <line
            key={idx}
            x1={GN[x][0]}
            y1={GN[x][1]}
            x2={GN[y][0]}
            y2={GN[y][1]}
            style={{ stroke: on ? 'var(--cy)' : 'var(--ln)' }}
            strokeWidth={on ? 5 : 2}
          />
        );
      })}
      {Object.entries(GN).map(([n, [x, y]]) => {
        const v = f.vis.includes(n);
        const c = f.cur === n;
        const inq = f.q.includes(n);
        return (
          <g key={n}>
            <circle
              cx={x}
              cy={y}
              r="22"
              style={{
                fill: c ? 'var(--ac2)' : v ? 'var(--ac)' : 'var(--pn2)',
                stroke: inq && !v ? 'var(--am)' : 'var(--ln)',
              }}
              strokeWidth="3"
            />
            <text
              x={x}
              y={y + 5}
              textAnchor="middle"
              fontWeight="700"
              style={{ fill: c || v ? '#0a0a0f' : 'var(--tx)' }}
            >
              {n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function DsaVisualizer({ frame, stageHeight }) {
  if (!frame) return null;

  if (frame.t === 'chips') {
    return (
      <div className="dv-stage" style={stageHeight ? { flex: 'none', height: stageHeight } : undefined}>
        <ChipsView items={frame.it} ar={frame.ar} />
      </div>
    );
  }
  if (frame.t === 'grid') {
    return (
      <div className="dv-stage" style={stageHeight ? { flex: 'none', height: stageHeight } : undefined}>
        <GridView cells={frame.cells} />
      </div>
    );
  }
  if (frame.t === 'tree') {
    return (
      <div className="dv-stage" style={stageHeight ? { flex: 'none', height: stageHeight } : undefined}>
        <TreeView f={frame} />
      </div>
    );
  }
  if (frame.t === 'wg') {
    return (
      <div className="dv-stage" style={stageHeight ? { flex: 'none', height: stageHeight } : undefined}>
        <WeightedGraphView f={frame} />
      </div>
    );
  }
  if (frame.t === 'graph') {
    return (
      <div className="dv-stage" style={stageHeight ? { flex: 'none', height: stageHeight } : undefined}>
        <GraphView f={frame} />
      </div>
    );
  }

  const maxVal = Math.max(...frame.a.map((x) => Math.abs(x)), 1);
  const usableHeight = Math.max(120, (stageHeight || 240) - 70);

  return (
    <div className="dv-stage" style={stageHeight ? { flex: 'none', height: stageHeight } : undefined}>
      {frame.a.map((val, i) => (
        <div key={i} className={`db ${frame.h[i] || ''}`}>
          <b>{val}</b>
          <i style={{ height: `${Math.max(12, Math.round((Math.abs(val) / maxVal) * usableHeight))}px` }} />
          <u>{frame.ptr[i] || ''}</u>
        </div>
      ))}
    </div>
  );
}
