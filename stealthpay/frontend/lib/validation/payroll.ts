import { z } from 'zod';

export const employerFormSchema = z.object({
  batchId: z.string().regex(/^0x[0-9a-fA-F]+$/),
  expiry: z.number().int(),
  tokenAddress: z.string().min(1),
  fileType: z.enum(['csv', 'json']),
  payload: z.string().min(1)
});

export const walletAddressSchema = z
  .string()
  .regex(/^0x[0-9a-fA-F]{1,64}$/)
  .transform((value) => value.toLowerCase());
