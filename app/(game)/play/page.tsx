'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { CODE_ALPHABET } from '@/lib/game/roomCode';

/** Type the room code shown on the screen. */
export default function EnterCode() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const clean = (v: string) =>
    v
      .toUpperCase()
      .split('')
      .filter((c) => CODE_ALPHABET.includes(c))
      .join('')
      .slice(0, 4);
  return (
    <main className="phone">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="mark" src="/brand/zvc-mark.png" alt="Zero Vision Cinema" />
      <form
        style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', maxWidth: 360 }}
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length === 4) router.push(`/play/${code}`);
        }}
      >
        <label className="status" htmlFor="code">
          Room code
        </label>
        <input
          id="code"
          className="field"
          value={code}
          onChange={(e) => setCode(clean(e.target.value))}
          autoCapitalize="characters"
          autoComplete="off"
          inputMode="text"
          placeholder="ABCD"
        />
        <button className="btn btn-blue btn-big" type="submit" disabled={code.length !== 4}>
          Join
        </button>
      </form>
    </main>
  );
}
