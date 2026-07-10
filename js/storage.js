/**
 * 学习进度持久化（localStorage）
 * 维度：微课完成（lessonId）→ 开局完成 → 等级完成 → 总进度
 * 另存：对局历史、测验成绩、谜题评分与历史
 */
var Storage = (function () {
  var KEY = 'chesslearn_v2';
  var PUZZLE_KEY = 'chesslearn_puzzle'; // 谜题独立存储(评分/历史/streak)

  // Glicko-2 简化更新(单场比赛:玩家 vs 谜题)
  // playerRating/rd: 玩家当前;oppRating/rd: 对手(谜题);score: 1胜 0负
  // 返回 {rating, rd}
  function glickoUpdate(playerRating, playerRd, oppRating, oppRd, score) {
    var SCALE = 173.7178;
    var mu = playerRating / SCALE;
    var phi = playerRd / SCALE;
    var muJ = oppRating / SCALE;
    var phiJ = oppRd / SCALE;
    var sigma = 0.06;
    var gPhiJ = 1 / Math.sqrt(1 + 3 * phiJ * phiJ / (Math.PI * Math.PI));
    var eJ = 1 / (1 + Math.exp(-gPhiJ * (mu - muJ)));
    var v = 1 / (gPhiJ * gPhiJ * eJ * (1 - eJ));
    var phiStar = Math.sqrt(phi * phi + sigma * sigma);
    var newPhi = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
    var newMu = mu + newPhi * newPhi * gPhiJ * (score - eJ);
    return { rating: newMu * SCALE, rd: Math.max(30, newPhi * SCALE) };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { lessons: {}, quizzes: [], games: [] };
  }
  function save(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
  }

  return {
    // 标记微课完成
    completeLesson: function (lessonId) {
      var d = load();
      d.lessons[lessonId] = Date.now();
      save(d);
    },
    isLessonDone: function (lessonId) {
      return !!load().lessons[lessonId];
    },
    getDoneLessons: function () {
      return Object.keys(load().lessons);
    },

    // 记录测验
    recordQuiz: function (openingId, score, total) {
      var d = load();
      d.quizzes.push({ opening: openingId, score: score, total: total, time: Date.now() });
      if (d.quizzes.length > 50) d.quizzes = d.quizzes.slice(-50);
      save(d);
    },
    // 记录对局
    recordGame: function (result, moves, detail) {
      var d = load();
      d.games.push({ result: result, moves: moves, detail: detail || '', time: Date.now() });
      if (d.games.length > 30) d.games = d.games.slice(-30);
      save(d);
    },
    // 记录谜题（result: true=解对 false=走错）
    recordPuzzle: function (puzzleId, solved) {
      var d = load();
      if (!d.puzzles) d.puzzles = [];
      d.puzzles.push({ id: puzzleId, solved: !!solved, time: Date.now() });
      if (d.puzzles.length > 200) d.puzzles = d.puzzles.slice(-200);
      save(d);
    },
    getPuzzleStats: function () {
      var d = load();
      var ps = d.puzzles || [];
      return { total: ps.length, solved: ps.filter(function (p) { return p.solved; }).length };
    },

    // ===== 谜题评分系统 (Glicko-2 简化版) =====
    // 存当前评分、波动、连胜、历史
    getPuzzleRating: function () {
      try {
        var raw = localStorage.getItem(PUZZLE_KEY);
        if (raw) {
          var p = JSON.parse(raw);
          return {
            rating: p.rating || 1500,
            rd: p.rd || 350,           // 评分波动(越小越准)
            streak: p.streak || 0,     // 当前连胜
            bestStreak: p.bestStreak || 0,
            solved: p.solved || 0,
            attempted: p.attempted || 0,
            themeFilter: p.themeFilter || '',  // 用户选的主题筛选
            seen: p.seen || []          // 做过的题 id(避免重复)
          };
        }
      } catch (e) {}
      return { rating: 1500, rd: 350, streak: 0, bestStreak: 0, solved: 0, attempted: 0, themeFilter: '', seen: [] };
    },
    savePuzzleRating: function (data) {
      try { localStorage.setItem(PUZZLE_KEY, JSON.stringify(data)); } catch (e) {}
    },
    // 记录一次答题结果 + 更新 Glicko 评分
    // puzzleRating: 这道题的 rating;puzzleRd: 题的波动;solved: 是否解对
    recordPuzzleResult: function (puzzleId, puzzleRating, puzzleRd, solved) {
      var p = this.getPuzzleRating();
      p.attempted++;
      if (solved) {
        p.solved++;
        p.streak++;
        if (p.streak > p.bestStreak) p.bestStreak = p.streak;
      } else {
        p.streak = 0;
      }
      // Glicko-2 简化更新(对手=谜题,结果=solved?1:0)
      var newRating = glickoUpdate(p.rating, p.rd, puzzleRating, puzzleRd, solved ? 1 : 0);
      p.rating = Math.round(newRating.rating);
      p.rd = Math.round(newRating.rd);
      // 记 seen
      if (p.seen.indexOf(puzzleId) < 0) {
        p.seen.push(puzzleId);
        if (p.seen.length > 500) p.seen = p.seen.slice(-500);
      }
      this.savePuzzleRating(p);
      return p;
    },
    setThemeFilter: function (theme) {
      var p = this.getPuzzleRating();
      p.themeFilter = theme || '';
      this.savePuzzleRating(p);
    },
    resetPuzzleRating: function () {
      localStorage.removeItem(PUZZLE_KEY);
    },

    // ===== 战术训练进度 (Practice 章节完成记录) =====
    // key 形如 "BJy6fEDf:0" (studyId:章节序号)
    markChapterDone: function (studyId, chapterIdx) {
      var done = this.getDoneChapters();
      var key = studyId + ':' + chapterIdx;
      if (done.indexOf(key) < 0) {
        done.push(key);
        try { localStorage.setItem('chesslearn_tactics_done', JSON.stringify(done)); } catch (e) {}
      }
    },
    isChapterDone: function (studyId, chapterIdx) {
      return this.getDoneChapters().indexOf(studyId + ':' + chapterIdx) >= 0;
    },
    getDoneChapters: function () {
      try {
        var raw = localStorage.getItem('chesslearn_tactics_done');
        return raw ? JSON.parse(raw) : [];
      } catch (e) { return []; }
    },

    getAll: function () { return load(); },
    reset: function () { localStorage.removeItem(KEY); }
  };
})();
