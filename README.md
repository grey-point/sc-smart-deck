# SC Smart Deck

**Recovery candidate, not a production release.** LIVE plugin v0.2.43 (exact original installer) and Button Studio v2.1.9 source. The recovered branch contains the verified source and candidate Studio/bridge corrections; main remains historical until owner-approved promotion. The Auto Pages profile is the owner's existing layout, not a generated substitute.

Start with [PROJECT_STATUS.md](PROJECT_STATUS.md), [AGENTS.md](AGENTS.md), [RECOVERY.md](RECOVERY.md) and [REQUIREMENTS.md](REQUIREMENTS.md). Issue #20 tracks recovery; draft PR #19 is the working branch. Historical v0.2.8 instructions are retained in [docs/history/README-v0.2.8.md](docs/history/README-v0.2.8.md), not current build instructions.

## Build and validate

Requires Node 24 and Python 3. No generated catalog or profile step may overwrite recovered plugin source. The original installer remains under recovery/.

- `npm run test:baseline`: recovered runtime smoke tests.
- `npm run test:studio`: Studio structural/build regression tests.
- `npm test`: regression suite, including adapter tests.
- `npm run pack`: deterministic runtime packaging in dist/, no deployment.
- `npm run build:studio`: offline Studio HTML.

No new features, profile installation, Pages publishing, public asset exposure or production release until explicit owner approval. Historical behavior differences are recorded, not silently fixed. See [TESTING.md](TESTING.md) and the [Studio/runtime contract](docs/Studio-Plugin-Contract.md).
