import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCurrentRelease } from './version.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const requestedTag = process.env.VERSION_TAG || `v${getCurrentRelease().version}`;
const version = requestedTag.replace(/^v/, '');
const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const lines = changelog.split(/\r?\n/);
const start = lines.findIndex((line) => line.startsWith(`## [v${version}]`));
if (start < 0) throw new Error(`CHANGELOG section not found for ${requestedTag}`);
let end = start + 1;
while (end < lines.length && !lines[end].startsWith('## [')) end += 1;
const heading = lines[start].replace(/^## /, '');
const match = heading.match(/^\[([^\]]+)\] - (\d{4}-\d{2}-\d{2}) — (.*)$/);
if (!match) throw new Error(`Invalid CHANGELOG heading: ${heading}`);

const sectionBody = lines.slice(start + 1, end).join('\n').trim().replace(/\n*---\s*$/, '');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'android', 'app', 'src', 'main', 'assets', 'db', 'manifest.json'), 'utf8'));
const totalMb = (manifest.totalBytes / 1024 / 1024).toFixed(1);
const compressedMb = (manifest.compressedBytes / 1024 / 1024).toFixed(1);

console.log(`### 中华古典诗词全库 · 全量纯离线 Android 安装包

- **安装包文件**：\`chinese-poetry-offline-full-${requestedTag}.apk\`（使用既有正式证书签名，可直接覆盖安装）
- **全量离线数据库**：内置 **345,771 篇**去重主库作品（含选本/别本共 **389,696 条**）、**18 部古典文集**、**13,786 位作者小传**；首次打开流式解压约 ${totalMb} MB 全文检索库（APK 内压缩约 ${compressedMb} MB），后续启动零扫描首屏直出，全程断网可用。
- **核心特性**：自动推荐、毫秒级 FTS5 检索、繁简通搜、四套中国传统色主题、纯离线生僻字注音、横竖排古籍模式、诗词雅笺导出、本地收藏与 JSON 备份导入导出。
- **升级与许可保障**：离线数据库按内容 SHA-256 校验并原子升级；应用内「更新 → 开源许可与数据声明」可查看全部随包第三方许可文本。

---
## 本版本修改与功能说明

**版本：${match[1]}**  
**日期：${match[2]}**  
**主题：${match[3]}**

${sectionBody}

---
#### 上游数据来源致谢 (Upstream Dataset Attribution)
本软件包内置的全部古典诗词与典籍原始数据均构建自开源仓库 **[chinese-poetry/chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)**（MIT 许可证，上游数据快照 commit: \`${manifest.upstreamCommit}\`）。`);
