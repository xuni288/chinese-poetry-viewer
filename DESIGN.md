# DESIGN.md — 中华古典诗词全库 双端分离设计规范

参考 [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) 格式编写，并遵循 `ui-ux-pro-max` 的极简瑞士/宣纸编辑排版、WCAG AA 对比度与 `prefers-reduced-motion` 无障碍准则。本项目明确拆分 **桌面网页版** 与 **移动端** 两套视觉语言，共用同一套数据层、检索逻辑与核心交互，互不串味。

<p align="center">
  <img src="./docs/assets/palette-strip.svg" alt="四套中国传统色主题令牌" width="100%" />
</p>

---

## 1. 双端分流规则

| 端 | 标识 | 触发条件 | 样式入口 | 设计定位 |
| :--- | :--- | :--- | :--- | :--- |
| **桌面网页版 (Desktop Web)** | `html[data-ui="desktop"]` | 非 Android 宿主且视口宽度 `>= 960px` | `public/styles.css` + `public/styles-desktop.css` | **Anthropic 三栏典藏结构 × Claude 暖宣陶赤配色 × 朱砂方印点睛** |
| **移动端 (Mobile / Android)** | `html[data-ui="mobile"]` | Android APK (`window.AndroidBridge`) 或视口 `< 960px` | `public/styles.css` | **掌上宋刻诗笺**（折角版框、远山水墨、右上「雅设」浮层、单栏竖滑） |

---

## 2. 桌面网页版视觉体系 (`html[data-ui="desktop"]`)

### 2.1 气氛与哲学
- **去卡片化、无框典藏感**：去掉手机版厚重圆角外框、折角线与重阴影，改用**极细发丝分隔线（hairline）**、**大面积留白**与**扁平暖纸分层**呈现“数字古籍阅览室”质感。
- **单一阅读焦点**：诗词正文是绝对视觉主角，检索与目录在左侧安静就位，作者小传、注释与同作者佳作常驻右侧边栏（默认展开，减少反复弹窗）。
- **单行顶栏**：桌面顶栏固定为单行 `60px`，严禁在 `1024px–1440px` 折成两行。

### 2.2 色彩令牌（保留四套中国传统色主题）

| 主题 | 画布 `--bg` | 分层表面 `--bg-solid` | 燕麦/次层 `--bg-subtle` | 发丝线 `--desk-hairline` | 墨色正文 `--text` | 强调色 `--accent` | 朱砂方印 `--seal-red` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **宣纸（默认）** | `#faf9f5` | `#f5f4ed` | `#e8e6dc` | `#dedcd1` | `#141413` | `#a9583e`（陶赤，AA） | `#b02e2c` |
| **竹青** | `#f3f7f4` | `#ebf1ed` | `#dce6df` | `#cedad2` | `#17261e` | `#2b684e` | `#a93532` |
| **黛蓝** | `#f3f6fa` | `#ebf0f6` | `#dde5ee` | `#ced8e4` | `#1a2533` | `#2e5279` | `#ad3434` |
| **夜读** | `#181715` | `#211f1c` | `#2b2824` | `#36332e` | `#ece7de` | `#d88164`（深色暖陶，AA） | `#e06c5c` |

- 所有文字与强调按钮前景均通过 WCAG AA（`>= 4.5:1`）。
- 桌面端弱化底纹与背景山水（`.ink-landscape` 透明度降为极淡 `0.28`，避免干扰无框排版阅读）。

### 2.3 字体与层级
- **诗词标题与正文**：`"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif`（强调人文书卷感）。
- **导航、工具栏、筛选、统计与标签**：`system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`（与衬线正文形成清晰“双声部”编辑层级）。
- 推荐页大标题：`clamp(1.75rem, 2.5vw, 2.35rem)`，`letter-spacing: 0.06em`；正文：`1.28rem`，`line-height: 2.25`（开启注音时 `2.55`）。

### 2.4 三栏栅格布局
- **开卷雅荐 (`#view-recommend`)**：`236px`（左：快速检索与控制栏）| `minmax(0, 1fr)`（中：无框暖宣正文展台）| `296px`（右：常驻学术注疏边栏，默认展开）。
- **典籍检索 (`#view-search`)**：`232px`（左：发丝线典籍索引）| `minmax(0, 1fr)`（中：极简清单式检索结果行）| `minmax(360px, 430px)`（右：常驻精读预览栏，点击列表即读、免反复弹窗）。
- **名家小传 / 词牌雅集 / 我的收藏**：宽屏平铺极简发丝线卡片，零重阴影与玻璃模糊。

### 2.5 Do's and Don'ts
- **Do**：用发丝线和色阶差区分区域；保持大留白与单行顶栏；朱砂方印仅用于品牌与作者落款点睛。
- **Don't**：在桌面端复用手机的厚圆角折角外框；不要在 `>= 960px` 对搜索列表使用重阴影玻璃卡；不要修改 `html[data-ui="mobile"]` 样式。

---

## 3. 移动端视觉体系 (`html[data-ui="mobile"]`)

完整保留 `v1.8.1` 掌上古风诗笺体验：
- 宋刻四角回纹诗笺舞台（双层浮纸阴影）
- 随四套主题流转的远山水墨底景
- 右上角「雅设」设置浮层（触控热区 `>= 40px`）
- 推荐页底部「3 等宽主按钮 + 2 居中文字链」
- 附注栏默认折叠、点击诗卡弹出沉浸精读弹窗
