# SC Smart Deck

**Recovered development baseline, not a production release.** LIVE plugin v0.2.43 (exact original installer) and Button Studio v2.1.9 source. Main contains the verified source and validated Studio/bridge recovery corrections. The Auto Pages profile is the owner's existing layout, not a generated substitute.

Start with [PROJECT_STATUS.md](PROJECT_STATUS.md), [AGENTS.md](AGENTS.md), [RECOVERY.md](RECOVERY.md) and [REQUIREMENTS.md](REQUIREMENTS.md). Issue #20 records recovery; PR #19 preserves the recovery history. Historical v0.2.8 instructions are retained in [docs/history/README-v0.2.8.md](docs/history/README-v0.2.8.md), not current build instructions.

## Build and validate

Requires Node 24 and Python 3. No generated catalog or profile step may overwrite recovered plugin source. The original installer remains under recovery/.

- `npm run test:baseline`: recovered runtime smoke tests.
- `npm run test:studio`: Studio structural/build regression tests.
- `npm test`: regression suite, including adapter tests.
- `npm run pack`: deterministic runtime packaging in dist/, no deployment.
- `npm run build:studio`: offline Studio HTML.

No profile installation, Pages publishing, public asset exposure or production release until explicit owner approval. Historical behavior differences are recorded, not silently fixed. See [TESTING.md](TESTING.md) and the [Studio/runtime contract](docs/Studio-Plugin-Contract.md).

Button Studio v2.2.0 test candidate: downloadable self-contained HTML with browser-native plugin generation and editable palettes. CI uploads a private artifact after tests. No hosting or external deployment.
