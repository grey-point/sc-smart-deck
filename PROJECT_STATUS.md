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

## Owner-approved design baseline v2.2.1
Owner uploaded SC-Button-Studio-v2.2.0-Test-Backup.json and explicitly approved it as the new defaults. Exact source blob 06931407bf0e80cc8edd54e0708179733a9ef99a; SHA256 4413434a93318a4da0387d5e0cf3aaa01768c7e6bbd8c192229643645ae14eee. 321 state designs (303 plugin, 15 profile keys, 3 custom folders), 10 metric rule families, 7 palettes, 22 legacy items, 1 temperature setting. Embedded factory presets, independent local overrides; reset restores approved presets; portable export includes effective defaults; generation includes every valid approved plugin state. Existing local projects are not overwritten, custom folders and legacy library seeded on fresh projects. Historical browser gates retained with isolated pre-default fixture. New full installer equivalence test pending. No hosting or installation.

### Revised owner-approved defaults (Nov 27, 22:09 ET)
Both previous v2.2.1 validation runs (46101044290 and 46101039732) passed. Owner supplied a replacement backup, SC-Button-Studio-v2.2.0-Test-Backup (1).json, saved 2026-11-28T03:09:59.483Z. It supersedes the earlier snapshot in the same v2.2.1 candidate. Exact blob b3638382c82eac5c907e9fecb2297848efe94a57; SHA256 dde7641089f1e32ced9c578fb85fcd699a94e88e40d9ec130e5f7ce066241efd. 356 states (338 plugin, 15 profile keys, 3 custom folders): 35 added, 10 changed, none removed. All non-design project settings unchanged; no invalid plugin state IDs. Prior snapshot retained in Git history. Updated regression expectations; full CI pending. No deployment or installation.

### Revised owner-approved defaults (Nov 27, 22:19 ET)
New exact owner backup saved 2026-11-28T03:19:09.856Z supersedes prior snapshot. Blob 7ceae25239fff17c06e790c451c8d7f7908572a1; SHA256 998dfc8ed1a02a287f19ee9e3688ab4ad635a5fb0bbe8314bfec48a71054df84. 360 designs (341 plugin, 16 profile keys, 3 custom folders), 11 rule families. Four added, seven revised, none removed. External temperature, radiation, and intoxication rules changed; all other project settings unchanged. Timestamped backup filenames now distinguish exports. Prior revisions retained. CI pending; no deployment.

## Installer/profile audit and repair
Owner explicitly locked exact 360-state snapshot (1d9ce37; SHA256 998dfc8ed1a02a287f19ee9e3688ab4ad635a5fb0bbe8314bfec48a71054df84). Prior two revised-default browser gates failed because vertical speed and radar altitude NO DATA placeholders are intentionally normalized to DATA by designFor; adjust assertion and use that same effective design at export, without editing source bytes. Audited actual archived profile: Name was still Star Citizen - Auto Pages R5; source ActionIDs differ from bundled ActionIDs, but all 167 conventional images match by recursively paired source/target page order, folder navigation, key coordinate and exact image SHA. Preserve source archive; rename derived profile only and replace only mapped edited PNG members (16 approved). Existing profile UUID, page/folder layout, action settings, hotkeys and routing remain untouched. Three custom folders have no assigned slots. Fix routing armed/paused state selection and context/ship missing-state overrides; live identity/context labels still runtime-owned. Bump generated manifest to 0.2.43.6. Repeated generated installers still share this candidate version; actual installed profile migration and hardware validation are outstanding. CI pending.
