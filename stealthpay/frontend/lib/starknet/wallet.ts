declare global {
  interface Window {
    starknet?: {
      isConnected: boolean;
      account?: { address: string; execute: (...args: any[]) => Promise<any> };
      enable: () => Promise<void>;
    };
  }
}

export const connectWallet = async (): Promise<string> => {
  if (typeof window === 'undefined' || !window.starknet) {
    throw new Error('Connect wallet to continue.');
  }
  await window.starknet.enable();
  const address = window.starknet.account?.address;
  if (!address) {
    throw new Error('Connect wallet to continue.');
  }
  return address.toLowerCase();
};

export const requireWalletAccount = () => {
  if (typeof window === 'undefined' || !window.starknet?.account) {
    throw new Error('Connect wallet to continue.');
  }
  return window.starknet.account;
};
