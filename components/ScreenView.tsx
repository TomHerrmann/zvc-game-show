'use client';

import { useEffect, useState } from 'react';

import type { PublicState } from '@/lib/game/types';
import { QrCode } from './QrCode';

const LOGO = '/brand/zvc-logotype.png';
const MARK = '/brand/zvc-mark.png';

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** The audience view. Used full screen on the projector and as the host preview. */
export function ScreenView({ state, code, joinUrl }: { state: PublicState | null; code: string; joinUrl: string }) {
  const votingOpen = state?.vote?.status === 'open';
  const now = useNow(votingOpen);

  return <div className="stage">{renderBody(state, code, joinUrl, now)}</div>;
}

function renderBody(state: PublicState | null, code: string, joinUrl: string, now: number) {
  if (!state || state.phase === 'lobby') return <Lobby state={state} code={code} joinUrl={joinUrl} />;

  if (state.intermission || state.phase === 'ended') {
    return (
      <div className="pad center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} alt="Zero Vision Cinema" style={{ height: '46cqh' }} />
      </div>
    );
  }

  if (state.phase === 'question' && state.question) {
    const q = state.question;
    const current = q.current ? q.queue.find((x) => x.id === q.current) : null;
    const settled = Object.entries(q.judged).find(([, v]) => v === 'right');
    const winner = settled ? q.queue.find((x) => x.id === settled[0]) : null;
    const waiting = current ? q.queue.filter((x) => x.id !== current.id && q.judged[x.id] !== 'wrong') : [];
    return (
      <>
        <div className="pad">
          <div className="q-status" style={{ alignItems: 'center' }}>
            <span>{q.blockName}</span>
            <span>
              {state.step + 1} / {state.totalSteps}
            </span>
          </div>
          <div className="q-main">
            {q.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="q-image" src={q.image} alt="" />
            )}
            <h1 className={`q-prompt${q.prompt.length > 90 ? ' long' : ''}`}>{q.prompt}</h1>
            {q.answer && <div className="q-answer">{q.answer}</div>}
          </div>
          <div className="q-status">
            <span>{q.buzzOpen ? 'Buzzers open' : 'Buzzers locked'}</span>
            <span>{state.players.length} playing</span>
          </div>
        </div>
        {!q.answer && winner && (
          <div className="overlay right">
            <div className="small">Correct</div>
            <div className="who">{winner.nick}</div>
          </div>
        )}
        {!q.answer && !winner && current && (
          <div className="overlay buzz">
            <div className="small" style={{ color: 'var(--static)' }}>
              First in
            </div>
            <div className="who">{current.nick}</div>
            {waiting.length > 0 && (
              <div className="queue">
                {waiting.slice(0, 4).map((w, i) => (
                  <span key={w.id}>
                    {i + 2}. {w.nick}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </>
    );
  }

  if (state.phase === 'vote' && state.vote) {
    const v = state.vote;
    if (v.status === 'revealed' && v.counts) {
      const w = v.winner;
      const film = w != null ? v.films[w] : null;
      return (
        <div className="pad result">
          {film && <Poster film={film} />}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3cqh', flex: 1 }}>
            <span className="tag">{v.name}</span>
            <h1 className="display" style={{ margin: 0, fontSize: '15cqh', lineHeight: 0.95 }}>
              {film ? film.title : 'No votes'}
            </h1>
            <div className="tally">
              {v.films.map((f, i) => (
                <div key={i} style={{ color: i === w ? 'var(--blue-light)' : 'var(--static)' }}>
                  <span>{f.title}</span>
                  <span>{v.counts![i]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }
    const left = v.endsAt ? v.endsAt - now : 0;
    return (
      <>
        <div className="pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1cqh' }}>
              <span className="tag">
                {v.status === 'open' ? 'Voting open · vote on your phone' : v.status === 'closed' ? 'Voting closed' : 'Film vote'}
              </span>
              <h1 className="display" style={{ margin: 0, fontSize: '9cqh' }}>
                {v.name}
              </h1>
            </div>
            {v.status === 'open' && (
              <span className="display" style={{ fontSize: '15cqh', lineHeight: 0.8 }}>
                {fmt(left)}
              </span>
            )}
          </div>
          <div className="vote-films" style={{ gridTemplateColumns: `repeat(${v.films.length}, minmax(0, 1fr))` }}>
            {v.films.map((f, i) => (
              <div className="vote-film" key={i}>
                <Poster film={f} />
                <div className="vote-key">Option {i + 1}</div>
              </div>
            ))}
          </div>
        </div>
        {v.status === 'open' && <TimerBar startedAt={v.startedAt} endsAt={v.endsAt} now={now} />}
      </>
    );
  }

  return <Lobby state={state} code={code} joinUrl={joinUrl} />;
}

function TimerBar({ startedAt, endsAt, now }: { startedAt: number | null; endsAt: number | null; now: number }) {
  if (!endsAt || !startedAt) return null;
  const span = Math.max(1, endsAt - startedAt);
  const pct = Math.max(0, Math.min(1, (endsAt - now) / span));
  return <div className={`timerbar${endsAt - now < 5000 ? ' hot' : ''}`} style={{ width: `${pct * 100}%` }} />;
}

function Poster({ film }: { film: { title: string; year: string; poster: string | null } }) {
  return (
    <div className={`poster${film.poster ? ' has-img' : ''}`} style={film.poster ? { backgroundImage: `url("${film.poster}")` } : undefined}>
      <div className="poster-text">
        <div className="poster-title">{film.title}</div>
        {film.year && <div className="poster-year">{film.year}</div>}
      </div>
    </div>
  );
}

function Lobby({ state, code, joinUrl }: { state: PublicState | null; code: string; joinUrl: string }) {
  const players = state?.players ?? [];
  return (
    <div className="pad lobby">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <QrCode value={joinUrl} />
        <div className="url">{joinUrl.replace(/^https?:\/\//, '')}</div>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2.4cqh' }}>
        <span className="tag">Room code</span>
        <div className="code">{code}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '1.6cqh' }}>
          <span className="count">{players.length}</span>
          <span className="tag">{players.length === 1 ? 'Player in' : 'Players in'}</span>
        </div>
        <div className="chips">
          {players.slice(-24).map((p) => (
            <span className="chip" key={p.id}>
              {p.nick}
            </span>
          ))}
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo-corner" src={MARK} alt="Zero Vision Cinema" style={{ top: '4cqh', bottom: 'auto' }} />
    </div>
  );
}
