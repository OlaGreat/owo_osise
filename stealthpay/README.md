# StealthPay

StealthPay is a privacy-preserving payroll demo on Starknet.

Employers fund payroll batches with MockBTC. Employees claim with client-side generated privacy proofs. The chain verifies proofs on-chain and blocks double-claims.

## Non-Technical Explanation
- Employer uploads a payroll list privately.
- The backend creates a commitment root and per-employee claim bundles.
- Employees open the claim page and generate proof locally in browser.
- PayrollVault verifies proof on-chain and transfers MockBTC.
- If someone tries to claim twice, the nullifier is already used and claim fails.

## Architecture
- `frontend/`: Employer + Employee web interfaces.
- `backend/`: Payroll upload validation, commitment generation, bundle publishing.
- `contracts/`: `MockBTC`, verifier interface/integration, `PayrollVault`.
- `circuits/`: Noir claim circuit.
- `prover-assets/`: Proving/verification artifacts + manifest.
- `demo/`: sample payroll and walkthrough.

## Repo Structure
```txt
stealthpay/
 ├ frontend/
 ├ backend/
 ├ contracts/
 ├ circuits/
 ├ prover-assets/
 ├ demo/
 └ README.md
```

## Validation + Errors
### Employer Validation
- Unsupported file type -> `Unsupported file type. Upload CSV or JSON.`
- Missing fields -> `Payroll missing required fields.`
- Invalid address -> `Invalid address at row X.`
- Amount <= 0 -> `Amount must be greater than zero.`
- Duplicate address -> `Duplicate address detected in payroll list.`
- Expiry past -> `Expiry must be in the future.`
- No wallet -> `Connect wallet to continue.`
- Insufficient token balance -> `Insufficient Demo Bitcoin balance.`
- Missing allowance -> `Approve Payroll Safe to spend Demo Bitcoin.`

### Employee Validation
- No wallet -> `Connect wallet to claim.`
- No bundle -> `No payroll claim found for this wallet.`
- Proof generation fail -> `Proof generation failed.`
- Verifier mismatch -> `Proof system mismatch. Please refresh or use the correct batch link.`
- Invalid proof -> `Invalid privacy proof.`
- Double claim -> `This claim has already been redeemed.`
- Expired batch -> `This payroll batch has expired.`

### Contract Revert Mapping
- `Invalid batch`
- `Batch expired`
- `Already claimed`
- `Invalid proof`
- `Insufficient batch funds`
- `Token transfer failed`

## Run Locally

### 1) Install dependencies
```bash
cd stealthpay
pnpm install
```

### 2) Start Starknet devnet
Use `starknet-devnet-rs` on `http://127.0.0.1:5050`.

### 3) Build circuit and generate verifier assets
```bash
cd circuits
./scripts/build.sh
```
Then generate Garaga Starknet verifier from your Noir VK and add resulting contract to `contracts/src/`.

### 4) Build/deploy contracts
```bash
cd ../contracts
scarb build
```
Deploy order:
1. `MockBTC`
2. Garaga verifier
3. `PayrollVault(verifier_address, circuit_version_felt)`

Use the same circuit version in:
- `backend/src/services/proverRefs.ts`
- deployed verifier version
- `PayrollVault` constructor arg

### 5) Configure env
Create `frontend/.env.local`:
```bash
NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:4000
NEXT_PUBLIC_STARKNET_RPC_URL=http://127.0.0.1:5050/rpc
NEXT_PUBLIC_PAYROLL_VAULT_ADDRESS=0x...
NEXT_PUBLIC_MOCKBTC_ADDRESS=0x...
```

### 6) Start backend/frontend
```bash
cd ..
pnpm --filter backend dev
pnpm --filter frontend dev
```

## Demo Walkthrough
Use `demo/sample-payroll.csv` (3 employees):
1. Employer uploads payroll and creates batch.
2. Employer funds batch in PayrollVault.
3. Employee 1 claims successfully.
4. Employee 2 claims successfully.
5. Employee 1 attempts second claim -> rejected (`Already claimed`).
6. Invalid wallet tries claim -> rejected (`No payroll claim found for this wallet.` or `Invalid privacy proof`).

## Security Notes
- Client-side proving model only.
- Backend does not custody funds.
- On-chain stores only root, metadata, nullifier usage, and transfers.
- Nullifier uniqueness prevents double claims.
- Proof/public inputs are bound to `batchId`, `recipient`, `amount`, `root`, `nullifier`.

## Known Limitations
- `contracts/src/verifier.cairo` includes a placeholder verifier module; replace with Garaga-generated verifier for full zk validation.
- Frontend proof generation function is scaffolded for local browser proving flow; integrate full bb.js Noir prover assets for production-grade proofs.
- No auth layer for bundle endpoint by design for demo reliability; route is rate-limited and returns generic not-found responses.
