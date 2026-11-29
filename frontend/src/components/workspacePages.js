import { Activity, ChartNoAxesCombined, Database, GitFork, LayoutDashboard, ScanLine } from 'lucide-react';

export const pages = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'cases', label: 'Case workbench', icon: ScanLine },
  { key: 'pipeline', label: 'Data pipeline', icon: GitFork },
  { key: 'benchmarks', label: 'Model benchmarks', icon: ChartNoAxesCombined },
  { key: 'amr', label: 'AMR surveillance', icon: Activity },
  { key: 'cohort', label: 'Cohort audit', icon: Database },
];
