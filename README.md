# ZVC Game Show

Buzzers, on-screen questions and a film vote for Zero Vision Cinema nights.
The laptop runs a host console, the projector shows the game, and the audience
plays on their phones by scanning a QR code. No app install, no accounts.

## How a show runs

1. **Build it in the admin** (`/admin`):
   - **Questions**: prompt, answer, optional image.
   - **Question blocks**: a playlist of questions, played in order or shuffled.
   - **Vote rounds**: 2–6 films. Paste an IMDb id and the title, year and poster fill in.
   - **Game shows**: the running order of question blocks and film votes.
2. **Start it** at `/host` → *Start show*. This makes a 4-letter room code and
   locks the order (shuffles are drawn now).
3. **Projector**: click *Open projector window* on the console. In Chrome, allow
   window management once and it opens on the second display. Press **F** in
   that window for fullscreen.
4. **Phones** scan the QR code in the lobby (or go to `/play` and type the code)
   and pick a nickname.

### Host keys

| Key | Action |
| --- | --- |
| Space / → | Next |
| ← | Back |
| B / L | Open / lock buzzers |
| Y / N | Correct / wrong (wrong passes to the next buzzer) |
| X | Reset buzzers |
| R | Reveal answer (or reveal the vote winner) |
| V / C | Start vote / close vote early |
| I | Intermission (logo screen) |

Votes show no counts while open. The timer closes voting, then **R** reveals the
winner and saves the result on the vote round.

### Show-night notes

- **Don't refresh the host tab.** The browser asks before it reloads or closes.
  If it does reload, the projector and phones carry on from the next update,
  but that question's buzzes and any open vote are lost: go back to the step
  and run it again.
- Leaving an open or closed vote, or clearing a buzz queue, asks first.
- Keep the host tab in front. Chrome slows timers in background tabs, so the
  vote can close a second or two late. **C** closes it by hand.
- If the host laptop drops off wifi, ask people to tap again.
- Watch the lobby and use **Hide** on any nickname you don't want on screen.
- Create the admin login before the night, then rehearse on the real URL with
  a few phones and the projector, including one host refresh.

## How it works

- Next.js 16 + Payload 3 (same stack as the main site), Postgres, Vercel Blob.
- Live play runs over [Ably](https://ably.com) (free plan is plenty for ~50
  people). `/api/ably-token` hands out short-lived tokens:
  - **host** (admin login required) publishes the game state and hears input
  - **screen** can only read the game state
  - **player** can read the game state and only buzz, vote and join
  Browsers use `@ably/pubsub-device` and the token route uses
  `@ably/pubsub-server`: Ably accounts billed by monthly active users reject the
  old `ably` package (error 40168). Every browser connection carries a client id.
- The host console is the referee. Buzz order uses Ably's server timestamps, so
  a slower phone doesn't lose. Answers are only sent to the projector once
  revealed, so phones never receive them early.
- Rules live in `lib/game/engine.ts` (pure functions, unit tested).

### Privacy

No player data is stored. Nicknames, buzzes and votes exist only in Ably for the
night. Sessions record the room code, which questions ran and vote totals.

## Develop

```bash
cp .env.example .env        # fill in DATABASE_URL and PAYLOAD_SECRET at least
npm install
npm run payload migrate
npm run dev                 # http://localhost:3000/admin to create the first admin
npm test
```

Schema changes: edit `collections/`, then `npm run payload migrate:create <name>`.
`npm run build` applies migrations before building (as on the main site).

## Deploy (Vercel)

1. Import this repo as a new Vercel project.
2. Add a Neon Postgres database and a Blob store from the Vercel Marketplace
   (both have free tiers), which set `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN`.
3. Add `PAYLOAD_SECRET`, `ABLY_API_KEY` and `OMDB_API_KEY`.
4. Deploy, then create the first admin at `/admin`.
