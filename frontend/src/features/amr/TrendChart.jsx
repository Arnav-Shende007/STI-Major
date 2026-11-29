
import { useId } from 'react';
import { percent } from '../../lib/format.js';

const drugs = [
  { name: 'Ciprofloxacin', color: 'var(--chart-2)' },
  { name: 'Azithromycin', color: 'var(--chart-4)' },
  { name: 'Cefixime', color: 'var(--accent)' },
  { name: 'Ceftriaxone', color: 'var(--chart-3)' },
];

export function TrendChart({ data, year }) {
  const title = useId();
  const rows = [...data].filter((row) => Number.isFinite(row.year)).sort((left, right) => left.year - right.year);
  if (!rows.length) return <p className="muted">The service returned no surveillance observations.</p>;
  const min = rows[0].year;
  const max = rows.at(-1).year;
  const highest = Math.max(1, ...rows.flatMap((row) => drugs.map(({ name }) => row[name]).filter(Number.isFinite)));
  const limit = Math.ceil(highest / 10) * 10;
  const x = (value) => 45 + 660 * (value - min) / Math.max(1, max - min);
  const y = (value) => 216 - 188 * value / limit;
  const yearTicks = [...new Set([min, ...rows.map((row) => row.year).filter((value) => value % 5 === 0), max])];
  const selected = rows.find((row) => row.year === year);

  return <div className="trend">
    <ul className="trend-legend" aria-label="Series">
      {drugs.map(({ name, color }) => <li key={name}><i style={{ background: color }} />{name}</li>)}
    </ul>
    <div className="chart-scroll" tabIndex={0} role="region" aria-label="Resistance chart">
      <svg viewBox="0 0 735 250" role="img" aria-labelledby={title}>
        <title id={title}>Annual gonococcal resistance percentages by antimicrobial</title>
        {[0, .25, .5, .75, 1].map((fraction) => <g key={fraction}>
          <line x1="45" x2="705" y1={y(limit * fraction)} y2={y(limit * fraction)} stroke="var(--line)" />
          <text x="38" y={y(limit * fraction) + 4} textAnchor="end">{percent(limit * fraction)}</text>
        </g>)}
        {yearTicks.map((tick) => <text key={tick} x={x(tick)} y="238" textAnchor="middle">{tick}</text>)}
        {selected && <line x1={x(year)} x2={x(year)} y1="28" y2="216" stroke="var(--subtle)" strokeDasharray="4 4" />}
        {drugs.map(({ name, color }) => {
          let previousYear = null;
          const points = rows.flatMap((row) => {
            if (!Number.isFinite(row[name])) return [];
            const command = previousYear === row.year - 1 ? 'L' : 'M';
            previousYear = row.year;
            return [command + x(row.year) + ' ' + y(row[name])];
          });
          return <g key={name}>
            <path d={points.join(' ')} stroke={color} strokeWidth="2.5" fill="none" />
            {rows.filter((row) => Number.isFinite(row[name])).map((row) => <circle key={row.year} cx={x(row.year)} cy={y(row[name])} r={row.year === year ? 4 : 1.6} fill={color} />)}
          </g>;
        })}
      </svg>
    </div>
    {selected && <dl className="inline-stats trend-stats">
      <div><dt>Scenario year</dt><dd>{year}</dd></div>
      {drugs.map(({ name }) => <div key={name}><dt>{name}</dt><dd>{percent(selected[name], 2)}</dd></div>)}
    </dl>}
    <details className="data-details"><summary>Read yearly data</summary>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Annual resistance values"><table>
        <thead><tr><th scope="col">Year</th>{drugs.map(({ name }) => <th key={name} scope="col">{name}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row.year}><th scope="row">{row.year}</th>
          {drugs.map(({ name }) => <td key={name} className="numeric">{percent(row[name], 2)}</td>)}
        </tr>)}</tbody>
      </table></div>
    </details>
  </div>;
}
