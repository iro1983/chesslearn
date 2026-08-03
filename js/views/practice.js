/**
 * 练习区视图
 * 两个入口：对局训练（人机对弈）+ 自由探索（开局识别）
 */
var PracticeView = (function () {
  var activeDestroy = null;

  function render(container) {
    if (activeDestroy) {
      activeDestroy();
      activeDestroy = null;
    }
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

    var coachCard = document.createElement('div');
    coachCard.className = 'path-tile';
    coachCard.style.cursor = 'pointer';
    coachCard.style.borderColor = '#7c3aed';
    coachCard.innerHTML =
      '<div style="font-size:32px;margin-bottom:8px">🧠</div>' +
      '<div class="tile-name">' + (lang === 'zh' ? '思考教练' : 'Thinking Coach') + '</div>' +
      '<div class="tile-name-en">' + (lang === 'zh' ? '选子分析 · 候选着评估 · 复盘' : 'Analyze pieces, evaluate candidates, review') + '</div>';
    coachCard.onclick = function () { renderCoach(container); };

    var exploreCard = document.createElement('div');
    exploreCard.className = 'path-tile';
    exploreCard.style.cursor = 'pointer';
    exploreCard.innerHTML =
      '<div style="font-size:32px;margin-bottom:8px">🔍</div>' +
      '<div class="tile-name">' + (lang === 'zh' ? '自由探索' : 'Free Explore') + '</div>' +
      '<div class="tile-name-en">' + (lang === 'zh' ? '随意走子，实时识别开局' : 'Move freely, identify openings live') + '</div>';
    exploreCard.onclick = function () { renderExplore(container); };

    grid.appendChild(trainCard);
    grid.appendChild(coachCard);
    grid.appendChild(exploreCard);
    container.appendChild(grid);
    return {
      destroy: function () {
        if (activeDestroy) {
          activeDestroy();
          activeDestroy = null;
        }
      }
    };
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
    var useEngine = 'stockfish';   // 'stockfish' 或 'minimax'
    var sfLevel = 4;               // Stockfish 级别 1-8
    var mmDifficulty = 'medium';   // Minimax 难度 easy/medium/hard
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

      // 引擎选择(独立控件)
      '<div style="margin-bottom:16px">' +
        '<div style="font-weight:700;margin-bottom:8px">' + (lang === 'zh' ? '对手引擎' : 'Engine') + '</div>' +
        '<div class="option-group" id="engineSel">' +
          '<button class="option-btn active" data-engine="stockfish">⚡ Stockfish 16</button>' +
          '<button class="option-btn" data-engine="minimax">' + (lang === 'zh' ? '🐢 内置 Minimax' : '🐢 Built-in') + '</button>' +
        '</div>' +
        '<div id="sfWarn" style="display:none;font-size:12px;color:var(--warning);margin-top:6px;padding:8px;background:#fef5e7;border-radius:6px">' +
          (lang === 'zh' ? '⚠ Stockfish 未就绪。用 <code>python serve.py</code> 启动,或选 Minimax' : '⚠ Stockfish not ready. Use <code>serve.py</code> or pick Minimax') +
        '</div>' +
      '</div>' +

      // Stockfish 级别(1-8)
      '<div id="sfLevelBox" style="margin-bottom:16px">' +
        '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px">' +
          '<span style="font-weight:700">Stockfish ' + (lang === 'zh' ? '等级' : 'Level') + '</span>' +
          '<span style="font-size:13px;color:var(--text-muted)">≈ ELO <b id="eloValue" style="color:var(--green-dark)">1600</b></span>' +
        '</div>' +
        '<div class="option-group" id="sfLevels">' +
          '<button class="option-btn" data-sflvl="1">1</button>' +
          '<button class="option-btn" data-sflvl="2">2</button>' +
          '<button class="option-btn" data-sflvl="3">3</button>' +
          '<button class="option-btn active" data-sflvl="4">4</button>' +
          '<button class="option-btn" data-sflvl="5">5</button>' +
          '<button class="option-btn" data-sflvl="6">6</button>' +
          '<button class="option-btn" data-sflvl="7">7</button>' +
          '<button class="option-btn" data-sflvl="8">8</button>' +
        '</div>' +
        '<div style="font-size:12px;color:var(--text-secondary);margin-top:6px" id="sfLevelDesc">' + (lang === 'zh' ? '中级 · 适合大多数玩家' : 'Intermediate') + '</div>' +
      '</div>' +

      // Minimax 难度(3 档)
      '<div id="mmLevelBox" style="display:none;margin-bottom:16px">' +
        '<div style="font-weight:700;margin-bottom:8px">Minimax ' + (lang === 'zh' ? '难度' : 'Difficulty') + '</div>' +
        '<div class="option-group" id="mmLevels">' +
          '<button class="option-btn" data-mmlvl="easy">' + (lang === 'zh' ? '简单' : 'Easy') + '</button>' +
          '<button class="option-btn active" data-mmlvl="medium">' + (lang === 'zh' ? '中等' : 'Medium') + '</button>' +
          '<button class="option-btn" data-mmlvl="hard">' + (lang === 'zh' ? '困难' : 'Hard') + '</button>' +
        '</div>' +
        '<div style="font-size:12px;color:var(--text-muted);margin-top:6px">' + (lang === 'zh' ? '内置 AI,无需引擎,秒启动' : 'Built-in AI, no engine needed') + '</div>' +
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

    // 引擎选择切换
    setup.querySelector('#engineSel').onclick = function (e) {
      var b = e.target.closest('[data-engine]'); if (!b) return;
      useEngine = b.dataset.engine;
      setup.querySelectorAll('#engineSel .option-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
      // 显示对应的级别控件
      var sfBox = document.getElementById('sfLevelBox');
      var mmBox = document.getElementById('mmLevelBox');
      if (useEngine === 'stockfish') {
        sfBox.style.display = 'block'; mmBox.style.display = 'none';
      } else {
        sfBox.style.display = 'none'; mmBox.style.display = 'block';
      }
    };

    // Stockfish 级别选择
    setup.querySelector('#sfLevels').onclick = function (e) {
      var b = e.target.closest('[data-sflvl]'); if (!b) return;
      sfLevel = parseInt(b.dataset.sflvl, 10);
      setup.querySelectorAll('#sfLevels .option-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
      var cfg = LEVEL_DESC[sfLevel] || LEVEL_DESC[4];
      var eloEl = document.getElementById('eloValue');
      var descEl = document.getElementById('sfLevelDesc');
      if (eloEl) eloEl.textContent = cfg.elo;
      if (descEl) descEl.textContent = (lang === 'zh' ? cfg.zh : cfg.en);
    };

    // Minimax 难度选择
    setup.querySelector('#mmLevels').onclick = function (e) {
      var b = e.target.closest('[data-mmlvl]'); if (!b) return;
      mmDifficulty = b.dataset.mmlvl;
      setup.querySelectorAll('#mmLevels .option-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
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

      // 引擎选择:用户选 Stockfish 就用 Stockfish(所有级别),选 Minimax 就用 Minimax
      if (useEngine === 'stockfish' && sfReady && stockfishEngine && stockfishEngine.isReady()) {
        stockfishEngine.setLevel(sfLevel);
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
          // Stockfish 返回无效,临时降级 Minimax
          fallbackMinimax();
        });
      } else {
        // 用 Minimax(用户主动选的,或 Stockfish 没就绪)
        if (useEngine === 'stockfish' && !sfReady) {
          App.toast(lang === 'zh' ? 'Stockfish 未就绪,用 Minimax(serve.py 启用 Stockfish)' : 'Stockfish not ready, using Minimax', 'error');
        }
        fallbackMinimax();
      }
    }

    // Minimax 走子(用用户选的难度)
    function fallbackMinimax() {
      setTimeout(function () {
        var mv = ChessAI.getMove(game, mmDifficulty);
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
      var detail = useEngine === 'stockfish'
        ? 'Stockfish L' + sfLevel + ' (~' + (LEVEL_DESC[sfLevel]||LEVEL_DESC[4]).elo + ')'
        : 'Minimax ' + mmDifficulty;
      Storage.recordGame(result, game.history().length, detail);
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

  // ============ 思考教练 ============
  function renderCoach(container) {
    var lang = I18N.getLang();
    var game = new Chess();
    var boardApi = null;
    var playerColor = 'w';
    var useEngine = 'stockfish';
    var sfLevel = 4;
    var mmDifficulty = 'medium';
    // 默认直接对局：点击起点和终点即可走子，AI 自动回应；引导分析仍可切换。
    var trainingMode = 'FREE';
    var coachState = CoachCore.createInitialState();
    var stockfishEngine = null;
    var sfReady = false;
    var thinking = false;
    var gameStarted = false;
    var timerInt = null;
    var startTime = 0;
    var analysisPanel = null;
    var lectureTimeout = null;
    var analysisBusy = false;
    var requestSerial = 0;
    var sessionSerial = 0;
    var sessionAlive = true;
    var pendingRequest = null;
    var undoBtn = null;
    var resignBtn = null;
    var aiTimer = null;

    function invalidatePendingRequests(stopEngine) {
      requestSerial++;
      pendingRequest = null;
      analysisBusy = false;
      if (stopEngine && stockfishEngine && stockfishEngine.stop) stockfishEngine.stop();
      if (lectureTimeout) {
        clearTimeout(lectureTimeout);
        lectureTimeout = null;
      }
      if (coachState) {
        coachState.lectureStreaming = false;
        coachState.lectureSource = '';
        coachState.lectureText = '';
      }
    }

    function newRequest(kind, fen, extra) {
      var token = {
        serial: ++requestSerial,
        session: sessionSerial,
        kind: kind,
        fen: fen,
        extra: extra || {}
      };
      pendingRequest = token;
      return token;
    }

    function isCurrentRequest(token) {
      return !!token && sessionAlive && token.session === sessionSerial &&
        token.serial === requestSerial;
    }

    function isCurrentSession(token) {
      return sessionAlive && token && token.session === sessionSerial;
    }

    function setAnalysisBusy(value) {
      analysisBusy = !!value;
      if (undoBtn) undoBtn.disabled = analysisBusy || thinking || !gameStarted;
      if (resignBtn) resignBtn.disabled = !gameStarted;
      if (boardApi && boardApi.setReadonly) {
        // 引擎分析和 LLM 讲解是旁路任务，不能锁住棋盘；只有 AI 回合/未开始时禁用。
        boardApi.setReadonly(thinking || !gameStarted ||
          (trainingMode === 'GUIDED' && game.turn() !== playerColor));
      }
    }

    function recordMove(fenBefore, move, fenAfter) {
      if (!move) return null;
      return {
        from: move.from,
        to: move.to,
        promotion: move.promotion,
        san: move.san,
        fenBefore: fenBefore,
        fenAfter: fenAfter,
        color: move.color
      };
    }

    // 直接对局仍然保留“最佳走法”提示，但不把它变成确认步骤。
    // 使用本地 Minimax 计算，LLM 或网络故障不会影响棋盘操作。
    function refreshFreeBestAnalysis() {
      coachState.freeBestAnalysis = null;
      if (!gameStarted || trainingMode !== 'FREE' || game.turn() !== playerColor) return;

      var fen = game.fen();
      var move = null;
      try { move = ChessAI.getMove(game, mmDifficulty); } catch (e) { move = null; }
      if (!move) return;

      var uci = move.from + move.to + (move.promotion || '');
      var applied = CoachAnalysis.applyMove(fen, uci);
      if (!applied) return;
      var piece = game.get(move.from);
      var best = CoachCore.createPieceMoveScore(
        uci,
        move.to,
        move.san || uci,
        0,
        null,
        0,
        CoachCore.MoveQuality.BEST,
        !!move.captured,
        !!move.san && (move.san.indexOf('+') >= 0 || move.san.indexOf('#') >= 0),
        []
      );
      coachState.freeBestAnalysis = CoachCore.createPieceAnalysis(
        '',
        fen,
        move.from,
        piece ? CoachCore.pieceChineseName(piece) : '棋子',
        playerColor,
        best,
        [best],
        [],
        0,
        '本地引擎建议；你仍可直接走自己的棋，不需要确认。'
      );
      coachState.freeBestAnalysis.fenAfter = applied.fen;
    }

    function cleanupCoach() {
      sessionAlive = false;
      invalidatePendingRequests(true);
      if (timerInt) { clearInterval(timerInt); timerInt = null; }
      if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
      if (stockfishEngine && stockfishEngine.quit) stockfishEngine.quit();
      stockfishEngine = null;
      if (activeDestroy === cleanupCoach) activeDestroy = null;
    }

    activeDestroy = cleanupCoach;

    container.innerHTML = '';
    var backBtn = mkBtn('← ' + (lang === 'zh' ? '返回练习' : 'Back'), function () {
      cleanupCoach();
      render(container);
    });
    backBtn.style.marginBottom = '16px';
    container.appendChild(backBtn);

    // 预启动 Stockfish
    if (typeof StockfishEngine !== 'undefined') {
      stockfishEngine = StockfishEngine.create();
      stockfishEngine.init(function (ok) {
        sfReady = !!ok;
        if (!ok) {
          var warn = document.getElementById('coachSfWarn');
          if (warn) warn.style.display = 'block';
        }
      });
    }

    // 设置面板
    var setup = document.createElement('div');
    setup.className = 'card';
    setup.style.maxWidth = '520px';
    setup.innerHTML =
      '<h2 style="font-size:18px;font-weight:800;margin-bottom:16px">🧠 ' + (lang === 'zh' ? '思考教练设置' : 'Coach Setup') + '</h2>' +

      // 训练模式
      '<div style="margin-bottom:16px">' +
        '<div style="font-weight:700;margin-bottom:8px">' + (lang === 'zh' ? '训练模式' : 'Training Mode') + '</div>' +
        '<div class="option-group" id="coachMode">' +
          '<button class="option-btn active" data-mode="FREE">' + (lang === 'zh' ? '🎮 直接对局' : 'Direct game') + '</button>' +
          '<button class="option-btn" data-mode="GUIDED">' + (lang === 'zh' ? '🎯 引导分析' : 'Guided analysis') + '</button>' +
        '</div>' +
        '<div style="font-size:12px;color:var(--text-muted);margin-top:6px">' +
          (lang === 'zh' ? '直接对局：点击起点和终点即可走子，AI 自动回应；引导分析：选子后分析并确认' : 'Direct game: click a piece and destination; AI replies automatically. Guided: analyze and confirm moves.') +
        '</div>' +
      '</div>' +

      // 引擎选择
      '<div style="margin-bottom:16px">' +
        '<div style="font-weight:700;margin-bottom:8px">' + (lang === 'zh' ? '对手引擎' : 'Engine') + '</div>' +
        '<div class="option-group" id="coachEngineSel">' +
          '<button class="option-btn active" data-engine="stockfish">⚡ Stockfish 16</button>' +
          '<button class="option-btn" data-engine="minimax">' + (lang === 'zh' ? '🐢 内置 Minimax' : '🐢 Built-in') + '</button>' +
        '</div>' +
        '<div id="coachSfWarn" style="display:none;font-size:12px;color:var(--warning);margin-top:6px;padding:8px;background:#fef5e7;border-radius:6px">' +
          (lang === 'zh' ? '⚠ Stockfish 未就绪，请选 Minimax 或启动 serve.py' : '⚠ Stockfish not ready. Pick Minimax or use serve.py') +
        '</div>' +
      '</div>' +

      // Stockfish 级别
      '<div id="coachSfLevelBox" style="margin-bottom:16px">' +
        '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px">' +
          '<span style="font-weight:700">Stockfish ' + (lang === 'zh' ? '等级' : 'Level') + '</span>' +
          '<span style="font-size:13px;color:var(--text-muted)">≈ ELO <b id="coachEloValue" style="color:var(--green-dark)">1600</b></span>' +
        '</div>' +
        '<div class="option-group" id="coachSfLevels">' +
          '<button class="option-btn" data-sflvl="1">1</button>' +
          '<button class="option-btn" data-sflvl="2">2</button>' +
          '<button class="option-btn" data-sflvl="3">3</button>' +
          '<button class="option-btn active" data-sflvl="4">4</button>' +
          '<button class="option-btn" data-sflvl="5">5</button>' +
          '<button class="option-btn" data-sflvl="6">6</button>' +
          '<button class="option-btn" data-sflvl="7">7</button>' +
          '<button class="option-btn" data-sflvl="8">8</button>' +
        '</div>' +
        '<div style="font-size:12px;color:var(--text-secondary);margin-top:6px" id="coachSfLevelDesc">' + (lang === 'zh' ? '中级 · 适合大多数玩家' : 'Intermediate') + '</div>' +
      '</div>' +

      // Minimax 难度
      '<div id="coachMmLevelBox" style="display:none;margin-bottom:16px">' +
        '<div style="font-weight:700;margin-bottom:8px">Minimax ' + (lang === 'zh' ? '难度' : 'Difficulty') + '</div>' +
        '<div class="option-group" id="coachMmLevels">' +
          '<button class="option-btn" data-mmlvl="easy">' + (lang === 'zh' ? '简单' : 'Easy') + '</button>' +
          '<button class="option-btn active" data-mmlvl="medium">' + (lang === 'zh' ? '中等' : 'Medium') + '</button>' +
          '<button class="option-btn" data-mmlvl="hard">' + (lang === 'zh' ? '困难' : 'Hard') + '</button>' +
        '</div>' +
      '</div>' +

      // 执棋方
      '<div style="margin-bottom:16px"><div style="font-weight:700;margin-bottom:8px">' + (lang === 'zh' ? '执棋方' : 'Play as') + '</div>' +
        '<div class="option-group" id="coachColor">' +
          '<button class="option-btn active" data-color="w">' + (lang === 'zh' ? '执白 ♔' : 'White ♔') + '</button>' +
          '<button class="option-btn" data-color="b">' + (lang === 'zh' ? '执黑 ♚' : 'Black ♚') + '</button>' +
        '</div>' +
      '</div>' +

      // LLM 配置（折叠）
      '<div style="margin-bottom:16px">' +
        '<details open style="font-size:13px">' +
          '<summary style="cursor:pointer;font-weight:700;color:var(--text-secondary)">' + (lang === 'zh' ? '🤖 AI 讲解设置（可选）' : '🤖 AI Explanation (optional)') + '</summary>' +
          '<div style="margin-top:8px;padding:12px;background:var(--bg-alt);border-radius:var(--radius-sm)">' +
            '<div style="margin-bottom:8px">' +
              '<label style="font-weight:600;font-size:12px">' + (lang === 'zh' ? '提供商' : 'Provider') + '</label>' +
              '<select id="coachLlmProvider" style="width:100%;padding:6px;border:1px solid var(--border);border-radius:4px;font-size:13px;margin-top:4px">' +
                '<option value="sensenova">商汤 SenseNova · DeepSeek V4 Flash</option>' +
                '<option value="">— ' + (lang === 'zh' ? '关闭' : 'Disabled') + ' —</option>' +
              '</select>' +
            '</div>' +
            '<div style="margin-bottom:8px">' +
              '<label style="font-weight:600;font-size:12px">API Key</label>' +
              '<input type="password" id="coachLlmKey" style="width:100%;padding:6px;border:1px solid var(--border);border-radius:4px;font-size:13px;margin-top:4px" placeholder="sk-...">' +
              '<div id="coachLlmFixedHint" style="font-size:11px;color:var(--text-secondary);line-height:1.5;margin-top:5px">' + (lang === 'zh' ? '商汤配置已固定，输入 API Key 即可。' : 'SenseNova endpoint and model are fixed; enter your API key.') + '</div>' +
              '<div style="display:flex;gap:8px;align-items:center;margin-top:8px">' +
                '<button type="button" class="btn btn-secondary" id="coachLlmTest">' + (lang === 'zh' ? '测试连接' : 'Test connection') + '</button>' +
                '<span id="coachLlmTestStatus" style="font-size:12px;color:var(--text-secondary)"></span>' +
              '</div>' +
            '</div>' +
            '<div id="coachLlmUrlRow" style="margin-bottom:8px;display:none">' +
              '<label style="font-weight:600;font-size:12px">Base URL ' + (lang === 'zh' ? '（可选）' : '(optional)') + '</label>' +
              '<input type="text" id="coachLlmUrl" style="width:100%;padding:6px;border:1px solid var(--border);border-radius:4px;font-size:13px;margin-top:4px" placeholder="https://...">' +
            '</div>' +
            '<div id="coachLlmModelRow" style="margin-bottom:8px;display:none">' +
              '<label style="font-weight:600;font-size:12px">' + (lang === 'zh' ? '模型名（可选）' : 'Model (optional)') + '</label>' +
              '<input type="text" id="coachLlmModel" style="width:100%;padding:6px;border:1px solid var(--border);border-radius:4px;font-size:13px;margin-top:4px" placeholder="gpt-4o-mini">' +
            '</div>' +
          '</div>' +
        '</details>' +
      '</div>' +

      '<button class="btn btn-primary btn-lg" id="coachStart" style="width:100%">' + (lang === 'zh' ? '开始教练模式 ▶' : 'Start Coach ▶') + '</button>';
    container.appendChild(setup);

    // 绑定事件
    setup.querySelector('#coachMode').onclick = function (e) {
      var b = e.target.closest('[data-mode]'); if (!b) return;
      trainingMode = b.dataset.mode;
      setup.querySelectorAll('#coachMode .option-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
    };
    setup.querySelector('#coachEngineSel').onclick = function (e) {
      var b = e.target.closest('[data-engine]'); if (!b) return;
      useEngine = b.dataset.engine;
      setup.querySelectorAll('#coachEngineSel .option-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
      document.getElementById('coachSfLevelBox').style.display = useEngine === 'stockfish' ? 'block' : 'none';
      document.getElementById('coachMmLevelBox').style.display = useEngine === 'stockfish' ? 'none' : 'block';
    };
    setup.querySelector('#coachSfLevels').onclick = function (e) {
      var b = e.target.closest('[data-sflvl]'); if (!b) return;
      sfLevel = parseInt(b.dataset.sflvl, 10);
      setup.querySelectorAll('#coachSfLevels .option-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
      var cfg = LEVEL_DESC[sfLevel] || LEVEL_DESC[4];
      var eloEl = document.getElementById('coachEloValue');
      var descEl = document.getElementById('coachSfLevelDesc');
      if (eloEl) eloEl.textContent = cfg.elo;
      if (descEl) descEl.textContent = (lang === 'zh' ? cfg.zh : cfg.en);
    };
    setup.querySelector('#coachMmLevels').onclick = function (e) {
      var b = e.target.closest('[data-mmlvl]'); if (!b) return;
      mmDifficulty = b.dataset.mmlvl;
      setup.querySelectorAll('#coachMmLevels .option-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
    };
    setup.querySelector('#coachColor').onclick = function (e) {
      var b = e.target.closest('[data-color]'); if (!b) return;
      playerColor = b.dataset.color;
      setup.querySelectorAll('#coachColor .option-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
    };

    function syncLlmProviderFields() {
      var providerEl = setup.querySelector('#coachLlmProvider');
      var fixed = providerEl && providerEl.value === 'sensenova';
      var urlRow = setup.querySelector('#coachLlmUrlRow');
      var modelRow = setup.querySelector('#coachLlmModelRow');
      var hint = setup.querySelector('#coachLlmFixedHint');
      var urlEl = setup.querySelector('#coachLlmUrl');
      var modelEl = setup.querySelector('#coachLlmModel');
      if (urlRow) urlRow.style.display = fixed ? 'none' : 'block';
      if (modelRow) modelRow.style.display = fixed ? 'none' : 'block';
      if (hint) {
        hint.style.display = fixed ? 'block' : 'none';
        if (fixed) hint.textContent = '已固定商汤代理与模型：deepseek-v4-flash（只需输入 API Key）';
      }
      if (urlEl) urlEl.disabled = fixed;
      if (modelEl) modelEl.disabled = fixed;
    }
    setup.querySelector('#coachLlmProvider').onchange = syncLlmProviderFields;
    setup.querySelector('#coachLlmTest').onclick = function () {
      var provider = setup.querySelector('#coachLlmProvider').value;
      var key = setup.querySelector('#coachLlmKey').value.trim();
      var button = setup.querySelector('#coachLlmTest');
      var status = setup.querySelector('#coachLlmTestStatus');
      if (!provider) {
        status.textContent = '请先选择商汤配置';
        status.style.color = 'var(--warning)';
        return;
      }
      if (typeof CoachLLM === 'undefined' || !CoachLLM.testConnection) {
        status.textContent = '讲解模块未加载';
        status.style.color = 'var(--error)';
        return;
      }
      CoachLLM.saveConfig({
        provider: provider,
        apiKey: key,
        baseUrl: provider === 'sensenova' ? '' : setup.querySelector('#coachLlmUrl').value,
        model: provider === 'sensenova' ? '' : setup.querySelector('#coachLlmModel').value,
        enabled: true
      });
      button.disabled = true;
      status.textContent = '连接中…';
      status.style.color = 'var(--text-secondary)';
      CoachLLM.testConnection(key, function (stage) {
        if (stage === 'proxy') {
          status.textContent = '✅ 代理已连接，正在验证 API Key…';
          status.style.color = 'var(--text-secondary)';
        } else if (stage === 'proxy-timeout') {
          status.textContent = '代理健康检查无响应，正在直接验证 API Key…';
          status.style.color = 'var(--text-secondary)';
        }
      }).then(function (result) {
        status.textContent = '✅ API 已连接（HTTP ' + result.status + '）';
        status.style.color = 'var(--green-dark)';
      }).catch(function (error) {
        var message = error && error.message ? error.message : '连接失败';
        if (/SenseNova test/i.test(message) && /timeout/i.test(message)) {
          message = 'API Key 直连测试超时：请检查 key、模型权限或额度';
        } else if (/timeout/i.test(message)) {
          message = '测试超时（30秒）：商汤未及时返回，请检查 API Key、额度后重试';
        }
        status.textContent = '❌ ' + message;
        status.style.color = 'var(--error)';
      }).then(function () {
        button.disabled = false;
      });
    };

    // 加载保存的 LLM 配置
    if (typeof CoachLLM !== 'undefined') {
      var llmCfg = CoachLLM.loadConfig();
      if (llmCfg.provider || llmCfg.provider === '') {
        var provEl = document.getElementById('coachLlmProvider');
        if (provEl) provEl.value = llmCfg.provider;
        var keyEl = document.getElementById('coachLlmKey');
        if (keyEl) keyEl.value = llmCfg.apiKey;
        var urlEl = document.getElementById('coachLlmUrl');
        if (urlEl) urlEl.value = llmCfg.baseUrl;
        var modelEl = document.getElementById('coachLlmModel');
        if (modelEl) modelEl.value = llmCfg.model;
      }
    }
    syncLlmProviderFields();

    setup.querySelector('#coachStart').onclick = startCoachGame;

    function startCoachGame() {
      // 保存 LLM 配置
      if (typeof CoachLLM !== 'undefined') {
        var prov = document.getElementById('coachLlmProvider').value;
        var fixedSenseNova = prov === 'sensenova';
        CoachLLM.saveConfig({
          provider: prov,
          apiKey: document.getElementById('coachLlmKey').value,
          baseUrl: fixedSenseNova ? '' : document.getElementById('coachLlmUrl').value,
          model: fixedSenseNova ? '' : document.getElementById('coachLlmModel').value,
          enabled: !!prov
        });
      }

      sessionSerial++;
      sessionAlive = true;
      invalidatePendingRequests(false);
      gameStarted = true;
      game.reset();
      setup.remove();

      // 初始化教练状态
      coachState = CoachCore.createInitialState();
      coachState.engineReady = sfReady;
      coachState.uiState = CoachCore.CoachUiState.USER_TURN_IDLE;

      // 布局
      var layout = document.createElement('div');
      layout.className = 'lesson-layout';

      // 左侧：棋盘
      var boardPanel = document.createElement('div');
      boardPanel.className = 'lesson-board-panel';
      var status = document.createElement('div');
      status.className = 'status-bar';
      status.id = 'coachStatus';
      var boardContainer = document.createElement('div');
      boardContainer.id = 'coachBoard';
      var timerEl = document.createElement('div');
      timerEl.style.cssText = 'font-size:13px;color:var(--text-secondary);font-weight:700';
      var ctrl = document.createElement('div');
      ctrl.className = 'btn-row';
      undoBtn = mkBtn(lang === 'zh' ? '悔棋' : 'Undo', doCoachUndo);
      resignBtn = mkBtn(lang === 'zh' ? '认输' : 'Resign', doCoachResign);
      ctrl.append(undoBtn, resignBtn);
      boardPanel.append(status, boardContainer, timerEl, ctrl);

      // 右侧：分析面板
      var sidePanel = document.createElement('div');
      sidePanel.className = 'lesson-side';
      sidePanel.id = 'coachSidePanel';
      sidePanel.style.cssText = 'display:flex;flex-direction:column;gap:8px;overflow-y:auto;max-height:calc(100vh - 120px)';

      layout.append(boardPanel, sidePanel);
      container.appendChild(layout);

      // 挂载棋盘，使用 onSelect 回调
      boardApi = ChessBoard.mount(boardContainer, {
        game: game,
        orientation: playerColor === 'w' ? 'white' : 'black',
        onSelect: trainingMode === 'GUIDED' ? onCoachPieceSelect : null,
        onTarget: trainingMode === 'GUIDED' ? onCoachTargetClick : null,
        onChange: onCoachMove
      });

      startTime = Date.now();
      timerInt = setInterval(function () {
        var sec = Math.floor((Date.now() - startTime) / 1000);
        timerEl.textContent = '⏱ ' + String(Math.floor(sec/60)).padStart(2,'0') + ':' + String(sec%60).padStart(2,'0');
      }, 1000);

      updateCoachStatus();
      updateCoachSidePanel();

      if (trainingMode === 'FREE' && playerColor === 'w') {
        refreshFreeBestAnalysis();
        updateCoachSidePanel();
      }

      if (playerColor === 'b') {
        coachState.uiState = CoachCore.CoachUiState.WAITING_AI;
        updateCoachStatus();
        updateCoachSidePanel();
        if (aiTimer) clearTimeout(aiTimer);
        aiTimer = setTimeout(function () {
          aiTimer = null;
          doCoachAiMove();
        }, 500);
      }
      setAnalysisBusy(false);
    }

    // ---- 选子回调 ----
    // APK 的棋盘交互：选中棋子后点击合法目标格，直接进入候选着分析。
    // 不在这里落子，落子仍由“确认走法”完成，避免分析与局面状态脱节。
    function onCoachTargetClick(evt) {
      if (!gameStarted || thinking || game.turn() !== playerColor || !evt) return;
      var from = evt.from;
      var to = evt.to;
      if (!from || !to) return;

      var legalMoves = game.moves({ square: from, verbose: true }).filter(function (m) {
        return m.to === to;
      });
      if (!legalMoves.length) return;

      // 升变目标对应多个 UCI 时默认后；之后仍可通过按钮重选其它候选着。
      var move = legalMoves[0];
      for (var i = 0; i < legalMoves.length; i++) {
        if (legalMoves[i].promotion === 'q') { move = legalMoves[i]; break; }
      }
      var uci = move.from + move.to + (move.promotion || '');
      onCoachCandidateClick(uci, true);
    }

    function onCoachPieceSelect(evt) {
      if (!gameStarted || thinking) return;
      if (game.turn() !== playerColor) return;
      if (trainingMode === 'FREE') return; // 自由模式不分析
      var canSelect = CoachCore.ANALYZABLE_STATES.indexOf(coachState.uiState) >= 0 ||
        (analysisBusy && coachState.uiState === CoachCore.CoachUiState.ANALYZING_PIECE);
      if (!canSelect) return;

      // 重新选子时取消旧的引擎/讲解请求，保证回调不会覆盖新局面。
      if (analysisBusy) invalidatePendingRequests(true);

      var square = evt.square;
      var piece = evt.piece;
      if (!piece || piece.color !== playerColor) return;
      var analysisFen = game.fen();
      var request = newRequest('piece', analysisFen, { square: square });
      setAnalysisBusy(true);

      coachState.selectedSquare = square;
      coachState.legalMoves = evt.legalTargets || [];
      coachState.uiState = CoachCore.CoachUiState.ANALYZING_PIECE;
      coachState.pieceAnalysis = null;
      coachState.candidateAnalysis = null;
      coachState.lectureText = '';
      updateCoachSidePanel();

      // 调用引擎分析
      if (useEngine === 'stockfish' && sfReady && stockfishEngine && stockfishEngine.isReady()) {
        CoachAnalysis.analyzePieceMoves(stockfishEngine, analysisFen, square, {
          depth: 14,
          moveTimeMs: 2000
        }, function (pieceAnalysis) {
          if (!isCurrentRequest(request)) return;
          pendingRequest = null;
          setAnalysisBusy(false);
          if (!pieceAnalysis) {
            coachState.uiState = CoachCore.CoachUiState.ERROR;
            coachState.error = '棋子分析没有返回结果';
            updateCoachSidePanel();
            return;
          }
          coachState.pieceAnalysis = pieceAnalysis;
          coachState.uiState = CoachCore.CoachUiState.PIECE_SELECTED;
          // 重置 MultiPV 为 1，不影响后续 findBestMove
          if (stockfishEngine && stockfishEngine.resetMultiPv) stockfishEngine.resetMultiPv();
          updateCoachSidePanel();
          updateCoachStatus();

        });
      } else {
        // 无引擎：简单显示合法走法
        var fallbackLegal = CoachAnalysis.getLegalMoves(analysisFen, square, piece.color);
        var lm = fallbackLegal.map(function (legalMove) {
          return CoachCore.createPieceMoveScore(legalMove.uci, legalMove.to, legalMove.san, 0, null, 0,
            CoachCore.MoveQuality.GOOD, !!legalMove.captured, false, []);
        });
        if (!isCurrentRequest(request)) return;
        pendingRequest = null;
        setAnalysisBusy(false);
        coachState.pieceAnalysis = CoachCore.createPieceAnalysis('', analysisFen, square,
          CoachCore.pieceChineseName(piece), playerColor, lm[0], lm, [], 0, '引擎未就绪，仅显示合法走法。');
        coachState.uiState = CoachCore.CoachUiState.PIECE_SELECTED;
        updateCoachSidePanel();
      }
    }

    // ---- 走法回调 ----
    function onCoachMove(evt) {
      if (!gameStarted) return;
      if (trainingMode === 'FREE') {
        var freeRecord = recordMove(evt.fenBefore, evt.move, evt.fenAfter);
        if (freeRecord) coachState.moveHistory.push(freeRecord);
        coachState.lectureText = '';
        coachState.freeBestAnalysis = null;
        if (evt.move && evt.move.color === playerColor) {
          coachState.freeLastMove = {
            notation: evt.move.san,
            move: evt.move.from + evt.move.to + (evt.move.promotion || ''),
            baseFen: evt.fenBefore,
            candidateFen: evt.fenAfter
          };
        }
        if (game.game_over()) {
          endCoachGame();
          return;
        }
        // 直接对局也要让 AI 回应；只有引导模式才停在候选着确认流程。
        coachState.uiState = CoachCore.CoachUiState.WAITING_AI;
        updateCoachStatus();
        updateCoachSidePanel();
        if (aiTimer) clearTimeout(aiTimer);
        aiTimer = setTimeout(function () {
          aiTimer = null;
          doCoachAiMove();
        }, 300);
        return;
      }
      if (evt.move && evt.move.color === playerColor) {
        var freeMoveRecord = recordMove(evt.fenBefore, evt.move, evt.fenAfter);
        if (freeMoveRecord) coachState.moveHistory.push(freeMoveRecord);
      }
      updateCoachStatus();
      updateCoachSidePanel();

      if (game.game_over()) {
        endCoachGame();
        return;
      }

      // 如果是用户走法，记录历史
      if (game.turn() !== playerColor) {
        coachState.uiState = CoachCore.CoachUiState.WAITING_AI;
        updateCoachSidePanel();
        if (aiTimer) clearTimeout(aiTimer);
        aiTimer = setTimeout(function () {
          aiTimer = null;
          doCoachAiMove();
        }, 300);
      } else {
        coachState.uiState = CoachCore.CoachUiState.USER_TURN_IDLE;
        coachState.selectedSquare = null;
        coachState.pieceAnalysis = null;
        coachState.candidateAnalysis = null;
        updateCoachSidePanel();
      }
    }

    // ---- AI 走子 ----
    function doCoachAiMove() {
      if (!gameStarted || game.game_over() || game.turn() === playerColor || thinking || analysisBusy) return;
      var aiFen = game.fen();
      var aiRequest = newRequest('ai', aiFen);
      thinking = true;
      setAnalysisBusy(false);
      coachState.uiState = CoachCore.CoachUiState.WAITING_AI;
      updateCoachStatus();
      updateCoachSidePanel();

      function executeAiMove(moveUci) {
        if (!isCurrentRequest(aiRequest)) return;
        pendingRequest = null;
        thinking = false;
        setAnalysisBusy(false);
        if (moveUci) {
          var from = moveUci.substring(0, 2);
          var to = moveUci.substring(2, 4);
          var promo = moveUci.length > 4 ? moveUci.substring(4, 5) : undefined;
          var fenBefore = game.fen();
          var m = game.move({ from: from, to: to, promotion: promo });
          if (m) {
            coachState.moveHistory.push(recordMove(fenBefore, m, game.fen()));
            boardApi.externalMove(m.from, m.to);
            updateCoachStatus();
            updateCoachSidePanel();
            if (game.game_over()) { endCoachGame(); return; }
            coachState.uiState = CoachCore.CoachUiState.USER_TURN_IDLE;
            coachState.selectedSquare = null;
            coachState.pieceAnalysis = null;
            coachState.candidateAnalysis = null;
            setAnalysisBusy(false);
            refreshFreeBestAnalysis();
            updateCoachSidePanel();
            return;
          }
        }
        // 降级
        fallbackCoachMinimax(aiRequest);
      }

      if (useEngine === 'stockfish' && sfReady && stockfishEngine && stockfishEngine.isReady()) {
        stockfishEngine.setLevel(sfLevel);
        stockfishEngine.findBestMove(aiFen, executeAiMove);
      } else {
        fallbackCoachMinimax(aiRequest);
      }
    }

    function fallbackCoachMinimax(aiRequest) {
      if (aiTimer) clearTimeout(aiTimer);
      aiTimer = setTimeout(function () {
        aiTimer = null;
        if (!isCurrentRequest(aiRequest) || !gameStarted || game.fen() !== aiRequest.fen) return;
        var mv = ChessAI.getMove(game, mmDifficulty);
        pendingRequest = null;
        thinking = false;
        setAnalysisBusy(false);
        if (mv) {
          var fenBefore = game.fen();
          var m = game.move({ from: mv.from, to: mv.to, promotion: mv.promotion });
          if (m) {
            coachState.moveHistory.push(recordMove(fenBefore, m, game.fen()));
            boardApi.externalMove(m.from, m.to);
            updateCoachStatus();
            updateCoachSidePanel();
            if (game.game_over()) { endCoachGame(); return; }
            coachState.uiState = CoachCore.CoachUiState.USER_TURN_IDLE;
            coachState.selectedSquare = null;
            coachState.pieceAnalysis = null;
            coachState.candidateAnalysis = null;
            setAnalysisBusy(false);
            refreshFreeBestAnalysis();
            updateCoachSidePanel();
          }
        }
      }, 100);
    }

    // ---- 点击候选走法 ----
    function onCoachCandidateClick(uci, fromBoard) {
      if (!gameStarted || thinking) return;
      if (analysisBusy) {
        // 棋盘目标格可以在棋子分析完成前点击；取消旧请求后立即分析该候选着。
        if (!fromBoard) return;
        invalidatePendingRequests(true);
      }
      if (CoachCore.CANDIDATE_SELECTABLE_STATES.indexOf(coachState.uiState) < 0) return;

      // 预览走法
      var candidateFen = game.fen();
      var result = CoachAnalysis.applyMove(candidateFen, uci);
      if (!result) return;
      var request = newRequest('candidate', candidateFen, { uci: uci });
      setAnalysisBusy(true);

      coachState.candidateMove = uci;
      coachState.candidateAnalysis = null;
      coachState.lectureText = '';
      coachState.uiState = CoachCore.CoachUiState.ANALYZING_CANDIDATE;
      updateCoachSidePanel();

      // 分析候选着
      if (useEngine === 'stockfish' && sfReady && stockfishEngine && stockfishEngine.isReady()) {
        CoachAnalysis.analyzeCandidateMove(stockfishEngine, candidateFen, uci, {
          depth: 14,
          moveTimeMs: 3000
        }, function (candidateAnalysis) {
          if (!isCurrentRequest(request)) return;
          pendingRequest = null;
          setAnalysisBusy(false);
          if (!candidateAnalysis) {
            coachState.uiState = CoachCore.CoachUiState.ERROR;
            coachState.error = '候选着分析没有返回结果';
            updateCoachSidePanel();
            return;
          }
          coachState.candidateAnalysis = candidateAnalysis;
          coachState.uiState = CoachCore.CoachUiState.CANDIDATE_PREVIEW;
          // 重置 MultiPV 为 1
          if (stockfishEngine && stockfishEngine.resetMultiPv) stockfishEngine.resetMultiPv();
          updateCoachSidePanel();
          updateCoachStatus();

        });
      } else {
        if (!isCurrentRequest(request)) return;
        pendingRequest = null;
        setAnalysisBusy(false);
        coachState.candidateAnalysis = CoachCore.createCandidateAnalysis(
          'tmp', '', candidateFen, uci, uci, result.fen,
          0, 0, 0, CoachCore.MoveQuality.GOOD,
          CoachCore.createCandidateSummary('引擎未就绪，无法分析', []), []);
        coachState.uiState = CoachCore.CoachUiState.CANDIDATE_PREVIEW;
        updateCoachSidePanel();
      }
    }

    // ---- 确认走法 ----
    function onCoachConfirm() {
      if (!gameStarted || thinking || analysisBusy) return;
      if (CoachCore.CONFIRMABLE_STATES.indexOf(coachState.uiState) < 0) return;

      var uci = coachState.candidateMove;
      if (!uci) return;

      invalidatePendingRequests(true);
      thinking = true;
      setAnalysisBusy(false);
      coachState.uiState = CoachCore.CoachUiState.COMMITTING_USER_MOVE;
      updateCoachSidePanel();

      var from = uci.substring(0, 2);
      var to = uci.substring(2, 4);
      var promo = uci.length > 4 ? uci.substring(4, 5) : undefined;
      var fenBefore = game.fen();
      var m = game.move({ from: from, to: to, promotion: promo });
      if (m) {
        coachState.moveHistory.push(recordMove(fenBefore, m, game.fen()));
        boardApi.externalMove(m.from, m.to);
        updateCoachStatus();
        updateCoachSidePanel();

        if (game.game_over()) { endCoachGame(); return; }

        coachState.uiState = CoachCore.CoachUiState.WAITING_AI;
        coachState.selectedSquare = null;
        coachState.pieceAnalysis = null;
        coachState.candidateAnalysis = null;
        coachState.candidateMove = null;
        thinking = false;
        setAnalysisBusy(false);
        if (aiTimer) clearTimeout(aiTimer);
        aiTimer = setTimeout(function () {
          aiTimer = null;
          doCoachAiMove();
        }, 300);
      } else {
        thinking = false;
        setAnalysisBusy(false);
        coachState.uiState = CoachCore.CoachUiState.ERROR;
        coachState.error = '走法无效';
        updateCoachSidePanel();
      }
    }

    // ---- 触发 AI 讲解 ----
    function triggerCoachLecture(source) {
      if (typeof CoachLLM === 'undefined') return;

      var lectureToken = { session: sessionSerial, serial: requestSerial };
      function lectureIsCurrent() {
        return sessionAlive && lectureToken.session === sessionSerial && lectureToken.serial === requestSerial;
      }

      if (lectureTimeout) clearTimeout(lectureTimeout);
      lectureTimeout = setTimeout(function () {
        lectureTimeout = null;
        if (!lectureIsCurrent()) return;
        coachState.lectureStreaming = true;
        coachState.lectureSource = source;
        coachState.lectureText = '';
        updateCoachSidePanel();

        if (source === 'piece' && coachState.pieceAnalysis) {
          var pa = coachState.pieceAnalysis;
          var blunders = [];
          if (pa.moves) {
            for (var i = 0; i < pa.moves.length; i++) {
              if (pa.moves[i].moveQuality === CoachCore.MoveQuality.BLUNDER || pa.moves[i].moveQuality === CoachCore.MoveQuality.MISTAKE) {
                blunders.push(pa.moves[i].notation);
              }
            }
          }
          CoachLLM.explainMove(
            pa.pieceName,
            pa.bestMove ? pa.bestMove.notation : '',
            pa.bestMove ? pa.bestMove.moveQuality : CoachCore.MoveQuality.GOOD,
            pa.fen,
            blunders.slice(0, 2),
            function (text) {
              if (!lectureIsCurrent()) return;
              coachState.lectureText = text;
              updateCoachLecture();
            }
          ).then(function () {
            if (!lectureIsCurrent()) return;
            coachState.lectureStreaming = false;
            updateCoachLecture();
          }).catch(function () {
            if (!lectureIsCurrent()) return;
            coachState.lectureStreaming = false;
            coachState.lectureText = '讲解服务暂不可用，已保留引擎分析结果。';
            updateCoachLecture();
          });
        } else if (source === 'candidate' && coachState.candidateAnalysis) {
          var ca = coachState.candidateAnalysis;
          CoachLLM.explainCandidate(
            ca.candidateNotation,
            ca.moveQuality,
            ca.scoreLoss,
            ca.candidateFen,
            ca.variations || [],
            function (text) {
              if (!lectureIsCurrent()) return;
              coachState.lectureText = text;
              updateCoachLecture();
            }
          ).then(function () {
            if (!lectureIsCurrent()) return;
            coachState.lectureStreaming = false;
            updateCoachLecture();
          }).catch(function () {
            if (!lectureIsCurrent()) return;
            coachState.lectureStreaming = false;
            coachState.lectureText = '讲解服务暂不可用，已保留引擎分析结果。';
            updateCoachLecture();
          });
        } else if (source === 'free' && coachState.freeLastMove) {
          var fm = coachState.freeLastMove;
          CoachLLM.explainCandidate(
            fm.notation,
            CoachCore.MoveQuality.GOOD,
            0,
            fm.candidateFen,
            [],
            function (text) {
              if (!lectureIsCurrent()) return;
              coachState.lectureText = text;
              updateCoachLecture();
            }
          ).then(function () {
            if (!lectureIsCurrent()) return;
            coachState.lectureStreaming = false;
            updateCoachLecture();
          }).catch(function () {
            if (!lectureIsCurrent()) return;
            coachState.lectureStreaming = false;
            coachState.lectureText = '讲解服务暂不可用，已保留对局结果。';
            updateCoachLecture();
          });
        } else if (source === 'free-best' && coachState.freeBestAnalysis) {
          var fb = coachState.freeBestAnalysis;
          var fbMove = fb.bestMove;
          CoachLLM.explainCandidate(
            fbMove.notation,
            CoachCore.MoveQuality.BEST,
            0,
            fb.fen,
            [],
            function (text) {
              if (!lectureIsCurrent()) return;
              coachState.lectureText = text;
              updateCoachLecture();
            }
          ).then(function () {
            if (!lectureIsCurrent()) return;
            coachState.lectureStreaming = false;
            updateCoachLecture();
          }).catch(function () {
            if (!lectureIsCurrent()) return;
            coachState.lectureStreaming = false;
            coachState.lectureText = 'AI 讲解暂不可用，但本地最佳走法仍然保留。';
            updateCoachLecture();
          });
        }
      }, 0);
    }

    // ---- 更新 UI ----
    function updateCoachStatus() {
      var s = document.getElementById('coachStatus');
      if (!s) return;

      if (game.in_checkmate()) {
        var winner = game.turn() === playerColor ? (lang === 'zh' ? 'AI' : 'AI') : (lang === 'zh' ? '你' : 'You');
        s.innerHTML = (lang === 'zh' ? '将杀！' + winner + '获胜' : 'Checkmate! ' + winner + ' wins');
      } else if (game.in_stalemate()) s.textContent = lang === 'zh' ? '逼和' : 'Stalemate';
      else if (game.in_draw()) s.textContent = lang === 'zh' ? '和棋' : 'Draw';
      else if (game.in_check()) s.innerHTML = '<span class="turn-dot ' + (game.turn()==='w'?'white':'black') + '"></span>' + (lang === 'zh' ? '将军！' : 'Check!');
      else {
        var turn = game.turn() === 'w' ? 'white' : 'black';
        var dot = '<span class="turn-dot ' + turn + '"></span>';
        if (trainingMode === 'FREE') {
          s.innerHTML = dot + (game.turn() === playerColor
            ? (lang === 'zh' ? '直接走子 · 轮到你' : 'Direct play · Your move')
            : (lang === 'zh' ? 'AI 自动回应中…' : 'AI replying...'));
          return;
        }
        var isPlayer = game.turn() === playerColor;
        s.innerHTML = dot + (isPlayer ? (lang === 'zh' ? '轮到你' : 'Your move') : (lang === 'zh' ? 'AI 思考中…' : 'AI thinking...'));
      }
    }

function updateCoachSidePanel() {
	      var panel = document.getElementById('coachSidePanel');
	      if (!panel) return;
	      panel.innerHTML = '';

	      // 状态指示器
	      panel.innerHTML += CoachUI.renderStateIndicator(coachState.uiState);

      // 分析结果
      if (coachState.uiState === CoachCore.CoachUiState.ANALYZING_PIECE) {
        panel.innerHTML += CoachUI.renderLoading(lang === 'zh' ? '分析棋子中…' : 'Analyzing piece...');
      } else if (coachState.uiState === CoachCore.CoachUiState.PIECE_SELECTED && coachState.pieceAnalysis) {
        panel.innerHTML += '<div class="coach-panel-section">' + CoachUI.renderPieceAnalysis(coachState.pieceAnalysis) + '</div>';
        // 候选走法按钮
        if (coachState.pieceAnalysis.moves) {
          panel.innerHTML += '<div class="coach-section-title">' + (lang === 'zh' ? '点击棋盘目标格或按钮选择走法' : 'Click a board target or button to select a move') + '</div>';
          panel.innerHTML += '<div class="coach-action-buttons">';
          for (var mi = 0; mi < coachState.pieceAnalysis.moves.length; mi++) {
            var m = coachState.pieceAnalysis.moves[mi];
            var color = CoachUI.QUALITY_COLORS[m.moveQuality] || '#666';
            panel.innerHTML += '<button class="coach-candidate-btn" data-uci="' + m.move + '" style="border-color:' + color + ';color:' + color + '">' + m.notation + '</button>';
          }
          panel.innerHTML += '</div>';
          // 绑定点击
          setTimeout(function () {
            panel.querySelectorAll('.coach-candidate-btn').forEach(function (btn) {
              btn.onclick = function () { onCoachCandidateClick(btn.dataset.uci); };
            });
            var explainPieceBtn = document.getElementById('coachExplainPieceBtn');
            if (explainPieceBtn) explainPieceBtn.onclick = function () { triggerCoachLecture('piece'); };
          }, 10);
        }
        panel.innerHTML += '<button class="btn btn-secondary" id="coachExplainPieceBtn" style="width:100%;margin-top:8px">💬 ' + (lang === 'zh' ? 'AI 讲解这步（可选）' : 'Explain this move (optional)') + '</button>';
      } else if (coachState.uiState === CoachCore.CoachUiState.ANALYZING_CANDIDATE) {
        panel.innerHTML += CoachUI.renderLoading(lang === 'zh' ? '分析候选着法中…' : 'Analyzing candidate...');
      } else if (coachState.uiState === CoachCore.CoachUiState.CANDIDATE_PREVIEW && coachState.candidateAnalysis) {
        panel.innerHTML += '<div class="coach-panel-section">' + CoachUI.renderCandidateAnalysis(coachState.candidateAnalysis) + '</div>';
        panel.innerHTML += '<button class="btn btn-secondary" id="coachExplainCandidateBtn" style="width:100%;margin-top:8px">💬 ' + (lang === 'zh' ? 'AI 讲解这步（可选）' : 'Explain this move (optional)') + '</button>';
        panel.innerHTML += '<button class="btn btn-primary" id="coachConfirmBtn" style="width:100%;margin-top:8px">' + (lang === 'zh' ? '✅ 确认走法' : '✅ Confirm Move') + '</button>';
        setTimeout(function () {
          var confirmBtn = document.getElementById('coachConfirmBtn');
          if (confirmBtn) confirmBtn.onclick = onCoachConfirm;
          var explainCandidateBtn = document.getElementById('coachExplainCandidateBtn');
          if (explainCandidateBtn) explainCandidateBtn.onclick = function () { triggerCoachLecture('candidate'); };
        }, 10);
      } else if (coachState.uiState === CoachCore.CoachUiState.WAITING_AI) {
        panel.innerHTML += '<div class="coach-loading"><span class="coach-spinner"></span> ' + (lang === 'zh' ? 'AI 思考中…' : 'AI thinking...') + '</div>';
      } else if (coachState.uiState === CoachCore.CoachUiState.REVIEWING) {
        panel.innerHTML += CoachUI.renderLoading(lang === 'zh' ? '复盘分析中…' : 'Reviewing...');
      } else if (coachState.uiState === CoachCore.CoachUiState.REVIEW_READY) {
        panel.innerHTML += '<div class="coach-panel-section">' + CoachUI.renderReviewMoves(coachState.reviewMoves, coachState.reviewSummary) + '</div>';
      } else if (coachState.uiState === CoachCore.CoachUiState.GAME_OVER) {
        // 复盘
        if (coachState.reviewMoves.length > 0) {
          panel.innerHTML += '<div class="coach-panel-section">' + CoachUI.renderReviewMoves(coachState.reviewMoves, coachState.reviewSummary) + '</div>';
        } else {
          panel.innerHTML += '<div class="coach-empty">' + (lang === 'zh' ? '对局结束，点击复盘分析' : 'Game over, click review') + '</div>';
          panel.innerHTML += '<button class="btn btn-primary" id="coachReviewBtn" style="width:100%;margin-top:8px">' + (lang === 'zh' ? '📊 复盘分析' : '📊 Review') + '</button>';
          setTimeout(function () {
            var reviewBtn = document.getElementById('coachReviewBtn');
            if (reviewBtn) reviewBtn.onclick = doCoachReview;
          }, 10);
        }
      } else if (coachState.uiState === CoachCore.CoachUiState.ERROR) {
        panel.innerHTML += '<div class="coach-empty" style="color:var(--error)">⚠ ' + (coachState.error || '未知错误') + '</div>';
      } else {
        panel.innerHTML += CoachUI.renderEmpty(trainingMode === 'FREE'
          ? (lang === 'zh' ? '直接点击起点和终点走子，AI 会自动回应' : 'Click a piece and destination; AI replies automatically')
          : (lang === 'zh' ? '点击棋子开始分析' : 'Click a piece to analyze'));
      }

      if (trainingMode === 'FREE' &&
          coachState.uiState === CoachCore.CoachUiState.USER_TURN_IDLE &&
          coachState.freeBestAnalysis) {
        var freeEmpty = panel.querySelector('.coach-empty');
        if (freeEmpty) freeEmpty.remove();
        panel.innerHTML += '<div class="coach-panel-section">' +
          CoachUI.renderPieceAnalysis(coachState.freeBestAnalysis) + '</div>';
        panel.innerHTML += '<button class="btn btn-secondary" id="coachExplainFreeBestBtn" style="width:100%;margin-top:8px">💬 ' +
          (lang === 'zh' ? 'AI 讲解最佳走法' : 'Explain best move') + '</button>';
      }

      if (trainingMode === 'FREE' &&
          coachState.uiState === CoachCore.CoachUiState.USER_TURN_IDLE &&
          coachState.freeLastMove) {
        panel.innerHTML += '<button class="btn btn-secondary" id="coachExplainFreeBtn" style="width:100%;margin-top:8px">💬 ' +
          (lang === 'zh' ? 'AI 讲解上一手' : 'Explain last move') + '</button>';
      }

// 讲解文本
      if (coachState.lectureText) {
	        panel.innerHTML += CoachUI.renderLecture(coachState.lectureText, coachState.lectureStreaming);
	      }

      // 所有动态按钮在渲染完成后立即绑定，避免 setTimeout 尚未执行时点击无反应。
      panel.querySelectorAll('.coach-candidate-btn').forEach(function (btn) {
        btn.onclick = function () { onCoachCandidateClick(btn.dataset.uci); };
      });
      var pieceExplainBtn = panel.querySelector('#coachExplainPieceBtn');
      if (pieceExplainBtn) pieceExplainBtn.onclick = function () { triggerCoachLecture('piece'); };
      var candidateExplainBtn = panel.querySelector('#coachExplainCandidateBtn');
      if (candidateExplainBtn) candidateExplainBtn.onclick = function () { triggerCoachLecture('candidate'); };
      var freeExplainBtn = panel.querySelector('#coachExplainFreeBtn');
      if (freeExplainBtn) freeExplainBtn.onclick = function () { triggerCoachLecture('free'); };
      var freeBestExplainBtn = panel.querySelector('#coachExplainFreeBestBtn');
      if (freeBestExplainBtn) freeBestExplainBtn.onclick = function () { triggerCoachLecture('free-best'); };
      var confirmBtn = panel.querySelector('#coachConfirmBtn');
      if (confirmBtn) confirmBtn.onclick = onCoachConfirm;
	    }

    function updateCoachLecture() {
      var panel = document.getElementById('coachSidePanel');
      if (!panel) return;
      // 移除旧的讲解区域
      var oldLecture = panel.querySelector('.coach-lecture');
      if (oldLecture) oldLecture.remove();
      if (coachState.lectureText) {
        panel.innerHTML += CoachUI.renderLecture(coachState.lectureText, coachState.lectureStreaming);
      }
    }

    // ---- 悔棋 ----
    function doCoachUndo() {
      if (!gameStarted || thinking || analysisBusy) return;
      if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }

      // Restore the exact position before the last user move. This is safe
      // for both colours and does not rely on a guessed number of plies.
      var lastUserIndex = -1;
      for (var i = coachState.moveHistory.length - 1; i >= 0; i--) {
        if (coachState.moveHistory[i].color === playerColor) {
          lastUserIndex = i;
          break;
        }
      }
      if (lastUserIndex < 0) return;

      var restoreFen = coachState.moveHistory[lastUserIndex].fenBefore;
      invalidatePendingRequests(true);
      if (!restoreFen || !game.load(restoreFen)) {
        coachState.uiState = CoachCore.CoachUiState.ERROR;
        coachState.error = '无法恢复悔棋前的局面';
        updateCoachSidePanel();
        return;
      }
      coachState.moveHistory = coachState.moveHistory.slice(0, lastUserIndex);
      boardApi.setGame(game);
      coachState.uiState = game.turn() === playerColor
        ? CoachCore.CoachUiState.USER_TURN_IDLE
        : CoachCore.CoachUiState.WAITING_AI;
      coachState.selectedSquare = null;
      coachState.pieceAnalysis = null;
      coachState.candidateAnalysis = null;
      coachState.candidateMove = null;
      coachState.freeLastMove = null;
      coachState.freeBestAnalysis = null;
      thinking = false;
      setAnalysisBusy(false);
      updateCoachStatus();
      updateCoachSidePanel();
      if (game.turn() === playerColor && trainingMode === 'FREE') {
        refreshFreeBestAnalysis();
        updateCoachSidePanel();
      }
      if (game.turn() !== playerColor) {
        aiTimer = setTimeout(function () {
          aiTimer = null;
          doCoachAiMove();
        }, 300);
      }
    }

    // ---- 认输 ----
    function doCoachResign() {
      if (!gameStarted || !confirm(lang === 'zh' ? '确定认输？' : 'Resign?')) return;
      endCoachGame('resign');
    }

    // ---- 结束游戏 ----
    function endCoachGame(reason) {
      if (timerInt) { clearInterval(timerInt); timerInt = null; }
      if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
      invalidatePendingRequests(true);
      gameStarted = false;
      thinking = false;
      setAnalysisBusy(false);
      coachState.uiState = CoachCore.CoachUiState.GAME_OVER;

      var result;
      if (reason === 'resign') result = 'lose';
      else if (game.in_checkmate()) result = game.turn() === playerColor ? 'lose' : 'win';
      else result = 'draw';

      var detail = useEngine === 'stockfish'
        ? 'Stockfish L' + sfLevel + ' (~' + (LEVEL_DESC[sfLevel]||LEVEL_DESC[4]).elo + ')'
        : 'Minimax ' + mmDifficulty;
      Storage.recordGame(result, game.history().length, detail);

      updateCoachStatus();
      updateCoachSidePanel();

      App.toast((lang === 'zh' ? '对局结束：' : 'Game over: ') + (result==='win'?(lang==='zh'?'你赢了':'You win'):(result==='lose'?(lang==='zh'?'AI 获胜':'AI wins'):(lang==='zh'?'和棋':'Draw'))), result==='win'?'success':'error');
    }

    // ---- 复盘 ----
    function doCoachReview() {
      if (coachState.moveHistory.length === 0) {
        App.toast(lang === 'zh' ? '没有走法记录' : 'No moves to review', 'error');
        return;
      }

      if (coachState.uiState === CoachCore.CoachUiState.REVIEWING) return;
      var reviewToken = newRequest('review', game.fen());
      coachState.uiState = CoachCore.CoachUiState.REVIEWING;
      coachState.reviewStreaming = true;
      coachState.reviewMoves = [];
      coachState.reviewSummary = '';
      updateCoachSidePanel();

      var reviewPanel = document.getElementById('coachSidePanel');
      if (reviewPanel) {
        reviewPanel.innerHTML = CoachUI.renderLoading(lang === 'zh' ? '复盘分析中…' : 'Reviewing...');
      }

      if (useEngine === 'stockfish' && sfReady && stockfishEngine && stockfishEngine.isReady()) {
        CoachAnalysis.reviewGame(stockfishEngine, coachState.moveHistory, { depth: 12, playerColor: playerColor },
          function (reviewMove, index, total) {
            if (!isCurrentRequest(reviewToken)) return;
            coachState.reviewMoves.push(reviewMove);
            var pct = Math.round((index + 1) / total * 100);
            var reviewPanel2 = document.getElementById('coachSidePanel');
            if (reviewPanel2) {
              reviewPanel2.innerHTML = CoachUI.renderLoading(
                (lang === 'zh' ? '复盘分析中 ' + (index + 1) + '/' + total + ' (' + pct + '%)' : 'Reviewing ' + (index + 1) + '/' + total + ' (' + pct + '%)')
              );
            }
          },
          function (reviewMoves, summary) {
            if (!isCurrentRequest(reviewToken)) return;
            pendingRequest = null;
            coachState.reviewMoves = reviewMoves;
            coachState.reviewSummary = summary;
            coachState.reviewStreaming = false;
            coachState.uiState = CoachCore.CoachUiState.REVIEW_READY;
            if (stockfishEngine && stockfishEngine.resetMultiPv) stockfishEngine.resetMultiPv();
            updateCoachSidePanel();
            App.toast(lang === 'zh' ? '复盘完成' : 'Review complete', 'success');
          }
        );
      } else {
        // 无引擎时简单统计
        var summary = '共 ' + coachState.moveHistory.length + ' 手。引擎未就绪，仅显示走法记录。';
        for (var i = 0; i < coachState.moveHistory.length; i++) {
          var m = coachState.moveHistory[i];
          coachState.reviewMoves.push(CoachCore.createReviewMoveScore(
            i + 1, m.color, m.from + m.to, m.san, m.fenBefore, m.fenAfter, 0, 0, 0, CoachCore.MoveQuality.GOOD, null
          ));
        }
        if (!isCurrentRequest(reviewToken)) return;
        pendingRequest = null;
        coachState.reviewSummary = summary;
        coachState.reviewStreaming = false;
        coachState.uiState = CoachCore.CoachUiState.REVIEW_READY;
        updateCoachSidePanel();
      }
    }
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
