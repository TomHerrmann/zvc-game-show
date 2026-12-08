import type { CollectionConfig } from 'payload';

/** Admin accounts. Only these can run a show from /host. */
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Admin user', plural: 'Admin users' },
  admin: { useAsTitle: 'email', group: 'Settings' },
  auth: true,
  fields: [],
};
