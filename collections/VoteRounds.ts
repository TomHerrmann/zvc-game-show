import type { CollectionConfig } from 'payload';

import { fetchMovieByImdbId } from '../lib/omdb';

/**
 * A film vote: the films the room picks between. Paste each film's IMDb id and
 * the title, year and poster fill in from OMDb on save (same as Events on the
 * main site). An uploaded poster wins over the OMDb one.
 */
export const VoteRounds: CollectionConfig = {
  slug: 'vote-rounds',
  labels: { singular: 'Vote round', plural: 'Vote rounds' },
  admin: { useAsTitle: 'name', group: 'Build a show', defaultColumns: ['name', 'updatedAt'] },
  hooks: {
    beforeChange: [
      async ({ data }) => {
        if (!Array.isArray(data?.films)) return data;
        for (const film of data.films) {
          const id = (film.imdbId || '').trim();
          if (!id) continue;
          film.imdbId = id;
          if (film.title && film.year && film.omdbPoster) continue;
          const movie = await fetchMovieByImdbId(id);
          if (!movie) continue;
          if (!film.title) film.title = movie.title;
          if (!film.year) film.year = movie.year;
          if (!film.omdbPoster) film.omdbPoster = movie.poster || null;
        }
        return data;
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'voteSeconds',
      type: 'number',
      required: true,
      defaultValue: 30,
      min: 5,
      max: 600,
      admin: { description: 'Default vote length. You can change it on the console before starting.' },
    },
    {
      name: 'films',
      type: 'array',
      required: true,
      minRows: 2,
      maxRows: 6,
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'imdbId',
          label: 'IMDb ID',
          type: 'text',
          admin: {
            description: 'e.g. tt1401143. Fills in title, year and poster.',
            components: { Field: '/collections/components/FilmImdbLookupField#FilmImdbLookupField' },
          },
        },
        {
          type: 'row',
          fields: [
            { name: 'title', type: 'text', admin: { width: '70%', description: 'Filled from IMDb if left blank.' } },
            { name: 'year', type: 'text', admin: { width: '30%' } },
          ],
        },
        {
          name: 'poster',
          type: 'upload',
          relationTo: 'media',
          admin: { description: 'Optional. Overrides the IMDb poster.' },
        },
        { name: 'omdbPoster', type: 'text', admin: { readOnly: true, description: 'Poster URL from OMDb.' } },
      ],
    },
    {
      name: 'result',
      type: 'group',
      admin: { description: 'Saved when you reveal the vote.' },
      fields: [
        { name: 'winner', type: 'text', admin: { readOnly: true } },
        {
          name: 'counts',
          type: 'array',
          admin: { readOnly: true },
          fields: [
            { name: 'title', type: 'text' },
            { name: 'votes', type: 'number' },
          ],
        },
        { name: 'decidedAt', type: 'date', admin: { readOnly: true } },
      ],
    },
  ],
};
