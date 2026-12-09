import type { BuzzEntry, HostState, Judgement, Player, PublicState, Step } from './types';

/**
 * Pure game rules for the host console. The console keeps a HostState, runs
 * these on clicks and incoming messages, and publishes toPublic() to Ably.
 */

export const HIDDEN_NICK = 'Player';

const emptyVote = (): HostState['vote'] => ({ status: 'ready', startedAt: null, endsAt: null, ballots: {} });

export function initialState(step = -1): HostState {
  return {
    step,
    intermission: false,
    ended: false,
    hidden: [],
    buzzOpen: false,
    buzzes: [],
    judged: {},
    revealed: false,
    vote: emptyVote(),
  };
}

/** Move to a step (or the lobby at -1). Clears the per-step state. */
export function goTo(s: HostState, step: number, totalSteps: number): HostState {
  const clamped = Math.max(-1, Math.min(totalSteps - 1, step));
  return { ...initialState(clamped), hidden: s.hidden, intermission: false, ended: false };
}

export function openBuzzers(s: HostState): HostState {
  return { ...s, buzzOpen: true };
}

export function lockBuzzers(s: HostState): HostState {
  return { ...s, buzzOpen: false };
}

/** Clear every buzz and judgement for this question and reopen. */
export function resetBuzzers(s: HostState): HostState {
  return { ...s, buzzes: [], judged: {}, buzzOpen: true, revealed: false };
}

/** Who is answering now: earliest buzz not yet ruled wrong. */
export function currentBuzzer(s: HostState): string | null {
  for (const b of s.buzzes) {
    if (s.judged[b.id] !== 'wrong') return b.id;
  }
  return null;
}

/**
 * Record a buzz, ordered by Ably's server timestamp. Ignored when buzzers are
 * closed, the player already buzzed, the question is settled, or the player
 * was hidden by the host.
 */
export function addBuzz(s: HostState, buzz: BuzzEntry): HostState {
  if (!s.buzzOpen || s.revealed) return s;
  if (s.hidden.includes(buzz.id)) return s;
  if (s.buzzes.some((b) => b.id === buzz.id)) return s;
  if (Object.values(s.judged).includes('right')) return s;
  const buzzes = [...s.buzzes, buzz].sort((a, b) => a.at - b.at);
  return { ...s, buzzes };
}

/**
 * Rule on the current buzzer. Right settles the question and locks buzzers.
 * Wrong locks that player out and passes to the next in the queue; buzzers
 * stay open for everyone else.
 */
export function judge(s: HostState, verdict: Judgement): HostState {
  const id = currentBuzzer(s);
  if (!id) return s;
  const judged = { ...s.judged, [id]: verdict };
  return verdict === 'right' ? { ...s, judged, buzzOpen: false } : { ...s, judged };
}

export function reveal(s: HostState): HostState {
  return { ...s, revealed: !s.revealed, buzzOpen: s.revealed ? s.buzzOpen : false };
}

export function toggleIntermission(s: HostState): HostState {
  return { ...s, intermission: !s.intermission };
}

export function toggleHidden(s: HostState, id: string): HostState {
  const hidden = s.hidden.includes(id) ? s.hidden.filter((h) => h !== id) : [...s.hidden, id];
  return { ...s, hidden };
}

// ---- Votes ----

export function startVote(s: HostState, seconds: number, now: number): HostState {
  return { ...s, vote: { status: 'open', startedAt: now, endsAt: now + seconds * 1000, ballots: {} } };
}

/** A phone's vote. Players can change their pick while voting is open. */
export function castVote(s: HostState, id: string, film: number, filmCount: number, now: number): HostState {
  if (s.vote.status !== 'open') return s;
  if (s.vote.endsAt != null && now > s.vote.endsAt) return s;
  if (!Number.isInteger(film) || film < 0 || film >= filmCount) return s;
  if (s.hidden.includes(id)) return s;
  return { ...s, vote: { ...s.vote, ballots: { ...s.vote.ballots, [id]: film } } };
}

export function closeVote(s: HostState): HostState {
  if (s.vote.status !== 'open') return s;
  return { ...s, vote: { ...s.vote, status: 'closed' } };
}

export function revealVote(s: HostState): HostState {
  if (s.vote.status !== 'closed') return s;
  return { ...s, vote: { ...s.vote, status: 'revealed' } };
}

export function tally(ballots: Record<string, number>, filmCount: number): number[] {
  const counts = Array.from({ length: filmCount }, () => 0);
  for (const f of Object.values(ballots)) if (f >= 0 && f < filmCount) counts[f] += 1;
  return counts;
}

/** Index of the most-voted film. Ties go to the earlier film in the list. */
export function winnerOf(counts: number[]): number | null {
  if (!counts.length || counts.every((c) => c === 0)) return null;
  let best = 0;
  counts.forEach((c, i) => {
    if (c > counts[best]) best = i;
  });
  return best;
}

// ---- Public view ----

export function nickFor(s: HostState, players: Player[], id: string): string {
  if (s.hidden.includes(id)) return HIDDEN_NICK;
  return players.find((p) => p.id === id)?.nick || HIDDEN_NICK;
}

// `known` is every nickname seen this session, so a phone that drops out of
// presence (screen locked) still shows its name in the buzz queue.
export function toPublic(s: HostState, steps: Step[], players: Player[], seq: number, known: Player[] = players): PublicState {
  const step = s.step >= 0 ? steps[s.step] : undefined;
  const base: PublicState = {
    v: 1,
    seq,
    phase: s.ended ? 'ended' : !step ? 'lobby' : step.kind,
    intermission: s.intermission,
    step: s.step,
    totalSteps: steps.length,
    players: players.filter((p) => !s.hidden.includes(p.id)).map((p) => ({ id: p.id, nick: p.nick })),
    question: null,
    vote: null,
  };
  if (s.ended) return base;
  if (step?.kind === 'question') {
    base.question = {
      blockName: step.blockName,
      prompt: step.prompt,
      image: step.image,
      answer: s.revealed ? step.answer : null,
      buzzOpen: s.buzzOpen,
      queue: s.buzzes.map((b) => ({ id: b.id, nick: nickFor(s, known, b.id) })),
      current: currentBuzzer(s),
      judged: s.judged,
    };
  }
  if (step?.kind === 'vote') {
    const counts = tally(s.vote.ballots, step.films.length);
    const shown = s.vote.status === 'revealed';
    base.vote = {
      name: step.name,
      films: step.films,
      status: s.vote.status,
      startedAt: s.vote.startedAt,
      endsAt: s.vote.endsAt,
      counts: shown ? counts : null,
      winner: shown ? winnerOf(counts) : null,
    };
  }
  return base;
}
