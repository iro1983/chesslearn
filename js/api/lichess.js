/**
 * Lichess API 封装层
 * ============================================================
 * 统一管理所有对 lichess.org / explorer.lichess.ovh 的请求。
 *
 * 实测确认的接口（2026-07-09 验证）：
 *   GET /api/puzzle/daily          免登录  HTTP 200
 *   GET /api/puzzle/next           免登录  HTTP 200  (谜题题流，刷新一次得一道)
 *   GET /api/puzzle/{id}           免登录  HTTP 200
 *   GET /api/study/{id}.pgn        免登录  HTTP 200  (Practice/Studies 导出)
 *   GET explorer.lichess.ovh/masters  ⚠ 必须带 Token (2025 年起强制认证)
 *
 * CORS：lichess.org 返回 Access-Control-Allow-Origin: *，前端可直接 fetch。
 *
 * 内置能力：
 *   - 请求缓存（同一 URL 在 TTL 内不重复请求，防 429）
 *   - 并发节流（同一接口同时只跑一个请求，串行排队）
 *   - Token 存取（localStorage，用户自己填，不进代码）
 *   - 在线检测（断网时回调通知，配合"必须联网"策略）
 *
 * 用法：
 *   Lichess.getPuzzleNext(cb)                       // 拉下一道谜题
 *   Lichess.getStudyPGN('s5pLU7Of', cb)             // 导出 Practice 模块
 *   Lichess.getExplorerMasters(fen, cb)             // 开局探索器（需 Token）
 *   Lichess.setToken('lip_xxx'); Lichess.getToken();
 * ============================================================
 */
