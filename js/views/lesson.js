/**
 * 微课播放器
 * 支持 4 种类型：
 *   concept  —— 概念课：棋盘分步演示 + 富文本讲解 + 原理标签
 *   challenge—— 挑战课：陷阱局面加载 + 演示陷阱走法 + 揭示教训
 *   quiz     —— 测验课：原理思考题（选项 + 解释）
 *   game     —— 实战课：跳转对局训练
 *
 * 完成本课自动解锁下一课，全部完成回开局列表。
 */
var LessonView = (function () {

  function render(container, lessonId) {
    var lang = I18N.getLang();
    var lesson = Curriculum.getLesson(lessonId);
    if (!lesson) { App.show('path'); return null; }
    var op = Curriculum.getOpening(lesson.openingId);
    var lessons = Curriculum.getOpeningLessons(lesson.openingId);
    var order = lesson.order;

    container.innerHTML = '';

    // 顶部面包屑
    var topbar = document.createElement('div');
    topbar.className = 'lesson-topbar';
    topbar.innerHTML =
      '<button class="btn" id="lessonBack">← ' + (lang === 'zh' ? '返回' : 'Back') + '</button>' +
      '<div class="lesson-breadcrumb">' +
        (lang === 'zh' ? op.name : op.nameEn) + ' · ' +
        '<b>' + (lang === 'zh' ? lesson.title.zh : lesson.title.en) + '</b>' +
        ' · ' + order + '/' + lessons.length +
      '</div>';
    container.appendChild(topbar);
    document.getElementById('lessonBack').onclick = function () { App.show('opening', lesson.openingId); };

    // 主体
    var layout = document.createElement('div');
    layout.className = 'lesson-layout';
    var boardPanel = document.createElement('div');
    boardPanel.className = 'lesson-board-panel';
    var side = document.createElement('div');
    side.className = 'lesson-side';

    // 学习目标
    var objBox = document.createElement('div');
    objBox.className = 'objective-box';
    objBox.innerHTML =
      '<div class="objective-label">' + (lang === 'zh' ? '学习目标' : 'OBJECTIVE') + '</div>' +
      '<div class="objective-text">' + (lang === 'zh' ? lesson.objective.zh : lesson.objective.en) + '</div>';
    side.appendChild(objBox);

    // 内容区（动态填充）
    var contentBox = document.createElement('div');
    contentBox.className = 'content-box';
    side.appendChild(contentBox);

    // 棋盘容器
    var boardContainer = document.createElement('div');
    boardContainer.id = 'lessonBoard';
    var ctrlRow = document.createElement('div');
    ctrlRow.className = 'btn-row';
    boardPanel.appendChild(boardContainer);
    boardPanel.appendChild(ctrlRow);

    layout.appendChild(boardPanel);
    layout.appendChild(side);
    container.appendChild(layout);

    var game = new Chess();
    var boardApi = ChessBoard.mount(boardContainer, { game: game, readonly: true });

    var principleLabels = {
      center: { zh: '控制中心', en: 'Center' },
      develop: { zh: '出子', en: 'Develop' },
      castle: { zh: '易位', en: 'Castle' },
      structure: { zh: '兵结构', en: 'Structure' },
      king_safety: { zh: '王安全', en: 'King Safety' }
    };

    // ===== 按类型分发 =====
    if (lesson.type === 'concept' && lesson.steps) {
      renderConcept(contentBox, ctrlRow, lesson, op);
    } else if (lesson.type === 'challenge' || lesson.showTraps) {
      renderChallenge(contentBox, ctrlRow, lesson, op);
    } else if (lesson.type === 'quiz' || lesson.quiz) {
      renderQuiz(contentBox, ctrlRow, lesson, op);
    } else if (lesson.showVariations) {
      renderVariations(contentBox, ctrlRow, lesson, op);
    } else {
      // 纯文字概念课
      contentBox.innerHTML = (lang === 'zh' ? lesson.content.zh : lesson.content.en);
      ctrlRow.style.display = 'none';
    }

    // 完成按钮（所有类型共用）
    var actionRow = document.createElement('div');
    actionRow.style.cssText = 'margin-top:24px;display:flex;justify-content:flex-end;gap:10px';
    var nextLesson = order < lessons.length ? lessons[order] : null;
    var done = Storage.isLessonDone(lesson.id);
    var completeBtn = document.createElement('button');
    completeBtn.className = 'btn btn-primary btn-lg';
    completeBtn.innerHTML = done
      ? (nextLesson ? (lang === 'zh' ? '下一课 ▶' : 'Next ▶') : (lang === 'zh' ? '完成 ✓' : 'Done ✓'))
      : (lang === 'zh' ? '✓ 完成本课' : '✓ Complete');
    completeBtn.onclick = function () {
      if (!done) {
        Storage.completeLesson(lesson.id);
        App.toast(lang === 'zh' ? '已完成本课！' : 'Lesson complete!', 'success');
      }
      if (nextLesson) App.show('lesson', nextLesson.id);
      else App.show('opening', lesson.openingId);
    };
    actionRow.appendChild(completeBtn);
    side.appendChild(actionRow);

    return null;

    // ============ 概念课：分步演示 + 原理标签 ============
    function renderConcept(contentBox, ctrlRow, lesson, op) {
      var steps = lesson.steps;
      var startStep = lesson.startStep || 0;
      var stepIdx = -1; // -1 = 初始局面

      var prevBtn = mkBtn('◀', 'btn');
      var playBtn = mkBtn(lang === 'zh' ? '自动播放' : 'Auto', 'btn btn-primary');
      var nextBtn = mkBtn('▶', 'btn');
      ctrlRow.append(prevBtn, playBtn, nextBtn);

      var dotsBox = document.createElement('div');
      dotsBox.className = 'step-dots';
      ctrlRow.parentNode.insertBefore(dotsBox, ctrlRow.nextSibling);

      function gotoStep(n) {
        n = Math.max(-1, Math.min(steps.length - 1, n));
        stepIdx = n;
        game.reset();
        for (var i = 0; i <= n; i++) {
          var target = steps[i];
          if (target.startStep !== undefined) {} // 无关
          game.move(target.san);
        }
        var last = n >= 0 ? game.history({ verbose: true }).slice(-1)[0] : null;
        boardApi.setGame(game);
        if (last) boardApi.syncView({ from: last.from, to: last.to });
        updatePanel();
      }

      function updatePanel() {
        prevBtn.disabled = stepIdx < 0;
        nextBtn.disabled = stepIdx >= steps.length - 1;
        playBtn.textContent = stepIdx >= steps.length - 1 ? (lang === 'zh' ? '已完成' : 'Done') : (lang === 'zh' ? '自动播放' : 'Auto');

        // 步骤圆点
        var dotsHtml = '';
        for (var i = 0; i < steps.length; i++) {
          var cls = 'step-dot' + (i <= stepIdx ? ' done' : '') + (i === stepIdx ? ' current' : '');
          dotsHtml += '<div class="' + cls + '"></div>';
        }
        dotsBox.innerHTML = dotsHtml;

        // 讲解
        if (stepIdx < 0) {
          contentBox.innerHTML =
            '<p>' + (lang === 'zh' ? '点击 <b>▶</b> 开始演示，每步将讲解背后的开局原理。' : 'Click <b>▶</b> to start. Each move explains the principle behind it.') + '</p>' +
            '<p style="color:var(--text-muted);font-size:13px">' + (lang === 'zh' ? lesson.content.zh : lesson.content.en) + '</p>';
        } else {
          var m = steps[stepIdx];
          var prinTag = m.principle && principleLabels[m.principle]
            ? '<span class="principle-tag ' + m.principle + '">' + principleLabels[m.principle][lang] + '</span>'
            : '';
          var moveNum = Math.floor(stepIdx / 2) + 1;
          var dot = stepIdx % 2 === 0 ? '.' : '...';
          contentBox.innerHTML =
            '<p style="font-size:12px;color:var(--text-muted);font-weight:700">' +
              (lang === 'zh' ? '第 ' + (stepIdx + 1) + ' 步' : 'STEP ' + (stepIdx + 1)) + prinTag + '</p>' +
            '<p style="font-size:22px;font-weight:800;color:var(--green-dark);margin:2px 0 10px">' + moveNum + dot + ' ' + m.san + '</p>' +
            '<p>' + (lang === 'zh' ? m.comment.zh : m.comment.en) + '</p>';
        }
      }

      var autoTimer = null;
      prevBtn.onclick = function () { stopAuto(); gotoStep(stepIdx - 1); };
      nextBtn.onclick = function () { stopAuto(); gotoStep(stepIdx + 1); };
      playBtn.onclick = function () {
        if (autoTimer) { stopAuto(); return; }
        if (stepIdx >= steps.length - 1) gotoStep(-1);
        autoTimer = setInterval(function () {
          if (stepIdx >= steps.length - 1) { stopAuto(); return; }
          gotoStep(stepIdx + 1);
        }, 2000);
        playBtn.textContent = lang === 'zh' ? '暂停' : 'Pause';
      };
      function stopAuto() { if (autoTimer) { clearInterval(autoTimer); autoTimer = null; updatePanel(); } }

      gotoStep(startStep - 1 < 0 ? -1 : startStep - 1); // 从指定步开始（默认初始）
    }

    // ============ 挑战课：陷阱演示 ============
    function renderChallenge(contentBox, ctrlRow, lesson, op) {
      var traps = op.traps.filter(function (t) { return t.lesson.zh.indexOf('待填充') === -1; });
      var currentTrap = null;
      var trapStepIdx = 0;

      // 陷阱选择
      var selectorBox = document.createElement('div');
      selectorBox.style.marginBottom = '12px';
      var selectorHtml = '<div style="font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:8px">' + (lang === 'zh' ? '选择陷阱' : 'Select a trap') + '</div><div class="option-group">';
      traps.forEach(function (t, i) {
        selectorHtml += '<button class="option-btn trap-select-btn' + (i === 0 ? ' active' : '') + '" data-idx="' + i + '">' + t.name + '</button>';
      });
      selectorHtml += '</div>';
      selectorBox.innerHTML = selectorHtml;
      contentBox.parentNode.insertBefore(selectorBox, contentBox);
      contentBox.parentNode.removeChild(objBox); // 挑战课用陷阱说明替代目标
      contentBox.parentNode.insertBefore(objBox, selectorBox);

      var showBtn = mkBtn(lang === 'zh' ? '▶ 演示陷阱' : '▶ Show trap', 'btn btn-primary');
      ctrlRow.appendChild(showBtn);

      function selectTrap(idx) {
        currentTrap = traps[idx];
        trapStepIdx = 0;
        game = new Chess(currentTrap.fen);
        boardApi.setGame(game);
        var victimLabel = currentTrap.victim === 'w' ? (lang === 'zh' ? '白方中招' : 'White trapped') : (lang === 'zh' ? '黑方中招' : 'Black trapped');
        objBox.innerHTML =
          '<div class="objective-label" style="color:var(--error)">' + currentTrap.name + '</div>' +
          '<div class="objective-text">' + victimLabel + '</div>';
        contentBox.innerHTML = '<p>' + (lang === 'zh' ? currentTrap.lesson.zh : currentTrap.lesson.en) + '</p>';
        showBtn.textContent = lang === 'zh' ? '▶ 演示陷阱' : '▶ Show trap';
        showBtn.disabled = false;
      }

      showBtn.onclick = function () {
        if (!currentTrap || !currentTrap.trapLine.length) return;
        var i = 0;
        showBtn.disabled = true;
        var iv = setInterval(function () {
          if (i >= currentTrap.trapLine.length) {
            clearInterval(iv);
            showBtn.disabled = false;
            showBtn.textContent = lang === 'zh' ? '↻ 重播' : '↻ Replay';
            return;
          }
          var mv = game.move(currentTrap.trapLine[i]);
          if (mv) boardApi.externalMove(mv.from, mv.to);
          i++;
        }, 900);
      };

      selectorBox.querySelectorAll('.trap-select-btn').forEach(function (b) {
        b.onclick = function () {
          selectorBox.querySelectorAll('.trap-select-btn').forEach(function (x) { x.classList.remove('active'); });
          b.classList.add('active');
          selectTrap(parseInt(b.dataset.idx));
        };
      });

      if (traps.length) selectTrap(0);
    }

    // ============ 测验课：原理思考题 ============
    function renderQuiz(contentBox, ctrlRow, lesson, op) {
      var questions = lesson.quiz || op.quiz || [];
      var qIdx = 0;
      var score = 0;
      var answered = false;
      var letters = ['A', 'B', 'C', 'D'];  // 提到外层,answer 函数要访问
      ctrlRow.style.display = 'none';

      // 先显示中局计划内容（如果带 middlegame）
      var introBox = document.createElement('div');
      if (lesson.showMiddlegame && op.middlegame) {
        introBox.className = 'content-box';
        introBox.style.marginBottom = '16px';
        introBox.innerHTML = (lang === 'zh' ? lesson.content.zh : lesson.content.en);
        contentBox.parentNode.insertBefore(introBox, contentBox);
      }

      var qBox = document.createElement('div');
      qBox.style.marginTop = '16px';
      contentBox.parentNode.appendChild(qBox);

      loadQ();

      function loadQ() {
        answered = false;
        var q = questions[qIdx];
        qBox.innerHTML =
          '<div style="font-size:12px;font-weight:700;color:var(--green-dark);margin-bottom:8px">' +
            (lang === 'zh' ? '思考题 ' + (qIdx + 1) + '/' + questions.length : 'QUESTION ' + (qIdx + 1) + '/' + questions.length) + '</div>' +
          '<div style="font-size:15px;font-weight:700;margin-bottom:14px">' + (lang === 'zh' ? q.question.zh : q.question.en) + '</div>';

        var optBox = document.createElement('div');
        q.options.forEach(function (o, i) {
          var btn = document.createElement('button');
          btn.className = 'quiz-option';
          btn.innerHTML = '<b style="margin-right:8px">' + letters[i] + '.</b>' + (lang === 'zh' ? o.text.zh : o.text.en);
          btn.onclick = function () { answer(i, o, btn, q, optBox); };
          optBox.appendChild(btn);
        });
        qBox.appendChild(optBox);
      }

      function answer(i, opt, btn, q, optBox) {
        if (answered) return;
        answered = true;
        var allBtns = optBox.querySelectorAll('.quiz-option');
        allBtns.forEach(function (b) { b.classList.add('disabled'); });
        if (opt.correct) {
          score++;
          btn.classList.add('correct');
          App.toast(lang === 'zh' ? '正确！' : 'Correct!', 'success');
        } else {
          btn.classList.add('wrong');
          allBtns.forEach(function (b, j) { if (q.options[j].correct) b.classList.add('correct'); });
        }
        // 显示解释
        q.options.forEach(function (o, j) {
          var exp = document.createElement('div');
          exp.className = 'quiz-explain';
          exp.innerHTML = '<b>' + (o.correct ? '✓ ' : '✗ ') + letters[j] + '：</b>' + (lang === 'zh' ? o.explain.zh : o.explain.en);
          allBtns[j].appendChild(exp);
        });
        // 下一题
        setTimeout(function () {
          var nextRow = document.createElement('div');
          nextRow.style.cssText = 'text-align:center;margin-top:14px';
          var nb = document.createElement('button');
          nb.className = 'btn btn-primary';
          if (qIdx < questions.length - 1) {
            nb.textContent = lang === 'zh' ? '下一题 ▶' : 'Next ▶';
            nb.onclick = function () { qIdx++; loadQ(); };
          } else {
            nb.textContent = (lang === 'zh' ? '完成测验 ✓ (得分 ' + score + '/' + questions.length + ')' : 'Finish ✓ (' + score + '/' + questions.length + ')');
            nb.onclick = function () {
              Storage.recordQuiz(op.id, score, questions.length);
              App.toast(lang === 'zh' ? '测验完成！得分 ' + score + '/' + questions.length : 'Quiz done! ' + score + '/' + questions.length, 'success');
            };
          }
          nextRow.appendChild(nb);
          qBox.appendChild(nextRow);
        }, 500);
      }
    }

    // ============ 变着课：变着选择演示 ============
    function renderVariations(contentBox, ctrlRow, lesson, op) {
      var variations = op.variations || [];
      var currentVar = null;
      var varStepIdx = -1;

      contentBox.innerHTML = (lang === 'zh' ? lesson.content.zh : lesson.content.en);

      var varList = document.createElement('div');
      varList.style.marginTop = '14px';
      variations.forEach(function (v, i) {
        var card = document.createElement('div');
        card.className = 'card';
        card.style.cssText = 'margin-bottom:10px;cursor:pointer;padding:14px;border:2px solid var(--border)';
        card.innerHTML =
          '<div style="font-weight:700">' + (lang === 'zh' ? v.name : v.nameEn) +
            '<span style="font-size:11px;background:var(--bg-alt);padding:2px 8px;border-radius:8px;margin-left:8px">' + (v.style ? (lang === 'zh' ? v.style.zh : v.style.en) : '') + '</span>' +
          '</div>' +
          '<div style="font-family:var(--font-mono);font-size:12px;color:var(--green-dark);margin-top:4px">' + v.moves.join(' ') + '</div>';
        card.onclick = function () {
          varList.querySelectorAll('.card').forEach(function (c) { c.style.borderColor = 'var(--border)'; });
          card.style.borderColor = 'var(--green)';
          selectVar(i);
        };
        varList.appendChild(card);
      });
      contentBox.appendChild(varList);

      var prevBtn = mkBtn('◀', 'btn');
      var nextBtn = mkBtn('▶', 'btn');
      ctrlRow.append(prevBtn, nextBtn);

      var detailBox = document.createElement('div');
      detailBox.style.cssText = 'margin-top:14px;padding:12px;background:var(--green-lighter);border-radius:8px;font-size:13px;display:none';
      contentBox.appendChild(detailBox);

      function selectVar(idx) {
        currentVar = variations[idx];
        varStepIdx = -1;
        game.reset();
        boardApi.setGame(game);
        detailBox.style.display = 'none';
        updateCtrl();
      }
      function updateCtrl() {
        if (!currentVar) return;
        prevBtn.disabled = varStepIdx < 0;
        nextBtn.disabled = varStepIdx >= currentVar.moves.length - 1;
        if (varStepIdx === currentVar.moves.length - 1) {
          detailBox.style.display = 'block';
          detailBox.innerHTML = (lang === 'zh' ? currentVar.note.zh : currentVar.note.en);
        }
      }
      prevBtn.onclick = function () {
        if (!currentVar || varStepIdx < 0) return;
        varStepIdx--;
        game.reset();
        for (var i = 0; i <= varStepIdx; i++) game.move(currentVar.moves[i]);
        var last = varStepIdx >= 0 ? game.history({ verbose: true }).slice(-1)[0] : null;
        boardApi.setGame(game);
        if (last) boardApi.syncView({ from: last.from, to: last.to });
        detailBox.style.display = 'none';
        updateCtrl();
      };
      nextBtn.onclick = function () {
        if (!currentVar || varStepIdx >= currentVar.moves.length - 1) return;
        varStepIdx++;
        var mv = game.move(currentVar.moves[varStepIdx]);
        if (mv) boardApi.externalMove(mv.from, mv.to);
        updateCtrl();
      };

      if (variations.length) {
        selectVar(0);
        varList.querySelectorAll('.card')[0].style.borderColor = 'var(--green)';
      }
    }
  }

  function mkBtn(text, cls) {
    var b = document.createElement('button');
    b.className = cls || 'btn';
    b.textContent = text;
    return b;
  }

  return { render: render };
})();
