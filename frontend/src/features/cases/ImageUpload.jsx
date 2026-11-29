
import { useEffect, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { IMAGE_ACCEPT, readImage } from '../../lib/readImage.js';
import { ImagePrivacy } from './ClinicalImages.jsx';

export function ImageUpload({ source, onChange, onPending }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const selection = useRef(0);

  useEffect(() => () => { selection.current += 1; }, []);

  async function onFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const request = ++selection.current;
    onChange(null);
    setError('');
    setPreviewError(false);
    setPending(true);
    onPending(true);
    try {
      const image = await readImage(file);
      if (selection.current === request) onChange({ id: 'custom', image, name: file.name });
    } catch (error) {
      if (selection.current === request) setError(error.message);
    } finally {
      if (selection.current === request) {
        setPending(false);
        onPending(false);
      }
    }
  }

  return <div className="upload-field">
    <label className="upload-target">
      <ImagePlus size={25} aria-hidden="true" />
      <strong>Choose a clinical image</strong>
      <span>JPEG, PNG, WebP or another supported raster format</span>
      <input type="file" accept={IMAGE_ACCEPT} onChange={onFile} />
    </label>
    {pending && <p role="status">Checking image…</p>}
    {error && <p className="field-error" role="alert">{error}</p>}
    {source && <div className="upload-preview">
      <p><strong>{source.name}</strong> <button className="button-quiet" type="button" onClick={() => { onChange(null); setError(''); }}>Remove image</button></p>
      <ImagePrivacy label="upload preview">
        {previewError ? <p className="muted">This browser cannot preview this format. Run analysis to request it from Flask.</p> :
          <img src={source.image} alt="Selected clinical image" onError={() => setPreviewError(true)} />}
      </ImagePrivacy>
    </div>}
  </div>;
}
