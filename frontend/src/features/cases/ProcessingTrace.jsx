
import { useId, useState } from 'react';
import { Activity, Focus, Image, Layers3, ListChecks, ScanLine, SlidersHorizontal, Sparkles, Target, Timer } from 'lucide-react';
import { Panel } from '../../components/Primitives.jsx';
import { useImageStages } from './useImageStages.js';
import { PipelineTimeline, StageMetrics } from './PipelineTimeline.jsx';
import { TraceOutput } from './TraceOutput.jsx';

const stages = [
  { id: 'source', label: 'Source', icon: Image, title: 'Image intake', caption: 'Decode the case image into RGB and resolve the submitted context.' },
  { id: 'resize', label: 'Resize', icon: Focus, title: 'Preprocessing · Resize', caption: 'Resize the image to the evaluation input size of 224 × 224.' },
  { id: 'normalize', label: 'Normalize', icon: SlidersHorizontal, title: 'Preprocessing · Normalize and encode', caption: 'Normalize the RGB tensor and encode anatomical site, site group, and gender.' },
  { id: 'model_queue', label: 'Model queue', icon: Timer, title: 'Wait for the model', caption: 'Wait for exclusive access to the shared Grad-CAM hooks.' },
  { id: 'fusion', label: 'Fusion', icon: Layers3, title: 'Multimodal fusion', caption: 'The forward pass combines ResNet-18 visual features with the clinical metadata representation.' },
  { id: 'heatmap', label: 'Grad-CAM', icon: Sparkles, title: 'Grad-CAM activation', caption: 'Backpropagate the top class score and compute its spatial activation map.' },
  { id: 'contour', label: 'Contour', icon: ScanLine, title: 'Saliency contour', caption: 'Threshold the activation map and report the highlighted area and centroid.' },
  { id: 'attribution', label: 'Attribution', icon: Target, title: 'Modality attribution', caption: 'Measure gradient sensitivity for the image, anatomical site, and gender inputs.' },
  { id: 'amr', label: 'AMR', icon: Activity, title: 'AMR research ranking', caption: 'Score candidates using the predicted class and the submitted surveillance context.' },
  { id: 'response', label: 'Response', icon: ListChecks, title: 'Response assembly', caption: 'Attach the remaining research metadata and complete the result.' },
];

export function ProcessingTrace({ source, task, linkToCases = false }) {
  const [selected, setSelected] = useState(null);
  const [imagesVisible, setImagesVisible] = useState(false);
  const details = useId();
  const progress = task.progress;
  const result = task.data ?? progress?.outputs;
  const live = progress?.mode === 'live';
  const processing = task.status === 'loading';
  const activeStage = stages.find(({ id }) => id === progress?.activeStage);
  const stage = stages.find(({ id }) => id === selected) ??
    ((processing && activeStage) || (task.data && stages.find(({ id }) => id === 'fusion')) || stages[0]);
  const sourceName = source?.title ?? source?.name;
  const browserPreview = imagesVisible && !live;
  const preview = useImageStages(browserPreview ? source?.image ?? result?.original_image_base64 : null,
    browserPreview ? result?.original_image_base64 : null);
  const status = {
    idle: source ? 'Source selected' : 'Ready for a case',
    loading: activeStage ? activeStage.title + ' running' : 'Waiting for Flask',
    ready: 'Results available',
    error: 'Analysis interrupted',
  }[task.status];

  return <Panel title="Image processing trace" description="Watch server stages and inspect the outputs as they arrive."
    className="processing-trace">
    <div className="trace-banner" data-status={task.status}>
      <div className="trace-orbit" aria-hidden="true"><div /><ScanLine size={23} /></div>
      <div className="trace-banner-copy">
        <strong role="status">{status}</strong>
        <p>{progress?.mode === 'legacy' ? 'This server returns the final response only. Start the live server to measure each stage.' :
          processing ? (live ? 'Connected to the live timing stream.' : 'Opening the analysis stream.') :
            task.data ? 'Select a stage to review its measured time and output.' :
              source ? 'Run analysis for ' + (sourceName || 'this case') + '.' : 'Begin with a benchmark, Tinea demo, or upload.'}</p>
      </div>
      <div className="trace-banner-actions">
        {linkToCases && !source && <a className="trace-jump" href="#cases">Open case workbench</a>}
        {processing && live && selected && <button type="button" className="trace-jump" onClick={() => setSelected(null)}>Follow run</button>}
        {task.data && stage.id !== 'heatmap' &&
          <button type="button" className="trace-jump" onClick={() => setSelected('heatmap')}>Inspect heatmap</button>}
      </div>
    </div>
    <PipelineTimeline stages={stages} selected={stage.id} details={details} progress={progress}
      interrupted={task.status === 'error'} onSelect={setSelected} />
    <section className="trace-detail" id={details} aria-label={stage.title}>
      <header><div><h3>{stage.title}</h3><p>{stage.caption}</p></div>
        {imagesVisible && <button type="button" className="button-quiet" onClick={() => setImagesVisible(false)}>Hide trace images</button>}
      </header>
      <StageMetrics entry={progress?.stages?.[stage.id]} />
      <TraceOutput stage={stage.id} result={result} source={source} preview={preview} loading={processing} live={live}
        imagesVisible={imagesVisible} onShowImages={() => setImagesVisible(true)} />
    </section>
  </Panel>;
}
