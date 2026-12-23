/** Loads the rendered pictures: the small AVIF file, or WebP where the browser cannot show AVIF. */
import type { PictureFiles } from '../../lib/bottles';

const load = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Picture not loaded: ${url}`));
    image.src = url;
  });

let avifWorks = true;

export async function loadPicture({ avif, webp }: PictureFiles) {
  if (avifWorks) {
    try {
      return await load(avif);
    } catch {
      avifWorks = false;
    }
  }
  return load(webp);
}

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot draw');
  return { canvas, context };
}
