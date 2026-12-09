import config from '@payload-config';
import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';

import { isImdbId, lookupMovie } from '@/lib/omdb';

/** Admin-only: preview a film for the IMDb field in Vote Rounds. */
export async function GET(req: NextRequest) {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: req.headers });
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const imdbId = req.nextUrl.searchParams.get('imdbId')?.trim() || '';
  if (!isImdbId(imdbId)) {
    return NextResponse.json({ error: 'Provide a valid IMDb id (e.g. tt1401143).' }, { status: 400 });
  }
  const { movie, error } = await lookupMovie(imdbId);
  if (!movie?.title) return NextResponse.json({ found: false, error });
  return NextResponse.json({ found: true, title: movie.title, year: movie.year, poster: movie.poster || null });
}
