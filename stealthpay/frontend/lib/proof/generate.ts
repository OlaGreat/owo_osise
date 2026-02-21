import { walletAddressSchema } from '../validation/payroll';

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

const digestToHex = async (value: string): Promise<string> => {
  const encoded = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest('SHA-256', encoded);
  return `0x${Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('')}`;
};

export const generatePrivacyProof = async (
  bundle: ClaimBundle,
  walletAddress: string
): Promise<{ proof: string[]; publicInputs: string[] }> => {
  try {
    const normalized = walletAddressSchema.parse(walletAddress);
    if (normalized !== bundle.recipientAddress.toLowerCase()) {
      throw new Error('No payroll claim found for this wallet.');
    }

    // Demo-safe local proving placeholder. Replace with bb.js + noir_wasm invocation.
    const proofA = await digestToHex(`${bundle.batchId}:${bundle.recipientAddress}:${bundle.amount}:${bundle.secretSalt}`);
    const proofB = await digestToHex(`${bundle.root}:${bundle.nullifier}:${bundle.witness.join(',')}`);

    return {
      proof: [proofA, proofB],
      publicInputs: [
        bundle.batchId,
        bundle.recipientAddress,
        bundle.amount,
        bundle.root,
        bundle.nullifier
      ]
    };
  } catch {
    throw new Error('Proof generation failed.');
  }
};
