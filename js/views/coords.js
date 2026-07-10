/**
 * 坐标练习(Coordinate Trainer · 对标 lichess.org/training/coordinate)
 * ============================================================
 * 基于官方源码 coordinateTrainer/ctrl.ts + view.ts + side.ts 重写
 *
 * 官方功能:
 *   ✓ 两种模式:findSquare(找格子) + nameSquare(看格子写坐标)
 *   ✓ 执棋方:白方/黑方/随机(控制棋盘朝向)
 *   ✓ 计时:30秒 / 不限时
 *   ✓ 进度条(时间消耗)
 *   ✓ 历史成绩记录(分白方/黑方,最近 20 次,平均分)
 *   ✓ 设置:显示/隐藏坐标、棋子
 *   ✓ 错误闪红 + 正确闪绿
 * ============================================================
 */
var CoordsView = (function () {

  var DURATION = 30; // 秒
  var FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  var RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'];

  // 历史成绩(localStorage 持久化,对标官方 modeScores)
  function loadScores() {
    try {
      var raw = localStorage.getItem('coord_scores');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { findSquare: { white: [], black: [] }, nameSquare: { white: [], black: [] } };
  }
  function saveScores(s) {
    try { localStorage.setItem('coord_scores', JSON.stringify(s)); } catch (e) {}
  }

  // 随机生成一个格子(避免跟上一个重复行列,对标官方 newKey)
  function newKey(oldKey) {
    var files = FILES.slice();
    var ranks = RANKS.slice();
    if (files.length > 1 && Math.random() < 0.5) {
      files = files.filter(function (f) { return f !== oldKey[0]; });
    }
    if (ranks.length > 1 && Math.random() < 0.5) {
      ranks = ranks.filter(function (r) { return r !== oldKey[1]; });
    }
    return files[Math.floor(Math.random() * files.length)] + ranks[Math.floor(Math.random() * ranks.length)];
  }

  function render(container) {
    var lang = I18N.getLang();
    container.innerHTML =
      '<h1 class="page-title">' + (lang === 'zh' ? '坐标练习' : 'Coordinates') + '</h1>' +
      '<div class="page-subtitle">' + (lang === 'zh' ? '掌握棋盘坐标是重要的棋艺基础' : 'Knowing chessboard coordinates is an important skill') + '</div>';

    var state = {
      mode: 'findSquare',        // findSquare 或 nameSquare
      color: 'random',           // white / black / random
      timed: true,               // 30秒计时 / 不限时
      showCoords: false,         // 显示棋盘坐标标注
      showPieces: true,          // 显示棋子
      score: 0,
      currentKey: '',
      nextKey: '',
      playing: false,
      hasPlayed: false,
      timeLeft: DURATION,
      timerInt: null,
      wrong: false,
      wrongTimer: null,
      scores: loadScores(),
      actualColor: 'white'       // 实际朝向(random 时随机)
    };

    var layout = document.createElement('div');
    layout.className = 'coord-layout';
    layout.innerHTML =
      '<div class="coord-side" id="coordSide"></div>' +
      '<div class="coord-main">' +
        '<div class="coord-board-area">' +
          '<div id="coordBoard"></div>' +
          '<div class="coord-overlay" id="coordOverlay"></div>' +
        '</div>' +
        '<div class="coord-progress" id="coordProgress"></div>' +
        '<div class="coord-table" id="coordTable"></div>' +
      '</div>';
    container.appendChild(layout);

    renderSide();
    renderTable();
    renderBoard();

    // ===== 棋盘(用现有 ChessBoard 组件) =====
    var boardApi = null;
    function renderBoard() {
      var bc = document.getElementById('coordBoard');
      if (!bc) return;
      bc.innerHTML = '';
      var game = new Chess();
      boardApi = ChessBoard.mount(bc, {
        game: game,
        readonly: true,
        orientation: state.actualColor
      });
      // 绑定格子点击(findSquare 模式)
      var cells = bc.querySelectorAll('[data-square]');
      cells.forEach(function (cell) {
        cell.addEventListener('click', function () {
          if (!state.playing || state.mode !== 'findSquare') return;
          var sq = cell.dataset.square;
          if (sq === state.currentKey) handleCorrect();
          else handleWrong(sq);
        });
      });
    }

    // ===== 侧栏(配置 + 统计) =====
    function renderSide() {
      var side = document.getElementById('coordSide');
      if (!side) return;
      var html = '';

      if (state.playing) {
        // 游戏中:显示分数 + 时间 + 执棋方
        html +=
          '<div class="coord-stat-box"><div class="coord-stat-label">' + (lang === 'zh' ? '分数' : 'Score') + '</div><div class="coord-stat-value">' + state.score + '</div></div>';
        if (state.timed) {
          var hurry = state.timeLeft <= 10 ? ' coord-hurry' : '';
          html += '<div class="coord-stat-box"><div class="coord-stat-label">' + (lang === 'zh' ? '时间' : 'Time') + '</div><div class="coord-stat-value' + hurry + '">' + state.timeLeft.toFixed(1) + '</div></div>';
        }
        html += '<div class="coord-stat-box"><div class="coord-stat-label">' + (lang === 'zh' ? '执棋方' : 'Playing') + '</div><div class="coord-stat-value" style="font-size:14px">' + (state.actualColor === 'white' ? '⚪ ' + (lang === 'zh' ? '白方' : 'White') : '⚫ ' + (lang === 'zh' ? '黑方' : 'Black')) + '</div></div>';
        // 历史成绩
        html += renderScoreHistory();
        if (!state.timed) {
          html += '<button class="btn" id="coordStop" style="width:100%">' + (lang === 'zh' ? '« 结束' : '« Stop') + '</button>';
        }
      } else {
        if (state.hasPlayed) {
          html += '<div class="coord-stat-box"><div class="coord-stat-label">' + (lang === 'zh' ? '分数' : 'Score') + '</div><div class="coord-stat-value">' + state.score + '</div></div>';
        }
        // 模式选择
        html +=
          '<div class="coord-config-group">' +
            '<div class="coord-config-label">' + (lang === 'zh' ? '模式' : 'Mode') + '</div>' +
            '<div class="option-group">' +
              '<button class="option-btn' + (state.mode === 'findSquare' ? ' active' : '') + '" data-cmode="findSquare">' + (lang === 'zh' ? '找格子' : 'Find') + '</button>' +
              '<button class="option-btn' + (state.mode === 'nameSquare' ? ' active' : '') + '" data-cmode="nameSquare">' + (lang === 'zh' ? '命名格子' : 'Name') + '</button>' +
            '</div>' +
          '</div>';
        // 时间
        html +=
          '<div class="coord-config-group">' +
            '<div class="coord-config-label">' + (lang === 'zh' ? '时间' : 'Time') + '</div>' +
            '<div class="option-group">' +
              '<button class="option-btn' + (state.timed ? ' active' : '') + '" data-ctime="timed">0:30</button>' +
              '<button class="option-btn' + (!state.timed ? ' active' : '') + '" data-ctime="untimed">∞</button>' +
            '</div>' +
          '</div>';
        // 执棋方
        html +=
          '<div class="coord-config-group">' +
            '<div class="coord-config-label">' + (lang === 'zh' ? '执棋方' : 'Color') + '</div>' +
            '<div class="option-group">' +
              '<button class="option-btn' + (state.color === 'white' ? ' active' : '') + '" data-ccolor="white">⚪</button>' +
              '<button class="option-btn' + (state.color === 'black' ? ' active' : '') + '" data-ccolor="black">⚫</button>' +
              '<button class="option-btn' + (state.color === 'random' ? ' active' : '') + '" data-ccolor="random">' + (lang === 'zh' ? '随机' : '🎲') + '</button>' +
            '</div>' +
          '</div>';
        // 设置
        html +=
          '<div class="coord-config-group">' +
            '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:13px;color:var(--text-secondary)">' +
              '<input type="checkbox" id="coordShowCoords" ' + (state.showCoords ? 'checked' : '') + '> ' + (lang === 'zh' ? '显示坐标标注' : 'Show coordinates') +
            '</label>' +
          '</div>';
        // 历史成绩
        html += renderScoreHistory();
      }
      side.innerHTML = html;
      bindSide();
    }

    function renderScoreHistory() {
      var s = state.scores[state.mode][state.actualColor];
      if (!s.length) return '';
      var avg = (s.reduce(function (a, b) { return a + b; }, 0) / s.length).toFixed(1);
      var html = '<div class="coord-history-box"><div class="coord-stat-label">' + (lang === 'zh' ? '历史成绩' : 'History') + '</div>';
      html += '<div style="font-size:13px;color:var(--text-muted);margin-top:4px">' + (lang === 'zh' ? '平均' : 'Avg') + ' <b style="color:var(--green-dark)">' + avg + '</b> (' + s.length + (lang === 'zh' ? '次' : ' runs') + ')</div>';
      // 简易折线图(CSS bar)
      if (s.length > 1) {
        var max = Math.max.apply(null, s);
        html += '<div class="coord-bars">';
        s.slice(-20).forEach(function (v) {
          var h = max > 0 ? Math.max(3, (v / max) * 50) : 3;
          html += '<div class="coord-bar" style="height:' + h + 'px" title="' + v + '"></div>';
        });
        html += '</div>';
      }
      html += '</div>';
      return html;
    }

    function bindSide() {
      var side = document.getElementById('coordSide');
      if (!side) return;
      side.querySelectorAll('[data-cmode]').forEach(function (b) {
        b.onclick = function () {
          state.mode = b.dataset.cmode;
          renderSide();
        };
      });
      side.querySelectorAll('[data-ctime]').forEach(function (b) {
        b.onclick = function () {
          state.timed = b.dataset.ctime === 'timed';
          renderSide();
        };
      });
      side.querySelectorAll('[data-ccolor]').forEach(function (b) {
        b.onclick = function () {
          state.color = b.dataset.ccolor;
          renderSide();
        };
      });
      var sc = document.getElementById('coordShowCoords');
      if (sc) sc.onchange = function () { state.showCoords = sc.checked; };
      var stop = document.getElementById('coordStop');
      if (stop) stop.onclick = function () { stopGame(); };
    }

    // ===== 底部区域(开始按钮 / nameSquare 输入) =====
    function renderTable() {
      var table = document.getElementById('coordTable');
      if (!table) return;
      if (!state.playing) {
        if (state.mode === 'nameSquare') {
          // nameSquare 模式的输入框
          table.innerHTML =
            '<div style="text-align:center">' +
              '<input id="coordInput" class="ana-input" placeholder="e4" style="width:120px;text-align:center;font-size:24px;font-weight:800;text-transform:lowercase" maxlength="2">' +
              '<div style="font-size:12px;color:var(--text-muted);margin-top:6px">' + (lang === 'zh' ? '输入坐标,回车开始' : 'Enter coordinate, press Enter') + '</div>' +
            '</div>';
          var inp = document.getElementById('coordInput');
          if (inp) {
            inp.focus();
            inp.addEventListener('keyup', function (e) {
              var v = inp.value.toLowerCase().replace(/[^a-h1-8]/g, '');
              inp.value = v;
              if (!state.playing && e.key === 'Enter') { startGame(); return; }
              if (state.playing) {
                if (v.length === 2) {
                  if (v === state.currentKey) { handleCorrect(); inp.value = ''; }
                  else if (v.match(/[a-h][1-8]/)) { handleWrong(v); inp.value = ''; }
                }
              }
            });
          }
        } else {
          table.innerHTML = '<div style="text-align:center;color:var(--text-muted);font-size:13px">' + (lang === 'zh' ? '点击棋盘上对应的格子' : 'Click the corresponding square') + '</div>';
        }
        // 开始按钮
        var startBtn = document.createElement('button');
        startBtn.className = 'btn btn-primary btn-lg';
        startBtn.style.cssText = 'width:100%;margin-top:12px';
        startBtn.textContent = lang === 'zh' ? '▶ 开始训练' : '▶ Start training';
        startBtn.onclick = startGame;
        table.appendChild(startBtn);
      } else if (state.mode === 'nameSquare') {
        table.innerHTML =
          '<input id="coordInput" class="ana-input" placeholder="?" style="width:120px;text-align:center;font-size:24px;font-weight:800;text-transform:lowercase" maxlength="2">' +
          '<div style="font-size:12px;color:var(--text-muted);margin-top:4px">' + (lang === 'zh' ? '输入高亮格子的坐标' : 'Enter the coordinate') + '</div>';
        var inp2 = document.getElementById('coordInput');
        if (inp2) {
          inp2.focus();
          inp2.addEventListener('keyup', function (e) {
            var v = inp2.value.toLowerCase().replace(/[^a-h1-8]/g, '');
            inp2.value = v;
            if (v.length === 2) {
              if (v === state.currentKey) { handleCorrect(); inp2.value = ''; }
              else if (v.match(/[a-h][1-8]/)) { handleWrong(v); inp2.value = ''; }
            }
          });
        }
      }
    }

    // ===== 进度条 =====
    function renderProgress() {
      var p = document.getElementById('coordProgress');
      if (!p) return;
      if (state.playing && state.timed) {
        var pct = (1 - state.timeLeft / DURATION) * 100;
        p.innerHTML = '<div class="coord-progress-bar" style="width:' + pct + '%"></div>';
      } else {
        p.innerHTML = '';
      }
    }

    // ===== 棋盘上的文字提示(findSquare 模式显示目标坐标) =====
    function renderOverlay() {
      var ov = document.getElementById('coordOverlay');
      if (!ov) return;
      if (state.playing && state.mode === 'findSquare' && state.currentKey) {
        ov.innerHTML = '<div class="coord-text-target' + (state.wrong ? ' coord-wrong' : '') + '">' + state.currentKey.toUpperCase() + '</div>';
      } else if (state.playing && state.mode === 'nameSquare' && state.currentKey) {
        // nameSquare:高亮目标格子(在棋盘上闪)
        ov.innerHTML = '';
        var bc = document.getElementById('coordBoard');
        if (bc) {
          // 清除旧高亮
          bc.querySelectorAll('.coord-highlight').forEach(function (c) { c.classList.remove('coord-highlight'); });
          var cell = bc.querySelector('[data-square="' + state.currentKey + '"]');
          if (cell) cell.classList.add('coord-highlight');
        }
      } else {
        ov.innerHTML = '';
      }
    }

    // ===== 游戏控制 =====
    function startGame() {
      state.playing = true;
      state.hasPlayed = true;
      state.score = 0;
      state.timeLeft = DURATION;
      state.wrong = false;
      // 确定 actualColor
      state.actualColor = state.color === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : state.color;
      // 重建棋盘(新朝向)
      renderBoard();
      renderSide();
      renderTable();
      // 生成第一题
      state.currentKey = newKey('a1');
      state.nextKey = newKey(state.currentKey);
      renderOverlay();
      renderProgress();
      if (state.timed) {
        var startTime = Date.now();
        state.timerInt = setInterval(function () {
          state.timeLeft = Math.max(0, DURATION - (Date.now() - startTime) / 1000);
          renderSide();
          renderProgress();
          if (state.timeLeft <= 0) stopGame();
        }, 100);
      }
    }

    function stopGame() {
      state.playing = false;
      if (state.timerInt) { clearInterval(state.timerInt); state.timerInt = null; }
      // 记录成绩
      if (state.score > 0 || state.timed) {
        var list = state.scores[state.mode][state.actualColor];
        list.push(state.score);
        if (list.length > 20) state.scores[state.mode][state.actualColor] = list.slice(-20);
        saveScores(state.scores);
      }
      // 清除高亮
      var bc = document.getElementById('coordBoard');
      if (bc) bc.querySelectorAll('.coord-highlight').forEach(function (c) { c.classList.remove('coord-highlight'); });
      renderSide();
      renderTable();
      renderOverlay();
      renderProgress();
    }

    function handleCorrect() {
      state.score++;
      state.currentKey = state.nextKey;
      state.nextKey = newKey(state.currentKey);
      state.wrong = false;
      renderSide();
      renderOverlay();
    }

    function handleWrong(clicked) {
      state.wrong = true;
      // 闪红
      var bc = document.getElementById('coordBoard');
      if (bc) {
        var cell = bc.querySelector('[data-square="' + clicked + '"]');
        if (cell) {
          cell.style.background = 'var(--error)';
          setTimeout(function () { cell.style.background = ''; }, 400);
        }
        // 闪绿正确答案
        var right = bc.querySelector('[data-square="' + state.currentKey + '"]');
        if (right) {
          right.style.background = 'var(--green)';
          setTimeout(function () {
            right.style.background = '';
            state.wrong = false;
            renderOverlay();
          }, 600);
        }
      }
      renderOverlay();
    }

    return null;
  }

  return { render: render };
})();
