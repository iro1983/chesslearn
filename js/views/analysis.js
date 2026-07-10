/**
 * 分析盘视图（Analysis Board）
 * ============================================================
 * 组合现有零件：ChessBoard（棋盘）+ StockfishEngine（实时评估）+ chess.js（局面/PGN）
 *
 * 功能：
 *   - 棋盘可自由走子（复盘用），实时显示局面评估
 *   - FEN 粘贴加载 / 复制当前 FEN
 *   - PGN 粘贴加载 / 逐步前进后退回放
 *   - 评估条：白方视角的分数（兵为单位）+ 将杀距离
 *
 * 注意：Stockfish 需要 serve.py 启动（COOP/COEP 头），否则评估条降级提示。
 * ============================================================
 */
var AnalysisView = (function () {

  function render(container) {
    var lang = I18N.getLang();
    container.innerHTML =
      '<h1 class="page-title">' + (lang === 'zh' ? '分析盘' : 'Analysis') + '</h1>' +
      '<div class="page-subtitle">' + (lang === 'zh' ? '自由复盘 + Stockfish 实时评估' : 'Free analysis + live Stockfish eval') + '</div>';

    var state = {
      game: new Chess(),
      boardApi: null,
      engine: null,
      engineReady: false,
      histIdx: -1,    // 回放指针：-1 表示在最新位置；>=0 表示停在历史第 N 步
      evaluating: false
    };

    var layout = document.createElement('div');
    layout.className = 'lesson-layout';
    var boardPanel = document.createElement('div');
    boardPanel.className = 'lesson-board-panel';

    // 棋盘 + 竖向评估条 容器(对标官方 analyse:条在棋盘左侧)
    var boardWrap = document.createElement('div');
    boardWrap.style.cssText = 'display:flex;gap:6px;align-items:flex-start';

    // 竖向评估条(官方 eval-gauge 样式:白下黑上)
    var evalGauge = document.createElement('div');
    evalGauge.className = 'eval-gauge';
    evalGauge.id = 'evalGauge';
    evalGauge.innerHTML =
      '<div class="eval-gauge-track">' +
        '<div class="eval-gauge-white" id="evalGaugeWhite" style="height:50%"></div>' +
      '</div>';
    boardWrap.appendChild(evalGauge);

    var boardContainer = document.createElement('div');
    boardContainer.id = 'anaBoard';
    boardContainer.style.flex = '1';
    boardWrap.appendChild(boardContainer);
    boardPanel.appendChild(boardWrap);

    var status = document.createElement('div');
    status.className = 'status-bar';
    status.id = 'anaStatus';
    boardPanel.appendChild(status);

    // 回放控制
    var ctrl = document.createElement('div');
    ctrl.className = 'btn-row';
    var firstBtn = mkBtn('⏮', 'btn', function () { gotoHist(state, 0); });
    var prevBtn = mkBtn('◀', 'btn', function () {
      // histIdx=-1 是最新(最后一步 idx=total-1),后退一步到 total-2
      var total = state.game.history().length;
      var curIdx = state.histIdx < 0 ? total - 1 : state.histIdx;
      var target = Math.max(0, curIdx - 1);
      gotoHist(state, target);
    });
    var nextBtn = mkBtn('▶', 'btn', function () {
      var total = state.game.history().length;
      var curIdx = state.histIdx < 0 ? total - 1 : state.histIdx;
      var target = curIdx + 1;
      if (target >= total - 1) gotoHist(state, -1); // 到最后=最新
      else gotoHist(state, target);
    });
    var lastBtn = mkBtn('⏭', 'btn', function () { gotoHist(state, -1); });
    var flipBtn = mkBtn(lang === 'zh' ? '翻转' : 'Flip', 'btn', function () {
      state.boardApi.setOrientation(state.boardApi.getOrientation() === 'white' ? 'black' : 'white');
    });
    // 分析盘自己的全屏按钮(联动评估条一起放大)
    var fullBtn = mkBtn('⤢ ' + (lang === 'zh' ? '全屏' : 'Fullscreen'), 'btn', function () {
      var isFs = boardWrap.classList.contains('ana-fullscreen');
      if (isFs) {
        boardWrap.classList.remove('ana-fullscreen');
        fullBtn.textContent = '⤢ ' + (lang === 'zh' ? '全屏' : 'Fullscreen');
        if (anaOverlay) anaOverlay.remove();
      } else {
        boardWrap.classList.add('ana-fullscreen');
        fullBtn.textContent = '✕ ' + (lang === 'zh' ? '退出' : 'Exit');
        anaOverlay = document.createElement('div');
        anaOverlay.className = 'board-fullscreen-overlay';
        anaOverlay.onclick = function () { fullBtn.click(); };
        document.body.appendChild(anaOverlay);
      }
    });
    ctrl.append(firstBtn, prevBtn, nextBtn, lastBtn, flipBtn, fullBtn);
    boardPanel.appendChild(ctrl);
    var anaOverlay = null;

    // 重置按钮
    var ctrl2 = document.createElement('div');
    ctrl2.className = 'btn-row';
    ctrl2.style.marginTop = '10px';
    var resetBtn = mkBtn(lang === 'zh' ? '↻ 清空棋盘' : '↻ Reset board', 'btn', function () {
      state.game.reset();
      state.histIdx = -1;
      state.boardApi.setGame(state.game);
      updateAll(state);
    });
    ctrl2.appendChild(resetBtn);
    boardPanel.appendChild(ctrl2);

    var side = document.createElement('div');
    side.className = 'lesson-side';

    // 评估信息(分数 + 深度 + 主线)放右侧顶部,放大棋盘也不消失
    var evalInfo = document.createElement('div');
    evalInfo.className = 'eval-info-card';
    evalInfo.id = 'evalInfo';
    evalInfo.innerHTML =
      '<div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap">' +
        '<div class="eval-score" id="evalScore">' + (lang === 'zh' ? '0.0 (均势)' : '0.0 (equal)') + '</div>' +
        '<div class="eval-depth" id="evalDepth"></div>' +
      '</div>' +
      '<div class="eval-pv" id="evalPv" style="margin-top:6px"></div>';
    side.appendChild(evalInfo);

    // FEN 框
    var fenBox = document.createElement('div');
    fenBox.className = 'objective-box';
    fenBox.innerHTML =
      '<div class="objective-label">FEN</div>' +
      '<textarea id="anaFen" class="ana-input" rows="2" style="width:100%;font-family:var(--font-mono);font-size:11px;margin-top:6px"></textarea>' +
      '<div class="btn-row" style="margin-top:8px">' +
        '<button class="btn" id="anaLoadFen">' + (lang === 'zh' ? '加载 FEN' : 'Load FEN') + '</button>' +
        '<button class="btn" id="anaCopyFen">' + (lang === 'zh' ? '复制' : 'Copy') + '</button>' +
      '</div>';
    side.appendChild(fenBox);

    // PGN 框
    var pgnBox = document.createElement('div');
    pgnBox.className = 'objective-box';
    pgnBox.style.marginTop = '14px';
    pgnBox.innerHTML =
      '<div class="objective-label">PGN</div>' +
      '<textarea id="anaPgn" class="ana-input" rows="3" style="width:100%;font-family:var(--font-mono);font-size:11px;margin-top:6px"></textarea>' +
      '<div class="btn-row" style="margin-top:8px">' +
        '<button class="btn" id="anaLoadPgn">' + (lang === 'zh' ? '加载 PGN' : 'Load PGN') + '</button>' +
        '<button class="btn" id="anaCopyPgn">' + (lang === 'zh' ? '复制当前' : 'Copy current') + '</button>' +
      '</div>';
    side.appendChild(pgnBox);

    // 走法列表
    var moveBox = document.createElement('div');
    moveBox.style.cssText = 'margin-top:14px';
    moveBox.innerHTML = '<div style="font-weight:800;font-size:13px;margin-bottom:8px">' + (lang === 'zh' ? '走法' : 'Moves') + '</div>';
    var moveList = document.createElement('div');
    moveList.className = 'move-list';
    moveList.id = 'anaMoves';
    moveList.style.maxHeight = '220px';
    moveBox.appendChild(moveList);
    side.appendChild(moveBox);

    layout.append(boardPanel, side);
    container.appendChild(layout);

    // ===== 初始化棋盘 =====
    state.boardApi = ChessBoard.mount(boardContainer, {
      game: state.game,
      onChange: function (ev) {
        state.histIdx = -1; // 走新子，回到最新
        updateAll(state);
      }
    });

    // ===== 初始化 Stockfish =====
    state.engineStatus = 'loading'; // loading / ready / failed
    function showEngineMsg(msg, color) {
      var ws = document.getElementById('anaStatus');
      if (ws) ws.innerHTML = '<span style="color:' + (color || 'var(--text-muted)') + '">' + msg + '</span>';
      var es = document.getElementById('evalScore');
      if (es) es.innerHTML = '<span style="color:' + (color || 'var(--text-muted)') + '">' + msg + '</span>';
    }
    showEngineMsg('⏳ ' + (lang === 'zh' ? 'Stockfish 加载中…(首次需 5-10 秒)' : 'Loading Stockfish… (5-10s)'), 'var(--text-muted)');

    if (typeof StockfishEngine !== 'undefined') {
      state.engine = StockfishEngine.create();
      // 先监听引擎内部状态(超时/失败会通过 isFailed 反映)
      state.engine.init(function (ok) {
        state.engineReady = !!ok;
        state.engineStatus = ok ? 'ready' : 'failed';
        if (!ok) {
          showEngineMsg('⚠ ' + (lang === 'zh' ? 'Stockfish 加载失败。原因:Worker 启动超时或 wasm 加载错误。请确认从 http://localhost:8765 打开(不能双击 file://)' : 'Stockfish failed. Open via http://localhost:8765 (not file://)'), 'var(--error)');
        } else {
          showEngineMsg('⚡ ' + (lang === 'zh' ? 'Stockfish 已就绪,正在评估…' : 'Stockfish ready, evaluating…'), 'var(--green-dark)');
          doEvaluate(state);
        }
      });
    } else {
      state.engineStatus = 'failed';
      showEngineMsg('⚠ StockfishEngine 未定义(stockfish-engine.js 未加载)', 'var(--error)');
    }

    // ===== 绑定按钮 =====
    document.getElementById('anaLoadFen').onclick = function () {
      var fen = document.getElementById('anaFen').value.trim();
      if (!fen) return;
      try {
        var g = new Chess(fen);
        state.game = g;
        state.histIdx = -1;
        state.boardApi.setGame(state.game);
        updateAll(state);
        App.toast(lang === 'zh' ? 'FEN 已加载' : 'FEN loaded', 'success');
      } catch (e) {
        App.toast(lang === 'zh' ? 'FEN 格式错误' : 'Invalid FEN', 'error');
      }
    };
    document.getElementById('anaCopyFen').onclick = function () {
      copyText(state.game.fen(), lang);
    };
    document.getElementById('anaLoadPgn').onclick = function () {
      var pgn = document.getElementById('anaPgn').value.trim();
      if (!pgn) return;
      var g = new Chess();
      try {
        if (g.load_pgn(pgn)) {
          state.game = g;
          state.histIdx = -1;
          state.boardApi.setGame(state.game);
          updateAll(state);
          App.toast(lang === 'zh' ? 'PGN 已加载' : 'PGN loaded', 'success');
        } else {
          App.toast(lang === 'zh' ? 'PGN 解析失败' : 'PGN parse failed', 'error');
        }
      } catch (e) {
        App.toast(lang === 'zh' ? 'PGN 格式错误' : 'Invalid PGN', 'error');
      }
    };
    document.getElementById('anaCopyPgn').onclick = function () {
      copyText(state.game.pgn(), lang);
    };

    updateAll(state);
    return null;
  }

  // 回放到历史第 N 步（idx=-1 表示最新）
  function gotoHist(state, idx) {
    var lang = I18N.getLang();
    var full = state.game.history({ verbose: true });
    if (!full.length) return;
    // 把局面重建到 idx（含）
    var g = new Chess();
    var limit = idx < 0 ? full.length : Math.min(idx + 1, full.length);
    for (var i = 0; i < limit; i++) {
      g.move({ from: full[i].from, to: full[i].to, promotion: full[i].promotion });
    }
    state.game = g;
    state.histIdx = idx;
    state.boardApi.setGame(state.game);
    updateAll(state);
  }

  function updateAll(state) {
    var lang = I18N.getLang();
    var moveList = document.getElementById('anaMoves');
    var fenInput = document.getElementById('anaFen');

    // 状态
    var st = document.getElementById('anaStatus');
    if (state.game.in_checkmate()) {
      st.innerHTML = (lang === 'zh' ? '将杀！' : 'Checkmate!') + (state.game.turn() === 'w' ? (lang === 'zh' ? '黑胜' : ' Black wins') : (lang === 'zh' ? '白胜' : ' White wins'));
    } else if (state.game.in_stalemate()) st.textContent = lang === 'zh' ? '逼和' : 'Stalemate';
    else if (state.game.in_draw()) st.textContent = lang === 'zh' ? '和棋' : 'Draw';
    else if (state.game.in_check()) st.innerHTML = '⚠ ' + (lang === 'zh' ? '将军' : 'Check');
    else st.innerHTML = (state.game.turn() === 'w' ? '⚪ ' : '⚫ ') + (lang === 'zh' ? (state.game.turn() === 'w' ? '白方行棋' : '黑方行棋') : (state.game.turn() === 'w' ? 'White to move' : 'Black to move'));

    // FEN
    if (fenInput) fenInput.value = state.game.fen();

    // 走法列表
    if (moveList) {
      var h = state.game.history();
      var s = '<table>';
      for (var i = 0; i < h.length; i += 2) {
        s += '<tr><td>' + (i / 2 + 1) + '.</td><td>' + ChessZH.sanToZh(h[i]) + '</td><td>' + (h[i + 1] ? ChessZH.sanToZh(h[i + 1]) : '') + '</td></tr>';
      }
      s += '</table>';
      moveList.innerHTML = s;
      moveList.scrollTop = moveList.scrollHeight;
    }

    // 触发评估
    doEvaluate(state);
  }

  function doEvaluate(state) {
    var lang = I18N.getLang();
    var es = document.getElementById('evalScore');
    var ed = document.getElementById('evalDepth');
    var epv = document.getElementById('evalPv');
    var egw = document.getElementById('evalGaugeWhite');
    var fen = state.game.fen();

    // 引擎状态区分:加载中 / 失败 / 未就绪
    if (!state.engineReady || !state.engine || !state.engine.isReady()) {
      if (state.engineStatus === 'loading') {
        if (es) es.innerHTML = '<span style="color:var(--text-muted)">⏳ ' + (lang === 'zh' ? '引擎加载中…' : 'Loading engine…') + '</span>';
      } else if (state.engineStatus === 'failed') {
        if (es) es.innerHTML = '<span style="color:var(--error)">' + (lang === 'zh' ? '引擎加载失败' : 'Engine failed') + '</span>';
      } else {
        if (es) es.innerHTML = '<span style="color:var(--text-muted)">⏳ ' + (lang === 'zh' ? '引擎准备中…' : 'Engine preparing…') + '</span>';
      }
      return;
    }

    // 游戏结束
    if (state.game.game_over()) {
      if (state.game.in_checkmate()) {
        var whiteWins = state.game.turn() === 'b';
        if (es) es.innerHTML = whiteWins ? '<b>' + (lang === 'zh' ? '将杀·白胜' : 'Mate · White') + '</b>' : '<b>' + (lang === 'zh' ? '将杀·黑胜' : 'Mate · Black') + '</b>';
        if (egw) egw.style.height = whiteWins ? '100%' : '0%';
      } else {
        if (es) es.textContent = lang === 'zh' ? '0.0 (和棋)' : '0.0 (draw)';
        if (egw) egw.style.height = '50%';
      }
      return;
    }

    if (es) es.innerHTML = '<span style="color:var(--text-muted)">… ' + (lang === 'zh' ? '思考中' : 'thinking') + '</span>';
    state.engine.evaluate(fen, { depth: 18 }, function (info) {
      if (!info) return; // 结束信号
      var cp = info.scoreCp;
      var mate = info.mate;
      var scoreText, whitePct; // whitePct = 白方占比(竖条白色高度)

      if (mate != null) {
        var mAbs = Math.abs(mate);
        scoreText = (lang === 'zh' ? '将杀 ' : 'M') + (mate > 0 ? '+' : '-') + mAbs;
        whitePct = mate > 0 ? 100 : 0;
      } else if (cp != null) {
        var p = (cp / 100).toFixed(1);
        scoreText = (cp > 0 ? '+' : '') + p;
        // 官方用 win% 概率映射(对数):这里简化用线性映射 cp→占比
        whitePct = Math.max(2, Math.min(98, 50 + cp / 16));
      } else {
        return;
      }
      if (es) es.innerHTML = '<b>' + scoreText + '</b>';
      if (egw) egw.style.height = whitePct + '%';
      // 深度显示(官方显示 d18)
      if (ed && info.depth) ed.textContent = 'd' + info.depth;
      // PV 主要变着线(把 UCI 转成 SAN 显示前几步)
      if (epv && info.pv && info.pv.length) {
        epv.innerHTML = '<span style="color:var(--text-muted)">' + (lang === 'zh' ? '主线: ' : 'PV: ') + '</span>' + uciToSanLine(fen, info.pv.slice(0, 8));
      }
    });
  }

  // 把 UCI 走法序列转成 SAN 显示(用临时 game 走一遍)
  function uciToSanLine(fen, uciMoves) {
    try {
      var g = new Chess(fen);
      var sans = [];
      for (var i = 0; i < uciMoves.length; i++) {
        var u = uciMoves[i];
        var m = g.move({ from: u.substring(0, 2), to: u.substring(2, 4), promotion: u.length > 4 ? u.substring(4, 5) : undefined });
        if (m) sans.push(m.san); else break;
      }
      return sans.join(' ');
    } catch (e) {
      return uciMoves.join(' ');
    }
  }

  function copyText(text, lang) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(function () {
        App.toast(lang === 'zh' ? '已复制' : 'Copied', 'success');
      });
    } else {
      App.toast(text, 'info');
    }
  }

  function mkBtn(text, cls, onClick) {
    var b = document.createElement('button');
    b.className = cls || 'btn';
    b.textContent = text;
    b.onclick = onClick;
    return b;
  }

  return { render: render };
})();
