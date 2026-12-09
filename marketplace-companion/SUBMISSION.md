# Community review candidate

**Not submitted, published to npm, or granted a Community badge.** The application candidate is the standalone Inspector, not the native archive. It has no requested data permissions, server, port, npm dependencies, write actions, archive access, or original-value display.

Validated on an unmodified Magpie Linux WebUI: local installation of both this repository and the companion folder, sidebar page with sandbox active, sample comparison, strictly projected synthetic input, and clearing. Tests checked that there were no privileged requests.

## Submission options

- **In-tree contribution (no personal npm publishing required):** Fork [magpie-community/plugins](https://github.com/magpie-community/plugins). A review branch adds the source under `packages/vault-inspector/`, an in-tree package name `@magpie-community/page-vault-inspector`, and one bilingual `kind: page` entry. Upstream maintainers review the package and manage its distribution. The candidate does not set a Community badge itself.
- **External distribution:** Publish the independent `magpie-vault-inspector` package to npm first; its folder is [companion/](../companion/). Then propose [the external registry entry](registry-entry.example.json) in a pull request. The root manifest is only for GitHub installation and is intentionally marked private for npm.

The [registry rules](https://github.com/magpie-community/plugins/blob/main/README.md#the-market) describe both workflows. Neither is an alternative path to install the native archive; that separate request is tracked at [yetone/magpie#9545](https://github.com/yetone/magpie/issues/9545).
