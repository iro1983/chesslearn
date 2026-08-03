/**
 * 棋盘渲染与交互模块
 * 温暖亲和风：暖白底色 + 温暖木色棋格 + 柔和阴影 + 圆角
 *
 * 提供全局 ChessBoard 对象：
 *   ChessBoard.mount(container, options)  —— 在容器内渲染棋盘
 *   options.onChange(fn)   —— 棋局变化回调，传入 {game, from, to, move}
 *   options.onSelect(fn)   —— 选子回调，传入 {square, piece, legalTargets}
 *   options.onTarget(fn)   —— 点击合法目标格，传入 {from, to, piece, targetPiece, legalTargets}
 *   options.readonly       —— 只读模式（演示/复盘用，禁止点击）
 *   options.orientation    —— 'white' | 'black'，棋盘朝向
 *   options.game           —— 外部传入的 chess.js 实例（不传则自建）
 */
var ChessBoard = (function () {

  // 暖色调棋盘配色（温暖亲和风）
  var COLOR_LIGHT = '#f0d9b5';   // 浅色格：温暖米色
  var COLOR_DARK = '#b58863';    // 深色格：温暖棕
  var COLOR_SELECTED = '#f7ec74'; // 选中格：柔和黄
  var COLOR_LASTMOVE = '#f7e3a1'; // 上一步：淡黄
  var COLOR_LEGAL = '#9bc26a';   // 合法走法点：柔和绿
  var COLOR_CHECK = '#e57373';   // 被将军：柔和红
  var COLOR_HOVER = 'rgba(0,0,0,0.06)';

  var FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  var RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

  function mount(container, options) {
    options = options || {};
    var game = options.game || new Chess();
    var orientation = options.orientation || 'white';
    var readonly = !!options.readonly;

    var state = {
      selectedSquare: null,     // 当前选中的格子，如 'e4'
      legalTargets: [],         // 选中子的合法目标
      lastMove: null,           // {from, to}
      animating: false
    };

    var view = buildView(container);

    function rerender() {
      drawBoard();
      drawPieces();
      drawHighlights();
    }

    // ---- 构建 DOM 骨架 ----
    function buildView(container) {
      container.innerHTML = '';
      var boardWrap = document.createElement('div');
      boardWrap.className = 'cb-board-wrap';

      var boardEl = document.createElement('div');
      boardEl.className = 'cb-board';
      boardWrap.appendChild(boardEl);

      var coordsFiles = document.createElement('div');
      coordsFiles.className = 'cb-coords cb-coords-files';
      var coordsRanks = document.createElement('div');
      coordsRanks.className = 'cb-coords cb-coords-ranks';
      boardWrap.appendChild(coordsFiles);
      boardWrap.appendChild(coordsRanks);

      // 浮动全屏按钮（右上角，悬停显示）
      var fsBtn = document.createElement('button');
      fsBtn.className = 'cb-fullscreen-btn';
      fsBtn.title = 'Fullscreen';
      fsBtn.innerHTML = '⤢';
      boardWrap.appendChild(fsBtn);

      container.appendChild(boardWrap);
      return { boardEl: boardEl, boardWrap: boardWrap, coordsFiles: coordsFiles, coordsRanks: coordsRanks, fsBtn: fsBtn };
    }

    // ---- 绘制 8x8 格子 + 坐标 ----
    function drawBoard() {
      view.boardEl.innerHTML = '';
      var order = orientation === 'white'
        ? { files: FILES, ranks: RANKS }
        : { files: FILES.slice().reverse(), ranks: RANKS.slice().reverse() };

      order.ranks.forEach(function (rank) {
        order.files.forEach(function (file) {
          var sq = file + rank;
          var isLight = (FILES.indexOf(file) + RANKS.indexOf(rank)) % 2 === 1;
          var cell = document.createElement('div');
          cell.className = 'cb-cell' + (isLight ? ' cb-light' : ' cb-dark');
          cell.dataset.square = sq;
          cell.addEventListener('click', function () { onCellClick(sq); });
          view.boardEl.appendChild(cell);
        });
      });

      // 坐标
      view.coordsFiles.innerHTML = '';
      view.coordsRanks.innerHTML = '';
      order.files.forEach(function (f) {
        var s = document.createElement('span');
        s.textContent = f;
        view.coordsFiles.appendChild(s);
      });
      order.ranks.forEach(function (r) {
        var s = document.createElement('span');
        s.textContent = r;
        view.coordsRanks.appendChild(s);
      });
    }

    // ---- 绘制棋子 ----
    function drawPieces() {
      var board = game.board(); // 8x8 二维数组，行从 rank8 到 rank1
      board.forEach(function (row, rowIdx) {
        row.forEach(function (piece, colIdx) {
          if (!piece) return;
          var file = FILES[colIdx];
          var rank = RANKS[rowIdx];
          var sq = file + rank;
          var cell = view.boardEl.querySelector('[data-square="' + sq + '"]');
          if (!cell) return;
          var pieceWrap = document.createElement('div');
          pieceWrap.className = 'cb-piece cb-piece-' + piece.color + piece.type;
          pieceWrap.innerHTML = CHESS_PIECES.get(piece.type, piece.color);
          cell.appendChild(pieceWrap);
        });
      });
    }

    // ---- 高亮（选中 / 上一步 / 合法走法 / 将军）----
    function drawHighlights() {
      // 清除旧高亮
      Array.prototype.forEach.call(view.boardEl.querySelectorAll('.cb-cell'), function (c) {
        c.classList.remove('cb-selected', 'cb-last-from', 'cb-last-to', 'cb-legal', 'cb-legal-capture', 'cb-check');
      });

      // 上一步
      if (state.lastMove) {
        var fromCell = view.boardEl.querySelector('[data-square="' + state.lastMove.from + '"]');
        var toCell = view.boardEl.querySelector('[data-square="' + state.lastMove.to + '"]');
        if (fromCell) fromCell.classList.add('cb-last-from');
        if (toCell) toCell.classList.add('cb-last-to');
      }

      // 选中 + 合法目标
      if (state.selectedSquare) {
        var selCell = view.boardEl.querySelector('[data-square="' + state.selectedSquare + '"]');
        if (selCell) selCell.classList.add('cb-selected');
        state.legalTargets.forEach(function (t) {
          var c = view.boardEl.querySelector('[data-square="' + t + '"]');
          if (c) {
            var occupied = game.get(t);
            c.classList.add(occupied ? 'cb-legal-capture' : 'cb-legal');
          }
        });
      }

      // 将军：高亮被将的王的格子
      if (game.in_check()) {
        var turn = game.turn();
        var board = game.board();
        board.forEach(function (row, rowIdx) {
          row.forEach(function (piece, colIdx) {
            if (piece && piece.type === 'k' && piece.color === turn) {
              var sq = FILES[colIdx] + RANKS[rowIdx];
              var c = view.boardEl.querySelector('[data-square="' + sq + '"]');
              if (c) c.classList.add('cb-check');
            }
          });
        });
      }
    }

    // ---- 点击格子 ----
    function onCellClick(square) {
      if (readonly || state.animating) return;
      var piece = game.get(square);

      // 已选中子，尝试走到 square
      if (state.selectedSquare) {
        // 如果 onSelect 已定义（思考教练模式），不自动走子，由外部接管
        if (options.onSelect && !options.onTarget) {
          // 点了同色另一子 → 改选
          if (piece && piece.color === game.turn()) {
            selectSquare(square);
            return;
          }
          // 点了合法目标 → 保持选中（不执行走子，由外部UI处理）
          if (state.legalTargets.indexOf(square) !== -1) {
            return;
          }
          // 否则取消选中
          clearSelection();
          return;
        }
        if (state.legalTargets.indexOf(square) !== -1) {
          if (options.onTarget) {
            options.onTarget({
              from: state.selectedSquare,
              to: square,
              piece: game.get(state.selectedSquare),
              targetPiece: piece,
              legalTargets: state.legalTargets.slice()
            });
            return;
          }
          tryMove(state.selectedSquare, square);
          return;
        }
        // 点了同色另一子 → 改选
        if (piece && piece.color === game.turn()) {
          selectSquare(square);
          return;
        }
        // 否则取消选中
        clearSelection();
        return;
      }

      // 未选中：选中本方棋子
      if (piece && piece.color === game.turn()) {
        selectSquare(square);
      }
    }

    function selectSquare(square) {
      state.selectedSquare = square;
      var moves = game.moves({ square: square, verbose: true });
      state.legalTargets = moves.map(function (m) { return m.to; });
      if (options.onSelect) {
        options.onSelect({ square: square, piece: game.get(square), legalTargets: state.legalTargets.slice() });
      }
      drawHighlights();
    }

    function clearSelection() {
      state.selectedSquare = null;
      state.legalTargets = [];
      drawHighlights();
    }

    // 走子（含升变处理）
    function tryMove(from, to) {
      var piece = game.get(from);
      var isPromotion = piece && piece.type === 'p' &&
        ((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'));

      if (isPromotion) {
        // 升变弹窗
        showPromotionDialog(piece.color, function (promoteTo) {
          doMove(from, to, promoteTo);
        });
      } else {
        doMove(from, to, undefined);
      }
    }

    function doMove(from, to, promotion) {
      var fenBefore = game.fen();
      var moveObj = { from: from, to: to, promotion: promotion };
      var move = game.move(moveObj);
      if (move) {
        var fenAfter = game.fen();
        state.lastMove = { from: from, to: to };
        clearSelection();
        rerender();
        // 音效(吃子/将军/将杀/普通)
        if (typeof Sound !== 'undefined') {
          if (game.in_checkmate()) Sound.play('mate');
          else if (game.in_check()) Sound.play('check');
          else if (move.captured) Sound.play('capture');
          else Sound.play('move');
        }
        if (options.onChange) {
          options.onChange({ game: game, from: from, to: to, move: move, fenBefore: fenBefore, fenAfter: fenAfter });
        }
      }
      return move;
    }

    // 升变选择对话框
    function showPromotionDialog(color, callback) {
      var overlay = document.createElement('div');
      overlay.className = 'cb-promo-overlay';
      var box = document.createElement('div');
      box.className = 'cb-promo-box';
      ['q', 'r', 'b', 'n'].forEach(function (t) {
        var btn = document.createElement('button');
        btn.className = 'cb-promo-btn';
        btn.innerHTML = CHESS_PIECES.get(t, color);
        btn.onclick = function () {
          overlay.remove();
          callback(t);
        };
        box.appendChild(btn);
      });
      overlay.appendChild(box);
      document.body.appendChild(overlay);
    }

    // ---- 外部 API ----
    // 绑定全屏按钮
    if (view.fsBtn) {
      view.fsBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        api.toggleFullscreen();
      });
    }
    var api = {
      rerender: rerender,
      getGame: function () { return game; },
      setGame: function (g) { game = g; state.lastMove = null; clearSelection(); rerender(); },
      setOrientation: function (o) { orientation = o; rerender(); },
      getOrientation: function () { return orientation; },
      setReadonly: function (r) {
        readonly = !!r;
        if (readonly) clearSelection();
        else drawHighlights();
      },
      // 外部强制走子（如 AI、演示回放）。
      // 注意：调用方需自行先 game.move()，本方法只同步棋盘视觉（不重复 move）。
      externalMove: function (from, to, promotion) {
        state.lastMove = { from: from, to: to };
        clearSelection();
        rerender();
        // AI/演示走子也播走子音效
        if (typeof Sound !== 'undefined') {
          if (game.in_checkmate()) Sound.play('mate');
          else if (game.in_check()) Sound.play('check');
          else if (game.get(to)) Sound.play('capture');
          else Sound.play('move');
        }
      },
      // 仅同步棋盘视觉到当前 game 状态（不触发 onChange，用于演示逐步重建）
      syncView: function (lastMove) {
        state.lastMove = lastMove || null;
        clearSelection();
        rerender();
      },
      clearLastMove: function () { state.lastMove = null; rerender(); },
      // 全屏沉浸模式切换
      toggleFullscreen: function () {
        var wrap = view.boardWrap;
        var existingOverlay = document.querySelector('.board-fullscreen-overlay');
        if (wrap.classList.contains('fullscreen')) {
          // 退出全屏
          wrap.classList.remove('fullscreen');
          if (existingOverlay) existingOverlay.remove();
          var hint = document.querySelector('.board-fullscreen-hint');
          if (hint) hint.remove();
        } else {
          // 进入全屏
          var overlay = document.createElement('div');
          overlay.className = 'board-fullscreen-overlay';
          overlay.addEventListener('click', function () { api.toggleFullscreen(); });
          document.body.appendChild(overlay);
          var hint = document.createElement('div');
          hint.className = 'board-fullscreen-hint';
          hint.textContent = '✕ ' + (typeof I18N !== 'undefined' && I18N.getLang() === 'zh' ? '退出全屏' : 'Exit fullscreen');
          hint.addEventListener('click', function (e) { e.stopPropagation(); api.toggleFullscreen(); });
          document.body.appendChild(hint);
          wrap.classList.add('fullscreen');
        }
      },
      isFullscreen: function () { return view.boardWrap.classList.contains('fullscreen'); }
    };

    rerender();
    return api;
  }

  return { mount: mount };
})();
