
import { useEffect, useState } from 'react';
import { RotateCcw, ScanLine, X } from 'lucide-react';
import { Panel, Resource, SelectField } from '../../components/Primitives.jsx';
import { useTask } from '../../hooks/useTask.js';
import { CONDITIONS, DEFAULT_CONTEXT, SITES } from '../../lib/clinical.js';
import { ImagePrivacy } from './ClinicalImages.jsx';
import { ContextFields } from './ContextFields.jsx';
import { ImageUpload } from './ImageUpload.jsx';
import { TineaDemoPicker } from './TineaDemoPicker.jsx';
import { loadTineaDemo } from './tineaDemos.js';

const modes = [['preset', 'Benchmark case'], ['demo', 'Tinea demos'], ['upload', 'Upload image']];

export function CaseForm({ cases, task, onRun, onReset, onSourceChange }) {
  const [context, setContext] = useState(DEFAULT_CONTEXT);
  const [mode, setMode] = useState('preset');
  const [caseId, setCaseId] = useState('');
  const [upload, setUpload] = useState(null);
  const [pending, setPending] = useState(false);
  const demo = useTask(loadTineaDemo);
  const preset = cases.data?.find(({ id }) => id === caseId);
  const source = mode === 'preset' ? preset : mode === 'demo' ? demo.data : upload;

  useEffect(() => { onSourceChange(source ?? null); }, [onSourceChange, source]);

  function clear() {
    setCaseId('');
    setUpload(null);
    setPending(false);
    setContext(DEFAULT_CONTEXT);
    demo.reset();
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

  function selectDemo(example) {
    setContext((current) => ({ ...current, site: SITES[1], gender: example.gender }));
    onReset();
    demo.execute(example, example);
  }

  return <Panel title="Case inputs" description="Choose an image and review the context before running analysis.">
    <form className="stack case-form" onSubmit={(event) => {
      event.preventDefault();
      if (source && task !== 'loading' && !pending) onRun(context, source);
    }}>
      <div className="segmented" role="group" aria-label="Image source">
        {modes.map(([id, label]) => <button key={id} type="button" aria-pressed={mode === id} onClick={() => {
          if (mode !== id) {
            clear();
            setMode(id);
          }
        }}>{label}</button>)}
      </div>
      {mode === 'preset' && <Resource state={cases} name="benchmark cases">{(items) => items?.length ? <>
        <SelectField label="Benchmark case" value={caseId} onChange={(event) => selectCase(event.target.value)}>
          <option value="">Select a case</option>
          {items.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </SelectField>
        {preset && <div className="preset-details">
          <p><strong>Reference label</strong> {CONDITIONS[preset.actual_class] || preset.actual_class}</p>
          <p>{preset.clinical_note}</p>{preset.symptoms && <p>{preset.symptoms}</p>}
          {preset.image_thumb && <ImagePrivacy key={preset.id} label="benchmark photo"><img src={preset.image_thumb} alt="Benchmark clinical photograph" /></ImagePrivacy>}
        </div>}
      </> : <p className="muted">The service returned no benchmark cases.</p>}</Resource>}
      {mode === 'demo' && <TineaDemoPicker task={demo} onSelect={selectDemo} />}
      {mode === 'upload' && <ImageUpload source={upload}
        onChange={(selected) => { setUpload(selected); onReset(); }} onPending={setPending} />}
      <ContextFields context={context} onChange={(update) => {
        setContext((current) => ({ ...current, ...update }));
        onReset();
      }} />
      <div className="case-actions">
        <button className="button button-primary" type="submit" disabled={!source || pending || task === 'loading'}>
          <ScanLine size={17} aria-hidden="true" /> {task === 'loading' ? 'Analyzing…' : 'Run analysis'}
        </button>
        {task === 'loading' && <button className="button button-secondary" type="button" onClick={onReset}>
          <X size={16} aria-hidden="true" /> Stop waiting
        </button>}
        <button className="button button-secondary" type="button" onClick={clear} disabled={pending}>
          <RotateCcw size={16} aria-hidden="true" /> Clear case
        </button>
      </div>
    </form>
  </Panel>;
}
