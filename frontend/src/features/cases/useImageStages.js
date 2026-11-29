
import { useEffect, useState } from 'react';
import { buildImageStages } from './imageStages.js';

export function useImageStages(source, decodedSource) {
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!source) return;

    let active = true;
    const build = buildImageStages(source).catch((error) => {
      if (!decodedSource || decodedSource === source) throw error;
      return buildImageStages(decodedSource);
    });
    build.then(
      (data) => { if (active) setPreview({ source, decodedSource, data, status: 'ready' }); },
      () => { if (active) setPreview({ source, decodedSource, status: 'error' }); },
    );
    return () => { active = false; };
  }, [source, decodedSource]);

  if (!source) return { status: 'idle' };
  return preview?.source === source && preview.decodedSource === decodedSource ? preview : { status: 'loading' };
}
