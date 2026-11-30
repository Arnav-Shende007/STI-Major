
import { Link2 } from 'lucide-react';
import { percent, number } from '../../lib/format.js';
import { ScoreRows } from './CaseScores.jsx';
import { MODEL_SIZE, RGB_CHANNELS } from './imageStages.js';

const imageStages = new Set(['source', 'resize', 'normalize', 'heatmap', 'contour']);

function TraceImage({ image, label, provenance, description }) {
  return <figure className="trace-image">
    <div className="trace-image-frame"><img src={image} alt={label} /></div>
    <figcaption><span className="trace-origin">{provenance}</span><strong>{label}</strong><p>{description}</p></figcaption>
  </figure>;
}

function ChannelRanges({ ranges }) {
  return ranges && <dl className="trace-ranges">{RGB_CHANNELS.map(({ name }, index) => (
    <div key={name}><dt>{name}</dt><dd>{ranges[index].min.toFixed(2)} to {ranges[index].max.toFixed(2)}</dd></div>
  ))}</dl>;
}

function ImageOutput({ stage, result, source, preview, loading, live, imagesVisible, onShowImages }) {
  const photo = result?.original_image_base64 ?? source?.image ?? source?.image_thumb;
  const heatmap = result?.heatmap_base64 ?? result?.gradcam_map_base64;
  const serverPreview = stage === 'resize' ? result?.resized_image_base64 : result?.normalized_image_base64;
  const isPreview = stage === 'resize' || stage === 'normalize';

  if (!photo && !loading) return <p className="trace-hint">Choose a benchmark, a Tinea demo, or an upload to inspect its image.</p>;
  if ((!photo && loading) || (stage === 'heatmap' && !heatmap) || (stage === 'contour' && !result?.contour_base64) || (isPreview && live && !serverPreview)) {
    return <p className="trace-hint">{loading ? 'Waiting for this image artifact from Flask…' : 'Run analysis to obtain this image artifact.'}</p>;
  }
  if (isPreview && !live && !source?.image && !result?.original_image_base64) {
    return <p className="trace-hint">Run the benchmark to obtain the full-size image.</p>;
  }
  if (!imagesVisible) return <div className="trace-privacy">
    <p className="trace-hint">Clinical imagery is hidden until you choose to reveal it.</p>
    <button className="button button-secondary" type="button" onClick={onShowImages}>Show trace images</button>
  </div>;

  if (stage === 'source') return <TraceImage image={photo} provenance={result?.original_image_base64 ? 'Flask response' : 'Case input'}
    label={result?.original_image_base64 ? 'Decoded source image' : source?.image ? 'Selected image' : 'Benchmark thumbnail'}
    description="RGB source used to prepare the model input." />;

  if (isPreview) {
    if (!serverPreview && preview.status === 'loading') return <p className="trace-skeleton" role="status">Building the browser preview…</p>;
    if (!serverPreview && preview.status === 'error') return <p className="trace-hint">Run the case to obtain a decoded image for the browser preview.</p>;
    const provenance = serverPreview ? 'Server preprocessing' : 'Browser preview';
    if (stage === 'resize') return <TraceImage image={serverPreview ?? preview.data?.resized} label="Resized RGB image" provenance={provenance}
      description={MODEL_SIZE + ' × ' + MODEL_SIZE + ' pixels. ' + (serverPreview ? 'This is the image used by the server to construct the tensor.' : 'Browser interpolation can differ from Pillow’s resize.')} />;
    return <>
      <TraceImage image={serverPreview ?? preview.data?.normalized} label="Normalized RGB channels" provenance={provenance}
        description="Normalized RGB values from −3 to +3 map to the display range." />
      <ChannelRanges ranges={result?.normalized_rgb_ranges ?? preview.data?.ranges} />
    </>;
  }
  if (stage === 'heatmap') return <>
    <TraceImage image={heatmap} label={result?.heatmap_base64 ? 'Grad-CAM heatmap overlay' : 'Grad-CAM activation map'} provenance="Flask response"
      description={result?.heatmap_base64 ? 'The model’s activation map is colored and blended with the source image.' : 'The grayscale activation map from the model’s backward pass.'} />
    {result?.heatmap_base64 && result?.gradcam_map_base64 && <details className="trace-activation">
      <summary>View raw activation map</summary>
      <TraceImage image={result.gradcam_map_base64} label="Grad-CAM activation map" provenance="Flask response"
        description="The activation map before coloring and blending." />
    </details>}
  </>;
  return <>
    <TraceImage image={result.contour_base64} label="Saliency contour overlay" provenance="Flask response"
      description="The server thresholds the activation map and draws the largest contour when one is present." />
    <dl className="inline-stats"><div><dt>Highlighted area</dt><dd>{percent(result.coverage_pct, 2)}</dd></div>
      <div><dt>Centroid</dt><dd>{result.centroid?.join(', ') || 'Unavailable'}</dd></div></dl>
  </>;
}

export function TraceOutput({ stage, result, source, preview, loading, live, imagesVisible, onShowImages }) {
  if (imageStages.has(stage)) return <ImageOutput {...{ stage, result, source, preview, loading, live, imagesVisible, onShowImages }} />;

  if (stage === 'model_queue') return <p className="trace-hint">Queue time is reported separately from the model’s forward pass.</p>;
  if (stage === 'response') return <p className="trace-hint">{result?.guidelines ?
    'Research metadata and model outputs are available in the workbench.' : 'The server sends a completion event after all outputs.'}</p>;

  if (!result || (stage === 'fusion' && !result.differential) || (stage === 'attribution' && !result.modality_attribution) ||
    (stage === 'amr' && !result.recommendations)) {
    return <p className="trace-hint">{loading ? 'Waiting for this output from Flask…' : 'Run analysis to inspect this output.'}</p>;
  }
  if (stage === 'fusion') return <div className="trace-data">
    <span className="trace-origin">Flask response</span>
    <ScoreRows rows={result.differential.map(({ display_name, probability }) => ({ label: display_name, value: probability }))} />
  </div>;
  if (stage === 'attribution') {
    const attribution = result.modality_attribution;
    return <div className="trace-data">
      <span className="trace-origin">Flask response</span>
      <ScoreRows rows={[
        { label: 'Image features', value: attribution.visual_pct },
        { label: 'Anatomical site', value: attribution.site_pct },
        { label: 'Recorded gender', value: attribution.gender_pct },
      ]} />
    </div>;
  }
  const rows = result.recommendations;
  return <div className="trace-data">
    <span className="trace-origin">Flask response</span>
    {rows.length ? <><p>{number(rows.length)} research candidates ranked by the AMR service.</p>
      <ol className="trace-candidates">{rows.slice(0, 3).map((row) => <li key={row.rank}><span>{row.name}</span><strong>{number(row.suitability_score, 1)} / 100</strong></li>)}</ol></> :
      <p className="trace-hint">The service returned no ranked candidates for this result.</p>}
    {result.guidelines && <a className="button-quiet" href="#cases" onClick={(event) => {
      const rankings = document.getElementById('case-rankings');
      if (rankings?.getClientRects().length) {
        event.preventDefault();
        rankings.scrollIntoView({ block: 'start' });
        rankings.focus({ preventScroll: true });
      }
    }}><Link2 size={14} aria-hidden="true" /> Open workbench rankings</a>}
  </div>;
}
