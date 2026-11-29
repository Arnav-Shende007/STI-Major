
import { useState } from 'react';
import { RotateCcw, ScanLine } from 'lucide-react';
import { Panel, Resource, SelectField } from '../../components/Primitives.jsx';
import { CONDITIONS, DEFAULT_CONTEXT } from '../../lib/clinical.js';
import { ImagePrivacy } from './ClinicalImages.jsx';
import { ContextFields } from './ContextFields.jsx';
import { ImageUpload } from './ImageUpload.jsx';

export function CaseForm({ cases, task, onRun, onReset }) {
  const [context, setContext] = useState(DEFAULT_CONTEXT);
  const [mode, setMode] = useState('preset');
  const [caseId, setCaseId] = useState('');
  const [upload, setUpload] = useState(null);
  const [pending, setPending] = useState(false);
  const preset = cases.data?.find(({ id }) => id === caseId);
  const source = mode === 'preset' ? preset : upload;

  function changeMode(next) {
    if (next === mode) return;
    setMode(next);
    setCaseId('');
    setUpload(null);
    setPending(false);
    setContext(DEFAULT_CONTEXT);
    onReset();
  }

  function selectCase(id) {
    const selected = cases.data.find((item) => item.id === id);
    setCaseId(id);
    setContext((current) => ({
      ...current,
      site: selected?.clean_site ?? DEFAULT_CONTEXT.site,
      gender: selected?.gender ?? DEFAULT_CONTEXT.gender,
    }));
    onReset();
  }

  return <Panel title="Case inputs" description="Load a benchmark or submit a de-identified image.">
    <form className="stack case-form" onSubmit={(event) => {
      event.preventDefault();
      if (source && task !== 'loading' && !pending) onRun(context, source);
    }}>
      <div className="segmented" role="group" aria-label="Image source">
        <button type="button" aria-pressed={mode === 'preset'} onClick={() => changeMode('preset')}>Benchmark case</button>
        <button type="button" aria-pressed={mode === 'upload'} onClick={() => changeMode('upload')}>Upload image</button>
      </div>
      {mode === 'preset' ? <Resource state={cases} name="benchmark cases">{(items) => items?.length ? <>
        <SelectField label="Benchmark case" value={caseId} onChange={(event) => selectCase(event.target.value)}>
          <option value="">Select a case</option>
          {items.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </SelectField>
        {preset && <div className="preset-details">
          <p><strong>Reference label</strong> {CONDITIONS[preset.actual_class] || preset.actual_class}</p>
          <p>{preset.clinical_note}</p>{preset.symptoms && <p>{preset.symptoms}</p>}
          {preset.image_thumb && <ImagePrivacy key={preset.id} label="benchmark photo"><img src={preset.image_thumb} alt="Benchmark clinical photograph" /></ImagePrivacy>}
        </div>}
      </> : <p className="muted">The service returned no benchmark cases.</p>}</Resource> :
        <ImageUpload source={upload} onChange={(selected) => { setUpload(selected); onReset(); }} onPending={setPending} />}
      <ContextFields context={context} onChange={(update) => {
        setContext((current) => ({ ...current, ...update }));
        onReset();
      }} />
      <div className="case-actions">
        <button className="button button-primary" type="submit" disabled={!source || pending || task === 'loading'}><ScanLine size={17} aria-hidden="true" /> Run analysis</button>
        <button className="button button-secondary" type="button" onClick={() => {
          setCaseId(''); setUpload(null); setContext(DEFAULT_CONTEXT); onReset();
        }} disabled={pending}><RotateCcw size={16} aria-hidden="true" /> Clear case</button>
      </div>
    </form>
  </Panel>;
}
