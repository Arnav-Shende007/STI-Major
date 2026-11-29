
import { useState } from 'react';
import { ChevronRight, Database, GitFork, ScanLine } from 'lucide-react';
import { PageIntro, Panel } from '../../components/Primitives.jsx';
import { inferenceStages } from './inferenceStages.js';
import { surveillanceStages, trainingStages } from './offlineStages.js';

const workflows = [
  { title: 'Case inference', icon: ScanLine, stages: inferenceStages },
  { title: 'Dataset and training', icon: Database, stages: trainingStages },
  { title: 'AMR surveillance', icon: GitFork, stages: surveillanceStages },
];

const handoffs = [
  { from: 'Derm1M & STIAtlas → model training', data: '2,383 audited clinical/academic images, six condition labels and 19-d structured metadata vectors; STIAtlas provides benchmark cases.' },
  { from: 'Training → case inference', data: 'The exported multimodal checkpoint supplies Flask with the trained classifier.' },
  { from: 'CDC GISP → AMR scoring', data: '2,511 historical resistance observations (2000–2023) feed eligible model candidates and the trends chart.' },
  { from: 'Case inference → AMR scoring', data: 'The highest-scoring class and scenario flags determine the candidate set and ranking inputs.' },
];

export function Pipeline({ caseTrace }) {
  const [workflowIndex, setWorkflowIndex] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const workflow = workflows[workflowIndex];
  const stage = workflow.stages[stageIndex];
  return <>
    <PageIntro label="System architecture" title="Data pipeline" description="See where the data comes from, how the model runs, and what Flask returns to the workbench." />
    {caseTrace && <div className="pipeline-trace">{caseTrace}</div>}
    <Panel title="Workflow explorer" description="Choose a workflow and select a stage to see its inputs, outputs and code."
      className="pipeline">
      <div className="workflow-picker" role="group" aria-label="Workflow">
        {workflows.map(({ title, icon: Icon }, index) => (
          <button className="button button-secondary" key={title} type="button" aria-pressed={workflowIndex === index} onClick={() => {
            setWorkflowIndex(index);
            setStageIndex(0);
          }}><Icon size={18} aria-hidden="true" />{title}</button>
        ))}
      </div>
      <div className="pipeline-layout">
        <ol className="pipeline-list" aria-label={workflow.title + ' stages'}>
          {workflow.stages.map(({ title }, index) => (
            <li key={title}><button type="button" aria-current={stageIndex === index ? 'step' : undefined}
              aria-controls="pipeline-stage-details" onClick={() => setStageIndex(index)}>
              <span className="stage-index">{index + 1}</span><span>{title}</span><ChevronRight size={16} aria-hidden="true" />
            </button></li>
          ))}
        </ol>
        <section className="stage-details" id="pipeline-stage-details" aria-live="polite">
          <p className="eyebrow">Stage {stageIndex + 1} of {workflow.stages.length}</p>
          <h3>{stage.title}</h3><p>{stage.detail}</p>
          <dl><div><dt>Inputs</dt><dd>{stage.input}</dd></div><div><dt>Outputs</dt><dd>{stage.output}</dd></div>
            <div><dt>Implementation</dt><dd><code>{stage.source}</code></dd></div></dl>
          {stage.link && <a className="button button-secondary" href={'#' + stage.link.page}>{stage.link.label}</a>}
        </section>
      </div>
    </Panel>
    <Panel title="Data handoffs" className="pipeline-handoffs">
      <dl>
        {handoffs.map(({ from, data }) => <div key={from}><dt>{from}</dt><dd>{data}</dd></div>)}
      </dl>
    </Panel>
  </>;
}
