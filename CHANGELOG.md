# Change log

## Standalone plugin 0.2.0

- Guided, single-record paste from the native Masking view.
- Encrypt records and unfinished record forms on lock, host-page switch or inactivity. Restore only in the same page session.
- Verify an encrypted backup without opening or replacing the active archive; wrong-passphrase retry keeps the provided input.
- Recheck stale profile saves, preserve unrelated options, and refuse ambiguous writes without silently retrying.
- Keep the v1 durable archive format and explicit-save behavior.

## Standalone plugin 0.1.0

- Install into an unmodified local Magpie WebUI, with no declared host reads.
- Create, search, edit, recycle, restore and permanently remove records you supply.
- Save explicit encrypted profile snapshots; reopen portable encrypted files or text.
- Protect each reveal with a passphrase and automatically conceal the original.
- Use the redesigned, responsive Chinese/English workbench.

This is a different install and archive format from the earlier host patch.


## V4 · source release candidate

- Fixed-size archive pages, bounded metadata cache and optional display density and columns.
- Faster indexed metadata queries and cancellation when a browser abandons a filter.
- Bounded capture fast paths and process-local queue diagnostics.
- Read-only aggregate diagnostics and bounded planner maintenance; no automatic deletion or compaction.
- Linux targeted storage and gateway testing plus Chromium and WebKit scale fixtures. See the release guide for measured tradeoffs and platform limits.

Earlier changes in the patch series introduce encrypted snapshots, restore to a new profile, recycle-bin recovery, single-value authorization, and audited rewrap.
