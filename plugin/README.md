# Magpie Privacy Vault · plugin guide

[简体中文](README.zh-CN.md) · [Security and data handling](SECURITY.md)

A **personal masking-review casebook** in the local WebUI of stock Magpie. Use it when you need to revisit a particular finding: what to check, whether you have reviewed it, and, **only if necessary**, one original to compare. Nothing is collected just because Magpie masked it. The plugin declares zero host data-read permissions and does not change masking rules.

## Install and open

Install a complete plugin folder containing `package.json` and `page/index.html`. In the repository this is the `plugin/` subdirectory:

```sh
magpie plugin add "/absolute/path/to/magpie-privacy-vault/plugin"
magpie plugin list
```

Open **Plugins → Privacy Vault** in the authenticated **local** Magpie WebUI (for example, on `127.0.0.1`). The page needs a supported local hostname and Web Crypto. A public/reverse-proxy URL is not supported. Opening the HTML file alone does not give it access to Magpie’s plugin options.

## First review: leave the original out

1. Choose **Create a vault** and set a unique passphrase of 12–256 characters. There is no passphrase reset.
2. Choose **Record a finding**. For a fictional example, name it “Shared export”; in **Finding note**, write “Check whether the sample ID belongs in the shared export.” A note can be up to 600 characters. Use descriptions, not copies of the sensitive value: **Keep an original** only controls the separate original field.
3. Leave **Keep an original** off and choose **Add to casebook**. The entry is now **Pending review**. **Save in Magpie** and wait for confirmation to keep it after restart.
4. Come back to **Pending review** and open the case. Edit the note to record what you decided, then choose **Mark reviewed**. Choose **Reopen** if it needs another look. Save again. These statuses describe your work; they do not certify what Magpie detected, change its mask, or record a tamper-proof timeline.

**Other records** is for ordinary vault entries, including those from 0.2.0. Selecting one never classifies it as a masking finding. Use **Add ordinary record** if you want a conventional entry with a required original rather than a review case.

## When you genuinely need an original

The casebook cannot retrieve originals from Magpie. If the native **Insights → Masking** view still offers **Copy** for the selected highlighted value, you can copy that **one** value yourself. Do not choose **Never mask**: that changes future masking. In **Record a finding**, explicitly enable **Keep an original** and paste normally; then add the case and save. Source information is supplied by you, not verified by Magpie. If there is nothing to copy, you can still create the note.

* **See it later:** select the record and verify your passphrase to reveal this one original for up to 15 seconds. Leaving the page or pressing Escape conceals it sooner. Selecting a record alone does not reveal it.
* **Keep the note, not the value:** choose **Forget original**, confirm, then **Save in Magpie**. The note and review state remain. The action removes the separate original only from the current copy; it does not scrub text you typed into the note, older backups, the clipboard or the original source. If the save is unconfirmed, the previous profile may still contain it.
* **Remove the whole entry:** the recycle bin keeps the complete record until you permanently delete it and save. Restoring a trashed case restores the data it held when trashed. Moving to trash is not the same as forgetting an original.

This is not a password manager, bulk archive, shared incident queue or compliance log. The page does not access traffic, masking history, mappings or the OS clipboard, or make direct network requests. The OS or a clipboard manager can retain a value you copied.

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

## Upgrading from 0.2.0

**Before upgrading:** export your 0.2.0 vault, verify it, and keep that file separately. Keep the same plugin installation path/spec; do not remove the old installation first. Opening an existing v1 archive does not classify or rewrite it. Its original values remain as **Other records** with no inferred source or review state. When a save would replace a v1 profile with v2, the plugin asks for confirmation; cancelling leaves the saved profile alone.

| Contents of a new snapshot or export | Format | Can 0.2.0 open it? |
| --- | --- | --- |
| Empty or contains only ordinary records | v1 | Yes |
| Contains at least one review case, even in trash or without an original | v2 | **No** |

Opening a pre-upgrade backup in 0.2.0 restores only what that backup contained. It does not transfer later reviews. Forgetting a case’s original does **not** turn it into an ordinary record.

For host trust, encryption parameters, originals in page memory and private vulnerability reporting, read the [security model](SECURITY.md).
