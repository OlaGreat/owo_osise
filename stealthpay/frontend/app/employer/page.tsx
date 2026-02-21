'use client';

import { useMemo, useState } from 'react';
import { Contract, uint256 } from 'starknet';
import { ErrorPanel } from '../../components/ErrorPanel';
import { employerFormSchema } from '../../lib/validation/payroll';
import { connectWallet, requireWalletAccount } from '../../lib/starknet/wallet';
import { provider } from '../../lib/starknet/client';

type BatchRecord = {
  batchId: string;
  root: string;
  totalAmount: string;
  remainingAmount: string;
  expiry: number;
  tokenAddress: string;
  count: number;
  circuitVersion: string;
};

const erc20Abi = [
  { type: 'function', name: 'balance_of', inputs: [{ name: 'owner', type: 'core::starknet::contract_address::ContractAddress' }], outputs: [{ type: 'core::integer::u256' }], state_mutability: 'view' },
  { type: 'function', name: 'allowance', inputs: [{ name: 'owner', type: 'core::starknet::contract_address::ContractAddress' }, { name: 'spender', type: 'core::starknet::contract_address::ContractAddress' }], outputs: [{ type: 'core::integer::u256' }], state_mutability: 'view' },
  { type: 'function', name: 'approve', inputs: [{ name: 'spender', type: 'core::starknet::contract_address::ContractAddress' }, { name: 'amount', type: 'core::integer::u256' }], outputs: [{ type: 'core::bool' }] }
] as const;

export default function EmployerPage() {
  const [wallet, setWallet] = useState('');
  const [fileType, setFileType] = useState<'csv' | 'json'>('csv');
  const [payload, setPayload] = useState('recipientAddress,amount\n0x111,100');
  const [batchId, setBatchId] = useState('0x62617463685f64656d6f5f303031');
  const [expiry, setExpiry] = useState(Math.floor(Date.now() / 1000) + 3600);
  const [tokenAddress, setTokenAddress] = useState(process.env.NEXT_PUBLIC_MOCKBTC_ADDRESS ?? '');
  const [batch, setBatch] = useState<BatchRecord | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<{ message: string; details?: string } | null>(null);

  const backend = useMemo(() => process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://127.0.0.1:4000', []);
  const parseU256 = (value: any): bigint => {
    if (value && typeof value === 'object' && 'low' in value && 'high' in value) {
      return (BigInt(value.high.toString()) << 128n) + BigInt(value.low.toString());
    }
    return BigInt(value.toString());
  };

  const onConnect = async () => {
    try {
      setError(null);
      setStatus('Waiting wallet');
      const addr = await connectWallet();
      setWallet(addr);
      setStatus('');
    } catch (e) {
      setStatus('');
      setError({ message: e instanceof Error ? e.message : 'Connect wallet to continue.' });
    }
  };

  const onUpload = async () => {
    try {
      setError(null);
      setStatus('Loading');
      const parsed = employerFormSchema.parse({ batchId, expiry, tokenAddress, fileType, payload });

      const body = {
        ...parsed,
        payload: parsed.fileType === 'json' ? JSON.parse(parsed.payload) : parsed.payload
      };

      const res = await fetch(`${backend}/api/payroll/upload`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body)
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.message ?? 'Payroll missing required fields.');
      }

      setBatch(json.batch as BatchRecord);
      setStatus('Batch prepared successfully');
    } catch (e) {
      setStatus('');
      setError({
        message: e instanceof Error ? e.message : 'Payroll missing required fields.',
        details: e instanceof Error ? e.stack : undefined
      });
    }
  };

  const onFund = async () => {
    try {
      setError(null);
      if (!wallet) {
        throw new Error('Connect wallet to continue.');
      }
      if (!batch) {
        throw new Error('Invalid batch');
      }

      setStatus('Loading');
      const token = new Contract(erc20Abi, batch.tokenAddress, provider);
      const vaultAddress = process.env.NEXT_PUBLIC_PAYROLL_VAULT_ADDRESS;
      if (!vaultAddress) {
        throw new Error('Missing NEXT_PUBLIC_PAYROLL_VAULT_ADDRESS');
      }

      const balance = await token.balance_of(wallet);
      const needed = BigInt(batch.totalAmount);
      const balanceValue = parseU256(balance);
      if (balanceValue < needed) {
        throw new Error('Insufficient Demo Bitcoin balance.');
      }

      const allowance = await token.allowance(wallet, vaultAddress);
      const allowanceValue = parseU256(allowance);
      const account = requireWalletAccount();

      if (allowanceValue < needed) {
        throw new Error('Approve Payroll Safe to spend Demo Bitcoin.');
      }

      const amountU256 = uint256.bnToUint256(needed.toString());
      setStatus('Waiting wallet');
      await account.execute([
        {
          contractAddress: vaultAddress,
          entrypoint: 'create_batch',
          calldata: [
            batch.batchId,
            batch.root,
            amountU256.low.toString(),
            amountU256.high.toString(),
            batch.expiry.toString(),
            batch.tokenAddress
          ]
        }
      ]);

      setStatus('Batch funded on-chain');
    } catch (e) {
      setStatus('');
      setError({
        message: e instanceof Error ? e.message : 'Claim failed',
        details: e instanceof Error ? e.stack : undefined
      });
    }
  };

  return (
    <main>
      <h1>Employer Dashboard</h1>
      <div className="card">
        <button onClick={onConnect}>Connect Wallet</button>
        <p className="muted">{wallet ? `Connected: ${wallet}` : 'No wallet connected'}</p>
      </div>

      <div className="card">
        <h2>Upload Payroll</h2>
        <div className="row">
          <input value={batchId} onChange={(e) => setBatchId(e.target.value)} placeholder="batchId" />
          <input type="number" value={expiry} onChange={(e) => setExpiry(Number(e.target.value))} placeholder="expiry (unix)" />
        </div>
        <input value={tokenAddress} onChange={(e) => setTokenAddress(e.target.value)} placeholder="MockBTC token address" />
        <select value={fileType} onChange={(e) => setFileType(e.target.value as 'csv' | 'json')}>
          <option value="csv">CSV</option>
          <option value="json">JSON</option>
        </select>
        <textarea rows={8} value={payload} onChange={(e) => setPayload(e.target.value)} />
        <button onClick={onUpload}>Create Payroll Batch</button>
      </div>

      <div className="card">
        <h2>Fund Payroll Batch</h2>
        <button onClick={onFund} disabled={!batch}>Fund Batch</button>
        {batch ? (
          <>
            <p>Total: {batch.totalAmount}</p>
            <p>Remaining: {batch.remainingAmount}</p>
            <p>Claimed: 0 / {batch.count}</p>
            <p>Expiry: {new Date(batch.expiry * 1000).toISOString()}</p>
          </>
        ) : (
          <p className="muted">Create batch first.</p>
        )}
      </div>

      {status ? <p className="status">{status}</p> : null}
      {error ? <ErrorPanel message={error.message} details={error.details} /> : null}
    </main>
  );
}
