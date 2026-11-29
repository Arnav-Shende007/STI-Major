
import { SITES } from '../../lib/clinical.js';
import { readImage } from '../../lib/readImage.js';

export const tineaDemos = [
  { label: 'STIAtlas 062', datasetId: 'STIATLAS_062', gender: 'Male' },
  { label: 'STIAtlas 176', datasetId: 'STIATLAS_176', gender: 'Unknown' },
  { label: 'STIAtlas 191', datasetId: 'STIATLAS_191', gender: 'Unknown' },
];

export async function loadTineaDemo(demo, signal) {
  const filename = demo.datasetId + '.png';
  const response = await fetch(import.meta.env.BASE_URL + 'demos/tinea/' + filename, { signal });
  if (!response.ok) throw new Error('The dataset image could not be loaded.');
  const file = new File([await response.blob()], filename, { type: 'image/png' });
  const image = await readImage(file);
  return {
    ...demo,
    id: 'custom',
    title: demo.label,
    image,
    clean_site: SITES[1],
    actual_class: 'Tinea',
  };
}
