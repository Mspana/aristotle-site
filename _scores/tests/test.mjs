// node _scores/tests/test.mjs   (Node 22 or later; nothing to install)
// The real handler and the real table, with a clock that the test sets.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { handle, GAMES } from "../src/index.js";
import { cleanName } from "../src/names.js";

const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync(new URL("../migrations/0001_runs.sql", import.meta.url), "utf8"));
const DB = {
  prepare(text) {
    let values = [];
    const s = sql.prepare(text);
    return {
      bind(...v) { values = v; return this; },
      async all() { return { results: s.all(...values) }; },
      async first() { return s.get(...values) ?? null; },
      async run() { return { meta: { changes: Number(s.run(...values).changes) } }; },
    };
  },
};
let now = 1_000_000_000_000, allowed = true;
const env = { DB, LIMIT: { limit: async () => ({ success: allowed }) } };
async function call(method, path, body) {
  const request = new Request("https://aristotle.games/advent/api/" + path, { method, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
  const r = await handle(request, env, { waitUntil() {} }, now);
  return { status: r.status, ...(await r.json()) };
}
const route = GAMES.causeway.route;
async function ride(name, ms, { late = 300, says = ms } = {}) {
  const { run_id } = await call("POST", `causeway/as/${encodeURIComponent(name)}/v1/runs`, { route });
  now += ms + late;
  return { run_id, ...(await call("POST", `causeway/as/${encodeURIComponent(name)}/v1/scores`, { run_id, elapsed_ms: says })) };
}
const board = async () => (await call("GET", "causeway/as/x/v1/scores?route=" + route)).scores.map((s) => `${s.name} ${s.elapsed_ms}`);

// Names
for (const n of ["Matt", "Ana-Lucía", "J. R.", "Cassidy", "Dickens", "Essex", "Hancock", "Bass", "Raccoon", "xX_Neo_Xx", "Analise", "O'Neil", "Sheila", "Swank", "Player 1"]) assert.equal(cleanName(n), n);
assert.equal(cleanName("  a   b "), "a b");
assert.equal(cleanName(""), "Player");
for (const n of ["fuck", "f u c k", "FuCk3r", "sh1t", "5h1t", "a.s.s", "a55", "s-e-x", "tits4u", "fuuuck", "dïck", "1234567890123456x", "<b>x</b>", "...", "汉字", "a/b"]) assert.equal(cleanName(n), null, n);

// Rides
assert.deepEqual(await board(), []);
const a = await ride("Ana", 90_000);
assert.equal(a.accepted, true);
assert.equal((await call("POST", "causeway/as/Ana/v1/scores", { run_id: a.run_id, elapsed_ms: 89_000 })).accepted, false, "a ride counts once");
assert.equal((await ride("ana", 80_000)).accepted, true);
assert.equal((await ride("ANA", 95_000)).accepted, true);
assert.equal((await ride("Bo", 80_000)).accepted, true);
assert.deepEqual(await board(), ["ana 80000", "Bo 80000"], "best for each name; the earlier ride wins a tie");
assert.equal((await ride("Cy", 60_000, { late: -2_000 })).accepted, true, "a slow first request");
assert.equal((await ride("Cy", 20_000)).accepted, false, "faster than the bike");
assert.equal((await ride("Cy", 5_000, { says: 50_000 })).accepted, false, "more time than has passed");
assert.equal((await ride("Cy", 120_000, { says: 50_000 })).accepted, false, "less time than has passed");
assert.equal((await ride("Cy", 2 * 3_600_000)).accepted, false, "left open for hours");
for (const n of ["D", "E", "F", "G"]) await ride(n, 100_000);
assert.equal((await board()).length, 5, "the game shows five");
assert.equal((await call("GET", "causeway/top")).scores.length, 7);
sql.exec("UPDATE runs SET hidden = 1 WHERE name = 'Cy'");
assert.equal((await board())[0], "ana 80000", "a hidden time is gone");

// Wrong requests
assert.equal((await call("GET", "nothing/top")).status, 404);
assert.equal((await call("GET", "constructor/top")).status, 404);
assert.equal((await call("POST", "causeway/as/Ana/v1/runs", { route: "x" })).status, 400);
assert.equal((await call("POST", "causeway/as/fuck/v1/runs", { route })).status, 400);
assert.equal((await call("POST", "causeway/as/Ana/v1/runs", "not json")).status, 400);
assert.equal((await call("POST", "causeway/as/Ana/v1/scores", { run_id: a.run_id, elapsed_ms: "90000" })).status, 400);
assert.equal((await call("POST", "causeway/as/Ana/v1/runs", "x".repeat(2000))).status, 400);
assert.equal((await call("GET", "causeway/as/%E0%A4%A/name")).status, 400);
assert.equal((await call("DELETE", "causeway/as/Ana/v1/scores")).status, 404);
assert.equal((await call("GET", "causeway/as/fuck/name")).ok, false);
allowed = false;
assert.equal((await call("GET", "causeway/top")).status, 429);
console.log("all passed");
