/**
 * 学习进度视图
 * 展示：总进度 + 各开局完成情况 + 对局历史 + 重置
 */
var ProgressView = (function () {
  function render(container) {
    var lang = I18N.getLang();
    var stats = Curriculum.getProgressStats();
    var pct = stats.totalLessons > 0 ? Math.round(stats.completedLessons / stats.totalLessons * 100) : 0;
    var data = Storage.getAll();

    container.innerHTML =
      '<h1 class="page-title">' + (lang === 'zh' ? '学习进度' : 'Progress') + '</h1>' +
      '<div class="page-subtitle">' + (lang === 'zh' ? '你的学习轨迹' : 'Your learning journey') + '</div>';

    // 总进度卡
    var totalCard = document.createElement('div');
    totalCard.className = 'card';
    totalCard.style.cssText = 'max-width:480px;margin-bottom:24px;display:flex;align-items:center;gap:20px';
    var circleSize = 90;
    var circumference = 2 * Math.PI * 40;
    var offset = circumference * (1 - pct / 100);
    totalCard.innerHTML =
      '<svg width="' + circleSize + '" height="' + circleSize + '" style="flex-shrink:0">' +
        '<circle cx="45" cy="45" r="40" fill="none" stroke="#e0e0e0" stroke-width="8"/>' +
        '<circle cx="45" cy="45" r="40" fill="none" stroke="#769656" stroke-width="8" stroke-linecap="round" ' +
          'stroke-dasharray="' + circumference + '" stroke-dashoffset="' + offset + '" transform="rotate(-90 45 45)"/>' +
        '<text x="45" y="52" text-anchor="middle" font-size="20" font-weight="800" fill="#3d5a2a">' + pct + '%</text>' +
      '</svg>' +
      '<div>' +
        '<div style="font-size:16px;font-weight:800">' + (lang === 'zh' ? '总进度' : 'Overall') + '</div>' +
        '<div style="color:var(--text-secondary);font-size:14px;margin-top:4px">' +
          stats.completedLessons + '/' + stats.totalLessons + ' ' + (lang === 'zh' ? '节微课完成' : 'lessons complete') +
        '</div>' +
      '</div>';
    container.appendChild(totalCard);

    // 各等级/开局进度
    Curriculum.TIERS.forEach(function (tier) {
      var tierSection = document.createElement('div');
      tierSection.style.marginBottom = '20px';
      tierSection.innerHTML =
        '<div class="tier-header">' +
          '<div class="tier-dot" style="background:' + tier.color + '"></div>' +
          '<div class="tier-title" style="font-size:15px">' + tier.name[lang] + '</div>' +
        '</div>';

      tier.openings.forEach(function (oid) {
        var op = Curriculum.getOpening(oid);
        var p = Curriculum.getOpeningProgress(oid);
        var opPct = p.total > 0 ? Math.round(p.done / p.total * 100) : 0;
        var complete = Curriculum.isOpeningComplete(oid);
        var row = document.createElement('div');
        row.className = 'card';
        row.style.cssText = 'margin-bottom:8px;padding:14px 18px;display:flex;align-items:center;gap:14px;cursor:pointer';
        row.innerHTML =
          '<div style="flex:1">' +
            '<div style="font-weight:700;font-size:14px">' + (lang === 'zh' ? op.name : op.nameEn) + (complete ? ' <span class="badge badge-done">✓</span>' : '') + '</div>' +
            '<div style="font-size:12px;color:var(--text-muted)">' + p.done + '/' + p.total + ' ' + (lang === 'zh' ? '课' : 'lessons') + '</div>' +
          '</div>' +
          '<div class="tile-progress-bar" style="width:100px"><div class="tile-progress-fill" style="width:' + opPct + '%;background:' + tier.color + '"></div></div>' +
          '<span style="font-size:12px;color:var(--text-muted);width:36px;text-align:right">' + opPct + '%</span>';
        row.onclick = function () { App.show('opening', oid); };
        tierSection.appendChild(row);
      });
      container.appendChild(tierSection);
    });

    // 对局历史
    var games = data.games || [];
    var gameCard = document.createElement('div');
    gameCard.className = 'card';
    gameCard.style.marginBottom = '16px';
    var gHtml = '<div style="font-weight:800;margin-bottom:10px">' + (lang === 'zh' ? '对局历史' : 'Game History') + ' (' + games.length + ')</div>';
    if (games.length === 0) {
      gHtml += '<div style="color:var(--text-muted);font-size:13px">' + (lang === 'zh' ? '还没有对局' : 'No games yet') + '</div>';
    } else {
      gHtml += '<div class="move-list" style="max-height:180px"><table>';
      var lbl = { win: lang === 'zh' ? '胜' : 'Win', lose: lang === 'zh' ? '负' : 'Loss', draw: lang === 'zh' ? '和' : 'Draw' };
      var col = { win: 'var(--green-dark)', lose: 'var(--error)', draw: 'var(--text-muted)' };
      games.slice().reverse().forEach(function (g) {
        var d = new Date(g.time);
        gHtml += '<tr><td style="color:' + col[g.result] + ';font-weight:700">' + lbl[g.result] + '</td><td>' + g.moves + (lang === 'zh' ? '步' : ' moves') + '</td><td>' + (d.getMonth()+1)+'/'+d.getDate() + '</td></tr>';
      });
      gHtml += '</table></div>';
    }
    gameCard.innerHTML = gHtml;
    container.appendChild(gameCard);

    // 重置按钮
    if (stats.completedLessons > 0 || games.length > 0) {
      var resetBtn = document.createElement('button');
      resetBtn.className = 'btn';
      resetBtn.style.cssText = 'background:var(--error);color:#fff;border-color:var(--error)';
      resetBtn.textContent = lang === 'zh' ? '清除所有进度' : 'Reset all progress';
      resetBtn.onclick = function () {
        if (confirm(lang === 'zh' ? '确定清除所有学习进度？此操作不可恢复。' : 'Clear all progress? This cannot be undone.')) {
          Storage.reset();
          App.toast(lang === 'zh' ? '已清除' : 'Cleared', 'success');
          render(container);
        }
      };
      container.appendChild(resetBtn);
    }

    return null;
  }
  return { render: render };
})();
