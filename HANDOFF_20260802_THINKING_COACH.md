# 国际象棋项目交接：思考教练移植到网页版

日期：2026-08-02
工作目录：`E:\Codex\国际象棋`
交接人：ZCode Agent

---

## 任务概述

将 Android APK "国际象棋思考教练"（`com.brzhang.chesscoach`）的核心功能——"选子→分析→候选着→确认→AI回应→复盘"完整流程——移植到网页版（`index.html` 入口的 SPA 应用）。

网页版位于同一工作目录，与 APK 恢复产物是独立产品。APK 恢复源码在 `E:\Codex\国际象棋\国际象棋思考教练-v1.2-APK恢复源码`。

---

## 新增文件（4个，位于 `js/coach/`）

### 1. `js/coach/coach-core.js`（289行）
**核心数据模型与状态机**

- **枚举**：`TrainingMode`（GUIDED/FREE）、`MoveQuality`（BEST/GOOD/INACCURACY/MISTAKE/BLUNDER）、`TacticalTag`（10种）、`CoachUiState`（11个状态）、`AnalysisTab`
- **数据对象**：`PieceAnalysis`、`PieceMoveScore`、`GlobalBestMove`、`CandidateAnalysis`、`CandidateSummary`、`AnalysisVariation`、`AnalysisMove`、`ReviewMoveScore`、`CoachGameState`
- **质量阈值**：`DEFAULT_THRESHOLDS`（best=30, good=80, inaccuracy=180, mistake=350）
- **关键函数**：`classifyMove()`、`computeScoreLoss()`、`scoreFromWhite()`、`buildSummaryTitle()`、`pieceChineseName()`
- **状态机辅助**：`ANALYZABLE_STATES`、`CANDIDATE_SELECTABLE_STATES`、`CONFIRMABLE_STATES`
- **数据工厂**：`createPieceMoveScore()`、`createCandidateAnalysis()` 等
- **全局变量**：`window.CoachCore`

### 2. `js/coach/coach-analysis.js`（720行）
**分析引擎 — 移植自 APK 的 domain/analysis/ 包**

| 模块 | 对应 APK 源文件 | 功能 |
|------|----------------|------|
| 质量分类 | `QualityKt.java` | `classifyMove()`、`computeScoreLoss()`、`scoreFromWhite()`、`mateToWhiteScore()` |
| 战术标签 | `TacticalTagsKt.java` | `tagMove()` 检测10种标签、`detectLosePiece()`、棋子价值表 |
| 棋子分析 | `AnalyzePieceKt.java` | `analyzePieceMoves()` — 多PV引擎分析 + 失分排序 + 推理文本 |
| 候选着法 | `AnalyzeCandidateKt.java` | `analyzeCandidateMove()` — 两次引擎分析 + 变化分支 + 风险标签 |
| 复盘分析 | 《GameViewModel》 | `reviewGame()` — 逐着分析 + 质量统计 + 总结报告 |

**辅助工具**：
- `isSquareAttacked(fen, square, byColor)` — 通过 chess.js 模拟走法检测攻击
- `applyMove(fen, uci)` — 执行走法返回新FEN
- `getLegalMoves(fen, fromSquare)` — 获取合法走法列表
- `evaluateOutcome(fen)` — 检测将杀/逼和/和棋

**全局变量**：`window.CoachAnalysis`

### 3. `js/coach/coach-ui.js`（269行）
**UI 组件 — 分析面板渲染**

- **质量颜色编码**：BEST=绿#16a34a, GOOD=蓝#2563eb, INACCURACY=黄#eab308, MISTAKE=橙#f97316, BLUNDER=红#dc2626
- **渲染函数**：
  - `renderPieceAnalysis()` — 棋子分析结果（推理文本、最佳走法、所有走法列表、全局最佳）
  - `renderCandidateAnalysis()` — 候选着法分析（质量摘要、风险标签、变化分支）
  - `renderReviewMoves()` — 复盘结果（走法列表带质量颜色、总结报告）
  - `renderStateIndicator()` — 状态指示器（11种状态图标）
  - `renderLecture()` — AI 讲解文本
  - `renderEmpty()` / `renderLoading()` — 空状态/加载状态

