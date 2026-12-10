'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import styles from './ProductPhotoField.module.scss';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

interface ProductPhotoFieldProps {
  file: File | null;
  disabled?: boolean;
  resetKey: number;
  onChange: (file: File | null) => void;
}

export function ProductPhotoField({
  file,
  disabled = false,
  resetKey,
  onChange,
}: ProductPhotoFieldProps) {
  const { t } = useI18n();
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleClear = () => {
    setPhotoError(null);
    setPreviewUrl(null);
    onChange(null);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const nextFile = event.target.files?.[0] ?? null;

    if (!nextFile) {
      setPreviewUrl(null);
      onChange(null);
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.has(nextFile.type)) {
      setPreviewUrl(null);
      onChange(null);
      setPhotoError(t.products.photoInvalidType);
      event.target.value = '';
      return;
    }

    if (nextFile.size > MAX_IMAGE_SIZE_BYTES) {
      setPreviewUrl(null);
      onChange(null);
      setPhotoError(t.products.photoTooLarge);
      event.target.value = '';
      return;
    }

    setPreviewUrl(URL.createObjectURL(nextFile));
    onChange(nextFile);
  };

  return (
    <div className={`col-12 ${styles['product-photo-upload']}`}>
      <label
        htmlFor="product-photo"
        className={styles['product-photo-upload__label']}
      >
        {t.products.photoLabel}
      </label>
      <div className={styles['product-photo-upload__row']}>
        {file && previewUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt={file.name}
            className={styles['product-photo-upload__preview']}
            data-testid="product-photo-preview"
          />
        )}
        <div className={styles['product-photo-upload__controls']}>
          <input
            key={resetKey}
            id="product-photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="form-control form-control-sm"
            disabled={disabled}
            onChange={handleFileChange}
          />
          <span className={styles['product-photo-upload__hint']}>
            {t.products.photoHint}
          </span>
        </div>
        {file && (
          <Button variant="cancel" disabled={disabled} onClick={handleClear}>
            {t.products.photoRemoveButton}
          </Button>
        )}
      </div>
      {photoError && (
        <div className="text-danger small mt-1" role="alert">
          {photoError}
        </div>
      )}
    </div>
  );
}
