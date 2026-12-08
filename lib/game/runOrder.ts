import type { RunOrderEntry } from './types';

type Rel = number | string | { id: number | string } | null | undefined;
const idOf = (r: Rel): number | string | null => (r == null ? null : typeof r === 'object' ? r.id : r);

export type ShowSegments = Array<
  | { blockType: 'questionBlock'; block: Rel | { id: number | string; name: string; playMode: string; questions: Rel[] } }
  | { blockType: 'filmVote'; voteRound: Rel }
>;

/** Fisher-Yates shuffle that returns a new array. */
export function shuffle<T>(items: T[], rand: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Flatten a show's segments (populated to depth 1+) into the locked run order.
 * Shuffled blocks are drawn here, once, when the show starts.
 */
export function buildRunOrder(segments: ShowSegments, rand: () => number = Math.random): RunOrderEntry[] {
  const order: RunOrderEntry[] = [];
  for (const seg of segments) {
    if (seg.blockType === 'questionBlock') {
      const block = seg.block;
      if (!block || typeof block !== 'object' || !('questions' in block)) continue;
      const ids = (block.questions || []).map(idOf).filter((x): x is number | string => x != null);
      const played = block.playMode === 'shuffle' ? shuffle(ids, rand) : ids;
      for (const questionId of played) order.push({ kind: 'question', questionId, blockName: block.name });
    } else if (seg.blockType === 'filmVote') {
      const id = idOf(seg.voteRound);
      if (id != null) order.push({ kind: 'vote', voteRoundId: id });
    }
  }
  return order;
}
