// The scoreboard behind aristotle.games/advent/api/.
//
//   GET  /advent/api/<game>/top                     the best times, for a page
//   GET  /advent/api/<game>/as/<name>/name          may this name be used?
//   POST /advent/api/<game>/as/<name>/v1/runs       {route}             -> {run_id}
//   POST /advent/api/<game>/as/<name>/v1/scores     {run_id, elapsed_ms} -> {accepted}
//   GET  /advent/api/<game>/as/<name>/v1/scores     ?route=              -> {scores}
//
// The game knows only the /v1/ part. The page puts the player's name in the
// address it gives to the game.
//
// WHAT STOPS A FALSE TIME. The server writes down when a ride starts. The time
// the game sends must match the server's own clock, must be one the bike can
// do, and each ride counts once. A person who writes their own program can
// still wait a minute and send a good time; hide those by hand (README).

import { cleanName } from "./names.js";

export const GAMES = {
  causeway: {
    route: "miami-dog-chase-v1",
    // Full throttle from start to finish with no bends takes 42.6 s.
    min_ms: 43_000,
    max_ms: 60 * 60_000,
  },
};
// How far the game's time and the server's may be apart: two slow requests.
const SLACK_MS = 6_000;
const SHOWN = 5;
const DAY = 86_400_000;

const reply = (body, status = 200, cache = "no-store") =>
  Response.json(body, { status, headers: { "Cache-Control": cache, "X-Content-Type-Options": "nosniff" } });

async function readBody(request) {
  const text = await request.text();
  if (text.length > 1024) return null;
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

/** One line for each name: their best. The earlier ride wins a tie. */
async function best(db, game, count) {
  const { results } = await db
    .prepare(
      `SELECT name, elapsed_ms FROM (
         SELECT name, elapsed_ms, started,
                ROW_NUMBER() OVER (PARTITION BY lower(name) ORDER BY elapsed_ms, started) AS nth
         FROM runs WHERE game = ?1 AND elapsed_ms IS NOT NULL AND hidden = 0)
       WHERE nth = 1 ORDER BY elapsed_ms, started LIMIT ?2`,
    )
    .bind(game, count)
    .all();
  return results;
}

export async function handle(request, env, ctx, now = Date.now()) {
  const url = new URL(request.url);
  const parts = url.pathname.split("/").slice(1); // advent, api, <game>, ...
  const game = Object.hasOwn(GAMES, parts[2] ?? "") ? GAMES[parts[2]] : null;
  if (!game) return reply({ error: "no such game" }, 404);
  const id = parts[2];
  const get = request.method === "GET";
  const post = request.method === "POST";

  if (env.LIMIT) {
    const { success } = await env.LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") ?? "local" });
    if (!success) return reply({ error: "too many requests" }, 429);
  }

  if (get && parts.length === 4 && parts[3] === "top") {
    return reply({ scores: await best(env.DB, id, 10) });
  }
  if (parts[3] !== "as") return reply({ error: "not found" }, 404);

  let typed;
  try {
    typed = decodeURIComponent(parts[4] ?? "");
  } catch {
    return reply({ error: "bad name" }, 400);
  }
  const name = cleanName(typed);
  const rest = parts.slice(5).join("/");

  if (get && rest === "name") return reply(name ? { ok: true, name } : { ok: false });
  if (get && rest === "v1/scores") return reply({ scores: await best(env.DB, id, SHOWN) });

  if (post && rest === "v1/runs") {
    const body = await readBody(request);
    if (!name) return reply({ error: "bad name" }, 400);
    if (body?.route !== game.route) return reply({ error: "bad route" }, 400);
    const run = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO runs (id, game, name, started) VALUES (?1, ?2, ?3, ?4)").bind(run, id, name, now).run();
    // Rides that nobody finished are thrown away after a day.
    if (Math.random() < 0.02)
      ctx.waitUntil(env.DB.prepare("DELETE FROM runs WHERE elapsed_ms IS NULL AND started < ?1").bind(now - DAY).run());
    return reply({ run_id: run });
  }

  if (post && rest === "v1/scores") {
    const body = await readBody(request);
    const ms = body?.elapsed_ms;
    if (typeof body?.run_id !== "string" || !Number.isInteger(ms)) return reply({ accepted: false }, 400);
    const run = await env.DB.prepare("SELECT started, elapsed_ms FROM runs WHERE id = ?1 AND game = ?2").bind(body.run_id, id).first();
    const why = !run
      ? "no such ride"
      : run.elapsed_ms !== null
        ? "already counted"
        : ms < game.min_ms || ms > game.max_ms
          ? "not possible"
          : Math.abs(now - run.started - ms) > SLACK_MS
            ? "does not match the clock"
            : "";
    if (why) {
      console.log(JSON.stringify({ event: "refused", game: id, why, ms }));
      return reply({ accepted: false });
    }
    const { meta } = await env.DB.prepare("UPDATE runs SET elapsed_ms = ?1 WHERE id = ?2 AND elapsed_ms IS NULL").bind(ms, body.run_id).run();
    return reply({ accepted: meta.changes === 1 });
  }
  return reply({ error: "not found" }, 404);
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await handle(request, env, ctx);
    } catch (error) {
      console.error(JSON.stringify({ event: "failed", message: String(error?.message ?? error) }));
      return reply({ error: "unavailable" }, 503);
    }
  },
};
