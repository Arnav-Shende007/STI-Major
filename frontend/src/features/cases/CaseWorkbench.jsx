
import { Feedback, PageIntro, Panel, ResearchNote } from '../../components/Primitives.jsx';
import { useResource } from '../../hooks/useResource.js';
import { api } from '../../lib/api.js';
import { casePayload } from '../../lib/clinical.js';
import { RegimenTable } from '../amr/RegimenTable.jsx';
import { CaseForm } from './CaseForm.jsx';
import { CaseScores } from './CaseScores.jsx';
import { ClinicalImages } from './ClinicalImages.jsx';
import { ProcessingTrace } from './ProcessingTrace.jsx';

export function CaseWorkbench({ active, task, source, onSourceChange, traceKey }) {
  const cases = useResource(api.cases, active);
  const result = task.data;
  return <>
    <PageIntro label="Clinical research" title="Case workbench" description="Follow an image through preparation, model inference, and explainable results." />
    <div className="stack">
      <ResearchNote>Research use only. Use a de-identified photo, a benchmark, or a dataset demo. Run analysis sends the selected image and context to the configured server.</ResearchNote>
      <div className="case-layout">
        <CaseForm cases={cases} task={task.status} onReset={task.reset} onSourceChange={onSourceChange}
          onRun={(context, selection) => {
            onSourceChange(selection);
            task.execute(casePayload(context, selection), { year: context.year });
          }} />
        <div className="stack case-result">
          <ProcessingTrace key={traceKey} source={source} task={task} />
          {task.status === 'error' && <Feedback title="Case analysis failed">Check the API connection, then select Run analysis to retry.</Feedback>}
          {result && <>
            <CaseScores result={result} />
            <Panel title="Image comparison" description="Compare the source, Grad-CAM overlay, and contour side by side or blend the heatmap over the source.">
              <ClinicalImages result={result} />
            </Panel>
            <div id="case-rankings" tabIndex={-1}>
              <Panel title="AMR research rankings" description={'Scenario year ' + task.context.year + ' · Model output for research review'}>
                <RegimenTable rows={result.recommendations} />
              </Panel>
            </div>
          </>}
        </div>
      </div>
    </div>
  </>;
}
