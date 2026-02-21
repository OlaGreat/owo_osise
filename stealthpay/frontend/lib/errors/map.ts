const knownErrors: Record<string, string> = {
  'Invalid batch': 'Invalid batch',
  'Batch expired': 'This payroll batch has expired.',
  'Already claimed': 'This claim has already been redeemed.',
  'Invalid proof': 'Invalid privacy proof.',
  'Insufficient batch funds': 'Insufficient batch funds',
  'Token transfer failed': 'Token transfer failed',
  'No payroll claim found for this wallet.': 'No payroll claim found for this wallet.',
  'Proof generation failed.': 'Proof generation failed.',
  'Proof system mismatch. Please refresh or use the correct batch link.':
    'Proof system mismatch. Please refresh or use the correct batch link.'
};

export const toUiError = (raw: unknown): string => {
  if (typeof raw === 'string') {
    if (knownErrors[raw]) {
      return knownErrors[raw];
    }
    const match = Object.keys(knownErrors).find((k) => raw.includes(k));
    if (match) {
      return knownErrors[match];
    }
  }

  if (raw instanceof Error) {
    if (knownErrors[raw.message]) {
      return knownErrors[raw.message];
    }
    const match = Object.keys(knownErrors).find((k) => raw.message.includes(k));
    if (match) {
      return knownErrors[match];
    }
  }

  return raw instanceof Error ? raw.message : 'Claim failed';
};
