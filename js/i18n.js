/**
 * 中英双语文案库
 * 用法：I18N.t('key')  → 返回当前语言对应文本
 *       I18N.setLang('en') / I18N.getLang()
 *       I18N.apply(rootEl)  —— 自动给带 data-i18n 属性的元素填充文案
 */
var I18N = (function () {
  var current = localStorage.getItem('chess_lang') || 'zh';

  var dict = {
    zh: {
      // 导航
      'nav.openings': '经典开局',
      'nav.teach': '互动教学',
      'nav.train': '对局训练',
      'nav.progress': '学习进度',
      'app.title': '国际象棋教学',

      // 开局库
      'openings.title': '经典开局库',
      'openings.subtitle': '掌握 6 大主流开局体系，每个开局含主线变化与战略讲解',

      // 模式
      'mode.demo': '分步演示',
      'mode.quiz': '练习测验',
      'mode.freeplay': '自由探索',
      'mode.review': '对局复盘',
      'mode.train': '人机对弈',

      // 演示控制
      'demo.prev': '上一步',
      'demo.next': '下一步',
      'demo.auto': '自动播放',
      'demo.pause': '暂停',
      'demo.restart': '重新开始',
      'demo.step': '第 {n} 步 / 共 {total} 步',
      'demo.finished': '演示完成',

      // 状态
      'status.yourturn': '轮到你了',
      'status.thinking': 'AI 思考中…',
      'status.whiteTurn': '白方行棋',
      'status.blackTurn': '黑方行棋',
      'status.check': '将军！',
      'status.checkmate': '将杀！{winner}获胜',
      'status.draw': '和棋',
      'status.stalemate': '逼和',
      'status.youWin': '你赢了！',
      'status.youLose': 'AI 获胜',

      // 按钮
      'btn.newGame': '开始新对局',
      'btn.undo': '悔棋',
      'btn.resign': '认输',
      'btn.draw': '求和',
      'btn.hint': '提示',
      'btn.flip': '翻转棋盘',
      'btn.backToList': '返回开局列表',
      'btn.submit': '提交',
      'btn.review': '复盘',

      // 难度
      'difficulty': 'AI 难度',
      'difficulty.easy': '入门',
      'difficulty.medium': '进阶',
      'difficulty.hard': '挑战',
      'play.as': '执棋方',
      'play.white': '执白',
      'play.black': '执黑',

      // 测验
      'quiz.question': '白方最佳应招是什么？',
      'quiz.questionBlack': '黑方最佳应招是什么？',
      'quiz.correct': '正确！',
      'quiz.wrong': '不对，再想想',
      'quiz.hint': '提示：',
      'quiz.score': '本次得分：{score} / {total}',

      // 自由探索
      'freeplay.hint': '随意走子，系统会实时识别当前开局',
      'freeplay.current': '当前局面',
      'freeplay.theory': '理论着法',
      'freeplay.deviation': '已偏离开局理论',
      'freeplay.unknown': '此局面不在开局库中',

      // 复盘
      'review.title': '对局复盘',
      'review.theory': '符合开局理论',
      'review.deviation': '偏离开局理论',

      // 进度
      'progress.title': '学习进度',
      'progress.learned': '已学开局',
      'progress.quizzes': '测验记录',
      'progress.games': '对局历史',
      'progress.empty': '暂无记录，开始学习吧！',
      'progress.reset': '清除进度',

      // 通用
      'common.confirmReset': '确定清除所有学习进度吗？此操作不可恢复。',
      'common.resigned': '你已认输',
      'common.drawOffer': 'AI 同意和棋'
    },

    en: {
      'nav.openings': 'Openings',
      'nav.teach': 'Learn',
      'nav.train': 'Play',
      'nav.progress': 'Progress',
      'app.title': 'Chess Tutor',

      'openings.title': 'Opening Library',
      'openings.subtitle': 'Master 6 major opening systems with main lines and strategy notes',

      'mode.demo': 'Step Demo',
      'mode.quiz': 'Quiz',
      'mode.freeplay': 'Explore',
      'mode.review': 'Review',
      'mode.train': 'vs Computer',

      'demo.prev': 'Prev',
      'demo.next': 'Next',
      'demo.auto': 'Auto Play',
      'demo.pause': 'Pause',
      'demo.restart': 'Restart',
      'demo.step': 'Step {n} / {total}',
      'demo.finished': 'Demo complete',

      'status.yourturn': 'Your move',
      'status.thinking': 'AI thinking…',
      'status.whiteTurn': "White to move",
      'status.blackTurn': 'Black to move',
      'status.check': 'Check!',
      'status.checkmate': 'Checkmate! {winner} wins',
      'status.draw': 'Draw',
      'status.stalemate': 'Stalemate',
      'status.youWin': 'You win!',
      'status.youLose': 'AI wins',

      'btn.newGame': 'New Game',
      'btn.undo': 'Undo',
      'btn.resign': 'Resign',
      'btn.draw': 'Draw',
      'btn.hint': 'Hint',
      'btn.flip': 'Flip',
      'btn.backToList': 'Back',
      'btn.submit': 'Submit',
      'btn.review': 'Review',

      'difficulty': 'AI Level',
      'difficulty.easy': 'Easy',
      'difficulty.medium': 'Medium',
      'difficulty.hard': 'Hard',
      'play.as': 'Play as',
      'play.white': 'White',
      'play.black': 'Black',

      'quiz.question': "What is White's best move?",
      'quiz.questionBlack': "What is Black's best move?",
      'quiz.correct': 'Correct!',
      'quiz.wrong': 'Not quite, try again',
      'quiz.hint': 'Hint:',
      'quiz.score': 'Score: {score} / {total}',

      'freeplay.hint': 'Move freely — the system identifies the opening in real time',
      'freeplay.current': 'Current position',
      'freeplay.theory': 'Theory move',
      'freeplay.deviation': 'Deviated from opening theory',
      'freeplay.unknown': 'Position not in opening library',

      'review.title': 'Game Review',
      'review.theory': 'Follows opening theory',
      'review.deviation': 'Deviated from theory',

      'progress.title': 'Your Progress',
      'progress.learned': 'Openings Learned',
      'progress.quizzes': 'Quiz Records',
      'progress.games': 'Game History',
      'progress.empty': 'No records yet. Start learning!',
      'progress.reset': 'Reset Progress',

      'common.confirmReset': 'Clear all learning progress? This cannot be undone.',
      'common.resigned': 'You resigned',
      'common.drawOffer': 'AI accepts the draw'
    }
  };

  function t(key, vars) {
    var str = (dict[current] && dict[current][key]) || (dict.zh[key]) || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
      });
    }
    return str;
  }

  function setLang(lang) {
    current = lang;
    localStorage.setItem('chess_lang', lang);
  }
  function getLang() { return current; }

  // 自动填充 data-i18n 属性元素
  function apply(root) {
    root = root || document;
    var els = root.querySelectorAll('[data-i18n]');
    els.forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      el.textContent = t(key);
    });
  }

  return { t: t, setLang: setLang, getLang: getLang, apply: apply };
})();
