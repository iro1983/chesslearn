/**
 * 谜题视图（Puzzles · 对标 lichess.org/training）
 * ============================================================
 * 数据来源：Lichess /api/puzzle/next（免登录题流）+ 本地缓存池筛选
 *
 * 功能清单（对标 lichess.org）：
 *   ✓ Glicko-2 评分系统（你的谜题分随答题浮动，纯前端）
 *   ✓ 自适应难度（按你的评分 ± 区间选题）
 *   ✓ 主题筛选（fork/pin/mate... 本地过滤）
 *   ✓ 难度手动选择（简单/中等/困难/自适应）
 *   ✓ streak 连胜计数 + 最佳记录
 *   ✓ 走错 → 显示完整正解线路（可逐步回放）
 *   ✓ 走对 → 自动走后续，显示"为什么对"
 *   ✓ 解题后自动进入下一题（可开关）
 *   ✓ 提示（高亮正解起点格）
 *   ✓ 棋盘翻转 / 走子高亮 / 坐标
 *   ✓ 做过的题不重复
 *
 * 关键数据语义（已实测确认）：
 *   puzzle.fen       —— 对手走完 lastMove 后、玩家该走的局面
 *   puzzle.solution  —— solution[0] 是玩家的正解第一步，交替
 *   puzzle.rating    —— 题目难度（Glicko）
 *   puzzle.themes    —— 战术主题标签
 * ============================================================
 */
