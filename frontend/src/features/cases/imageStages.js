
export const MODEL_SIZE = 224;
export const RGB_CHANNELS = [
  { name: 'Red', mean: 0.485, deviation: 0.229 },
  { name: 'Green', mean: 0.456, deviation: 0.224 },
  { name: 'Blue', mean: 0.406, deviation: 0.225 },
];

export function normalizedPixels(rgba) {
  const display = new Uint8ClampedArray(rgba.length);
  const ranges = RGB_CHANNELS.map(() => ({ min: Infinity, max: -Infinity }));

  for (let pixel = 0; pixel < rgba.length; pixel += 4) {
    RGB_CHANNELS.forEach(({ mean, deviation }, channel) => {
      const value = (rgba[pixel + channel] / 255 - mean) / deviation;
      ranges[channel].min = Math.min(ranges[channel].min, value);
      ranges[channel].max = Math.max(ranges[channel].max, value);
      display[pixel + channel] = (value + 3) * (255 / 6);
    });
    display[pixel + 3] = 255;
  }
  return { display, ranges };
}

export async function buildImageStages(source) {
  const image = new Image();
  image.src = source;
  await image.decode();

  const canvas = document.createElement('canvas');
  canvas.width = MODEL_SIZE;
  canvas.height = MODEL_SIZE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Image previews are unavailable in this browser.');

  context.fillStyle = '#000';
  context.fillRect(0, 0, MODEL_SIZE, MODEL_SIZE);
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, MODEL_SIZE, MODEL_SIZE);
  const resized = canvas.toDataURL('image/png');
  const rgba = context.getImageData(0, 0, MODEL_SIZE, MODEL_SIZE);
  const { display, ranges } = normalizedPixels(rgba.data);
  rgba.data.set(display);
  context.putImageData(rgba, 0, 0);

  return {
    width: image.naturalWidth,
    height: image.naturalHeight,
    resized,
    normalized: canvas.toDataURL('image/png'),
    ranges,
  };
}
