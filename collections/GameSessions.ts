import type { CollectionConfig } from 'payload';

/**
 * One live run of a show, created from the host console. Holds no player data:
 * nicknames, buzzes and votes live in Ably only for the night.
 */
export const GameSessions: CollectionConfig = {
  slug: 'game-sessions',
  labels: { singular: 'Game session', plural: 'Game sessions' },
  admin: {
    useAsTitle: 'roomCode',
    group: 'History',
    defaultColumns: ['roomCode', 'show', 'status', 'startedAt'],
  },
  fields: [
    { name: 'show', type: 'relationship', relationTo: 'game-shows', required: true },
    { name: 'roomCode', type: 'text', required: true, index: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'live',
      options: [
        { label: 'Live', value: 'live' },
        { label: 'Ended', value: 'ended' },
      ],
    },
    {
      name: 'runOrder',
      type: 'json',
      required: true,
      admin: { readOnly: true, description: 'Locked at start (shuffles included).' },
    },
    { name: 'currentStep', type: 'number', defaultValue: -1, admin: { readOnly: true } },
    {
      name: 'questionsRun',
      type: 'relationship',
      relationTo: 'questions',
      hasMany: true,
      admin: { readOnly: true },
    },
    { name: 'startedAt', type: 'date', admin: { readOnly: true } },
    { name: 'endedAt', type: 'date', admin: { readOnly: true } },
  ],
};
