# Magpie Marketplace paths

[中文](#两条路线)

| Distribution | What it installs | Current status |
| --- | --- | --- |
| [The full Privacy Vault](README.md#try-it) | Native masking archive, with one-at-a-time reveal inside the host | Source patch. Native integration asked upstream in [yetone/magpie #9545](https://github.com/yetone/magpie/issues/9545), not accepted or listed. |
| [Vault Inspector](companion/README.md) | A standalone, permission-free report viewer and comparison page | Direct installation from this repository is separate from Marketplace discovery. No Community badge. |

The [Magpie plugin runtime](https://github.com/yetone/magpie/blob/main/docs/subsystems/plugin-runtime.md) does not grant third-party pages access to original values or the archive administration API. The inspector accepts only explicitly supplied diagnostic aggregates. It has no archive, provider, service, or network permissions.

**Unofficial GitHub discovery:** Magpie looks for a public repository's `magpie-plugin` topic and an installable root manifest. This repository's root manifest installs **the inspector only**. Unofficial discovery is not review or a Community endorsement.

**Community listing:** The [registry rules](https://github.com/magpie-community/plugins/blob/main/README.md#the-market) call for a pull request. An external package must be published to npm first; submitting the package source inside the community repository is a separate maintainer-reviewed route. The [entry example](marketplace-companion/registry-entry.example.json) is a draft, not a claim that the package is published or listed.

## 两条路线

- **完整档案库：** 目前仍是内置脱敏的源码补丁。[上游集成询问 #9545](https://github.com/yetone/magpie/issues/9545) 已提交，不代表维护者已同意。原文、口令和档案写入都留在宿主可信界面。
- **档案诊断台：** [独立配套页](companion/README.md)只处理手动粘贴的汇总报告，没有权限读取原文或档案。仓库根目录的插件清单仅用于这个配套页。GitHub 的 `magpie-plugin` 主题至多让它进入「非官方发现」；不等于社区审核。
- **社区市场：** 要向[社区目录](https://github.com/magpie-community/plugins/blob/main/README.md#the-market)提 PR。仓库外的包需先上 npm；也可以把源码作为社区仓库内的包提交审核。两条都是候选，不保证收录或标识。[目录条目样例](marketplace-companion/registry-entry.example.json)没有正式提交。

[准备社区目录 PR：规则及分发选项](marketplace-companion/SUBMISSION.md)
