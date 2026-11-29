
const BROWSER_VALIDATED = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const IMAGE_ACCEPT = 'image/*';

export async function readImage(file) {
  if (!file.size || file.type === 'image/svg+xml' || (file.type && !file.type.startsWith('image/'))) {
    throw new Error('Choose a raster image file.');
  }

  const source = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('This image could not be read.'));
    reader.readAsDataURL(file);
  });

  // Validate formats common to all supported browsers. Flask handles other raster decoders.
  if (BROWSER_VALIDATED.has(file.type)) {
    try {
      const image = new Image();
      image.src = source;
      await image.decode();
    } catch {
      throw new Error('This file could not be opened as an image.');
    }
  }
  return source;
}
