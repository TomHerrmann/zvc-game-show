'use client';

import { createClient, type PubSubClient } from '@ably/pubsub-device';

import { inputChannel, stateChannel } from './roomCode';

export type Role = 'host' | 'screen' | 'player';

export type Realtime = PubSubClient;
export type Channel = ReturnType<PubSubClient['channels']['get']>;

/**
 * Connect to Ably with a token from our server. The API key stays server-side.
 * Uses Ably's device SDK: accounts billed by monthly active users reject the
 * old `ably` package, and need every browser connection to carry a client id.
 */
export function connect(role: Role, code: string, clientId?: string): Realtime {
  const params = new URLSearchParams({ role, code });
  if (role === 'screen' && !clientId) clientId = crypto.randomUUID();
  if (clientId) params.set('clientId', clientId);
  return createClient({
    authUrl: `/api/ably-token?${params.toString()}`,
    authMethod: 'GET',
    // Sends our session cookie so the host token can check the admin login.
    authHeaders: {},
    echoMessages: false,
  });
}

/** The game channel, replaying the last published state on attach. */
export const gameChannel = (client: Realtime, code: string) =>
  client.channels.get(stateChannel(code), { params: { rewind: '1' } });

export const playerInputChannel = (client: Realtime, code: string) => client.channels.get(inputChannel(code));
