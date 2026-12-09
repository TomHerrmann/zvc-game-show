import config from '@payload-config';
import { NextResponse } from 'next/server';
import { getPayload } from 'payload';

import { isRoomCode } from '@/lib/game/roomCode';
import { findLiveSession } from '@/lib/sessions';

/** Is there a live game with this room code? Used by phones before joining. */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase();
  if (!isRoomCode(code)) return NextResponse.json({ live: false });
  const payload = await getPayload({ config });
  const live = Boolean(await findLiveSession(payload, code));
  return NextResponse.json({ live }, { headers: { 'Cache-Control': 'no-store' } });
}
