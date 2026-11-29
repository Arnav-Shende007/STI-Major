
import { Activity, ChartNoAxesCombined, ChevronRight, Database, GitFork, Image, Layers3, ScanLine } from 'lucide-react';
import { Panel, ResearchNote } from '../../components/Primitives.jsx';
import { Hero } from './Hero.jsx';
import { OverviewStats } from './OverviewStats.jsx';

const steps = [
  { icon: Image, title: 'Clinical inputs', text: 'Lesion image and structured case context' },
  { icon: Layers3, title: 'Multimodal inference', text: 'Visual features fused with clinical metadata' },
  { icon: ScanLine, title: 'Explainable outputs', text: 'Differential scores, Grad-CAM and attribution' },
];
const destinations = [
  { icon: ChartNoAxesCombined, label: 'Model benchmarks', description: 'Compare model configurations', href: '#benchmarks' },
  { icon: Activity, label: 'AMR surveillance', description: 'Explore historical resistance trends', href: '#amr' },
  { icon: Database, label: 'Cohort audit', description: 'Review the dataset composition', href: '#cohort' },
];

export function Overview({ health, metrics, cohort }) {
  return <div className="overview stack">
    <Hero />
    <OverviewStats health={health.data} metrics={metrics.data} cohort={cohort.data} />
    {[metrics, cohort].some((resource) => resource.status === 'error') && <p className="availability-note">Some research metrics are unavailable. Open the relevant page to retry.</p>}
    <div className="overview-grid">
      <Panel title="How the model works" description="Follow a case from intake to results."
        action={<a className="button-quiet" href="#pipeline"><GitFork size={16} aria-hidden="true" /> Full pipeline</a>}>
        <ol className="overview-steps">
          {steps.map(({ icon: Icon, title, text }) => (
            <li key={title}><span className="tile-icon violet"><Icon size={17} aria-hidden="true" /></span><div><strong>{title}</strong><p>{text}</p></div></li>
          ))}
        </ol>
      </Panel>
      <Panel title="Research tools" description="Inspect the evidence behind the model.">
        <div className="overview-links">
          {destinations.map(({ icon: Icon, label, description, href }) => (
            <a key={href} href={href}><Icon size={18} aria-hidden="true" /><span><strong>{label}</strong><small>{description}</small></span><ChevronRight size={16} aria-hidden="true" /></a>
          ))}
        </div>
      </Panel>
    </div>
    <ResearchNote />
  </div>;
}
