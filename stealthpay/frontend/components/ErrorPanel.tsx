'use client';

import { useState } from 'react';

export function ErrorPanel({ message, details }: { message: string; details?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="card" role="alert">
      <p className="err"><strong>{message}</strong></p>
      {details ? (
        <>
          <button type="button" onClick={() => setOpen((v) => !v)}>
            {open ? 'Hide details' : 'Show details'}
          </button>
          {open ? <pre className="muted">{details}</pre> : null}
        </>
      ) : null}
    </div>
  );
}
