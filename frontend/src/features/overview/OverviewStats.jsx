
import { ChartNoAxesCombined, Database, FlaskConical, Layers3 } from 'lucide-react';
import { number, percent } from '../../lib/format.js';

export function OverviewStats({ health, metrics, cohort }) {
  const summary = metrics?.metrics_summary;
  const verified = cohort?.total_verified ?? health?.verified_cohort_size ?? summary?.total_dataset_size;
  const cohortDesc = cohort?.cohort_label
    ?? (summary?.dataset_name === 'derm1m_danderm' || verified === 2444
      ? 'Derm1M + DanDerm curated STI cohort'
      : summary?.dataset_name === 'derm1m' || verified === 2383
        ? 'Derm1M curated STI cohort'
        : 'STIAtlas research cohort');
  const classCount = cohort?.classes?.length
    ?? (summary?.multimodal_fusion?.per_class ? Object.keys(summary.multimodal_fusion.per_class).length : undefined);
  const accPct = summary?.multimodal_fusion?.accuracy != null
    ? summary.multimodal_fusion.accuracy * 100
    : undefined;
  const cards = [
    { label: 'Verified images', value: number(verified), description: cohortDesc, icon: Database, accent: 'violet', page: 'cohort' },
    { label: 'Condition classes', value: number(classCount), description: 'Lesion classification labels', icon: Layers3, accent: 'rose', page: 'cohort' },
    { label: 'Held-out accuracy', value: percent(accPct, 2), description: 'Multimodal fusion model', icon: ChartNoAxesCombined, accent: 'green', page: 'benchmarks' },
    { label: 'Test samples', value: number(summary?.test_samples), description: 'Held-out evaluation cohort', icon: FlaskConical, accent: 'amber', page: 'benchmarks' },
  ];

  return <div className="overview-stats" aria-label="Research metrics">
    {cards.map(({ label, value, description, icon: Icon, accent, page }) => (
      <a key={label} href={'#' + page} className="metric-card">
        <span className={'tile-icon ' + accent}><Icon size={19} aria-hidden="true" /></span>
        <span className="metric-label">{label}</span>
        <strong>{value}</strong>
        <small>{description}</small>
      </a>
    ))}
  </div>;
}
