# Magpie Privacy Vault · 本地隐私档案

[English](README.md)

只想核对一个被脱敏的邮箱，不必把整个档案解锁。用名称找到条目，输入独立口令，只显示这一项的原文；按 Esc 立即隐藏，15 秒后也会自动隐藏。搜索本身不会解密原文。

这是为 [Magpie](https://github.com/yetone/magpie) 内置脱敏插件制作的独立扩展，提供本地 WebUI 和可选的加密档案。**它是源码补丁，不是 Magpie 官方版本，也不能直接装进现有的二进制程序。** 不启用档案，原有脱敏功能仍可使用。

![使用合成数据的工作台](assets/workbench.png)

**安装：** 应用补丁后重新编译 Magpie。**入口：** 观测 → 脱敏 → 隐私档案。**市场状态：** 尚未上架，详见[社区收录条件](MARKETPLACE.md)。

## 可选：档案诊断台配套页

**独立只读插件**可以查看、比对你手动粘贴的 Vault Doctor 汇总报告。它出现在 Magpie 的插件侧栏，不会安装完整档案库，也不读取档案或原文、不上传报告。见[配套页与安装说明](companion/README.md)。

## 上手：用一个虚构邮箱试跑

在本仓库根目录单独打开一个兼容 POSIX 的终端。需要 Git 和上游 `go.mod` 指定的 Go 工具链。下列命令先构建包含 WebUI 的无桌面窗口版本，再启动临时演示配置，不会使用你平时的档案。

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

最后三行仅影响当前终端。按 Ctrl+C 停止服务后，可在同一个终端试用 CLI；不要把真实数据存入这个临时配置。在本机打开输出的登录链接，不要转发：

1. 打开 **观测 → 脱敏 → 隐私档案 → 启用档案库**，设置独立口令。手动添加 `qa@example.invalid`，名称填“演示联系人”。
2. 搜索“演示联系人”，列表不会显示邮箱。选中后点击 **查看原文** 并输入口令；按 Esc 或等待 15 秒，确认邮箱已隐藏。
3. 把条目移入回收站，再恢复。只有“彻底删除”才会从当前档案永久移除它。

[补丁文件](patches/magpie-privacy-vault.patch)与[上游提交号](UPSTREAM_REVISION)配套使用。请在专用的干净源码目录操作；更新官方程序不会自动安装或保留这个独立构建的功能。

## 按自己的习惯核对条目

经常核对某种类型或日期范围，可以保存筛选视图。打开“显示设置”，可改用紧凑行、隐藏来源或创建日期列、用不透明标识符代替名称，也可隐藏详情标签和汇总卡片。显示偏好只保存在当前浏览器；恢复默认显示并应用不会删除筛选预设，更不会删除条目。隐藏名称只改变显示，进入编辑界面仍会读取元数据，它不是访问控制。

## 性能：测了什么？

在本机 5 万条合成元数据的存储基准中，稀有标签查询的单次耗时从 27.57 毫秒降至 0.39 毫秒，常见标签则从 0.43 毫秒增至 0.49 毫秒。另一次浏览器测试使用 10 万条虚拟记录，翻页时最多渲染 30 行，没有请求原文。这是两种独立测试，不代表真实业务的端到端延迟。发布指南提供复现命令、样本参数与限制。

## 哪些数据会保存？

| 类别 | 实际行为 |
| --- | --- |
| 自动归档 | 默认关闭。只考虑本机所有者直连流量中符合条件的邮箱和电话号码，不自动收集密钥、令牌或恢复短语。不追溯启用前的数据；队列有上限，不保证每次命中都入库。 |
| 原文 | 分条加密，查看所选一项需要口令。不提供原文批量导出。其他你有权管理的值可手动添加。 |
| 元数据 | 名称、标签、类型和时间等在磁盘上可读。不要把秘密写进名称或标签；备份也要限制访问。 |
| 信任边界 | 使用本机桌面或已登录的回环 WebUI。不要用反向代理暴露管理端口。这不是多人共享密码库，也不能保护已失陷的主机或阻止旁观者看屏幕。 |

## 日常检查和恢复

```sh
./magpie vault doctor                 # 查看本机档案概况
./magpie vault doctor --check --json  # 加做 SQLite 完整性快检
./magpie vault optimize               # 检查查询规划统计，不删除条目
./magpie vault backup /private/new-snapshot.sqlite3
./magpie vault verify /private/new-snapshot.sqlite3
```

备份请选择私有目录里的新文件。快照包含加密原文，**也包含可读的元数据**。演练恢复时，在**另一个未使用的配置**中停止 Magpie，运行 `magpie vault restore /private/new-snapshot.sqlite3`，启动后用备份当时的口令打开一项已知测试数据。恢复后自动归档保持暂停。结构校验不能替代解密演练。口令无法找回；更换口令也不会让旧快照失效。

## 验证和反馈

真实登录、查看及备份恢复流程已在 Linux x64 与 Chromium 中跑通。布局和键盘测试也在 Linux WebKit 中运行过，不能由此推断 macOS 或 Windows 原生桌面已经验收。补丁包含 CI 配置，不含原生安装包，未做独立安全审计或生产压力保证。

应用补丁后，上游源码内的 `docs/subsystems/privacy-vault.md` 是运维指南；`docs/subsystems/privacy-vault-release.md` 给出可复现的合成基准、验收清单和问题反馈模板。基准衡量档案查询和网关归档钩子的开销，不代表模型响应速度。

反馈问题时，附上源码提交、系统与浏览器版本、出错环节，以及**只用虚构数据**的最短步骤。不要附档案或快照、浏览器跟踪、带密钥的登录链接、显示原文的截图。涉及安全问题时优先使用项目的私密报告渠道；没有渠道，可先询问私下联系方式，不要公开敏感细节。

可查看[原始基准说明](benchmarks/README.md)。在正式应用补丁前，也可以运行 `./apply.sh --check ../magpie-vault-src` 做一次不修改原工作树的检查。

[Validation notes / 实测说明](VALIDATION.md) · [Benchmarks / 原始基准](benchmarks/README.md)