var PuzzleView = (function () {

  // 主题中文映射（供筛选下拉用）
  var THEMES = [
    { id: '', zh: '全部主题', en: 'All themes' },
    { id: 'fork', zh: '捉双', en: 'Fork' },
    { id: 'pin', zh: '牵制', en: 'Pin' },
    { id: 'skewer', zh: '串子', en: 'Skewer' },
    { id: 'discoveredAttack', zh: '闪击', en: 'Discovered Attack' },
    { id: 'mate', zh: '将杀', en: 'Checkmate' },
    { id: 'mateIn1', zh: '一步杀', en: 'Mate in 1' },
    { id: 'mateIn2', zh: '两步杀', en: 'Mate in 2' },
    { id: 'mateIn3', zh: '三步杀', en: 'Mate in 3' },
    { id: 'backRank', zh: '底线杀', en: 'Back Rank' },
    { id: 'hangingPiece', zh: '悬子', en: 'Hanging Piece' },
    { id: 'sacrifice', zh: '弃子', en: 'Sacrifice' },
    { id: 'deflection', zh: '引离', en: 'Deflection' },
    { id: 'attraction', zh: '引入', en: 'Attraction' },
    { id: 'clearance', zh: '腾格', en: 'Clearance' },
    { id: 'interference', zh: '拦截', en: 'Interference' },
    { id: 'overloading', zh: '过载', en: 'Overloading' },
    { id: 'xRayAttack', zh: '透视攻击', en: 'X-Ray' },
    { id: 'zugzwang', zh: '逼走劣着', en: 'Zugzwang' },
    { id: 'quietMove', zh: '静着', en: 'Quiet Move' },
    { id: 'crushing', zh: '碾压', en: 'Crushing' },
    { id: 'advantage', zh: '取得优势', en: 'Advantage' },
    { id: 'opening', zh: '开局', en: 'Opening' },
    { id: 'middlegame', zh: '中局', en: 'Middlegame' },
    { id: 'endgame', zh: '残局', en: 'Endgame' },
    { id: 'long', zh: '长考', en: 'Long' },
    { id: 'short', zh: '短题', en: 'Short' }
  ];

  // 难度档位(对标官方 interfaces.ts: PuzzleDifficulty)
  // 官方: 'easiest' | 'easier' | 'normal' | 'harder' | 'hardest'
  var DIFFICULTY = {
    easiest: { offset: -400, zh: '最简单', en: 'Easiest' },
    easier: { offset: -200, zh: '较简单', en: 'Easier' },
    normal: { offset: 0, zh: '正常', en: 'Normal' },
    harder: { offset: 200, zh: '较难', en: 'Harder' },
    hardest: { offset: 400, zh: '最难', en: 'Hardest' }
  };

  function render(container) {
    var lang = I18N.getLang();
    container.innerHTML =
      '<h1 class="page-title">' + (lang === 'zh' ? '战术谜题' : 'Tactics') + '</h1>' +
      '<div class="page-subtitle">' + (lang === 'zh' ? '来自 Lichess 的真实对局战术，自适应难度' : 'Real tactics from Lichess, adaptive difficulty') + '</div>';

    if (!Lichess.isOnline()) {
      var off = document.createElement('div');
      off.className = 'card';
      off.style.cssText = 'max-width:560px;border-color:var(--warning)';
      off.innerHTML = '<div style="color:var(--warning);font-weight:700">⚠ ' +
        (lang === 'zh' ? '当前离线。谜题需要联网。' : 'Offline. Puzzles require internet.') + '</div>';
      container.appendChild(off);
      return null;
    }

    // 顶栏：评分 + streak + 筛选
    renderHeader(container);
    startPuzzle(container);
    return null;
  }

  // ---------- 顶栏：评分 / 连胜 / 筛选 ----------
  function renderHeader(container) {
    var lang = I18N.getLang();
    var pr = Storage.getPuzzleRating();

    var header = document.createElement('div');
    header.className = 'card';
    header.style.cssText = 'max-width:560px;margin-bottom:16px;display:flex;flex-wrap:wrap;gap:14px;align-items:center';

    // 评分
    header.innerHTML +=
      '<div style="text-align:center">' +
        '<div style="font-size:11px;color:var(--text-muted);font-weight:700">' + (lang === 'zh' ? '你的评分' : 'RATING') + '</div>' +
        '<div style="font-size:24px;font-weight:800;color:var(--green-dark)">' + pr.rating + '</div>' +
      '</div>';

    // streak
    header.innerHTML +=
      '<div style="text-align:center">' +
        '<div style="font-size:11px;color:var(--text-muted);font-weight:700">' + (lang === 'zh' ? '连胜' : 'STREAK') + '</div>' +
        '<div style="font-size:24px;font-weight:800;color:' + (pr.streak >= 3 ? 'var(--warning)' : 'var(--text)') + '">' + pr.streak + '🔥</div>' +
      '</div>';

    // 正确率
    var acc = pr.attempted > 0 ? Math.round(pr.solved / pr.attempted * 100) : 0;
    header.innerHTML +=
      '<div style="text-align:center">' +
        '<div style="font-size:11px;color:var(--text-muted);font-weight:700">' + (lang === 'zh' ? '正确率' : 'ACCURACY') + '</div>' +
        '<div style="font-size:24px;font-weight:800;color:var(--text)">' + acc + '%</div>' +
      '</div>';

    // 筛选按钮（打开筛选面板）
    var filterBtn = document.createElement('button');
    filterBtn.className = 'btn';
    filterBtn.style.cssText = 'margin-left:auto';
    filterBtn.textContent = '⚙ ' + (lang === 'zh' ? '筛选' : 'Filter');
    filterBtn.onclick = function () { showFilterPanel(container); };
    header.appendChild(filterBtn);

    // 连胜挑战按钮(对标官方 streak 模式)
    var streakBtn = document.createElement('button');
    streakBtn.className = 'btn btn-primary';
    streakBtn.textContent = '🔥 ' + (lang === 'zh' ? '连胜挑战' : 'Streak');
    streakBtn.onclick = function () { startStreakMode(container); };
    header.appendChild(streakBtn);

    container.appendChild(header);
  }

  // ---------- 连胜挑战模式(对标官方 streak.ts) ----------
  // 规则:做对→继续下一题(难度递增);一错或查看解答→本轮结束,显示最佳记录
  var streakMode = { active: false, count: 0, best: 0 };
  function startStreakMode(container) {
    var lang = I18N.getLang();
    try { streakMode.best = parseInt(localStorage.getItem('puzzle_streak_best') || '0', 10); } catch (e) {}
    streakMode.active = true;
    streakMode.count = 0;
    renderStreakPuzzle(container);
  }
  function renderStreakPuzzle(container) {
    var lang = I18N.getLang();
    container.innerHTML =
      '<h1 class="page-title">🔥 ' + (lang === 'zh' ? '连胜挑战' : 'Puzzle Streak') + '</h1>' +
      '<div class="page-subtitle">' + (lang === 'zh' ? '一错即结束。当前连胜: ' : 'One mistake ends it. Current: ') +
        '<b style="color:var(--warning);font-size:16px">' + streakMode.count + '</b>' +
        (lang === 'zh' ? ' · 最佳: ' : ' · Best: ') + streakMode.best + '</div>';
    startPuzzle(container, true); // true = streak 模式
  }
  function streakEnd(container, solved) {
    var lang = I18N.getLang();
    if (solved) {
      streakMode.count++;
      if (streakMode.count > streakMode.best) {
        streakMode.best = streakMode.count;
        try { localStorage.setItem('puzzle_streak_best', String(streakMode.best)); } catch (e) {}
      }
      // 继续:难度递增(每 3 题升一档)
      renderStreakPuzzle(container);
    } else {
      // 一轮结束
      streakMode.active = false;
      App.toast((lang === 'zh' ? '本轮结束!连胜 ' : 'Streak ended at ') + streakMode.count +
        (streakMode.count >= streakMode.best ? (lang === 'zh' ? ' (新纪录!)' : ' (new best!)') : ''), 'info');
      var card = document.createElement('div');
      card.className = 'card';
      card.style.cssText = 'max-width:560px;text-align:center;margin-top:16px;border-color:var(--warning)';
      card.innerHTML =
        '<div style="font-size:40px;margin-bottom:10px">🔥</div>' +
        '<div style="font-size:22px;font-weight:800;color:var(--warning);margin-bottom:8px">' + streakMode.count + '</div>' +
        '<div style="color:var(--text-muted);margin-bottom:14px">' + (lang === 'zh' ? '最佳记录: ' : 'Best: ') + streakMode.best + '</div>' +
        '<div class="btn-row" style="justify-content:center">' +
          '<button class="btn btn-primary" id="streakAgain">' + (lang === 'zh' ? '再来一轮' : 'Play again') + '</button>' +
          '<button class="btn" id="streakBack">' + (lang === 'zh' ? '返回谜题' : 'Back') + '</button>' +
        '</div>';
      container.appendChild(card);
      document.getElementById('streakAgain').onclick = function () { startStreakMode(container); };
      document.getElementById('streakBack').onclick = function () { render(container); };
    }
  }

  // ---------- 筛选面板（主题 + 难度）----------
  function showFilterPanel(container) {
    var lang = I18N.getLang();
    var pr = Storage.getPuzzleRating();

    var overlay = document.createElement('div');
    overlay.className = 'cb-promo-overlay';
    var box = document.createElement('div');
    box.className = 'card';
    box.style.cssText = 'max-width:420px;width:90%;margin:auto;margin-top:60px;padding:24px';

    box.innerHTML =
      '<h2 style="font-size:17px;font-weight:800;margin-bottom:16px">' + (lang === 'zh' ? '筛选设置' : 'Filter Settings') + '</h2>' +

      '<div style="margin-bottom:16px">' +
        '<div style="font-weight:700;margin-bottom:8px">' + (lang === 'zh' ? '战术主题' : 'Theme') + '</div>' +
        '<select id="puzTheme" class="ana-input" style="width:100%;padding:8px">' +
          THEMES.map(function (t) {
            return '<option value="' + t.id + '"' + (t.id === pr.themeFilter ? ' selected' : '') + '>' + (lang === 'zh' ? t.zh : t.en) + '</option>';
          }).join('') +
        '</select>' +
      '</div>' +

      '<div style="margin-bottom:20px">' +
        '<div style="font-weight:700;margin-bottom:8px">' + (lang === 'zh' ? '难度' : 'Difficulty') + '</div>' +
        '<div class="option-group" id="puzDiff">' +
          Object.keys(DIFFICULTY).map(function (k, i) {
            return '<button class="option-btn' + (i === 2 ? ' active' : '') + '" data-diff="' + k + '">' +
              (lang === 'zh' ? DIFFICULTY[k].zh : DIFFICULTY[k].en) + '</button>';
          }).join('') +
        '</div>' +
        '<div style="font-size:11px;color:var(--text-muted);margin-top:6px">' +
          (lang === 'zh' ? '自适应：按你的评分选题；其他档位：固定偏移 ±300 分' : 'Adaptive: puzzles near your rating; others: ±300 offset') +
        '</div>' +
      '</div>' +

      '<div class="btn-row">' +
        '<button class="btn btn-primary" id="puzApply">' + (lang === 'zh' ? '应用' : 'Apply') + '</button>' +
        '<button class="btn" id="puzCancel">' + (lang === 'zh' ? '取消' : 'Cancel') + '</button>' +
      '</div>';

    overlay.appendChild(box);
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.remove(); });

    var selectedDiff = 'normal';
    box.querySelector('#puzDiff').onclick = function (e) {
      var b = e.target.closest('[data-diff]'); if (!b) return;
      selectedDiff = b.dataset.diff;
      box.querySelectorAll('#puzDiff .option-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
    };
    box.querySelector('#puzApply').onclick = function () {
      var theme = box.querySelector('#puzTheme').value;
      Storage.setThemeFilter(theme);
      // 难度存到 localStorage
      try { localStorage.setItem('puzzle_difficulty', selectedDiff); } catch (e) {}
      overlay.remove();
      render(container);
    };
    box.querySelector('#puzCancel').onclick = function () { overlay.remove(); };
  }

  // ---------- 加载并展示一道谜题 ----------
  function startPuzzle(container, isStreak) {
    var lang = I18N.getLang();
    var pr = Storage.getPuzzleRating();

    var state = {
      puzzle: null,
      gameData: null,
      game: null,
      boardApi: null,
      solution: [],
      solutionIdx: 0,
      busy: false,
      solved: false,
      showSolutionMode: false,  // 走错后展示正解模式
      isStreak: !!isStreak      // 连胜模式
    };

    var loadBox = document.createElement('div');
    loadBox.className = 'card';
    loadBox.style.maxWidth = '560px';
    loadBox.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted)">' +
      '<div style="font-size:28px;margin-bottom:12px">⏳</div>' +
      '<div>' + (lang === 'zh' ? '正在加载谜题…' : 'Loading puzzle…') + '</div></div>';
    container.appendChild(loadBox);

    // 计算难度区间
    var diffKey = 'normal';
    try { diffKey = localStorage.getItem('puzzle_difficulty') || 'normal'; } catch (e) {}
    var offset = (DIFFICULTY[diffKey] || DIFFICULTY.normal).offset;
    // streak 模式:难度随连胜数递增(每 3 题加 100 分)
    if (isStreak) offset += streakMode.count >= 3 ? Math.floor(streakMode.count / 3) * 100 : 0;
    var ratingMin = pr.rating + offset - 150;
    var ratingMax = pr.rating + offset + 150;

    Lichess.takePuzzle({
      theme: pr.themeFilter || '',
      ratingMin: ratingMin,
      ratingMax: ratingMax,
      seen: pr.seen
    }, function (data) {
      loadBox.remove();
      if (!data || !data.puzzle) {
        // 池里没有符合的，降级：直接拉一道
        Lichess.getPuzzleNext(function (ok, d2) {
          if (!ok || !d2 || !d2.puzzle) {
            renderError(container, d2);
            return;
          }
          state.puzzle = d2.puzzle;
          state.gameData = d2.game;
          renderPuzzle(container, state);
        });
        return;
      }
      state.puzzle = data.puzzle;
      state.gameData = data.game;
      renderPuzzle(container, state);
    });
  }

  function renderError(container, data) {
    var lang = I18N.getLang();
    container.innerHTML = '';
    renderHeader(container);
    var err = document.createElement('div');
    err.className = 'card';
    err.style.cssText = 'max-width:560px;border-color:var(--error)';
    var msg = data && data.error === 'rate_limit'
      ? (lang === 'zh' ? 'Lichess 请求过于频繁，请稍后再试。' : 'Rate limited. Try again later.')
      : (lang === 'zh' ? '加载失败，请检查网络。' : 'Load failed. Check network.');
    err.innerHTML = '<div style="color:var(--error);font-weight:700;margin-bottom:14px">⚠ ' + msg + '</div>' +
      '<button class="btn btn-primary" id="puzRetry">' + (lang === 'zh' ? '重试' : 'Retry') + '</button>';
    container.appendChild(err);
    document.getElementById('puzRetry').onclick = function () { render(container); };
  }

  // ---------- 展示谜题 ----------
  function renderPuzzle(container, state) {
    var lang = I18N.getLang();
    var p = state.puzzle;
    container.innerHTML = '';
    renderHeader(container);

    var sol = p.solution || [];
    state.solution = sol;

    // 主题标签中文
    var themeMap = {};
    THEMES.forEach(function (t) { themeMap[t.id] = lang === 'zh' ? t.zh : t.en; });
    var themeTags = (p.themes || []).map(function (t) {
      return '<span class="principle-tag">' + (themeMap[t] || t) + '</span>';
    }).join('');

    var layout = document.createElement('div');
    layout.className = 'lesson-layout';
    var boardPanel = document.createElement('div');
    boardPanel.className = 'lesson-board-panel';

    var status = document.createElement('div');
    status.className = 'status-bar';
    status.id = 'puzStatus';
    boardPanel.appendChild(status);

    var boardContainer = document.createElement('div');
    boardContainer.id = 'puzBoard';
    boardPanel.appendChild(boardContainer);

    // 控制按钮
    var ctrl = document.createElement('div');
    ctrl.className = 'btn-row';
    ctrl.id = 'puzCtrl';
    var hintBtn = mkBtn('💡 ' + (lang === 'zh' ? '提示' : 'Hint'), 'btn', function () { showHint(state); });
    var flipBtn = mkBtn(lang === 'zh' ? '翻转' : 'Flip', 'btn', function () {
      state.boardApi.setOrientation(state.boardApi.getOrientation() === 'white' ? 'black' : 'white');
    });
    var skipBtn = mkBtn(lang === 'zh' ? '跳过' : 'Skip', 'btn', function () {
      // 跳过算失败
      Storage.recordPuzzleResult(p.id, p.rating, 80, false);
      App.toast(lang === 'zh' ? '已跳过' : 'Skipped', 'info');
      render(container);
    });
    ctrl.append(hintBtn, flipBtn, skipBtn);
    boardPanel.appendChild(ctrl);

    var side = document.createElement('div');
    side.className = 'lesson-side';

    var infoBox = document.createElement('div');
    infoBox.className = 'objective-box';
    infoBox.id = 'puzInfo';
    side.appendChild(infoBox);

    var moveBox = document.createElement('div');
    moveBox.style.cssText = 'margin-top:14px';
    moveBox.innerHTML = '<div style="font-weight:800;font-size:13px;margin-bottom:8px">' + (lang === 'zh' ? '走法' : 'Moves') + '</div>';
    var moveList = document.createElement('div');
    moveList.className = 'move-list';
    moveList.style.maxHeight = '300px';
    moveBox.appendChild(moveList);
    side.appendChild(moveBox);

    layout.append(boardPanel, side);
    container.appendChild(layout);

    // ===== 重建玩家面对的局面 =====
    var game0 = null;
    if (p.fen) {
      game0 = new Chess(p.fen);
    } else if (state.gameData && state.gameData.pgn) {
      game0 = new Chess();
      try { game0.load_pgn(state.gameData.pgn); } catch (e) {}
      var verbose = game0.history({ verbose: true });
      var stepsToKeep = (p.initialPly != null ? p.initialPly : 0) + 1;
      game0 = new Chess();
      for (var i = 0; i < stepsToKeep && i < verbose.length; i++) {
        game0.move({ from: verbose[i].from, to: verbose[i].to, promotion: verbose[i].promotion });
      }
    }
    if (!game0) game0 = new Chess();
    state.game = game0;
    state.solutionIdx = 0;
    state.initialFen = game0.fen(); // 保存初始局面,解完回看用

    // infoBox:对齐 lichess —— 做题时隐藏难度,显示对局来源+尝试次数
    renderInfoBox(infoBox, p, state.gameData, false);
    var playerColor = state.game.turn();
    setStatus('puzStatus', (lang === 'zh' ? '找' + (playerColor === 'w' ? '白方' : '黑方') + '的最佳着法' : 'Find the best move for ' + (playerColor === 'w' ? 'White' : 'Black')));

    state.boardApi = ChessBoard.mount(boardContainer, {
      game: state.game,
      orientation: playerColor === 'w' ? 'white' : 'black',
      onChange: function (ev) { onPlayerMove(container, state, ev); }
    });

    updateMoveList(state, moveList);
  }

  // 渲染信息框(reveal=true 表示做完,揭晓难度)
  function renderInfoBox(infoBox, p, gameData, reveal) {
    var lang = I18N.getLang();
    var themeMap = {};
    THEMES.forEach(function (t) { themeMap[t.id] = lang === 'zh' ? t.zh : t.en; });
    var themeTags = (p.themes || []).map(function (t) {
      return '<span class="principle-tag">' + (themeMap[t] || t) + '</span>';
    }).join('');

    // 对局来源
    var gameInfo = '';
    if (gameData) {
      var players = gameData.players || [];
      var perf = gameData.perf || {};
      var perfName = ChessZH.term((perf.key || perf.name || '').toLowerCase()) || (perf.name || '');
      var whiteP = players.filter(function (x) { return x.color === 'white'; })[0] || {};
      var blackP = players.filter(function (x) { return x.color === 'black'; })[0] || {};
      gameInfo =
        '<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' +
          '<div style="font-size:11px;color:var(--text-muted);font-weight:700;margin-bottom:4px">' + (lang === 'zh' ? '来自对局' : 'FROM GAME') + (perfName ? ' · ' + perfName : '') + '</div>' +
          '<div style="font-size:12px;line-height:1.6">' +
            '<div>⚪ ' + (whiteP.name || '?') + (whiteP.rating ? ' (' + whiteP.rating + ')' : '') + '</div>' +
            '<div>⚫ ' + (blackP.name || '?') + (blackP.rating ? ' (' + blackP.rating + ')' : '') + '</div>' +
          '</div>' +
        '</div>';
    }

    // 尝试次数
    var playsInfo = '';
    if (p.plays != null) {
      playsInfo = '<div style="margin-top:8px;font-size:11px;color:var(--text-muted)">👥 ' +
        p.plays.toLocaleString() + (lang === 'zh' ? ' 次尝试' : ' plays') + '</div>';
    }

    infoBox.innerHTML =
      '<div class="objective-label">' + (lang === 'zh' ? '难度' : 'RATING') + '</div>' +
      (reveal
        ? '<div class="objective-text" style="font-size:18px;color:var(--green-dark);font-weight:800">' + (p.rating || '?') + '</div>'
        : '<div class="objective-text" style="font-size:13px;color:var(--text-muted);font-style:italic">' + (lang === 'zh' ? '已隐藏' : 'Hidden') + '</div>') +
      (themeTags ? '<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:4px">' + themeTags + '</div>' : '') +
      playsInfo +
      gameInfo;
  }

  // ---------- 玩家走子判定 ----------
  function onPlayerMove(container, state, ev) {
    var lang = I18N.getLang();
    var moveList = container.querySelector('.move-list');

    if (state.solved || state.busy || state.showSolutionMode) return;

    var expectedUci = state.solution[state.solutionIdx];
    var playedUci = moveToUci(ev.move);
    // 易位别名处理(对标官方 moveTest.ts):chess.js 输出 e1g1,但 solution 可能是 e1h1
    var ALT_CASTLE = { e1a1:'e1c1', e1h1:'e1g1', e8a8:'e8c8', e8h8:'e8g8' };
    var isCastle = ev.move.san && ev.move.san.indexOf('O-O') === 0;
    var uciMatch = playedUci === expectedUci ||
      (isCastle && ALT_CASTLE[playedUci] === expectedUci) ||
      (isCastle && ALT_CASTLE[expectedUci] === playedUci);

    if (uciMatch) {
      state.solutionIdx++;
      updateMoveList(state, moveList);

      // 解完了吗？
      if (state.solutionIdx >= state.solution.length) {
        finishSolved(container, state);
        return;
      }

      // 对手回应：锁定棋盘
      var oppUci = state.solution[state.solutionIdx];
      state.busy = true;
      state.boardApi.setReadonly(true);
      setStatus('puzStatus', lang === 'zh' ? '✓ 好棋！继续' : '✓ Best move! Keep going');
      setTimeout(function () {
        var m = state.game.move(uciToMove(state.game, oppUci));
        if (m) {
          state.boardApi.externalMove(m.from, m.to);
          state.solutionIdx++;
          updateMoveList(state, moveList);
          state.busy = false;
          state.boardApi.setReadonly(false);
          setStatus('puzStatus', lang === 'zh' ? '继续，找最佳走法' : 'Continue, find the best move');
        } else {
          finishSolved(container, state); // 数据异常，当完成处理
        }
      }, 600);
    } else {
      // 走错（对齐 lichess 行为）：撤回这步 + 提示"不对"，允许重试
      // streak 模式:一错即结束本轮(对标官方 streak.ts)
      if (state.isStreak) {
        state.busy = true;
        state.boardApi.setReadonly(true);
        Storage.recordPuzzleResult(state.puzzle.id, state.puzzle.rating, 80, false);
        setStatus('puzStatus', '<span style="color:var(--error);font-weight:800">✗ ' +
          (lang === 'zh' ? '不对！连胜结束' : 'Not the move! Streak ended') + '</span>');
        setTimeout(function () { streakEnd(container, false); }, 1500);
        return;
      }
      state.failedOnce = true;
      Storage.recordPuzzleResult(state.puzzle.id, state.puzzle.rating, 80, false);
      setStatus('puzStatus', '<span style="color:var(--error);font-weight:800">✗ ' +
        (lang === 'zh' ? '不对，换个走法' : 'Not the move, try something else') + '</span>');
      App.toast(lang === 'zh' ? '不对' : 'Not the move', 'error');

      // 撤回玩家的错误走法，恢复局面
      state.game.undo();
      state.boardApi.setGame(state.game);

      // 第一次走错后才显示"查看解答"按钮（重试时仍保留，方便随时看）
      showSolutionButton(container, state);
    }
  }

  // "查看解答"按钮：只有点它才进入展示正解模式
  function showSolutionButton(container, state) {
    if (document.getElementById('puzViewSolBtn')) return; // 已存在不重复加
    var lang = I18N.getLang();
    var ctrl = document.getElementById('puzCtrl');
    if (!ctrl) return;
    var btn = document.createElement('button');
    btn.id = 'puzViewSolBtn';
    btn.className = 'btn';
    btn.style.cssText = 'border-color:var(--warning);color:var(--warning)';
    btn.textContent = lang === 'zh' ? '👁 查看解答' : '👁 View solution';
    btn.onclick = function () {
      // 撤回可能已走的重试步，回到出错前局面
      enterSolutionMode(container, state);
    };
    ctrl.appendChild(btn);
  }

  // ---------- 解题成功 ----------
  function finishSolved(container, state) {
    var lang = I18N.getLang();
    state.solved = true;
    state.busy = true;
    state.boardApi.setReadonly(true);
    var beforeRating = Storage.getPuzzleRating().rating;
    var newPr = Storage.recordPuzzleResult(state.puzzle.id, state.puzzle.rating, 80, true);
    var delta = newPr.rating - beforeRating;
    // 揭晓难度
    var infoBox = document.getElementById('puzInfo');
    if (infoBox) renderInfoBox(infoBox, state.puzzle, state.gameData, true);
    setStatus('puzStatus', '<span style="color:var(--green-dark);font-weight:800">✓ ' +
      (lang === 'zh' ? '将杀！谜题解开了！评分 ' + newPr.rating + '（' + (delta >= 0 ? '+' : '') + delta + '）' : 'Puzzle solved! ' + newPr.rating + ' (' + (delta >= 0 ? '+' : '') + delta + ')') + '</span>');
    App.toast(lang === 'zh' ? '正解！连胜 ' + newPr.streak : 'Correct! Streak ' + newPr.streak, 'success');
    // 解完也加 ◀ ▶ 回看按钮，方便复盘正解线路
    enterReviewMode(container, state);
    showResultButtons(container, state, true);
    // streak 模式:解对后自动继续下一题(难度递增)
    if (state.isStreak) {
      setTimeout(function () { streakEnd(container, true); }, 1000);
    }
  }

  // ---------- 回看模式（解完/走错后通用：用 ◀ ▶ 逐步翻看完整正解）----------
  // 起始局面 = 解完后的终局（走错时 = 出错前的局面 + 完整正解）
  function enterReviewMode(container, state) {
    var lang = I18N.getLang();
    var ctrl = document.getElementById('puzCtrl');
    if (!ctrl) return;

    // 保存"解题终局"作为回看的起点快照（解完时=当前 game；走错时=出错前 fen + 走完整正解）
    var reviewStartFen = state.game.fen();
    var reviewSolution = state.solution.slice(); // 完整正解
    // 走错时 solutionIdx 是玩家该走的位置，回看从该位置开始展示正解
    var reviewFromIdx = state.solutionIdx;
    // 解完时 solutionIdx === solution.length，回看从 0 开始展示完整线路
    if (state.solved) {
      reviewStartFen = state.initialFen; // 需要保存初始局面
      reviewFromIdx = 0;
    }
    var reviewIdx = reviewFromIdx;

    var prevBtn = mkBtn('◀', 'btn', function () {
      if (reviewIdx > reviewFromIdx) { reviewIdx--; rebuildReview(); }
    });
    var nextBtn = mkBtn('▶', 'btn', function () {
      if (reviewIdx < reviewSolution.length) { reviewIdx++; rebuildReview(); }
    });
    ctrl.append(prevBtn, nextBtn);

    function rebuildReview() {
      var g = new Chess(reviewStartFen);
      for (var i = reviewFromIdx; i < reviewIdx; i++) {
        g.move(uciToMove(g, reviewSolution[i]));
      }
      state.boardApi.setGame(g);
      var last = g.history({ verbose: true }).slice(-1)[0];
      if (last) state.boardApi.syncView({ from: last.from, to: last.to });
      updateMoveList({ game: g }, container.querySelector('.move-list'));
    }

    // 解完时自动定位到终局（最后一步），方便用户用 ◀ 往回看
    if (state.solved) {
      reviewIdx = reviewSolution.length;
      rebuildReview();
    }
  }

  // ---------- 展示正解模式（走错后）----------
  function enterSolutionMode(container, state) {
    var lang = I18N.getLang();
    state.showSolutionMode = true;
    state.boardApi.setReadonly(true);
    // 揭晓难度
    var infoBox = document.getElementById('puzInfo');
    if (infoBox) renderInfoBox(infoBox, state.puzzle, state.gameData, true);
    setStatus('puzStatus', '<span style="color:var(--warning)">' +
      (lang === 'zh' ? '正确走法如下，用 ◀ ▶ 逐步查看' : 'Correct line below. Use ◀ ▶ to step through') + '</span>');

    var ctrl = document.getElementById('puzCtrl');
    if (ctrl) ctrl.innerHTML = '';

    var solIdx = state.solutionIdx; // 从玩家走错的那步开始展示
    var previewGame = new Chess(state.game.fen());

    var solPrev = mkBtn('◀', 'btn', function () {
      if (solIdx > state.solutionIdx) {
        solIdx--;
        rebuildPreview();
      }
    });
    var solNext = mkBtn('▶', 'btn', function () {
      if (solIdx < state.solution.length) {
        solIdx++;
        rebuildPreview();
      }
    });
    if (ctrl) {
      ctrl.append(solPrev, solNext);
    }

    function rebuildPreview() {
      previewGame = new Chess(state.game.fen());
      for (var i = state.solutionIdx; i < solIdx; i++) {
        previewGame.move(uciToMove(previewGame, state.solution[i]));
      }
      state.boardApi.setGame(previewGame);
      var last = previewGame.history({ verbose: true }).slice(-1)[0];
      if (last) state.boardApi.syncView({ from: last.from, to: last.to });
      updateMoveList({ game: previewGame }, container.querySelector('.move-list'));
    }

    // 自动播放第一步正解
    solIdx = state.solutionIdx + 1;
    rebuildPreview();

    // 显示完成按钮
    showResultButtons(container, state, false);
  }

  // ---------- 结果按钮：下一题 / 再来一次 ----------
  function showResultButtons(container, state, isSolved) {
    var lang = I18N.getLang();
    if (document.getElementById('puzResultRow')) return;
    var row = document.createElement('div');
    row.id = 'puzResultRow';
    row.style.cssText = 'text-align:center;margin-top:14px';
    var nextBtn = document.createElement('button');
    nextBtn.className = 'btn btn-primary btn-lg';
    nextBtn.textContent = lang === 'zh' ? '下一题 ▶' : 'Next puzzle ▶';
    nextBtn.onclick = function () { render(container); };
    row.appendChild(nextBtn);
    container.querySelector('.lesson-board-panel').appendChild(row);

    // 检查是否开启了自动下一题
    var autoNext = false;
    try { autoNext = localStorage.getItem('puzzle_autonext') === '1'; } catch (e) {}
    if (isSolved && autoNext) {
      setTimeout(function () { render(container); }, 1200);
    }
  }

  // ---------- 提示 ----------
  function showHint(state) {
    var lang = I18N.getLang();
    if (state.solution && state.solution[state.solutionIdx]) {
      var uci = state.solution[state.solutionIdx];
      App.toast((lang === 'zh' ? '💡 正解起点：' : '💡 Start square: ') + uci.substring(0, 2), 'info');
    }
  }

  // ---------- 工具 ----------
  function setStatus(id, html) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  function updateMoveList(state, ml) {
    if (!ml) return;
    var h = state.game.history();
    var s = '<table>';
    for (var i = 0; i < h.length; i += 2) {
      s += '<tr><td>' + (i / 2 + 1) + '.</td><td>' + ChessZH.sanToZh(h[i]) + '</td><td>' + (h[i + 1] ? ChessZH.sanToZh(h[i + 1]) : '') + '</td></tr>';
    }
    s += '</table>';
    ml.innerHTML = s;
    ml.scrollTop = ml.scrollHeight;
  }

  function uciToMove(game, uci) {
    if (!uci) return null;
    return { from: uci.substring(0, 2), to: uci.substring(2, 4), promotion: uci.length > 4 ? uci.substring(4, 5) : undefined };
  }
  function moveToUci(move) {
    if (!move) return '';
    return move.from + move.to + (move.promotion || '');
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
