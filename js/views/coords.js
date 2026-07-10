/**
 * 坐标练习视图(Coordinate Trainer · 对标 lichess.org/training/coordinate)
 * ============================================================
 * 规则(对标官方):显示一个格子名(如 e4),你点击棋盘上对应的格子。
 * 计时 30 秒,看你能点对多少个,错一个扣分。
 * ============================================================
 */
var CoordsView = (function () {

  var FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  var RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'];

  function render(container) {
    var lang = I18N.getLang();
    container.innerHTML =
      '<h1 class="page-title">' + (lang === 'zh' ? '坐标练习' : 'Coordinate Trainer') + '</h1>' +
      '<div class="page-subtitle">' + (lang === 'zh' ? '看格子名,点对应位置。30 秒看你能答对多少' : 'See a square name, click the right square. 30 seconds') + '</div>';

    var state = {
      score: 0,
      combo: 0,
      bestCombo: 0,
      target: '',
      timeLeft: 30,
      running: false,
      timerInt: null
    };

    // 顶部:分数 + 计时 + 开始按钮
    var topbar = document.createElement('div');
    topbar.className = 'card';
    topbar.style.cssText = 'max-width:480px;margin-bottom:16px;display:flex;align-items:center;gap:20px;flex-wrap:wrap';
    topbar.innerHTML =
      '<div style="text-align:center"><div style="font-size:11px;color:var(--text-muted);font-weight:700">' + (lang === 'zh' ? '分数' : 'SCORE') + '</div><div style="font-size:24px;font-weight:800;color:var(--green-dark)" id="coordScore">0</div></div>' +
      '<div style="text-align:center"><div style="font-size:11px;color:var(--text-muted);font-weight:700">' + (lang === 'zh' ? '连击' : 'COMBO') + '</div><div style="font-size:24px;font-weight:800;color:var(--warning)" id="coordCombo">0</div></div>' +
      '<div style="text-align:center"><div style="font-size:11px;color:var(--text-muted);font-weight:700">' + (lang === 'zh' ? '剩余' : 'TIME') + '</div><div style="font-size:24px;font-weight:800;color:var(--text)" id="coordTime">30</div></div>';
    var startBtn = document.createElement('button');
    startBtn.className = 'btn btn-primary';
    startBtn.style.marginLeft = 'auto';
    startBtn.textContent = lang === 'zh' ? '▶ 开始' : '▶ Start';
    startBtn.id = 'coordStart';
    topbar.appendChild(startBtn);
    container.appendChild(topbar);

    // 目标格子显示(大字)
    var targetBox = document.createElement('div');
    targetBox.className = 'card';
    targetBox.style.cssText = 'max-width:480px;margin-bottom:16px;text-align:center;padding:20px';
    targetBox.innerHTML = '<div style="font-size:12px;color:var(--text-muted);font-weight:700;margin-bottom:6px">' + (lang === 'zh' ? '找到这个格子' : 'FIND THIS SQUARE') + '</div><div id="coordTarget" style="font-size:48px;font-weight:800;color:var(--green-dark);letter-spacing:2px">—</div>';
    container.appendChild(targetBox);

    // 棋盘(用现有 ChessBoard 组件,空棋盘)
    var boardWrap = document.createElement('div');
    boardWrap.style.cssText = 'max-width:480px';
    var boardContainer = document.createElement('div');
    boardContainer.id = 'coordBoard';
    boardWrap.appendChild(boardContainer);
    container.appendChild(boardWrap);

    var game = new Chess();
    var boardApi = ChessBoard.mount(boardContainer, {
      game: game,
      readonly: true
    });

    // 给棋盘格子绑点击(覆写 readonly 的点击)
    function bindClicks() {
      var cells = boardContainer.querySelectorAll('[data-square]');
      cells.forEach(function (cell) {
        cell.addEventListener('click', function () {
          if (!state.running) return;
          var sq = cell.dataset.square;
          if (sq === state.target) {
            // 对
            state.score++;
            state.combo++;
            if (state.combo > state.bestCombo) state.bestCombo = state.combo;
            App.toast(lang === 'zh' ? '✓ 对!' : '✓ Correct!', 'success');
            cell.style.background = 'var(--green)';
            setTimeout(function () { cell.style.background = ''; nextTarget(); }, 200);
          } else {
            // 错
            state.score = Math.max(0, state.score - 1);
            state.combo = 0;
            App.toast((lang === 'zh' ? '✗ 这是 ' : '✗ That was ') + sq, 'error');
            cell.style.background = 'var(--error)';
            setTimeout(function () { cell.style.background = ''; }, 400);
            // 闪一下正确答案
            var rightCell = boardContainer.querySelector('[data-square="' + state.target + '"]');
            if (rightCell) {
              rightCell.style.background = 'var(--green)';
              setTimeout(function () { rightCell.style.background = ''; nextTarget(); }, 500);
            } else {
              nextTarget();
            }
          }
          updateUI();
        });
      });
    }
    bindClicks();

    function nextTarget() {
      var f = FILES[Math.floor(Math.random() * 8)];
      var r = RANKS[Math.floor(Math.random() * 8)];
      state.target = f + r;
      var el = document.getElementById('coordTarget');
      if (el) el.textContent = state.target.toUpperCase();
    }

    function updateUI() {
      var s = document.getElementById('coordScore');
      var c = document.getElementById('coordCombo');
      var t = document.getElementById('coordTime');
      if (s) s.textContent = state.score;
      if (c) c.textContent = state.combo;
      if (t) t.textContent = state.timeLeft;
    }

    startBtn.onclick = function () {
      if (state.running) return;
      state.score = 0;
      state.combo = 0;
      state.bestCombo = 0;
      state.timeLeft = 30;
      state.running = true;
      startBtn.disabled = true;
      startBtn.textContent = lang === 'zh' ? '进行中…' : 'Running…';
      nextTarget();
      updateUI();
      state.timerInt = setInterval(function () {
        state.timeLeft--;
        updateUI();
        if (state.timeLeft <= 0) endGame();
      }, 1000);
    };

    function endGame() {
      state.running = false;
      clearInterval(state.timerInt);
      startBtn.disabled = false;
      startBtn.textContent = lang === 'zh' ? '▶ 再来' : '▶ Again';
      var el = document.getElementById('coordTarget');
      if (el) el.textContent = '✓';
      // 结果卡
      if (container.querySelector('.coord-result')) container.querySelector('.coord-result').remove();
      var result = document.createElement('div');
      result.className = 'card coord-result';
      result.style.cssText = 'max-width:480px;margin-top:16px;text-align:center;border-color:var(--green)';
      result.innerHTML =
        '<div style="font-size:14px;color:var(--text-muted);margin-bottom:6px">' + (lang === 'zh' ? '本轮结果' : 'Your result') + '</div>' +
        '<div style="font-size:36px;font-weight:800;color:var(--green-dark);margin-bottom:8px">' + state.score + '</div>' +
        '<div style="color:var(--text-muted);font-size:13px">' + (lang === 'zh' ? '最高连击: ' : 'Best combo: ') + state.bestCombo + '</div>' +
        '<div style="color:var(--text-muted);font-size:13px;margin-top:4px">' + (state.score >= 20 ? (lang === 'zh' ? '🏆 出色!' : '🏆 Excellent!') : state.score >= 12 ? (lang === 'zh' ? '👍 不错!' : '👍 Good!') : (lang === 'zh' ? '💪 多练练' : '💪 Keep practicing')) + '</div>';
      container.appendChild(result);
    }

    return null;
  }

  return { render: render };
})();
