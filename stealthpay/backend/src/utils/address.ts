const STARKNET_ADDRESS = /^0x[0-9a-fA-F]{1,64}$/;

export const isValidStarknetAddress = (address: string): boolean => STARKNET_ADDRESS.test(address.trim());
