import Link from 'next/link';

import { requireAdmin } from '@/lib/auth';
import { StartShowButton } from './StartShowButton';

export const dynamic = 'force-dynamic';

/** Pick a show to run, or resume one that is live. */
export default async function HostHome() {
  const payload = await requireAdmin('/host');
  const [shows, live] = await Promise.all([
    payload.find({ collection: 'game-shows', sort: '-updatedAt', limit: 50, depth: 0 }),
    payload.find({ collection: 'game-sessions', where: { status: { equals: 'live' } }, sort: '-startedAt', limit: 10, depth: 1 }),
  ]);

  return (
    <main className="list-page">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/zvc-logotype.png" alt="Zero Vision Cinema" style={{ height: 90, alignSelf: 'flex-start' }} />
      {live.docs.length > 0 && (
        <>
          <span className="label">Live now</span>
          {live.docs.map((s) => (
            <div className="list-item" key={s.id}>
              <span className="display" style={{ fontSize: 28 }}>
                {s.roomCode} · {typeof s.show === 'object' && s.show ? s.show.title : 'Show'}
              </span>
              <Link className="btn btn-blue" href={`/host/${s.id}`}>
                Resume
              </Link>
            </div>
          ))}
        </>
      )}
      <span className="label">Shows</span>
      {shows.docs.length === 0 && (
        <p>
          No shows yet. Build one in the <Link href="/admin">admin</Link>.
        </p>
      )}
      {shows.docs.map((show) => (
        <div className="list-item" key={show.id}>
          <span className="display" style={{ fontSize: 28 }}>
            {show.title}
          </span>
          <StartShowButton showId={show.id} />
        </div>
      ))}
      <Link className="btn" href="/admin" style={{ alignSelf: 'flex-start' }}>
        Open admin
      </Link>
    </main>
  );
}