**全局变量**：`window.CoachUI`

### 4. `js/coach/coach-llm.js`（393行）
**多模型 LLM 讲解**

- **支持提供商**：
  - DeepSeek（OpenAI 兼容格式，默认 `https://api.deepseek.com/v1/chat/completions`）
  - OpenAI（`gpt-4o-mini`）
  - Gemini（`gemini-2.0-flash`，SSE 流式）
  - Anthropic（`claude-3-haiku`，消息流式）
  - 自定义（任意 OpenAI 兼容端点）
- **配置管理**：通过 `localStorage` 持久化（`chess_coach_llm`），设置面板中可配置
- **流式输出**：`explainMove()` 和 `explainCandidate()` 支持 `onDelta` 回调逐步显示
- **回退方案**：无 API Key 时使用模板文本（"走「X」Y，损失Z分"）
- **系统提示词**：中文国际象棋教练，面向业余爱好者，150-250字，2-3个要点

**全局变量**：`window.CoachLLM`

---

## 修改文件（5个）

### 1. `js/engine/stockfish-engine.js`（+98/-7行）
**新增多PV分析支持**

- `analyzeMultiPv(fen, options, callback)` — 设置 `MultiPV N`，发送 `position fen` + `go depth/movetime`，收集所有 `info multipv` 行，返回 `{lines: [{multipv, depth, scoreCp, scoreMate, pv[]}]}`
- `resetMultiPv()` — 重置 `MultiPV` 为 1，恢复单步模式
- `handleLine()` 中新增多PV行收集逻辑（`info ... multipv N ... pv ...`）
- `bestmove` 处理中增加多PV回调结束逻辑

### 2. `js/chess/board.js`（+15行）
**教练模式交互支持**

- `onCellClick(square)` 中：当 `options.onSelect` 已定义时，不自动执行走子（`tryMove`），由外部流程（教练模式）接管
- 点击合法目标时保持选中状态（不清除选择）
- 点击同色其它棋子时切换选择

### 3. `js/views/practice.js`（+776行）
**新增"思考教练"模式**

- **入口卡片**：第三个入口 🧠 思考教练（选子分析 · 候选着评估 · 复盘）
- **设置面板**：训练模式（引导/自由）、引擎选择（Stockfish/Minimax）、等级（1-8级）、执棋颜色、LLM配置（折叠）
- **完整工作流**：
  - `renderCoach(container)` — 主渲染函数
  - `startCoachGame()` — 初始化游戏、棋盘、状态机、定时器
  - `onCoachPieceSelect()` — 选子回调 → 启动引擎分析 → 显示质量评分
  - `onCoachCandidateClick()` — 候选走法点击 → 引擎分析 → 显示变化分支
  - `onCoachConfirm()` — 确认走法 → 执行走子 → 触发AI回应
  - `doCoachAiMove()` — AI走子（Stockfish → Minimax 降级）
  - `doCoachReview()` — 复盘分析（逐着引擎分析 + 总结）
  - `triggerCoachLecture()` — 触发AI讲解（流式输出）
  - `updateCoachSidePanel()` — 更新分析面板
  - `updateCoachStatus()` — 更新状态栏
  - `endCoachGame()` — 游戏结束处理
- **状态机**：`INITIALIZING → USER_TURN_IDLE → clickPiece → ANALYZING_PIECE → PIECE_SELECTED → selectCandidate → ANALYZING_CANDIDATE → CANDIDATE_PREVIEW → confirmMove → WAITING_AI → USER_TURN_IDLE（循环）→ GAME_OVER → REVIEW`
- **历史记录**：`coachState.moveHistory` 用于复盘分析

### 4. `index.html`（+4行）
**加载教练脚本**

```
<script src="js/coach/coach-core.js"></script>
<script src="js/coach/coach-analysis.js"></script>
<script src="js/coach/coach-ui.js"></script>
<script src="js/coach/coach-llm.js"></script>
```

