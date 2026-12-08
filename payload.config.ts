import { vercelPostgresAdapter } from '@payloadcms/db-vercel-postgres';
import { lexicalEditor } from '@payloadcms/richtext-lexical';
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob';
import path from 'path';
import { buildConfig } from 'payload';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

import { GameSessions } from './collections/GameSessions';
import { GameShows } from './collections/GameShows';
import { Media } from './collections/Media';
import { QuestionBlocks } from './collections/QuestionBlocks';
import { Questions } from './collections/Questions';
import { Users } from './collections/Users';
import { VoteRounds } from './collections/VoteRounds';

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    theme: 'dark',
    meta: { titleSuffix: ' · ZVC Game Show' },
  },
  // Sidebar order: build shows from these, top to bottom.
  collections: [GameShows, QuestionBlocks, Questions, VoteRounds, GameSessions, Media, Users],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: vercelPostgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
    // Schema changes ship as files in /migrations, applied by `npm run build`.
    push: false,
  }),
  sharp,
  plugins: [
    vercelBlobStorage({
      // Off locally when no token is set, so uploads fall back to disk.
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      collections: { media: true },
      token: process.env.BLOB_READ_WRITE_TOKEN || '',
    }),
  ],
});
