import type { Payload } from 'payload';

import type { RunOrderEntry, Step } from './game/types';

type MediaLike = { url?: string | null } | number | string | null | undefined;
const mediaUrl = (m: MediaLike): string | null => (m && typeof m === 'object' ? m.url || null : null);

export async function findLiveSession(payload: Payload, code: string) {
  const res = await payload.find({
    collection: 'game-sessions',
    where: { and: [{ roomCode: { equals: code } }, { status: { equals: 'live' } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  return res.docs[0] ?? null;
}

/** Turn a session's locked run order into full steps for the host console. */
export async function resolveSteps(payload: Payload, runOrder: RunOrderEntry[]): Promise<Step[]> {
  const qIds = runOrder.filter((e) => e.kind === 'question').map((e) => (e as { questionId: number | string }).questionId);
  const vIds = runOrder.filter((e) => e.kind === 'vote').map((e) => (e as { voteRoundId: number | string }).voteRoundId);

  const [questions, votes] = await Promise.all([
    qIds.length
      ? payload.find({ collection: 'questions', where: { id: { in: qIds } }, limit: qIds.length, depth: 1, overrideAccess: true })
      : Promise.resolve({ docs: [] as any[] }),
    vIds.length
      ? payload.find({ collection: 'vote-rounds', where: { id: { in: vIds } }, limit: vIds.length, depth: 1, overrideAccess: true })
      : Promise.resolve({ docs: [] as any[] }),
  ]);
  const qById = new Map(questions.docs.map((q: any) => [String(q.id), q]));
  const vById = new Map(votes.docs.map((v: any) => [String(v.id), v]));

  const steps: Step[] = [];
  for (const entry of runOrder) {
    if (entry.kind === 'question') {
      const q = qById.get(String(entry.questionId));
      if (!q) continue; // deleted since the show started
      steps.push({
        kind: 'question',
        questionId: q.id,
        blockName: entry.blockName,
        prompt: q.prompt,
        answer: q.answer,
        image: mediaUrl(q.image),
      });
    } else {
      const v = vById.get(String(entry.voteRoundId));
      if (!v) continue;
      steps.push({
        kind: 'vote',
        voteRoundId: v.id,
        name: v.name,
        voteSeconds: v.voteSeconds ?? 30,
        films: (v.films || []).map((f: any) => ({
          title: f.title || f.imdbId || 'Untitled',
          year: f.year || '',
          poster: mediaUrl(f.poster) || f.omdbPoster || null,
        })),
      });
    }
  }
  return steps;
}
