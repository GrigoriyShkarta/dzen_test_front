'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Button, Input, Modal, Select, Textarea } from '@/components/ui';
import { useCreateOrderMutation } from '@/features/orders/api/ordersApi';
import {
  buildCreateOrderSchema,
  CreateOrderFormValues,
} from '@/features/orders/schemas/order.schema';
import { useGetWarehousesQuery } from '@/features/warehouses/api/warehousesApi';
import { useI18n } from '@/lib/i18n';

interface CreateOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreateOrderModal({ isOpen, onClose }: CreateOrderModalProps) {
  'use no memo';
  const { t } = useI18n();
  const [createOrder, { isLoading }] = useCreateOrderMutation();
  const { data: warehouses = [] } = useGetWarehousesQuery(undefined, {
    skip: !isOpen,
  });
  const [submitError, setSubmitError] = useState<string | null>(null);

  const schema = useMemo(
    () => buildCreateOrderSchema(t.validation),
    [t.validation],
  );

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm<CreateOrderFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      date: '',
      warehouseId: '',
    },
  });

  const selectedWarehouseId = useWatch({ control, name: 'warehouseId' }) ?? '';
  const warehouseOptions = [
    { value: '', label: t.orders.orderWarehousePlaceholder },
    ...warehouses.map((warehouse) => ({
      value: String(warehouse.id),
      label: `${warehouse.city} — ${warehouse.name}`,
    })),
  ];

  const handleClose = () => {
    if (isLoading) return;
    setSubmitError(null);
    reset();
    onClose();
  };

  const onSubmit = async (values: CreateOrderFormValues) => {
    setSubmitError(null);
    try {
      const warehouseId = Number.parseInt(values.warehouseId, 10);
      await createOrder({
        title: values.title,
        description: values.description?.trim() || undefined,
        date: values.date ? new Date(values.date).toISOString() : undefined,
        warehouseId,
      }).unwrap();
      reset();
      onClose();
    } catch {
      setSubmitError(t.orders.createError);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      title={t.orders.createModalTitle}
      closeAriaLabel={t.orders.createModalCloseAria}
      isBusy={isLoading}
      onClose={handleClose}
      onSubmit={handleSubmit(onSubmit)}
      footer={
        <>
          <Button variant="cancel" disabled={isLoading} onClick={handleClose}>
            {t.common.cancel}
          </Button>
          <Button
            type="submit"
            variant="pill-success"
            isLoading={isLoading}
            loadingText={t.common.saving}
          >
            {t.common.create}
          </Button>
        </>
      }
    >
      <Input
        id="order-title"
        type="text"
        label={t.orders.orderTitleLabel}
        placeholder={t.orders.orderTitlePlaceholder}
        wrapperClassName="mb-3"
        error={errors.title?.message}
        {...register('title')}
      />

      <Textarea
        id="order-description"
        rows={2}
        label={t.orders.orderDescriptionLabel}
        placeholder={t.orders.orderDescriptionPlaceholder}
        wrapperClassName="mb-3"
        error={errors.description?.message}
        {...register('description')}
      />

      <Input
        id="order-date"
        type="datetime-local"
        label={t.orders.orderDateLabel}
        wrapperClassName="mb-3"
        {...register('date')}
      />

      <div className="mb-2">
        <label htmlFor="order-warehouse" className="form-label fw-semibold">
          {t.orders.orderWarehouseLabel}
        </label>
        <Select
          id="order-warehouse"
          value={selectedWarehouseId}
          options={warehouseOptions}
          className={errors.warehouseId ? 'is-invalid' : undefined}
          aria-invalid={errors.warehouseId ? true : undefined}
          disabled={isLoading || warehouses.length === 0}
          onChange={(event) =>
            setValue('warehouseId', event.target.value, {
              shouldValidate: true,
            })
          }
        />
        {errors.warehouseId && (
          <div className="invalid-feedback d-block">
            {errors.warehouseId.message}
          </div>
        )}
      </div>

      {submitError && (
        <div className="alert alert-danger mt-3 mb-0 py-2 small" role="alert">
          {submitError}
        </div>
      )}
    </Modal>
  );
}
