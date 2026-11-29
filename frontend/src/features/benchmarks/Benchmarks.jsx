
import { PageIntro, Panel, ResearchNote, Resource } from '../../components/Primitives.jsx';
import { number, percent } from '../../lib/format.js';

const COLUMNS = ['Accuracy (%)', 'Macro F1', 'Macro Precision', 'Macro Recall'];

function MetricsTable({ rows }) {
  return <div className="table-wrap" tabIndex={0} role="region" aria-label="Model configuration metrics">
    <table><thead><tr><th scope="col">Configuration</th>
      {COLUMNS.map((field) => <th scope="col" key={field}>{field}</th>)}
    </tr></thead>
    <tbody>{rows.map((row) => <tr key={row['Architecture / Modalities']}>
      <th scope="row">{row['Architecture / Modalities']}</th>
      {COLUMNS.map((field) => <td key={field} className="numeric">
        {field === 'Accuracy (%)' ? percent(row[field], 2) : number(row[field], 4)}
      </td>)}
    </tr>)}</tbody></table>
  </div>;
}

export function Benchmarks({ metrics }) {
  return <>
    <PageIntro label="Evaluation" title="Model benchmarks" description="Compare the model configurations and explore performance across the six condition classes." />
    <Resource state={metrics} name="benchmark metrics">{(data) => {
      const summary = data?.metrics_summary;
      const fusion = summary?.multimodal_fusion;
      const perClass = Object.values(fusion?.per_class ?? {});
      const ablation = data?.ablation_study?.length ? data.ablation_study : summary?.ablation_study;
      return <div className="stack">
        <ResearchNote>These metrics describe a held-out research cohort. Use in care would require separate clinical validation.</ResearchNote>
        {fusion && <dl className="benchmark-metrics">
          {[
            ['Held-out accuracy', percent(fusion.accuracy * 100, 2)],
            ['Macro F1', number(fusion.macro_f1, 4)],
            ['Training samples', number(summary.train_samples)],
            ...(summary.val_samples > 0 ? [['Validation samples', number(summary.val_samples)]] : []),
            ['Test samples', number(summary.test_samples)],
          ].map(([label, value]) => <div className="panel" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>}
        <Panel title="Ablation study" description="Held-out test results for each model configuration.">
          {ablation?.length ? <MetricsTable rows={ablation} /> : <p className="muted">The ablation artifact is unavailable.</p>}
        </Panel>
        <div className="grid-two">
          <Panel title="Performance by condition" description="Multimodal model scores and held-out support.">
            {perClass.length ? <div className="table-wrap" tabIndex={0} role="region" aria-label="Per-class model metrics"><table>
              <thead><tr>{['Condition', 'Precision', 'Recall', 'F1', 'Cases'].map((field) => <th key={field} scope="col">{field}</th>)}</tr></thead>
              <tbody>{perClass.map((item) => <tr key={item.display_name}><th scope="row">{item.display_name}</th>
                {[item.precision, item.recall, item.f1_score, item.support].map((value, index) => <td key={['precision', 'recall', 'f1', 'support'][index]} className="numeric">{number(value, 4)}</td>)}
              </tr>)}</tbody>
            </table></div> : <p className="muted">Per-class scores are unavailable.</p>}
          </Panel>
          <Panel title="Confusion matrix" description="Actual conditions by model prediction.">
            {data?.confusion_matrix_base64 ? <img className="confusion" src={data.confusion_matrix_base64} alt="Held-out test confusion matrix. Exact values are available in the table below." /> : <p className="muted">The rendered matrix is unavailable.</p>}
            {fusion?.confusion_matrix?.length > 0 && perClass.length === fusion.confusion_matrix.length && <details className="data-details">
              <summary>Read matrix values</summary>
              <div className="table-wrap" tabIndex={0} role="region" aria-label="Confusion matrix values"><table>
                <thead><tr><th scope="col">Actual condition</th>{perClass.map(({ display_name }) => <th scope="col" key={display_name}>{display_name}</th>)}</tr></thead>
                <tbody>{fusion.confusion_matrix.map((row, index) => <tr key={perClass[index].display_name}>
                  <th scope="row">{perClass[index].display_name}</th>
                  {row.map((value, column) => <td key={perClass[column].display_name}>{number(value)}</td>)}
                </tr>)}</tbody>
              </table></div>
            </details>}
          </Panel>
        </div>
      </div>;
    }}</Resource>
  </>;
}
