# Magpie Privacy Vault

[简体中文](README.zh-CN.md) · [Plugin guide](plugin/README.md)

A place inside stock Magpie to keep private records you choose to add. Search by label and tag, reveal an original with your passphrase, and keep a portable encrypted backup.

> **This plugin does not read Magpie’s built-in masking records or capture requests.** It manages records you enter or import into the plugin. No patch, build of Magpie, external service or plugin read permissions are required.

![Stock WebUI with fictional records](plugin/assets/workbench.png)

## What’s new in 0.2.0

- **Archive a masking finding:** Copy one value from Magpie’s own masking view, paste it into the guided form, and explicitly save. No clipboard monitoring or access to masking history.
- **Encrypted page-session drafts:** Locking seals the unfinished form and unsaved entries. Resume with your passphrase in the same page session. Reloading or restarting clears drafts.
- **Verify backup:** Check whether an encrypted file or text opens and see its record counts without replacing your current archive.

[See the guided handoff in the stock WebUI](plugin/assets/handoff-guide-zh.png).

## Install

Download and extract [this repository](https://github.com/bilieebiliee1-design/magpie-privacy-vault/archive/refs/heads/main.zip). Install the **plugin** folder with the stock CLI:

```sh
magpie plugin add "/absolute/path/to/magpie-privacy-vault-main/plugin"
```

**Updating from 0.1.0?** Verify an encrypted backup first. Keep the same install path/spec; do not uninstall first because Magpie may delete the stored archive.

Open the local Magpie WebUI and choose **Plugins → Privacy Vault**. The page needs Web Crypto in a supported loopback browser. Refer to the [plugin guide](plugin/README.md) for backup and recovery, and the [security notes](plugin/SECURITY.md) for limitations.

- **Save** writes an encrypted snapshot to this Magpie profile. There is no autosave.
- **Encrypted copy** gives you encrypted text you can keep in a separate file. Keep at least one verified copy before removing the plugin or changing profiles.
- **Reveal** verifies your passphrase and hides the original after 15 seconds or when you leave the page.

The independent [Vault Inspector](companion/README.md) and [legacy source patch](LEGACY.md) are earlier projects. Neither is needed for this plugin. No Marketplace listing is claimed.
