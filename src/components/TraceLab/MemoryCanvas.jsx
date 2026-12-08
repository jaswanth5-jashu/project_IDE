import { fmtVal, typeName } from '../../engines/translators.js';

export function MemoryCanvas({ step, prevStep, stepIdx, selectedVar, onSelectVar }) {
  if (!step) return <div className="frames" id="frames" />;

  return (
    <div className="frames" id="frames">
      {step.fr.map((f, fi) => {
        const pf = prevStep && prevStep.fr[fi] && prevStep.fr[fi].name === f.name ? prevStep.fr[fi] : null;
        const entries = Object.entries(f.vars);
        const isTop = fi === step.fr.length - 1;

        return (
          <div key={`${f.name}-${fi}`} className={`frame ${isTop ? 'top' : ''}`}>
            <h4>
              {fi ? 'stack frame · ' : 'global · '}
              {f.name}
            </h4>
            <div className="cells">
              {entries.length === 0 ? (
                <span className="note">no variables yet</span>
              ) : (
                entries.map(([k, v]) => {
                  const ov = pf && Object.hasOwn(pf.vars, k) ? pf.vars[k] : undefined;
                  const isNew = (pf && ov === undefined) || (!pf && prevStep);
                  const hot = ov !== undefined && JSON.stringify(ov) !== JSON.stringify(v);
                  const is2D = Array.isArray(v) && v.length > 0 && Array.isArray(v[0]);

                  return (
                    <div
                      key={k}
                      className={`cell ${hot ? 'hot' : ''} ${isNew && stepIdx > 0 ? 'new' : ''} ${
                        selectedVar === k ? 'sel' : ''
                      }`}
                      onClick={() => onSelectVar(k)}
                    >
                      <div className="cn">{k}</div>
                      {is2D ? (
                        <table className="gt" style={{ margin: '4px 0', fontSize: 11 }}>
                          <tbody>
                            {v.slice(0, 7).map((row, ri) => (
                              <tr key={ri}>
                                {(Array.isArray(row) ? row : [row]).slice(0, 7).map((cell, ci) => {
                                  const prevCell =
                                    Array.isArray(ov) && Array.isArray(ov[ri]) ? ov[ri][ci] : undefined;
                                  const cellHot =
                                    hot && JSON.stringify(prevCell) !== JSON.stringify(cell);
                                  return (
                                    <td
                                      key={ci}
                                      className={cellHot ? 'swp' : ''}
                                      style={{ width: 24, height: 22, fontSize: 11 }}
                                    >
                                      {fmtVal(cell)}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : Array.isArray(v) ? (
                        <div className="arr">
                          {v.length === 0
                            ? '(empty)'
                            : v.map((x, idx) => {
                                const prevItem = Array.isArray(ov) ? ov[idx] : undefined;
                                const itemHot =
                                  hot && JSON.stringify(prevItem) !== JSON.stringify(x);
                                return (
                                  <i key={idx} className={itemHot ? 'hot' : ''}>
                                    <small>{idx}</small>
                                    {fmtVal(x)}
                                  </i>
                                );
                              })}
                        </div>
                      ) : (
                        <div className="cv">
                          <s className="ov">{ov === undefined ? '' : fmtVal(ov)}</s>
                          <span className="nv">{fmtVal(v)}</span>
                        </div>
                      )}
                      <div className="ct">{is2D ? `matrix (${v.length}×${v[0].length})` : typeName(v)}</div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
