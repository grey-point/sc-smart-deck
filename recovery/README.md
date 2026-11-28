# Recovery archive intake (private repository only)
Upload the original verified SC-Smart-Deck-v0.2.43-LIVE ZIP here, not a re-zipped or extracted copy. Filename may have the (1) suffix. Expected SHA-256: 64dacfa9af69b813c7182a8583914da843bc8a89acb683d62dba627df33dd21c.

The recovery-only workflow checks the exact checksum, imports and verifies 233 byte-identical plugin files, validates Node 24 smoke tests and repeatable packaging, then commits only the plugin tree on this recovery branch. Main, personal profile, Pages and installed plugin remain untouched. The original input archive stays preserved here. No release is published. Root package.json and documentation must be reconciled separately before promotion.
