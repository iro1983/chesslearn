/**
 * 轻量国际象棋 AI —— Minimax + Alpha-Beta 剪枝
 *
 * 难度档位：
 *   easy   深度 1 + 随机扰动（偶尔走非最优，适合初学陪练）
 *   medium 深度 2（能看一步半，常见战术可察觉）
 *   hard   深度 3（能算 1.5 回合，多数开局陷阱能避开）
 *
 * 评估函数 = 子力价值 + 位置价值表(PST) + 极小机动性奖励
 * 说明：本引擎为纯前端教学陪练，强度不及 Stockfish，但足以陪练中级棋手。
 */
var ChessAI = (function () {

  // 子力价值
  var PIECE_VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

  // 位置价值表（Piece Square Tables），白方视角，从 a8 到 h1
  // 来源：国际象棋程序设计经典简化版（Chess Programming Wiki）
  var PST = {
    p: [
      0,  0,  0,  0,  0,  0,  0,  0,
      50, 50, 50, 50, 50, 50, 50, 50,
      10, 10, 20, 30, 30, 20, 10, 10,
      5,  5, 10, 25, 25, 10,  5,  5,
      0,  0,  0, 20, 20,  0,  0,  0,
      5, -5,-10,  0,  0,-10, -5,  5,
      5, 10, 10,-20,-20, 10, 10,  5,
      0,  0,  0,  0,  0,  0,  0,  0
    ],
    n: [
      -50,-40,-30,-30,-30,-30,-40,-50,
      -40,-20,  0,  0,  0,  0,-20,-40,
      -30,  0, 10, 15, 15, 10,  0,-30,
      -30,  5, 15, 20, 20, 15,  5,-30,
      -30,  0, 15, 20, 20, 15,  0,-30,
      -30,  5, 10, 15, 15, 10,  5,-30,
      -40,-20,  0,  5,  5,  0,-20,-40,
      -50,-40,-30,-30,-30,-30,-40,-50
    ],
    b: [
      -20,-10,-10,-10,-10,-10,-10,-20,
      -10,  0,  0,  0,  0,  0,  0,-10,
      -10,  0,  5, 10, 10,  5,  0,-10,
      -10,  5,  5, 10, 10,  5,  5,-10,
      -10,  0, 10, 10, 10, 10,  0,-10,
      -10, 10, 10, 10, 10, 10, 10,-10,
      -10,  5,  0,  0,  0,  0,  5,-10,
      -20,-10,-10,-10,-10,-10,-10,-20
    ],
    r: [
      0,  0,  0,  0,  0,  0,  0,  0,
      5, 10, 10, 10, 10, 10, 10,  5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      0,  0,  0,  5,  5,  0,  0,  0
    ],
    q: [
      -20,-10,-10, -5, -5,-10,-10,-20,
      -10,  0,  0,  0,  0,  0,  0,-10,
      -10,  0,  5,  5,  5,  5,  0,-10,
      -5,  0,  5,  5,  5,  5,  0, -5,
      0,  0,  5,  5,  5,  5,  0, -5,
      -10,  5,  5,  5,  5,  5,  0,-10,
      -10,  0,  5,  0,  0,  0,  0,-10,
      -20,-10,-10, -5, -5,-10,-10,-20
    ],
    k: [
      -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30,
      -20,-30,-30,-40,-40,-30,-30,-20,
      -10,-20,-20,-20,-20,-20,-20,-10,
      20, 20,  0,  0,  0,  0, 20, 20,
      20, 30, 10,  0,  0, 10, 30, 20
    ]
  };

  // 棋盘方格索引：a8=0, b8=1, ... h1=63（与 PST 表对应）
  // chess.js 的 board() 返回 [rank8...rank1]，每行 [a...h]
  function squareIndex(rankIdx, fileIdx) {
    return rankIdx * 8 + fileIdx;
  }

  // 局面评估：正数利于白方，负数利于黑方
  function evaluate(game) {
    if (game.in_checkmate()) {
      // 被将杀的一方负无穷（当前轮到方被杀）
      return game.turn() === 'w' ? -100000 : 100000;
    }
    if (game.in_draw() || game.in_stalemate() || game.in_threefold_repetition()) {
      return 0;
    }

    var board = game.board();
    var score = 0;
    for (var r = 0; r < 8; r++) {
      for (var f = 0; f < 8; f++) {
        var piece = board[r][f];
        if (!piece) continue;
        var idx = squareIndex(r, f);
        var val = PIECE_VALUE[piece.type];
        // PST：白方用原表，黑方用镜像（翻转上下）
        var pstIdx = piece.color === 'w' ? idx : (63 - idx);
        var pst = PST[piece.type][pstIdx] || 0;
        var total = val + pst;
        score += piece.color === 'w' ? total : -total;
      }
    }
    // 机动性微调：走法多的一方略优
    var movesLen = game.moves().length;
    score += (game.turn() === 'w' ? 1 : -1) * movesLen * 0.5;
    return score;
  }

  // 走法排序：优先吃子（提升 alpha-beta 剪枝效率）
  function orderMoves(game, moves) {
    return moves.map(function (m) {
      var score = 0;
      if (m.captured) score += PIECE_VALUE[m.captured] - PIECE_VALUE[m.piece] / 10;
      if (m.promotion) score += PIECE_VALUE[m.promotion];
      m._sort = score;
      return m;
    }).sort(function (a, b) { return b._sort - a._sort; });
  }

  // Minimax + Alpha-Beta
  function minimax(game, depth, alpha, beta, maximizing) {
    if (depth === 0 || game.game_over()) {
      return evaluate(game);
    }
    var moves = orderMoves(game, game.moves({ verbose: true }));
    if (maximizing) {
      var best = -Infinity;
      for (var i = 0; i < moves.length; i++) {
        game.move(moves[i]);
        var val = minimax(game, depth - 1, alpha, beta, false);
        game.undo();
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    } else {
      var worst = Infinity;
      for (var j = 0; j < moves.length; j++) {
        game.move(moves[j]);
        var v = minimax(game, depth - 1, alpha, beta, true);
        game.undo();
        if (v < worst) worst = v;
        if (worst < beta) beta = worst;
        if (beta <= alpha) break;
      }
      return worst;
    }
  }

  // 选最佳走法（从 AI 方视角）
  function bestMove(game, depth, randomness) {
    randomness = randomness || 0;
    var aiColor = game.turn();
    var maximizing = aiColor === 'w';
    var moves = orderMoves(game, game.moves({ verbose: true }));
    if (moves.length === 0) return null;

    var scored = [];
    for (var i = 0; i < moves.length; i++) {
      game.move(moves[i]);
      var val = minimax(game, depth - 1, -Infinity, Infinity, !maximizing);
      game.undo();
      // AI 是最大化方（白）取最大，黑方取最小；统一转换：从 AI 视角 val 越大越好
      var aiVal = maximizing ? val : -val;
      scored.push({ move: moves[i], score: aiVal });
    }
    scored.sort(function (a, b) { return b.score - a.score; });

    // 随机扰动：低难度时从前 N 个候选中随机选，模拟"失误"
    if (randomness > 0 && scored.length > 1) {
      var topN = Math.min(scored.length, 3 + Math.floor(randomness * 5));
      // 越靠前概率越高
      var pick = Math.floor(Math.pow(Math.random(), 2) * topN);
      return scored[Math.min(pick, topN - 1)].move;
    }
    return scored[0].move;
  }

  // 按难度配置
  var LEVELS = {
    easy:   { depth: 1, randomness: 0.6, label: { zh: '入门', en: 'Easy' } },
    medium: { depth: 2, randomness: 0.15, label: { zh: '进阶', en: 'Medium' } },
    hard:   { depth: 3, randomness: 0, label: { zh: '挑战', en: 'Hard' } }
  };

  function getMove(game, level) {
    var cfg = LEVELS[level] || LEVELS.medium;
    return bestMove(game, cfg.depth, cfg.randomness);
  }

  return {
    getMove: getMove,
    evaluate: evaluate,
    LEVELS: LEVELS
  };
})();
