
import { useId, useState } from 'react';
import { Activity, Focus, Image, Layers3, ScanLine, SlidersHorizontal, Sparkles, Target } from 'lucide-react';
import { Panel } from '../../components/Primitives.jsx';
import { useImageStages } from './useImageStages.js';
import { TraceOutput } from './TraceOutput.jsx';

const stages = [
  { id: 'source', label: 'Source', icon: Image, title: 'Image intake', caption: 'Inspect the original clinical image or the benchmark thumbnail.' },
  { id: 'resize', label: 'Resize', icon: Focus, title: 'Resize to 224 × 224', caption: 'Inspect the browser’s rendering at the model’s evaluation size.' },
  { id: 'normalize', label: 'Normalize', icon: SlidersHorizontal, title: 'Normalize RGB channels', caption: 'Inspect the browser’s channel values after applying the evaluation formula.' },
  { id: 'fusion', label: 'Fusion', icon: Layers3, title: 'Multimodal inference', caption: 'ResNet-18 visual features and clinical metadata feed the six-class classifier.' },
  { id: 'heatmap', label: 'Grad-CAM', icon: Sparkles, title: 'Grad-CAM activation', caption: 'Inspect regions associated with the highest-scoring class.' },
  { id: 'contour', label: 'Contour', icon: ScanLine, title: 'Saliency contour', caption: 'Inspect the contour, highlighted coverage, and centroid returned by the server.' },
  { id: 'attribution', label: 'Attribution', icon: Target, title: 'Modality attribution', caption: 'See the relative gradient sensitivity of image, site, and gender inputs.' },
  { id: 'amr', label: 'AMR', icon: Activity, title: 'AMR research scoring', caption: 'Review model-driven research rankings for the submitted context.' },
];

export function ProcessingTrace({ source, task, linkToCases = false }) {
  const [selected, setSelected] = useState('source');
  const [imagesVisible, setImagesVisible] = useState(false);
  const details = useId();
  const result = task.data;
  const sourceName = source?.title ?? source?.name;
  const stage = stages.find(({ id }) => id === selected);
  const processing = task.status === 'loading';
  const preview = useImageStages(imagesVisible ? source?.image ?? result?.original_image_base64 : null, imagesVisible ? result?.original_image_base64 : null);
  const status = {
    idle: source ? 'Source selected' : 'Ready for a case',
    loading: 'Waiting for Flask',
    ready: 'Results available',
    error: 'Analysis interrupted',
  }[task.status];

  return <Panel title="Image processing trace" description="Inspect the image, browser previews, and outputs returned for this case."
    className="processing-trace">
    <div className="trace-banner" data-status={task.status}>
      <div className="trace-orbit" aria-hidden="true"><div /><ScanLine size={23} /></div>
      <div className="trace-banner-copy">
        <strong role="status">{status}</strong>
        <p>{processing ? 'The server returns its artifacts together when the request finishes.' :
          result ? 'Select a stage to inspect its output.' :
            source ? 'Run analysis to obtain the model outputs for ' + (sourceName || 'this case') + '.' : 'Begin with a benchmark, Tinea demo, or upload.'}</p>
      </div>
      {linkToCases && !source && <a className="trace-jump" href="#cases">Open case workbench</a>}
      {result && selected !== 'heatmap' &&
        <button type="button" className="trace-jump" onClick={() => setSelected('heatmap')}>Inspect heatmap</button>}
    </div>
    <ol className="trace-stages" aria-label="Image processing stages">
      {stages.map(({ id, label, icon: Icon }) => (
        <li key={id}><button type="button" aria-current={id === selected ? 'step' : undefined} aria-controls={details} onClick={() => setSelected(id)}>
          <Icon size={16} aria-hidden="true" /><span>{label}</span>
        </button></li>
      ))}
    </ol>
    <section className="trace-detail" id={details} aria-label={stage.title}>
      <header><div><h3>{stage.title}</h3><p>{stage.caption}</p></div>
        {imagesVisible && <button type="button" className="button-quiet" onClick={() => setImagesVisible(false)}>Hide trace images</button>}
      </header>
      <TraceOutput stage={selected} result={result} source={source} preview={preview} loading={processing} imagesVisible={imagesVisible}
        onShowImages={() => setImagesVisible(true)} />
    </section>
  </Panel>;
}
