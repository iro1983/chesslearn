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
    bindInstall();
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
      btn.textContent = Sound.isEnabled() ? '🔊' : '🔇';
      btn.addEventListener('click', function () {
        var on = Sound.toggle();
        btn.textContent = on ? '🔊' : '🔇';
        if (on) Sound.play('select');
      });
    }
  }

  // 安装到桌面(兼容标准 PWA + QQ浏览器 + 学习机 WebView)
  function bindInstall() {
    var btn = document.getElementById('installBtn');
    if (!btn) return;
    var deferredPrompt = null;

    // 标准 PWA:Chrome/Edge 等支持时捕获安装事件
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
    });

    btn.addEventListener('click', function () {
      if (deferredPrompt) {
        // 标准 PWA:直接弹安装框
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () {
          deferredPrompt = null;
        });
      } else {
        // QQ浏览器/学习机:弹出详细操作引导(覆盖各浏览器)
        showInstallGuide();
      }
    });

    window.addEventListener('appinstalled', function () {
      toast(I18N.getLang() === 'zh' ? '✓ 已安装到桌面' : '✓ Installed', 'success');
    });
  }

  // 安装引导弹窗(QQ浏览器/学习机等不支持PWA的浏览器)
  function showInstallGuide() {
    var lang = I18N.getLang();
    var ua = navigator.userAgent;
    // 检测浏览器类型,给针对性步骤
    var isQQ = /QQBrowser|MQQBrowser/i.test(ua);
    var isUC = /UCBrowser/i.test(ua);
    var isHuawei = /HuaweiBrowser/i.test(ua);
    var isIOS = /iPad|iPhone|iPod/.test(ua);

    var overlay = document.createElement('div');
    overlay.className = 'cb-promo-overlay';
    var box = document.createElement('div');
    box.className = 'card';
    box.style.cssText = 'max-width:400px;width:90%;margin:60px auto;padding:24px;max-height:80vh;overflow-y:auto';

    var steps = '';
    if (isQQ) {
      steps = lang === 'zh'
        ? '<b>QQ浏览器安装步骤：</b><br><br>' +
          '1. 点击底部 <b>☰ 菜单</b>（三横线）<br>' +
          '2. 点 <b>「工具箱」</b><br>' +
          '3. 选 <b>「添加快捷方式」</b><br>' +
          '4. 选 <b>「手机桌面」」</b><br><br>' +
          '<b>或者：</b><br>' +
          '1. 点底部 <b>☰ 菜单</b><br>' +
          '2. 点 <b>「添加书签」</b><br>' +
          '3. 点 <b>「发送到桌面」</b>'
        : '<b>QQ Browser:</b><br>Menu (☰) → Toolbox → Add shortcut → Home screen';
    } else if (isIOS) {
      steps = lang === 'zh'
        ? '<b>Safari 安装步骤：</b><br><br>' +
          '1. 点底部 <b>分享按钮 □↑</b>（方框向上箭头）<br>' +
          '2. 滑动找到 <b>「添加到主屏幕」</b><br>' +
          '3. 点 <b>「添加」</b>'
        : '<b>Safari:</b><br>Share button → Add to Home Screen';
    } else if (isUC) {
      steps = lang === 'zh'
        ? '<b>UC浏览器：</b><br>菜单 → 收藏 → 添加到桌面'
        : '<b>UC:</b><br>Menu → Bookmark → Add to Home';
    } else {
      steps = lang === 'zh'
        ? '<b>安装到桌面：</b><br><br>' +
          '1. 点浏览器 <b>菜单</b>（☰ 或 ⋮）<br>' +
          '2. 找 <b>「添加到主屏幕」</b> 或 <b>「添加快捷方式」</b><br>' +
          '3. 确认添加<br><br>' +
          '不同浏览器入口不同，常见位置：底部菜单、右上角三点、工具箱'
        : '<b>Install:</b><br>Browser menu (☰/⋮) → Add to Home screen';
    }

    box.innerHTML =
      '<div style="font-size:32px;margin-bottom:12px">📥</div>' +
      '<h2 style="font-size:17px;font-weight:800;margin-bottom:14px">' + (lang === 'zh' ? '安装到桌面' : 'Add to Home Screen') + '</h2>' +
      '<div style="font-size:14px;line-height:2;color:var(--text-secondary)">' + steps + '</div>' +
      '<div style="margin-top:16px;padding:10px;background:var(--green-lighter);border-radius:6px;font-size:12px;color:var(--text-muted)">' +
        (lang === 'zh' ? '💡 安装后桌面出现 ♞ 图标，点开就是全屏应用，不用再输网址' : '💡 After install, tap the ♞ icon to open as full-screen app') +
      '</div>' +
      '<button class="btn btn-primary" id="installGuideClose" style="width:100%;margin-top:14px">' + (lang === 'zh' ? '知道了' : 'Got it') + '</button>';

    overlay.appendChild(box);
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.remove(); });
    document.getElementById('installGuideClose').onclick = function () { overlay.remove(); };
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
