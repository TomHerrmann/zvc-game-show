import config from '@payload-config';
import * as Ably from 'ably';
import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';

import { inputChannel, isRoomCode, stateChannel } from '@/lib/game/roomCode';
import { findLiveSession } from '@/lib/sessions';

/**
 * Issues short-lived Ably tokens. The API key never leaves the server.
 * - host (admin login required): publishes the game, hears buzzes and votes
 * - screen: read-only view of the game
 * - player: reads the game, can only buzz, vote and join presence
 */
export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get('code') || '').toUpperCase();
  const role = req.nextUrl.searchParams.get('role');
  const clientId = req.nextUrl.searchParams.get('clientId') || '';
  if (!isRoomCode(code)) return NextResponse.json({ error: 'Bad room code' }, { status: 400 });

  const payload = await getPayload({ config });
  if (!(await findLiveSession(payload, code))) {
    return NextResponse.json({ error: 'No live game with that code' }, { status: 404 });
  }

  const key = process.env.ABLY_API_KEY;
  if (!key) return NextResponse.json({ error: 'Ably is not configured' }, { status: 500 });

  const state = stateChannel(code);
  const input = inputChannel(code);
  let capability: Record<string, Ably.CapabilityOp[]>;
  let id: string;

  if (role === 'host') {
    const { user } = await payload.auth({ headers: req.headers });
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    capability = { [state]: ['publish', 'subscribe', 'history'], [input]: ['subscribe', 'presence', 'history'] };
    id = 'host';
  } else if (role === 'screen') {
    capability = { [state]: ['subscribe', 'history'] };
    id = 'screen';
  } else if (role === 'player') {
    if (!/^[a-zA-Z0-9-]{8,64}$/.test(clientId)) return NextResponse.json({ error: 'Bad client id' }, { status: 400 });
    capability = { [state]: ['subscribe', 'history'], [input]: ['publish', 'presence'] };
    id = `p-${clientId}`;
  } else {
    return NextResponse.json({ error: 'Bad role' }, { status: 400 });
  }

  const rest = new Ably.Rest({ key });
  const tokenRequest = await rest.auth.createTokenRequest({
    clientId: id,
    capability: JSON.stringify(capability),
    ttl: 6 * 60 * 60 * 1000,
  });
  return NextResponse.json(tokenRequest, { headers: { 'Cache-Control': 'no-store' } });
}
