import { z } from 'zod';
import { ruDictionary } from '@/lib/i18n/ru';
import type { Dictionary } from '@/lib/i18n/types';

export function buildCreateOrderSchema(
  messages: Dictionary['validation'] = ruDictionary.validation,
) {
  return z.object({
    title: z
      .string()
      .trim()
      .min(1, messages.orderTitleRequired)
      .min(2, messages.minTwoChars)
      .max(255, messages.max255Chars),
    description: z.string().max(2000, messages.max2000Chars).optional(),
    date: z.string().optional(),
    warehouseId: z.string().trim().min(1, messages.warehouseRequired),
  });
}

export const createOrderSchema = buildCreateOrderSchema();

export type CreateOrderFormValues = z.infer<typeof createOrderSchema>;
