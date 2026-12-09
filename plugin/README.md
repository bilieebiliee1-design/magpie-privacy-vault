# Magpie Privacy Vault · plugin guide

[简体中文](README.zh-CN.md) · [Security and data handling](SECURITY.md)

**A local archive for selected passages from before masking.** The value alone may not tell you who it referred to or which of two identical occurrences was important. Keep only the passage needed for your review, mark the exact occurrence and reopen it later with your passphrase. If the live Magpie view answers your question, you don't have to save anything.

## Install and open

Install a complete plugin folder containing `package.json` and `page/index.html`. In the repository this is the `plugin/` subdirectory:

```sh
magpie plugin add "/absolute/path/to/magpie-privacy-vault/plugin"
magpie plugin list
```

Open **Plugins → Privacy Vault** in the authenticated **local** Magpie WebUI (for example, on `127.0.0.1`). The page needs a supported local hostname and Web Crypto. A public/reverse-proxy URL is not supported. Opening the HTML file alone does not give it access to Magpie’s plugin options.

## 1. Find the original in stock Magpie

Open **Insights → Masking**, select the request, then use **Request content → Original** or **Side by side**. Select a value under **How it was masked** to highlight its occurrences. In the comparison, use the **original side**, not the vendor's masked text. Selecting ordinary text from the passage and copying it carries its surroundings; the native value menu's **Copy** copies just that one value. **Never mask** changes future policy and is not part of this workflow.

The native view reconstructs what Magpie still has in memory. It may have the recent text, just a few lines, or no original at all. The on-disk masking record retains limited metadata, not a recoverable copy of the request body or its originals after restart. This is not a raw, byte-for-byte request dump. The standalone plugin has no documented link into a particular native finding or feed that exports it to the casebook. [Official masking guide](https://usemagpie.ai/docs/zh/masking)

## 2. Save the passage and one occurrence

1. Create or unlock the vault. A new vault requires a unique 12–256-character passphrase; there is no reset. Choose **Record a finding**, give the case a non-sensitive label, and enable **Keep a source excerpt**.
2. Paste only the necessary text in **Short passage from the original**. The **whole passage including the selection** must fit in **8,192 UTF-8 bytes**, not 8,192 characters. It needs some non-whitespace text outside the selection. Context on just one side is fine.
3. Highlight the target in the field with the pointer or Shift + arrow keys, then choose **Mark selection**. For example, in `Sample ID 42 replaced ID 42.`, select the **second** `42`. That exact position, not the first matching string, is what the vault will remember. Check the occurrence before committing. Editing the passage invalidates the mark; select and mark it again.
4. **Add to casebook** places the case under **Pending review**, in the current workspace only. **Save in Magpie** and wait for confirmation. If the save would upgrade an existing archive, review the format warning before confirming.

**After a restart:** open **Plugins → Privacy Vault**, unlock the saved vault, find the same case by label or tag, and choose **View in context**. Verify your passphrase to see the saved passage with your exact match highlighted. There is **no short countdown while you review**. Hide it yourself or press Escape; switching away or locking (including the five-minute idle lock) also conceals it. Hiding is not deletion: the encrypted passage and original have no scheduled expiry and remain available in the saved profile until removed. The case list and search are not a plaintext preview. Nothing here can reconstruct surrounding words that you never saved.

## Choose how much to keep

| What you need | What the case can show later |
| --- | --- |
| The sentence and the exact occurrence | Choose **Keep a source excerpt**. Be selective: unrelated people, tokens and identifiers in that passage would also be retained and revealed. |
| Only the value | Choose **Keep just the original value**. Choose **Verify to reveal value** to see the value, not a passage. Legacy value-only cases do not acquire context on upgrade. |
| Only a reminder or decision | Leave both retention choices off. Use the finding note (up to 600 characters) and **Pending review / Reviewed**; there is no original to reveal. Do not paste sensitive text into labels, tags or notes. |

On an existing review case, **Attach a source excerpt** lets you supply a passage later. Replacing a retained value or excerpt requires confirmation; the case identity, note and review state remain unchanged. Save again to keep the change. This is not retrieval from Magpie. **Other records** remain ordinary records: they do not acquire a review state or a source just because you upgraded.

Edit the note to record a decision, then **Mark reviewed**; choose **Reopen** to revisit it. The status is yours, not a host assertion or a masking policy change. **Forget original** removes the associated excerpt **and** its selected value together from the current case; it keeps the note and state. Confirm and **save again** to update the profile. It does not scan other fields, revoke older exports, erase the clipboard or edit Magpie’s own data. Trash retains the complete record, including any excerpt, until permanent deletion and save.

The page does not read Magpie's request history, value mappings or the OS clipboard. The text you provide is self-declared, not proof of what Magpie masked. A clipboard manager or other application may retain what you copied.

## What survives?

| Action | Where the result lives |
| --- | --- |
| Add/edit, change review state or forget an original | The open workspace. **Not autosaved.** Use **Save in Magpie** to update the saved profile; wait for confirmation. |
| Lock, five minutes of inactivity or Magpie hides the page | Unsaved changes and unfinished forms are sealed into an encrypted draft in the **same live page**. Use **Resume draft** with the passphrase. Reloading, closing the tab or restarting destroys the draft. |
| Encrypted backup | A portable encrypted snapshot of entries already accepted into the workspace. Half-filled forms are not included. You must copy the ciphertext and store it in a file yourself. |
| Change passphrase | Save again to update this profile. Existing exports keep their original passphrase; no service can recover a forgotten one. |

## Backup and recovery

Choose **Encrypted backup → Select text to copy**. Press Ctrl+C or ⌘C and put the **complete ciphertext** in a private text file separate from the passphrase. In **Backup & recovery → Verify backup**, choose the local file or paste the ciphertext and enter that backup’s passphrase. Verification reports active/trash counts; it does not show originals, replace the workspace, merge records or write options. Use **Open a backup** to actually work on the copy, then save explicitly if you want to keep it in a profile.

The host profile is for small, selected collections: the conservative **56 KiB limit is for the entire serialized plugin options object**, including encoding overhead and any unrelated options. It is not a per-entry limit. If a size check refuses a save, the previous saved snapshot remains unchanged. Keep the page open and export the current workspace before splitting it or closing.

Use one editing window at a time. If the saved profile has changed elsewhere, export your work, reopen the latest copy and reconcile manually. A timeout or missing acknowledgement means **unknown outcome**, not “nothing was written”: keep an encrypted backup and check what the profile contains before retrying. Magpie does not provide an atomic compare-and-set across windows. Uninstalling the plugin or resetting its options can erase the saved profile.

## Upgrade and format compatibility

Before updating from 0.2 or 0.3, **export and verify an independent backup**, keep it separately, and keep the same plugin install path/spec. Do not uninstall first. 0.4 opens both v1 and v2; merely viewing them does not rewrite them. Existing originals and review states stay as recorded, with no inferred context or source.

| Contents of the current snapshot, including trash | Format | Readers |
| --- | --- | --- |
| Empty or ordinary records only | v1 | 0.2, 0.3, 0.4 |
| At least one review case, but no retained excerpt | v2 | 0.3, 0.4 |
| Any retained source excerpt | v3 | **0.4; older versions cannot open it** |

The version follows the contents of each new snapshot, not when the vault was created. Forgetting the last excerpt returns the next export to v2 if review cases remain. Older copies are independent; a pre-upgrade backup cannot contain subsequent work.

For host trust, encryption parameters, originals in page memory and private vulnerability reporting, read the [security model](SECURITY.md).
