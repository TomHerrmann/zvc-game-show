import config from '@payload-config';
import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';

type Body = {
  currentStep?: number;
  questionRun?: number | string;
  end?: boolean;
  voteResult?: { voteRoundId: number | string; counts: { title: string; votes: number }[]; winner: string | null };
};

/** Admin-only: save progress from the host console. No player data is accepted. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: req.headers });
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as Body;
  const session = await payload.findByID({ collection: 'game-sessions', id, depth: 0, overrideAccess: true }).catch(() => null);
  if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });

  const data: Record<string, unknown> = {};
  if (Number.isInteger(body.currentStep)) data.currentStep = body.currentStep;
  if (body.questionRun != null) {
    const run = ((session.questionsRun as (number | string)[] | null) || []).map(String);
    if (!run.includes(String(body.questionRun))) data.questionsRun = [...run, body.questionRun];
  }
  if (body.end) {
    data.status = 'ended';
    data.endedAt = new Date().toISOString();
  }
  if (Object.keys(data).length) {
    await payload.update({ collection: 'game-sessions', id, data, overrideAccess: true });
  }

  if (body.voteResult) {
    const { voteRoundId, counts, winner } = body.voteResult;
    await payload.update({
      collection: 'vote-rounds',
      id: voteRoundId,
      data: {
        result: {
          winner: winner ?? '',
          counts: counts.map((c) => ({ title: String(c.title).slice(0, 200), votes: Number(c.votes) || 0 })),
          decidedAt: new Date().toISOString(),
        },
      },
      overrideAccess: true,
    });
  }
  return NextResponse.json({ ok: true });
}
