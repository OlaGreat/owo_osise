import Link from 'next/link';

export default function HomePage() {
  return (
    <main>
      <h1>StealthPay</h1>
      <p className="muted">Privacy-preserving payroll payouts on Starknet.</p>
      <div className="row">
        <div className="card">
          <h2>Employer Dashboard</h2>
          <p>Upload payroll, create commitment, and fund batch.</p>
          <Link href="/employer">Open Employer Dashboard</Link>
        </div>
        <div className="card">
          <h2>Employee Claim</h2>
          <p>Generate proof locally and claim MockBTC.</p>
          <Link href="/claim">Open Claim Page</Link>
        </div>
      </div>
    </main>
  );
}
