# Contracts Deployment Notes

1. Compile contracts:
   - `scarb build`
2. Generate Garaga verifier contract from Noir VK and place in `contracts/src/`.
3. Deploy order:
   - `MockBTC`
   - Garaga verifier
   - `PayrollVault(verifier_address, circuit_version)`
4. Mint MockBTC to employer account for funding batches.
