import { Contract, RpcProvider } from 'starknet';

const rpcUrl = process.env.NEXT_PUBLIC_STARKNET_RPC_URL ?? 'http://127.0.0.1:5050/rpc';
export const provider = new RpcProvider({ nodeUrl: rpcUrl });

const vaultAbi = [
  {
    type: 'function',
    name: 'get_verifier_version',
    inputs: [],
    outputs: [{ type: 'core::felt252' }],
    state_mutability: 'view'
  }
] as const;

export const getVaultContract = (): Contract => {
  const addr = process.env.NEXT_PUBLIC_PAYROLL_VAULT_ADDRESS;
  if (!addr) {
    throw new Error('Missing NEXT_PUBLIC_PAYROLL_VAULT_ADDRESS');
  }
  return new Contract(vaultAbi, addr, provider);
};
