/**
 * 研习视图(Studies · 对标 lichess.org/study)
 * ============================================================
 * 数据来源:Lichess /api/study/by/{username}(带 token,列研习)
 *           + /api/study/{id}.pgn(导出研习 PGN)
 *
 * 流程:
 *   1. 输入用户名(默认 arex,lichess 官方 Practice 作者)→ 拉公开研习列表
 *   2. 点开某个研习 → 拉取 PGN,解析章节
 *   3. 浏览章节:棋盘 + PGN 走法,逐章翻看,解读用 translateText 翻译
 *
 * 翻译:PGN 里的英文注释/章节名用 ChessZH.translateText 处理
 * ============================================================
 */
var StudyView = (function () {

  var studyListCache = {};

  function render(container) {
    var lang = I18N.getLang();
    container.innerHTML =
      '<h1 class="page-title">' + (lang === 'zh' ? '研习' : 'Studies') + '</h1>' +
      '<div class="page-subtitle">' + (lang === 'zh' ? '浏览 Lichess 公开研习,带解读翻译' : 'Browse Lichess public studies with translated notes') + '</div>';

    if (!Lichess.isOnline()) {
      var off = document.createElement('div');
      off.className = 'card';
      off.style.cssText = 'max-width:560px;border-color:var(--warning)';
      off.innerHTML = '<div style="color:var(--warning);font-weight:700">⚠ ' +
        (lang === 'zh' ? '当前离线。研习需要联网。' : 'Offline. Studies require internet.') + '</div>';
      container.appendChild(off);
      return null;
    }

    // 精选教学作者(内置,点击直接浏览)
    var FEATURED_AUTHORS = [
      { user: 'arex', zh: '官方战术/残局教学', en: 'Official tactics/endgame', icon: '🎯' },
      { user: 'lichess', zh: '官方账号(大师对局注释)', en: 'Official (master games)', icon: '♞' }
    ];

    // 精选作者卡片区
    var featBox = document.createElement('div');
    featBox.style.cssText = 'max-width:560px;margin-bottom:16px';
    featBox.innerHTML = '<div style="font-weight:700;margin-bottom:10px">' + (lang === 'zh' ? '推荐作者(点击浏览)' : 'Featured authors') + '</div>';
    var featGrid = document.createElement('div');
    featGrid.className = 'path-grid';
    FEATURED_AUTHORS.forEach(function (a) {
      var card = document.createElement('div');
      card.className = 'path-tile';
      card.style.cursor = 'pointer';
      card.innerHTML =
        '<div style="font-size:28px;margin-bottom:8px">' + a.icon + '</div>' +
        '<div class="tile-name">' + a.user + '</div>' +
        '<div class="tile-name-en">' + (lang === 'zh' ? a.zh : a.en) + '</div>';
      card.onclick = function () {
        document.getElementById('studyUser').value = a.user;
        loadUserStudies(listBox, a.user);
      };
      featGrid.appendChild(card);
    });
    featBox.appendChild(featGrid);
    container.appendChild(featBox);

    // 搜索栏:输入任意用户名拉研习
    var searchBar = document.createElement('div');
    searchBar.className = 'card';
    searchBar.style.cssText = 'max-width:560px;margin-bottom:16px;display:flex;gap:8px;align-items:center;flex-wrap:wrap';
    searchBar.innerHTML =
      '<div style="font-weight:700">' + (lang === 'zh' ? '或输入 Lichess 用户名:' : 'Or enter username:') + '</div>' +
      '<input id="studyUser" class="ana-input" placeholder="lichess username" style="flex:1;min-width:120px;padding:6px;font-family:var(--font-mono)">' +
      '<button class="btn btn-primary" id="studySearch">' + (lang === 'zh' ? '搜索' : 'Search') + '</button>';
    container.appendChild(searchBar);

    var listBox = document.createElement('div');
    listBox.id = 'studyList';
    container.appendChild(listBox);

    document.getElementById('studySearch').onclick = function () {
      var user = document.getElementById('studyUser').value.trim();
      if (user) loadUserStudies(listBox, user);
    };
    // 回车也触发搜索
    document.getElementById('studyUser').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') document.getElementById('studySearch').click();
    });

    // 默认加载第一个推荐作者
    loadUserStudies(listBox, FEATURED_AUTHORS[0].user);
    return null;
  }

  // 拉取某用户的公开研习列表
  function loadUserStudies(container, username) {
    var lang = I18N.getLang();
    container.innerHTML = '<div style="text-align:center;padding:30px;color:var(--text-muted)">' +
      (lang === 'zh' ? '正在加载 ' : 'Loading ') + username + (lang === 'zh' ? ' 的研习…' : '\'s studies…') + '</div>';

    Lichess.listUserStudies(username, function (ok, studies) {
      if (!ok || !studies || !studies.length) {
        container.innerHTML = '<div class="card" style="max-width:560px;border-color:var(--error)">' +
          '<div style="color:var(--error)">⚠ ' + (lang === 'zh' ? '没有找到公开研习,或加载失败(需要 Token)' : 'No public studies found, or load failed (token required)') + '</div></div>';
        return;
      }
      studyListCache[username] = studies;
      renderStudyList(container, username, studies);
    });
  }

  // 渲染研习列表
  function renderStudyList(container, username, studies) {
    var lang = I18N.getLang();
    container.innerHTML = '';
    var count = document.createElement('div');
    count.style.cssText = 'font-size:13px;color:var(--text-muted);margin-bottom:12px';
    count.textContent = username + ' · ' + studies.length + (lang === 'zh' ? ' 个研习' : ' studies');
    container.appendChild(count);

    studies.forEach(function (s) {
      var card = document.createElement('div');
      card.className = 'card';
      card.style.cssText = 'margin-bottom:10px;cursor:pointer;border:2px solid var(--border)';
      var name = ChessZH.translateText(s.name || s.id);
      var date = s.updatedAt ? new Date(s.updatedAt).toLocaleDateString() : '';
      card.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
          '<div style="font-weight:700">' + name + '</div>' +
          '<div style="color:var(--green-dark);font-size:20px">▶</div>' +
        '</div>' +
        (date ? '<div style="font-size:11px;color:var(--text-muted);margin-top:4px">' + date + '</div>' : '');
      card.onmouseenter = function () { card.style.borderColor = 'var(--green)'; };
      card.onmouseleave = function () { card.style.borderColor = 'var(--border)'; };
      card.onclick = function () { openStudy(container, username, s); };
      container.appendChild(card);
    });
  }

  // 打开一个研习:拉 PGN,解析章节,浏览
  function openStudy(container, username, study) {
    var lang = I18N.getLang();
    container.innerHTML = '';
    var back = mkBtn('← ' + (lang === 'zh' ? '返回研习列表' : 'Back'), 'btn', function () {
      renderStudyList(container, username, studyListCache[username] || []);
    });
    back.style.marginBottom = '16px';
    container.appendChild(back);

    var title = document.createElement('h2');
    title.style.cssText = 'font-size:18px;font-weight:800;margin-bottom:16px';
    title.textContent = ChessZH.translateText(study.name || study.id);
    container.appendChild(title);

    var loadBox = document.createElement('div');
    loadBox.className = 'card';
    loadBox.style.maxWidth = '560px';
    loadBox.innerHTML = '<div style="text-align:center;padding:30px;color:var(--text-muted)">' +
      (lang === 'zh' ? '正在加载研习内容…' : 'Loading study…') + '</div>';
    container.appendChild(loadBox);

    Lichess.getStudyPGN(study.id, function (ok, pgn) {
      loadBox.remove();
      if (!ok || !pgn) {
        var err = document.createElement('div');
        err.className = 'card';
        err.style.cssText = 'max-width:560px;border-color:var(--error)';
        err.innerHTML = '<div style="color:var(--error)">⚠ ' + (lang === 'zh' ? '加载失败' : 'Load failed') + '</div>';
        container.appendChild(err);
        return;
      }
      var chapters = parseStudyChapters(pgn);
      renderChapters(container, chapters);
    });
  }

  // 渲染章节列表 + 浏览
  function renderChapters(container, chapters) {
    var lang = I18N.getLang();
    if (!chapters.length) {
      var empty = document.createElement('div');
      empty.className = 'card';
      empty.textContent = lang === 'zh' ? '该研习没有可浏览的章节' : 'No chapters to browse';
      container.appendChild(empty);
      return;
    }

    // 当前浏览的章节索引
    var curIdx = 0;

    // 章节选择条
    var selBox = document.createElement('div');
    selBox.style.cssText = 'margin-bottom:14px;display:flex;gap:6px;flex-wrap:wrap;max-width:560px';
    chapters.forEach(function (ch, i) {
      var btn = document.createElement('button');
      btn.className = 'option-btn' + (i === 0 ? ' active' : '');
      btn.style.fontSize = '12px';
      btn.textContent = (i + 1);
      btn.title = ch.name || '';
      btn.onclick = function () {
        curIdx = i;
        selBox.querySelectorAll('.option-btn').forEach(function (b, j) { b.classList.toggle('active', j === i); });
        showChapter();
      };
      selBox.appendChild(btn);
    });
    container.appendChild(selBox);

    // 棋盘 + 信息区
    var layout = document.createElement('div');
    layout.className = 'lesson-layout';
    var boardPanel = document.createElement('div');
    boardPanel.className = 'lesson-board-panel';
    var status = document.createElement('div');
    status.className = 'status-bar';
    status.id = 'studyStatus';
    boardPanel.appendChild(status);
    var boardContainer = document.createElement('div');
    boardContainer.id = 'studyBoard';
    boardPanel.appendChild(boardContainer);

    // 翻页控制
    var ctrl = document.createElement('div');
    ctrl.className = 'btn-row';
    var prevStep = mkBtn('◀', 'btn');
    var nextStep = mkBtn('▶', 'btn');
    ctrl.append(prevStep, nextStep);
    boardPanel.appendChild(ctrl);

    var side = document.createElement('div');
    side.className = 'lesson-side';
    var infoBox = document.createElement('div');
    infoBox.className = 'objective-box';
    infoBox.id = 'studyInfo';
    side.appendChild(infoBox);

    var moveBox = document.createElement('div');
    moveBox.style.cssText = 'margin-top:14px';
    moveBox.innerHTML = '<div style="font-weight:800;font-size:13px;margin-bottom:8px">' + (lang === 'zh' ? '走法' : 'Moves') + '</div>';
    var moveList = document.createElement('div');
    moveList.className = 'move-list';
    moveList.style.maxHeight = '260px';
    moveBox.appendChild(moveList);
    side.appendChild(moveBox);

    layout.append(boardPanel, side);
    container.appendChild(layout);

    var game = new Chess();
    var boardApi = ChessBoard.mount(boardContainer, { game: game, readonly: true });
    var stepIdx = 0;

    function showChapter() {
      var ch = chapters[curIdx];
      game = ch.fen ? new Chess(ch.fen) : new Chess();
      stepIdx = ch.moves.length;
      boardApi.setGame(game);
      var last = game.history({ verbose: true }).slice(-1)[0];
      if (last) boardApi.syncView({ from: last.from, to: last.to });
      // 章节名 + 解读翻译
      var note = (ch.comment && ch.comment.length > 5) ? ChessZH.translateText(ch.comment) : '';
      infoBox.innerHTML =
        '<div class="objective-label">' + (lang === 'zh' ? '章节' : 'CHAPTER') + ' ' + (curIdx + 1) + '/' + chapters.length + '</div>' +
        '<div class="objective-text">' + (ch.name ? ChessZH.chapter(ch.name) : (lang === 'zh' ? '章节 ' + (curIdx + 1) : 'Chapter ' + (curIdx + 1))) + '</div>' +
        (note ? '<div style="margin-top:10px;font-size:13px;color:var(--text-secondary);line-height:1.6">' + note + '</div>' : '');
      updateML();
      setStatus('studyStatus', (lang === 'zh' ? '第 ' : 'Step ') + stepIdx + '/' + ch.moves.length + (ch.fen ? ' · ' + (lang === 'zh' ? '指定局面' : 'custom position') : ''));
    }

    function rebuildToStep(n) {
      var ch = chapters[curIdx];
      game = ch.fen ? new Chess(ch.fen) : new Chess();
      for (var i = 0; i < n; i++) {
        if (!game.move(ch.moves[i])) break;
      }
      boardApi.setGame(game);
      var last = game.history({ verbose: true }).slice(-1)[0];
      if (last) boardApi.syncView({ from: last.from, to: last.to });
      stepIdx = n;
      updateML();
      setStatus('studyStatus', (lang === 'zh' ? '第 ' : 'Step ') + stepIdx + '/' + ch.moves.length);
    }

    prevStep.onclick = function () { if (stepIdx > 0) rebuildToStep(stepIdx - 1); };
    nextStep.onclick = function () {
      var ch = chapters[curIdx];
      if (stepIdx < ch.moves.length) rebuildToStep(stepIdx + 1);
    };

    function updateML() {
      var h = game.history();
      var s = '<table>';
      for (var i = 0; i < h.length; i += 2) s += '<tr><td>' + (i / 2 + 1) + '.</td><td>' + ChessZH.sanToZh(h[i]) + '</td><td>' + (h[i + 1] ? ChessZH.sanToZh(h[i + 1]) : '') + '</td></tr>';
      s += '</table>';
      moveList.innerHTML = s;
      moveList.scrollTop = moveList.scrollHeight;
    }

    showChapter();
  }

  // 解析研习 PGN 为章节(复用 load_pgn,提取注释)
  function parseStudyChapters(pgn) {
    var chapters = [];
    var src = String(pgn).trim();
    var chunks = src.split(/\[Event/).filter(function (s) { return s.trim(); });
    for (var i = 0; i < chunks.length; i++) {
      var singlePgn = '[Event' + chunks[i];
      var g = new Chess();
      try { if (!g.load_pgn(singlePgn)) continue; } catch (e) { continue; }
      var header = g.header();
      var fen = header.FEN || '';
      var name = header.ChapterName || '';
      var moves = g.history();
      // 提取 PGN 里的注释(第一个 {...} 块,通常是章节讲解)
      var commentMatch = singlePgn.match(/\{([\s\S]*?)\}/);
      var comment = commentMatch ? commentMatch[1].replace(/\[%[^]]*\]/g, '').trim() : '';
      chapters.push({ name: name, fen: fen, moves: moves, comment: comment });
    }
    return chapters;
  }

  function setStatus(id, html) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }
  function mkBtn(text, cls) {
    var b = document.createElement('button');
    b.className = cls || 'btn';
    b.textContent = text;
    return b;
  }

  return { render: render };
})();
