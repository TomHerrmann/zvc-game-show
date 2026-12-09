'use client';

import type * as Ably from 'ably';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ScreenView } from '@/components/ScreenView';
import * as E from '@/lib/game/engine';
import { connect, gameChannel, playerInputChannel } from '@/lib/game/realtime';
import type { HostState, InputMessage, Player, Step } from '@/lib/game/types';

type Props = {
  sessionId: number | string;
  code: string;
  title: string;
  steps: Step[];
  startStep: number;
  ended: boolean;
};

const save = (sessionId: Props['sessionId'], body: Record<string, unknown>) =>
  fetch(`/api/sessions/${sessionId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => undefined);

/** Opens the audience window, straight onto the projector when Chrome allows it. */
async function openProjector(code: string) {
  const url = `/screen/${code}`;
  type ScreenDetails = { screens: Array<{ isPrimary: boolean; availLeft: number; availTop: number; availWidth: number; availHeight: number }> };
  const w = window as unknown as { getScreenDetails?: () => Promise<ScreenDetails> };
  try {
    if (w.getScreenDetails) {
      const details = await w.getScreenDetails();
      const target = details.screens.find((s) => !s.isPrimary);
      if (target) {
        window.open(
          url,
          'zvc-screen',
          `left=${target.availLeft},top=${target.availTop},width=${target.availWidth},height=${target.availHeight}`
        );
        return;
      }
    }
  } catch {
    // Permission denied or unsupported: fall through to a normal window.
  }
  window.open(url, 'zvc-screen', 'width=1280,height=720');
}

export function HostClient({ sessionId, code, title, steps, startStep, ended }: Props) {
  const [hs, setHs] = useState<HostState>(() => ({ ...E.initialState(startStep), ended }));
  const [players, setPlayers] = useState<Player[]>([]);
  const [conn, setConn] = useState('connecting');
  const [voteSeconds, setVoteSeconds] = useState<number | null>(null);
  const [joinUrl, setJoinUrl] = useState('');
  // Seeded from the clock so a reloaded host console always publishes a higher
  // seq than before; screens and phones drop anything that looks older.
  const seq = useRef(Date.now());
  // Every nickname seen this session, kept after a phone leaves presence.
  const known = useRef(new Map<string, string>());
  const stateCh = useRef<Ably.RealtimeChannel | null>(null);
  const hsRef = useRef(hs);
  hsRef.current = hs;

  const step = hs.step >= 0 ? steps[hs.step] : undefined;
  const knownPlayers = useCallback(() => [...known.current].map(([id, nick]) => ({ id, nick })), []);
  const publicState = useMemo(
    () => E.toPublic(hs, steps, players, ++seq.current, knownPlayers()),
    [hs, steps, players, knownPlayers]
  );

  // Connect once: publish state, hear buzzes, votes and who is in the room.
  useEffect(() => {
    setJoinUrl(`${window.location.origin}/play/${code}`);
    const client = connect('host', code);
    client.connection.on((c) => setConn(c.current));
    stateCh.current = gameChannel(client, code);
    const input = playerInputChannel(client, code);

    const syncPresence = async () => {
      const members = await input.presence.get();
      const list = members
        .filter((m) => m.clientId?.startsWith('p-'))
        .sort((a, b) => a.timestamp - b.timestamp)
        .map((m) => ({ id: m.clientId!, nick: String((m.data as { nick?: string })?.nick || '').slice(0, 16) || E.HIDDEN_NICK }));
      for (const p of list) known.current.set(p.id, p.nick);
      setPlayers(list);
    };
    void input.presence.subscribe(() => void syncPresence());
    void syncPresence();

    void input.subscribe('input', (msg) => {
      const id = msg.clientId;
      if (!id?.startsWith('p-')) return;
      const data = msg.data as InputMessage;
      setHs((s) => {
        const cur = s.step >= 0 ? steps[s.step] : undefined;
        if (data?.type === 'buzz' && cur?.kind === 'question') return E.addBuzz(s, { id, at: msg.timestamp ?? Date.now() });
        if (data?.type === 'vote' && cur?.kind === 'vote') return E.castVote(s, id, Number(data.film), cur.films.length, Date.now());
        return s;
      });
    });
    return () => {
      stateCh.current = null;
      client.close();
    };
  }, [code, steps]);

  // Publish every change to the projector and phones.
  useEffect(() => {
    if (conn === 'connected') void stateCh.current?.publish('state', publicState);
  }, [publicState, conn]);

  // Close the vote automatically when its timer runs out.
  useEffect(() => {
    if (hs.vote.status !== 'open' || !hs.vote.endsAt) return;
    const t = setInterval(() => {
      if (Date.now() >= (hsRef.current.vote.endsAt ?? Infinity)) setHs((s) => E.closeVote(s));
    }, 250);
    return () => clearInterval(t);
  }, [hs.vote.status, hs.vote.endsAt]);

  // Warn before the tab closes or reloads mid-show: a reload loses this
  // question's buzzes and any open vote.
  useEffect(() => {
    if (hs.step < 0 || hs.ended) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [hs.step, hs.ended]);

  const go = useCallback(
    (target: number) => {
      const next = Math.max(-1, Math.min(steps.length - 1, target));
      const s = hsRef.current;
      if (next === s.step) return;
      if ((s.vote.status === 'open' || s.vote.status === 'closed') && !window.confirm('Leave this vote? The ballots will be lost.')) return;
      setHs((s) => E.goTo(s, next, steps.length));
      setVoteSeconds(null);
      const st = steps[next];
      void save(sessionId, { currentStep: next, ...(st?.kind === 'question' ? { questionRun: st.questionId } : {}) });
    },
    [steps, sessionId]
  );

  const revealVote = useCallback(() => {
    const s = hsRef.current;
    if (step?.kind !== 'vote' || s.vote.status !== 'closed') return;
    const counts = E.tally(s.vote.ballots, step.films.length);
    const w = E.winnerOf(counts);
    setHs(E.revealVote);
    void save(sessionId, {
      voteResult: {
        voteRoundId: step.voteRoundId,
        counts: step.films.map((f, i) => ({ title: f.title, votes: counts[i] })),
        winner: w != null ? step.films[w].title : null,
      },
    });
  }, [step, sessionId]);

  const startVote = useCallback(() => {
    if (step?.kind !== 'vote') return;
    setHs((s) => E.startVote(s, voteSeconds ?? step.voteSeconds, Date.now()));
  }, [step, voteSeconds]);

  const resetBuzzers = useCallback(() => {
    if (hsRef.current.buzzes.length > 0 && !window.confirm('Clear the buzz queue?')) return;
    setHs(E.resetBuzzers);
  }, []);

  const endShow = useCallback(() => {
    if (!window.confirm('End the show? Phones will see "Thanks for playing".')) return;
    setHs((s) => ({ ...s, ended: true }));
    void save(sessionId, { end: true });
  }, [sessionId]);

  // Keyboard shortcuts (ignored while typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const s = hsRef.current;
      if (k === ' ' || k === 'arrowright') {
        e.preventDefault();
        go(s.step + 1);
      } else if (k === 'arrowleft') go(s.step - 1);
      else if (k === 'b') setHs(E.openBuzzers);
      else if (k === 'l') setHs(E.lockBuzzers);
      else if (k === 'y') setHs((x) => E.judge(x, 'right'));
      else if (k === 'n') setHs((x) => E.judge(x, 'wrong'));
      else if (k === 'x') resetBuzzers();
      else if (k === 'r') {
        if (step?.kind === 'vote') revealVote();
        else setHs(E.reveal);
      } else if (k === 'i') setHs(E.toggleIntermission);
      else if (k === 'v' && s.vote.status === 'ready') startVote();
      else if (k === 'c') setHs(E.closeVote);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, revealVote, startVote, resetBuzzers, step]);

  const current = E.currentBuzzer(hs);
  const nick = (id: string) => E.nickFor(hs, knownPlayers(), id);
  const counts = step?.kind === 'vote' ? E.tally(hs.vote.ballots, step.films.length) : [];

  return (
    <div className="host">
      <header className="host-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/zvc-logotype.png" alt="Zero Vision Cinema" />
        <span>{title}</span>
        {hs.ended ? <span className="label">Ended</span> : <span className="live">Live</span>}
        <span className="grow" />
        <span className="label">Room</span>
        <span className="code">{code}</span>
        <span className="label">{players.length} players</span>
        {conn !== 'connected' && <span className="err">{conn}…</span>}
        <button type="button" className="btn" onClick={() => void openProjector(code)}>
          Open projector window
        </button>
        <Link className="btn" href="/host">
          All shows
        </Link>
      </header>

      <div className="host-body">
        <nav className="host-col" aria-label="Run of show">
          <div className="label" style={{ fontSize: 12, padding: '0 10px 8px' }}>
            Run of show
          </div>
          <button type="button" className={`runrow${hs.step === -1 ? ' on' : ''}`} onClick={() => go(-1)}>
            <span className="n">0</span>
            <span>
              <span className="k">Lobby</span>
              <br />
              <span className="t">QR code and room code</span>
            </span>
          </button>
          {steps.map((st, i) => (
            <button
              type="button"
              key={i}
              className={`runrow${i === hs.step ? ' on' : ''}${i < hs.step ? ' done' : ''}`}
              onClick={() => go(i)}
            >
              <span className="n">{i + 1}</span>
              <span>
                <span className="k">{st.kind === 'question' ? st.blockName : 'Film vote'}</span>
                <br />
                <span className="t">{st.kind === 'question' ? st.prompt.slice(0, 70) : st.name}</span>
              </span>
            </button>
          ))}
        </nav>

        <main className="host-main">
          <div className="row" style={{ alignItems: 'stretch' }}>
            <div style={{ flex: '1 1 420px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="label" style={{ fontSize: 12 }}>
                On the projector{hs.intermission ? ' · intermission' : ''}
              </span>
              <div className="preview">
                <ScreenView state={publicState} code={code} joinUrl={joinUrl} />
              </div>
            </div>
            {step?.kind === 'question' && (
              <div className="panel" style={{ flex: '0 1 280px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span className="label" style={{ fontSize: 12 }}>
                  Answer key · only you see this
                </span>
                <span style={{ fontSize: 18, lineHeight: 1.3 }}>{step.prompt}</span>
                <span className="answer-key">{step.answer}</span>
              </div>
            )}
          </div>

          {step?.kind === 'question' && (
            <div className="panel row">
              <div className="grow" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span className="label" style={{ fontSize: 12 }}>
                  {current ? 'Answering now' : hs.buzzOpen ? 'Buzzers open · waiting' : 'Buzzers locked'}
                </span>
                <span className="display" style={{ fontSize: 40 }}>
                  {current ? nick(current) : '—'}
                </span>
                <span className="keys">
                  {hs.buzzes
                    .map((b, i) => `${i + 1}. ${nick(b.id)}${hs.judged[b.id] ? ` (${hs.judged[b.id]})` : ''}`)
                    .join(' · ') || 'No buzzes yet'}
                </span>
              </div>
              <button type="button" className="btn btn-blue btn-big" disabled={!current} onClick={() => setHs((s) => E.judge(s, 'right'))}>
                ✓ Correct
              </button>
              <button type="button" className="btn btn-red btn-big" disabled={!current} onClick={() => setHs((s) => E.judge(s, 'wrong'))}>
                ✗ Wrong · next
              </button>
            </div>
          )}

          {step?.kind === 'vote' && (
            <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span className="label" style={{ fontSize: 12 }}>
                Live count · only you see this until you reveal
              </span>
              {step.films.map((f, i) => (
                <div className="row" key={i}>
                  <span className="grow">
                    {i + 1}. {f.title} {f.year && `(${f.year})`}
                  </span>
                  <span className="display" style={{ fontSize: 28 }}>
                    {counts[i]}
                  </span>
                </div>
              ))}
              <div className="row">
                <label className="label" htmlFor="secs" style={{ fontSize: 12 }}>
                  Seconds
                </label>
                <input
                  id="secs"
                  type="number"
                  min={5}
                  max={600}
                  value={voteSeconds ?? step.voteSeconds}
                  disabled={hs.vote.status !== 'ready'}
                  onChange={(e) => setVoteSeconds(Math.max(5, Math.min(600, Number(e.target.value) || 30)))}
                  style={{ width: 90, background: '#1f1f1f', color: '#fffdf6', border: '1px solid #555', padding: 10, fontSize: 18 }}
                />
                <button type="button" className="btn btn-blue" disabled={hs.vote.status !== 'ready'} onClick={startVote}>
                  Start vote (V)
                </button>
                <button type="button" className="btn" disabled={hs.vote.status !== 'open'} onClick={() => setHs(E.closeVote)}>
                  Close early (C)
                </button>
                <button type="button" className="btn btn-glow" disabled={hs.vote.status !== 'closed'} onClick={revealVote}>
                  Reveal winner (R)
                </button>
                <span className="label" style={{ fontSize: 12 }}>
                  {hs.vote.status}
                </span>
              </div>
            </div>
          )}

          <div className="row">
            <button type="button" className="btn" onClick={() => go(hs.step - 1)} disabled={hs.step < 0}>
              ← Back
            </button>
            {step?.kind === 'question' && (
              <>
                <button type="button" className="btn" onClick={() => setHs(hs.buzzOpen ? E.lockBuzzers : E.openBuzzers)}>
                  {hs.buzzOpen ? 'Lock buzzers (L)' : 'Open buzzers (B)'}
                </button>
                <button type="button" className="btn" onClick={resetBuzzers}>
                  Reset buzzers (X)
                </button>
                <button type="button" className="btn" onClick={() => setHs(E.reveal)}>
                  {hs.revealed ? 'Hide answer (R)' : 'Reveal answer (R)'}
                </button>
              </>
            )}
            <button type="button" className="btn" onClick={() => setHs(E.toggleIntermission)}>
              {hs.intermission ? 'End intermission (I)' : 'Intermission (I)'}
            </button>
            <span className="grow" />
            {hs.step < steps.length - 1 ? (
              <button type="button" className="btn btn-glow btn-big" onClick={() => go(hs.step + 1)}>
                Next →
              </button>
            ) : (
              <button type="button" className="btn btn-red btn-big" onClick={endShow} disabled={hs.ended}>
                End show
              </button>
            )}
          </div>
          <span className="keys">
            Keys: Space / → next · ← back · B open buzzers · L lock · Y correct · N wrong · X reset · R reveal · I intermission · V
            start vote · C close vote
          </span>
        </main>

        <aside className="host-col" aria-label="Players">
          <div className="label" style={{ fontSize: 12, padding: '0 4px 8px' }}>
            Players · {players.length}
          </div>
          {players.length === 0 && <p className="keys">Nobody yet. Show the lobby so people can scan in.</p>}
          {players.map((p) => {
            const hidden = hs.hidden.includes(p.id);
            return (
              <div className={`player${hidden ? ' hidden' : ''}`} key={p.id}>
                <span className="grow">{p.nick}</span>
                <button
                  type="button"
                  className="btn"
                  style={{ minHeight: 30, padding: '4px 8px', fontSize: 11 }}
                  onClick={() => setHs((s) => E.toggleHidden(s, p.id))}
                >
                  {hidden ? 'Show' : 'Hide'}
                </button>
              </div>
            );
          })}
        </aside>
      </div>
    </div>
  );
}
