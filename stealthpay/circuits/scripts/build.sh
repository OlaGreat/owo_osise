#!/usr/bin/env bash
set -euo pipefail

# 1) Compile Noir circuit
nargo compile

# 2) Export proving artifacts (requires bb tooling installed)
# bb write_vk -b ./target/stealthpay_claim.json -o ../prover-assets/verification_key
# bb write_pk -b ./target/stealthpay_claim.json -o ../prover-assets/proving_key

# 3) Generate Starknet verifier via Garaga (command depends on installed version)
# garaga gen --system groth16 --vk ../prover-assets/verification_key --out ../../contracts/src/garaga_verifier.cairo

echo "Circuit compiled. Complete Garaga verifier generation step before deployment."
