'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button, Input, Modal, Select } from '@/components/ui';
import { useUsdUahRate } from '@/features/orders/hooks/useUsdUahRate';
import {
  useCreateProductMutation,
  useUploadProductImageMutation,
} from '@/features/products/api/productsApi';
import {
  buildCreateProductSchema,
  CreateProductFormInput,
  CreateProductFormValues,
} from '@/features/products/schemas/product.schema';
import {
  convertUahToUsd,
  convertUsdToUah,
  sanitizePriceInput,
} from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import { compressProductImage } from '@/lib/browser/image-compress';
import { ProductPhotoField } from './ProductPhotoField';

interface CreateProductModalProps {
  isOpen: boolean;
  orderId: number | null;
  onClose: () => void;
}

export function CreateProductModal({
  isOpen,
  orderId,
  onClose,
}: CreateProductModalProps) {
  'use no memo';
  const { t } = useI18n();
  const [createProduct, { isLoading }] = useCreateProductMutation();
  const [uploadProductImage, { isLoading: isUploadingImage }] =
    useUploadProductImageMutation();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [photoResetKey, setPhotoResetKey] = useState(0);
  const isBusy = isLoading || isUploadingImage;

  const { rate, rateHintText } = useUsdUahRate(isOpen, t.products);

  const schema = useMemo(
    () => buildCreateProductSchema(t.validation),
    [t.validation],
  );

  const conditionOptions = useMemo(
    () => [
      { value: 'true', label: t.products.conditionNew },
      { value: 'false', label: t.products.conditionUsed },
    ],
    [t.products.conditionNew, t.products.conditionUsed],
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CreateProductFormInput, unknown, CreateProductFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      serialNumber: '',
      type: '',
      specification: '',
      isNew: 'true',
      guaranteeStart: '',
      guaranteeEnd: '',
      priceUsd: '',
      priceUah: '',
    },
  });

  const registerPriceField = (name: 'priceUsd' | 'priceUah') => {
    const field = register(name);
    return {
      ...field,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        const sanitized = sanitizePriceInput(event.target.value);
        event.target.value = sanitized;
        const result = field.onChange(event);

        if (name === 'priceUsd') {
          setValue('priceUah', convertUsdToUah(sanitized, rate), {
            shouldDirty: true,
            shouldValidate: Boolean(errors.priceUah),
          });
        } else {
          setValue('priceUsd', convertUahToUsd(sanitized, rate), {
            shouldDirty: true,
            shouldValidate: Boolean(errors.priceUsd),
          });
        }

        return result;
      },
    };
  };

  if (!isOpen || orderId === null) {
    return null;
  }

  const resetFormState = () => {
    setSelectedFile(null);
    setPhotoResetKey((prev) => prev + 1);
    setSubmitError(null);
    reset();
  };

  const handleClose = () => {
    if (isBusy) return;
    resetFormState();
    onClose();
  };

  const onSubmit = async (values: CreateProductFormValues) => {
    setSubmitError(null);
    let photoUrl: string | undefined;

    if (selectedFile) {
      const compressedFile = await compressProductImage(selectedFile);
      const formData = new FormData();
      formData.append('file', compressedFile);
      try {
        const uploaded = await uploadProductImage(formData).unwrap();
        photoUrl = uploaded.url;
      } catch {
        setSubmitError(t.products.photoUploadError);
        return;
      }
    }

    try {
      await createProduct({
        title: values.title,
        serialNumber: values.serialNumber,
        type: values.type,
        specification: values.specification,
        isNew: values.isNew === 'true',
        photo: photoUrl,
        orderId,
        guaranteeStart: new Date(values.guaranteeStart).toISOString(),
        guaranteeEnd: new Date(values.guaranteeEnd).toISOString(),
        prices: [
          { value: values.priceUsd, symbol: 'USD', isDefault: false },
          { value: values.priceUah, symbol: 'UAH', isDefault: true },
        ],
      }).unwrap();
      resetFormState();
      onClose();
    } catch {
      setSubmitError(t.products.createError);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      title={t.products.createModalTitle}
      closeAriaLabel={t.products.createModalCloseAria}
      isBusy={isBusy}
      onClose={handleClose}
      onSubmit={handleSubmit(onSubmit)}
      footer={
        <>
          <Button variant="cancel" disabled={isBusy} onClick={handleClose}>
            {t.common.cancel}
          </Button>
          <Button
            type="submit"
            variant="pill-success"
            isLoading={isBusy}
            loadingText={t.common.saving}
          >
            {t.common.add}
          </Button>
        </>
      }
    >
      <div className="row g-3">
        <Input
          id="product-title"
          type="text"
          label={t.products.productTitleLabel}
          wrapperClassName="col-12"
          error={errors.title?.message}
          {...register('title')}
        />

        <Input
          id="product-serial"
          type="text"
          label={t.products.serialNumberLabel}
          wrapperClassName="col-md-6"
          error={errors.serialNumber?.message}
          {...register('serialNumber')}
        />

        <Input
          id="product-type"
          type="text"
          label={t.products.typeLabel}
          placeholder={t.products.typePlaceholder}
          wrapperClassName="col-md-6"
          error={errors.type?.message}
          {...register('type')}
        />

        <Input
          id="product-spec"
          type="text"
          label={t.products.specificationLabel}
          wrapperClassName="col-md-8"
          error={errors.specification?.message}
          {...register('specification')}
        />

        <Select
          id="product-state"
          label={t.products.conditionLabel}
          options={conditionOptions}
          wrapperClassName="col-md-4"
          {...register('isNew')}
        />

        <Input
          id="product-g-start"
          type="date"
          label={t.products.guaranteeStartLabel}
          wrapperClassName="col-md-6"
          error={errors.guaranteeStart?.message}
          {...register('guaranteeStart')}
        />

        <Input
          id="product-g-end"
          type="date"
          label={t.products.guaranteeEndLabel}
          wrapperClassName="col-md-6"
          error={errors.guaranteeEnd?.message}
          {...register('guaranteeEnd')}
        />

        <Input
          id="product-usd"
          type="text"
          inputMode="decimal"
          label={t.products.priceUsdLabel}
          wrapperClassName="col-md-6"
          error={errors.priceUsd?.message}
          {...registerPriceField('priceUsd')}
        />

        <Input
          id="product-uah"
          type="text"
          inputMode="decimal"
          label={t.products.priceUahLabel}
          wrapperClassName="col-md-6"
          error={errors.priceUah?.message}
          {...registerPriceField('priceUah')}
        />

        <div className="col-12 mt-1">
          <small className="text-muted" data-testid="exchange-rate-hint">
            {rateHintText}
          </small>
        </div>

        <ProductPhotoField
          file={selectedFile}
          disabled={isBusy}
          resetKey={photoResetKey}
          onChange={setSelectedFile}
        />
      </div>

      {submitError && (
        <div className="alert alert-danger mt-3 mb-0 py-2 small" role="alert">
          {submitError}
        </div>
      )}
    </Modal>
  );
}
