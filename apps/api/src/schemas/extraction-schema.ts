import { z } from 'zod';

export const extractionRequestSchema = z.discriminatedUnion('inputType', [
  z.object({
    inputType: z.literal('URL'),
    url: z.url({ protocol: /^https?$/ }).max(2048),
  }),
  z.object({
    inputType: z.literal('HTML'),
    html: z.string().min(1).max(5_000_000),
    baseUrl: z.url({ protocol: /^https?$/ }).max(2048).optional(),
  }),
]);

export type ValidatedExtractionRequest = z.infer<typeof extractionRequestSchema>;
