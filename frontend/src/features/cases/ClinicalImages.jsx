
import { useState } from 'react';
import { Eye, EyeOff, Image } from 'lucide-react';
import { percent } from '../../lib/format.js';

export function ImagePrivacy({ children, label = 'clinical images' }) {
  const [visible, setVisible] = useState(false);
  return <div className="image-privacy">
    <button className="button button-secondary" type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}>
      {visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
      {visible ? 'Hide ' : 'Show '}{label}
    </button>
    {visible && children}
  </div>;
}

export function ClinicalImages({ result }) {
  const [mode, setMode] = useState('comparison');
  const [opacity, setOpacity] = useState(65);
  return <ImagePrivacy>
    <div className="image-controls" role="group" aria-label="Explanation display">
      <button className="button button-secondary" type="button" aria-pressed={mode === 'comparison'} onClick={() => setMode('comparison')}>Side by side</button>
      <button className="button button-secondary" type="button" aria-pressed={mode === 'blend'} onClick={() => setMode('blend')}>Blend overlay</button>
    </div>
    {mode === 'comparison' ? <div className="image-grid">
      {[
        ['Original image', result.original_image_base64],
        ['Grad-CAM heatmap', result.heatmap_base64],
        ['Contour overlay', result.contour_base64],
      ].map(([label, source]) => <figure key={label}>
        {source ? <img src={source} alt={label} /> : <Image aria-hidden="true" />}
        <figcaption>{label}</figcaption>
      </figure>)}
    </div> : <div className="image-blend">
      <figure className="blend-frame">
        <img src={result.original_image_base64} alt="Original clinical image" />
        <img src={result.heatmap_base64} alt="Grad-CAM heatmap overlay" style={{ opacity: opacity / 100 }} />
      </figure>
      <label className="field"><span>Heatmap opacity {opacity}%</span><input type="range" min="0" max="100" value={opacity} onChange={(event) => setOpacity(Number(event.target.value))} /></label>
    </div>}
    <dl className="inline-stats">
      <div><dt>Highlighted area</dt><dd>{percent(result.coverage_pct, 2)}</dd></div>
      <div><dt>Contour centroid</dt><dd>{result.centroid?.join(', ') || 'Unavailable'}</dd></div>
    </dl>
  </ImagePrivacy>;
}
