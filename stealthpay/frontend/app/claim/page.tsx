'use client';

import { useMemo, useState } from 'react';
import { uint256 } from 'starknet';
import { ErrorPanel } from '../../components/ErrorPanel';
import { connectWallet, requireWalletAccount } from '../../lib/starknet/wallet';
import { generatePrivacyProof, type ClaimBundle } from '../../lib/proof/generate';
import { getVaultContract } from '../../lib/starknet/client';
import { toUiError } from '../../lib/errors/map';

const hashWallet = async (address: string): Promise<string> => {
  const enc = new TextEncoder().encode(address.toLowerCase());
  const digest = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
};

export default function ClaimPage() {
  const [wallet, setWallet] = useState('');
  const [batchId, setBatchId] = useState('0x62617463685f64656d6f5f303031');
  const [bundle, setBundle] = useState<ClaimBundle | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<{ message: string; details?: string } | null>(null);
  const [txHash, setTxHash] = useState('');

  const backend = useMemo(() => process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://127.0.0.1:4000', []);

  const onConnect = async () => {
    try {
      setError(null);
      setStatus('Waiting wallet');
      const addr = await connectWallet();
      setWallet(addr);
      setStatus('');
    } catch (e) {
      setStatus('');
      setError({ message: e instanceof Error ? e.message : 'Connect wallet to claim.' });
    }
  };

  const onCheckEligibility = async () => {
    try {
      setError(null);
      if (!wallet) {
        throw new Error('Connect wallet to claim.');
      }

      setStatus('Loading');
      const walletHash = await hashWallet(wallet);
      const res = await fetch(`${backend}/bundles/${batchId}/${walletHash}`);
      const json = await res.json();

      if (!res.ok || !json.ok) {
        throw new Error('No payroll claim found for this wallet.');
      }

      const claimBundle = json.bundle as ClaimBundle;
      const vault = getVaultContract();
      const onchainVersion = await vault.get_verifier_version();
      if (BigInt(onchainVersion.toString()) !== BigInt(claimBundle.provingReferences.circuitVersion)) {
        throw new Error('Proof system mismatch. Please refresh or use the correct batch link.');
      }

      setBundle(claimBundle);
      setStatus('Bundle loaded');
    } catch (e) {
      setStatus('');
      const err = e instanceof Error ? e : new Error('No payroll claim found for this wallet.');
      setError({ message: toUiError(err), details: err.stack });
    }
  };

  const onClaim = async () => {
    try {
      setError(null);
      if (!wallet) {
        throw new Error('Connect wallet to claim.');
      }
      if (!bundle) {
        throw new Error('No payroll claim found for this wallet.');
      }

      setStatus('Generating proof');
      const { proof, publicInputs } = await generatePrivacyProof(bundle, wallet);

      const account = requireWalletAccount();
      const vaultAddress = process.env.NEXT_PUBLIC_PAYROLL_VAULT_ADDRESS;
      if (!vaultAddress) {
        throw new Error('Invalid batch');
      }

      setStatus('Waiting wallet');
      const amountU256 = uint256.bnToUint256(bundle.amount);
      const tx = await account.execute([
        {
          contractAddress: vaultAddress,
          entrypoint: 'claim',
          calldata: [
            bundle.batchId,
            bundle.recipientAddress,
            amountU256.low.toString(),
            amountU256.high.toString(),
            bundle.root,
            bundle.nullifier,
            proof.length.toString(),
            ...proof,
            publicInputs.length.toString(),
            ...publicInputs
          ]
        }
      ]);

      setTxHash(tx.transaction_hash ?? 'submitted');
      setStatus('Claim success');
    } catch (e) {
      setStatus('Claim failed');
      const err = e instanceof Error ? e : new Error('Claim failed');
      setError({ message: toUiError(err), details: err.stack });
    }
  };

  return (
    <main>
      <h1>Employee Claim Page</h1>

      <div className="card">
        <button onClick={onConnect}>Connect Wallet</button>
        <p className="muted">{wallet ? `Connected: ${wallet}` : 'No wallet connected'}</p>
      </div>

      <div className="card">
        <h2>Check Eligibility</h2>
        <input value={batchId} onChange={(e) => setBatchId(e.target.value)} placeholder="batch id" />
        <button onClick={onCheckEligibility}>Check Claim Eligibility</button>
      </div>

      <div className="card">
        <h2>Submit Claim</h2>
        <button onClick={onClaim} disabled={!bundle}>Generate Proof + Claim</button>
        {bundle ? (
          <>
            <p>Amount: {bundle.amount}</p>
            <p>Root: {bundle.root}</p>
            <p>Nullifier: {bundle.nullifier}</p>
          </>
        ) : (
          <p className="muted">Load bundle first.</p>
        )}
      </div>

      {status ? <p className="status">{status}</p> : null}
      {txHash ? <p className="ok">Tx: {txHash}</p> : null}
      {error ? <ErrorPanel message={error.message} details={error.details} /> : null}
    </main>
  );
}
