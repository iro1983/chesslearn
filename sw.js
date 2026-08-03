// Service Worker —— 离线缓存
// 缓存策略:网络优先(保证拿最新代码),离线时回退缓存
var CACHE_NAME = 'chess-tutor-v12';
var CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './css/board.css',
  './lib/chess.js',
  './js/chess/pieces.js',
  './js/chess/board.js',
  './js/i18n.js',
  './js/i18n/chess-zh.js',
  './js/storage.js',
  './js/engine/minimax.js',
  './js/engine/stockfish-engine.js',
  './js/openings/eco-data.js',
  './js/openings/data.js',
  './js/curriculum.js',
  './js/api/lichess.js',
  './js/views/path.js',
  './js/views/lesson.js',
  './js/views/practice.js',
  './js/views/puzzle.js',
  './js/views/tactics.js',
  './js/views/analysis.js',
  './js/views/explorer.js',
  './js/views/study.js',
  './js/views/coords.js',
  './js/views/progress.js',
  './js/app.js'
];

// 安装:预缓存核心资源
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        CORE_ASSETS.map(function (url) {
          return cache.add(url).catch(function () { /* 忽略单个失败 */ });
        })
      );
    }).then(function () {
      return self.skipWaiting(); // 立即激活新 SW
    })
  );
});

// 激活:清除旧缓存,立即接管
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// 请求拦截:网络优先(拿最新代码),失败回退缓存
self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; // 跨域(lichess API 等)不拦截

  event.respondWith(
    fetch(event.request).then(function (response) {
      // 成功:缓存一份,返回网络响应
      var respClone = response.clone();
      caches.open(CACHE_NAME).then(function (cache) {
        cache.put(event.request, respClone).catch(function () {});
      });
      return response;
    }).catch(function () {
      // 离线:回退缓存
      return caches.match(event.request).then(function (cached) {
        return cached || caches.match('./index.html');
      });
    })
  );
});
