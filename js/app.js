/**
 * ChessLearn 主控制器 · 视图路由
 * 三大视图：path(学习路径) / practice(练习) / progress(进度)
 */
var App = (function () {
  var views = {};
  var currentView = null;
  var currentArg = null;
  var currentDestroy = null;

  function register(name, fn) { views[name] = fn; }

  function show(name, arg) {
    if (currentDestroy) { try { currentDestroy(); } catch (e) {} currentDestroy = null; }
    currentView = name;
    currentArg = arg;
    // 导航高亮
    document.querySelectorAll('.nav-item').forEach(function (n) {
      n.classList.toggle('active', n.dataset.view === name);
    });
    var main = document.getElementById('mainContent');
    main.innerHTML = '';
    if (views[name]) {
      var ret = views[name](main, arg);
      if (ret && typeof ret.destroy === 'function') currentDestroy = ret.destroy;
    }
    main.scrollTop = 0;
    updateGlobalProgress();
  }

  function updateGlobalProgress() {
    var stats = Curriculum.getProgressStats();
    var pct = stats.totalLessons > 0 ? Math.round(stats.completedLessons / stats.totalLessons * 100) : 0;
    var text = document.getElementById('globalProgressText');
    var fill = document.getElementById('globalProgressFill');
    if (text) text.textContent = pct + '%';
    if (fill) fill.style.width = pct + '%';
  }

  function init() {
    applyLanguage();
    bindNav();
    bindLang();
    bindSound();
    // file:// 协议提示（学习功能仍可用，但 AI 对局需要 http://localhost）
    if (location.protocol === 'file:') {
      var w = document.getElementById('fileWarn');
      if (w) w.style.display = 'block';
    }
    register('path', PathView.render);
    register('opening', PathView.renderOpening);
    register('lesson', LessonView.render);
    register('practice', PracticeView.render);
    register('puzzle', PuzzleView.render);
    register('coords', CoordsView.render);
    register('tactics', TacticsView.render);
    register('analysis', AnalysisView.render);
    register('explorer', ExplorerView.render);
    register('study', StudyView.render);
    register('progress', ProgressView.render);
    show('path');
    // 隐藏加载遮罩
    var loader = document.getElementById('appLoader');
    if (loader) {
      loader.style.opacity = '0';
      setTimeout(function () { loader.style.display = 'none'; }, 300);
    }
  }

  function applyLanguage() {
    document.documentElement.lang = I18N.getLang();
    var btn = document.getElementById('langToggle');
    if (btn) btn.textContent = I18N.getLang() === 'zh' ? 'EN' : '中';
  }

  function bindNav() {
    document.querySelectorAll('.nav-item').forEach(function (n) {
      n.addEventListener('click', function () { show(n.dataset.view); });
    });
  }

  function bindLang() {
    var btn = document.getElementById('langToggle');
    if (btn) {
      btn.addEventListener('click', function () {
        I18N.setLang(I18N.getLang() === 'zh' ? 'en' : 'zh');
        applyLanguage();
        // 重新渲染当前视图保持上下文
        if (currentView) show(currentView, currentArg);
      });
    }
  }

  function bindSound() {
    var btn = document.getElementById('soundToggle');
    if (btn) {
      // 初始化图标
      btn.textContent = Sound.isEnabled() ? '🔊' : '🔇';
      btn.addEventListener('click', function () {
        var on = Sound.toggle();
        btn.textContent = on ? '🔊' : '🔇';
        if (on) Sound.play('select');
      });
    }
  }

  function toast(msg, type) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.classList.add('show'); }, 10);
    setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.remove(); }, 300);
    }, 2200);
  }

  return {
    init: init, show: show, register: register, toast: toast,
    getCurrentView: function () { return currentView; },
    getCurrentArg: function () { return currentArg; }
  };
})();

document.addEventListener('DOMContentLoaded', function () { App.init(); });
