/**
 * 学习路径首页视图
 * 展示 3 个等级 × 6 个开局的蛇形 tile 网格，含锁定/进度/完成状态
 */
var PathView = (function () {

  function render(container) {
    var lang = I18N.getLang();

    container.innerHTML =
      '<h1 class="page-title">' + (lang === 'zh' ? '学习路径' : 'Learning Path') + '</h1>' +
      '<div class="page-subtitle">' + (lang === 'zh'
        ? '按顺序完成每个开局的微课，逐步掌握 6 大开局体系'
        : 'Complete lessons in order to master 6 opening systems') + '</div>';

    Curriculum.TIERS.forEach(function (tier) {
      var section = document.createElement('div');
      section.className = 'tier-section';

      // 等级标题
      var header = document.createElement('div');
      header.className = 'tier-header';
      header.innerHTML =
        '<div class="tier-dot" style="background:' + tier.color + '"></div>' +
        '<div class="tier-title">' + tier.name[lang] + '</div>' +
        '<div class="tier-desc">' + tier.desc[lang] + '</div>';
      section.appendChild(header);

      // 开局 tile 网格
      var grid = document.createElement('div');
      grid.className = 'path-grid';

      tier.openings.forEach(function (oid) {
        var op = Curriculum.getOpening(oid);
        if (!op) return;
        var unlocked = Curriculum.isOpeningUnlocked(oid);
        var progress = Curriculum.getOpeningProgress(oid);
        var complete = Curriculum.isOpeningComplete(oid);
        var pct = progress.total > 0 ? Math.round(progress.done / progress.total * 100) : 0;

        var tile = document.createElement('div');
        tile.className = 'path-tile' + (!unlocked ? ' locked' : '') + (complete ? ' completed' : '');
        tile.innerHTML =
          '<div class="tile-top">' +
            '<span class="badge ' + tier.badge + '">' + op.eco + '</span>' +
            (complete ? '<div class="tile-check">✓</div>' : '') +
            (!unlocked && !complete ? '<div class="tile-lock">🔒</div>' : '') +
          '</div>' +
          '<div class="tile-name">' + (lang === 'zh' ? op.name : op.nameEn) + '</div>' +
          '<div class="tile-name-en">' + (lang === 'zh' ? op.nameEn : op.name) + '</div>' +
          '<div class="tile-meta">' +
            '<span>' + progress.done + '/' + progress.total + ' ' + (lang === 'zh' ? '课' : 'lessons') + '</span>' +
          '</div>' +
          '<div class="tile-progress">' +
            '<div class="tile-progress-bar"><div class="tile-progress-fill" style="width:' + pct + '%;background:' + tier.color + '"></div></div>' +
            '<span style="font-size:11px;color:var(--text-muted)">' + pct + '%</span>' +
          '</div>';

        if (unlocked) {
          tile.addEventListener('click', function () {
            App.show('opening', oid);
          });
        }
        grid.appendChild(tile);
      });

      section.appendChild(grid);
      container.appendChild(section);
    });

    return null;
  }

  // ============ 开局微课列表页 ============
  function renderOpening(container, openingId) {
    var lang = I18N.getLang();
    var op = Curriculum.getOpening(openingId);
    if (!op) { App.show('path'); return null; }
    var lessons = Curriculum.getOpeningLessons(openingId);
    var progress = Curriculum.getOpeningProgress(openingId);

    // 返回 + 标题
    var backBtn = document.createElement('button');
    backBtn.className = 'btn';
    backBtn.textContent = '← ' + (lang === 'zh' ? '返回路径' : 'Back to path');
    backBtn.style.marginBottom = '16px';
    backBtn.onclick = function () { App.show('path'); };

    var header = document.createElement('div');
    header.style.marginBottom = '24px';
    header.innerHTML =
      '<div style="font-size:12px;font-weight:800;color:var(--green-dark);letter-spacing:1px">' + op.eco + '</div>' +
      '<h1 class="page-title" style="margin-top:4px">' + (lang === 'zh' ? op.name : op.nameEn) + '</h1>' +
      '<div style="font-size:13px;color:var(--text-muted);font-style:italic">' + (lang === 'zh' ? op.nameEn : op.name) + '</div>' +
      '<div style="margin-top:10px;font-size:13px;color:var(--text-secondary)">' +
        progress.done + '/' + progress.total + ' ' + (lang === 'zh' ? '节微课完成' : 'lessons complete') +
      '</div>';

    container.appendChild(backBtn);
    container.appendChild(header);

    // 微课列表
    var listTitle = document.createElement('div');
    listTitle.style.cssText = 'font-size:16px;font-weight:800;margin-bottom:14px';
    listTitle.textContent = lang === 'zh' ? '微课列表' : 'Lessons';
    container.appendChild(listTitle);

    var typeLabels = {
      concept: { zh: '📖 概念课', en: '📖 Concept' },
      challenge: { zh: '⚔️ 挑战课', en: '⚔️ Challenge' },
      quiz: { zh: '✏️ 测验课', en: '✏️ Quiz' },
      game: { zh: '♟ 实战课', en: '♟ Game' }
    };

    lessons.forEach(function (lesson, idx) {
      var unlocked = Curriculum.isLessonUnlocked(lesson.id);
      var done = Storage.isLessonDone(lesson.id);

      var card = document.createElement('div');
      card.className = 'path-tile' + (!unlocked ? ' locked' : '') + (done ? ' completed' : '');
      card.style.cssText = 'margin-bottom:12px;flex-direction:row;align-items:center;gap:16px;padding:16px 20px';
      card.innerHTML =
        '<div style="width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;flex-shrink:0;' +
          'background:' + (done ? 'var(--green)' : (unlocked ? 'var(--green-light)' : 'var(--bg-alt)')) +
          ';color:' + (done ? '#fff' : 'var(--text-muted)') + '">' +
          (done ? '✓' : (idx + 1)) +
        '</div>' +
        '<div style="flex:1">' +
          '<div style="font-weight:700;font-size:15px">' + (lang === 'zh' ? lesson.title.zh : lesson.title.en) + '</div>' +
          '<div style="font-size:12px;color:var(--text-muted);margin-top:2px">' + (typeLabels[lesson.type] ? typeLabels[lesson.type][lang] : lesson.type) + '</div>' +
        '</div>' +
        (!unlocked ? '<div class="tile-lock">🔒</div>' : '<div style="color:var(--green-dark);font-size:20px">▶</div>');

      if (unlocked) {
        card.style.cursor = 'pointer';
        card.onclick = function () { App.show('lesson', lesson.id); };
      }
      container.appendChild(card);
    });

    return null;
  }

  return { render: render, renderOpening: renderOpening };
})();
