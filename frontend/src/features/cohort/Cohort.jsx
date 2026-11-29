
import { PageIntro, Panel, Resource } from '../../components/Primitives.jsx';
import { number, percent, width } from '../../lib/format.js';

function Distribution({ rows, nameKey, total }) {
  if (!rows?.length) return <p className="muted">The service returned no distribution data.</p>;
  return <ul className="distribution">
    {rows.map((row) => {
      const share = total > 0 ? (row.count / total) * 100 : null;
      return <li key={row[nameKey]}>
        <div><strong>{row[nameKey]}</strong><span className="numeric">{number(row.count)} <small>({percent(share)})</small></span></div>
        <span className="meter" aria-hidden="true"><i style={{ width: width(share) }} /></span>
      </li>;
    })}
  </ul>;
}

export function Cohort({ cohort }) {
  return <>
    <PageIntro label="Data provenance" title="Cohort audit" description="Review the verified STIAtlas image cohort by modeled condition and anatomical site." />
    <Resource state={cohort} name="cohort statistics">{(data) => {
      const total = data?.total_verified;
      const siteTotal = (data?.sites ?? []).reduce((sum, row) => sum + row.count, 0);
      return <div className="stack">
        <Panel title="Verified image cohort" description="STIAtlas · Melbourne Sexual Health Centre"
          action={<a className="button button-secondary" href="#pipeline">Explore the data pipeline</a>}>
          <strong className="large-value">{number(total)}</strong>
          <p className="muted">Images represented across {number(data?.classes?.length)} condition classes.</p>
        </Panel>
        <div className="grid-two">
          <Panel title="Condition distribution" description="Share of all verified images."><Distribution rows={data?.classes} nameKey="name" total={total} /></Panel>
          <Panel title="Anatomical site groups" description="Share of all verified images.">
            <Distribution rows={data?.sites} nameKey="region" total={total} />
            {Number.isFinite(total) && siteTotal !== total && <p className="muted cohort-note">The reported site groups account for {number(siteTotal)} of {number(total)} verified images.</p>}
          </Panel>
        </div>
      </div>;
    }}</Resource>
  </>;
}