var Lichess = (function () {

  var BASE = 'https://lichess.org';
  var EXPLORER = 'https://explorer.lichess.ovh';
  var TOKEN_KEY = 'lichess_token';

  // 预置 Token 留空（部署到公开仓库时不能含密钥）
  // 用户在探索器页面首次使用时手动填入自己的 Token
  var PRESET_TOKEN = '';

  // 请求缓存：{ url: { ts, data, isErr } }
  var cache = {};
  // 排队：{ url: [cb, cb, ...] }
  var pending = {};

  // 缓存有效期（毫秒）
  var CACHE_TTL = {
    puzzle: 0,          // 谜题不缓存（每次要新题）
    study: 24 * 3600000, // Practice PGN 一天（内容固定）
    explorer: 5 * 60000  // 探索器 5 分钟（防 429 的关键）
  };

  // ---------- Token ----------
  function setToken(t) {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  }
  function getToken() {
    // 没有 token 时回落到预置 token（首次使用自动生效）
    var t = localStorage.getItem(TOKEN_KEY);
    if (t) return t;
    return PRESET_TOKEN;
  }
  function hasToken() {
    return !!getToken();
  }
  // 清除用户自填 token，回落到预置
  function resetToken() {
    localStorage.removeItem(TOKEN_KEY);
  }
  // 验证 Token 是否有效（调 /api/account，返回账号信息即有效）
  function verifyToken(cb) {
    var t = getToken();
    if (!t) { cb(false, null); return; }
    request(BASE + '/api/account', { withAuth: true }, function (ok, data) {
      if (ok && data && data.username) cb(true, data);
      else cb(false, null);
    });
  }

  // ---------- 核心请求（带缓存 + 节流） ----------
  // opts: { withAuth, ttl, raw (返回纯文本而非 JSON) }
  function request(url, opts, cb) {
    opts = opts || {};
    var ttl = (opts.ttl != null) ? opts.ttl : 0;

    // 命中缓存
    if (ttl > 0 && cache[url] && (Date.now() - cache[url].ts < ttl)) {
      cb(!cache[url].isErr, cache[url].data);
      return;
    }
    // 已有相同请求在跑 → 排队
    if (pending[url]) {
      pending[url].push(function (ok, data) { cb(ok, data); });
      return;
    }
    pending[url] = [];

    doFetch(url, opts, function (ok, data) {
      // 记缓存（只有带 TTL 的才缓存）
      if (ttl > 0) cache[url] = { ts: Date.now(), data: data, isErr: !ok };
      var waiters = pending[url] || [];
      delete pending[url];
      cb(ok, data);
      waiters.forEach(function (w) { try { w(ok, data); } catch (e) {} });
    });
  }

  function doFetch(url, opts, cb) {
    var headers = { 'Accept': 'application/json' };
    if (opts.withAuth) {
      var t = getToken();
      if (!t) { cb(false, { error: 'no_token' }); return; }
      headers['Authorization'] = 'Bearer ' + t;
    }
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 15000);

    console.log('[Lichess] 请求:', url);

    fetch(url, { headers: headers, signal: ctrl.signal })
      .then(function (res) {
        clearTimeout(timer);
        console.log('[Lichess] 响应:', url, res.status);
        if (res.status === 401) { cb(false, { error: 'unauthorized' }); return null; }
        if (res.status === 429) { cb(false, { error: 'rate_limit' }); return null; }
        if (!res.ok) { cb(false, { error: 'http_' + res.status }); return null; }
        if (opts.raw) { return res.text(); }
        return res.json();
      })
      .then(function (data) {
        if (data !== undefined && data !== null) cb(true, data);
      })
      .catch(function (e) {
        clearTimeout(timer);
        var err = (e && e.name === 'AbortError') ? 'timeout' : 'network';
        console.warn('[Lichess] 失败:', url, err, e.message || '');
        cb(false, { error: err });
      });
  }

  // ---------- 在线检测 ----------
  function isOnline() { return navigator.onLine; }
  window.addEventListener('offline', function () {});
  window.addEventListener('online', function () {});

  // ---------- 业务接口 ----------
  // 每日谜题（免登录）
  function getPuzzleDaily(cb) {
    request(BASE + '/api/puzzle/daily', { ttl: CACHE_TTL.puzzle }, cb);
  }

  // 谜题题流：下一道（免登录）
  function getPuzzleNext(cb) {
    // 加随机查询串避免任何中间缓存
    request(BASE + '/api/puzzle/next?_=' + Date.now(), { ttl: CACHE_TTL.puzzle }, cb);
  }

  // 谜题本地缓存池：预拉一批题,供主题/难度筛选用
  // 因为 /next 不支持筛选参数,只能拉一批在本地过滤
  var pool = [];
  var poolFetching = false;
  var POOL_TARGET = 8; // 维持池里至少 8 道题

  function ensurePool(cb) {
    if (pool.length >= POOL_TARGET) { cb(); return; }
    if (poolFetching) {
      var wait = setInterval(function () {
        if (!poolFetching) { clearInterval(wait); cb(); }
      }, 200);
      return;
    }
    poolFetching = true;
    var need = POOL_TARGET - pool.length;
    var fetched = 0;
    function fetchOne() {
      if (fetched >= need) { poolFetching = false; cb(); return; }
      getPuzzleNext(function (ok, data) {
        if (ok && data && data.puzzle) pool.push(data);
        fetched++;
        fetchOne();
      });
    }
    fetchOne();
  }

  // 从池里取一道符合筛选条件的题(theme/ratingMin/ratingMax),取出即移除
  // seen: 已做过的题 id 数组(避免重复)
  function takeFromPool(opts, cb) {
    opts = opts || {};
    ensurePool(function () {
      for (var i = 0; i < pool.length; i++) {
        var d = pool[i];
        var p = d.puzzle;
        // 跳过做过的
        if (opts.seen && opts.seen.indexOf(p.id) >= 0) continue;
        // 主题筛选(题的 themes 数组要包含所选主题)
        if (opts.theme) {
          var themes = p.themes || [];
          if (themes.indexOf(opts.theme) < 0) continue;
        }
        // 难度筛选
        if (opts.ratingMin && p.rating < opts.ratingMin) continue;
        if (opts.ratingMax && p.rating > opts.ratingMax) continue;
        // 命中:移出池
        pool.splice(i, 1);
        cb(d);
        return;
      }
      // 池里没有符合条件的:放宽限制,返回任意一道(避免卡死)
      if (pool.length) { cb(pool.shift()); return; }
      // 池空了
      cb(null);
    });
  }

  // 指定谜题（免登录）
  function getPuzzle(id, cb) {
    request(BASE + '/api/puzzle/' + id, { ttl: CACHE_TTL.puzzle }, cb);
  }

  // 导出 Practice / Study 的 PGN（免登录）。返回纯文本 PGN
  function getStudyPGN(studyId, cb) {
    request(BASE + '/api/study/' + studyId + '.pgn', { ttl: CACHE_TTL.study, raw: true }, cb);
  }

  // 列出某用户的公开研习(带 token,对标官方 /api/study/by/{username})
  // 返回 NDJSON 流,每行一个 {id, name, ...}
  function listUserStudies(username, cb) {
    request(BASE + '/api/study/by/' + username + '?max=50', { ttl: CACHE_TTL.study, raw: true }, function (ok, text) {
      if (!ok || !text) { cb(false, null); return; }
      // NDJSON: 每行一个 JSON
      var studies = [];
      text.split('\n').forEach(function (line) {
        line = line.trim();
        if (!line) return;
        try { studies.push(JSON.parse(line)); } catch (e) {}
      });
      cb(true, studies);
    });
  }

  // 导出某用户的所有公开研习 PGN(带 token)
  function exportUserStudies(username, cb) {
    request(BASE + '/api/study/by/' + username + '/export.pgn?max=10', { ttl: CACHE_TTL.study, raw: true }, cb);
  }

  // 开局探索器：大师对局统计（必须 Token）
  function getExplorerMasters(fen, opts, cb) {
    if (!hasToken()) { cb(false, { error: 'no_token' }); return; }
    opts = opts || {};
    var moves = opts.moves != null ? opts.moves : 12;
    var topGames = opts.topGames != null ? opts.topGames : 4;
    var params = 'fen=' + encodeURIComponent(fen) + '&moves=' + moves + '&topGames=' + topGames;
    request(EXPLORER + '/masters?' + params, {
      withAuth: true,
      ttl: CACHE_TTL.explorer
    }, cb);
  }

  // 开局探索器：lichess 大众对局统计(对标官方 /opening,必须 Token)
  // opts: speeds(时间制), ratings(级别), moves(走法数)
  function getExplorerLichess(fen, opts, cb) {
    if (!hasToken()) { cb(false, { error: 'no_token' }); return; }
    opts = opts || {};
    var moves = opts.moves != null ? opts.moves : 12;
    var params = 'fen=' + encodeURIComponent(fen) + '&moves=' + moves;
    if (opts.speeds) params += '&speeds=' + opts.speeds;
    if (opts.ratings) params += '&ratings=' + opts.ratings;
    request(EXPLORER + '/lichess?' + params, {
      withAuth: true,
      ttl: CACHE_TTL.explorer
    }, cb);
  }
  }

  function clearCache() { cache = {}; }

  return {
    // 业务
    getPuzzleDaily: getPuzzleDaily,
    getPuzzleNext: getPuzzleNext,
    takePuzzle: takeFromPool,
    ensurePool: ensurePool,
    getPuzzle: getPuzzle,
    getStudyPGN: getStudyPGN,
    listUserStudies: listUserStudies,
    exportUserStudies: exportUserStudies,
    getExplorerMasters: getExplorerMasters,
    getExplorerLichess: getExplorerLichess,
    // token
    setToken: setToken,
    getToken: getToken,
    hasToken: hasToken,
    resetToken: resetToken,
    verifyToken: verifyToken,
    // 工具
    isOnline: isOnline,
    clearCache: clearCache,
    // 缓存 TTL 常量（暴露供测试）
    CACHE_TTL: CACHE_TTL
  };
})();
