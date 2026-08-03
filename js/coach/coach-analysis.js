/**
 * 思考教练 · 分析引擎
 *
 * 移植自 APK 的 domain/analysis/ 包：
 *   - QualityKt       → 质量分类与失分计算
 *   - TacticalTagsKt  → 战术标签检测
 *   - AnalyzePieceKt  → 棋子分析（多PV）
 *   - AnalyzeCandidateKt → 候选着法分析
 *   - 复盘分析（reviewGame）
 *
 * 依赖：CoachCore, StockfishEngine, chess.js
 */
window.CoachAnalysis = (function () {

  var C = CoachCore;
  var FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  var RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'];

  // ======== 辅助工具 ========

  /** 创建临时 chess.js 实例 */
  function makeGame(fen) {
    var g = new Chess();
    if (fen) g.load(fen);
    return g;
  }

  function squareCoords(square) {
    if (!square || square.length < 2) return null;
    var file = FILES.indexOf(square.charAt(0));
    var rank = parseInt(square.charAt(1), 10);
    if (file < 0 || rank < 1 || rank > 8) return null;
    return { file: file, rank: rank };
  }

  function isInside(file, rank) {
    return file >= 0 && file < 8 && rank >= 1 && rank <= 8;
  }

  function squareName(file, rank) {
    return isInside(file, rank) ? FILES[file] + String(rank) : null;
  }

  function getFenTurn(fen, color) {
    var parts = String(fen || '').trim().split(/\s+/);
    if (parts.length !== 6 || (color !== 'w' && color !== 'b')) return fen;
    parts[1] = color;
    return parts.join(' ');
  }

  function getMoveNumber(fen) {
    var parts = String(fen || '').trim().split(/\s+/);
    var n = parts.length >= 6 ? parseInt(parts[5], 10) : 1;
    return isFinite(n) && n > 0 ? n : 1;
  }

  function isSquareAttackedByGeometry(fen, square, byColor) {
    var target = squareCoords(square);
    if (!target || (byColor !== 'w' && byColor !== 'b')) return false;
    var g = makeGame(fen);
    var board = g.board();

    function pieceAt(file, rank) {
      var name = squareName(file, rank);
      return name ? g.get(name) : null;
    }

    for (var r = 0; r < 8; r++) {
      for (var f = 0; f < 8; f++) {
        var piece = board[r][f];
        if (!piece || piece.color !== byColor) continue;
        var origin = { file: f, rank: 8 - r };
        var df = target.file - origin.file;
        var dr = target.rank - origin.rank;

        if (piece.type === 'p') {
          var pawnRankDelta = byColor === 'w' ? 1 : -1;
          if (dr === pawnRankDelta && Math.abs(df) === 1) return true;
          continue;
        }
        if (piece.type === 'n') {
          if ((Math.abs(df) === 1 && Math.abs(dr) === 2) ||
              (Math.abs(df) === 2 && Math.abs(dr) === 1)) return true;
          continue;
        }
        if (piece.type === 'k') {
          if (Math.max(Math.abs(df), Math.abs(dr)) === 1) return true;
          continue;
        }

        var diagonal = piece.type === 'b' || piece.type === 'q';
        var straight = piece.type === 'r' || piece.type === 'q';
        var stepFile = df === 0 ? 0 : (df > 0 ? 1 : -1);
        var stepRank = dr === 0 ? 0 : (dr > 0 ? 1 : -1);
        var isDiagonal = Math.abs(df) === Math.abs(dr) && df !== 0;
        var isStraight = (df === 0) !== (dr === 0);
        if ((diagonal && isDiagonal) || (straight && isStraight)) {
          var file = origin.file + stepFile;
          var rank = origin.rank + stepRank;
          var blocked = false;
          while (file !== target.file || rank !== target.rank) {
            if (pieceAt(file, rank)) { blocked = true; break; }
            file += stepFile;
            rank += stepRank;
          }
          if (!blocked) return true;
        }
      }
    }
    return false;
  }

  /** 判断格子是否被某方攻击 */
  function isSquareAttacked(fen, square, byColor) {
    return isSquareAttackedByGeometry(fen, square, byColor);
  }

  /** 执行走法并返回新FEN（不修改原实例） */
  function applyMove(fen, uci) {
    var g = makeGame(fen);
    var from = uci.substring(0, 2);
    var to = uci.substring(2, 4);
    var promo = uci.length > 4 ? uci.substring(4, 5) : undefined;
    var m = g.move({ from: from, to: to, promotion: promo });
    return m ? { fen: g.fen(), game: g, move: m } : null;
  }

  /** 获取棋子的合法走法列表（含详细信息） */
  function getLegalMoves(fen, fromSquare, color) {
    try {
      var g = makeGame(color ? getFenTurn(fen, color) : fen);
      var moves = g.moves({ square: fromSquare, verbose: true });
      return moves.map(function (m) {
        return {
          uci: m.from + m.to + (m.promotion || ''),
          from: m.from,
          to: m.to,
          san: m.san,
          flags: m.flags,
          promotion: m.promotion,
          captured: m.captured
        };
      });
    } catch (e) { return []; }
  }

  /** 获取某个颜色的所有棋子 */
  function getPiecesOfColor(fen, color) {
    var g = makeGame(fen);
    var board = g.board();
    var pieces = [];
    for (var r = 0; r < 8; r++) {
      for (var f = 0; f < 8; f++) {
        var p = board[r][f];
        if (p && p.color === color) {
          pieces.push({ type: p.type, color: p.color, square: FILES[f] + RANKS[7 - r] });
        }
      }
    }
    return pieces;
  }

  /** 检查局面是否将杀/逼和/和棋 */
  function evaluateOutcome(fen) {
    var g = makeGame(fen);
    if (g.in_checkmate()) return 'CHECKMATE';
    if (g.in_stalemate()) return 'STALEMATE';
    if (g.in_draw()) return 'DRAW';
    if (g.in_check()) return 'CHECK';
    return 'ONGOING';
  }

  // ======== 1. 质量分类 ========

  /** 对引擎分析结果进行质量分类 */
  function classifyMove(scoreLoss, thresholds) {
    return C.classifyMove(scoreLoss, thresholds);
  }

  /** 将引擎评分转为白方视角 */
  function scoreFromWhite(scoreCp, sideToMove) {
    return C.scoreFromWhite(scoreCp, sideToMove);
  }

  /** 马特评分转白方视角 */
  function mateToWhiteScore(scoreMate, sideToMove) {
    if (scoreMate == null) return null;
    var mate = Number(scoreMate);
    if (!isFinite(mate) || mate === 0) return null;
    var sideScore = mate > 0 ? 100000 - Math.abs(mate) : -100000 + Math.abs(mate);
    return sideToMove === 'w' ? sideScore : -sideScore;
  }

  function scoreFromEngineLine(line, sideToMove) {
    if (!line) return 0;
    if (line.scoreCp != null) return scoreFromWhite(line.scoreCp, sideToMove);
    var mateScore = mateToWhiteScore(line.scoreMate != null ? line.scoreMate : line.mate, sideToMove);
    return mateScore == null ? 0 : mateScore;
  }

  // ======== 2. 战术标签检测 ========

  /**
   * 检测走法的战术标签
   * @param {string} fenBefore - 走法前FEN
   * @param {string} moveUci - 走法UCI
   * @returns {Array} 战术标签列表
   */
  function tagMove(fenBefore, moveUci) {
    var tags = [];
    var g = makeGame(fenBefore);
    var from = moveUci.substring(0, 2);
    var to = moveUci.substring(2, 4);
    var promo = moveUci.length > 4 ? moveUci.substring(4, 5) : undefined;
    var piece = g.get(from);
    var captured = g.get(to);
    var sideToMove = g.turn();

    if (!piece) return tags;

    // En-passant captures have an empty destination square in the source
    // position; recover the captured pawn so tactical tags stay consistent.
    if (!captured && piece.type === 'p' && from[0] !== to[0]) {
      var capturedRank = parseInt(to[1], 10) + (sideToMove === 'w' ? -1 : 1);
      captured = g.get(to[0] + String(capturedRank));
    }

    // CAPTURE: 目标格有对方棋子
    if (captured) {
      tags.push(C.TacticalTag.CAPTURE);
    }

    // 执行走法
    var m = g.move({ from: from, to: to, promotion: promo });
    if (!m) return tags;

    var fenAfter = g.fen();

    // CHECK + FORCED_MATE
    if (g.in_check()) {
      tags.push(C.TacticalTag.CHECK);
      if (g.in_checkmate()) {
        tags.push(C.TacticalTag.FORCED_MATE);
      }
    }

    var pieceValue = C.PIECE_VALUE[piece.type] || 0;
    var hasThreat = false;
    var hasMateThreat = false;

    // THREAT: 走完后己方有任何棋子能吃对方分值更高的棋子
    // MATE_THREAT: 走完后己方有杀棋威胁
    var afterPieces = getPiecesOfColor(fenAfter, sideToMove);
    var oppSide = sideToMove === 'w' ? 'b' : 'w';
    for (var pi = 0; pi < afterPieces.length; pi++) {
      var ap = afterPieces[pi];
      var moves = getLegalMoves(fenAfter, ap.square, sideToMove);
      for (var mi = 0; mi < moves.length; mi++) {
        var targetPiece = null;
        try {
          var tg = makeGame(fenAfter);
          targetPiece = tg.get(moves[mi].to);
        } catch (e) {}
        if (targetPiece && targetPiece.color === oppSide && targetPiece.type !== 'k') {
          var targetVal = C.PIECE_VALUE[targetPiece.type] || 0;
          if (targetVal > pieceValue) {
            hasThreat = true;
          }
        }
        // 检查是否走完后有杀棋
        var testG = makeGame(getFenTurn(fenAfter, sideToMove));
        var testM = testG.move({ from: ap.square, to: moves[mi].to });
        if (testM && testG.in_checkmate()) {
          hasMateThreat = true;
        }
      }
    }

    if (hasThreat) tags.push(C.TacticalTag.THREAT);
    if (hasMateThreat) tags.push(C.TacticalTag.MATE_THREAT);

    // WIN_PIECE: 吃了非兵棋子且目标格不被对手攻击
    if (captured && captured.type !== 'p') {
      if (!isSquareAttacked(fenAfter, to, oppSide)) {
        tags.push(C.TacticalTag.WIN_PIECE);
      }
    }

    // EXCHANGE: 吃了棋子且目标格被对手攻击
    if (captured && isSquareAttacked(fenAfter, to, oppSide)) {
      tags.push(C.TacticalTag.EXCHANGE);
    }

    // DEVELOP: 前10回合内移动马或象从起始位置出动
    var fullMoveNum = getMoveNumber(fenAfter);
    if (fullMoveNum <= 10 && !captured) {
      var isKnight = piece.type === 'n';
      var isBishop = piece.type === 'b';
      var startingRank = piece.color === 'w' ? '1' : '8';
      var fromRank = from[1];
      var fromFile = from[0];
      if (fromRank === startingRank) {
        if (isKnight && (fromFile === 'b' || fromFile === 'g')) {
          tags.push(C.TacticalTag.DEVELOP);
        } else if (isBishop && (fromFile === 'c' || fromFile === 'f')) {
          tags.push(C.TacticalTag.DEVELOP);
        }
      }
    }

    // 去重
    return tags.filter(function (t, i) { return tags.indexOf(t) === i; });
  }

  /**
   * 检测是否丢子（棋子走到被攻击且不被保护的格子）
   */
  function detectLosePiece(fenBefore, moveUci) {
    var g = makeGame(fenBefore);
    var from = moveUci.substring(0, 2);
    var to = moveUci.substring(2, 4);
    var promo = moveUci.length > 4 ? moveUci.substring(4, 5) : undefined;
    var piece = g.get(from);
    if (!piece || piece.type === 'p') return false;

    var sideToMove = g.turn();
    var oppSide = sideToMove === 'w' ? 'b' : 'w';

    var m = g.move({ from: from, to: to, promotion: promo });
    if (!m) return false;

    var fenAfter = g.fen();

    // 目标格被对手攻击
    if (isSquareAttacked(fenAfter, to, oppSide)) {
      // 目标格不被己方保护
      return !isSquareAttacked(fenAfter, to, sideToMove);
    }
    return false;
  }

  // ======== 3. 棋子分析 ========

  /**
   * 分析棋子的所有合法走法
   * @param {Object} engine - StockfishEngine 实例
   * @param {string} fen - 当前局面FEN
   * @param {string} fromSquare - 棋子所在格子（如 'e2'）
   * @param {Object} options - { depth, moveTimeMs }
   * @param {Function} callback - function(pieceAnalysis)
   */
  function analyzePieceMoves(engine, fen, fromSquare, options, callback) {
    options = options || {};
    var depth = options.depth || C.DEFAULT_CONFIG.analysisDepth;
    var moveTimeMs = options.moveTimeMs || C.DEFAULT_CONFIG.moveTimeMs;

    var g = makeGame(fen);
    var piece = g.get(fromSquare);
    if (!piece) {
      callback(C.createPieceAnalysis('', fen, fromSquare, '?', g.turn(), null, [], [], 0, '该格没有棋子。'));
      return;
    }

    var pieceName = C.pieceChineseName(piece);
    var sideToMove = g.turn();

    // 获取合法走法
    var legalMoves = getLegalMoves(fen, fromSquare, piece.color);
    if (legalMoves.length === 0) {
      callback(C.createPieceAnalysis('', fen, fromSquare, pieceName, sideToMove, null, [], [], 0, '这枚棋当前没有合法走法。'));
      return;
    }

    var legalUcis = legalMoves.map(function (m) { return m.uci; });

    // 调用引擎多PV分析
    engine.analyzeMultiPv(fen, {
      multiPv: Math.min(legalUcis.length, C.DEFAULT_CONFIG.multiPvPiece),
      depth: depth,
      movetime: moveTimeMs,
      searchMoves: legalUcis
    }, function (result) {
      if (!result || !result.lines || result.lines.length === 0) {
        // 降级：无引擎结果时每个走法标记为GOOD
        var fallbackMoves = legalMoves.map(function (lm) {
          return C.createPieceMoveScore(lm.uci, lm.to, lm.san, 0, null, 0, C.MoveQuality.GOOD, !!lm.captured, false, []);
        });
        callback(C.createPieceAnalysis('', fen, fromSquare, pieceName, sideToMove,
          fallbackMoves[0], fallbackMoves, [], 0, '这枚' + pieceName + '当前没有引擎分析结果。'));
        return;
      }

      // 构建 PieceMoveScore 列表
      var pieceMoves = [];
      var globalBestMoves = [];
      var globalBestScoreCp = 0;

      // 前3个全局最佳（所有棋子中）
      var topLines = result.lines.slice(0, 3);
      for (var ti = 0; ti < topLines.length; ti++) {
        var line = topLines[ti];
        if (line.pv && line.pv.length > 0) {
          var bestUci = line.pv[0];
          var bestFrom = bestUci.substring(0, 2);
          var bestTo = bestUci.substring(2, 4);
          var bestPromo = bestUci.length > 4 ? bestUci.substring(4, 5) : undefined;
          var bestSan = '';
          try {
            var bg = makeGame(fen);
            var bm = bg.move({ from: bestFrom, to: bestTo, promotion: bestPromo });
            if (bm) bestSan = bm.san;
          } catch (e) {}
          var bestFromPiece = bg ? bg.get(bestFrom) : null;
          var globalBest = C.createGlobalBestMove(ti + 1, bestUci, bestSan, bestFrom,
            bestFromPiece ? bestFromPiece.type : '?', scoreFromEngineLine(line, sideToMove), line.scoreMate);
          globalBestMoves.push(globalBest);

          // 如果第一个PV的走法来自我们分析的棋子，记录全局最佳分
          if (ti === 0 && bestFrom === fromSquare) {
            globalBestScoreCp = scoreFromEngineLine(line, sideToMove);
          }
        }
      }

      // 解析每个走法
      var processedUcis = [];
      var scoreBefore = 0;
      if (result.lines.length > 0 && result.lines[0].pv && result.lines[0].pv.length > 0) {
        var firstLine = result.lines[0];
        scoreBefore = scoreFromEngineLine(firstLine, sideToMove);
      }

      for (var li = 0; li < result.lines.length; li++) {
        var engLine = result.lines[li];
        if (!engLine.pv || engLine.pv.length === 0) continue;

        var uci = engLine.pv[0];
        var lm = null;
        for (var lmi = 0; lmi < legalMoves.length; lmi++) {
          if (legalMoves[lmi].uci === uci) { lm = legalMoves[lmi]; break; }
        }
        if (!lm) continue;

        processedUcis.push(uci);

        var scoreCp = scoreFromEngineLine(engLine, sideToMove);
        var scoreLoss = C.computeScoreLoss(scoreBefore, scoreCp, sideToMove === 'w');
        var quality = classifyMove(scoreLoss);

        // 战术标签
        var tags = tagMove(fen, uci);

        pieceMoves.push(C.createPieceMoveScore(uci, lm.to, lm.san, scoreCp, engLine.scoreMate,
          scoreLoss, quality, !!lm.captured, tags.indexOf(C.TacticalTag.CHECK) >= 0, tags));
      }

      // 未在引擎结果中的走法标记为 GOOD
      for (var umi = 0; umi < legalMoves.length; umi++) {
        if (processedUcis.indexOf(legalMoves[umi].uci) < 0) {
          var lm2 = legalMoves[umi];
          var tags2 = tagMove(fen, lm2.uci);
          pieceMoves.push(C.createPieceMoveScore(lm2.uci, lm2.to, lm2.san, 0, null, 0, C.MoveQuality.GOOD, !!lm2.captured, tags2.indexOf(C.TacticalTag.CHECK) >= 0, tags2));
        }
      }

      // 按失分排序
      pieceMoves.sort(function (a, b) { return a.scoreLoss - b.scoreLoss; });

      var bestMove = pieceMoves.length > 0 ? pieceMoves[0] : null;
      var reason = buildPieceReason(bestMove, pieceMoves, globalBestMoves, pieceName);

      callback(C.createPieceAnalysis('', fen, fromSquare, pieceName, sideToMove,
        bestMove, pieceMoves, globalBestMoves, globalBestScoreCp, reason));
    });
  }

  /** 构建棋子分析推理文本 */
  function buildPieceReason(bestMove, moves, globalBest, pieceName) {
    if (!bestMove) return '这枚棋当前没有合法走法。';
    var parts = [];
    parts.push('这枚' + pieceName + '最有力的走法是「' + bestMove.notation + '」。');

    if (globalBest.length > 0) {
      var gb = globalBest[0];
      if (gb.move === bestMove.move) {
        parts.push('这也是当前局面全局最优的选择。');
      } else if (Math.abs(gb.scoreCp - bestMove.scoreCp) > 30) {
        parts.push('不过当前局面全局最优是「' + gb.notation + '（' + gb.fromPiece + '）」，比走这枚' + pieceName + '更好（约 +' + Math.abs(gb.scoreCp - bestMove.scoreCp) + '）。');
      }
    }

    var badCount = 0;
    for (var i = 0; i < moves.length; i++) {
      if (moves[i].moveQuality === C.MoveQuality.BLUNDER || moves[i].moveQuality === C.MoveQuality.MISTAKE) {
        badCount++;
      }
    }
    if (badCount > 0) {
      parts.push('注意：这枚' + pieceName + '有 ' + badCount + ' 个明显不该走的落点。');
    }

    return parts.join('');
  }

  // ======== 4. 候选着法分析 ========

  /**
   * 分析候选着法
   * @param {Object} engine - StockfishEngine 实例
   * @param {string} baseFen - 走法前FEN
   * @param {string} candidateUci - 候选走法UCI
   * @param {Object} options - { depth, moveTimeMs }
   * @param {Function} callback - function(candidateAnalysis)
   */
  function analyzeCandidateMove(engine, baseFen, candidateUci, options, callback) {
    options = options || {};
    var depth = options.depth || C.DEFAULT_CONFIG.analysisDepth;
    var moveTimeMs = options.moveTimeMs || C.DEFAULT_CONFIG.moveTimeMs;

    var g = makeGame(baseFen);
    var sideToMove = g.turn();
    var from = candidateUci.substring(0, 2);
    var to = candidateUci.substring(2, 4);
    var promo = candidateUci.length > 4 ? candidateUci.substring(4, 5) : undefined;

    // 获取候选走法的SAN
    var candidateSan = '';
    try {
      var candidateG = makeGame(baseFen);
      var cm = candidateG.move({ from: from, to: to, promotion: promo });
      if (cm) candidateSan = cm.san;
    } catch (e) {}

    // 执行走法得到新局面
    var result = applyMove(baseFen, candidateUci);
    if (!result) {
      callback(null);
      return;
    }
    var candidateFen = result.fen;

    // 第一次引擎分析：走法前，获取评分
    engine.analyzeMultiPv(baseFen, {
      multiPv: 1,
      depth: depth,
      movetime: moveTimeMs
    }, function (resultBefore) {
      var scoreBefore = 0;
      if (resultBefore && resultBefore.lines && resultBefore.lines.length > 0) {
        scoreBefore = scoreFromEngineLine(resultBefore.lines[0], sideToMove);
      }

      // 第二次引擎分析：走法后，获取对手应对
      engine.analyzeMultiPv(candidateFen, {
        multiPv: C.DEFAULT_CONFIG.multiPvCandidate,
        depth: depth,
        movetime: moveTimeMs
      }, function (resultAfter) {
        if (!resultAfter || !resultAfter.lines || resultAfter.lines.length === 0) {
          callback(null);
          return;
        }

        var scoreAfter = scoreFromEngineLine(resultAfter.lines[0], resultAfter.lines[0].sideToMove || (sideToMove === 'w' ? 'b' : 'w'));

        // 修正：走法后对手行棋，从对手视角看评估
        var oppSide = sideToMove === 'w' ? 'b' : 'w';
        var scoreAfterWhite = scoreFromEngineLine(resultAfter.lines[0], oppSide);
        var scoreLoss = C.computeScoreLoss(scoreBefore, scoreAfterWhite, sideToMove === 'w');
        var quality = classifyMove(scoreLoss);

        // 构建变化分支
        var variations = buildVariations(candidateFen, resultAfter.lines);

        // 提取风险标签
        var riskTags = extractRiskTags(variations, baseFen, candidateUci);

        var summary = C.createCandidateSummary(C.buildSummaryTitle(quality, riskTags), riskTags);

        var analysisId = 'analysis_' + Math.random().toString(36).substring(2, 10);
        var analysis = C.createCandidateAnalysis(analysisId, '', baseFen, candidateUci, candidateSan,
          candidateFen, scoreBefore, scoreAfterWhite, scoreLoss, quality, summary, variations);

        callback(analysis);
      });
    });
  }

  /** 构建变化分支列表 */
  function buildVariations(candidateFen, lines) {
    var variations = [];
    var VARIATION_LABELS = ['最强应对', '次选应对', '第三应对', '第四应对', '第五应对'];

    var takeLines = lines.slice(0, 5);
    var sideToMove = makeGame(candidateFen).turn();

    for (var li = 0; li < takeLines.length; li++) {
      var line = takeLines[li];
      if (!line.pv || line.pv.length === 0) continue;

      var rank = li + 1;
      var lineScore = scoreFromEngineLine(line, sideToMove);
      var label = li < VARIATION_LABELS.length ? VARIATION_LABELS[li] : '第' + rank + '应对';

      // 构建变化中的每一步
      var analysisMoves = [];
      var currentFen = candidateFen;
      var maxPlies = Math.min(line.pv.length, 4);
      var currentSide = sideToMove;

      for (var pi = 0; pi < maxPlies; pi++) {
        var uci = line.pv[pi];
        var from2 = uci.substring(0, 2);
        var to2 = uci.substring(2, 4);
        var promo2 = uci.length > 4 ? uci.substring(4, 5) : undefined;

        var san = '';
        var captured = null;
        try {
          var ag = makeGame(currentFen);
          var am = ag.move({ from: from2, to: to2, promotion: promo2 });
          if (am) {
            san = am.san;
            captured = am.captured || null;
          }
          var fenAfter2 = ag.fen();
          var isCheck = ag.in_check();
          var tags = tagMove(currentFen, uci);

          analysisMoves.push(C.createAnalysisMove(pi, currentSide, uci, san, currentFen, fenAfter2, !!captured, isCheck, captured, tags));
          currentFen = fenAfter2;
        } catch (e) { break; }
        currentSide = currentSide === 'w' ? 'b' : 'w';
      }

      variations.push(C.createAnalysisVariation(rank, lineScore, line.scoreMate, label, analysisMoves));
    }

    return variations;
  }

  /** 提取风险标签 */
  function extractRiskTags(variations, baseFen, candidateUci) {
    var tagSet = {};
    var tags = tagMove(baseFen, candidateUci);
    for (var ti = 0; ti < tags.length; ti++) tagSet[tags[ti]] = true;

    if (detectLosePiece(baseFen, candidateUci)) {
      tagSet[C.TacticalTag.LOSE_PIECE] = true;
    }

    for (var vi = 0; vi < variations.length; vi++) {
      var varMoves = variations[vi].moves;
      if (varMoves.length > 0) {
        var firstMove = varMoves[0];
        if (firstMove.tags.indexOf(C.TacticalTag.CHECK) >= 0) tagSet[C.TacticalTag.CHECK] = true;
        if (firstMove.tags.indexOf(C.TacticalTag.CAPTURE) >= 0) tagSet[C.TacticalTag.THREAT] = true;
        if (firstMove.tags.indexOf(C.TacticalTag.FORCED_MATE) >= 0) tagSet[C.TacticalTag.FORCED_MATE] = true;
      }
      if (variations[vi].mate != null && variations[vi].mate < 0) {
        tagSet[C.TacticalTag.FORCED_MATE] = true;
      }
    }

    return Object.keys(tagSet);
  }

  // ======== 5. 复盘分析 ========

  /**
   * 复盘分析：遍历所有走法，逐着分析质量
   * @param {Object} engine - StockfishEngine 实例
   * @param {Array} moves - 走法历史 [{ from, to, promotion, san, fenBefore, fenAfter }]
   * @param {Object} options - { depth }
   * @param {Function} onProgress - function(reviewMoveScore, index, total)
   * @param {Function} onComplete - function(reviewMoves, summary)
   */
  function reviewGame(engine, moves, options, onProgress, onComplete) {
    options = options || {};
    var depth = options.depth || 12;
    var playerColor = options.playerColor === 'b' ? 'b' : 'w';
    var total = moves.length;
    var reviewMoves = [];

    if (total === 0) {
      onComplete([], '没有走法记录。');
      return;
    }
    if (!engine || typeof engine.analyzeMultiPv !== 'function') {
      onComplete([], '引擎不可用。');
      return;
    }

    // There are N+1 positions in an N-ply game. Cache each position and
    // request them one at a time so a single Stockfish worker is not raced.
    var positionCache = Object.create(null);
    function analyzePosition(fen, callback) {
      if (!fen) { callback(null); return; }
      if (Object.prototype.hasOwnProperty.call(positionCache, fen)) {
        setTimeout(function () { callback(positionCache[fen]); }, 0);
        return;
      }
      engine.analyzeMultiPv(fen, {
        multiPv: 1,
        depth: depth,
        movetime: 1500
      }, function (result) {
        positionCache[fen] = result || null;
        callback(positionCache[fen]);
      });
    }

    function scoreLine(result, side) {
      return result && result.lines && result.lines.length
        ? scoreFromEngineLine(result.lines[0], side)
        : 0;
    }

    var index = 0;
    function analyzeNext() {
      if (index >= total) {
        onComplete(reviewMoves, buildReviewSummaryForPlayer(reviewMoves, playerColor));
        return;
      }

      var move = moves[index] || {};
      var fenBefore = move.fenBefore || '';
      var fenAfter = move.fenAfter || '';
      var side = move.color || (fenBefore ? makeGame(fenBefore).turn() : (index % 2 === 0 ? 'w' : 'b'));
      var oppSide = side === 'w' ? 'b' : 'w';

      analyzePosition(fenBefore, function (resultBefore) {
        analyzePosition(fenAfter, function (resultAfter) {
          var beforeLine = resultBefore && resultBefore.lines && resultBefore.lines[0];
          var bestMove = beforeLine && beforeLine.pv && beforeLine.pv.length ? beforeLine.pv[0] : null;
          var scoreBefore = scoreLine(resultBefore, side);
          var scoreAfter = scoreLine(resultAfter, oppSide);
          var scoreLoss = C.computeScoreLoss(scoreBefore, scoreAfter, side === 'w');
          var quality = classifyMove(scoreLoss);
          var moveUci = (move.from || '') + (move.to || '') + (move.promotion || '');
          var reviewMove = C.createReviewMoveScore(index + 1, side, moveUci, move.san || moveUci,
            fenBefore, fenAfter, scoreBefore, scoreAfter, scoreLoss, quality, bestMove);
          reviewMoves[index] = reviewMove;
          if (onProgress) onProgress(reviewMove, index, total);
          index++;
          setTimeout(analyzeNext, 0);
        });
      });
    }
    analyzeNext();
  }

  function buildReviewSummaryForPlayer(reviewMoves, playerColor) {
    var total = reviewMoves.length;
    var bestCount = 0, goodCount = 0, inaccuracyCount = 0, mistakeCount = 0, blunderCount = 0;
    var userMoves = 0, userMistakes = 0, userBlunders = 0;
    for (var i = 0; i < reviewMoves.length; i++) {
      var rm = reviewMoves[i];
      switch (rm.moveQuality) {
        case C.MoveQuality.BEST: bestCount++; break;
        case C.MoveQuality.GOOD: goodCount++; break;
        case C.MoveQuality.INACCURACY: inaccuracyCount++; break;
        case C.MoveQuality.MISTAKE: mistakeCount++; break;
        case C.MoveQuality.BLUNDER: blunderCount++; break;
      }
      if (rm.side === playerColor) {
        userMoves++;
        if (rm.moveQuality === C.MoveQuality.MISTAKE) userMistakes++;
        if (rm.moveQuality === C.MoveQuality.BLUNDER) userBlunders++;
      }
    }
    var summary = '共 ' + total + ' 手。最佳 ' + bestCount + '，可疑 ' + inaccuracyCount +
      '，失误 ' + mistakeCount + '，严重失误 ' + blunderCount + '。';
    if (userMistakes || userBlunders) {
      summary += ' 你的 ' + userMoves + ' 手中有 ' + userMistakes + ' 次失误、' + userBlunders + ' 次严重失误。';
    } else {
      summary += ' 你的 ' + userMoves + ' 手没有重大失误。';
    }
    return summary;
  }

  function reviewGameLegacy(engine, moves, options, onProgress, onComplete) {
    options = options || {};
    var depth = options.depth || 12;
    var reviewMoves = [];
    var total = moves.length;

    if (total === 0) {
      onComplete([], '没有走法记录。');
      return;
    }

    // 串行分析每个走法
    var index = 0;

    function analyzeNext() {
      if (index >= total) {
        // 生成总结
        var summary = buildReviewSummary(reviewMoves);
        onComplete(reviewMoves, summary);
        return;
      }

      var move = moves[index];
      var fenBefore = move.fenBefore;
      var fenAfter = move.fenAfter;
      var side = move.color || (index % 2 === 0 ? 'w' : 'b');

      // 走法前分析
      engine.analyzeMultiPv(fenBefore, {
        multiPv: 1,
        depth: depth,
        movetime: 1500
      }, function (resultBefore) {
        var scoreBefore = 0;
        if (resultBefore && resultBefore.lines && resultBefore.lines.length > 0) {
          scoreBefore = scoreFromWhite(resultBefore.lines[0].scoreCp, side);
        }

        // 走法后分析
        engine.analyzeMultiPv(fenAfter, {
          multiPv: 1,
          depth: depth,
          movetime: 1500
        }, function (resultAfter) {
          var scoreAfter = 0;
          var bestMove = null;
          if (resultAfter && resultAfter.lines && resultAfter.lines.length > 0) {
            var oppSide = side === 'w' ? 'b' : 'w';
            scoreAfter = scoreFromWhite(resultAfter.lines[0].scoreCp, oppSide);
            if (resultAfter.lines[0].pv && resultAfter.lines[0].pv.length > 0) {
              bestMove = resultAfter.lines[0].pv[0];
            }
          }

          var scoreLoss = C.computeScoreLoss(scoreBefore, scoreAfter, side === 'w');
          var quality = classifyMove(scoreLoss);

          var moveUci = move.from + move.to + (move.promotion || '');
          var reviewMove = C.createReviewMoveScore(index + 1, side, moveUci, move.san || moveUci,
            fenBefore, fenAfter, scoreBefore, scoreAfter, scoreLoss, quality, bestMove);

          reviewMoves.push(reviewMove);
          if (onProgress) onProgress(reviewMove, index, total);

          index++;
          // 给引擎喘息时间
          setTimeout(analyzeNext, 100);
        });
      });
    }

    analyzeNext();
  }

  /** 构建复盘总结 */
  function buildReviewSummary(reviewMoves) {
    var total = reviewMoves.length;
    var bestCount = 0, goodCount = 0, inaccuracyCount = 0, mistakeCount = 0, blunderCount = 0;

    for (var i = 0; i < reviewMoves.length; i++) {
      var rm = reviewMoves[i];
      switch (rm.moveQuality) {
        case C.MoveQuality.BEST: bestCount++; break;
        case C.MoveQuality.GOOD: goodCount++; break;
        case C.MoveQuality.INACCURACY: inaccuracyCount++; break;
        case C.MoveQuality.MISTAKE: mistakeCount++; break;
        case C.MoveQuality.BLUNDER: blunderCount++; break;
      }
    }

    var summary = '共 ' + total + ' 手。最佳 ' + bestCount + '，可疑 ' + inaccuracyCount + '，失误 ' + mistakeCount + '，严重失误 ' + blunderCount + '。';

    // 按用户视角分析
    var userMistakes = 0, userBlunders = 0;
    for (var j = 0; j < reviewMoves.length; j += 2) {
      if (reviewMoves[j].moveQuality === C.MoveQuality.MISTAKE) userMistakes++;
      if (reviewMoves[j].moveQuality === C.MoveQuality.BLUNDER) userBlunders++;
    }

    if (userMistakes > 0 || userBlunders > 0) {
      summary += ' 其中你方有 ' + userMistakes + ' 步失误、' + userBlunders + ' 步严重失误。';
    } else {
      summary += ' 你方无重大失误，下得不错。';
    }

    return summary;
  }

  // ======== 公开接口 ========
  return {
    // 工具
    isSquareAttacked: isSquareAttacked,
    makeGame: makeGame,
    applyMove: applyMove,
    getLegalMoves: getLegalMoves,
    getPiecesOfColor: getPiecesOfColor,
    evaluateOutcome: evaluateOutcome,
    // 质量分类
    classifyMove: classifyMove,
    scoreFromWhite: scoreFromWhite,
    mateToWhiteScore: mateToWhiteScore,
    // 战术标签
    tagMove: tagMove,
    detectLosePiece: detectLosePiece,
    // 分析
    analyzePieceMoves: analyzePieceMoves,
    analyzeCandidateMove: analyzeCandidateMove,
    reviewGame: reviewGame
  };
})();
