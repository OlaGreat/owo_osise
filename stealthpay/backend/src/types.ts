export type PayrollEntry = {
  recipientAddress: string;
  amount: string;
};

export type ParsedPayrollEntry = {
  recipientAddress: string;
  amount: bigint;
};

export type ClaimBundle = {
  batchId: string;
  root: string;
  recipientAddress: string;
  amount: string;
  witness: string[];
  witnessIndex: number;
  secretSalt: string;
  nullifier: string;
  provingReferences: {
    circuitVersion: string;
    circuitId: string;
    provingKeyRef: string;
    wasmRef: string;
  };
};

export type BatchRecord = {
  batchId: string;
  root: string;
  totalAmount: string;
  remainingAmount: string;
  expiry: number;
  tokenAddress: string;
  count: number;
  circuitVersion: string;
  createdAt: string;
};
