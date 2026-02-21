use starknet::ContractAddress;

#[starknet::interface]
pub trait IVerifier<TContractState> {
    fn verify(
        self: @TContractState,
        proof: Span<felt252>,
        public_inputs: Span<felt252>
    ) -> bool;

    fn circuit_version(self: @TContractState) -> felt252;
}

// Replace this module with Garaga-generated verifier implementation for production/demo runs.
#[starknet::contract]
mod VersionedVerifierMock {
    #[storage]
    struct Storage {
        version: felt252,
    }

    #[constructor]
    fn constructor(ref self: ContractState, version: felt252) {
        self.version.write(version);
    }

    #[external(v0)]
    fn verify(
        self: @ContractState,
        _proof: Span<felt252>,
        _public_inputs: Span<felt252>
    ) -> bool {
        // Placeholder for local wiring only; replace with Garaga verifier contract.
        false
    }

    #[view]
    fn circuit_version(self: @ContractState) -> felt252 {
        self.version.read()
    }
}
