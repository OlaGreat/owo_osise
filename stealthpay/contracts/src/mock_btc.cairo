#[starknet::contract]
mod MockBTC {
    use starknet::ContractAddress;
    use starknet::get_caller_address;

    #[storage]
    struct Storage {
        balances: LegacyMap<ContractAddress, u256>,
        allowances: LegacyMap<(ContractAddress, ContractAddress), u256>,
        total_supply: u256,
    }

    #[event]
    #[derive(Drop, starknet::Event)]
    enum Event {
        Transfer: Transfer,
        Approval: Approval,
    }

    #[derive(Drop, starknet::Event)]
    struct Transfer {
        from: ContractAddress,
        to: ContractAddress,
        amount: u256,
    }

    #[derive(Drop, starknet::Event)]
    struct Approval {
        owner: ContractAddress,
        spender: ContractAddress,
        amount: u256,
    }

    #[constructor]
    fn constructor(ref self: ContractState, initial_holder: ContractAddress, amount: u256) {
        self.balances.write(initial_holder, amount);
        self.total_supply.write(amount);
    }

    #[external(v0)]
    fn mint(ref self: ContractState, to: ContractAddress, amount: u256) {
        let bal = self.balances.read(to);
        self.balances.write(to, bal + amount);
        let ts = self.total_supply.read();
        self.total_supply.write(ts + amount);
        self.emit(Event::Transfer(Transfer { from: starknet::contract_address_const::<0>(), to, amount }));
    }

    #[view]
    fn balance_of(self: @ContractState, owner: ContractAddress) -> u256 {
        self.balances.read(owner)
    }

    #[view]
    fn allowance(self: @ContractState, owner: ContractAddress, spender: ContractAddress) -> u256 {
        self.allowances.read((owner, spender))
    }

    #[external(v0)]
    fn approve(ref self: ContractState, spender: ContractAddress, amount: u256) -> bool {
        let owner = get_caller_address();
        self.allowances.write((owner, spender), amount);
        self.emit(Event::Approval(Approval { owner, spender, amount }));
        true
    }

    #[external(v0)]
    fn transfer(ref self: ContractState, to: ContractAddress, amount: u256) -> bool {
        let sender = get_caller_address();
        transfer_internal(ref self, sender, to, amount)
    }

    #[external(v0)]
    fn transfer_from(ref self: ContractState, from: ContractAddress, to: ContractAddress, amount: u256) -> bool {
        let spender = get_caller_address();
        let allowance = self.allowances.read((from, spender));
        assert(allowance >= amount, 'Token transfer failed');
        self.allowances.write((from, spender), allowance - amount);
        transfer_internal(ref self, from, to, amount)
    }

    fn transfer_internal(ref self: ContractState, from: ContractAddress, to: ContractAddress, amount: u256) -> bool {
        let from_balance = self.balances.read(from);
        assert(from_balance >= amount, 'Token transfer failed');
        self.balances.write(from, from_balance - amount);
        let to_balance = self.balances.read(to);
        self.balances.write(to, to_balance + amount);
        self.emit(Event::Transfer(Transfer { from, to, amount }));
        true
    }
}
