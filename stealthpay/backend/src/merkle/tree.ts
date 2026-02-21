import { sha256Hex } from '../utils/hash.js';

const combine = (left: string, right: string): string => sha256Hex(`${left}${right}`);

export const computeLeaf = (batchId: string, recipient: string, amount: bigint, salt: string): string => {
  return sha256Hex(`${batchId}:${recipient.toLowerCase()}:${amount.toString()}:${salt.toLowerCase()}`);
};

export const buildMerkleTree = (leaves: string[]): { root: string; levels: string[][] } => {
  if (leaves.length === 0) {
    return { root: sha256Hex('EMPTY'), levels: [[sha256Hex('EMPTY')]] };
  }

  const levels: string[][] = [leaves];
  while (levels[levels.length - 1].length > 1) {
    const current = levels[levels.length - 1];
    const next: string[] = [];
    for (let i = 0; i < current.length; i += 2) {
      const left = current[i];
      const right = current[i + 1] ?? left;
      next.push(combine(left, right));
    }
    levels.push(next);
  }

  return { root: levels[levels.length - 1][0], levels };
};

export const buildWitness = (index: number, levels: string[][]): { witness: string[]; witnessIndex: number } => {
  const witness: string[] = [];
  let position = index;

  for (let levelIdx = 0; levelIdx < levels.length - 1; levelIdx += 1) {
    const level = levels[levelIdx];
    const isRight = position % 2 === 1;
    const siblingIdx = isRight ? position - 1 : position + 1;
    witness.push(level[siblingIdx] ?? level[position]);
    position = Math.floor(position / 2);
  }

  return { witness, witnessIndex: index };
};
