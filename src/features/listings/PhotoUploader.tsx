import { useRef, useState, type ChangeEvent } from 'react';
import { AppIcon } from '../../components/Icons';
import { MAX_IMAGES_PER_LISTING } from '../../constants/categories';
import { compressListingImage } from '../../lib/imageProcessor';
import type { EditablePhotoItem } from '../../services/listingsService';

interface PhotoUploaderProps {
  items: EditablePhotoItem[];
  onChange: (next: EditablePhotoItem[]) => void;
}

export function PhotoUploader({ items, onChange }: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    setError('');
    const remainingSlots = MAX_IMAGES_PER_LISTING - items.length;
    if (remainingSlots <= 0) {
      setError(`Можно загрузить максимум ${MAX_IMAGES_PER_LISTING} фотографий.`);
      event.target.value = '';
      return;
    }

    const files = Array.from(fileList).slice(0, remainingSlots);
    if (fileList.length > remainingSlots) {
      setError(`Выбрано больше доступного лимита: добавлены первые ${remainingSlots} фото.`);
    }

    setProcessing(true);
    const addedItems: EditablePhotoItem[] = [];
    try {
      for (const file of files) {
        const processed = await compressListingImage(file);
        addedItems.push({
          key: `new-${crypto.randomUUID()}`,
          added: processed,
        });
      }
      if (addedItems.length > 0) {
        onChange([...items, ...addedItems]);
      }
    } catch (caught) {
      for (const created of addedItems) {
        if (created.added) URL.revokeObjectURL(created.added.previewUrl);
      }
      setError(caught instanceof Error ? caught.message : 'Не удалось обработать фотографию.');
    } finally {
      setProcessing(false);
      event.target.value = '';
    }
  }

  function movePhoto(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    onChange(copy);
  }

  function removePhoto(index: number) {
    const target = items[index];
    if (target?.added) {
      URL.revokeObjectURL(target.added.previewUrl);
    }
    onChange(items.filter((_, idx) => idx !== index));
  }

  return (
    <div className="photo-uploader">
      <div className="photo-uploader-head">
        <span>
          Фотографии ({items.length}/{MAX_IMAGES_PER_LISTING})
        </span>
        <span className="photo-uploader-hint">
          JPG, PNG или WebP · сжимаются автоматически до 1200px
        </span>
      </div>

      <div className="photo-grid">
        {items.map((item, index) => {
          const src = item.existing?.public_url ?? item.added?.previewUrl ?? '';
          return (
            <div className="photo-item" key={item.key}>
              <img src={src} alt={`Фото ${index + 1}`} />
              {index === 0 && <span className="photo-main-badge">Главное</span>}
              <div className="photo-controls">
                <button
                  type="button"
                  aria-label="Сдвинуть влево"
                  disabled={index === 0}
                  onClick={() => movePhoto(index, -1)}
                >
                  <AppIcon name="arrowLeft" size={13} />
                </button>
                <button
                  type="button"
                  aria-label="Сдвинуть вправо"
                  disabled={index === items.length - 1}
                  onClick={() => movePhoto(index, 1)}
                >
                  <AppIcon name="arrowRight" size={13} />
                </button>
                <button
                  type="button"
                  className="photo-remove"
                  aria-label="Удалить фото"
                  onClick={() => removePhoto(index)}
                >
                  <AppIcon name="close" size={13} />
                </button>
              </div>
            </div>
          );
        })}

        {items.length < MAX_IMAGES_PER_LISTING && (
          <button
            type="button"
            className="photo-add-tile"
            disabled={processing}
            onClick={() => inputRef.current?.click()}
          >
            <span>
              {processing ? (
                <AppIcon name="loader" size={22} className="icon-spin" />
              ) : (
                <AppIcon name="plus" size={22} />
              )}
            </span>
            <strong>{processing ? 'Сжимаем…' : 'Добавить фото'}</strong>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(event) => void handleFileSelect(event)}
      />

      {error && (
        <p className="auth-message error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
