/**
 * Client-side photo compressor for private meal photos:
 * - Converts to WebP (quality 0.80)
 * - Resizes longest edge to max 1200 px
 * - Re-draws through an HTML5 <canvas> which strips all EXIF, GPS, and camera metadata
 * - Reports progress steps for UI feedback
 */

export interface CompressedPhotoResult {
  dataUrl: string;
  mimeType: string;
  width: number;
  height: number;
  approxBytes: number;
}

const MAX_EDGE_PX = 1200;
const MAX_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB raw guard

export async function compressMealPhotoToWebP(
  file: File,
  onProgress?: (pct: number, stage: string) => void
): Promise<CompressedPhotoResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Image is larger than 15 MB. Please select a smaller photo.');
  }

  onProgress?.(15, 'Reading photo...');

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode this image file.'));
      el.src = objectUrl;
    });

    onProgress?.(45, 'Resizing & removing GPS/EXIF metadata...');

    const scale = Math.min(1, MAX_EDGE_PX / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser could not process this image.');
    }

    // Drawing onto a fresh canvas strips all EXIF, camera, and GPS tags
    ctx.drawImage(img, 0, 0, width, height);

    onProgress?.(80, 'Compressing to WebP...');

    let mimeType = 'image/webp';
    let dataUrl = canvas.toDataURL('image/webp', 0.8);
    // Fallback for browsers without WebP canvas encoding (older Safari)
    if (!dataUrl.startsWith('data:image/webp')) {
      mimeType = 'image/jpeg';
      dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    }

    const approxBytes = Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);
    onProgress?.(100, 'Ready');

    return {
      dataUrl,
      mimeType,
      width,
      height,
      approxBytes
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
