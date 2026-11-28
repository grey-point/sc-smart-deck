# Current project status

**Recovered development baseline approved and promoted to main.** No production installation or publication authorized.

- Original LIVE runtime v0.2.43: all 233 files byte-identical to archived installer.
- Button Studio: v2.1.9 lineage with recovery corrections. 83 function IDs match the runtime.
- Auto Pages: original export verified (22 pages, 224 actions, 167 PNGs); not modified.
- Final validation: runs 46092532872 and 46092528916 passed at commit 098388353986065202f650cef2c571dc9a0416b2. Includes 53 exact numeric preview comparisons, 134 transfer templates / 55 functions, five historical border source hashes, complete metric families and corrected G-force >5.
- Main fast-forwarded from 5ca89d40b44e3ddb3c5c6e09c552b901844121ac to validated recovery commit 098388353986065202f650cef2c571dc9a0416b2. All historical branch refs preserved. No deploy.
- Next milestone: integrated one-click plugin generation using the existing validated bridge. Keep it in a dedicated development branch until verified. Preserve standalone transfer and project backup paths.

See REQUIREMENTS.md and docs/Studio-Plugin-Contract.md for remaining visual/UX requirements and scope. Hardware testing remains outstanding. Local personalized design data can be imported from an existing Studio project backup.

## Web delivery milestone
Owner rejected local launcher as user workflow. Browser-native packaging now uses build-time prepared runtime from the existing bridge, same Studio artwork/metadata, and existing ZIP writer. No user Python or service. Local prototype retained in history only; independent reference bridge remains. Browser-vs-reference full package equivalence test added; CI pending. Hosting requires protected permanent URL because the bundle includes original graphics/font and runtime/profile artifacts.

## First-test candidate v2.2.0
Browser generation and exact reference equivalence passed both 46094535776 and 46094531126. Owner chose a downloadable offline HTML rather than hosting. No Netlify. Restored seven independent editable palettes with legacy border/interior palette import, project backup and reload persistence; fixed duplicate custom folder IDs after deletion; corrected misleading metric unit instruction. Preserved all design IDs and archived runtime. Actual browser UX checks and private CI artifact packaging added; pending final validation. No deployment.
