import type { CollectionConfig } from 'payload';

/** A playlist of questions, played in order or shuffled once at show start. */
export const QuestionBlocks: CollectionConfig = {
  slug: 'question-blocks',
  labels: { singular: 'Question block', plural: 'Question blocks' },
  admin: { useAsTitle: 'name', group: 'Build a show', defaultColumns: ['name', 'playMode', 'updatedAt'] },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'questions',
      type: 'relationship',
      relationTo: 'questions',
      hasMany: true,
      required: true,
      admin: { description: 'Drag to set the order.' },
    },
    {
      name: 'playMode',
      type: 'select',
      required: true,
      defaultValue: 'inOrder',
      options: [
        { label: 'In order', value: 'inOrder' },
        { label: 'Shuffle', value: 'shuffle' },
      ],
      admin: { description: 'Shuffle is drawn once when a show starts, then locked.' },
    },
  ],
};
