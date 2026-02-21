import { z } from 'zod';
import { parseCsvEntries } from '../utils/csv.js';
import { isValidStarknetAddress } from '../utils/address.js';
import type { ParsedPayrollEntry, PayrollEntry } from '../types.js';

const uploadSchema = z.object({
  fileType: z.enum(['csv', 'json']),
  payload: z.union([z.string(), z.array(z.any())]),
  batchId: z.string().regex(/^0x[0-9a-fA-F]+$/),
  expiry: z.number().int(),
  tokenAddress: z.string().min(1)
});

export type UploadInput = z.infer<typeof uploadSchema>;

const parseEntries = (input: UploadInput): PayrollEntry[] => {
  if (input.fileType === 'csv') {
    if (typeof input.payload !== 'string') {
      throw new Error('Unsupported file type. Upload CSV or JSON.');
    }
    return parseCsvEntries(input.payload);
  }

  if (!Array.isArray(input.payload)) {
    throw new Error('Unsupported file type. Upload CSV or JSON.');
  }
  return input.payload as PayrollEntry[];
};

export const validateUpload = (raw: unknown): {
  batchId: string;
  expiry: number;
  tokenAddress: string;
  entries: ParsedPayrollEntry[];
} => {
  const parsed = uploadSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Unsupported file type. Upload CSV or JSON.');
  }

  const now = Math.floor(Date.now() / 1000);
  if (parsed.data.expiry <= now) {
    throw new Error('Expiry must be in the future.');
  }

  const records = parseEntries(parsed.data);
  if (records.length === 0) {
    throw new Error('Payroll missing required fields.');
  }

  const seen = new Set<string>();
  const entries: ParsedPayrollEntry[] = records.map((entry, idx) => {
    if (!entry.recipientAddress || entry.amount === undefined || entry.amount === null || entry.amount === '') {
      throw new Error('Payroll missing required fields.');
    }

    if (!isValidStarknetAddress(entry.recipientAddress)) {
      throw new Error(`Invalid address at row ${idx + 2}.`);
    }

    const normalized = entry.recipientAddress.toLowerCase();
    if (seen.has(normalized)) {
      throw new Error('Duplicate address detected in payroll list.');
    }
    seen.add(normalized);

    let amount: bigint;
    try {
      amount = BigInt(entry.amount);
    } catch {
      throw new Error('Amount must be greater than zero.');
    }

    if (amount <= 0n) {
      throw new Error('Amount must be greater than zero.');
    }

    return {
      recipientAddress: normalized,
      amount
    };
  });

  return {
    batchId: parsed.data.batchId,
    expiry: parsed.data.expiry,
    tokenAddress: parsed.data.tokenAddress.toLowerCase(),
    entries
  };
};
