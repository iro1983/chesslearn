# 国际象棋互动教学系统 ♞

一个**完全离线、无需服务器**的国际象棋学习系统，覆盖经典开局、互动教学、对局训练。

## 🚀 快速开始

### 方式一：用 serve.py 启动（推荐，支持 Stockfish AI）
**对局训练要用 Stockfish（ELO 800-3150 精确调级），必须用此方式：**

```bash
python serve.py
```
然后浏览器访问 `http://localhost:8765`

为什么需要这样？Stockfish 引擎需要浏览器 `SharedArrayBuffer`（多线程），出于安全要求浏览器必须收到 `Cross-Origin-Opener-Policy` 和 `Cross-Origin-Embedder-Policy` 响应头才启用它。`serve.py` 会发送这些头，普通双击 / `python -m http.server` 都不会。

### 方式二：双击直接打开（基础功能可用）
直接双击 `index.html` 也能用：学习路径、微课、自由探索全部正常。
- ⚠️ 但 **对局训练的 Stockfish AI 会降级为内置轻量 AI**（因为 file:// 不支持 Worker/SharedArrayBuffer）

### 方式二：本地预览（可选，开发调试用）
如果想体验 PWA 离线功能（Service Worker 在 `file://` 下不生效），启动本地服务：
```bash
# 在项目目录下
python -m http.server 8080
# 然后浏览器访问 http://localhost:8080
```

## 📚 功能模块

### 1. 经典开局库（6 大主流开局）
- 意大利开局 / 西班牙开局（路易洛佩兹）/ 西西里防御 / 法兰西防御 / 后翼弃兵 / 王翼弃兵
- 每个开局含：ECO 编号、战略思想、主线着法、关键变着
- **分步演示**：逐步播放着法，每步配中英讲解，支持上一步/下一步/自动播放

### 2. 互动教学（4 种模式）
- **分步演示**：逐步学习开局走法与思路
- **练习测验**：自动出题，走子答题，判对错给讲解，记录成绩
- **自由探索**：随意走子，实时识别当前属于哪个开局/变着，偏离理论时提示
- **对局复盘**：与 AI 下完后逐步回放，标注符合/偏离开局理论，计算开局符合度

### 3. 对局训练
- 人机对弈，可选执白/执黑
- 3 档 AI 难度：入门（含失误）/ 进阶 / 挑战
- 计时器、走棋记录、悔棋、认输，对局结束自动进入复盘

### 4. 学习进度
- 已学开局标记、测验成绩、对局历史
- 全部本地存储（localStorage），无需账号

### 5. 中英双语
顶部右侧 `EN / 中` 按钮一键切换。

## 🎨 设计
温暖亲和风：暖白底色、温暖木色棋盘格、圆润边角、柔和阴影。棋子为内嵌 SVG 矢量图（经典 Staunton 造型），零图片资源依赖。

## 🛠 技术栈
- **规则引擎**：[chess.js](https://github.com/jhlywa/chess.js) v0.13.4（MIT，已本地化）
- **棋盘**：自绘 SVG + 原生 JS（无框架依赖）
- **AI**：Minimax + Alpha-Beta 剪枝（自实现，3 档难度）
- **存储**：localStorage
- **离线**：PWA（manifest.json + Service Worker）

## 📦 文件结构
```
国际象棋/
├── index.html          # 入口（双击即运行）
├── manifest.json       # PWA 清单
├── sw.js               # Service Worker（离线缓存）
├── README.md           # 本文件
├── css/                # 样式
├── lib/chess.js        # 规则引擎（本地副本）
└── js/
    ├── chess/          # 棋子 + 棋盘
    ├── engine/         # AI 引擎
    ├── openings/       # 开局数据库 + 识别
    ├── modes/          # 5 种教学模式
    └── ...             # 主控、双语、存储
```

## 📱 打包成 APK / EXE（第二阶段）

本系统架构已为打包预留，第二阶段可输出为原生安装包。

### 打包成 APK（安卓）
**方案 A：PWABuilder 在线转换（免配置，推荐）**
1. 把整个项目文件夹部署到任意静态托管（GitHub Pages / Netlify / Vercel，免费）
2. 访问 https://www.pwabuilder.com ，输入你的网址
3. 点 "Generate Package" → 选 Android → 下载 APK
4. 无需配置 Android SDK，全程浏览器操作

**方案 B：Capacitor 本地打包（需配置）**
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "国际象棋" com.chess.tutor --web-dir=.
npx cap add android
npx cap sync
npx cap open android   # 在 Android Studio 中点 Run 生成 APK
```
需要：Node.js + Android Studio + Java JDK

### 打包成 EXE（Windows）
**Electron 本地打包**
1. 安装 Node.js（https://nodejs.org ，约 5 分钟）
2. 在项目目录新建 `electron-main.js`：
```js
const { app, BrowserWindow } = require('electron');
app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 1200, height: 800, title: '国际象棋教学' });
  win.loadFile('index.html');
});
```
3. 打包：
```bash
npm init -y
npm install --save-dev electron electron-builder
# package.json 中配置 build 字段后：
npx electron-builder --win
```
生成 `dist/国际象棋教学 Setup x.x.x.exe`

## ⚠️ 已知限制（诚实声明）
- **AI 强度**：内置 Minimax（深度 1-3）足以陪练中级棋手，但不及 Stockfish 世界冠军级。如需更强对手，第二阶段可集成 stockfish.js（免费开源）。
- **开局库深度**：精选主线 + 主要变着，深度不及 ChessBase 等商业软件，但覆盖学习需求。
- **不含功能**：在线对战、用户账号、云同步（需后端，超出范围）。

## 📄 许可证
- 本项目代码：自由使用
- chess.js：MIT License（Copyright Jeff Hlywa）
- 棋子 SVG 造型：基于 Lichess cburnett（GPL）
