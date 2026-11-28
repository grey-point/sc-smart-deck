# Development control

Read PROJECT_STATUS.md, RECOVERY.md and REQUIREMENTS.md before changing anything. Issue #20 tracks recovery. Until recovery approval, do not add features, deploy Pages, install plugins, alter Auto Pages profiles, delete history or rewrite branch refs. Use the existing recovery working branch `audit/button-studio-v2-1-9-regressions` / PR #19; do not create parallel implementations. Main is historical, not the current LIVE runtime.

Source precedence: verified release bytes and user-approved requirements outrank version labels and older documentation. Record discrepancies rather than guessing. No re-created artwork, substituted fonts or optimistic telemetry states. Do not modify existing visual designs without explicit owner approval. Never make the private repository or bundled artwork public without approval.

Each work session must update PROJECT_STATUS.md with exact commits, evidence, tests and blockers, and update RECOVERY.md and DECISIONS.md if provenance or architecture changes. Keep historical artifacts until explicitly approved for deletion. Report actual test scope; no hardware or deployment claims from source tests alone. No release until owner approves.

Terminology: call the user's Stream Deck profile the Auto Pages profile. Retain historical filenames, source identifiers and raw metadata unchanged when needed for provenance.
