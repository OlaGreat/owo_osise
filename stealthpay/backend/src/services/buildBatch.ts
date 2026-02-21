import { buildMerkleTree, buildWitness, computeLeaf } from '../merkle/tree.js';
import { hashWalletForPath, randomHex, sha256Hex } from '../utils/hash.js';
import type { ClaimBundle, ParsedPayrollEntry } from '../types.js';
import { PROVER_REFS } from './proverRefs.js';

export const buildBatchArtifacts = (
  batchId: string,
  entries: ParsedPayrollEntry[]
): {
  root: string;
  totalAmount: bigint;
  byWalletHash: Record<string, ClaimBundle>;
} => {
  const salts = entries.map(() => randomHex(16));
  const leaves = entries.map((entry, idx) => computeLeaf(batchId, entry.recipientAddress, entry.amount, salts[idx]));
  const { root, levels } = buildMerkleTree(leaves);

  const byWalletHash: Record<string, ClaimBundle> = {};
  let totalAmount = 0n;

  entries.forEach((entry, idx) => {
    totalAmount += entry.amount;
    const { witness, witnessIndex } = buildWitness(idx, levels);
    const nullifier = `0x${sha256Hex(`${batchId}:${entry.recipientAddress}:${salts[idx]}:${idx}`)}`;
    const bundle: ClaimBundle = {
      batchId,
      root: `0x${root}`,
      recipientAddress: entry.recipientAddress,
      amount: entry.amount.toString(),
      witness: witness.map((s) => `0x${s}`),
      witnessIndex,
      secretSalt: salts[idx],
      nullifier,
      provingReferences: PROVER_REFS
    };

    byWalletHash[hashWalletForPath(entry.recipientAddress)] = bundle;
  });

  return {
    root: `0x${root}`,
    totalAmount,
    byWalletHash
  };
};
