# Magpie Privacy Vault

[简体中文](README.zh-CN.md) · [Plugin guide](plugin/README.md) · [Security model](plugin/SECURITY.md) · [Changes](CHANGELOG.md) · [Why a casebook? (中文)](plugin/POSITIONING.md)

**A personal casebook for reviewing masking findings in stock Magpie.** Record what needs a decision, not the sensitive value itself. When a comparison truly requires an original, you can retain one deliberately, verify your passphrase to see it later, and remove it without losing the review note.

Say a sample identifier was masked during a support run. Record “Check whether the sample ID belongs in shared exports.” Leave the original out. Once checked, mark the finding **Reviewed**. Next week the note still says what you were reviewing without putting the identifier back on screen.

![The review desk with fictional cases. The pending shipping-label case has a note, but no retained original.](plugin/assets/casebook-03.png)

## Try one finding

1. Open **Plugins → Privacy Vault** in the local Magpie WebUI; create or unlock a vault.
2. Choose **Record a finding**. Enter a short, non-sensitive note. Leave **Keep an original** off. **Add to casebook** places it in the **Pending review** queue.
3. Choose **Save in Magpie** and wait for confirmation. Adding a note, marking it reviewed, reopening it or forgetting its original changes the workspace first, **not** the saved profile.

The plugin reads no Magpie requests, masking history, mappings or clipboard. A case is **your account of a finding**, not a verified host event. Reviewing one does not change Magpie’s masking policy. Use a password manager for credentials; use this casebook for a small set of decisions you want to revisit.

## Install or upgrade

[Download this repository](https://github.com/bilieebiliee1-design/magpie-privacy-vault/archive/refs/heads/main.zip), extract it and install the **plugin** folder, not the repository root. No Magpie patch or rebuild is required.

```sh
magpie plugin add "/absolute/path/to/magpie-privacy-vault-main/plugin"
magpie plugin list
```

Using the packaged plugin ZIP instead? Extract it and pass the inner `magpie-privacy-vault/plugin/` directory to the same command.

**Upgrading from 0.2.0:** export and verify a separate encrypted backup **before** upgrading. Keep the same installation path/spec; do not uninstall first. Existing records retain their originals and stay under **Other records**, without an inferred source or review status. Ordinary-record-only snapshots remain v1; snapshots containing any review case use v2, which 0.2.0 cannot open. Keep your pre-upgrade backup if you may need to go back.

For individual original handling, explicit saves, same-page drafts, backup verification and the roughly **56 KiB whole-plugin-options limit**, see the [plugin guide](plugin/README.md). Forgetting an original never changes an older export, a clipboard copy or Magpie’s own data.

Install directly from this repository. No [Marketplace listing or Community badge](MARKETPLACE.md) is claimed. The [Vault Inspector](companion/README.md) and [old source patch](LEGACY.md) are separate projects and are not required.
