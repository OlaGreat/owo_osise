import { createHash, randomBytes } from 'node:crypto';

export const sha256Hex = (value: string): string => createHash('sha256').update(value).digest('hex');

export const hashWalletForPath = (address: string): string => sha256Hex(address.toLowerCase());

export const randomHex = (bytes = 16): string => `0x${randomBytes(bytes).toString('hex')}`;
