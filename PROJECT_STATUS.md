# Current project status

**Recovered development baseline approved and promoted to main.** No production installation or publication authorized.

- Original LIVE runtime v0.2.43: all 233 files byte-identical to archived installer.
- Button Studio: v2.1.9 lineage with recovery corrections. 83 function IDs match the runtime.
- Auto Pages: original export verified (22 pages, 224 actions, 167 PNGs); not modified.
- Final validation: runs 46092532872 and 46092528916 passed at commit 098388353986065202f650cef2c571dc9a0416b2. Includes 53 exact numeric preview comparisons, 134 transfer templates / 55 functions, five historical border source hashes, complete metric families and corrected G-force >5.
- Main fast-forwarded from 5ca89d40b44e3ddb3c5c6e09c552b901844121ac to validated recovery commit 098388353986065202f650cef2c571dc9a0416b2. All historical branch refs preserved. No deploy.
- Next milestone: integrated one-click plugin generation using the existing validated bridge. Keep it in a dedicated development branch until verified. Preserve standalone transfer and project backup paths.

See REQUIREMENTS.md and docs/Studio-Plugin-Contract.md for remaining visual/UX requirements and scope. Hardware testing remains outstanding. Local personalized design data can be imported from an existing Studio project backup.

## Integrated generator milestone
Development branch feat/studio-integrated-generator: local Python launcher + Generate plugin action using the same validated transfer and builder. No second renderer, no manual intermediate files. Stable loopback origin (8765) chosen for browser saves; moving from old file:// or hosted origin requires one-time project import if customized. Standalone HTML export preserved. Python 3.10+ required. CI one-click download and archive/origin rejection tests pending. No deployment/installation.
