# Build and verify the 0.3.0 casebook

This directory is an independent **stock Magpie page plugin**. Do not patch Magpie. Keep the page manifest permission list empty. The page uses only the host’s visibility/lifecycle and its own options; it has no masking-data, clipboard, history or network API integration. `keepAlive: true` helps the host retain a live page when switching views. It is not persistent storage.

## Build

Use Node.js 24 and npm in this directory. No application dependency installation is needed.

```sh
npm run build
npm test
npm pack --dry-run
# Optional: produce a runtime-only ZIP at a new path (prints SHA-256).
python3 tools/package_zip.py /path/to/magpie-privacy-vault-0.3.0.zip
```

`build.mjs` embeds styles from `src/styles.css` into `src/page.template.html`, generates `page/index.html`, and copies `src/controller.js` to `page/controller.js`. The shipped page loads the local classic scripts `vault-crypto.js`, `profile-store.js` and `controller.js` under the stock Content Security Policy. Keep those runtime files alongside the page. Browser test dependencies are development-only. The ZIP contains only the allowlisted runtime files and guides under `magpie-privacy-vault/plugin/`; install that inner directory, not the ZIP file. Keep the on-disk path stable between upgrades.

The offline tests cover authenticated encryption and tamper rejection, maximum field sizes, Unicode, rotation, the lifecycle of 2,000 synthetic records, memory-only draft encryption/recovery, and save behavior (stale options, oversized UTF-8 payloads, missing acknowledgements, timeouts and conditional Web Lock availability). They cannot establish how a real host handles page visibility or restart.

## Installed host acceptance

