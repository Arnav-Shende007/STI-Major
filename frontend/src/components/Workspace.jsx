
import { Activity, BookOpen, ChartNoAxesCombined, Database, GitFork, HeartPulse, LayoutDashboard, Moon, ScanLine, Sun } from 'lucide-react';

export const pages = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'cases', label: 'Case workbench', icon: ScanLine },
  { key: 'pipeline', label: 'Data pipeline', icon: GitFork },
  { key: 'benchmarks', label: 'Model benchmarks', icon: ChartNoAxesCombined },
  { key: 'amr', label: 'AMR surveillance', icon: Activity },
  { key: 'cohort', label: 'Cohort audit', icon: Database },
];

export function Workspace({ page, theme, onTheme, health, children }) {
  const current = pages.find(({ key }) => key === page);
  const connected = health.status === 'ready' && health.data?.status === 'operational';
  const healthLabel = connected ? 'API connected' : health.status === 'loading' ? 'Connecting' : 'API unavailable';

  return (
    <div className="workspace">
      <a className="skip-link" href="#workspace-main" onClick={(event) => {
        event.preventDefault();
        document.getElementById('workspace-main')?.focus();
      }}>Skip to content</a>
      <aside className="rail">
        <a className="brand" href="#overview">
          <span className="brand-icon"><HeartPulse size={22} aria-hidden="true" /></span>
          <span><strong>NeuroSTI</strong><small>Sexual Health Research</small></span>
        </a>
        <nav className="rail-nav" aria-label="Workspace">
          <span className="rail-caption">Workspace</span>
          {pages.map(({ key, label, icon: Icon }) => (
            <a key={key} href={'#' + key} aria-current={key === page ? 'page' : undefined}>
              <Icon size={19} aria-hidden="true" /><span>{label}</span>
            </a>
          ))}
        </nav>
        <div className="rail-footer">
          <BookOpen size={17} aria-hidden="true" />
          <div><strong>Academic research</strong><small>For research and education</small></div>
        </div>
      </aside>
      <div className="workspace-body">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>{current.label}</strong></div>
          <div className="topbar-actions">
            <span className="connection" role="status"><i data-connected={connected} />{healthLabel}</span>
            {health.status === 'error' && <button className="button-quiet connection-retry" onClick={health.retry}>Retry</button>}
            <button className="icon-button" type="button" aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={onTheme}>
              {theme === 'dark' ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
            </button>
          </div>
        </header>
        <main className="page-shell" id="workspace-main" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
