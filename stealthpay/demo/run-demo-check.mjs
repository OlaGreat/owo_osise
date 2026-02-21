const backend = process.env.BACKEND_URL ?? 'http://127.0.0.1:4000';

const payroll = [
  { recipientAddress: '0x111111111111111111111111111111111111111111111111111111111111111', amount: '100' },
  { recipientAddress: '0x222222222222222222222222222222222222222222222222222222222222222', amount: '200' },
  { recipientAddress: '0x333333333333333333333333333333333333333333333333333333333333333', amount: '300' }
];

const hashWallet = async (address) => {
  const bytes = new TextEncoder().encode(address.toLowerCase());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
};

const expiry = Math.floor(Date.now() / 1000) + 3600;
const batchId = '0x62617463685f64656d6f5f303031';

const uploadRes = await fetch(`${backend}/api/payroll/upload`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    fileType: 'json',
    payload: payroll,
    batchId,
    expiry,
    tokenAddress: '0xabc'
  })
});

const upload = await uploadRes.json();
console.log('Upload:', upload);

const walletHash = await hashWallet(payroll[0].recipientAddress);
const bundleRes = await fetch(`${backend}/bundles/${batchId}/${walletHash}`);
const bundle = await bundleRes.json();
console.log('Bundle fetch:', bundle.ok ? 'ok' : bundle);
