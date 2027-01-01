# Tests wipe the database before they run

The server tests use a real Postgres database, and everything they create is saved. Without a cleanup, each run leaves playlists behind, and a test that expects exactly one playlist fails the next time it runs.

**Decision.** The `client` fixture empties all the tables before each test. It wipes before the test and not after, because a cleanup afterwards never runs if the test is stopped halfway. I chose this because I only have five tests, and it was faster to implement: nothing in `database.py` had to change. The app also saves for good during a test, the same as it does in real use.

**Alternatives considered.**
- Roll back after each test: faster when there are many tests, and it can keep shared starting data. But every function in `database.py` would have to receive its connection instead of opening its own, and none of them could commit. I would have been changing all of that code before having any tests to catch mistakes.

**Consequences.** Run on the wrong database, the wipe would delete every playlist and song for good. To prevent that, the fixture checks the database name first and stops the whole run unless it is `testdb`. Wiping also costs time on every test. It doesn't show with five tests, but it will as they grow. I'll switch to rollback when the full run takes more than 30 seconds and the wipe is the slow part.
