# StealthPay Demo Walkthrough

## Setup
1. Start Starknet devnet.
2. Deploy `MockBTC`, Garaga verifier, and `PayrollVault`.
3. Start backend and frontend.

## Employer Setup
1. Open Employer Dashboard.
2. Upload `demo/sample-payroll.csv`.
3. Create payroll batch `0x62617463685f64656d6f5f303031`.
4. Approve MockBTC allowance to PayrollVault.
5. Fund batch on-chain.

## Claims
1. Employee A connects wallet and claims successfully.
2. Employee B connects wallet and claims successfully.
3. Employee A tries second claim with same bundle/nullifier -> expect `Already claimed`.
4. Invalid wallet tries to load bundle -> expect `No payroll claim found for this wallet.` or `Invalid privacy proof.`
