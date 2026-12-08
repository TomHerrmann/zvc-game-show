import type { CollectionConfig } from 'payload';

/** A night's running order: question blocks and film votes, in sequence. */
export const GameShows: CollectionConfig = {
  slug: 'game-shows',
  labels: { singular: 'Game show', plural: 'Game shows' },
  admin: { useAsTitle: 'title', group: 'Build a show', defaultColumns: ['title', 'eventDate', 'updatedAt'] },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'eventDate', type: 'date', admin: { description: 'Optional. When this show runs.' } },
    {
      name: 'segments',
      type: 'blocks',
      required: true,
      minRows: 1,
      blocks: [
        {
          slug: 'questionBlock',
          labels: { singular: 'Question block', plural: 'Question blocks' },
          fields: [{ name: 'block', type: 'relationship', relationTo: 'question-blocks', required: true }],
        },
        {
          slug: 'filmVote',
          labels: { singular: 'Film vote', plural: 'Film votes' },
          fields: [{ name: 'voteRound', type: 'relationship', relationTo: 'vote-rounds', required: true }],
        },
      ],
    },
  ],
};
