# Magpie Privacy Vault

[简体中文](README.zh-CN.md) · [Plugin guide](plugin/README.md) · [Security model](plugin/SECURITY.md) · [Changes](CHANGELOG.md) · [Why a casebook? (中文)](plugin/POSITIONING.md)

**See a masked value in its original sentence, with the exact occurrence highlighted.** Stock Magpie lets you inspect recent findings while it still has the text. Privacy Vault 0.4 lets you keep a short excerpt you select, encrypted in your local profile, so you can reopen it after Magpie restarts.

> **0.4.0 scope: manual archiving only.** There is no automatic retention policy for selected categories or all hits, and no import of past requests. The plugin requests no host data-read permissions.

For example, the fictional line `Sample ID 42 replaced ID 42.` contains two identical values. Selecting the **second** `42` preserves that distinction. A note saying “ID 42” or saving the value alone cannot tell you which occurrence you reviewed.

## Inspect now, or keep one passage for later

1. **Inspect now in Magpie:** open **Insights → Masking**, choose the request, then **Request content → Original** or **Side by side**. Pick the value under **How it was masked** to highlight its locations. This is a view reconstructed from what Magpie still retains, not a raw request file. If the body or original is gone, the plugin cannot bring it back.
2. **Keep an excerpt:** copy only the surrounding passage needed for review. In **Privacy Vault → Record a finding**, choose **Keep a source excerpt**. Paste the excerpt (up to **8 KiB of UTF-8 text**, including the target), select the intended occurrence and choose **Mark selection**. Other sensitive text in the excerpt is also retained; leave it out if it isn't needed.
3. **Reopen later:** add the case, choose **Save in Magpie** and wait for confirmation. After restart, open **Plugins → Privacy Vault**, unlock, find the same case, then choose **View in context** and verify your passphrase. The highlighted passage stays on screen while you actively review; there is no short reveal timer. Hiding it, leaving or locking conceals it without deleting it. Saved originals and excerpts have no automatic expiry. A value-only record has no surrounding text; a note-only record has no original. Neither is presented as a recovered request.

The plugin receives the text you choose to paste. It has no host read permission for requests, no automatic masking feed and no clipboard monitoring. Reviewing a case does not change Magpie's masking rules. [Step-by-step guide](plugin/README.md) · [Magpie’s masking guide](https://usemagpie.ai/docs/zh/masking)

## Install or upgrade

[Download this repository](https://github.com/bilieebiliee1-design/magpie-privacy-vault/archive/refs/heads/main.zip), extract it and install the **plugin** folder, not the repository root. No Magpie patch or rebuild is required.

```sh
magpie plugin add "/absolute/path/to/magpie-privacy-vault-main/plugin"
magpie plugin list
```

Using the packaged plugin ZIP instead? Extract it and pass the inner `magpie-privacy-vault/plugin/` directory to the same command.

**Upgrading from 0.2 or 0.3:** export and verify an independent encrypted backup first. Keep the same install path/spec; do not uninstall first. 0.4 reads v1/v2 without inventing context. Ordinary-only archives stay v1, cases without any excerpt use v2, and any retained excerpt (including in trash) selects v3. **0.3 and earlier cannot open v3.** Keep the pre-upgrade backup if you may need to roll back.

The [plugin guide](plugin/README.md) covers explicit saves, backup recovery, the roughly **56 KiB limit for all plugin options together**, and **Forget original**, which removes the selected target and its excerpt from the case. Notes, earlier backups and other copies are unchanged.

Install directly from this repository. No [Marketplace listing or Community badge](MARKETPLACE.md) is claimed. The [Vault Inspector](companion/README.md) and [old source patch](LEGACY.md) are separate projects and are not required.
