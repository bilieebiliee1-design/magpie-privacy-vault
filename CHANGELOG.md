# Change log

## Standalone plugin 0.4.0 · Original context

**Scope:** manually supplied context only. No automatic retention for preset categories or all hits, no host data-read permissions, and no retroactive import.

- Keep an owner-selected passage and one explicitly marked occurrence, even if identical text occurs twice. Store up to 8 KiB UTF-8 for the target and its surroundings together. No request history or clipboard monitoring.
- After a confirmed save and host restart, find the case and use **View in context** with its passphrase to see the same excerpt and highlighted occurrence. The active view has no short reveal timer; explicit concealment, Escape, leaving or locking hides it, not deletes it. Saved evidence has no scheduled expiry.
- Notes and value-only entries remain distinct from saved context. Adding or replacing a passage requires user-supplied text; replacing existing evidence requires confirmation. Forgetting the original drops its excerpt as well and keeps the note and state. Earlier backups remain independent.
- Preserve v1/v2 readers; emit v3 only when a stored excerpt exists, including in trash. 0.3 and earlier cannot read v3. Verify a separate compatible backup before upgrading and keep the original installation path.

## Standalone plugin 0.3.0 · Masking casebook

- Record an individual masking finding with a title, optional review note and **no original by default**. If a particular comparison needs it, explicitly opt in to retain one original. Entries are supplied by the operator, not imported from a host detection stream.
- See **Pending review**, **Reviewed** and **Other records** separately. Mark a finding reviewed or reopen it; ordinary and legacy records are not assigned an invented source or review state.
- Forget a case’s retained original while keeping the note and state. A separate explicit save is still required to update the profile; earlier exports, copies elsewhere and text manually included in notes are unchanged.
- Continue to open v1 archives and write v1 for ordinary-only or empty collections. A collection with any review case, even a trashed case, writes authenticated v2. 0.2.0 cannot open v2. Before upgrading, verify a separate backup and keep the existing install path/spec.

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
