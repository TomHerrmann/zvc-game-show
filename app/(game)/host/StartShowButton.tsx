'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function StartShowButton({ showId }: { showId: number | string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
      <button
        type="button"
        className="btn btn-glow"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError('');
          const res = await fetch('/api/sessions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ showId }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            setError(data.error || 'Could not start the show');
            setBusy(false);
            return;
          }
          router.push(`/host/${data.id}`);
        }}
      >
        {busy ? 'Starting…' : 'Start show'}
      </button>
      {error && <span className="err">{error}</span>}
    </span>
  );
}
