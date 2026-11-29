
import { Panel } from '../../components/Primitives.jsx';
import { percent, width } from '../../lib/format.js';

export function ScoreRows({ rows }) {
  return <ul className="score-rows">
    {rows.map(({ label, value, shown = percent(value), tone = 'violet' }) => (
      <li key={label} data-tone={tone}>
        <div><strong>{label}</strong><span className="numeric">{shown}</span></div>
        <span className="meter" aria-hidden="true"><i style={{ width: width(value) }} /></span>
      </li>
    ))}
  </ul>;
}

export function CaseScores({ result }) {
  return <Panel title="Model output" description="Ranked scores for the six categories available to this model.">
    <div className="model-prediction">
      <div><p className="eyebrow">Highest model score</p><h3>{result.display_name}</h3></div>
      <strong className="numeric">{percent(result.confidence)}</strong>
    </div>
    <div className="model-identifiers">
      {result.icd10 && <span><strong>ICD-10</strong> {result.icd10}</span>}
      {result.pathogen && <span><strong>Category context</strong> {result.pathogen}</span>}
    </div>
    <ScoreRows rows={(result.differential ?? []).map((item) => ({
      label: item.display_name, value: item.probability, tone: item.class_name === result.predicted_class ? 'violet' : 'muted',
    }))} />
    <p className="muted score-note">Model scores are uncalibrated and apply only to these six categories.</p>
  </Panel>;
}
