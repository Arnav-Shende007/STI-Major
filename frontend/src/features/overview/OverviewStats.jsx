
import { ChartNoAxesCombined, Database, FlaskConical, Layers3 } from 'lucide-react';
import { number, percent } from '../../lib/format.js';

export function OverviewStats({ health, metrics, cohort }) {
  const summary = metrics?.metrics_summary;
  const verified = cohort?.total_verified ?? health?.verified_cohort_size ?? summary?.total_dataset_size;
  const cards = [
    { label: 'Verified images', value: number(verified), description: 'STIAtlas research cohort', icon: Database, accent: 'violet', page: 'cohort' },
    { label: 'Condition classes', value: number(cohort?.classes?.length), description: 'Lesion classification labels', icon: Layers3, accent: 'rose', page: 'cohort' },
    { label: 'Held-out accuracy', value: percent(summary?.multimodal_fusion?.accuracy * 100, 2), description: 'Multimodal fusion model', icon: ChartNoAxesCombined, accent: 'green', page: 'benchmarks' },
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
