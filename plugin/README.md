# Magpie Privacy Vault

[简体中文](README.zh-CN.md) · [Security and data handling](SECURITY.md)

A small encrypted notebook inside **stock Magpie**. Add a record yourself, find it by its label or tags, and reveal one original when you need it. The plugin encrypts labels, tags and originals together. No Magpie source patch, custom host build, cloud account or external vault service is required.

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

Changes remain in memory until you choose **Save in Magpie**. After five minutes of inactivity, or when Magpie hides the plugin, a saved workspace with no pending edits locks automatically. Unsaved edits deliberately suppress automatic locking: save (or export), then press **Lock** before walking away. If you lock with pending changes you must confirm discarding them. Closing or reloading the page may lose unsaved work.

## Backup, transfer and capacity

Choose **Encrypted backup → Select text to copy**. Press Ctrl+C or ⌘C and save the **entire** ciphertext to a private text file yourself; the plugin does not download a file or copy text for you. In a separate disposable profile choose **Open a backup**, paste the text or select the local encrypted text file, then enter its passphrase and check the fictional entry. Save explicitly if you want the imported vault retained there. A transfer is a copy: changing the passphrase or purging an item in one copy cannot revoke other copies. There is no passphrase recovery service.

The built-in store is for a small notebook, not bulk ingestion. The plugin keeps its encoded vault below a conservative limit of roughly **56 KiB** to fit Magpie’s options API. This is a limit on the **whole plugin options object**, not a 56 KiB allowance per entry; encryption and encoding add overhead. If saving fails, do not assume the last edit survived. The previous saved snapshot stays unchanged when the size check refuses a save. Keep the page open and copy an encrypted export before splitting the vault or closing.

Use one editing tab at a time. The plugin checks for changes before saving but the host cannot guarantee atomic conflict detection between tabs. Removing the plugin or resetting its options can remove the saved vault; export and test a backup first. An installed plugin is not itself a backup.

## Security limits

Use this only on a host and browser you trust. The page must handle plaintext while unlocked, and the screen can show a revealed original. It cannot protect against a compromised host, extensions observing the page, screen recording or someone with the passphrase. A strong passphrase is essential if an encrypted export is copied. Read the [threat model](SECURITY.md) before storing anything important.
