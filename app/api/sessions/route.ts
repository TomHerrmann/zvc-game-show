import config from '@payload-config';
import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';

import { newRoomCode } from '@/lib/game/roomCode';
import { buildRunOrder, type ShowSegments } from '@/lib/game/runOrder';
import { findLiveSession } from '@/lib/sessions';

/** Admin-only: start a live session of a show. Locks the run order. */
export async function POST(req: NextRequest) {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: req.headers });
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { showId } = (await req.json().catch(() => ({}))) as { showId?: number | string };
  if (showId == null) return NextResponse.json({ error: 'showId is required' }, { status: 400 });

  const show = await payload.findByID({ collection: 'game-shows', id: showId, depth: 2, overrideAccess: true }).catch(() => null);
  if (!show) return NextResponse.json({ error: 'Show not found' }, { status: 404 });

  const runOrder = buildRunOrder((show.segments || []) as unknown as ShowSegments);
  if (!runOrder.length) return NextResponse.json({ error: 'This show has no questions or votes yet' }, { status: 400 });

  let roomCode = newRoomCode();
  for (let i = 0; i < 20 && (await findLiveSession(payload, roomCode)); i += 1) roomCode = newRoomCode();

  const session = await payload.create({
    collection: 'game-sessions',
    data: { show: show.id, roomCode, status: 'live', runOrder, currentStep: -1, startedAt: new Date().toISOString() },
    overrideAccess: true,
  });
  return NextResponse.json({ id: session.id, roomCode });
}
