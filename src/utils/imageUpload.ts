const MAX_DIMENSION = 960;
const MAX_SINGLE_BYTES = 160_000;
export const MAX_LISTING_PHOTOS = 5;
export const MAX_TOTAL_IMAGE_CHARS = 720_000;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read selected file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
    img.src = src;
  });
}

/**
 * Resizes and compresses a user-selected image into a compact JPEG data URL
 * so uploaded rental photos save reliably in Firestore and localStorage.
 */
export async function compressListingPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error(`"${file.name}" is not an image file.`);
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error(`"${file.name}" is larger than 15 MB. Pick a smaller photo.`);
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (width <= 0 || height <= 0) {
    throw new Error(`"${file.name}" has invalid dimensions.`);
  }

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / Math.max(width, height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }

  let quality = 0.72;
  let output = '';

  for (let attempt = 0; attempt < 4; attempt += 1) {
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    output = canvas.toDataURL('image/jpeg', quality);
    if (output.length <= MAX_SINGLE_BYTES) {
      return output;
    }
    quality = Math.max(0.42, quality - 0.12);
    width = Math.max(480, Math.round(width * 0.82));
    height = Math.max(320, Math.round(height * 0.82));
  }

  if (output.length > 215_000) {
    throw new Error(`"${file.name}" could not be compressed enough to save. Try another photo.`);
  }

  return output;
}

export function sanitizeListingImageUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) {
    return trimmed.slice(0, 400);
  }
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed.slice(0, 400);
  }
  if (/^data:image\/(jpeg|png|webp);base64,/.test(trimmed) && trimmed.length <= 220_000) {
    return trimmed;
  }
  return null;
}
