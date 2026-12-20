# 中华古典诗词全库 · 本地全量检索馆 & 全量离线 Android 客户端

基于开源古典文集数据库 **[chinese-poetry/chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)** 构建的**全量本地毫秒级检索与古典阅读应用**，同时提供 **桌面端本地 Web 服务** 与 **Android 全量纯离线客户端（云端自动打包 APK）**。

---

## 数据来源与上游致谢 (Upstream Attribution)

本软件所检索、推荐与展示的全部古典诗词、经史蒙学及作者小传原始 JSON 数据，均源自以下上游开源项目：

- **上游内容仓库**：[https://github.com/chinese-poetry/chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)
- **开源许可证**：[MIT License](https://github.com/chinese-poetry/chinese-poetry/blob/master/LICENSE)
- **上游维护者与贡献者**：JackeyGao 及 `chinese-poetry` 社区全体贡献者（当前验证基准提交：`b8594f8`）

> 本仓库仅包含检索建库脚本、Web 阅读器前端、Android 原生离线客户端代码与云端打包配置，不在 Git 仓库中直接重复存储数百 MB 的原始 JSON 数据；云端构建与本地初始化时均直接从上游 `chinese-poetry/chinese-poetry` 仓库拉取构建。

---

## 收录典籍规模（18 部文集 · 39 万条记录）

- **全集巨编**：《全唐诗》（5.7 万首）、《全宋诗》（25.4 万首）、《全宋词》（2.1 万首）、《元曲》、《御定全唐诗》
- **经典选本**：《唐诗三百首》、《宋词三百首》、《水墨唐诗》（含导读赏析）、《诗经》、《楚辞》、《花间集》（含详注）、《南唐二主词》（含详注）、《曹操诗集》、《纳兰性德诗集》、《幽梦影》（含清人评点）
- **经史蒙学**：《论语》、《四书五经》（大学 / 中庸 / 孟子）、《蒙学经典》（三字经、百家姓、千字文、弟子规、千家诗、古文观止、声律启蒙、文字蒙求、幼学琼林、增广贤文、朱子家训）
- **名家小传**：聚合唐宋诗人、两宋词人及五代词人共 **13,786 位** 作者作品统计与生平简介

---

## 核心功能特点

1. **开卷自动推荐（「开卷雅荐」首页）**
   每次打开或刷新应用，自动呈献一首精选古诗或宋词（本地自动记录最近 30 首推荐历史，连续刷新不重样）；支持切换「诗词皆可 / 只荐古诗 / 只荐宋词/名词」与「名篇精选 / 全库偶遇」。
2. **39 万篇毫秒级全文检索**
   采用**汉字逐字切分 + SQLite FTS5 `unicode61` 无内容索引**，彻底解决传统 `trigram` 索引无法匹配单字（如 `月`）与双字词（如 `明月`）的问题；支持单字、双字、整句及多关键词空格组合检索（如 `李白 明月`、`长安 秋风`）。
3. **繁简通搜与默认简体策略**
   建库期与检索期均通过 `opencc-js` 做繁简归一，无论输入繁体还是简体均可精准命中；数据库同时保留上游繁体原文，繁体模式直接显示原文而不再由简体二次回译；每次打开默认固定以**简体中文**加载，并支持按需切换繁体阅读。
4. **宋刻国风美学、生僻字注音与诗词雅笺导出**
   汲取《几枝》《京墨》《吟诗》等开源佳作意境，内置 **宣纸 / 竹青 / 黛蓝 / 夜读** 四套中国传统色主题与纯矢量水墨远山背景，配有二十四节气岁时栏头、宋刻四角回纹诗笺、朱红金石印章、**纯离线 9,002 生僻字声调注音（一键开关、简繁与横竖排均适配）**、**横排 / 右起左行竖排古籍模式（`writing-mode: vertical-rl`）**、字号缩放、意象飞花令速查、全文复制、纯本地收藏夹，以及离线 **高清「诗词书签雅笺」PNG 生成并直存系统相册**。
5. **Android 全量离线客户端与内置更新检查**
   使用 `Kotlin` + `WebView` + Google 官方 `androidx.sqlite:sqlite-bundled`（自带编译启用 FTS5 的原生 SQLite 引擎 + 256 MB `mmap` 只读映射），将 486.6 MB 全量检索库压缩切分为 `.gzpart` 分片打入 APK。手机首次启动自动流式解压，后续启动**零全表扫描、无遮罩首屏直出（完全断网秒开秒搜）**，并在顶栏内置**「更新」**弹窗，支持一键在线检查新版本直链下载 APK 或直接跳转 GitHub Releases 发布页。

---

## 获取与使用方式

### 方式一：下载云端打包的 Android 全量离线 APK

1. 前往本仓库顶部的 **Releases** 页面（或 **Actions → Build Full Offline Android APK** 最新构建记录底部的 `Artifacts`）。
2. 下载已签名的 `chinese-poetry-offline-full-vX.Y.Z.apk`（如 `chinese-poetry-offline-full-v1.8.0.apk`）传至安卓手机安装（支持 Android 7.0 / API 24 及以上）；后续更新只需在应用右上角点击 **「更新」** 即可在线检查直链下载新版或一键跳转 GitHub Releases。
3. 首次打开会花数秒解压约 486.6 MB 全量离线数据库至手机应用私有存储，完成后即可永久离线使用。

### 方式二：电脑本地运行 Web 版

环境要求：**Node.js 22.13+**（推荐 Node.js 24+，使用内置 `node:sqlite`）。

```bash
# 1. 安装依赖
npm install

# 2. 按 data-lock.json 固定的上游 commit 获取数据
git init raw/chinese-poetry
git -C raw/chinese-poetry remote add origin https://github.com/chinese-poetry/chinese-poetry.git
git -C raw/chinese-poetry fetch --depth 1 origin b8594f81a89752241442f2ce267d6f66f96704ee
git -C raw/chinese-poetry checkout --detach FETCH_HEAD

# 3. 构建本地 SQLite + FTS5 全文检索数据库 (data/poetry.db)
npm run build-db

# 4. 启动本地服务（Windows 下也可直接双击 start.bat）
npm start
```

浏览器打开：`http://127.0.0.1:3456`

---

## Android 发布签名与数据库升级

- **固定应用 ID 与证书**：Release 保持 `applicationId = io.github.tangfan852.poetry`，必须使用既有发布密钥库签名；CI 还会核对 APK 证书 SHA-256，证书变化会立即中止发布，确保老版本可以覆盖升级。
- **必需的 GitHub Secrets**：`ANDROID_KEYSTORE_BASE64`、`KEYSTORE_PASSWORD`、`KEY_ALIAS`、`KEY_PASSWORD`。任何一项缺失，Release 构建都会失败，不会再生成临时随机证书。
- **单一版本清单**：`version.json` 是 Node、前端、Gradle、Android 与 CI 的唯一版本来源；`npm run verify-version` 会校验版本历史、`versionCode` 严格递增及 npm 元数据同步。
- **锁定上游数据**：`data-lock.json` 固定完整上游 commit、数据库 schema、确定性内容 SHA-256、精确统计和繁简来源分布；`npm run build-db` 在构建前后自动验证，CI 也只 fetch/checkout 锁定提交。
- **内容寻址数据库**：`manifest.json` 记录 `version = 2`、数据库 SHA-256 形式的 `dataVersion`、完整上游 commit、解压后大小与分片列表。手机端先解压并校验完整哈希，再原子提交数据库与 ready 标记；升级失败会保留原有可用数据库。
- **本地复核**：执行 `npm run verify-data`、`npm run verify`、`npm run verify-bookmarks`、`npm run prepare-android && npm run verify-android`；Android JVM 单测使用 `gradle -p android :app:testReleaseUnitTest`，签名升级可设置 `CURRENT_APK`、`PREVIOUS_APK`、`ANDROID_HOME`、`JAVA_HOME` 后执行 `npm run verify-signing-upgrade`。
- **发行说明**：标签发布时由 `scripts/release-notes.mjs` 从 `CHANGELOG.md` 自动提取当前版本修改与功能说明，写入对应 GitHub Release。

---

## 开源许可

本项目代码采用 [MIT License](./LICENSE) 开源；上游古典诗词数据归属 [chinese-poetry/chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)（MIT License）。应用内「更新 → 开源许可与数据声明」可离线查看随包分发的上游数据、`opencc-js`、`opencc-data`（Apache-2.0）及第三方完整许可文本。
