# The advent calendar's scoreboard

A small Cloudflare Worker, `aristotle-advent-scores`, on `aristotle.games/advent/api/*`,
with its own D1 database. It has no secrets. Jekyll skips this folder. `src/index.js`
says what each address does and what stops a false time.

- **Test:** `node _scores/tests/test.mjs`
- **Run it here:** `npx wrangler d1 migrations apply aristotle-advent-scores --local`, then `npx wrangler dev --port 8791`
- **Deploy (from this folder):** `npx wrangler d1 migrations apply aristotle-advent-scores --remote`, then `npx wrangler deploy`

**Hide a time or a name** (and take it back with `hidden = 0`):

    npx wrangler d1 execute aristotle-advent-scores --remote --command "UPDATE runs SET hidden = 1 WHERE name = 'the name'"

**Add a game:** one entry in `GAMES` (its route name, the fastest time that is possible, the
longest). The game calls `/v1/runs` when a ride starts and `/v1/scores` at its end; its page
gives it the address `/advent/api/<game>/as/<name>`. `games/causeway/index.html` is the example.
