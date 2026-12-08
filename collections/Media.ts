import type { CollectionConfig } from 'payload';

/** Question images and film posters. Public so the projector can load them. */
export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Settings' },
  access: { read: () => true },
  fields: [{ name: 'alt', type: 'text' }],
  upload: true,
};