放置于 `practice.js` 之后、`puzzle.js` 之前。

### 5. `css/style.css`（+161行）
**教练面板样式**

- 质量徽章 `.coach-badge` — 5种质量颜色
- 战术标签 `.coach-tag` — 10种标签颜色
- 分析面板区域（推理文本、最佳走法、走法列表、全局最佳）
- 候选着法分析（摘要标题、风险标签、变化分支卡片）
- 复盘面板（走法列表带质量颜色条、总结报告）
- 状态指示器
- AI 讲解区域
- 加载动画（旋转圆圈）
- 候选走法按钮
- 移动端适配

---

## 架构设计

### 数据流

```
用户点击棋子 → board.onSelect() → onCoachPieceSelect()
  → CoachAnalysis.analyzePieceMoves(engine, fen, square)
    → engine.analyzeMultiPv() → 收集多PV结果
    → 构建 PieceAnalysis（质量分类 + 战术标签 + 推理文本）
  → updateCoachSidePanel() → CoachUI.renderPieceAnalysis()
  → 用户点击候选走法按钮 → onCoachCandidateClick()
    → CoachAnalysis.analyzeCandidateMove(engine, fen, uci)
      → 两次引擎分析（走法前 + 走法后）
      → 构建 CandidateAnalysis（变化分支 + 风险标签）
    → updateCoachSidePanel() → CoachUI.renderCandidateAnalysis()
    → 用户点击确认 → onCoachConfirm()
      → game.move() + boardApi.externalMove()
      → doCoachAiMove() → AI回应
```

### 状态机

```
USER_TURN_IDLE
  → clickPiece → ANALYZING_PIECE → PIECE_SELECTED
    → selectCandidate → ANALYZING_CANDIDATE → CANDIDATE_PREVIEW
      → browseVariation → BROWSING_VARIATION
      → confirmMove → COMMITTING_USER_MOVE → WAITING_AI
        → AI回应 → USER_TURN_IDLE（循环）
    → clickDifferentPiece → ANALYZING_PIECE（重新分析）
  → GAME_OVER → REVIEW（复盘）
```

---

## 已知问题与风险

1. **浏览器兼容性**：`window.CoachCore` 等全局变量在 ZCode IAB 浏览器中无法被 `evaluate()` 读取，但在真实浏览器中应正常工作。所有 JS 文件已通过 `node --check` 语法验证。
2. **Stockfish 多PV性能**：分析深度14 + 多PV 20 在移动端可能较慢（约 2-3 秒）。可通过 `CoachCore.DEFAULT_CONFIG` 调整 `analysisDepth` 和 `moveTimeMs`。
3. **战术标签精度**：`tagMove()` 中的 `MATE_THREAT` 检测使用简化的走法模拟，可能不如 APK 的原生实现精确。`isSquareAttacked()` 通过遍历所有走法实现，性能开销较大（每步 O(n)）。
4. **复盘分析时间**：`reviewGame()` 逐着调用引擎分析，每步约 1.5 秒。20 步对局约需 30 秒。可通过 `options.depth` 调整深度。
5. **LLM 讲解 CORS**：浏览器端调用外部 API 可能受 CORS 限制。部分 API（如 Gemini）可能需要代理或设置 CORS 头。

---

## 后续建议

1. **在真实浏览器中测试**：使用 `python serve.py` 启动后，在 Chrome/Edge 中打开 `http://localhost:8765` → 练习 → 思考教练，验证完整流程。
2. **优化性能**：考虑在移动端降低分析深度（depth=10），或减少 `multiPv` 值。
3. **添加游戏记录持久化**：目前 `coachState.moveHistory` 只保存在内存中，可接入 `Storage.js` 实现 localStorage 持久化。
4. **完善复盘 UI**：点击复盘走法可跳转到对应局面，在棋盘上显示。
5. **添加变化预览功能**：在棋盘上显示候选走法的紫色箭头，预览对手应对后的局面。
6. **i18n 完整化**：当前教练模式文案使用硬编码中英文，可迁移到 `i18n.js` 的字典系统。
