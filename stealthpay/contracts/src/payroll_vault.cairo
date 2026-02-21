#[starknet::contract]
mod PayrollVault {
    use starknet::ContractAddress;
    use starknet::get_block_timestamp;
    use starknet::get_caller_address;
    use starknet::SyscallResultTrait;
    use super::verifier::IVerifierDispatcher;

    #[derive(Copy, Drop, Serde, starknet::Store)]
    struct Batch {
        exists: bool,
        root: felt252,
        total: u256,
        remaining: u256,
        expiry: u64,
        token: ContractAddress,
    }

    #[starknet::interface]
    trait IERC20<TContractState> {
        fn transfer_from(
            ref self: TContractState,
            from: ContractAddress,
            to: ContractAddress,
            amount: u256,
        ) -> bool;
        fn transfer(ref self: TContractState, to: ContractAddress, amount: u256) -> bool;
    }

    #[storage]
    struct Storage {
        verifier: ContractAddress,
        verifier_version: felt252,
        batches: LegacyMap<felt252, Batch>,
        used_nullifiers: LegacyMap<felt252, bool>,
        claimed_count: LegacyMap<felt252, u64>,
    }

    #[event]
    #[derive(Drop, starknet::Event)]
    enum Event {
        BatchCreated: BatchCreated,
        Claimed: Claimed,
    }

    #[derive(Drop, starknet::Event)]
    struct BatchCreated {
        batch_id: felt252,
        root: felt252,
        total: u256,
        expiry: u64,
        token: ContractAddress,
    }

    #[derive(Drop, starknet::Event)]
    struct Claimed {
        batch_id: felt252,
        recipient: ContractAddress,
        amount: u256,
        nullifier: felt252,
    }

    #[constructor]
    fn constructor(ref self: ContractState, verifier: ContractAddress, verifier_version: felt252) {
        self.verifier.write(verifier);
        self.verifier_version.write(verifier_version);
    }

    #[view]
    fn get_verifier_version(self: @ContractState) -> felt252 {
        self.verifier_version.read()
    }

    #[view]
    fn get_batch(self: @ContractState, batch_id: felt252) -> Batch {
        let batch = self.batches.read(batch_id);
        assert(batch.exists, 'Invalid batch');
        batch
    }

    #[view]
    fn is_claimed(self: @ContractState, nullifier: felt252) -> bool {
        self.used_nullifiers.read(nullifier)
    }

    #[external(v0)]
    fn create_batch(
        ref self: ContractState,
        batch_id: felt252,
        root: felt252,
        total: u256,
        expiry: u64,
        token: ContractAddress,
    ) {
        let existing = self.batches.read(batch_id);
        assert(!existing.exists, 'Invalid batch');
        assert(expiry > get_block_timestamp(), 'Batch expired');

        let caller = get_caller_address();
        let token_dispatch = IERC20Dispatcher { contract_address: token };
        let ok = token_dispatch.transfer_from(caller, starknet::get_contract_address(), total);
        assert(ok, 'Token transfer failed');

        self.batches.write(
            batch_id,
            Batch {
                exists: true,
                root,
                total,
                remaining: total,
                expiry,
                token,
            }
        );

        self.emit(Event::BatchCreated(BatchCreated { batch_id, root, total, expiry, token }));
    }

    #[external(v0)]
    fn claim(
        ref self: ContractState,
        batch_id: felt252,
        recipient: ContractAddress,
        amount: u256,
        root: felt252,
        nullifier: felt252,
        proof: Span<felt252>,
        public_inputs: Span<felt252>
    ) {
        let mut batch = self.batches.read(batch_id);
        assert(batch.exists, 'Invalid batch');
        assert(get_block_timestamp() < batch.expiry, 'Batch expired');
        assert(!self.used_nullifiers.read(nullifier), 'Already claimed');
        assert(batch.root == root, 'Invalid proof');
        assert(batch.remaining >= amount, 'Insufficient batch funds');

        assert(public_inputs.len() >= 5, 'Invalid proof');
        assert(*public_inputs.at(0) == batch_id, 'Invalid proof');
        assert(*public_inputs.at(1) == recipient.into(), 'Invalid proof');
        assert(*public_inputs.at(2) == amount.low.into(), 'Invalid proof');
        assert(*public_inputs.at(3) == root, 'Invalid proof');
        assert(*public_inputs.at(4) == nullifier, 'Invalid proof');

        let verifier_address = self.verifier.read();
        let verifier = IVerifierDispatcher { contract_address: verifier_address };
        let valid = verifier.verify(proof, public_inputs);
        assert(valid, 'Invalid proof');

        self.used_nullifiers.write(nullifier, true);
        self.claimed_count.write(batch_id, self.claimed_count.read(batch_id) + 1);

        batch.remaining = batch.remaining - amount;
        self.batches.write(batch_id, batch);

        let token_dispatch = IERC20Dispatcher { contract_address: batch.token };
        let ok = token_dispatch.transfer(recipient, amount);
        assert(ok, 'Token transfer failed');

        self.emit(Event::Claimed(Claimed { batch_id, recipient, amount, nullifier }));
    }
}
