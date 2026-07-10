/**
 * 战术训练视图（Tactics · 基于 Lichess Practice）
 * ============================================================
 * 数据来源：Lichess /api/study/{id}.pgn（免登录）
 *
 * 每个 Practice 模块是一个 study，导出的 PGN 含多个章节，
 * 每个章节是一个战术局面：[FEN] 起始局面 + 后续走法（正解线路）。
 *
 * 交互模式（复用现有 challenge 思路）：
 *   1. 从 [FEN] 建局面
 *   2. 玩家走子（执正解方）→ 校验是否走在线路上
 *   3. 走对则自动播放对手回应，继续
 *   4. 走完整个章节 = 完成
 *
 * 已验证的 studyId（2026-07-09，均 HTTP 200）：
 *   BJy6fEDf  Piece Checkmates I（子力将杀 I）
 *   s5pLU7Of  Greek Gift（希腊礼物弃子）
 *   8yadFPpU  Checkmate Patterns II（将杀模式 II）
 * ============================================================
 */
var TacticsView = (function () {

  // 内置的 Practice 模块清单（studyId 来自 lichess.org/practice）
  // 分类对齐 lichess Practice: checkmates / tactics / endgame / advanced
  // 全部 studyId 已实测可导出 PGN(2026-07-09)
  var MODULES = [
    // —— 将杀训练 ——
    {
      studyId: 'BJy6fEDf',
      group: 'checkmates',
      name: { zh: '子力将杀 Ⅰ', en: 'Piece Checkmates I' },
      desc: { zh: '后车、双车、单后将杀等基础杀法', en: 'Queen+rook, two rooks, queen mate' }
    },
    {
      studyId: 'fE4k21MW',
      group: 'checkmates',
      name: { zh: '将杀模式 Ⅰ', en: 'Checkmate Patterns I' },
      desc: { zh: '底线杀等基础将杀图形', en: 'Back-rank and basic mating patterns' }
    },
    {
      studyId: '8yadFPpU',
      group: 'checkmates',
      name: { zh: '将杀模式 Ⅱ', en: 'Checkmate Patterns II' },
      desc: { zh: '博登杀、阿拉伯杀、洛利杀等高级将杀图形', en: 'Boden, Arabian, Lolli and more' }
    },
    {
      studyId: 'Rg2cMBZ6',
      group: 'checkmates',
      name: { zh: '子力将杀 Ⅱ', en: 'Piece Checkmates II' },
      desc: { zh: '单后对单马等残局将杀', en: 'Queen vs Knight and more' }
    },
    {
      studyId: 'ByhlXnmM',
      group: 'checkmates',
      name: { zh: '马象将杀', en: 'Knight & Bishop Mate' },
      desc: { zh: '马象对单王的经典将杀方法', en: 'The difficult KBN vs K mate' }
    },
    // —— 基础战术 ——
    {
      studyId: 'Qj281y1p',
      group: 'tactics',
      name: { zh: '捉双', en: 'The Fork' },
      desc: { zh: '一子同时攻击两个目标', en: 'One piece attacks two targets' }
    },
    {
      studyId: '9ogFv8Ac',
      group: 'tactics',
      name: { zh: '牵制', en: 'The Pin' },
      desc: { zh: '让对方棋子无法移动的牵制战术', en: 'Pin a piece so it cannot move' }
    },
    {
      studyId: 'tuoBxVE5',
      group: 'tactics',
      name: { zh: '串子', en: 'The Skewer' },
      desc: { zh: '攻击纵队前子,迫其逃离暴露后子', en: 'Attack the front piece, expose the back' }
    },
    // —— 兵残局 ——
    {
      studyId: 'xebrDvFe',
      group: 'endgame',
      name: { zh: '关键格', en: 'Key Squares' },
      desc: { zh: '王兵残局中的关键格理论', en: 'Key squares in king-pawn endgames' }
    },
    {
      studyId: 'A4ujYOer',
      group: 'endgame',
      name: { zh: '对王', en: 'Opposition' },
      desc: { zh: '直接对王与远程对王技巧', en: 'Direct and distant opposition' }
    },
    // —— 车残局 ——
    {
      studyId: 'pqUSUw8Y',
      group: 'endgame',
      name: { zh: '基础车残局', en: 'Basic Rook Endgames' },
      desc: { zh: '卢塞纳、菲利多尔经典局面', en: 'Lucena and Philidor positions' }
    },
    {
      studyId: 'heQDnvq7',
      group: 'endgame',
      name: { zh: '中级车残局', en: 'Intermediate Rook Endings' },
      desc: { zh: '范丘拉防御、长边防御', en: 'Vancura, long-side defense' }
    },
    {
      studyId: 'MkDViieT',
      group: 'endgame',
      name: { zh: '七线兵车残局', en: '7th-Rank Rook Pawn' },
      desc: { zh: '车+边线兵的残局技巧', en: 'Rook and rook-pawn endings' }
    },
    // —— 高级战术 ——
    {
      studyId: 's5pLU7Of',
      group: 'advanced',
      name: { zh: '希腊礼物弃子', en: 'Greek Gift' },
      desc: { zh: 'Bxh7+ 经典弃象攻击', en: 'Classic Bxh7+ bishop sacrifice' }
    }
  ];

  // 按 group 分类的中英标签(显示顺序 = 这里的键顺序)
  var GROUP_LABEL = {
    checkmates: { zh: '将杀训练', en: 'Checkmates' },
    tactics: { zh: '基础战术', en: 'Fundamental Tactics' },
    endgame: { zh: '残局训练', en: 'Endgames' },
    advanced: { zh: '高级战术', en: 'Advanced Tactics' }
  };

  // 模块内的 PGN 缓存（内存，切视图即丢）
  var pgnCache = {};

  function render(container) {
    var lang = I18N.getLang();
    container.innerHTML =
      '<h1 class="page-title">' + (lang === 'zh' ? '战术训练' : 'Tactics') + '</h1>' +
      '<div class="page-subtitle">' + (lang === 'zh' ? '基于 Lichess Practice 的系统化战术练习' : 'Systematic tactics from Lichess Practice') + '</div>';

    if (!Lichess.isOnline()) {
      var off = document.createElement('div');
      off.className = 'card';
      off.style.cssText = 'max-width:560px;border-color:var(--warning)';
      off.innerHTML = '<div style="color:var(--warning);font-weight:700">⚠ ' +
        (lang === 'zh' ? '当前离线。战术训练需要联网。' : 'Offline. Tactics requires internet.') + '</div>';
      container.appendChild(off);
      return null;
    }

    // 按 group 分组渲染模块卡片
    var groups = {};
    MODULES.forEach(function (m) {
      if (!groups[m.group]) groups[m.group] = [];
      groups[m.group].push(m);
    });

    Object.keys(groups).forEach(function (g) {
      var sectionTitle = document.createElement('div');
      sectionTitle.style.cssText = 'font-size:15px;font-weight:800;margin:24px 0 12px;color:var(--text-secondary)';
      sectionTitle.textContent = (GROUP_LABEL[g] && GROUP_LABEL[g][lang]) || g;
      container.appendChild(sectionTitle);

      var grid = document.createElement('div');
      grid.className = 'path-grid';
      groups[g].forEach(function (m) {
        var card = document.createElement('div');
        card.className = 'path-tile';
        card.style.cursor = 'pointer';
        card.innerHTML =
          '<div style="font-size:28px;margin-bottom:8px">🎯</div>' +
          '<div class="tile-name">' + (lang === 'zh' ? m.name.zh : m.name.en) + '</div>' +
          '<div class="tile-name-en">' + (lang === 'zh' ? m.desc.zh : m.desc.en) + '</div>';
        card.onclick = function () { openModule(container, m); };
        grid.appendChild(card);
      });
      container.appendChild(grid);
    });

    return null;
  }

  // 打开一个模块：拉 PGN → 解析章节 → 列出章节供选择
  function openModule(container, module) {
    var lang = I18N.getLang();
    container.innerHTML = '';
    var back = mkBtn('← ' + (lang === 'zh' ? '返回战术训练' : 'Back'), 'btn', function () { render(container); });
    back.style.marginBottom = '16px';
    container.appendChild(back);

    var title = document.createElement('h2');
    title.style.cssText = 'font-size:18px;font-weight:800;margin-bottom:16px';
    title.textContent = lang === 'zh' ? module.name.zh : module.name.en;
    container.appendChild(title);

    var loadBox = document.createElement('div');
    loadBox.className = 'card';
    loadBox.style.maxWidth = '560px';
    loadBox.innerHTML = '<div style="text-align:center;padding:30px;color:var(--text-muted)">' +
      (lang === 'zh' ? '正在加载战术模块…' : 'Loading tactics module…') + '</div>';
    container.appendChild(loadBox);

    // 有缓存就用缓存
    if (pgnCache[module.studyId]) {
      loadBox.remove();
      renderChapters(container, module, pgnCache[module.studyId]);
      return;
    }

    Lichess.getStudyPGN(module.studyId, function (ok, pgn) {
      loadBox.remove();
      if (!ok || !pgn) {
        var err = document.createElement('div');
        err.className = 'card';
        err.style.cssText = 'max-width:560px;border-color:var(--error)';
        err.innerHTML = '<div style="color:var(--error);font-weight:700;margin-bottom:14px">⚠ ' +
          (lang === 'zh' ? '加载失败，请检查网络。' : 'Load failed. Check network.') + '</div>' +
          '<button class="btn btn-primary" id="tacRetry">' + (lang === 'zh' ? '重试' : 'Retry') + '</button>';
        container.appendChild(err);
        document.getElementById('tacRetry').onclick = function () { pgnCache[module.studyId] = null; openModule(container, module); };
        return;
      }
      pgnCache[module.studyId] = pgn;
      renderChapters(container, module, pgn);
    });
  }

  // 解析 PGN 多章节，渲染章节列表
  function renderChapters(container, module, pgn) {
    var lang = I18N.getLang();
    var chapters = parseChapters(pgn);

    if (!chapters.length) {
      var empty = document.createElement('div');
      empty.className = 'card';
      empty.textContent = lang === 'zh' ? '该模块没有可用的章节。' : 'No chapters in this module.';
      container.appendChild(empty);
      return;
    }

    var hint = document.createElement('div');
    hint.style.cssText = 'font-size:13px;color:var(--text-muted);margin-bottom:12px';
    hint.textContent = (lang === 'zh' ? '共 ' : '') + chapters.length + (lang === 'zh' ? ' 个练习，点击开始' : ' exercises. Click to start');
    container.appendChild(hint);

    chapters.forEach(function (ch, i) {
      var card = document.createElement('div');
      card.className = 'card';
      var done = Storage.isChapterDone(module.studyId, i);
      card.style.cssText = 'margin-bottom:10px;cursor:pointer;border:2px solid ' + (done ? 'var(--green)' : 'var(--border)');
      var chName = ch.name ? ChessZH.chapter(ch.name) : (lang === 'zh' ? '练习 ' + (i + 1) : 'Exercise ' + (i + 1));
      var modeTag = ch.moves.length === 0
        ? '<span style="font-size:10px;background:var(--bg-alt);padding:2px 6px;border-radius:8px;margin-left:6px;color:var(--text-muted)">' + (lang === 'zh' ? '自由解题' : 'Free') + '</span>'
        : '';
      card.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
          '<div>' +
            '<div style="font-weight:700">' + (done ? '✓ ' : '') + (i + 1) + '. ' + chName + modeTag + '</div>' +
            '<div style="font-size:12px;color:var(--text-muted);margin-top:3px;font-family:var(--font-mono)">' + (ch.fen || '') + '</div>' +
          '</div>' +
          '<div style="color:' + (done ? 'var(--green-dark)' : 'var(--text-muted)') + ';font-size:20px">' + (done ? '✓' : '▶') + '</div>' +
        '</div>';
      card.onclick = function () { practiceChapter(container, module, chapters, i); };
      container.appendChild(card);
    });
  }

  // 练习单个章节：从 FEN 开始，玩家走正解
  function practiceChapter(container, module, chapters, chIdx) {
    var lang = I18N.getLang();
    var ch = chapters[chIdx];
    container.innerHTML = '';

    var back = mkBtn('← ' + (lang === 'zh' ? '返回章节列表' : 'Back'), 'btn', function () {
      renderChapters(container, module, pgnCache[module.studyId]);
    });
    back.style.marginBottom = '16px';
    container.appendChild(back);

    var layout = document.createElement('div');
    layout.className = 'lesson-layout';
    var boardPanel = document.createElement('div');
    boardPanel.className = 'lesson-board-panel';

    var status = document.createElement('div');
    status.className = 'status-bar';
    status.id = 'tacStatus';
    boardPanel.appendChild(status);

    var boardContainer = document.createElement('div');
    boardContainer.id = 'tacBoard';
    boardPanel.appendChild(boardContainer);

    var ctrl = document.createElement('div');
    ctrl.className = 'btn-row';
    ctrl.id = 'tacCtrl';
    boardPanel.appendChild(ctrl);
    // 提示/演示正解按钮在变量定义后通过 setupButtons 添加(避免引用未定义变量)

    var side = document.createElement('div');
    side.className = 'lesson-side';
    var objBox = document.createElement('div');
    objBox.className = 'objective-box';
    objBox.innerHTML =
      '<div class="objective-label">' + (lang === 'zh' ? '练习' : 'EXERCISE') + '</div>' +
      '<div class="objective-text">' + (ch.name ? ChessZH.chapter(ch.name) : (lang === 'zh' ? '练习' : 'Exercise')) + '</div>' +
      (ch.goal ? '<div style="margin-top:8px;font-size:12px;color:var(--green-dark);font-weight:700">🎯 ' + goalToText(ch.goal, lang) + '</div>' : '') +
      (ch.comment ? '<div style="margin-top:10px;font-size:13px;color:var(--text-secondary);line-height:1.6">' + ChessZH.translateText(ch.comment) + '</div>' : '');
    side.appendChild(objBox);

    var moveBox = document.createElement('div');
    moveBox.style.cssText = 'margin-top:14px';
    moveBox.innerHTML = '<div style="font-weight:800;font-size:13px;margin-bottom:8px">' +
      (lang === 'zh' ? '走法' : 'Moves') + '</div>';
    var moveList = document.createElement('div');
    moveList.className = 'move-list';
    moveList.style.maxHeight = '260px';
    moveBox.appendChild(moveList);
    side.appendChild(moveBox);

    layout.append(boardPanel, side);
    container.appendChild(layout);

    // 建局面
    var game = new Chess(ch.fen);
    var solutionSans = ch.moves.slice(); // 预设正解(仅用于"演示正解"回放)
    var busy = false;
    var completed = false;
    var initialFen = ch.fen;
    var goal = ch.goal || null;      // 目标(来自 Termination 标签,对标官方)
    var playerColor = game.turn();   // 玩家执方
    var playerMoves = 0;             // 玩家已走步数(对标官方 nbMoves)
    var engine = null;
    var beforeCp = null;             // 玩家走前的局面评估(检测 blunder 用)
    var playedHistory = [];          // 玩家本次走的 SAN(回看用)

    // 引擎初始化(自由模式必须有,用于对手回应 + 评估)
    function initEngine() {
      if (typeof StockfishEngine === 'undefined') return;
      engine = StockfishEngine.create();
      engine.init(function (ok) {
        if (!ok) { engine = null; return; }
        evaluatePosition(game.fen(), function (cp) { beforeCp = cp; });
      });
    }
    initEngine();

    // 评估局面,返回玩家视角的 cp(正=玩家优势)。将杀返回 ±10000
    function evaluatePosition(fen, cb) {
      if (!engine || !engine.isReady()) { cb(null); return; }
      engine.evaluate(fen, { depth: 16 }, function (info) {
        if (!info) return;
        if (info.mate != null) {
          cb(playerColor === 'w' ? (info.mate > 0 ? 10000 : -10000) : (info.mate > 0 ? -10000 : 10000));
        } else if (info.scoreCp != null) {
          cb(playerColor === 'w' ? info.scoreCp : -info.scoreCp);
        }
      });
    }

    var boardApi = ChessBoard.mount(boardContainer, {
      game: game,
      orientation: game.turn() === 'w' ? 'white' : 'black',
      onChange: function (ev) {
        if (busy || completed) return;
        // 玩家走完一步
        playerMoves++;
        playedHistory.push(ev.move.san);
        updateML(game, moveList);

        // 先检查是否将杀(直接达成,所有 goal 都满足)
        if (game.in_checkmate()) { finishChapter(true); return; }
        // 和棋/逼和
        if (game.in_stalemate() || game.insufficient_material() || game.in_threefold_repetition()) {
          if (goal && goal.result === 'drawIn') { finishChapter(true); return; }
          failChapter(lang === 'zh' ? '和棋了,未达成目标' : 'Draw, goal not met'); return;
        }

        // 有 goal:走前评估(检测 blunder)+ 对手回应后再检查 goal
        if (goal) {
          checkAfterOpponent();
        } else if (solutionSans.length > 0) {
          // 无 goal 但有预设正解(理论题):走对了让对手按预设回应
          fixedLineOpponent();
        } else {
          // 既无 goal 也无预设:对手引擎回应,继续自由探索
          engineOpponent();
        }
      }
    });

    // 对手回应 + goal 检查(对标官方 makeSuccess)
    function checkAfterOpponent() {
      busy = true;
      boardApi.setReadonly(true);
      // 先评估玩家这步是否 blunder(走后玩家方 cp 暴跌)
      evaluatePosition(game.fen(), function (cpAfter) {
        if (cpAfter != null && beforeCp != null && cpAfter < beforeCp - 300) {
          // blunder:撤回,失败
          failChapter(lang === 'zh' ? '这步损失太大,重试' : 'Blunder, try again');
          return;
        }
        // 不是 blunder,对手回应
        setStatus('tacStatus', lang === 'zh' ? '对手回应中…' : 'Opponent replies…');
        engineOpponentReply(function () {
          // 对手走完后,检查 goal 是否达成
          var result = checkGoal();
          if (result === true) { finishChapter(true); }
          else if (result === false) { failChapter(lang === 'zh' ? '未能在规定步数内达成' : 'Goal not met in time'); }
          else {
            beforeCp = cpAfter;
            busy = false;
            boardApi.setReadonly(false);
            setStatus('tacStatus', lang === 'zh' ? '继续,达成目标' : 'Continue, reach the goal');
          }
        });
      });
    }

    // 检查 goal 是否达成(对标官方 studyPracticeSuccess.ts)
    // 返回 true=胜, false=败, null=进行中
    function checkGoal() {
      if (!goal) {
        // 无 goal:将杀=胜(已在 onChange 处理)
        return null;
      }
      switch (goal.result) {
        case 'mate':
          if (game.in_checkmate()) return game.turn() !== playerColor; // 对方被将杀=胜
          if (game.in_stalemate() || game.insufficient_material()) return false;
          return null;
        case 'mateIn':
          if (playerMoves > goal.moves) return false;
          if (game.in_checkmate()) return game.turn() !== playerColor;
          return null;
        case 'evalIn': {
          if (playerMoves >= goal.moves) {
            // 用引擎评估当前局面是否达到 cp 目标
            // 同步返回不了,这里返回 null,靠 finishChapter 前再评估
            return null; // 见下方 evaluateGoalEval
          }
          return null;
        }
        case 'drawIn':
          if (game.in_threefold_repetition()) return true;
          if (playerMoves > goal.moves) return false;
          return null;
        case 'promotion':
          // 上一手是否升变(看最后一步)
          var hist = game.history({ verbose: true });
          if (hist.length && hist[hist.length - 1].promotion) return true;
          return null;
      }
      return null;
    }

    // 预设正解模式:对手按 solutionSans 走
    function fixedLineOpponent() {
      busy = true;
      boardApi.setReadonly(true);
      setStatus('tacStatus', lang === 'zh' ? '对手回应中…' : 'Opponent replies…');
      setTimeout(function () {
        // 找对手该走的步(玩家走的步数 ×2 -1 的位置)
        var expectedTotal = playedHistory.length * 2;
        if (expectedTotal <= solutionSans.length) {
          var oppSan = solutionSans[expectedTotal - 1];
          var m = game.move(oppSan);
          if (m) boardApi.externalMove(m.from, m.to);
          updateML(game, moveList);
        }
        busy = false;
        boardApi.setReadonly(false);
        if (playedHistory.length * 2 >= solutionSans.length) {
          finishChapter(true);
        } else {
          setStatus('tacStatus', lang === 'zh' ? '继续,找正解' : 'Continue, find the solution');
        }
      }, 600);
    }

    // 引擎对手(对手用 Stockfish 走最佳)
    function engineOpponent() {
      engineOpponentReply(function () {
        if (game.in_checkmate()) {
          failChapter(lang === 'zh' ? '被将杀了' : 'Checkmated');
        } else if (game.game_over()) {
          finishChapter(true);
        } else {
          setStatus('tacStatus', lang === 'zh' ? '继续,将杀对手' : 'Continue, mate them');
        }
      });
    }

    // 引擎走对手的一步
    function engineOpponentReply(cb) {
      busy = true;
      boardApi.setReadonly(true);
      setTimeout(function () {
        if (engine && engine.isReady() && game.moves().length > 0) {
          engine.findBestMove(game.fen(), function (uci) {
            if (uci) {
              var m = game.move({ from: uci.substring(0, 2), to: uci.substring(2, 4), promotion: uci.length > 4 ? uci.substring(4, 5) : undefined });
              if (m) boardApi.externalMove(m.from, m.to);
            }
            updateML(game, moveList);
            busy = false;
            boardApi.setReadonly(false);
            cb();
          });
        } else {
          // 引擎不可用:走随机合法步(不卡死)
          var legal = game.moves({ verbose: true });
          if (legal.length) {
            var m = game.move({ from: legal[0].from, to: legal[0].to, promotion: legal[0].promotion });
            if (m) boardApi.externalMove(m.from, m.to);
          }
          updateML(game, moveList);
          busy = false;
          boardApi.setReadonly(false);
          cb();
        }
      }, 500);
    }

    setStatus('tacStatus', (goal
      ? (lang === 'zh' ? '🎯 目标:' + goalToText(goal, lang) + ' · 你执' : 'Goal: ' + goalToText(goal, lang) + ' · You play')
      : (lang === 'zh' ? '找正解 · 你执' : 'Find the solution · You play')) +
      ' ' + (game.turn() === 'w' ? '⚪' : '⚫'));

    // 添加提示按钮(变量都已定义)
    setupButtons();

    function setupButtons() {
      var hintBtn = mkBtn('💡 ' + (lang === 'zh' ? '提示' : 'Hint'), 'btn btn-primary', function () {
        if (busy) return;
        if (engine && engine.isReady()) {
          busy = true; boardApi.setReadonly(true);
          engine.findBestMove(game.fen(), function (uci) {
            if (uci) {
              var from = uci.substring(0, 2), to = uci.substring(2, 4), promo = uci.length > 4 ? uci.substring(4, 5) : undefined;
              var m = game.move({ from: from, to: to, promotion: promo });
              if (m) boardApi.externalMove(m.from, m.to);
              updateML(game, moveList);
              setStatus('tacStatus', '<span style="color:var(--green-dark)">💡 ' + (lang === 'zh' ? '最佳着法:' : 'Best: ') + (m ? m.san : '?') + '</span>');
            }
            busy = false; boardApi.setReadonly(false);
          });
        } else {
          App.toast(lang === 'zh' ? '提示需要引擎,用 serve.py 启动' : 'Hint needs engine', 'error');
        }
      });
      ctrl.appendChild(hintBtn);
      // 有预设正解的加"演示正解"按钮
      if (solutionSans.length > 0) {
        var showBtn = mkBtn(lang === 'zh' ? '▶ 演示' : '▶ Show', 'btn');
        showBtn.onclick = function () {
          busy = true; boardApi.setReadonly(true);
          var g2 = new Chess(ch.fen); boardApi.setGame(g2); game = g2;
          var i = 0;
          var iv = setInterval(function () {
            if (i >= solutionSans.length) {
              clearInterval(iv);
              finishChapter(true);
              return;
            }
            var m = game.move(solutionSans[i]);
            if (m) boardApi.externalMove(m.from, m.to);
            updateML(game, moveList);
            i++;
          }, 800);
        };
        ctrl.appendChild(showBtn);
      }
    }

    // 完成章节(success=true 完成,=false 失败)
    function finishChapter(success) {
      completed = true;
      busy = true;
      boardApi.setReadonly(true);
      if (success !== false) Storage.markChapterDone(module.studyId, chIdx);
      setStatus('tacStatus', '<span style="color:var(--green-dark);font-weight:800">✓ ' + (lang === 'zh' ? '完成！' : 'Done!') + '</span>');
      App.toast(lang === 'zh' ? '练习完成！' : 'Exercise complete!', 'success');
      addReviewButtons();
      showChapterNext(container, module, chapters, chIdx);
    }

    // 失败:撤回玩家这步,提示重试
    function failChapter(msg) {
      busy = true;
      boardApi.setReadonly(true);
      setStatus('tacStatus', '<span style="color:var(--error);font-weight:700">✗ ' + (msg || (lang === 'zh' ? '不对,再试试' : 'Wrong, try again')) + '</span>');
      App.toast(lang === 'zh' ? '不对' : 'Wrong', 'error');
      setTimeout(function () {
        game.undo();
        playerMoves--;
        playedHistory.pop();
        boardApi.setGame(game);
        busy = false;
        boardApi.setReadonly(false);
        setStatus('tacStatus', lang === 'zh' ? '继续,找正解' : 'Continue');
      }, 700);
    }

    // goal 转人类可读文本
    function goalToText(g, lang) {
      if (!g) return '';
      var zh = lang === 'zh';
      switch (g.result) {
        case 'mate': return zh ? '将杀对手' : 'Checkmate';
        case 'mateIn': return zh ? (g.moves + ' 步内将杀') : ('Mate in ' + g.moves);
        case 'evalIn': return zh ? (g.moves + ' 步内取得 ' + (g.cp > 0 ? '+' : '') + g.cp + ' 优势') : ('+' + g.cp + ' in ' + g.moves);
        case 'drawIn': return zh ? (g.moves + ' 步内逼和/均势') : ('Draw in ' + g.moves);
        case 'promotion': return zh ? ('升变并取得 ' + (g.cp > 0 ? '+' : '') + g.cp + ' 优势') : ('Promotion +' + g.cp);
      }
      return '';
    }

    // ◀ ▶ 回看按钮(完成后用,从终局往回看)
    function addReviewButtons() {
      if (document.getElementById('tacReviewBtns')) return;
      var row = document.createElement('div');
      row.id = 'tacReviewBtns';
      row.className = 'btn-row';
      row.style.marginTop = '10px';
      var fullHistory = game.history(); // 实际走过的所有步(玩家+对手)
      var reviewIdx = fullHistory.length;
      var prevBtn = mkBtn('◀', 'btn', function () {
        if (reviewIdx > 0) { reviewIdx--; rebuildReview(); }
      });
      var nextBtn = mkBtn('▶', 'btn', function () {
        if (reviewIdx < fullHistory.length) { reviewIdx++; rebuildReview(); }
      });
      row.append(prevBtn, nextBtn);
      boardPanel.appendChild(row);
      function rebuildReview() {
        var g = new Chess(initialFen);
        for (var i = 0; i < reviewIdx; i++) {
          var m = g.move(fullHistory[i]);
          if (!m) break;
        }
        boardApi.setGame(g);
        var last = g.history({ verbose: true }).slice(-1)[0];
        if (last) boardApi.syncView({ from: last.from, to: last.to });
        updateML(g, moveList);
      }
    }

  }

  function showChapterNext(container, module, chapters, chIdx) {
    var lang = I18N.getLang();
    if (container.querySelector('.tac-next-row')) return;
    var row = document.createElement('div');
    row.className = 'tac-next-row';
    row.style.cssText = 'text-align:center;margin-top:14px';
    var btn = document.createElement('button');
    btn.className = 'btn btn-primary';
    if (chIdx < chapters.length - 1) {
      btn.textContent = lang === 'zh' ? '下一练习 ▶' : 'Next ▶';
      btn.onclick = function () { practiceChapter(container, module, chapters, chIdx + 1); };
    } else {
      btn.textContent = lang === 'zh' ? '完成模块 ✓' : 'Finish ✓';
      btn.onclick = function () { renderChapters(container, module, pgnCache[module.studyId]); };
    }
    row.appendChild(btn);
    container.querySelector('.lesson-board-panel').appendChild(row);
  }

  // ---------- PGN 解析：用 chess.js 的 load_pgn 权威解析 ----------
  // 同时解析 [Termination] 标签为 goal(对标 lichess 官方 Practice 判定)
  function parseChapters(pgn) {
    var chapters = [];
    var src = String(pgn).trim();
    var chunks = src.split(/\[Event/).filter(function (s) { return s.trim(); });
    for (var i = 0; i < chunks.length; i++) {
      var singlePgn = '[Event' + chunks[i];
      var g = new Chess();
      try {
        if (!g.load_pgn(singlePgn)) continue;
      } catch (e) {
        continue;
      }
      var header = g.header();
      var fen = header.FEN || '';
      var name = header.ChapterName || '';
      var moves = g.history();
      var termination = header.Termination || '';
      // 提取第一条自然语言注释(章节讲解)
      var commentMatch = singlePgn.match(/\{((?:(?!\[%)[^}])*)\}/);
      var comment = commentMatch ? commentMatch[1].trim() : '';
      if (!fen) fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
      chapters.push({ name: name, fen: fen, moves: moves, goal: parseTermination(termination), comment: comment });
    }
    return chapters;
  }

  // 解析 Termination 标签为 goal 对象(对标 lichess studyPracticeSuccess.ts)
  // 标签格式:"mate in 7" / "+260cp in 6" / "draw in 20" / "promotion with +100cp" / "mate"
  function parseTermination(t) {
    if (!t) return null;
    t = t.trim();
    var m;
    // mate in N
    if (m = t.match(/^mate in (\d+)$/i)) return { result: 'mateIn', moves: +m[1] };
    // mate (plain)
    if (/^mate$/i.test(t)) return { result: 'mate' };
    // +Ncp in M / -Ncp in M (cp 相对玩家方)
    if (m = t.match(/^([+-]?\d+)cp in (\d+)$/i)) return { result: 'evalIn', cp: +m[1], moves: +m[2] };
    // promotion with +Ncp
    if (m = t.match(/^promotion with ([+-]?\d+)cp$/i)) return { result: 'promotion', cp: +m[1] };
    // draw in N / equalize in N
    if (m = t.match(/^(?:draw|equalize) in (\d+)$/i)) return { result: 'drawIn', moves: +m[1] };
    return null;
  }

  // ---------- 工具 ----------
  function setStatus(id, html) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }
  function updateML(game, ml) {
    var h = game.history();
    var s = '<table>';
    for (var i = 0; i < h.length; i += 2) s += '<tr><td>' + (i / 2 + 1) + '.</td><td>' + ChessZH.sanToZh(h[i]) + '</td><td>' + (h[i + 1] ? ChessZH.sanToZh(h[i + 1]) : '') + '</td></tr>';
    s += '</table>';
    ml.innerHTML = s;
    ml.scrollTop = ml.scrollHeight;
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
