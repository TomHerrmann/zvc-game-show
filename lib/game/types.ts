/** Shared shapes for the live game. Nothing here is stored in the database. */

export type FilmOption = { title: string; year: string; poster: string | null };

/** One step of a running show, fully resolved for the host console. */
export type Step =
  | {
      kind: 'question';
      questionId: number | string;
      blockName: string;
      prompt: string;
      answer: string;
      image: string | null;
    }
  | {
      kind: 'vote';
      voteRoundId: number | string;
      name: string;
      voteSeconds: number;
      films: FilmOption[];
    };

/** Locked run order saved on the session (ids only). */
export type RunOrderEntry =
  | { kind: 'question'; questionId: number | string; blockName: string }
  | { kind: 'vote'; voteRoundId: number | string };

export type Player = { id: string; nick: string };

export type BuzzEntry = { id: string; at: number };

export type Judgement = 'right' | 'wrong';

/** Everything the host console tracks while running. Lives in the browser. */
export type HostState = {
  step: number; // -1 = lobby
  intermission: boolean;
  ended: boolean;
  hidden: string[]; // player ids whose nickname is hidden
  // Current question
  buzzOpen: boolean;
  buzzes: BuzzEntry[]; // sorted by Ably server time
  judged: Record<string, Judgement>;
  revealed: boolean;
  // Current vote
  vote: {
    status: 'ready' | 'open' | 'closed' | 'revealed';
    startedAt: number | null;
    endsAt: number | null;
    ballots: Record<string, number>; // player id -> film index
  };
};

/** What the projector and phones see. Answers appear only once revealed. */
export type PublicState = {
  v: 1;
  seq: number;
  phase: 'lobby' | 'question' | 'vote' | 'ended';
  intermission: boolean;
  step: number;
  totalSteps: number;
  players: { id: string; nick: string }[];
  question: null | {
    blockName: string;
    prompt: string;
    image: string | null;
    answer: string | null;
    buzzOpen: boolean;
    queue: { id: string; nick: string }[];
    current: string | null; // player id now answering
    judged: Record<string, Judgement>;
  };
  vote: null | {
    name: string;
    films: FilmOption[];
    status: 'ready' | 'open' | 'closed' | 'revealed';
    startedAt: number | null;
    endsAt: number | null;
    counts: number[] | null; // only once revealed
    winner: number | null;
  };
};

/** Messages phones publish on the input channel. */
export type InputMessage = { type: 'buzz' } | { type: 'vote'; film: number };
