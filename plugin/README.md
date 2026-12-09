# Magpie Privacy Vault

[简体中文](README.zh-CN.md) · [Security and data handling](SECURITY.md)

A small encrypted notebook inside **stock Magpie**. Version 0.2.0 adds a guided handoff for individual masking findings, encrypted same-page drafts, and backup verification. Add a record yourself, find it by its label or tags, and reveal one original when you need it. The plugin encrypts labels, tags and originals together. No Magpie source patch, custom host build, cloud account or external vault service is required.

**This is not a viewer for Magpie’s built-in masking system.** It cannot read masked requests, placeholders, original mappings, accounts, conversations or traffic history. It does not intercept new requests or import past detections. The page declares **zero host data-read permissions**. It can read and save only its own plugin options through the normal page API; it makes no direct network requests.

## Install locally

Use a stock Magpie installation with support for plugin pages. Obtain or unpack the complete plugin folder. It must include `package.json` and the bundled `page/index.html`. The package name is `magpie-privacy-vault`. In the project repository this is the `plugin/` subdirectory. For an unpacked distribution, point the command to whichever directory contains that manifest:

```sh
magpie plugin add /absolute/path/to/magpie-privacy-vault/plugin
magpie plugin list
```

Open **Privacy Vault** in the authenticated **local** Magpie WebUI (for example, on `127.0.0.1`). The page requires a supported local hostname and Web Crypto. A public or reverse-proxy URL is not supported. Install the plugin folder, not the parent repository or the HTML file by itself. No Magpie rebuild is needed. Opening the HTML directly is not equivalent to opening the installed plugin: persistence needs Magpie’s options API.

## Try it with a fictional record

1. Choose **Create a vault** and set a unique 12–256-character passphrase. For your first entry use the label `Demo contact`, the tag `training` and the original `qa@example.invalid`.
2. Choose **Save in Magpie** to keep the encrypted vault in this Magpie profile. Edits are **not automatically saved**. Wait for confirmation before closing the page.
3. Lock, then unlock with the passphrase. Search for the label or tag. Selecting a record does not show the original; choose **Verify to reveal** and enter the passphrase again. The original is shown for up to 15 seconds. Escape or leaving the page hides it sooner.
4. Move the record to the recycle bin and restore it. Permanent deletion removes it from this vault once you save; it cannot erase older exports or host backups.

## Archive one finding from Magpie

1. In stock Magpie, open **Insights → Masking**, select the request and click the highlighted value. Use **Copy** while Magpie still knows its original. **Do not choose Never mask**: that changes future masking. If there is no copyable original, the plugin cannot recover it.
2. Return to Privacy Vault and unlock if asked. In **Archive a masking finding**, choose **Paste one finding**. Paste normally into the field, give the item a label and choose **Add to workspace**. This puts one record in the open vault; it does **not** save it to the profile.
3. Choose **Save in Magpie** and wait for confirmation. The plugin never watches, reads or clears the system clipboard. Your operating system or clipboard manager may retain what you copied.

## What Lock does to unsaved work

Choose **Lock**, leave the plugin in Magpie, or let five minutes of inactivity pass: pending record changes and unfinished **record or handoff forms** are sealed into an encrypted draft in this page’s memory. Returning to the **same live page**, use **Resume draft** and the vault passphrase to continue; **Discard draft** discards only the draft after confirmation. This is not autosave. **Refreshing the page, closing the tab or restarting Magpie destroys the draft.** Complete any unfinished form, then save the workspace or take an encrypted backup before closing. An ordinary backup contains accepted records, not half-filled form fields.

## Backup, transfer and capacity

Choose **Encrypted backup → Select text to copy**. Press Ctrl+C or ⌘C and save the **entire** ciphertext to a private text file yourself; the plugin does not download a file or copy text for you. To check a copy without switching vaults, open **Archive tools → Verify backup**, select its local file or paste its text, and enter the backup’s passphrase. Verification decrypts the copy and reports only the counts of active and trashed records; it does not reveal originals, merge, replace or save anything. A wrong passphrase leaves the selected file or pasted text available for another attempt. To actually open a backup, choose **Open a backup** separately. Save explicitly if you want the imported vault retained there. A transfer is a copy: changing the passphrase or purging an item in one copy cannot revoke other copies. There is no passphrase recovery service.

The built-in store is for a small notebook, not bulk ingestion. The plugin keeps its encoded vault below a conservative limit of roughly **56 KiB** to fit Magpie’s options API. This is a limit on the **whole plugin options object**, not a 56 KiB allowance per entry; encryption and encoding add overhead. If saving fails, do not assume the last edit survived. The previous saved snapshot stays unchanged when the size check refuses a save. Keep the page open and copy an encrypted export before splitting the vault or closing.

Use one editing window at a time. A stale-save warning means another writer changed the profile: export your current work, reopen the saved copy and reconcile manually. A timeout or missing confirmation means the result is **unknown**, not necessarily failed: keep a separate encrypted copy and check what was saved before retrying. Magpie does not support atomic compare-and-set across windows. Removing the plugin or resetting its options can remove the saved vault; export and test a backup first. An installed plugin is not itself a backup.

## Security limits

Use this only on a host and browser you trust. The page must handle plaintext while unlocked, and the screen can show a revealed original. It cannot protect against a compromised host, extensions observing the page, screen recording or someone with the passphrase. A strong passphrase is essential if an encrypted export is copied. Read the [threat model](SECURITY.md) before storing anything important.
