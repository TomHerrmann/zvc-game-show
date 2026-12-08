'use client';

import * as Ably from 'ably';

import { inputChannel, stateChannel } from './roomCode';

export type Role = 'host' | 'screen' | 'player';

/** Connect to Ably with a token from our server. The API key stays server-side. */
export function connect(role: Role, code: string, clientId?: string): Ably.Realtime {
  const params = new URLSearchParams({ role, code });
  if (clientId) params.set('clientId', clientId);
  return new Ably.Realtime({
    authUrl: `/api/ably-token?${params.toString()}`,
    authMethod: 'GET',
    // Sends our session cookie so the host token can check the admin login.
    authHeaders: {},
    echoMessages: false,
  });
}

/** The game channel, replaying the last published state on attach. */
export const gameChannel = (client: Ably.Realtime, code: string) =>
  client.channels.get(stateChannel(code), { params: { rewind: '1' } });

export const playerInputChannel = (client: Ably.Realtime, code: string) => client.channels.get(inputChannel(code));
