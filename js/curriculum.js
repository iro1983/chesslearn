/**
 * 课程数据：等级 → 开局 → 微课
 * 完整内容在 Step 2 填充。此处先建数据模型 + 占位。
 *
 * 数据结构：
 *   TIERS = [
 *     { id, name:{zh,en}, desc:{zh,en}, color, openings:[openingId] }
 *   ]
 *   OPENINGS_COURSE = {   // 复用 OPENINGS 数据，扩展微课拆分
 *     [id]: { lessons: [lesson] }
 *   }
 *   lesson = {
 *     id, openingId, title:{zh,en},
 *     type: 'concept'|'challenge'|'quiz'|'game',
 *     objective:{zh,en},        // 学习目标（一句话）
 *     steps: [step],            // 棋盘演示步骤（concept/challenge 用）
 *     content:{zh,en},          // 富文本讲解
 *     quiz?: {question, options}, // quiz 类型用
 *     fen?: string              // challenge 从指定局面开始
 *   }
 */
var Curriculum = (function () {

  // 四个等级（直接开局教学）
  var TIERS = [
    {
      id: 'tier1', color: '#769656', badge: 'badge-green',
      name: { zh: '开放型开局', en: 'Open Games' },
      desc: { zh: 'e4 e5 体系 · 双方正面争夺中心', en: 'e4 e5 · Direct central contest' },
      openings: ['italian', 'ruy_lopez', 'scotch', 'petrov']
    },
    {
      id: 'tier2', color: '#4a8edc', badge: 'badge-blue',
      name: { zh: '半开放型开局', en: 'Semi-Open Games' },
      desc: { zh: '黑方反击 · 不对称的复杂局面', en: 'Black counterattacks · Asymmetric play' },
      openings: ['sicilian', 'french', 'caro_kann']
    },
    {
      id: 'tier3', color: '#8e6dc4', badge: 'badge-purple',
      name: { zh: '封闭型开局', en: 'Closed Games' },
      desc: { zh: 'd4 体系 · 战略深邃的阵地战', en: 'd4 · Strategic positional play' },
      openings: ['queens_gambit', 'kings_gambit', 'catalan']
    }
  ];

  // 微课数据：每个开局拆成 3-5 节微课（Step 2 填充完整内容）
  // 这里用数据生成器，从 OPENINGS 原始数据自动拆分
  function buildLessons() {
    var lessons = {};
    OPENINGS.forEach(function (op) {
      lessons[op.id] = splitOpeningIntoLessons(op);
    });
    return lessons;
  }

  // 把一个开局（6 板块）拆成微课序列
  function splitOpeningIntoLessons(op) {
    var lid = op.id;
    var lessons = [];

    // —— 课 1：开局概览（战略导读 + 主线前半段）——
    var mainMovesPart1 = op.moves.slice(0, Math.min(4, op.moves.length));
    lessons.push({
      id: lid + '_1',
      openingId: lid,
      order: 1,
      title: { zh: op.name + '是什么', en: 'What is ' + op.nameEn },
      type: 'concept',
      objective: { zh: '理解这个开局的核心思想和前几步走法', en: 'Grasp the core idea and opening moves' },
      content: { zh: op.strategy.zh, en: op.strategy.en },
      steps: mainMovesPart1
    });

    // —— 课 2：主线精讲（完整主线，但默认定位到后半段）——
    if (op.moves.length > 4) {
      lessons.push({
        id: lid + '_2',
        openingId: lid,
        order: 2,
        title: { zh: op.name + '主线精讲', en: op.nameEn + ' Main Line' },
        type: 'concept',
        objective: { zh: '完成主线着法学习，理解每步的开局原理', en: 'Complete the main line with principles' },
        content: {
          zh: '<p>继续完成 ' + op.name + ' 的主线着法。每一步都体现特定的开局原理——注意右侧的原理标签。</p>',
          en: '<p>Continuing the main line of ' + op.nameEn + '. Each move reflects a specific opening principle—note the tags.</p>'
        },
        steps: op.moves.slice(),        // 完整主线，可从头回放
        startStep: 4                    // 默认从第5步开始演示（接续课1）
      });
    }

    // —— 课 3：变着选择 ——
    if (op.variations && op.variations.length) {
      lessons.push({
        id: lid + '_3',
        openingId: lid,
        order: 3,
        title: { zh: op.name + '的变着', en: op.nameEn + ' Variations' },
        type: 'concept',
        objective: { zh: '了解主流变着及其导致的局面风格', en: 'Learn main variations and their styles' },
        content: {
          zh: '<p>同一个开局有多种主流变着，每条变着导向<b>不同风格</b>的局面。点击右侧变着列表，棋盘会逐步演示。</p>',
          en: '<p>Each opening has multiple variations leading to <b>different styles</b>. Click a variation to see it on the board.</p>'
        },
        showVariations: true
      });
    }

    // —— 课 4：战术陷阱 ——
    if (op.traps && op.traps.length && op.traps[0].lesson.zh.indexOf('待填充') === -1) {
      lessons.push({
        id: lid + '_4',
        openingId: lid,
        order: 4,
        title: { zh: op.name + '的陷阱', en: op.nameEn + ' Traps' },
        type: 'challenge',
        objective: { zh: '识别典型陷阱，学会避开或利用', en: 'Recognize traps to avoid or exploit them' },
        content: {
          zh: '<p>陷阱是开局学习的必修课。下方是这个开局的典型陷阱——点击查看陷阱如何展开。</p>',
          en: '<p>Traps are essential. Below are typical traps—click to see how they unfold.</p>'
        },
        showTraps: true
      });
    }

    // —— 课 5：中局计划 + 原理测验 ——
    if (op.middlegame && op.quiz && op.quiz.length) {
      lessons.push({
        id: lid + '_5',
        openingId: lid,
        order: 5,
        title: { zh: op.name + '中局与测验', en: op.nameEn + ' Middlegame & Quiz' },
        type: 'quiz',
        objective: { zh: '掌握开局后的中局计划，通过测验巩固', en: 'Master middlegame plans and test yourself' },
        content: {
          zh: '<p><b>白方计划：</b>' + op.middlegame.whitePlan.zh + '</p><p><b>黑方计划：</b>' + op.middlegame.blackPlan.zh + '</p>',
          en: '<p><b>White\'s plan:</b>' + op.middlegame.whitePlan.en + '</p><p><b>Black\'s plan:</b>' + op.middlegame.blackPlan.en + '</p>'
        },
        showMiddlegame: true,
        quiz: op.quiz
      });
    }

    return lessons;
  }

  var LESSONS = null; // 延迟构建（依赖 OPENINGS）

  function ensureLessons() {
    if (!LESSONS) LESSONS = buildLessons();
    return LESSONS;
  }

  // 获取一个开局的所有微课（有序）
  function getOpeningLessons(openingId) {
    var all = ensureLessons();
    return all[openingId] || [];
  }

  // 获取指定微课
  function getLesson(lessonId) {
    var all = ensureLessons();
    for (var oid in all) {
      var found = all[oid].filter(function (l) { return l.id === lessonId; })[0];
      if (found) return found;
    }
    return null;
  }

  // 获取开局信息
  function getOpening(openingId) {
    return OPENINGS.filter(function (o) { return o.id === openingId; })[0];
  }

  // 判断微课是否解锁：第一节总是解锁；后续需前一节完成
  function isLessonUnlocked(lessonId) {
    var all = ensureLessons();
    for (var oid in all) {
      var list = all[oid];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === lessonId) {
          if (i === 0) return true;
          return Storage.isLessonDone(list[i - 1].id);
        }
      }
    }
    return false;
  }

  // 开局完成度
  function getOpeningProgress(openingId) {
    var list = getOpeningLessons(openingId);
    var done = list.filter(function (l) { return Storage.isLessonDone(l.id); }).length;
    return { done: done, total: list.length };
  }
  function isOpeningComplete(openingId) {
    var p = getOpeningProgress(openingId);
    return p.total > 0 && p.done === p.total;
  }

  // 全局进度统计
  function getProgressStats() {
    var totalLessons = 0, completedLessons = 0;
    TIERS.forEach(function (t) {
      t.openings.forEach(function (oid) {
        var p = getOpeningProgress(oid);
        totalLessons += p.total;
        completedLessons += p.done;
      });
    });
    return { totalLessons: totalLessons, completedLessons: completedLessons };
  }

  // 判断开局是否解锁：等级内按顺序，第一个总是解锁；后续需前一开局完成
  function isOpeningUnlocked(openingId) {
    for (var i = 0; i < TIERS.length; i++) {
      var ops = TIERS[i].openings;
      var idx = ops.indexOf(openingId);
      if (idx === -1) continue;
      if (idx === 0) {
        // 该等级第一个：上一等级最后一个开局需完成（第一等级除外）
        if (i === 0) return true;
        var prevTierLast = TIERS[i - 1].openings[TIERS[i - 1].openings.length - 1];
        return isOpeningComplete(prevTierLast);
      }
      return isOpeningComplete(ops[idx - 1]);
    }
    return false;
  }

  return {
    TIERS: TIERS,
    getOpeningLessons: getOpeningLessons,
    getLesson: getLesson,
    getOpening: getOpening,
    isLessonUnlocked: isLessonUnlocked,
    isOpeningUnlocked: isOpeningUnlocked,
    getOpeningProgress: getOpeningProgress,
    isOpeningComplete: isOpeningComplete,
    getProgressStats: getProgressStats
  };
})();
