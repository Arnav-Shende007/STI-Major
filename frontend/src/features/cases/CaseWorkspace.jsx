
import { useState } from 'react';
import { useTask } from '../../hooks/useTask.js';
import { runCaseAnalysis } from './runCaseAnalysis.js';
import { Pipeline } from '../pipeline/Pipeline.jsx';
import { CaseWorkbench } from './CaseWorkbench.jsx';
import { ProcessingTrace } from './ProcessingTrace.jsx';

export function CaseWorkspace({ page }) {
  const [source, setSource] = useState(null);
  const task = useTask(runCaseAnalysis);
  const traceKey = source?.datasetId ?? source?.name ?? source?.id ?? 'empty';
  const inWorkbench = page === 'cases';

  return <>
    <div hidden={!inWorkbench}>
      <CaseWorkbench active={inWorkbench} task={task} source={source} onSourceChange={setSource} traceKey={traceKey} />
    </div>
    {!inWorkbench && <Pipeline caseTrace={<ProcessingTrace key={traceKey} source={source} task={task} linkToCases />} />}
  </>;
}
