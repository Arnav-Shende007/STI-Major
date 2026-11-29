
import { useId } from 'react';
import { number, percent } from '../../lib/format.js';

const statusLabels = {
  first_line: 'Preferred by model',
  alternative: 'Model alternative',
  contraindicated: 'Contraindicated',
  high_amr_risk: 'High modeled AMR risk',
};

export function RegimenTable({ rows }) {
  const caption = useId();
  if (!rows?.length) return <p className="muted">The service returned no candidates for this condition.</p>;

  return <div className="table-wrap" tabIndex={0} role="region" aria-labelledby={caption}>
    <table className="regimen-table">
      <caption id={caption} className="visually-hidden">Research regimen model scores</caption>
      <thead><tr><th scope="col">Rank</th><th scope="col">Candidate</th><th scope="col">Suitability</th><th scope="col">Resistance</th><th scope="col">Model status</th></tr></thead>
      <tbody>
        {rows.map((row) => <tr key={row.rank}>
          <td className="numeric">{row.rank}</td>
          <th scope="row"><span>{row.name}</span><small>{[row.drug_class, row.route].filter(Boolean).join(' · ')}</small>
            {row.rationale && <details><summary>Model rationale</summary><p>{row.rationale}</p>
              <small>Five-year change {number(row.trend_5yr_delta, 2)} pp · AMR penalty {number(row.amr_penalty, 1)}</small>
            </details>}
          </th>
          <td className="numeric">{number(row.suitability_score, 1)} / 100</td>
          <td className="numeric">{percent(row.current_resistance_pct, 2)}</td>
          <td><span className="result-status" data-status={row.status_badge}>{statusLabels[row.status_badge] ?? row.status}</span>
            {row.contra_reason && <small>{row.contra_reason}</small>}
          </td>
        </tr>)}
      </tbody>
    </table>
  </div>;
}
