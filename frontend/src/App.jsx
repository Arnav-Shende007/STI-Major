
import { Workspace } from './components/Workspace.jsx';
import { Surveillance } from './features/amr/Surveillance.jsx';
import { Benchmarks } from './features/benchmarks/Benchmarks.jsx';
import { CaseWorkbench } from './features/cases/CaseWorkbench.jsx';
import { Cohort } from './features/cohort/Cohort.jsx';
import { Overview } from './features/overview/Overview.jsx';
import { Pipeline } from './features/pipeline/Pipeline.jsx';
import { useResource } from './hooks/useResource.js';
import { useTheme } from './hooks/useTheme.js';
import { useWorkspacePage } from './hooks/useWorkspacePage.js';
import { api } from './lib/api.js';

export default function App() {
  const page = useWorkspacePage();
  const [theme, toggleTheme] = useTheme();
  const health = useResource(api.health);
  const metrics = useResource(api.metrics, page === 'overview' || page === 'benchmarks');
  const cohort = useResource(api.cohort, page === 'overview' || page === 'cohort');

  return <Workspace page={page} theme={theme} onTheme={toggleTheme} health={health}>
    {page === 'overview' && <Overview health={health} metrics={metrics} cohort={cohort} />}
    {page === 'cases' && <CaseWorkbench />}
    {page === 'pipeline' && <Pipeline />}
    {page === 'benchmarks' && <Benchmarks metrics={metrics} />}
    {page === 'amr' && <Surveillance />}
    {page === 'cohort' && <Cohort cohort={cohort} />}
  </Workspace>;
}
