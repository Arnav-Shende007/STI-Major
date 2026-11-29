
import { Link2 } from 'lucide-react';
import { percent, number } from '../../lib/format.js';
import { ScoreRows } from './CaseScores.jsx';
import { MODEL_SIZE, RGB_CHANNELS } from './imageStages.js';

function TraceImage({ image, label, provenance, description }) {
  return <figure className="trace-image">
    <div className="trace-image-frame"><img src={image} alt={label} /></div>
    <figcaption><span className="trace-origin">{provenance}</span><strong>{label}</strong><p>{description}</p></figcaption>
  </figure>;
}

export function TraceOutput({ stage, result, source, preview, loading, imagesVisible, onShowImages }) {
  const photo = result?.original_image_base64 ?? source?.image ?? source?.image_thumb;
  const hasInput = Boolean(source || photo);

  if (['source', 'resize', 'normalize', 'heatmap', 'contour'].includes(stage)) {
    const isPreview = stage === 'resize' || stage === 'normalize';
    const isServer = stage === 'heatmap' || stage === 'contour';
    if (isServer && !(stage === 'heatmap' ? result?.heatmap_base64 : result?.contour_base64)) {
      return <p className="trace-hint">The overlay appears when Flask returns the case analysis.</p>;
    }
    if (!photo) return <p className="trace-hint">Select a benchmark, a Tinea demo, or an upload to inspect its image.</p>;
    if (isPreview && !source?.image && !result?.original_image_base64) {
      return <p className="trace-hint">Run the benchmark first. Flask returns the full-size image with the results.</p>;
    }
    if (!imagesVisible) return <div className="trace-privacy">
      <p className="trace-hint">Clinical imagery is hidden until you choose to reveal it.</p>
      <button className="button button-secondary" type="button" onClick={onShowImages}>Show trace images</button>
    </div>;

    if (isPreview && preview.status === 'loading') return <p className="trace-skeleton" role="status">Building the browser preview…</p>;
    if (isPreview && preview.status === 'error') return <p className="trace-hint">This image could not be prepared in the browser. Run the case to receive a decoded copy from Flask.</p>;
    if (stage === 'source') return <TraceImage image={photo} provenance={result?.original_image_base64 ? 'Flask response' : 'Case input'}
      label={result?.original_image_base64 ? 'Decoded source image' : source?.image ? 'Selected image' : 'Benchmark thumbnail'}
      description={preview.data ? number(preview.data.width) + ' × ' + number(preview.data.height) + ' source pixels in the browser preview.' :
        source?.image_thumb && !result?.original_image_base64 ? 'The benchmark API supplies a 180 × 135 thumbnail before the run.' : 'Image chosen for case analysis.'} />;
    if (stage === 'resize' && preview.data) return <TraceImage image={preview.data.resized} label="Resized RGB image" provenance="Browser preview"
      description={MODEL_SIZE + ' × ' + MODEL_SIZE + ' pixels. Browser interpolation can differ from Pillow’s resize.'} />;
    if (stage === 'normalize' && preview.data) return <>
      <TraceImage image={preview.data.normalized} label="Normalized RGB channels" provenance="Browser preview"
        description="Each channel uses the evaluation mean and standard deviation. Values from −3 to +3 map to the display range." />
      <dl className="trace-ranges">{RGB_CHANNELS.map(({ name }, index) => (
        <div key={name}><dt>{name}</dt><dd>{preview.data.ranges[index].min.toFixed(2)} to {preview.data.ranges[index].max.toFixed(2)}</dd></div>
      ))}</dl>
    </>;
    if (stage === 'heatmap') return <TraceImage image={result.heatmap_base64} label="Grad-CAM heatmap overlay" provenance="Flask response"
      description="The model’s class activation map is colored and blended with the source image." />;
    if (stage === 'contour') return <>
      <TraceImage image={result.contour_base64} label="Saliency contour overlay" provenance="Flask response"
        description="The server thresholds the activation map and draws the largest contour when one is present." />
      <dl className="inline-stats"><div><dt>Highlighted area</dt><dd>{percent(result.coverage_pct, 2)}</dd></div>
        <div><dt>Centroid</dt><dd>{result.centroid?.join(', ') || 'Unavailable'}</dd></div></dl>
    </>;
    return null;
  }

  if (!result) return <p className="trace-hint">{loading ? 'Waiting for the analysis response…' : hasInput ? 'Run analysis to inspect the values returned by Flask.' : 'Choose a case in the workbench to start.'}</p>;
  if (stage === 'fusion') return <div className="trace-data">
    <span className="trace-origin">Flask response</span>
    <ScoreRows rows={(result.differential ?? []).map(({ display_name, probability }) => ({ label: display_name, value: probability }))} />
    <p className="trace-hint">The API exposes class scores. Feature vectors and logits remain inside the model.</p>
  </div>;
  if (stage === 'attribution') {
    const attribution = result.modality_attribution;
    return <div className="trace-data">
      <span className="trace-origin">Flask response</span>
      {attribution ? <ScoreRows rows={[
        { label: 'Image features', value: attribution.visual_pct },
        { label: 'Anatomical site', value: attribution.site_pct },
        { label: 'Recorded gender', value: attribution.gender_pct },
      ]} /> : <p className="trace-hint">The service returned no attribution values.</p>}
    </div>;
  }
  const rows = result.recommendations ?? [];
  return <div className="trace-data">
    <span className="trace-origin">Flask response</span>
    {rows.length ? <><p>{number(rows.length)} research candidates ranked by the AMR service.</p>
      <ol className="trace-candidates">{rows.slice(0, 3).map((row) => <li key={row.rank}><span>{row.name}</span><strong>{number(row.suitability_score, 1)} / 100</strong></li>)}</ol></> :
      <p className="trace-hint">The service returned no ranked candidates for this result.</p>}
    <a className="button-quiet" href="#cases" onClick={(event) => {
      const rankings = document.getElementById('case-rankings');
      if (rankings?.getClientRects().length) {
        event.preventDefault();
        rankings.scrollIntoView({ block: 'start' });
        rankings.focus({ preventScroll: true });
      }
    }}><Link2 size={14} aria-hidden="true" /> Open workbench rankings</a>
  </div>;
}
