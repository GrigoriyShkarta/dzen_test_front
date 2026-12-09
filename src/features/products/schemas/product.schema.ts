import { z } from 'zod';
import { MAX_PRODUCT_PRICE } from '@/lib/helpers';
import { ruDictionary } from '@/lib/i18n/ru';
import type { Dictionary } from '@/lib/i18n/types';

function createPriceSchema(
  messages: Dictionary['validation'],
  nonNegativeMessage: string,
) {
  return z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === 'number' ? String(val) : val.trim()))
    .refine((val) => val.length > 0, messages.priceRequired)
    .refine(
      (val) => /^\d{1,10}(\.\d{1,2})?$/.test(val),
      messages.priceInvalidFormat,
    )
    .transform((val) => Number(val))
    .refine((num) => Number.isFinite(num) && num >= 0, nonNegativeMessage)
    .refine((num) => num <= MAX_PRODUCT_PRICE, messages.priceMaxExceeded);
}

export function buildCreateProductSchema(
  messages: Dictionary['validation'] = ruDictionary.validation,
) {
  return z
    .object({
      title: z
        .string()
        .trim()
        .min(1, messages.productTitleRequired)
        .min(2, messages.minTwoChars)
        .max(255, messages.max255Chars),
      serialNumber: z
        .string()
        .trim()
        .min(1, messages.serialRequired)
        .max(100, messages.max100Chars),
      type: z
        .string()
        .trim()
        .min(1, messages.typeRequired)
        .min(2, messages.minTwoChars)
        .max(100, messages.max100Chars),
      specification: z
        .string()
        .trim()
        .min(1, messages.specRequired)
        .min(2, messages.minTwoChars)
        .max(255, messages.max255Chars),
      isNew: z.enum(['true', 'false']),
      guaranteeStart: z.string().min(1, messages.guaranteeStartRequired),
      guaranteeEnd: z.string().min(1, messages.guaranteeEndRequired),
      priceUsd: createPriceSchema(messages, messages.priceUsdNonNegative),
      priceUah: createPriceSchema(messages, messages.priceUahNonNegative),
    })
    .refine(
      (data) =>
        new Date(data.guaranteeEnd).getTime() >=
        new Date(data.guaranteeStart).getTime(),
      {
        message: messages.guaranteeEndBeforeStart,
        path: ['guaranteeEnd'],
      },
    );
}

export const createProductSchema = buildCreateProductSchema();

export type CreateProductFormInput = z.input<typeof createProductSchema>;
export type CreateProductFormValues = z.output<typeof createProductSchema>;
