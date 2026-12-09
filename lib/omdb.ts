/** OMDb lookup by IMDb id (same approach as the main site's Events). */

export type Movie = { title: string; year: string; poster: string; plot: string };

const clean = (v: string | undefined): string => (v && v !== 'N/A' ? v : '');

/** OMDb posters come capped at 300px; ask Amazon for a larger copy. */
const highResPoster = (url: string): string =>
  url ? url.replace(/(\._V1_)[^/]*?(\.jpg)$/i, '$1SX1000$2') : url;

export const isImdbId = (id: string): boolean => /^tt\d{7,8}$/.test(id);

export type Lookup = { movie: Movie | null; error?: string };

/** Looks a film up and says why when it can't (shown to admins only). */
export async function lookupMovie(imdbId: string): Promise<Lookup> {
  const apiKey = process.env.OMDB_API_KEY?.trim();
  if (!apiKey) return { movie: null, error: 'OMDB_API_KEY is not set for this deployment.' };
  if (!isImdbId(imdbId)) return { movie: null, error: 'Not an IMDb id.' };
  const res = await fetch(
    `https://www.omdbapi.com/?i=${encodeURIComponent(imdbId)}&plot=short&apikey=${encodeURIComponent(apiKey)}`,
    { next: { revalidate: 60 * 60 * 24 * 30 } }
  );
  if (!res.ok) return { movie: null, error: `OMDb answered ${res.status}.` };
  const data = (await res.json()) as Record<string, string>;
  if (data.Response !== 'True') return { movie: null, error: `OMDb: ${data.Error || 'no match'}` };
  return {
    movie: {
      title: clean(data.Title),
      year: clean(data.Year),
      poster: highResPoster(clean(data.Poster)),
      plot: clean(data.Plot),
    },
  };
}

export async function fetchMovieByImdbId(imdbId: string): Promise<Movie | null> {
  return (await lookupMovie(imdbId)).movie;
}
