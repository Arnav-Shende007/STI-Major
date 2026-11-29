
import { GitFork, ScanLine } from 'lucide-react';
import { Feedback, PageIntro, Panel, ResearchNote } from '../../components/Primitives.jsx';
import { useResource } from '../../hooks/useResource.js';
import { useTask } from '../../hooks/useTask.js';
import { api } from '../../lib/api.js';
import { casePayload } from '../../lib/clinical.js';
import { RegimenTable } from '../amr/RegimenTable.jsx';
import { CaseForm } from './CaseForm.jsx';
import { CaseScores, ScoreRows } from './CaseScores.jsx';
import { ClinicalImages } from './ClinicalImages.jsx';

export function CaseWorkbench() {
  const cases = useResource(api.cases);
  const task = useTask(api.diagnose);
  const result = task.data;
  const attribution = result?.modality_attribution;

  return <>
    <PageIntro label="Clinical research" title="Case workbench" description="Run a case, inspect the model scores and see what contributed to the output." />
    <div className="stack">
      <ResearchNote>Research use only. Use a de-identified photo or a benchmark case. Images are sent to the configured analysis server when you run a case.</ResearchNote>
      <div className="case-layout">
        <CaseForm cases={cases} task={task.status} onReset={task.reset}
          onRun={(context, source) => task.execute(casePayload(context, source), { year: context.year })} />
        <div className="stack case-result">
          {task.status === 'idle' && <Panel className="empty-case">
            <span className="tile-icon violet"><ScanLine size={22} aria-hidden="true" /></span>
            <h2>Ready for case analysis</h2><p>Choose a benchmark or upload an image, then run the analysis to see the model’s results.</p>
            <a className="button-quiet" href="#pipeline"><GitFork size={16} aria-hidden="true" /> See what happens during analysis</a>
          </Panel>}
          {task.status === 'loading' && <Panel><Feedback title="Analyzing the case" loading>The server is running inference and preparing model explanations.</Feedback></Panel>}
          {task.status === 'error' && <Panel><Feedback title="Case analysis failed">Check the API connection and use Run analysis to try again.</Feedback></Panel>}
          {task.status === 'ready' && <>
            <CaseScores result={result} />
            <Panel title="Model explanations" description="Grad-CAM highlights areas associated with the model score.">
              {attribution && <ScoreRows rows={[
                { label: 'Visual image', value: attribution.visual_pct },
                { label: 'Anatomical site', value: attribution.site_pct },
                { label: 'Recorded gender', value: attribution.gender_pct },
              ]} />}
              <ClinicalImages result={result} />
            </Panel>
            <Panel title="AMR research rankings" description={'Scenario year ' + task.context.year + ' · Model output for research review'}>
              <RegimenTable rows={result.recommendations} />
            </Panel>
          </>}
        </div>
      </div>
    </div>
  </>;
}
