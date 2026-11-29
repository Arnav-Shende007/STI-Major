
import { useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { CheckboxField, Feedback, PageIntro, Panel, ResearchNote, Resource, SelectField } from '../../components/Primitives.jsx';
import { useResource } from '../../hooks/useResource.js';
import { useTask } from '../../hooks/useTask.js';
import { api } from '../../lib/api.js';
import { CONDITIONS, simulationPayload, YEARS } from '../../lib/clinical.js';
import { RegimenTable } from './RegimenTable.jsx';
import { TrendChart } from './TrendChart.jsx';

const defaults = { condition: 'Early_Syphilis', year: 2023, allergy: false, pregnancy: false };

export function Surveillance() {
  const trend = useResource(api.trends);
  const task = useTask(api.recommendations);
  const [scenario, setScenario] = useState(defaults);

  function change(next) {
    setScenario((current) => ({ ...current, ...next }));
    task.reset();
  }

  return <>
    <PageIntro label="Resistance research" title="AMR surveillance" description="Explore historical antimicrobial resistance and compare modeled research scenarios." />
    <div className="stack">
      <ResearchNote>These historical observations describe gonococcal surveillance. The simulator uses a mix of surveillance and configured values and is for research review only.</ResearchNote>
      <Panel title="Historical resistance trends" description="CDC Gonococcal Isolate Surveillance Project · Annual resistance percentages">
        <Resource state={trend} name="resistance trends">{(rows) => <TrendChart data={rows} year={scenario.year} />}</Resource>
      </Panel>
      <Panel title="Research scenario simulator" description="Change the inputs used by the existing AMR ranking service.">
        <form className="stack" onSubmit={(event) => {
          event.preventDefault();
          task.execute(simulationPayload(scenario), scenario);
        }}>
          <div className="grid-two">
            <SelectField label="Model condition" value={scenario.condition} onChange={(event) => change({ condition: event.target.value })}>
              {Object.entries(CONDITIONS).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
            </SelectField>
            <SelectField label="Surveillance year" value={scenario.year} onChange={(event) => change({ year: Number(event.target.value) })}>
              {YEARS.map((year) => <option key={year}>{year}</option>)}
            </SelectField>
          </div>
          <fieldset className="context-flags"><legend>Research scenario flags</legend>
            <CheckboxField checked={scenario.allergy} onChange={(event) => change({ allergy: event.target.checked })}>Penicillin allergy</CheckboxField>
            <CheckboxField checked={scenario.pregnancy} onChange={(event) => change({ pregnancy: event.target.checked })}>Pregnancy</CheckboxField>
          </fieldset>
          <div><button className="button button-primary" type="submit" disabled={task.status === 'loading'}><FlaskConical size={17} aria-hidden="true" /> Run scenario</button></div>
        </form>
      </Panel>
      {task.status !== 'idle' && <Panel title="Ranked research candidates" description={CONDITIONS[task.context.condition] + ' · ' + task.context.year}>
        {task.status === 'ready' && <RegimenTable rows={task.data} />}
        {task.status === 'loading' && <Feedback title="Scoring research candidates" loading />}
        {task.status === 'error' && <Feedback title="Could not score this scenario" retry={() => task.execute(simulationPayload(scenario), scenario)}>Check the API connection and try again.</Feedback>}
      </Panel>}
    </div>
  </>;
}
