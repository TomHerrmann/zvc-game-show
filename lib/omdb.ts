/** OMDb lookup by IMDb id (same approach as the main site's Events). */

export type Movie = { title: string; year: string; poster: string; plot: string };

const clean = (v: string | undefined): string => (v && v !== 'N/A' ? v : '');

/** OMDb posters come capped at 300px; ask Amazon for a larger copy. */
const highResPoster = (url: string): string =>
  url ? url.replace(/(\._V1_)[^/]*?(\.jpg)$/i, '$1SX1000$2') : url;

export const isImdbId = (id: string): boolean => /^tt\d{7,8}$/.test(id);

export async function fetchMovieByImdbId(imdbId: string): Promise<Movie | null> {
  const apiKey = process.env.OMDB_API_KEY;
  if (!apiKey || !isImdbId(imdbId)) return null;
  const res = await fetch(
    `https://www.omdbapi.com/?i=${encodeURIComponent(imdbId)}&plot=short&apikey=${apiKey}`,
    { next: { revalidate: 60 * 60 * 24 * 30 } }
  );
  if (!res.ok) return null;
  const data = (await res.json()) as Record<string, string>;
  if (data.Response !== 'True') return null;
  return {
    title: clean(data.Title),
    year: clean(data.Year),
    poster: highResPoster(clean(data.Poster)),
    plot: clean(data.Plot),
  };
}
