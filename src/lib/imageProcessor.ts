const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024;
const MAX_COMPRESSED_BYTES = 5 * 1024 * 1024;
const MAX_DIMENSION_PX = 1200;

export interface ProcessedImage {
  blob: Blob;
  previewUrl: string;
  extension: 'webp' | 'jpg';
  mimeType: 'image/webp' | 'image/jpeg';
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Не удалось прочитать изображение.'));
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

/**
 * Валидирует формат и размер изображения и сжимает его до 1200px по большей стороне
 * перед загрузкой в Supabase Storage.
 */
export async function compressListingImage(file: File): Promise<ProcessedImage> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Поддерживаются только изображения JPG, PNG и WebP.');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Файл слишком большой (максимум 15 МБ до сжатия).');
  }

  const rawPreviewUrl = URL.createObjectURL(file);

  try {
    const img = await loadImageElement(rawPreviewUrl);
    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Браузер не поддерживает обработку изображения.');
    }

    ctx.drawImage(img, 0, 0, width, height);

    let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
    let extension: 'webp' | 'jpg' = 'webp';
    let blob = await canvasToBlob(canvas, 'image/webp', 0.84);

    if (!blob || blob.type !== 'image/webp') {
      mimeType = 'image/jpeg';
      extension = 'jpg';
      blob = await canvasToBlob(canvas, 'image/jpeg', 0.85);
    }

    if (!blob) {
      throw new Error('Не удалось сжать изображение.');
    }

    if (blob.size > MAX_COMPRESSED_BYTES) {
      blob = await canvasToBlob(canvas, 'image/jpeg', 0.72);
      mimeType = 'image/jpeg';
      extension = 'jpg';
      if (!blob || blob.size > MAX_COMPRESSED_BYTES) {
        throw new Error('Изображение превышает допустимый размер 5 МБ после сжатия.');
      }
    }

    URL.revokeObjectURL(rawPreviewUrl);
    return {
      blob,
      previewUrl: URL.createObjectURL(blob),
      extension,
      mimeType,
    };
  } catch (error) {
    URL.revokeObjectURL(rawPreviewUrl);
    throw error;
  }
}
