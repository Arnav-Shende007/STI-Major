
import { Database, LoaderCircle } from 'lucide-react';
import { Feedback } from '../../components/Primitives.jsx';
import { tineaDemos } from './tineaDemos.js';

export function TineaDemoPicker({ task, onSelect }) {
  const selected = task.context?.datasetId;
  return <div className="demo-picker">
    <div><strong>Tinea demo images</strong><p>Three general-skin examples from the verified STIAtlas dataset.</p></div>
    <div className="demo-options" role="group" aria-label="Tinea dataset images">
      {tineaDemos.map((demo) => <button type="button" key={demo.datasetId} onClick={() => onSelect(demo)}
        className="demo-option" aria-pressed={selected === demo.datasetId}>
        {selected === demo.datasetId && task.status === 'loading'
          ? <LoaderCircle size={16} className="spinner" aria-hidden="true" />
          : <Database size={16} aria-hidden="true" />}
        <span>{demo.label}</span>
      </button>)}
    </div>
    {task.status === 'loading' && <p role="status">Loading the selected dataset image…</p>}
    {task.status === 'error' && <Feedback title="Could not load this demo image" retry={() => onSelect(task.context)} />}
    {task.status === 'ready' && <p className="demo-reference"><strong>Reference label</strong> Tinea <span>· General skin</span></p>}
  </div>;
}
