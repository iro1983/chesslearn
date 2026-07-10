/**
 * 开局探索器视图（Opening Explorer · Lichess Masters）
 * ============================================================
 * 数据来源：explorer.lichess.ovh/masters（⚠ 必须带 Lichess Token，2025 年起强制认证）
 *
 * 功能：
 *   - 棋盘自由走子，每步实时查询该局面在大师对局中的统计
 *   - 显示：白胜/和棋/黑胜比例、各走法流行度、胜率
 *   - 点击某个走法可预览该走法后的统计
 *   - 首次使用引导用户填 Token（存 localStorage）
 *
 * Token 安全：只存用户自己浏览器，不进代码、不出对话。
 * ============================================================
 */
var ExplorerView = (function () {

  function render(container) {
    var lang = I18N.getLang();
    container.innerHTML =
      '<h1 class="page-title">' + (lang === 'zh' ? '开局探索器' : 'Opening Explorer') + '</h1>' +
      '<div class="page-subtitle">' + (lang === 'zh' ? '大师对局统计 · 来自 Lichess（需 Token）' : 'Master games stats · from Lichess (token required)') + '</div>';

    if (!Lichess.isOnline()) {
      var off = document.createElement('div');
      off.className = 'card';
      off.style.cssText = 'max-width:560px;border-color:var(--warning)';
      off.innerHTML = '<div style="color:var(--warning);font-weight:700">⚠ ' +
        (lang === 'zh' ? '当前离线。探索器需要联网。' : 'Offline. Explorer requires internet.') + '</div>';
      container.appendChild(off);
      return null;
    }

    // 没 Token → 显示引导
    if (!Lichess.hasToken()) {
      renderTokenGuide(container);
      return null;
    }

    renderExplorer(container);
    return null;
  }

  // ---------- Token 引导 ----------
  function renderTokenGuide(container) {
    var lang = I18N.getLang();
    var card = document.createElement('div');
    card.className = 'card';
    card.style.maxWidth = '620px';
    card.innerHTML =
      '<h2 style="font-size:17px;font-weight:800;margin-bottom:14px">🔑 ' + (lang === 'zh' ? '需要 Lichess API Token' : 'Lichess API Token Required') + '</h2>' +
      '<p style="font-size:13px;color:var(--text-secondary);line-height:1.6;margin-bottom:14px">' +
        (lang === 'zh'
          ? 'Lichess 在 2025 年起要求开局探索器必须认证。你需要一个个人 Token 才能查询大师对局统计。<br>Token 只存在<b>你本地浏览器</b>，不会上传任何地方。'
          : 'Since 2025, Lichess requires authentication for the opening explorer. You need a personal token to query master game stats.<br>The token is stored only in <b>your local browser</b> and never uploaded.') +
      '</p>' +
      '<div style="background:var(--bg-alt);padding:14px;border-radius:8px;margin-bottom:14px;font-size:13px;line-height:1.7">' +
        '<b>' + (lang === 'zh' ? '获取步骤：' : 'Steps:') + '</b><br>' +
        '1. ' + (lang === 'zh' ? '登录 lichess.org' : 'Log in to lichess.org') + '<br>' +
        '2. ' + (lang === 'zh' ? '访问 ' : 'Visit ') + '<a href="https://lichess.org/account/preferences/token" target="_blank" style="color:var(--green-dark)">lichess.org/account/preferences/token</a><br>' +
        '3. ' + (lang === 'zh' ? '点 "Generate token"，描述随便填（如 chesslearn）' : 'Click "Generate token", description optional') + '<br>' +
        '4. ' + (lang === 'zh' ? '生成后复制 <code>lip_xxx...</code> 令牌' : 'Copy the <code>lip_xxx...</code> token') +
      '</div>' +
      '<div style="margin-bottom:12px">' +
        '<input type="password" id="tokInput" class="ana-input" placeholder="lip_xxxxxxxxxxxxxxxx" style="width:100%;font-family:var(--font-mono);font-size:12px;padding:8px">' +
      '</div>' +
      '<div class="btn-row">' +
        '<button class="btn btn-primary" id="tokSave">' + (lang === 'zh' ? '保存并使用' : 'Save & use') + '</button>' +
        '<button class="btn" id="tokCancel">' + (lang === 'zh' ? '返回' : 'Back') + '</button>' +
      '</div>';
    container.appendChild(card);

    document.getElementById('tokSave').onclick = function () {
      var v = document.getElementById('tokInput').value.trim();
      if (!v) { App.toast(lang === 'zh' ? '请输入 Token' : 'Enter token', 'error'); return; }
      Lichess.setToken(v);
      // 验证
      Lichess.verifyToken(function (ok, acc) {
        if (ok) {
          App.toast((lang === 'zh' ? 'Token 有效，欢迎 ' : 'Token valid, welcome ') + (acc ? acc.username : ''), 'success');
          render(container);
        } else {
          App.toast(lang === 'zh' ? 'Token 无效，请检查' : 'Invalid token', 'error');
          Lichess.setToken('');
        }
      });
    };
    document.getElementById('tokCancel').onclick = function () { App.show('path'); };
  }

  // ---------- 探索器主界面 ----------
  function renderExplorer(container) {
    var lang = I18N.getLang();
    container.innerHTML = '';

    // 顶栏：Token 状态 + 重置
    var topbar = document.createElement('div');
    topbar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:16px';
    topbar.innerHTML =
      '<div style="font-size:12px;color:var(--text-muted)">🔑 ' + (lang === 'zh' ? 'Token 已设置' : 'Token set') + '</div>';
    var resetTok = mkBtn(lang === 'zh' ? '更换 Token' : 'Change token', 'btn', function () {
      var input = prompt(lang === 'zh' ? '输入新的 Lichess Token（留空则恢复预置）：' : 'Enter new Lichess token (blank to reset):', '');
      if (input !== null) {
        if (input.trim()) Lichess.setToken(input.trim());
        else Lichess.resetToken();
        render(container);
      }
    });
    topbar.appendChild(resetTok);
    container.appendChild(topbar);

    var state = {
      game: new Chess(),
      boardApi: null
    };

    var layout = document.createElement('div');
    layout.className = 'lesson-layout';
    var boardPanel = document.createElement('div');
    boardPanel.className = 'lesson-board-panel';

    var boardContainer = document.createElement('div');
    boardContainer.id = 'expBoard';
    boardPanel.appendChild(boardContainer);

    var ctrl = document.createElement('div');
    ctrl.className = 'btn-row';
    var undoBtn = mkBtn(lang === 'zh' ? '悔棋' : 'Undo', 'btn', function () {
      state.game.undo();
      state.boardApi.setGame(state.game);
      queryAndRender(state);
    });
    var resetBtn = mkBtn(lang === 'zh' ? '重置' : 'Reset', 'btn', function () {
      state.game.reset();
      state.boardApi.setGame(state.game);
      queryAndRender(state);
    });
    var flipBtn = mkBtn(lang === 'zh' ? '翻转' : 'Flip', 'btn', function () {
      state.boardApi.setOrientation(state.boardApi.getOrientation() === 'white' ? 'black' : 'white');
    });
    ctrl.append(undoBtn, resetBtn, flipBtn);
    boardPanel.appendChild(ctrl);

    var side = document.createElement('div');
    side.className = 'lesson-side';

    // 当前局面信息
    var posBox = document.createElement('div');
    posBox.className = 'objective-box';
    posBox.id = 'expPos';
    side.appendChild(posBox);

    // 统计结果
    var statBox = document.createElement('div');
    statBox.style.cssText = 'margin-top:14px';
    statBox.innerHTML = '<div style="font-weight:800;font-size:13px;margin-bottom:8px">' + (lang === 'zh' ? '大师对局统计' : 'Master Games') + '</div>';
    var statContent = document.createElement('div');
    statContent.id = 'expStat';
    statBox.appendChild(statContent);
    side.appendChild(statBox);

    layout.append(boardPanel, side);
    container.appendChild(layout);

    state.boardApi = ChessBoard.mount(boardContainer, {
      game: state.game,
      onChange: function () { queryAndRender(state); }
    });

    queryAndRender(state);
  }

  function queryAndRender(state) {
    var lang = I18N.getLang();
    var posBox = document.getElementById('expPos');
    var statContent = document.getElementById('expStat');

    // 当前局面描述
    var sans = state.game.history();
    var openingName = '';
    var r = OpeningExplorer.lookup(sans);
    if (r.matched) {
      // 本地深度库(name 已是中文)或 ECO 库(name 是英文,需翻译)
      openingName = (lang === 'zh') ? ChessZH.opening(r.opening.name) : r.opening.nameEn;
    }

    posBox.innerHTML =
      '<div class="objective-label">' + (lang === 'zh' ? '当前局面' : 'POSITION') + '</div>' +
      '<div class="objective-text">' +
        (sans.length === 0 ? (lang === 'zh' ? '起始局面' : 'Initial position') : sans.join(' ')) +
        (openingName ? '<div style="font-size:12px;color:var(--green-dark);margin-top:4px">' + openingName + '</div>' : '') +
      '</div>';

    statContent.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text-muted)">' +
      (lang === 'zh' ? '查询中…' : 'Loading…') + '</div>';

    Lichess.getExplorerMasters(state.game.fen(), {}, function (ok, data) {
      if (!ok) {
        var msg = lang === 'zh' ? '查询失败' : 'Query failed';
        if (data && data.error === 'no_token') msg = lang === 'zh' ? 'Token 已失效，请重新设置' : 'Token invalid, please reset';
        else if (data && data.error === 'rate_limit') msg = lang === 'zh' ? 'Lichess 限流，请稍后再试' : 'Rate limited, try later';
        else if (data && data.error === 'unauthorized') msg = lang === 'zh' ? 'Token 无效' : 'Invalid token';
        statContent.innerHTML = '<div style="text-align:center;padding:20px;color:var(--error)">⚠ ' + msg + '</div>';
        return;
      }
      renderStats(state, data, statContent);
    });
  }

  function renderStats(state, data, statContent) {
    var lang = I18N.getLang();
    var moves = data.moves || [];
    var white = data.white || 0;
    var draws = data.draws || 0;
    var black = data.black || 0;
    var total = white + draws + black;

    if (total === 0) {
      statContent.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text-muted)">' +
        (lang === 'zh' ? '该局面在大师对局库中无记录' : 'No master games for this position') + '</div>';
      return;
    }

    // 总体胜负条
    var wPct = (white / total * 100).toFixed(0);
    var dPct = (draws / total * 100).toFixed(0);
    var bPct = (black / total * 100).toFixed(0);
    var html =
      '<div style="font-size:11px;color:var(--text-muted);margin-bottom:6px">' +
        (lang === 'zh' ? '共 ' : '') + total.toLocaleString() + (lang === 'zh' ? ' 盘大师对局' : ' master games') +
      '</div>' +
      '<div class="exp-winbar">' +
        '<div class="exp-win-w" style="width:' + wPct + '%" title="白胜 ' + white + '">' + (wPct > 12 ? wPct + '%' : '') + '</div>' +
        '<div class="exp-win-d" style="width:' + dPct + '%" title="和棋 ' + draws + '">' + (dPct > 12 ? dPct + '%' : '') + '</div>' +
        '<div class="exp-win-b" style="width:' + bPct + '%" title="黑胜 ' + black + '">' + (bPct > 12 ? bPct + '%' : '') + '</div>' +
      '</div>' +
      '<div style="display:flex;font-size:10px;margin-top:4px;color:var(--text-muted)">' +
        '<span>⚪ ' + (lang === 'zh' ? '白' : 'W') + ' ' + wPct + '%</span>' +
        '<span style="margin-left:auto">🤝 ' + dPct + '%</span>' +
        '<span style="margin-left:auto">⚫ ' + bPct + '%</span>' +
      '</div>' +
      '<div style="margin-top:14px;font-size:12px;font-weight:700;color:var(--text-muted)">' + (lang === 'zh' ? '常见走法' : 'Popular moves') + '</div>' +
      '<div style="margin-top:6px">';

    // 各走法列表（按数量排序，取前 8）
    moves.slice(0, 8).forEach(function (m) {
      var mt = m.white + m.draws + m.black;
      var popularity = total > 0 ? (mt / total * 100).toFixed(1) : 0;
      var mw = mt > 0 ? (m.white / mt * 100).toFixed(0) : 0;
      var openingLabel = '';
      if (m.opening && m.opening.name) {
        openingLabel = ' · ' + ChessZH.opening(m.opening.name);
      }
      var row = document.createElement('div');
      row.className = 'exp-move-row';
      row.innerHTML =
        '<div style="font-family:var(--font-mono);font-weight:700;min-width:60px">' + m.san + '</div>' +
        '<div class="exp-move-bar"><div style="width:' + popularity + '%"></div></div>' +
        '<div style="font-size:11px;color:var(--text-muted);min-width:90px;text-align:right">' +
          popularity + '% · ' + (lang === 'zh' ? '白胜' : 'W') + mw + '%' +
        '</div>';
      row.style.cursor = 'pointer';
      row.title = openingLabel.replace(' · ', ''); // 鼠标悬停看开局名
      row.onclick = function () {
        // 点击走该步
        var mv = state.game.move(m.san);
        if (mv) { state.boardApi.externalMove(mv.from, mv.to); queryAndRender(state); }
      };
      html += row.outerHTML;
    });
    html += '</div>';

    statContent.innerHTML = html;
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
