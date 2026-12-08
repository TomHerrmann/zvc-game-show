'use client';

import type * as Ably from 'ably';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

import { connect, gameChannel, playerInputChannel } from '@/lib/game/realtime';
import type { PublicState } from '@/lib/game/types';

type Saved = { clientId: string; nick: string };
const storageKey = (code: string) => `zvc-game:${code}`;

function load(code: string): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey(code)) || 'null') as Saved | null;
    if (s?.clientId) return s;
  } catch {}
  return { clientId: crypto.randomUUID(), nick: '' };
}

/** A player's phone: pick a nickname, then buzz and vote. */
export function PlayClient({ code }: { code: string }) {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [draft, setDraft] = useState('');
  const [live, setLive] = useState<'checking' | 'yes' | 'no'>('checking');
  const [state, setState] = useState<PublicState | null>(null);
  const [conn, setConn] = useState('connecting');
  const [myVotes, setMyVotes] = useState<Record<number, number>>({});
  const inputRef = useRef<Ably.RealtimeChannel | null>(null);

  useEffect(() => {
    const s = load(code);
    setSaved(s);
    setDraft(s.nick);
    fetch(`/api/rooms/${code}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d: { live?: boolean }) => setLive(d.live ? 'yes' : 'no'))
      .catch(() => setLive('no'));
  }, [code]);

  const joined = Boolean(saved?.nick) && live === 'yes';
  const myId = saved ? `p-${saved.clientId}` : '';

  useEffect(() => {
    if (!joined || !saved) return;
    const client = connect('player', code, saved.clientId);
    client.connection.on((change) => setConn(change.current));
    const ch = gameChannel(client, code);
    ch.subscribe('state', (msg) => {
      const next = msg.data as PublicState;
      setState((prev) => (prev && prev.seq > next.seq ? prev : next));
    });
    const input = playerInputChannel(client, code);
    inputRef.current = input;
    void input.presence.enter({ nick: saved.nick });
    return () => {
      inputRef.current = null;
      client.close();
    };
  }, [joined, saved, code]);

  const buzz = useCallback(() => {
    if (navigator.vibrate) navigator.vibrate(60);
    void inputRef.current?.publish('input', { type: 'buzz' });
  }, []);

  const vote = useCallback(
    (step: number, film: number) => {
      setMyVotes((v) => ({ ...v, [step]: film }));
      void inputRef.current?.publish('input', { type: 'vote', film });
    },
    []
  );

  if (live === 'checking' || !saved) return <main className="phone" />;

  if (live === 'no') {
    return (
      <main className="phone">
        <div className="status">No live game with code {code}</div>
        <Link className="btn" href="/play">
          Try another code
        </Link>
      </main>
    );
  }

  if (!saved.nick) {
    return (
      <main className="phone">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="mark" src="/brand/zvc-mark.png" alt="Zero Vision Cinema" />
        <form
          style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', maxWidth: 360 }}
          onSubmit={(e) => {
            e.preventDefault();
            const nick = draft.trim().replace(/\s+/g, ' ').slice(0, 16);
            if (!nick) return;
            const next = { ...saved, nick };
            localStorage.setItem(storageKey(code), JSON.stringify(next));
            setSaved(next);
          }}
        >
          <label className="status" htmlFor="nick">
            Nickname
          </label>
          <input
            id="nick"
            className="field"
            value={draft}
            maxLength={16}
            onChange={(e) => setDraft(e.target.value)}
            autoComplete="off"
            placeholder="GoreHound"
          />
          <button className="btn btn-blue btn-big" type="submit" disabled={!draft.trim()}>
            Join room {code}
          </button>
        </form>
      </main>
    );
  }

  const offline = conn !== 'connected';
  const q = state?.phase === 'question' ? state.question : null;
  const v = state?.phase === 'vote' ? state.vote : null;

  let body: React.ReactNode = <div className="status">You&apos;re in. Watch the screen.</div>;

  if (state?.intermission || state?.phase === 'ended') {
    body = <div className="status">{state.phase === 'ended' ? 'Thanks for playing' : 'Intermission'}</div>;
  } else if (q) {
    const pos = q.queue.findIndex((x) => x.id === myId);
    const verdict = q.judged[myId];
    const someoneRight = Object.values(q.judged).includes('right');
    const isCurrent = q.current === myId;
    const canBuzz = q.buzzOpen && pos === -1 && !someoneRight && !q.answer && !offline;
    let status = q.buzzOpen ? '' : 'Buzzers locked';
    if (verdict === 'right') status = 'Correct!';
    else if (verdict === 'wrong') status = 'Not quite. Locked out';
    else if (isCurrent) status = 'You’re up! Answer out loud';
    else if (pos >= 0) status = `Buzzed #${pos + 1}`;
    else if (someoneRight || q.answer) status = 'Answered';
    body = (
      <>
        <button
          type="button"
          className={`buzz-btn${isCurrent ? ' first' : ''}`}
          disabled={!canBuzz}
          onPointerDown={(e) => {
            e.preventDefault();
            if (canBuzz) buzz();
          }}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && canBuzz) buzz();
          }}
        >
          Buzz
        </button>
        <div className="status">{status}</div>
      </>
    );
  } else if (v && state) {
    const mine = myVotes[state.step];
    if (v.status === 'open') {
      body = (
        <>
          <div className="status">{v.name}</div>
          {v.films.map((f, i) => (
            <button key={i} type="button" className={`film-btn${mine === i ? ' on' : ''}`} onClick={() => vote(state.step, i)} disabled={offline}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {f.poster ? <img src={f.poster} alt="" /> : <span style={{ width: 48, height: 72, background: '#2b3a47', flex: 'none' }} />}
              <span>
                <span className="t">{f.title}</span>
                <br />
                <span className="y">{f.year}</span>
              </span>
            </button>
          ))}
          <div className="status">{mine != null ? 'Vote in. Tap another to change it' : 'Tap a film'}</div>
        </>
      );
    } else if (v.status === 'ready') {
      body = <div className="status">Vote opens soon</div>;
    } else {
      body = <div className="status">Votes are in. Watch the screen</div>;
    }
  }

  return (
    <main className="phone">
      <div className="nick">{saved.nick}</div>
      {body}
      {offline && <div className="err">Reconnecting…</div>}
      <button
        type="button"
        className="btn"
        style={{ minHeight: 36, padding: '6px 12px', fontSize: 12, opacity: 0.6 }}
        onClick={() => {
          const next = { ...saved, nick: '' };
          localStorage.setItem(storageKey(code), JSON.stringify(next));
          setSaved(next);
        }}
      >
        Change nickname
      </button>
    </main>
  );
}
