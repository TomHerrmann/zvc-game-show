import type { CollectionConfig } from 'payload';

/**
 * The question library ("songs"). Every V1 question is a buzzer question:
 * the prompt goes on the projector, the answer stays on the host console until
 * it is revealed.
 */
export const Questions: CollectionConfig = {
  slug: 'questions',
  admin: {
    useAsTitle: 'prompt',
    group: 'Build a show',
    defaultColumns: ['prompt', 'answer', 'tags', 'updatedAt'],
    listSearchableFields: ['prompt', 'answer'],
  },
  fields: [
    { name: 'prompt', type: 'textarea', required: true },
    { name: 'answer', type: 'text', required: true },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Optional. Shown on the projector with the question.' },
    },
    {
      name: 'tags',
      type: 'text',
      hasMany: true,
      admin: { description: 'Optional, to find questions later (e.g. christmas, slashers).' },
    },
  ],
};
