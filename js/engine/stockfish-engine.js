/**
 * Stockfish 引擎封装（纯前端 WASM，需配合带 COOP/COEP 头的本地服务）
 *
 * 工作方式：
 *   - 在 Web Worker 中运行 stockfish.js（@15 多线程 WASM 版本）
 *   - 通过 UCI 协议通信（uciok/readyok/bestmove）
 *   - 支持 ELO 1320-3190 调级（UCI_LimitStrength + UCI_Elo）
 *
 * ⚠️ 环境要求：
 *   - 必须用 serve.py 启动的本地服务打开（提供 COOP/COEP 头启用 SharedArrayBuffer）
 *   - 双击 file:// 打开会降级到内置 Minimax
 *
 * 使用：
 *   var engine = StockfishEngine.create();
 *   engine.init(function(ready){ if(ready) engine.setElo(1500); });
 *   engine.findBestMove(fen, function(uciMove){ ... });
 */
var StockfishEngine = (function () {

  function create() {
    var worker = null;
    var ready = false;
    var failed = false;
    var bannerSeen = false;
    var pendingCallbacks = [];
    var onReadyCbs = [];
    var initTimer = null;
    var currentElo = 1500;
    var thinkingDepth = null;
    var operationQueue = [];
    var activeOperation = null;

    function init(onReady) {
      if (onReady) onReadyCbs.push(onReady);
      if (failed) { flushReady(); return; }
      if (ready) { flushReady(); return; }

      // 超时兜底：12 秒未就绪判定失败
      if (initTimer) clearTimeout(initTimer);
      initTimer = setTimeout(function () {
        if (!ready && !failed) {
          failed = true;
          console.warn('[Stockfish] 12秒内未就绪，降级到内置 AI');
          quit();
          flushReady();
        }
      }, 12000);

      try {
        // stockfish-nnue-16-single.js 是单线程版（不依赖 SharedArrayBuffer/COOP/COEP）
        // 加载方式：Worker URL 用 #hash 指定 wasm 文件名（loader 内部靠 location.hash 定位 wasm）
        var loaderPath = 'lib/stockfish/stockfish-nnue-16-single.js';
        var wasmName = 'stockfish-nnue-16-single.wasm';
        worker = new Worker(loaderPath + '#' + wasmName);
        worker.onerror = function (e) {
          console.warn('[Stockfish] Worker 错误:', e.message || '未知');
          if (!failed) { failed = true; clearTimeout(initTimer); flushReady(); }
        };
        worker.onmessage = function (e) {
          handleLine(e.data);
        };
        send('uci');
      } catch (e) {
        console.warn('[Stockfish] 初始化异常:', e.message);
        failed = true;
        clearTimeout(initTimer);
        flushReady();
      }
    }

    function send(cmd) {
      if (worker) {
        try { worker.postMessage(cmd); } catch (e) {}
      }
    }

    // 分析盘用：监听 info 行，实时返回评估 {scoreCp, mate, pv}
    var evalCallback = null;

    function handleLine(line) {
      if (typeof line !== 'string') return;

      // 检测引擎 banner（说明引擎启动了，即使 UCI 握手慢）
      if (!bannerSeen && line.indexOf('Stockfish') >= 0 && line.indexOf('by') >= 0) {
        bannerSeen = true;
      }

      if (line === 'uciok') {
        send('isready');
        return;
      }
      if (line === 'readyok') {
        if (!ready) {
          ready = true;
          clearTimeout(initTimer);
          flushReady();
        }
        return;
      }

      // info 行：实时评估（分析盘用）
      // 形如: info depth 20 seldepth 28 multipv 1 score cp 35 nodes ... pv e2e4 e7e5
      //   或: info depth 20 ... score mate 3 ... pv ...
      if (line.indexOf('info ') === 0 && line.indexOf('score') >= 0) {
        var cpMatch = line.match(/score cp (-?\d+)/);
        var mateMatch = line.match(/score mate (-?\d+)/);
        var pvMatch = line.match(/ pv (.+)$/);
        var depthMatch = line.match(/depth (\d+)/);
        var mpvMatch = line.match(/multipv (\d+)/);
        if (cpMatch || mateMatch) {
          try {
            // 多PV收集（思考教练用）
            if (multiPvCallback && pvMatch) {
              var mpv = mpvMatch ? parseInt(mpvMatch[1], 10) : 1;
              // 更新或追加
              var found = false;
              for (var mi = 0; mi < multiPvLines.length; mi++) {
                if (multiPvLines[mi].multipv === mpv) {
                  multiPvLines[mi] = {
                    multipv: mpv,
                    depth: depthMatch ? parseInt(depthMatch[1], 10) : null,
                    scoreCp: cpMatch ? parseInt(cpMatch[1], 10) : null,
                    scoreMate: mateMatch ? parseInt(mateMatch[1], 10) : null,
                    pv: pvMatch[1].split(/\s+/)
                  };
                  found = true;
                  break;
                }
              }
              if (!found) {
                multiPvLines.push({
                  multipv: mpv,
                  depth: depthMatch ? parseInt(depthMatch[1], 10) : null,
                  scoreCp: cpMatch ? parseInt(cpMatch[1], 10) : null,
                  scoreMate: mateMatch ? parseInt(mateMatch[1], 10) : null,
                  pv: pvMatch[1].split(/\s+/)
                });
              }
            }
            // 分析盘实时评估回调
            if (evalCallback) {
              evalCallback({
                scoreCp: cpMatch ? parseInt(cpMatch[1], 10) : null,
                mate: mateMatch ? parseInt(mateMatch[1], 10) : null,
                pv: pvMatch ? pvMatch[1].split(/\s+/) : [],
                depth: depthMatch ? parseInt(depthMatch[1], 10) : null
              });
            }
          } catch (e) {}
        }
      }

      // bestmove e2e4 ...
      if (line.indexOf('bestmove') === 0) {
        var parts = line.split(/\s+/);
        var move = parts[1] && parts[1] !== '(none)' ? parts[1] : null;
        var cb = pendingCallbacks.shift();
        // 结束实时评估回调
        if (evalCallback) { try { evalCallback(null); } catch (e) {} evalCallback = null; }
        if (cb) cb(move);
        // 结束多PV回调
        if (multiPvCallback) {
          if (multiPvTimer) clearTimeout(multiPvTimer);
          var mcb = multiPvCallback;
          multiPvCallback = null;
          // 按 multipv 排序
          multiPvLines.sort(function (a, b) { return a.multipv - b.multipv; });
          mcb({ lines: multiPvLines, timedOut: false });
        }
      }
    }

    function flushReady() {
      var cbs = onReadyCbs.slice();
      onReadyCbs = [];
      cbs.forEach(function (cb) { try { cb(!failed && ready); } catch (e) {} });
    }

    function setElo(elo) {
      // 下限对齐 UI(800),上限引擎支持到 3190
      elo = Math.max(1320, Math.min(3190, parseInt(elo, 10) || 1500));
      currentElo = elo;
      send('setoption name UCI_LimitStrength value true');
      send('setoption name UCI_Elo value ' + elo);
      thinkingDepth = null;
    }

    // ===== 级别体系(对标 lichess 官方 1-8 级)=====
    // 每级映射到 {elo, skill, movetime}:
    //   - skill: 引擎 Skill Level(0-20),级别越低故意走越差
    //   - elo: UCI_Elo 限定(1320+ 的级别才生效,低级别主要靠 skill 降智)
    //   - movetime: 思考时间,低级别更短(模拟"想得少")
    // 官方社区公认近似 ELO:1~800 2~1100 3~1400 4~1600 5~1800 6~2000 7~2300 8~2600+
    var LEVELS = {
      1: { displayElo: 800,  skill: 0,  movetime: 50,  label: { zh: '初学', en: 'Beginner' } },
      2: { displayElo: 1100, skill: 3,  movetime: 100, label: { zh: '入门', en: 'Novice' } },
      3: { displayElo: 1400, skill: 6,  movetime: 200, label: { zh: '初级', en: 'Casual' } },
      4: { displayElo: 1600, skill: 10, movetime: 400, label: { zh: '中级', en: 'Intermediate' } },
      5: { displayElo: 1800, skill: 14, movetime: 600, label: { zh: '高级', en: 'Advanced' } },
      6: { displayElo: 2000, skill: 16, movetime: 800, label: { zh: '专家', en: 'Expert' } },
      7: { displayElo: 2300, skill: 18, movetime: 1000, label: { zh: '大师', en: 'Master' } },
      8: { displayElo: 2600, skill: 20, movetime: 1200, label: { zh: '顶满', en: 'Max' } }
    };
    var currentLevel = 4;
    var levelMovetime = 400; // 当前级别对应的 movetime

    function setLevel(level) {
      level = Math.max(1, Math.min(8, parseInt(level, 10) || 4));
      currentLevel = level;
      var cfg = LEVELS[level];
      // Skill Level:控制走法质量(0=最差,20=满)
      send('setoption name UCI_LimitStrength value false');
      send('setoption name Skill Level value ' + cfg.skill);
      // 高级别(7-8)同时用 UCI_Elo 精确限定;低级别靠 Skill Level 降智
      if (level >= 7) {
        send('setoption name UCI_LimitStrength value true');
        send('setoption name UCI_Elo value ' + cfg.displayElo);
      }
      currentElo = cfg.displayElo;
      levelMovetime = cfg.movetime;
      thinkingDepth = null;
    }

    function getLevelInfo(level) {
      var lv = Math.max(1, Math.min(8, parseInt(level, 10) || 4));
      return LEVELS[lv];
    }

    function setDepth(d) {
      thinkingDepth = Math.max(1, Math.min(20, parseInt(d, 10) || 5));
    }

    function findBestMoveDirect(fen, callback) {
      if (!ready || !worker) { callback(null); return; }
      pendingCallbacks.push(callback);
      send('position fen ' + fen);
      if (thinkingDepth) {
        send('go depth ' + thinkingDepth);
      } else {
        // 用当前级别的 movetime(级别低=想得少)
        send('go movetime ' + levelMovetime);
      }
    }

    // 分析盘：实时评估局面，onEval 在每个 info 行被回调
    // onEval(info) 中 info = {scoreCp, mate, pv, depth}；结束时 onEval(null)
    // depth 到达或 movetime 到后自动停止
    function evaluateDirect(fen, opts, onEval) {
      if (!ready || !worker) { onEval(null); return; }
      opts = opts || {};
      evalCallback = onEval;
      send('position fen ' + fen);
      // 优先 depth，其次 movetime（默认 1.5s，够分析盘用）
      if (opts.depth) send('go depth ' + opts.depth);
      else if (opts.movetime) send('go movetime ' + opts.movetime);
      else send('go movetime 1500');
    }

    // ---- 多PV分析（思考教练用）----
    // options: { multiPv, depth, movetime, searchMoves[] }
    // callback: function(result) where result = { lines: [{multipv, depth, scoreCp, scoreMate, pv}] }
    // 注意: 会修改引擎的 MultiPV 设置，调用后会影响后续单步分析
    var multiPvCallback = null;
    var multiPvLines = [];
    var multiPvTimer = null;

    function analyzeMultiPvDirect(fen, options, callback) {
      if (!ready || !worker) { callback(null); return; }
      options = options || {};
      var multiPv = Math.max(1, Math.min(20, options.multiPv || 5));
      var depth = options.depth || null;
      var movetime = options.movetime || 3000;

      multiPvCallback = callback;
      multiPvLines = [];
      if (multiPvTimer) clearTimeout(multiPvTimer);

      // 设置 MultiPV
      send('setoption name MultiPV value ' + multiPv);
      // 先 stop 再发 position（避免争用）
      send('stop');
      send('position fen ' + fen);
      if (options.searchMoves && options.searchMoves.length > 0) {
        send('go ' + (depth ? 'depth ' + depth : 'movetime ' + movetime) + ' searchmoves ' + options.searchMoves.join(' '));
      } else {
        send('go ' + (depth ? 'depth ' + depth : 'movetime ' + movetime));
      }

      // 超时保护
      multiPvTimer = setTimeout(function () {
        var cb = multiPvCallback;
        multiPvCallback = null;
        send('stop');
        if (cb) cb({ lines: multiPvLines, timedOut: true });
      }, Math.max(movetime + 2000, 10000));
    }

    // 拦截多PV info 行（在 handleLine 中已有的 info 处理逻辑之外额外处理）
    // 通过 monkey-patch 方式在 handleLine 末尾添加多PV收集
    // 在 create() 末尾执行

    // 重置 MultiPV 为 1（多PV分析后调用）
    // Public engine requests are serialized because one UCI worker can only
    // search one position at a time. A cancelled request is drained by the
    // worker's next bestmove before the queued request starts.
    function finishOperation(operation, result) {
      if (!activeOperation || activeOperation !== operation || operation.done) return;
      operation.done = true;
      activeOperation = null;
      if (!operation.cancelled && operation.callback) {
        try { operation.callback(result); } catch (e) {}
      }
      setTimeout(runNextOperation, 0);
    }

    function runNextOperation() {
      if (activeOperation || operationQueue.length === 0 || !ready || !worker) return;
      var operation = operationQueue.shift();
      activeOperation = operation;
      if (operation.type === 'find') {
        findBestMoveDirect(operation.fen, function (move) {
          finishOperation(operation, move);
        });
      } else if (operation.type === 'evaluate') {
        evaluateDirect(operation.fen, operation.options, function (info) {
          if (info) {
            if (!operation.cancelled && operation.callback) {
              try { operation.callback(info); } catch (e) {}
            }
          } else {
            finishOperation(operation, null);
          }
        });
      } else {
        analyzeMultiPvDirect(operation.fen, operation.options, function (result) {
          finishOperation(operation, result);
        });
      }
    }

    function enqueueOperation(operation) {
      if (!ready || !worker) {
        if (operation.callback) operation.callback(null);
        return;
      }
      operationQueue.push(operation);
      runNextOperation();
    }

    function findBestMove(fen, callback) {
      enqueueOperation({ type: 'find', fen: fen, callback: callback });
    }

    function evaluate(fen, opts, onEval) {
      enqueueOperation({ type: 'evaluate', fen: fen, options: opts || {}, callback: onEval });
    }

    function analyzeMultiPv(fen, options, callback) {
      enqueueOperation({ type: 'multi', fen: fen, options: options || {}, callback: callback });
    }

    function resetMultiPv() {
      send('setoption name MultiPV value 1');
    }

    // 中途停止当前思考（切局面时用）
    function stop() {
      if (activeOperation) activeOperation.cancelled = true;
      send('stop');
    }

    function isReady() { return ready && !failed; }
    function isFailed() { return failed; }
    function sawBanner() { return bannerSeen; }

    function quit() {
      operationQueue = [];
      if (activeOperation) activeOperation.cancelled = true;
      activeOperation = null;
      try { send('quit'); if (worker) worker.terminate(); } catch (e) {}
      worker = null;
    }

    return {
      init: init,
      setElo: setElo,
      setLevel: setLevel,
      getLevelInfo: getLevelInfo,
      setDepth: setDepth,
      findBestMove: findBestMove,
      evaluate: evaluate,
      analyzeMultiPv: analyzeMultiPv,
      resetMultiPv: resetMultiPv,
      stop: stop,
      isReady: isReady,
      isFailed: isFailed,
      sawBanner: sawBanner,
      quit: quit
    };
  }

  return { create: create };
})();
