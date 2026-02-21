import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { BatchRecord, ClaimBundle } from '../types.js';

const dataRoot = path.resolve(process.cwd(), 'data');
const bundleRoot = path.join(dataRoot, 'bundles');
const batchesFile = path.join(dataRoot, 'batches.json');

const ensureDirs = async (): Promise<void> => {
  await fs.mkdir(bundleRoot, { recursive: true });
};

export const loadBatches = async (): Promise<Record<string, BatchRecord>> => {
  await ensureDirs();
  try {
    const raw = await fs.readFile(batchesFile, 'utf8');
    return JSON.parse(raw) as Record<string, BatchRecord>;
  } catch {
    return {};
  }
};

export const saveBatches = async (batches: Record<string, BatchRecord>): Promise<void> => {
  await ensureDirs();
  await fs.writeFile(batchesFile, JSON.stringify(batches, null, 2), 'utf8');
};

export const saveBundle = async (batchId: string, walletHash: string, bundle: ClaimBundle): Promise<void> => {
  await ensureDirs();
  const dir = path.join(bundleRoot, batchId);
  await fs.mkdir(dir, { recursive: true });
  const file = path.join(dir, `${walletHash}.json`);
  await fs.writeFile(file, JSON.stringify(bundle, null, 2), 'utf8');
};

export const loadBundle = async (batchId: string, walletHash: string): Promise<ClaimBundle | null> => {
  try {
    const file = path.join(bundleRoot, batchId, `${walletHash}.json`);
    const raw = await fs.readFile(file, 'utf8');
    return JSON.parse(raw) as ClaimBundle;
  } catch {
    return null;
  }
};
