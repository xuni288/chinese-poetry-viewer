<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/hero-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/hero-light.svg" />
  <img alt="中华古典诗词全库" src="./docs/assets/hero-light.svg" width="100%" />
</picture>

<br />
<br />

[![Release](https://img.shields.io/github/v/release/xuni288/chinese-poetry-viewer?style=flat-square&color=a9583e&label=Release)](https://github.com/xuni288/chinese-poetry-viewer/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-5e5d59?style=flat-square)](./LICENSE)
[![Android](https://img.shields.io/badge/Android-7.0%2B%20(Offline)-2b684e?style=flat-square)](https://github.com/xuni288/chinese-poetry-viewer/releases/latest)
[![Node.js](https://img.shields.io/badge/Node.js-22.13%2B-141413?style=flat-square)](https://nodejs.org/)
[![Corpus](https://img.shields.io/badge/Poems-389%2C696-2e5279?style=flat-square)](https://github.com/chinese-poetry/chinese-poetry)
[![Upstream](https://img.shields.io/badge/Data-chinese--poetry-6c6a64?style=flat-square)](https://github.com/chinese-poetry/chinese-poetry)

<p>
  <a href="#界面预览">界面预览</a> &nbsp;·&nbsp;
  <a href="#双端设计体系">双端设计体系</a> &nbsp;·&nbsp;
  <a href="#核心特性">核心特性</a> &nbsp;·&nbsp;
  <a href="#收录典籍">收录典籍</a> &nbsp;·&nbsp;
  <a href="#快速开始">快速开始</a> &nbsp;·&nbsp;
  <a href="#工程与发布">工程与发布</a> &nbsp;·&nbsp;
  <a href="./CHANGELOG.md">更新日志</a>
</p>

</div>

---

**中华古典诗词全库**是基于开源语料库 **[chinese-poetry/chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)** 构建的全量本地检索与古典阅读应用，同时提供：

- **桌面网页版（Web Editorial Edition）**：采用无框暖宣纸三栏典藏布局——左侧目录与筛选、中间开阔正文、右侧常驻学术注疏与实时精读预览。
- **Android 全量纯离线客户端**：内嵌 486.6 MB SQLite + FTS5 检索库（压缩分片约 164.4 MB），**无需联网、首屏直出、毫秒级检索**，并保留掌上宋刻诗笺手感。

---

## 界面预览

> 桌面端与移动端共用同一套数据层与业务逻辑，视觉层完全分离（详见 [`DESIGN.md`](./DESIGN.md)）。

### 桌面网页版 · 三栏典藏阅览室 (`>= 960px`)

<table>
  <tr>
    <th width="50%">开卷雅荐 · 宣纸暖象牙（默认）</th>
    <th width="50%">典籍检索 · 夜读深炭（三栏对照）</th>
  </tr>
  <tr>
    <td><img src="./docs/assets/desktop-recommend-paper.png" alt="桌面端开卷雅荐宣纸主题" width="100%" /></td>
    <td><img src="./docs/assets/desktop-search-ink.png" alt="桌面端典籍检索夜读主题" width="100%" /></td>
  </tr>
  <tr>
    <td><sub>无框暖宣正文 · 自动展开作者注疏边栏 · 2×2 朱砂方印 · 生僻字拼音注音</sub></td>
    <td><sub>左侧发丝线筛选树 · 中间扁平结果列表 · 右侧常驻精读预览栏（免反复弹窗）</sub></td>
  </tr>
</table>

### 移动端 / Android APK · 掌上宋刻诗笺 (`< 960px`)

<table>
  <tr>
    <th width="50%">开卷雅荐 · 宣纸主题</th>
    <th width="50%">开卷雅荐 · 夜读主题</th>
  </tr>
  <tr>
    <td align="center"><img src="./docs/assets/mobile-recommend-paper.png" alt="移动端开卷雅荐宣纸主题" width="76%" /></td>
    <td align="center"><img src="./docs/assets/mobile-recommend-ink.png" alt="移动端开卷雅荐夜读主题" width="76%" /></td>
  </tr>
  <tr>
    <td align="center"><sub>宋刻四角回纹版框 · 双层浮纸阴影 · 右上「雅设」设置浮层</sub></td>
    <td align="center"><sub>WCAG AA 深色对比度调校 · 远山水墨底景 · 三等宽主操作按钮</sub></td>
  </tr>
</table>

---

## 双端设计体系

设计规范参考 [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) 与 `ui-ux-pro-max` 编辑排版/无障碍准则，沉淀在仓库根目录的 **[`DESIGN.md`](./DESIGN.md)** 中。

<p align="center">
  <img src="./docs/assets/palette-strip.svg" alt="四套中国传统色主题令牌" width="100%" />
</p>

| 维度 | 桌面网页版 (`html[data-ui="desktop"]`) | 移动端 / Android (`html[data-ui="mobile"]`) |
| :--- | :--- | :--- |
| **触发条件** | 非 Android 宿主且视口宽度 `>= 960px` | Android APK 或视口宽度 `< 960px` |
| **样式入口** | `styles.css` + [`styles-desktop.css`](./public/styles-desktop.css) | [`styles.css`](./public/styles.css) |
| **设计语言** | Anthropic 三栏典藏结构 × Claude 暖宣陶赤配色 | 宋刻折角诗笺 × 远山水墨剪影 |
| **导航与控制** | 单行 `60px` 顶栏 + 左侧固定筛选/控制栏 | 顶部紧凑导航 + 右上角「雅设」浮层面板 |
| **检索阅读** | 左筛 · 中列 · 右常驻预览栏（免弹窗切换） | 单栏结果流 + 点击打开沉浸精读弹窗 |
| **共同基因** | 四套中国传统色、2×2 朱砂作者方印、`9,002` 生僻字注音、横竖排古籍模式、三款雅笺导出 |

---

## 核心特性

| 能力 | 说明 |
| :--- | :--- |
| **毫秒级全文检索** | 基于汉字逐字切分 + SQLite FTS5 `unicode61` 无内容索引，完整支持单字（`月`）、双字（`明月`）、整句及多词空格组合检索（`李白 明月`）。 |
| **繁体原文保真 + 默认简体** | `opencc-js` 构建期/检索期繁简归一；数据库保留 **358,416 条**繁体原文副本，繁体模式直出原文不再二次回译，默认简体打开。 |
| **开卷雅荐** | 自动记录最近 30 首推荐历史，连续刷新不重样；支持「诗词皆可 / 只荐古诗 / 只荐宋词」与「名篇精选 / 全库偶遇」。 |
| **纯离线生僻字注音** | 随包内嵌 37.8 KB 离线字典，覆盖 **9,002 个**古诗词生僻字带声调拼音（`<ruby>`），横排居上、竖排居右，划词复制不夹带拼音。 |
| **横竖排与三款诗词雅笺** | 原生 `writing-mode: vertical-rl` 古籍竖排；内置 **远山笺 / 竖排古卷 / 素简书签** 三款高清 PNG 雅笺导出，自动加盖作者 2×2 朱砂方印。 |
| **本地收藏与数据安全** | 仅存作品 ID（繁简切换实时跟随），支持写入失败回滚、4 秒二次确认清空及 JSON 备份导出 / 合并导入。 |
| **Android 纯离线引擎** | `Kotlin` + `WebView` + `androidx.sqlite:sqlite-bundled`（自带启用 FTS5 的 SQLite + 256 MB `mmap`），内置 GitHub 更新检查弹窗。 |

---

## 收录典籍

| 类别 | 包含典籍 | 规模 |
| :--- | :--- | :--- |
| **全集巨编** | 《全唐诗》《全宋诗》《全宋词》《元曲》《御定全唐诗》 | 主库 **345,771** 篇（含别本共 **389,696** 条） |
| **经典选本** | 《唐诗三百首》《宋词三百首》《水墨唐诗》《诗经》《楚辞》《花间集》《南唐二主词》《曹操诗集》《纳兰性德》《幽梦影》 | 含详注、导读与清人评点 |
| **经史蒙学** | 《论语》《四书五经》（大学 / 中庸 / 孟子）《蒙学经典》（三字经、百家姓、千字文、古文观止、声律启蒙等 11 种） | 全文检索与横竖排阅读 |
| **名家小传** | 唐宋诗人、两宋词人及五代词人作品统计与生平简介 | **13,786** 位作者 |

---

## 快速开始

### 方式一：Android 全量纯离线版（推荐手机端）

1. 前往 **[Releases 发布页](https://github.com/xuni288/chinese-poetry-viewer/releases/latest)** 下载最新签名安装包：`chinese-poetry-offline-full-v1.8.1.apk`（支持 Android 7.0 / API 24 及以上）。
2. 安装后首次打开会流式解压约 486.6 MB 全量检索库至应用私有目录，完成后永久断网秒开秒搜。
3. 后续更新直接在应用内点击 **「更新」** 即可在线对比新版并跳转下载（原正式证书签名，支持直接覆盖升级）。

### 方式二：电脑本地运行 Web 版

环境要求：**Node.js 22.13+**（推荐 Node.js 24+，使用内置 `node:sqlite`）。

```bash
# 1. 安装依赖
npm install

# 2. 按 data-lock.json 固定的上游 commit 拉取原始语料
git init raw/chinese-poetry
git -C raw/chinese-poetry remote add origin https://github.com/chinese-poetry/chinese-poetry.git
git -C raw/chinese-poetry fetch --depth 1 origin b8594f81a89752241442f2ce267d6f66f96704ee
git -C raw/chinese-poetry checkout --detach FETCH_HEAD

# 3. 构建本地 SQLite + FTS5 全文检索数据库 (data/poetry.db)
npm run build-db

# 4. 启动本地服务（Windows 可直接双击 start.bat，端口就绪后自动拉起浏览器）
npm start
```

默认访问地址：`http://127.0.0.1:3456`

---

## 工程与发布

<details>
<summary>展开查看签名保障、可复现构建与本地验证命令</summary>

- **单一版本清单 (`version.json`)**：Node、前端、Gradle、Android 与 CI 均读取同一份版本来源，`npm run verify-version` 强制校验 `versionCode` 严格递增。
- **锁定上游数据 (`data-lock.json`)**：固定上游完整 commit `b8594f81a89752241442f2ce267d6f66f96704ee`、schema、确定性内容 SHA-256 及繁简分布。
- **内容寻址原子升级 (`manifest.json v2`)**：Android 安装器解压全程计算 SHA-256，校验通过后才原子切换数据库与 ready 标记；升级失败自动保留旧版可用库。
- **强制正式签名与覆盖升级校验**：Release 保持 `applicationId = io.github.tangfan852.poetry`，CI 缺失签名 Secret 或证书 SHA-256 变更会立即中止发布。
- **常用本地验证命令**：
  ```bash
  npm run verify-data            # 校验锁定语料与确定性内容哈希
  npm run verify                 # 回归检索、推荐、繁简与许可资产
  npm run verify-bookmarks       # 校验本地收藏、回滚与备份导入导出
  npm run verify-version         # 校验版本单源与单调递增
  npm run prepare-android && npm run verify-android
  gradle -p android :app:testReleaseUnitTest
  ```
- **发行说明自动化**：打 `v*` 标签后由 `scripts/release-notes.mjs` 从 [`CHANGELOG.md`](./CHANGELOG.md) 自动提取说明并写入 GitHub Release。

</details>

---

## 上游数据致谢与开源许可

本软件所检索、推荐与展示的全部古典诗词、经史蒙学及作者小传原始 JSON 数据，均源自以下上游开源项目：

- **上游内容仓库**：[https://github.com/chinese-poetry/chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)
- **开源许可证**：[MIT License](https://github.com/chinese-poetry/chinese-poetry/blob/master/LICENSE)
- **基准数据快照**：commit `b8594f81a89752241442f2ce267d6f66f96704ee`（由 JackeyGao 及 `chinese-poetry` 社区维护）

> 本仓库仅包含建库脚本、Web 前端、Android 原生客户端代码与 CI 构建配置，不在 Git 中直接存储数百 MB 原始语料。项目代码采用 **[MIT License](./LICENSE)** 开源；应用内「更新 → 开源许可与数据声明」可离线查看上游数据、`opencc-js`、`opencc-data`（Apache-2.0）及第三方完整许可文本。

<div align="center">
  <br />
  <sub><a href="#top">↑ 返回顶部</a> &nbsp;·&nbsp; <a href="./DESIGN.md">设计规范</a> &nbsp;·&nbsp; <a href="./CHANGELOG.md">版本历史</a> &nbsp;·&nbsp; <a href="https://github.com/xuni288/chinese-poetry-viewer/releases">下载安装包</a></sub>
</div>
