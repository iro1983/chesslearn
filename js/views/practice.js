/**
 * 练习区视图
 * 两个入口：对局训练（人机对弈）+ 自由探索（开局识别）
 */
var PracticeView = (function () {

  function render(container) {
    var lang = I18N.getLang();
    container.innerHTML =
      '<h1 class="page-title">' + (lang === 'zh' ? '练习' : 'Practice') + '</h1>' +
      '<div class="page-subtitle">' + (lang === 'zh' ? '通过实战和探索巩固所学' : 'Reinforce learning through play and exploration') + '</div>';

    // 两个大入口卡
    var grid = document.createElement('div');
    grid.className = 'path-grid';
    grid.style.marginBottom = '28px';

    var trainCard = document.createElement('div');
    trainCard.className = 'path-tile';
    trainCard.style.cursor = 'pointer';
    trainCard.innerHTML =
      '<div style="font-size:32px;margin-bottom:8px">♟</div>' +
      '<div class="tile-name">' + (lang === 'zh' ? '对局训练' : 'Play vs Computer') + '</div>' +
      '<div class="tile-name-en">' + (lang === 'zh' ? '与 AI 对弈，3 档难度' : 'Play AI at 3 levels') + '</div>';
    trainCard.onclick = function () { renderTrain(container); };

    var exploreCard = document.createElement('div');
    exploreCard.className = 'path-tile';
    exploreCard.style.cursor = 'pointer';
    exploreCard.innerHTML =
      '<div style="font-size:32px;margin-bottom:8px">🔍</div>' +
      '<div class="tile-name">' + (lang === 'zh' ? '自由探索' : 'Free Explore') + '</div>' +
      '<div class="tile-name-en">' + (lang === 'zh' ? '随意走子，实时识别开局' : 'Move freely, identify openings live') + '</div>';
    exploreCard.onclick = function () { renderExplore(container); };

    grid.appendChild(trainCard);
    grid.appendChild(exploreCard);
    container.appendChild(grid);
    return null;
  }

  // ============ 对局训练 ============
  // 级别描述表(与引擎 LEVELS 对齐,用于 UI 显示)
  var LEVEL_DESC = {
    1: { elo: 800,  zh: '初学 · 会犯错,适合刚学规则', en: 'Beginner · makes mistakes' },
    2: { elo: 1100, zh: '入门 · 懂基本战术', en: 'Novice · knows basic tactics' },
    3: { elo: 1400, zh: '初级 · 有一定棋力', en: 'Casual · some skill' },
    4: { elo: 1600, zh: '中级 · 适合大多数玩家', en: 'Intermediate · for most players' },
    5: { elo: 1800, zh: '高级 · 俱乐部水平', en: 'Advanced · club level' },
    6: { elo: 2000, zh: '专家 · 难以击败', en: 'Expert · hard to beat' },
    7: { elo: 2300, zh: '大师 · 接近完美', en: 'Master · near perfect' },
    8: { elo: 2600, zh: '顶满 · 世界冠军级', en: 'Max · world champion class' }
  };

  function renderTrain(container) {
    var lang = I18N.getLang();
    var game = new Chess();
    var boardApi = null;
    var playerColor = 'w';
    var level = 4;                 // 对手等级 1-8(对标 lichess)
    var stockfishEngine = null;    // Stockfish 引擎实例
    var sfReady = false;           // Stockfish 是否就绪
    var thinking = false;
    var gameStarted = false;
    var timerInt = null;
    var startTime = 0;

    container.innerHTML = '';
    var backBtn = mkBtn('← ' + (lang === 'zh' ? '返回练习' : 'Back'), function () { render(container); });
    backBtn.style.marginBottom = '16px';
    container.appendChild(backBtn);

    // 预启动 Stockfish（并行于设置面板，提升体验）
    if (typeof StockfishEngine !== 'undefined') {
      stockfishEngine = StockfishEngine.create();
      stockfishEngine.init(function (ok) {
        sfReady = !!ok;
        if (!ok) {
          // 降级提示
          var warn = document.getElementById('sfWarn');
          if (warn) warn.style.display = 'block';
          var badge = document.getElementById('engineBadge');
          if (badge) badge.textContent = lang === 'zh' ? '当前：内置轻量 AI（引擎加载失败）' : 'Now: Built-in AI (engine load failed)';
        }
      });
    }

    // 设置面板
    var setup = document.createElement('div');
    setup.className = 'card';
    setup.style.maxWidth = '520px';
    setup.innerHTML =
      '<h2 style="font-size:18px;font-weight:800;margin-bottom:16px">' + (lang === 'zh' ? '对局设置' : 'Game Setup') + '</h2>' +

      // 引擎说明
      '<div style="margin-bottom:16px">' +
        '<div id="engineBadge" style="font-size:12px;color:var(--text-muted)">' +
          (lang === 'zh' ? '⚡ Stockfish 16 引擎,8 个级别(对标 lichess)。级别1-3 在引擎未就绪时自动用内置 AI' : '⚡ Stockfish 16, 8 levels (like lichess). Levels 1-3 fall back to built-in AI if engine unavailable') +
        '</div>' +
        '<div id="sfWarn" style="display:none;font-size:12px;color:var(--warning);margin-top:6px;padding:8px;background:#fef5e7;border-radius:6px">' +
          (lang === 'zh'
            ? '⚠ Stockfish 未就绪。<b>解决:运行 <code>python serve.py</code> 访问 localhost:8765</b>。当前用内置 AI 代替。'
            : '⚠ Stockfish not ready. <b>Fix: run <code>python serve.py</code> then visit localhost:8765</b>. Using built-in AI.') +
        '</div>' +
      '</div>' +

      // 级别 1-8 档位(对标 lichess)+ 对应 ELO 显示
      '<div id="eloBox" style="margin-bottom:16px">' +
        '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px">' +
          '<span style="font-weight:700">' + (lang === 'zh' ? '对手等级' : 'Opponent Level') + '</span>' +
          '<span style="font-size:14px;color:var(--text-muted)">' + (lang === 'zh' ? '≈ ELO ' : '≈ ELO ') + '<b id="eloValue" style="color:var(--green-dark)">1600</b></span>' +
        '</div>' +
        '<div class="option-group" id="levelQuick">' +
          '<button class="option-btn" data-level="1">1</button>' +
          '<button class="option-btn" data-level="2">2</button>' +
          '<button class="option-btn" data-level="3">3</button>' +
          '<button class="option-btn active" data-level="4">4</button>' +
          '<button class="option-btn" data-level="5">5</button>' +
          '<button class="option-btn" data-level="6">6</button>' +
          '<button class="option-btn" data-level="7">7</button>' +
          '<button class="option-btn" data-level="8">8</button>' +
        '</div>' +
        '<div style="font-size:12px;color:var(--text-secondary);margin-top:8px" id="levelDesc">' + (lang === 'zh' ? '中级 · 适合大多数玩家' : 'Intermediate · for most players') + '</div>' +
      '</div>' +

      // 执棋方
      '<div style="margin-bottom:20px"><div style="font-weight:700;margin-bottom:8px">' + (lang === 'zh' ? '执棋方' : 'Play as') + '</div>' +
        '<div class="option-group" id="trainColor">' +
          '<button class="option-btn active" data-color="w">' + (lang === 'zh' ? '执白 ♔' : 'White ♔') + '</button>' +
          '<button class="option-btn" data-color="b">' + (lang === 'zh' ? '执黑 ♚' : 'Black ♚') + '</button>' +
        '</div>' +
      '</div>' +
      '<button class="btn btn-primary btn-lg" id="trainStart" style="width:100%">' + (lang === 'zh' ? '开始对局 ▶' : 'Start Game ▶') + '</button>';
    container.appendChild(setup);

    // 级别 1-8 选择(对标 lichess)
    setup.querySelector('#levelQuick').onclick = function (e) {
      var b = e.target.closest('[data-level]'); if (!b) return;
      level = parseInt(b.dataset.level, 10);
      setup.querySelectorAll('#levelQuick .option-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
      // 更新 ELO 显示 + 级别描述
      var info = StockfishEngine ? StockfishEngine.create().getLevelInfo(level) : null;
      // getLevelInfo 是静态的,直接从引擎拿
      var eloEl = document.getElementById('eloValue');
      var descEl = document.getElementById('levelDesc');
      var cfg = LEVEL_DESC[level] || LEVEL_DESC[4];
      if (eloEl) eloEl.textContent = cfg.elo;
      if (descEl) descEl.textContent = (lang === 'zh' ? cfg.zh : cfg.en);
    };

    setup.querySelector('#trainColor').onclick = function (e) {
      var b = e.target.closest('[data-color]'); if (!b) return;
      playerColor = b.dataset.color;
      setup.querySelectorAll('#trainColor .option-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
    };
    setup.querySelector('#trainStart').onclick = startGame;

    function startGame() {
      gameStarted = true;
      game.reset();
      setup.remove();

      var layout = document.createElement('div');
      layout.className = 'lesson-layout';
      var boardPanel = document.createElement('div');
      boardPanel.className = 'lesson-board-panel';
      var status = document.createElement('div');
      status.className = 'status-bar';
      status.id = 'trainStatus';
      var boardContainer = document.createElement('div');
      boardContainer.id = 'trainBoard';
      var timerEl = document.createElement('div');
      timerEl.style.cssText = 'font-size:13px;color:var(--text-secondary);font-weight:700';
      var ctrl = document.createElement('div');
      ctrl.className = 'btn-row';
      var undoBtn = mkBtn(lang === 'zh' ? '悔棋' : 'Undo', doUndo);
      var resignBtn = mkBtn(lang === 'zh' ? '认输' : 'Resign', doResign);
      ctrl.append(undoBtn, resignBtn);
      boardPanel.append(status, boardContainer, timerEl, ctrl);

      var side = document.createElement('div');
      side.className = 'lesson-side';
      var mlt = document.createElement('div');
      mlt.style.cssText = 'font-weight:800;font-size:13px;margin-bottom:8px';
      mlt.textContent = lang === 'zh' ? '走棋记录' : 'Moves';
      var ml = document.createElement('div');
      ml.className = 'move-list';
      ml.style.maxHeight = '340px';
      side.append(mlt, ml);

      layout.append(boardPanel, side);
      container.appendChild(layout);

      boardApi = ChessBoard.mount(boardContainer, {
        game: game,
        orientation: playerColor === 'w' ? 'white' : 'black',
        onChange: onPlayerMove
      });
      startTime = Date.now();
      timerInt = setInterval(function () {
        var sec = Math.floor((Date.now() - startTime) / 1000);
        timerEl.textContent = '⏱ ' + String(Math.floor(sec/60)).padStart(2,'0') + ':' + String(sec%60).padStart(2,'0');
      }, 1000);

      updateStatus();
      updateML();
      if (playerColor === 'b') setTimeout(aiMove, 500);
    }

    function onPlayerMove() {
      updateStatus(); updateML();
      if (game.game_over()) { endGame(); return; }
      if (game.turn() !== playerColor) setTimeout(aiMove, 300);
    }

    function aiMove() {
      if (!gameStarted || game.game_over()) return;
      thinking = true;
      document.getElementById('trainStatus').innerHTML = '<span class="turn-dot ' + (game.turn()==='w'?'white':'black') + '"></span>' + (lang === 'zh' ? 'AI 思考中…' : 'AI thinking...');

      // 判断是否用 Stockfish:级别 4-8 且引擎就绪时用 Stockfish
      // 级别 1-3 或引擎未就绪 → 用 Minimax(级别映射 easy/medium/hard)
      var canUseSF = level >= 4 && sfReady && stockfishEngine && stockfishEngine.isReady();
      if (canUseSF) {
        stockfishEngine.setLevel(level);
        stockfishEngine.findBestMove(game.fen(), function (uciMove) {
          thinking = false;
          if (uciMove) {
            var from = uciMove.substring(0, 2);
            var to = uciMove.substring(2, 4);
            var promo = uciMove.length > 4 ? uciMove.substring(4, 5) : undefined;
            var m = game.move({ from: from, to: to, promotion: promo });
            if (m) {
              boardApi.externalMove(m.from, m.to);
              updateStatus(); updateML();
              if (game.game_over()) endGame();
              return;
            }
          }
          fallbackMinimax();
        });
      } else {
        // 级别 1-3 或引擎未就绪 → Minimax
        if (level >= 4 && !sfReady) {
          App.toast(lang === 'zh' ? 'Stockfish 未就绪,用内置 AI(运行 serve.py 启用)' : 'Stockfish not ready, using built-in AI', 'error');
        }
        fallbackMinimax();
      }
    }

    // Minimax 兜底:级别 1-3 用对应难度,4+ 用 hard
    function fallbackMinimax() {
      setTimeout(function () {
        var mmLevel = level <= 2 ? 'easy' : (level === 3 ? 'medium' : 'hard');
        var mv = ChessAI.getMove(game, mmLevel);
        thinking = false;
        if (mv) {
          var m = game.move({ from: mv.from, to: mv.to, promotion: mv.promotion });
          if (m) {
            boardApi.externalMove(m.from, m.to);
            updateStatus(); updateML();
            if (game.game_over()) endGame();
          }
        }
      }, 100);
    }

    function updateStatus() {
      if (thinking) return;
      var turn = game.turn() === 'w' ? 'white' : 'black';
      var dot = '<span class="turn-dot ' + turn + '"></span>';
      var s = document.getElementById('trainStatus');
      if (game.in_checkmate()) {
        var winner = game.turn() === playerColor ? (lang === 'zh' ? 'AI' : 'AI') : (lang === 'zh' ? '你' : 'You');
        s.innerHTML = (lang === 'zh' ? '将杀！' + winner + '获胜' : 'Checkmate! ' + winner + ' wins');
      } else if (game.in_stalemate()) s.textContent = lang === 'zh' ? '逼和' : 'Stalemate';
      else if (game.in_draw()) s.textContent = lang === 'zh' ? '和棋' : 'Draw';
      else if (game.in_check()) s.innerHTML = dot + (lang === 'zh' ? '将军！' : 'Check!');
      else {
        var isPlayer = game.turn() === playerColor;
        s.innerHTML = dot + (isPlayer ? (lang === 'zh' ? '轮到你' : 'Your move') : (turn==='white'?(lang==='zh'?'白方':'White'):(lang==='zh'?'黑方':'Black')));
      }
    }
    function updateML() {
      var h = game.history();
      var s = '<table>';
      for (var i = 0; i < h.length; i += 2) s += '<tr><td>' + (i/2+1) + '.</td><td>' + ChessZH.sanToZh(h[i]) + '</td><td>' + (h[i+1]?ChessZH.sanToZh(h[i+1]):'') + '</td></tr>';
      s += '</table>';
      var ml = container.querySelector('.move-list');
      if (ml) { ml.innerHTML = s; ml.scrollTop = ml.scrollHeight; }
    }
    function doUndo() {
      if (!gameStarted || thinking) return;
      var n = game.turn() === playerColor ? 2 : 1;
      for (var i = 0; i < n; i++) game.undo();
      boardApi.setGame(game);
      updateStatus(); updateML();
    }
    function doResign() {
      if (!gameStarted || !confirm(lang === 'zh' ? '确定认输？' : 'Resign?')) return;
      endGame('resign');
    }
    function endGame(reason) {
      if (timerInt) { clearInterval(timerInt); timerInt = null; }
      gameStarted = false;
      var result;
      if (reason === 'resign') result = 'lose';
      else if (game.in_checkmate()) result = game.turn() === playerColor ? 'lose' : 'win';
      else result = 'draw';
      Storage.recordGame(result, game.history().length, 'Level ' + level + ' (ELO ~' + (LEVEL_DESC[level]||LEVEL_DESC[4]).elo + ')');
      App.toast((lang === 'zh' ? '对局结束：' : 'Game over: ') + (result==='win'?(lang==='zh'?'你赢了':'You win'):(result==='lose'?(lang==='zh'?'AI 获胜':'AI wins'):(lang==='zh'?'和棋':'Draw'))), result==='win'?'success':'error');
    }
  }

  // ============ 自由探索 ============
  function renderExplore(container) {
    var lang = I18N.getLang();
    var game = new Chess();
    container.innerHTML = '';
    var backBtn = mkBtn('← ' + (lang === 'zh' ? '返回练习' : 'Back'), function () { render(container); });
    backBtn.style.marginBottom = '16px';
    container.appendChild(backBtn);

    var layout = document.createElement('div');
    layout.className = 'lesson-layout';
    var boardPanel = document.createElement('div');
    boardPanel.className = 'lesson-board-panel';
    var status = document.createElement('div');
    status.className = 'status-bar';
    status.id = 'expStatus';
    var boardContainer = document.createElement('div');
    boardContainer.id = 'expBoard';
    var ctrl = document.createElement('div');
    ctrl.className = 'btn-row';
    var undoBtn = mkBtn(lang === 'zh' ? '悔棋' : 'Undo', function () {
      game.undo();
      boardApi.setGame(game);
      update();
    });
    var resetBtn = mkBtn(lang === 'zh' ? '重置' : 'Reset', function () {
      game.reset();
      boardApi.setGame(game);
      update();
    });
    var flipBtn = mkBtn(lang === 'zh' ? '翻转' : 'Flip', function () {
      boardApi.setOrientation(boardApi.getOrientation() === 'white' ? 'black' : 'white');
    });
    ctrl.append(undoBtn, resetBtn, flipBtn);
    boardPanel.append(status, boardContainer, ctrl);

    var side = document.createElement('div');
    side.className = 'lesson-side';
    var recBox = document.createElement('div');
    recBox.className = 'objective-box';
    side.appendChild(recBox);
    var mlt = document.createElement('div');
    mlt.style.cssText = 'font-weight:800;font-size:13px;margin:14px 0 8px';
    mlt.textContent = lang === 'zh' ? '走棋记录' : 'Moves';
    var ml = document.createElement('div');
    ml.className = 'move-list';
    ml.style.maxHeight = '220px';
    side.append(mlt, ml);

    layout.append(boardPanel, side);
    container.appendChild(layout);

    var boardApi = ChessBoard.mount(boardContainer, { game: game, onChange: function () { update(); } });

    function update() {
      var sans = game.history();
      var turn = game.turn() === 'w' ? 'white' : 'black';
      var dot = '<span class="turn-dot ' + turn + '"></span>';
      if (game.in_checkmate()) status.innerHTML = lang === 'zh' ? '将杀！' : 'Checkmate!';
      else if (game.in_check()) status.innerHTML = dot + (lang === 'zh' ? '将军！' : 'Check!');
      else status.innerHTML = dot + (turn==='white'?(lang==='zh'?'白方行棋':'White to move'):(lang==='zh'?'黑方行棋':'Black to move'));

      // 开局识别
      var r = OpeningExplorer.lookup(sans);
      if (!r.matched || sans.length === 0) {
        recBox.innerHTML =
          '<div class="objective-label">' + (lang === 'zh' ? '局面诊断' : 'POSITION') + '</div>' +
          '<div class="objective-text" style="font-size:14px;color:var(--text-muted)">' +
            (sans.length === 0 ? (lang === 'zh' ? '起始局面，开始走子' : 'Start position, make a move') : (lang === 'zh' ? '不在开局库中' : 'Not in opening book')) +
          '</div>';
      } else {
        var fullOp = OPENINGS.filter(function (o) { return o.id === r.opening.openingId; })[0];
        var name = lang === 'zh' ? r.opening.name : r.opening.nameEn;
        var stat, color;
        if (r.onTheory) { stat = lang === 'zh' ? '✓ 符合理论' : '✓ On theory'; color = 'var(--green-dark)'; }
        else { stat = lang === 'zh' ? '! 偏离理论' : '! Deviated'; color = 'var(--warning)'; }
        var theoryNext = (r.onTheory && r.nextTheoryMoves.length) ? '<div style="margin-top:8px;font-size:13px">' + (lang === 'zh' ? '理论下一步：<b>' : 'Next theory: <b>') + r.nextTheoryMoves[0] + '</b></div>' : '';
        recBox.innerHTML =
          '<div class="objective-label" style="color:' + color + '">' + stat + '</div>' +
          '<div class="objective-text">' + name + '</div>' +
          theoryNext;
      }

      // 走棋记录
      var s = '<table>';
      for (var i = 0; i < sans.length; i += 2) s += '<tr><td>' + (i/2+1) + '.</td><td>' + sans[i] + '</td><td>' + (sans[i+1]||'') + '</td></tr>';
      s += '</table>';
      ml.innerHTML = s;
      ml.scrollTop = ml.scrollHeight;
    }
    update();
  }

  function mkBtn(text, onClick) {
    var b = document.createElement('button');
    b.className = 'btn';
    b.textContent = text;
    b.onclick = onClick;
    return b;
  }

  return { render: render };
})();