Use an **unmodified** Magpie executable. The compatibility reference is upstream [69130e5](https://github.com/yetone/magpie/commit/69130e5f5782055d32298b9fa3309b6d136ab993). Set `MAGPIE_TEST_BIN` to its absolute path and make Playwright and the corresponding browsers available to Node. Run with disposable profiles and fictional input only.

```sh
export MAGPIE_TEST_BIN=/absolute/path/to/stock-magpie
node tests/stock-capabilities.cjs "$PWD"
for engine in chromium webkit; do
  for check in stock-casebook stock-vault stock-handoff stock-idle stock-backup-verify stock-scale; do
    MAGPIE_TEST_BROWSER="$engine" node "tests/$check.cjs" "$PWD" || exit 1
  done
done
```

| Check | What it establishes |
| --- | --- |
| `stock-casebook.cjs` | Restarts an isolated stock host with a frozen 0.2.0 fixture. Checks neutral legacy classification, note-only and retained-original cases, review/reopen/forget, cancelled vs confirmed v2 profile save, and post-restart persistence without plaintext in options. |
| `stock-vault.cjs` | Installed-plugin create/save/lock/unlock/reveal, failure recovery and persistence through a host restart. |
| `stock-handoff.cjs` | The destination accepts an explicit normal paste, no record is created on cancellation, no automatic options write occurs, and the host can hide and reopen the locked live page. Wrong passphrases cannot resume a draft. Uses a synthetic paste, not a production masking record or the OS clipboard. |
| `stock-idle.cjs` | Browser time advances five minutes with an unfinished record. The displayed fields are cleared; the same page recovers the record form after reauthentication, with no host save. |
| `stock-backup-verify.cjs` | A **different** archive with its own passphrase can be checked without replacing the current workspace. Verify the active/trash counts, no displayed original, no options write and encrypted-input retry. |
| `stock-scale.cjs` | An imported 2,000-record synthetic archive paginates 25 rows at a time. Refused oversized/stale saves leave an existing small profile snapshot intact. This is not a claim that 2,000 records fit the 56 KiB host-options cap. |

For a manual source-side handoff, use only a fictional finding in **Insights → Masking**. A note-only case should require **no Copy at all**. To test opt-in retention separately, explicitly copy one still-known original, enable **Keep an original** in **Record a finding**, and paste normally. **Never mask** changes host policy and is not part of the workflow. If the host no longer knows a value, do not attempt to recover it. A synthetic paste into the installed page does not by itself exercise the native source action or an OS clipboard.

## Archive compatibility contract

The plugin option slot is unchanged between v1 and v2. Empty and ordinary-only collections serialize as v1; any review case, including a trashed one, selects v2. Both the outer authenticated version and encrypted inner schema must agree. 0.2.0 cannot read v2. Opening, filtering or revealing existing v1 records must not rewrite the host profile or infer review status. Before an upgrade, retain a verified, independent backup of the v1 profile.

Use the frozen fixtures in `tests/case-engine.test.cjs` and `tests/fixtures/`: generating “old” data with the new candidate would not establish backward compatibility. Exercise new/old cases together, reopening after a host restart, cancelling the v1→v2 save, and restoring from a pre-upgrade backup. Ensure forgetting the original preserves the existing case, note and status; an export taken before the forget operation must remain independent. Printable free text is user-controlled. The forget operation must not claim to redact other fields.

## Recovery and release gates

* Dirty record edits and incomplete record/handoff forms must survive lock and host navigation **on the same page only**. A reload or restarted host must not recover the volatile draft. Explicitly saved records must reopen with the correct passphrase. A portable backup must not include unfinished form fields.
* Only the encrypted record envelope may enter the plugin's options slot. Never send draft scratch data to options, clipboard, browser storage or a network endpoint. Verify unrelated options survive a save. Check that a timeout is reported as unconfirmed and does not trigger a silent retry.
* A failed backup check must leave the file/text source available for retry without logging it. Known-good backup verification should report counts only, leave the current workspace unchanged, and not write any options.
* Test and report the host revision, plugin version, browser/OS, commands and skipped cases for the **actual release candidate**. These checks are not native desktop acceptance, atomic multi-window update guarantees, or an independent security audit. No trace, screenshot, console output or report should include a real original, passphrase, clipboard value, sign-in link or archive.

### Verified 0.3.0 release candidate

* **Offline:** 21/21 Node tests passed; the generated page and controller matched their source with `node build.mjs --check`.
* **Installed stock WebUI:** All 12 matrix entries produced a successful run across Linux headless Chromium 149.0.7827.55 and WebKit 26.5. Both passed `stock-casebook`, `stock-vault`, `stock-handoff`, `stock-backup-verify` and `stock-capabilities`. Chromium also passed `stock-idle` and `stock-scale`. The final casebook check additionally passed twice consecutively in each engine. One duplicate parallel Chromium backup-verification run stalled and was stopped; the same candidate passed that check three consecutive times in isolation.
* **Presentation:** the Chinese and English layouts were checked at 320, 768 and 1110 CSS pixels. An automated axe WCAG 2/2.1 A/AA scan of five gate, workbench and intake states in Chromium reported no violations. This is not a complete accessibility audit.
* **Packaging:** the 10-file installation ZIP reproduced byte-for-byte and installed into a fresh stock profile as a page that reads nothing. SHA-256 of the ZIP: `a5559710298de089faae6c8bb18d7c9a419fb8501df76c848bf904392d78f4d4`. The stock executable identified itself as `magpie dev`; SHA-256: `7a6b2dadd2151c5d44a10d13e87be0ef98007952c86fc655cccfac6474dbce31`.
* Used only disposable profiles and fictional fixtures. No native Windows/macOS application, mobile device, or Safari release was tested.

### Historical results for 0.2.0 (not 0.3.0 release evidence)

* **Offline:** `npm test` (equivalently `node --test tests/*.test.cjs tests/*.test.mjs`) passed all 14 checks.
* **Installed stock WebUI on Linux:** the archive lifecycle/restart (`stock-vault`), manual-paste destination/draft recovery (`stock-handoff`), and separate backup verification (`stock-backup-verify`) passed in Chromium and WebKit. The source-side stock Masking **Copy** operation was checked separately; the automated handoff intentionally did not read the OS clipboard.
* **Chromium:** `stock-idle` passed using browser-controlled time for the five-minute deadline. `stock-scale` passed with 2,000 synthetic imported records, including stale/over-capacity save refusal. Do not infer equivalent WebKit results for these two gates from the commands above.
* **Archive compatibility:** a 0.1.0 encrypted archive opened in 0.2.0 and a 0.2.0 encrypted archive opened in 0.1.0, using synthetic known values in both directions. This concerns the portable v1 record envelope only; ephemeral draft scratch is not part of any archive or compatibility promise.
