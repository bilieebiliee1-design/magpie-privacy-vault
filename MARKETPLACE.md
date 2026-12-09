# Magpie marketplace compatibility

[中文](#社区收录与兼容性)

**Status: source patch only; no Marketplace listing or Community badge.** Applying the patch and rebuilding Magpie is the only supported installation path for the full vault. The patch changes Magpie's built-in masking, storage, and trusted UI. A stock Magpie binary cannot load those changes from a plugin package.

| Route | What Magpie checks | Status for Privacy Vault |
| --- | --- | --- |
| Discover → Unofficial · GitHub | A discoverable GitHub topic and an installable package entry point | The full vault is not a standalone package. A topic alone won't list it. |
| Community marketplace entry | The [community registry](https://github.com/magpie-community/plugins/blob/main/README.md#the-market); externally maintained packages must already be on npm | No listing has been submitted. A Community badge is controlled by the registry, not by this repository. |

The [plugin runtime](https://github.com/yetone/magpie/blob/main/docs/subsystems/plugin-runtime.md) limits what third-party pages can read. It does not expose the host's original-value or archive administration interfaces. This project won't rely on bypassing that boundary.

[Magpie Chat](https://github.com/Magiczerowxy/magpie-chat#install) is a useful example for putting the install path and UI entry first. [LayerFS](https://github.com/magpie-community/plugins/tree/main/packages/layerfs) is a useful example for documenting what runs locally and what it can access. Their installation instructions don't apply to the vault.

## Community-ready paths

1. For the **full vault**, ask Magpie maintainers whether they are open to native integration. Keep original reveal, archive writes, and passphrase entry in the trusted host UI.
2. A **separate companion page** could show only aggregate information through a host-approved API (or an explicit user-provided aggregate report). It would not read originals, keys, files, or archive databases. Verify that the companion works on stock Magpie before publishing it to npm and submitting it for registry review. A companion listing would not install the full vault.

## 社区收录与兼容性

**当前只发布了源码补丁，没有上架，也没有「社区」标识。** 完整档案库修改的是 Magpie 的内置脱敏、数据库和受信界面；官方发行版不能通过 `magpie plugin add` 直接安装这份补丁。

- **非官方发现和社区收录是两条路。** GitHub 的 `magpie-plugin` 标签只帮助可安装的插件进入非官方发现，不能换到社区标识。正式收录以[社区目录规则](https://github.com/magpie-community/plugins/blob/main/README.md#the-market)为准；独立维护的包要先发布到 npm，再提交目录条目由维护者审核。
- **完整档案库走上游集成路线。** 首先问 Magpie 维护者是否愿意接纳内置能力；原文查看、写入和口令输入仍留在受信界面。普通页面插件[没有读取原文或调用档案管理接口的权限](https://github.com/yetone/magpie/blob/main/docs/subsystems/plugin-runtime.md)。
- **独立插件是另一个产品。** 若做社区配套页，只展示经宿主批准的汇总数据，或让用户显式导入汇总报告；先验证它能在官方 Magpie 中安装运行，再申请收录。配套页上架不等于完整档案库上架。
