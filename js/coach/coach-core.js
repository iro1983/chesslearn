/**
 * 思考教练 · 核心数据模型与状态机
 *
 * 完整复现 APK 的 GUIDED 训练流程：
 *   INITIALIZING → USER_TURN_IDLE → clickPiece → ANALYZING_PIECE → PIECE_SELECTED
 *   → selectCandidate → ANALYZING_CANDIDATE → CANDIDATE_PREVIEW
 *   → confirmMove → WAITING_AI → AI回应 → USER_TURN_IDLE（循环）
 *   → GAME_OVER → REVIEW（复盘）
 */
window.CoachCore = (function () {

  // ======== 枚举 ========

  /** 训练模式 */
  var TrainingMode = { GUIDED: 'GUIDED', FREE: 'FREE' };

  /** 走法质量 */
  var MoveQuality = {
    BEST: 'BEST',
    GOOD: 'GOOD',
    INACCURACY: 'INACCURACY',
    MISTAKE: 'MISTAKE',
    BLUNDER: 'BLUNDER'
  };

  /** 质量中文标签 */
  var QUALITY_LABELS = {};
  QUALITY_LABELS[MoveQuality.BEST] = '最佳';
  QUALITY_LABELS[MoveQuality.GOOD] = '良好';
  QUALITY_LABELS[MoveQuality.INACCURACY] = '可疑';
  QUALITY_LABELS[MoveQuality.MISTAKE] = '失误';
  QUALITY_LABELS[MoveQuality.BLUNDER] = '严重失误';

  /** 质量中文描述 */
  var QUALITY_DESCRIPTIONS = {};
  QUALITY_DESCRIPTIONS[MoveQuality.BEST] = '这是当前最有力的选择。';
  QUALITY_DESCRIPTIONS[MoveQuality.GOOD] = '这步棋保持了当前局面。';
  QUALITY_DESCRIPTIONS[MoveQuality.INACCURACY] = '这步可以走，但给了对手机会。';
  QUALITY_DESCRIPTIONS[MoveQuality.MISTAKE] = '对方可以利用这步获得明显优势。';
  QUALITY_DESCRIPTIONS[MoveQuality.BLUNDER] = '这步会导致丢子或进入强制败势。';

  /** 战术标签 */
  var TacticalTag = {
    CHECK: 'CHECK',
    CAPTURE: 'CAPTURE',
    THREAT: 'THREAT',
    EXCHANGE: 'EXCHANGE',
    LOSE_PIECE: 'LOSE_PIECE',
    WIN_PIECE: 'WIN_PIECE',
    MATE_THREAT: 'MATE_THREAT',
    FORCED_MATE: 'FORCED_MATE',
    DEVELOP: 'DEVELOP',
    UNKNOWN: 'UNKNOWN'
  };

  /** 战术标签中文名 */
  var TACTICAL_TAG_LABELS = {};
  TACTICAL_TAG_LABELS[TacticalTag.CHECK] = '将军';
  TACTICAL_TAG_LABELS[TacticalTag.CAPTURE] = '吃子';
  TACTICAL_TAG_LABELS[TacticalTag.THREAT] = '威胁';
  TACTICAL_TAG_LABELS[TacticalTag.EXCHANGE] = '兑换';
  TACTICAL_TAG_LABELS[TacticalTag.LOSE_PIECE] = '丢子';
  TACTICAL_TAG_LABELS[TacticalTag.WIN_PIECE] = '净赚子力';
  TACTICAL_TAG_LABELS[TacticalTag.MATE_THREAT] = '杀棋威胁';
  TACTICAL_TAG_LABELS[TacticalTag.FORCED_MATE] = '强制杀棋';
  TACTICAL_TAG_LABELS[TacticalTag.DEVELOP] = '出子';
  TACTICAL_TAG_LABELS[TacticalTag.UNKNOWN] = '未知';

  /** UI 状态机 */
  var CoachUiState = {
    INITIALIZING: 'INITIALIZING',
    USER_TURN_IDLE: 'USER_TURN_IDLE',
    PIECE_SELECTED: 'PIECE_SELECTED',
    ANALYZING_PIECE: 'ANALYZING_PIECE',
    ANALYZING_CANDIDATE: 'ANALYZING_CANDIDATE',
    CANDIDATE_PREVIEW: 'CANDIDATE_PREVIEW',
    BROWSING_VARIATION: 'BROWSING_VARIATION',
    COMMITTING_USER_MOVE: 'COMMITTING_USER_MOVE',
    WAITING_AI: 'WAITING_AI',
    GAME_OVER: 'GAME_OVER',
    REVIEWING: 'REVIEWING',
    REVIEW_READY: 'REVIEW_READY',
    ERROR: 'ERROR'
  };

  /** 状态中文名 */
  var UI_STATE_LABELS = {};
  UI_STATE_LABELS[CoachUiState.REVIEWING] = '复盘分析中…';
  UI_STATE_LABELS[CoachUiState.REVIEW_READY] = '复盘完成';
  UI_STATE_LABELS[CoachUiState.INITIALIZING] = '初始化中…';
  UI_STATE_LABELS[CoachUiState.USER_TURN_IDLE] = '轮到你';
  UI_STATE_LABELS[CoachUiState.PIECE_SELECTED] = '已选子';
  UI_STATE_LABELS[CoachUiState.ANALYZING_PIECE] = '分析棋子中…';
  UI_STATE_LABELS[CoachUiState.ANALYZING_CANDIDATE] = '分析候选着法中…';
  UI_STATE_LABELS[CoachUiState.CANDIDATE_PREVIEW] = '候选着法已就绪';
  UI_STATE_LABELS[CoachUiState.BROWSING_VARIATION] = '浏览变化中';
  UI_STATE_LABELS[CoachUiState.COMMITTING_USER_MOVE] = '确认走法中…';
  UI_STATE_LABELS[CoachUiState.WAITING_AI] = 'AI 思考中…';
  UI_STATE_LABELS[CoachUiState.GAME_OVER] = '对局结束';
  UI_STATE_LABELS[CoachUiState.ERROR] = '错误';

  /** 分析标签页 */
  var AnalysisTab = { ANALYSIS: 'ANALYSIS', HISTORY: 'HISTORY', REVIEW: 'REVIEW' };

  // ======== 棋子价值表（用于战术标签检测） ========
  var PIECE_VALUE = { 'k': 100000, 'q': 900, 'r': 500, 'b': 330, 'n': 320, 'p': 100 };

  // ======== 质量阈值 ========
  var DEFAULT_THRESHOLDS = { best: 30, good: 80, inaccuracy: 180, mistake: 350 };

  // ======== 默认配置 ========
  var DEFAULT_CONFIG = {
    analysisDepth: 14,
    moveTimeMs: 1200,
    analysisTimeoutMs: 30000,
    multiPvPiece: 20,   // 棋子分析最多分析20个走法
    multiPvCandidate: 5 // 候选着分析显示5个对手应对
  };

  // ======== 质量相关函数 ========

  /** 走法分类 */
  function classifyMove(scoreLoss, thresholds) {
    thresholds = thresholds || DEFAULT_THRESHOLDS;
    if (scoreLoss <= thresholds.best) return MoveQuality.BEST;
    if (scoreLoss <= thresholds.good) return MoveQuality.GOOD;
    if (scoreLoss <= thresholds.inaccuracy) return MoveQuality.INACCURACY;
    if (scoreLoss <= thresholds.mistake) return MoveQuality.MISTAKE;
    return MoveQuality.BLUNDER;
  }

  /** 失分计算：白方视角 */
  function computeScoreLoss(scoreBefore, scoreAfter, isWhite) {
    return isWhite ? scoreBefore - scoreAfter : scoreAfter - scoreBefore;
  }

  /** 将引擎评分转为白方视角 */
  function scoreFromWhite(scoreCp, sideToMove) {
    var cp = scoreCp == null ? 0 : Number(scoreCp);
    if (!isFinite(cp)) cp = 0;
    return sideToMove === 'w' ? cp : -cp;
  }

  /** 构建质量摘要标题 */
  function buildSummaryTitle(quality, riskTags) {
    var hasThreat = riskTags.indexOf(TacticalTag.THREAT) >= 0;
    var hasLosePiece = riskTags.indexOf(TacticalTag.LOSE_PIECE) >= 0;
    var hasForcedMate = riskTags.indexOf(TacticalTag.FORCED_MATE) >= 0;

    switch (quality) {
      case MoveQuality.BEST:
        return '这是当前局面上最有力的选择';
      case MoveQuality.GOOD:
        return '这步棋稳健，保持了局面平衡';
      case MoveQuality.INACCURACY:
        return hasThreat ? '这步棋给了对方主动进攻的机会' : '这步可以走，但给了对方一些主动权';
      case MoveQuality.MISTAKE:
        return hasLosePiece ? '这步可能丢失重要子力' : '对方可以利用这步获得明显优势';
      case MoveQuality.BLUNDER:
        if (hasForcedMate) return '这步会进入被强制将死的局面';
        return hasLosePiece ? '这步会导致丢子' : '这步是严重失误，会进入败势';
    }
    return '';
  }

  // ======== 棋子中文名 ========
  var PIECE_CHINESE = { 'k': '王', 'q': '后', 'r': '车', 'b': '象', 'n': '马', 'p': '兵' };

  function pieceChineseName(piece) {
    if (!piece) return '?';
    return PIECE_CHINESE[piece.type] || '?';
  }

  // ======== 状态机辅助 ========

  /** 可分析的状态（点击棋子/选候选着） */
  var ANALYZABLE_STATES = [
    CoachUiState.USER_TURN_IDLE,
    CoachUiState.PIECE_SELECTED,
    CoachUiState.ANALYZING_CANDIDATE,
    CoachUiState.CANDIDATE_PREVIEW,
    CoachUiState.BROWSING_VARIATION
  ];

  /** 可选择候选着的状态 */
  var CANDIDATE_SELECTABLE_STATES = [
    CoachUiState.PIECE_SELECTED,
    CoachUiState.ANALYZING_PIECE,
    CoachUiState.ANALYZING_CANDIDATE,
    CoachUiState.CANDIDATE_PREVIEW,
    CoachUiState.BROWSING_VARIATION
  ];

  /** 可确认走法的状态 */
  var CONFIRMABLE_STATES = [
    CoachUiState.CANDIDATE_PREVIEW,
    CoachUiState.ANALYZING_CANDIDATE,
    CoachUiState.BROWSING_VARIATION
  ];

  // ======== 数据工厂函数 ========

  function createPieceMoveScore(move, to, notation, scoreCp, scoreMate, scoreLoss, moveQuality, isCapture, isCheck, tags) {
    return { move: move, to: to, notation: notation, scoreCp: scoreCp, scoreMate: scoreMate, scoreLoss: scoreLoss, moveQuality: moveQuality, isCapture: isCapture, isCheck: isCheck, tags: tags || [] };
  }

  function createGlobalBestMove(rank, move, notation, from, fromPiece, scoreCp, scoreMate) {
    return { rank: rank, move: move, notation: notation, from: from, fromPiece: fromPiece, scoreCp: scoreCp, scoreMate: scoreMate };
  }

  function createPieceAnalysis(gameId, fen, from, pieceName, pieceSide, bestMove, moves, globalBest, globalBestScoreCp, reason) {
    return { gameId: gameId, fen: fen, from: from, pieceName: pieceName, pieceSide: pieceSide, bestMove: bestMove, moves: moves || [], globalBest: globalBest || [], globalBestScoreCp: globalBestScoreCp || 0, reason: reason || '' };
  }

  function createCandidateAnalysis(id, gameId, baseFen, candidateMove, candidateNotation, candidateFen, scoreBefore, scoreAfter, scoreLoss, moveQuality, summary, variations) {
    return { id: id, gameId: gameId, baseFen: baseFen, candidateMove: candidateMove, candidateNotation: candidateNotation, candidateFen: candidateFen, scoreBefore: scoreBefore, scoreAfter: scoreAfter, scoreLoss: scoreLoss, moveQuality: moveQuality, summary: summary, variations: variations || [] };
  }

  function createCandidateSummary(title, riskTags) {
    return { title: title, riskTags: riskTags || [] };
  }

  function createAnalysisVariation(rank, score, mate, label, moves) {
    return { rank: rank, score: score, mate: mate, label: label, moves: moves || [] };
  }

  function createAnalysisMove(plyOffset, side, move, notation, fenBefore, fenAfter, isCapture, isCheck, capturedPiece, tags) {
    return { plyOffset: plyOffset, side: side, move: move, notation: notation, fenBefore: fenBefore, fenAfter: fenAfter, isCapture: isCapture, isCheck: isCheck, capturedPiece: capturedPiece, tags: tags || [] };
  }

  function createReviewMoveScore(ply, side, move, notation, fenBefore, fenAfter, scoreBefore, scoreAfter, scoreLoss, moveQuality, bestMove) {
    return { ply: ply, side: side, move: move, notation: notation, fenBefore: fenBefore, fenAfter: fenAfter, scoreBefore: scoreBefore, scoreAfter: scoreAfter, scoreLoss: scoreLoss, moveQuality: moveQuality, bestMove: bestMove };
  }

  // ======== 初始状态 ========
  function createInitialState() {
    return {
      uiState: CoachUiState.INITIALIZING,
      selectedSquare: null,
      legalMoves: [],
      candidateMove: null,
      candidateAnalysis: null,
      pieceAnalysis: null,
      selectedVariationRank: null,
      selectedVariationPly: null,
      moveHistory: [],
      reviewMoves: [],
      reviewSummary: '',
      reviewIndex: 0,
      reviewStreaming: false,
      lectureText: '',
      lectureStreaming: false,
      lectureSource: null,
      error: null,
      engineReady: false,
      engineError: null
    };
  }

  // ======== 公开接口 ========
  return {
    // 枚举
    TrainingMode: TrainingMode,
    MoveQuality: MoveQuality,
    TacticalTag: TacticalTag,
    CoachUiState: CoachUiState,
    AnalysisTab: AnalysisTab,
    // 常量
    QUALITY_LABELS: QUALITY_LABELS,
    QUALITY_DESCRIPTIONS: QUALITY_DESCRIPTIONS,
    TACTICAL_TAG_LABELS: TACTICAL_TAG_LABELS,
    UI_STATE_LABELS: UI_STATE_LABELS,
    PIECE_VALUE: PIECE_VALUE,
    DEFAULT_THRESHOLDS: DEFAULT_THRESHOLDS,
    DEFAULT_CONFIG: DEFAULT_CONFIG,
    PIECE_CHINESE: PIECE_CHINESE,
    // 状态机辅助
    ANALYZABLE_STATES: ANALYZABLE_STATES,
    CANDIDATE_SELECTABLE_STATES: CANDIDATE_SELECTABLE_STATES,
    CONFIRMABLE_STATES: CONFIRMABLE_STATES,
    // 函数
    classifyMove: classifyMove,
    computeScoreLoss: computeScoreLoss,
    scoreFromWhite: scoreFromWhite,
    buildSummaryTitle: buildSummaryTitle,
    pieceChineseName: pieceChineseName,
    // 数据工厂
    createPieceMoveScore: createPieceMoveScore,
    createGlobalBestMove: createGlobalBestMove,
    createPieceAnalysis: createPieceAnalysis,
    createCandidateAnalysis: createCandidateAnalysis,
    createCandidateSummary: createCandidateSummary,
    createAnalysisVariation: createAnalysisVariation,
    createAnalysisMove: createAnalysisMove,
    createReviewMoveScore: createReviewMoveScore,
    createInitialState: createInitialState
  };
})();
