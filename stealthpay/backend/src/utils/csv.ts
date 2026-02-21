import type { PayrollEntry } from '../types.js';

export const parseCsvEntries = (csvText: string): PayrollEntry[] => {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return [];
  }

  const [headerLine, ...rows] = lines;
  const headers = headerLine.split(',').map((h) => h.trim());
  const recipientIdx = headers.indexOf('recipientAddress');
  const amountIdx = headers.indexOf('amount');

  if (recipientIdx === -1 || amountIdx === -1) {
    return [];
  }

  return rows.map((row) => {
    const cols = row.split(',').map((c) => c.trim());
    return {
      recipientAddress: cols[recipientIdx] ?? '',
      amount: cols[amountIdx] ?? ''
    };
  });
};
