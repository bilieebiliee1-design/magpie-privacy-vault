# Magpie Privacy Vault

[简体中文](README.zh-CN.md)

Check one masked contact without exposing the rest of your archive. Find an entry by label, reveal its original for 15 seconds, and hide it with Escape. Search never decrypts originals.

This independent project extends [Magpie](https://github.com/yetone/magpie)’s built-in masking plugin with a local WebUI and an opt-in encrypted archive. **It is a source patch, not an official release or a plugin you can install into an existing binary.** Ordinary masking still works with the archive off.

![Workbench with synthetic records](assets/workbench.png)

**Install:** rebuild Magpie from source with the patch below. **Open:** Insights → Masking → Vault. **Marketplace:** not listed; see [what would be required for a Community listing](MARKETPLACE.md).

## Optional: report inspector page

The **standalone, read-only companion** compares aggregate Vault Doctor reports you explicitly paste. It works in Magpie's Plugins sidebar but doesn't install the full vault, read an archive, reveal originals, or send reports anywhere. See [what the page does and how to install it](companion/README.md).

## Try it

Open a separate POSIX shell in this repository. You need Git and the Go toolchain in upstream `go.mod`. These commands build the headless binary (which includes the WebUI), then start a disposable demo profile rather than using your normal Magpie archive:

```sh
git clone https://github.com/yetone/magpie.git ../magpie-vault-src
git -C ../magpie-vault-src checkout --detach "$(cat UPSTREAM_REVISION)"
./apply.sh ../magpie-vault-src
cd ../magpie-vault-src
CGO_ENABLED=0 go build -tags nogui -o ./magpie .
export HOME="$(mktemp -d)"
export XDG_CONFIG_HOME="$HOME/config" MAGPIE_ADDR=127.0.0.1:43431
./magpie web --addr 127.0.0.1:43430 --no-open
```

The last three lines change this shell only. Use the same shell for demo CLI commands after stopping the server with Ctrl+C; do not use its temporary profile for real data. Open the local sign-in link printed by Magpie. Do not share that link. In **Insights → Masking → Vault**, choose **Set up vault** and create a separate passphrase. For a first run, use a disposable profile and a fictional value:

1. Add `qa@example.invalid` with the label `Demo contact`. Search for the **label**. The address should not appear.
2. Select the result, choose **Reveal original** and enter the vault passphrase. Hide the address again with Escape, or wait 15 seconds.
3. Move the entry to the recycle bin and restore it. Purging it is a separate, irreversible step in the live archive.

The patch is [patches/magpie-privacy-vault.patch](patches/magpie-privacy-vault.patch), pinned by [UPSTREAM_REVISION](UPSTREAM_REVISION). Apply it in a dedicated checkout. For a dry run, use `./apply.sh --check ../magpie-vault-src`. Updating an official binary does not install or preserve this independently built feature.

## Make the view yours

For weekly reviews, save a type/date filter. At a shared desk, switch labels to opaque IDs, hide tags and summary cards, or keep only the record column. Use compact rows for a longer list. **Display options** affect this browser, not the database or anyone’s access rights; resetting them leaves saved filters intact. Entering edit mode can still show metadata, so hidden labels are not redaction.

## Performance in context

In a local 50,000-row synthetic benchmark, rare-tag lookup went from 27.57 ms to 0.39 ms per store call; common-tag lookup went from 0.43 ms to 0.49 ms. A separate browser test with a virtual 100,000-entry catalog kept at most 30 visible rows and fetched no originals. These are different tests, not end-to-end latency or production guarantees. See the [benchmark results](benchmarks/README.md) and the release guide for fixture details, flags and caveats.

## What stays private

| | Behavior |
| --- | --- |
| Automatic capture | Off until enabled. Only eligible email addresses and phone numbers from direct local-owner traffic are candidates. Never automatically archives keys, tokens or recovery phrases. No import of historical traffic; the bounded queue can miss findings. |
| Originals | Each original is encrypted. Reveal requires the vault passphrase for one selected item; there is no plaintext bulk export. You can manually add a value you own. |
| Metadata | Labels, tags, types and dates remain readable on disk. Never put secrets in them. Use a private OS profile and protect backups. |
| Host and access | Use the local native app or signed-in loopback WebUI. Not a shared team vault; do not expose the listener through a reverse proxy. A compromised machine or someone watching the screen remains outside the protection. |

## Maintenance and recovery

```sh
./magpie vault doctor                 # aggregate local diagnostics
./magpie vault doctor --check --json  # include a SQLite integrity check
./magpie vault optimize               # refresh query-planner statistics; no entries deleted
./magpie vault backup /private/new-snapshot.sqlite3
./magpie vault verify /private/new-snapshot.sqlite3
```

Choose a new file in a private directory. A snapshot contains encrypted originals **and readable metadata**. To test recovery, stop Magpie in a **different, unused profile**, run `magpie vault restore /private/new-snapshot.sqlite3`, then open a known synthetic entry with the snapshot’s passphrase. Capture starts paused. Structural verification alone cannot prove decryptability. There is no passphrase reset; changing the passphrase does not revoke older snapshots.

## Compatibility, tests and feedback

The real login-to-recovery path has been exercised on Linux x64 with Chromium. Responsive layout and keyboard fixtures have also been exercised in Linux WebKit. Neither proves native macOS/Windows support. A hosted CI definition is included in the patch; an independent security audit, native installers and production-load guarantees are not.

After applying the patch, the source checkout contains `docs/subsystems/privacy-vault.md` (operator guide) and `docs/subsystems/privacy-vault-release.md` (benchmark commands, acceptance gates and bug-report checklist). Benchmarks use synthetic metadata and report archive operations rather than upstream model latency.

For an issue, tell us which revision, OS/browser and operation failed, then give steps using a fictional value. **Do not attach an archive, browser trace, sign-in URL or screenshot of revealed data.** For a suspected vulnerability, use the project’s private reporting channel if offered; otherwise ask for a private contact without posting details.

[Validation notes / 实测说明](VALIDATION.md) · [Benchmarks / 原始基准](benchmarks/README.md)
