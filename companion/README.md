# Magpie Vault Inspector / 档案诊断台

A static, zero-permission page for reviewing and comparing aggregate Privacy Vault diagnostic reports. It is not the native vault: **it cannot open the archive, collect data, manage records, or reveal originals**. The sample works on stock Magpie; generating real reports requires a build with the Privacy Vault V4 CLI.

1. Install this package as a local plugin folder in Magpie, or run `magpie plugin add /absolute/path/to/companion` on your own machine. Enable it in Plugins if needed. Open **Vault inspector** in the Plugins group.
2. On the host where your vault runs, use `magpie vault doctor --check --json`. Paste **only its aggregate JSON output** into **Current report**. Optionally paste an earlier report into **Baseline report** and choose **Inspect reports**. To try it without any report, select **Try sample data**.
3. The table shows absolute counts, database/reusable bytes, schema, and date ranges; any change is current minus baseline. Reported integrity is not a backup-restore or passphrase test. **Clear** removes the current view and input.

Only recognized aggregate fields are retained; unknown properties are ignored. Fields are type-checked before display and error messages never echo supplied input. A report may be at most 16 KiB. Input fields are cleared on every inspection, even on errors. No report, language choice or pasted text is stored by the plugin. No clipboard read, file picker, service, native route or third-party dependency is needed. The page does not request remote data; only packaged assets and Magpie’s bridge load. The stock bridge supplies only theme and language.

这是一个不申请数据权限的静态页面，用来检查或比较两份档案库诊断汇总。它不是原生档案库，不读取数据库、口令、记录或原文。安装后可在插件区打开「档案诊断台」，点击「试用示例数据」即可在普通 Magpie 中体验。若需检查真实报告，请在带有隐私档案库 V4 的主机上运行上述命令，只粘贴 JSON 汇总输出；支持可选基准报告、切换中英文和清空。报告不发送、不持久保存。

The repository root also contains a GitHub-facing manifest for this page only, separate from the full vault source patch. See the [marketplace paths](../MARKETPLACE.md).
