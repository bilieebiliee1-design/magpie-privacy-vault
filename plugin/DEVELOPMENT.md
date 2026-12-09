# Build and verify 0.2.0

This directory is an independent **stock Magpie page plugin**. Do not patch Magpie. Keep the page manifest permission list empty. The page uses only the host’s visibility/lifecycle and its own options; it has no masking-data, clipboard, history or network API integration. `keepAlive: true` helps the host retain a live page when switching views. It is not persistent storage.

## Build

Use Node.js 24 and npm in this directory. No application dependency installation is needed.

```sh
npm run build
npm test
npm pack --dry-run
```

`build.mjs` embeds styles from `src/styles.css` into `src/page.template.html`, generates `page/index.html`, and copies `src/controller.js` to `page/controller.js`. The shipped page loads the local classic scripts `vault-crypto.js`, `profile-store.js` and `controller.js` under the stock Content Security Policy. Keep those runtime files alongside the page. Browser test dependencies are development-only.

The offline tests cover authenticated encryption and tamper rejection, maximum field sizes, Unicode, rotation, the lifecycle of 2,000 synthetic records, memory-only draft encryption/recovery, and save behavior (stale options, oversized UTF-8 payloads, missing acknowledgements, timeouts and conditional Web Lock availability). They cannot establish how a real host handles page visibility or restart.

## Installed host acceptance

Use an **unmodified** Magpie executable. The compatibility reference is upstream [69130e5](https://github.com/yetone/magpie/commit/69130e5f5782055d32298b9fa3309b6d136ab993). Set `MAGPIE_TEST_BIN` to its absolute path and make Playwright and the corresponding browsers available to Node. Run with disposable profiles and fictional input only.

```sh
export MAGPIE_TEST_BIN=/absolute/path/to/stock-magpie
node tests/stock-capabilities.cjs "$PWD"
for engine in chromium webkit; do
  for check in stock-vault stock-handoff stock-idle stock-backup-verify stock-scale; do
    MAGPIE_TEST_BROWSER="$engine" node "tests/$check.cjs" "$PWD" || exit 1
  done
done
```

| Check | What it establishes |
| --- | --- |
| `stock-vault.cjs` | Installed-plugin create/save/lock/unlock/reveal, failure recovery and persistence through a host restart. |
| `stock-handoff.cjs` | The destination accepts an explicit normal paste, no record is created on cancellation, no automatic options write occurs, and the host can hide and reopen the locked live page. Wrong passphrases cannot resume a draft. Uses a synthetic paste, not a production masking record or the OS clipboard. |
| `stock-idle.cjs` | Browser time advances five minutes with an unfinished record. The displayed fields are cleared; the same page recovers the record form after reauthentication, with no host save. |
| `stock-backup-verify.cjs` | A **different** archive with its own passphrase can be checked without replacing the current workspace. Verify the active/trash counts, no displayed original, no options write and encrypted-input retry. |
| `stock-scale.cjs` | An imported 2,000-record synthetic archive paginates 25 rows at a time. Refused oversized/stale saves leave an existing small profile snapshot intact. This is not a claim that 2,000 records fit the 56 KiB host-options cap. |

For a manual end-to-end handoff, generate a **fictional** finding in the stock gateway and open **Insights → Masking**. Use **Copy** on a highlighted original the host still knows, never **Never mask**. Paste into the plugin's **Paste one finding** form. Verify that **Add to workspace** does not persist it and **Save in Magpie** does. If the stock host no longer retains the original, stop; the plugin has no alternate retrieval path. This source-side check is distinct from a synthetic-paste browser test.

## Recovery and release gates

* Dirty record edits and incomplete record/handoff forms must survive lock and host navigation **on the same page only**. A reload or restarted host must not recover the volatile draft. Explicitly saved records must reopen with the correct passphrase. A portable backup must not include unfinished form fields.
* Only the encrypted record envelope may enter the plugin's options slot. Never send draft scratch data to options, clipboard, browser storage or a network endpoint. Verify unrelated options survive a save. Check that a timeout is reported as unconfirmed and does not trigger a silent retry.
* A failed backup check must leave the file/text source available for retry without logging it. Known-good backup verification should report counts only, leave the current workspace unchanged, and not write any options.
* Test and report the host revision, plugin version, browser/OS, commands and skipped cases for the **actual release candidate**. These checks are not native desktop acceptance, atomic multi-window update guarantees, or an independent security audit. No trace, screenshot, console output or report should include a real original, passphrase, clipboard value, sign-in link or archive.

### Evidence recorded for 0.2.0

* **Offline:** `npm test` (equivalently `node --test tests/*.test.cjs tests/*.test.mjs`) passed all 14 checks.
* **Installed stock WebUI on Linux:** the archive lifecycle/restart (`stock-vault`), manual-paste destination/draft recovery (`stock-handoff`), and separate backup verification (`stock-backup-verify`) passed in Chromium and WebKit. The source-side stock Masking **Copy** operation was checked separately; the automated handoff intentionally did not read the OS clipboard.
* **Chromium:** `stock-idle` passed using browser-controlled time for the five-minute deadline. `stock-scale` passed with 2,000 synthetic imported records, including stale/over-capacity save refusal. Do not infer equivalent WebKit results for these two gates from the commands above.
* **Archive compatibility:** a 0.1.0 encrypted archive opened in 0.2.0 and a 0.2.0 encrypted archive opened in 0.1.0, using synthetic known values in both directions. This concerns the portable v1 record envelope only; ephemeral draft scratch is not part of any archive or compatibility promise.
