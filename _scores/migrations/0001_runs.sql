-- One row for each ride. elapsed_ms stays empty until the ride is finished.
-- No address, no account, nothing about the player except the name they typed.
CREATE TABLE runs (
  id         TEXT PRIMARY KEY,
  game       TEXT NOT NULL,
  name       TEXT NOT NULL,
  started    INTEGER NOT NULL,
  elapsed_ms INTEGER,
  hidden     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX runs_times ON runs (game, elapsed_ms) WHERE elapsed_ms IS NOT NULL;
CREATE INDEX runs_open ON runs (started) WHERE elapsed_ms IS NULL;
