# Magpie 隐私档案库

[English](README.md) · [插件使用手册](plugin/README.zh-CN.md)

在原版 Magpie 里加密保存自己选择登记的敏感记录。可以按名称、类别和标签检索，验证口令后短时查看原文，也可以备份到独立的加密文件。

> **插件不读取 Magpie 内置脱敏记录，也不拦截任何请求。** 它只管理你手工登记或主动导入的记录。不用改主项目、重编译或授予额外读取权限。

![原版 Magpie 的单条归档向导，未显示原文](plugin/assets/handoff-guide-zh.png)

## 0.2.0 新功能

- **归档一条脱敏记录：** 在 Magpie 内置脱敏页面复制一条仍可查看的原文，主动粘贴到引导表单，再明确保存。插件不监控剪贴板，也不读取脱敏历史。
- **加密会话草稿：** 锁定时封存未保存记录和未提交表单，在当前页面会话输入口令可恢复。刷新或重启会清除草稿。
- **验证加密备份：** 验证文件或密文能否解密，只显示记录数量，不替换当前档案。

## 安装

[下载并解压仓库](https://github.com/bilieebiliee1-design/magpie-privacy-vault/archive/refs/heads/main.zip)，用原版 CLI 添加其中的 **plugin** 目录：

```sh
magpie plugin add "/你的绝对路径/magpie-privacy-vault-main/plugin"
```

**从 0.1.0 升级？** 先验证加密备份，并保留原安装路径。不要先卸载旧版，卸载可能删除档案。

在本机 Magpie WebUI 打开 **插件 → 隐私档案库**。页面要求浏览器支持本机 Web Crypto。备份、恢复与限制见[使用手册](plugin/README.zh-CN.md)和[安全说明](plugin/SECURITY.md)。

- **保存**才会把加密档案写入当前 Magpie 配置，不自动保存。
- **加密副本**显示可手动复制的密文。卸载插件或迁移配置前，把副本保存到别处并测试能否重新打开。
- **查看原文**需验证口令，15 秒后自动隐藏，离开页面也会隐藏。

仓库里的[只读诊断台](companion/README.md)和[旧版源码补丁](LEGACY.md)是以前的实现，不是当前插件的依赖。当前插件未宣称市场收录。
