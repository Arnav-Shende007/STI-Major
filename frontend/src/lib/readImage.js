
const ACCEPTED = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const IMAGE_ACCEPT = [...ACCEPTED].join(',');

export async function readImage(file) {
  if (!ACCEPTED.has(file.type)) throw new Error('Choose a JPEG, PNG or WebP image.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Choose an image under 10 MB.');

  const source = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('This image could not be read.'));
    reader.readAsDataURL(file);
  });

  try {
    const image = new Image();
    image.src = source;
    await image.decode();
  } catch {
    throw new Error('This file could not be opened as an image.');
  }
  return source;
}
