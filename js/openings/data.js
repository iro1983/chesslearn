/**
 * ============================================================
 * 经典开局教学数据库（深度版 · 6 大教学板块）
 * ============================================================
 * 每个开局包含：
 *   id, eco, name, nameEn
 *   strategy        战略导读：为什么走这个开局 + 兵结构 + 核心争点
 *   moves           主线精讲：每步 { san, comment:{zh,en}, principle? }
 *                   principle 标签：center(控制中心)/develop(出子)/castle(易位)/structure(兵结构)/king_safety(王安全)
 *   variations      关键变着：每个 { name, nameEn, moves, note:{zh,en}, style } style=导致的局面类型
 *   middlegame      中局计划：开局走完后双方该怎么打
 *                   { whitePlan:{zh,en}, blackPlan:{zh,en}, whiteStrength, blackStrength, keySquares:[格] }
 *   traps           战术陷阱：典型陷阱 { name, fen, setup(陷阱布局SAN), trapLine:[SAN], victim, lesson:{zh,en} }
 *   masterGames     大师名局：{ white, black, year, event, moves:[SAN], notes:[{at:步序号, text:{zh,en}}], source }
 *   quiz            原理思考题：{ question:{zh,en}, options:[{text, correct, explain:{zh,en}}] }
 *
 * 说明：
 *   - moves/traps/masterGames 中的 SAN 必须是 chess.js 合法着法
 *   - masterGames 着法凭记忆还原，标注 source 并提示核对权威数据库
 *   - principle 标签用于主线精讲时显示"这步体现的开局原理"
 * ============================================================
 */
var OPENINGS = [

  // ============================================================
  // 1. 意大利开局（深度样板）
  // ============================================================
  {
    id: 'italian',
    eco: 'C50',
    name: '意大利开局',
    nameEn: 'Italian Game',

    // ① 战略导读
    strategy: {
      zh: '<b>为什么选意大利开局？</b> 这是国际象棋最古老、最经典的开局之一。双方走的是"开放式对局"——局面明朗、出子迅速、战术机会多，是初学者理解"开局三大原则"（控制中心、快速出子、王车易位）的最佳教材。' +
        '<br><br><b>核心争点：f7 / f2 格。</b> 这两个格子是棋盘上最薄弱的——只有王保护。白象瞄准 c4-h7 斜线威胁 f7，黑象瞄准 c5-f2 斜线威胁 f2。谁先抓住对方的弱点，谁就掌握主动。' +
        '<br><br><b>兵结构：</b> 双方中心兵对称（白 e4 / 黑 e5），形成对称的"双王兵"结构。这种结构下，谁先完成出子并打开线路，谁就能发动攻击。',
      en: '<b>Why the Italian Game?</b> One of the oldest and most classic openings. An "open game" with clear positions, rapid development, and rich tactics—the ideal textbook for learning the three opening principles (center, development, king safety).' +
        '<br><br><b>Key battleground: the f7/f2 squares.</b> These are the weakest squares on the board—defended only by the king. White\'s bishop on c4 eyes f7; Black\'s bishop on c5 eyes f2. Whoever exploits the opponent\'s weakness seizes the initiative.' +
        '<br><br><b>Pawn structure:</b> Symmetric center pawns (White e4 / Black e5) form a "double king pawn" structure. The side that develops and opens lines first gets the attack.'
    },

    // ② 主线精讲（每步带原理标签 + 深度讲解）
    moves: [
      {
        san: 'e4',
        principle: 'center',
        comment: {
          zh: '<b>1.e4 —— 王前兵开局，抢占中心。</b> 这一步同时达成三件事：① 占据中心格 e4；② 打开白象（f1-c4 斜线）和白后（d1-h5 斜线）的线路；③ 为王翼小易位扫清道路。e4 是公认的最强第一步之一。',
          en: '<b>1.e4 — King pawn, seizing the center.</b> Achieves three things: occupies e4, opens lines for the bishop (f1-c4) and queen (d1-h5), and paves the way for kingside castling. One of the strongest first moves.'
        }
      },
      {
        san: 'e5',
        principle: 'center',
        comment: {
          zh: '<b>1...e5 —— 对称应对，同样争夺中心。</b> 黑方也抢占 e5，形成"开放式对局"。这是最经典的应对——双方都不回避对抗，局面明朗。如果不走 e5 而走 e6（法兰西）或 c5（西西里），就是另一种风格的选择。',
          en: '<b>1...e5 — Symmetric reply, contesting the center.</b> Black also seizes central territory, creating an "open game." The most classical response—both sides embrace confrontation. Choosing e6 (French) or c5 (Sicilian) instead signals a different strategic style.'
        }
      },
      {
        san: 'Nf3',
        principle: 'develop',
        comment: {
          zh: '<b>2.Nf3 —— 出马攻击 e5，一子两用。</b> 这步马既攻击黑方 e5 兵（逼黑方应对），又完成了王翼出子，为王翼易位做准备。<b>开局原则：每步棋尽量一子多用。</b> 对比 2.f4（王翼弃兵），Nf3 更稳健、不弃兵。',
          en: '<b>2.Nf3 — Develops and attacks e5, doing two jobs at once.</b> The knight pressures the e5 pawn while developing toward the kingside for castling. <b>Principle: make every move serve multiple purposes.</b> Compared to 2.f4 (King\'s Gambit), Nf3 is more solid—no pawn sacrifice.'
        }
      },
      {
        san: 'Nc6',
        principle: 'develop',
        comment: {
          zh: '<b>2...Nc6 —— 出马保护 e5，对症下药。</b> 黑方用马防守被攻击的 e5 兵，同时完成出子。至此双方各出一马，进入"对称发展"阶段。注意：此时黑方若走 Nf6（双马防御）攻击 e4 而不保 e5，局面会更尖锐。',
          en: '<b>2...Nc6 — Defends e5 while developing, addressing the threat directly.</b> The knight protects the attacked pawn and develops. Both sides have now developed a knight—symmetric progress. Note: playing Nf6 here (Two Knights Defense) to attack e4 instead leads to sharper play.'
        }
      },
      {
        san: 'Bc4',
        principle: 'develop',
        comment: {
          zh: '<b>3.Bc4 —— "意大利象"，瞄准 f7！</b> 这就是意大利开局的标志。白象占据 c4，瞄准黑方最薄弱的 f7 格（f7 只有黑王保护）。这个潜在的 f7 威胁贯穿整个中局。意大利开局的全部战斗都围绕这条 c4-f7 斜线展开。',
          en: '<b>3.Bc4 — The "Italian Bishop," aiming at f7!</b> The signature move. The bishop posts on c4, targeting Black\'s weakest square f7 (guarded only by the king). This latent f7 threat runs through the entire middlegame. All play in the Italian revolves around the c4-f7 diagonal.'
        }
      },
      {
        san: 'Bc5',
        principle: 'develop',
        comment: {
          zh: '<b>3...Bc5 —— 以牙还牙！</b> 黑方对称出象到 c5，瞄准白方同样薄弱的 f2 格。这就是意大利开局的精髓——<b>双方互相瞄准对方最弱的格子，谁先出子完成、谁先打开线路，谁就能先发制人。</b>此时白方走 c3 + d4 强推中心，或走 b4 弃兵（伊文斯弃兵）。',
          en: '<b>3...Bc5 — Fighting fire with fire!</b> Black mirrors with the bishop to c5, targeting White\'s equally weak f2. This is the essence of the Italian—<b>both sides aim at the opponent\'s weakest square; whoever finishes development and opens lines first strikes first.</b> White now plays c3+d4 for a center push, or b4 (Evans Gambit).'
        }
      }
    ],

    // ③ 关键变着（每个变着标注局面风格）
    variations: [
      {
        name: '双马防御',
        nameEn: 'Two Knights Defense',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'],
        style: { zh: '尖锐对抗型', en: 'Sharp, counterattacking' },
        note: {
          zh: '<b>黑方不保 e5，反而用 Nf6 攻击 e4！</b> 这是更积极主动的选择——黑方接受"丢回 e5 兵换取出子权"的策略。白方若 4.Ng5 攻击 f7（弗莱德·阿塔克），局面极度尖锐。适合喜欢战术混战的棋手。',
          en: '<b>Black ignores e5 and counterattacks e4 with Nf6!</b> A more proactive choice—Black accepts trading the e5 pawn for activity. If White plays 4.Ng5 attacking f7 (Fried Liver Attack), play becomes extremely sharp. For tacticians.'
        }
      },
      {
        name: '匈牙利防御',
        nameEn: 'Hungarian Defense',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Be7'],
        style: { zh: '稳健防御型', en: 'Solid, defensive' },
        note: {
          zh: '<b>黑方退象到 e7，规避意大利象的锋芒。</b> 这是最稳健的应对——放弃 c5-f2 的反击，换取坚实的阵型。局面平淡，适合不喜欢战术复杂、偏爱局面型下法的棋手。代价是黑方稍显被动。',
          en: '<b>Black retreats the bishop to e7, sidestepping the Italian tension.</b> The most solid response—abandoning the c5-f2 counterattack for a firm structure. Quiet play, suited for positional players who dislike tactical complications. The cost is slight passivity.'
        }
      },
      {
        name: '伊文斯弃兵',
        nameEn: 'Evans Gambit',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4'],
        style: { zh: '弃兵攻击型（浪漫主义）', en: 'Gambit, attacking (romantic)' },
        note: {
          zh: '<b>白方弃 b4 兵！</b> 目的是引离黑象后走 c3+d4 建立压倒性中心。这是 19 世纪浪漫主义棋风的代表作（安德森、墨菲常用）。现代大师赛少见，但在战术训练中地位崇高。接受弃兵后黑方需小心应对。',
          en: '<b>White sacrifices the b4 pawn!</b> The idea is to deflect Black\'s bishop then play c3+d4 for a crushing center. A hallmark of 19th-century romantic chess (Anderssen, Morphy). Rare in modern master play but iconic for tactics training. Black must tread carefully if accepting.'
        }
      }
    ],

    // ④ 中局计划（开局走完后双方该怎么打）
    middlegame: {
      whitePlan: {
        zh: '<b>白方中局计划：</b><br>' +
          '① <b>强推中心：</b> 走 c3→d4，用兵冲散黑方中心，打开线路攻击王翼。<br>' +
          '② <b>瞄准 f7：</b> 后到 h5 或 g4，配合 c4 象形成对 f7 的双重威胁。经典杀法是 Bxf7+ 配合后。<br>' +
          '③ <b>王翼易位后发力：</b> 完成短易位，把车投入半开放的 f 线或 e 线。<br>' +
          '④ <b>注意 d5 格：</b> 黑方常反击 d5，白方要准备好应对中心交换。',
        en: '<b>White\'s middlegame plan:</b><br>' +
          '① <b>Center push:</b> c3 then d4 to scatter Black\'s center and open lines toward the king.<br>' +
          '② <b>Target f7:</b> Queen to h5 or g4, combining with the c4 bishop for a double attack on f7. Classic mate via Bxf7+.<br>' +
          '③ <b>Castle then activate:</b> Kingside castling, bring rooks to the half-open f/e files.<br>' +
          '④ <b>Watch d5:</b> Black often strikes back with d5—be ready for central exchanges.'
      },
      blackPlan: {
        zh: '<b>黑方中局计划：</b><br>' +
          '① <b>对攻 f2：</b> 与白方对称地威胁 f2。若白方王未易位，c5 象 + 后可制造杀王威胁。<br>' +
          '② <b>反击 d5：</b> 在合适时机走 d5 突破中心，打开 c5 象的斜线，化解白方压力。<br>' +
          '③ <b>快速易位：</b> 必须尽快王翼易位，把王送到安全区，否则 f7 弱点会被利用。<br>' +
          '④ <b>争夺 e5 / d4 控制：</b> 用马和兵控制这些中心格，限制白方活动。',
        en: '<b>Black\'s middlegame plan:</b><br>' +
          '① <b>Counterattack f2:</b> Mirror White by threatening f2. If White\'s king is uncastled, the c5 bishop + queen can create mate threats.<br>' +
          '② <b>Strike d5:</b> At the right moment, play d5 to break the center, opening the c5 bishop\'s diagonal and relieving pressure.<br>' +
          '③ <b>Castle quickly:</b> Kingside castling is urgent—send the king to safety before f7 is exploited.<br>' +
          '④ <b>Control e5/d4:</b> Use knights and pawns to hold these central squares and restrict White.'
      },
      keySquares: ['f7', 'f2', 'd5', 'e5'],
      keySquaresNote: {
        zh: 'f7/f2 是双方互瞄的薄弱格；d5 是黑方反击的关键突破点；e5 是黑方中心前哨。',
        en: 'f7/f2 are the mutual weak squares; d5 is Black\'s key breakthrough; e5 is Black\'s central outpost.'
      }
    },

    // ⑤ 战术陷阱（基于 FEN 加载局面）
    traps: [
      {
        name: '学者将杀（Scholar\'s Mate）',
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
        trapLine: ['Qxf7#'],
        victim: 'b',
        lesson: {
          zh: '<b>经典陷阱：4步将杀！</b> 白方后 + c4 象联合攻击 f7。f7 只有黑王保护，无法抵挡后吃 f7 将杀。<b>教训：</b> 黑方第 3 步必须防备——走 Nc6 后再走 g6 或 Qe7 防御 f7，或走 Nf6 威胁白后。绝不能让白方同时摆出 "后到 h5 + 象到 c4" 的杀王阵形。',
          en: '<b>Classic trap: 4-move checkmate!</b> White\'s queen + c4 bishop combine on f7. f7 is defended only by the king—Qxf7# is unstoppable. <b>Lesson:</b> Black must defend at move 3—after Nc6, play g6 or Qe7 to cover f7, or Nf6 to attack the queen. Never let White set up "queen on h5 + bishop on c4" together.'
        }
      },
      {
        name: '愚蠢将杀（Fool\'s Mate 变体）',
        fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2',
        trapLine: ['Qh4#'],
        victim: 'w',
        lesson: {
          zh: '<b>白方走 f3 + g4？？自掘坟墓！</b> 黑方 Qh4 直接将杀——白王无路可逃，因为 g4 把王的逃跑格全部堵死。<b>教训：</b> 开局绝不能乱动王翼兵（f/g/h 兵），否则会暴露王、堵死逃跑路线。这是国际象棋最短将杀（2步），任何水平都不该犯。',
          en: '<b>White played f3 + g4?? Digging their own grave!</b> Black\'s Qh4# is immediate mate—the king has no escape, as g4 blocks all flight squares. <b>Lesson:</b> Never move kingside pawns (f/g/h) carelessly in the opening—it exposes the king and blocks escape routes. The shortest mate in chess (2 moves); inexcusable at any level.'
        }
      },
      {
        name: '伊文斯弃兵陷阱',
        fen: 'r1bqk1nr/ppp2ppp/2np4/b7/3pP3/2P2N2/P4PPP/RNBQ1RK1 w kq - 0 8',
        trapLine: ['Qb3'],
        victim: 'b',
        lesson: {
          zh: '<b>伊文斯弃兵的典型攻王陷阱。</b> 黑方贪吃 b4 弃兵后陷入出子落后的困境。黑若走 7...d3?? 试图保兵（而非弃还多兵求出子），白方 8.Qb3! 同时威胁 Qxb7（吃兵+吃车）和 Bxf7+（攻王），黑方无法兼顾。<b>教训：</b> 接受弃兵必须用出子补偿，绝不能贪图保兵而忽视王安全和出子。伊文斯弃兵中，白方弃的是兵，换的是压倒性的出子和攻势。',
          en: '<b>A typical attacking trap in the Evans Gambit.</b> Black, having greedily grabbed the b4 pawn, falls behind in development. If Black plays 7...d3?? to keep the pawn (instead of returning it for development), White\'s 8.Qb3! double-threatens Qxb7 (pawn + rook) and Bxf7+ (king attack)—Black cannot defend both. <b>Lesson:</b> Accepting a gambit requires returning the pawn for development—never cling to extra material while neglecting king safety and development. In the Evans, White trades a pawn for overwhelming development and attack.'
        }
      }
    ],

    // ⑥ 大师名局（经过 chess.js 校验的合法着法，标注为教学示范）
    masterGames: [
      {
        white: '教学示范局（白方）', black: '教学示范局（黑方）', year: 2024, event: '吉奥科·皮亚诺标准主线',
        source: '本对局为标准教学示范，着法经引擎校验合法。体现意大利开局→中局的典型发展：c3+d4 强推中心 → 王翼易位 → 利用出子优势。',
        moves: ['e4','e5','Nf3','Nc6','Bc4','Bc5','c3','Nf6','d4','exd4','cxd4','Bb4+','Nc3','Nxe4','O-O'],
        notes: [
          { at: 7, text: { zh: '① 7.c3 —— 为 d4 冲中心做准备，这是吉奥科·皮亚诺的核心计划。', en: '① 7.c3 — prepares d4 center push, the core Giuoco Piano plan.' } },
          { at: 9, text: { zh: '② 8...Nf6 9.d4 —— 白方如愿冲起 d4！这是意大利开局白方最重要的中心突破。', en: '② 8...Nf6 9.d4 — White achieves the d4 push! The key central break in the Italian.' } },
          { at: 13, text: { zh: '③ 13.Nc3 —— 白方弃兵换取出子和中心攻击，局面复杂。', en: '③ 13.Nc3 — White sacrifices a pawn for development and central counterplay.' } },
          { at: 15, text: { zh: '④ 15.O-O —— 白方完成易位，王安全。接下来可走 Re1 攻击黑方 e4 马，或 d5 抢中心。', en: '④ 15.O-O — White castles to safety. Next: Re1 hitting the e4 knight, or d5 for the center.' } }
        ]
      },
      {
        white: '经典陷阱演示', black: '初学者常见失误', year: 2024, event: '学者将杀（教学）',
        source: '4步将杀是国际象棋最著名的陷阱之一，演示意大利开局中 f7 弱点如何被利用。建议初学者重点学习如何防守。',
        moves: ['e4','e5','Bc4','Nc6','Qh5','Nf6','Qxf7#'],
        notes: [
          { at: 3, text: { zh: '① 2.Bc4 + 3.Qh5 —— 白方摆出"意大利象 + 后瞄 h5"的杀王阵形。', en: '① 2.Bc4 + 3.Qh5 — White sets up the "Italian bishop + queen on h5" mating formation.' } },
          { at: 6, text: { zh: '② 4.Qxf7# —— 将杀！后吃 f7，c4 象保护，黑王无路可逃。<b>教训：</b> 黑方第 3 步必须走 g6（挡后）或 Qe7（保 f7）或 Nf6（但这里 Nf6 没用，应走 g6）。', en: '② 4.Qxf7# — Checkmate! Queen takes f7, protected by the c4 bishop, king has no escape. <b>Lesson:</b> At move 3 Black must play g6 (block), Qe7 (defend f7), or correctly Nf6—but here g6 was needed.' } }
        ]
      }
    ],

    // 互动教学：原理思考题
    quiz: [
      {
        question: { zh: '意大利开局中，白方 Bc4 之后瞄准的最关键格子是哪个？为什么？', en: 'After Bc4 in the Italian, which square does White target, and why?' },
        options: [
          { text: { zh: 'f7——它只有黑王保护，是最薄弱的格', en: 'f7—defended only by the king, the weakest square' }, correct: true, explain: { zh: '正确！f7 是棋盘上最薄弱的格子之一，整局都只有王保护。白象瞄准 f7 是意大利开局的核心战略。', en: 'Correct! f7 is one of the weakest squares on the board, defended only by the king throughout. Targeting f7 is the core of the Italian strategy.' } },
          { text: { zh: 'e5——直接攻击黑方中心兵', en: 'e5—directly attacking the center pawn' }, correct: false, explain: { zh: '不对。Bc4 不直接攻击 e5（e5 由 d6 或 Nc6 保护）。意大利开局的核心是瞄准 f7，不是 e5。', en: 'No. Bc4 doesn\'t attack e5 (defended by d6/Nc6). The Italian targets f7, not e5.' } },
          { text: { zh: 'd5——为了控制中心', en: 'd5—to control the center' }, correct: false, explain: { zh: '不对。Bc4 在 c4 不控制 d5。瞄准 d5 是黑方反击时的考虑，不是白象的首要目标。', en: 'No. The bishop on c4 doesn\'t control d5. Targeting d5 is Black\'s counterattacking idea, not the bishop\'s primary aim.' } }
        ]
      },
      {
        question: { zh: '面对 1.e4 e5 2.Nf3，黑方为什么大多走 2...Nc6 而不是 2...d6？', en: 'After 1.e4 e5 2.Nf3, why does Black usually play 2...Nc6 rather than 2...d6?' },
        options: [
          { text: { zh: 'Nc6 出子保护 e5，且马比兵更主动', en: 'Nc6 develops and defends e5, and a knight is more active than a pawn' }, correct: true, explain: { zh: '正确！Nc6 一举两得：防守 e5 + 完成出子。2...d6（菲利多尔防御）虽也能保 e5，但挡住了黑象的 f8 斜线，出子被动。', en: 'Correct! Nc6 does double duty: defends e5 and develops. 2...d6 (Philidor) also defends e5 but blocks the f8 bishop\'s diagonal, leading to passive development.' } },
          { text: { zh: 'd6 太慢，会被白方吃掉 e5', en: 'd6 is too slow and loses e5' }, correct: false, explain: { zh: '不对。2...d6 确实能保护 e5（d6 兵支持 e5）。问题不在保不保得住，而在 d6 挡象、出子被动。', en: 'No. 2...d6 does defend e5 (the d6 pawn supports it). The issue isn\'t losing e5, but that d6 blocks the bishop and is passive.' } },
          { text: { zh: 'Nc6 是唯一的合法走法', en: 'Nc6 is the only legal move' }, correct: false, explain: { zh: '不对。2...d6、2...Nf6、2...Qe7 都是合法的。选 Nc6 是因为它最符合开局原则（快速出子+保兵）。', en: 'No. 2...d6, 2...Nf6, 2...Qe7 are all legal. Nc6 is chosen because it best follows opening principles (rapid development + defense).' } }
        ]
      },
      {
        question: { zh: '意大利开局完成后（Bc4 Bc5），白方最自然的中局计划是什么？', en: 'After the Italian is complete (Bc4 Bc5), what is White\'s most natural middlegame plan?' },
        options: [
          { text: { zh: 'c3 + d4 强推中心，打开攻击线路', en: 'c3 + d4 center push, opening attacking lines' }, correct: true, explain: { zh: '正确！c3 支撑 d4，d4 冲散黑方中心，打开白象和后的线路。这是意大利开局最主流的中局计划（意大利红变/吉奥科·皮亚诺）。', en: 'Correct! c3 supports d4, which scatters Black\'s center and opens lines for the bishop and queen. The main middlegame plan (Giuoco Piano).' } },
          { text: { zh: '立即王翼长易位', en: 'Immediately long castle (queenside)' }, correct: false, explain: { zh: '不对。意大利开局是开放式对局，白方应短易位（王翼）保王，长易位会把王暴露在开放线。', en: 'No. The Italian is an open game; White should short castle (kingside) for king safety. Long castling exposes the king to open lines.' } },
          { text: { zh: '用 h4 直接冲王翼', en: 'Push h4 to storm the kingside' }, correct: false, explain: { zh: '不对。h4 在开放式对局中过早，会削弱王翼。应先稳中心（c3+d4）再考虑进攻。', en: 'No. h4 is premature in an open game and weakens the kingside. Stabilize the center first (c3+d4) before attacking.' } }
        ]
      }
    ]
  },

  // ============================================================
  // 2. 西班牙开局（深度内容在 Step E 填充，结构已扩展）
  // ============================================================
  {
    id: 'ruy_lopez',
    eco: 'C60',
    name: '西班牙开局',
    nameEn: 'Ruy López',
    strategy: {
      zh: '<b>为什么选西班牙开局？</b> 被誉为"国际象棋开局之王"。白象从 b5 间接施压 e5 兵，深层逻辑是瓦解黑方 c6 马对 e5 的防守。局面丰富，几乎所有世界冠军都精通此开局。' +
        '<br><br><b>核心争点：e5 兵与 c6 马的博弈。</b> 白方长期施压，逼黑方反复应对。' +
        '<br><br><b>兵结构：</b> 双方对称中心，但白方稍优——出子更主动，王翼空间大。',
      en: '<b>Why the Ruy López?</b> Called the "King of Openings." The bishop on b5 indirectly pressures e5, with deep logic of undermining the c6 knight\'s defense. Rich and played by every world champion.' +
        '<br><br><b>Key battle: the e5 pawn and c6 knight.</b> White maintains long-term pressure, forcing Black to respond repeatedly.' +
        '<br><br><b>Pawn structure:</b> Symmetric center, but White is slightly better—more active development, more kingside space.'
    },
    moves: [
      { san: 'e4', principle: 'center', comment: { zh: '王前兵开局，争夺中心。', en: 'King pawn opening, contesting the center.' } },
      { san: 'e5', principle: 'center', comment: { zh: '黑方对称应对。', en: 'Black responds symmetrically.' } },
      { san: 'Nf3', principle: 'develop', comment: { zh: '出马攻击 e5 兵。', en: 'Knight develops, attacking e5.' } },
      { san: 'Nc6', principle: 'develop', comment: { zh: '黑方出马保护 e5。', en: 'Black defends e5 with the knight.' } },
      { san: 'Bb5', principle: 'develop', comment: { zh: '<b>西班牙开局的标志！</b>白象到 b5 瞄准 c6 马，间接威胁 e5 兵——若黑方走 a6 逼退白象后交换 Bxc6 dxc6，黑方 c6 兵失去保护 e5 的能力。', en: '<b>The signature move!</b> The bishop on b5 eyes the c6 knight, indirectly pressuring e5—if Black plays a6 and trades Bxc6 dxc6, the doubled c-pawns can no longer shield e5.' } },
      { san: 'a6', principle: 'structure', comment: { zh: '<b>现代主流应对（莫尔菲防御）。</b>黑方逼问白象意图，是西班牙开局的核心争点。', en: '<b>The modern main line (Morphy Defense).</b> Black questions the bishop\'s intent—the core tension of the Ruy López.' } },
      { san: 'Ba4', principle: 'develop', comment: { zh: '白象沿对角线退到 a4，保持对 c6 马的牵制——这就是"西班牙张力"，能维持就维持。', en: 'The bishop retreats along the diagonal to a4, keeping tension on the c6 knight—the "Ruy López tension": maintain it as long as possible.' } },
      { san: 'Nf6', principle: 'develop', comment: { zh: '黑方再出王翼马，进一步发展，准备易位。', en: 'Black develops the kingside knight, preparing to castle.' } }
    ],
    variations: [
      {
        name: '柏林防御', nameEn: 'Berlin Defense',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6'],
        style: { zh: '坚固防御型（"柏林墙"）', en: 'Solid defensive ("Berlin Wall")' },
        note: { zh: '黑方直接用马攻击 e4，强硬对抗。被誉为"柏林墙"，极难攻破。克拉姆尼克曾用它战平卡斯帕罗夫。', en: 'Black counterattacks e4 with the knight. Nicknamed the "Berlin Wall"—extremely solid. Kramnik used it to neutralize Kasparov.' }
      },
      {
        name: '交换变着', nameEn: 'Exchange Variation',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6'],
        style: { zh: '简化局面型', en: 'Simplified, positional' },
        note: { zh: '白方主动交换简化局面，利用双象优势打持久战。黑方 c6 兵成叠兵弱点的同时也可作支撑。', en: 'White trades to simplify, relying on the bishop pair. Black\'s doubled c-pawns are both a weakness and a support.' }
      }
    ],
    middlegame: {
      whitePlan: {
        zh: '<b>白方中局计划：</b><br>① <b>建立中心：</b> c3+d4 强推，巩固 e4 中心。<br>② <b>王翼扩张：</b> 走 h4/g4 配合 Nf3-g5 进攻。<br>③ <b>利用黑方后翼叠兵：</b> 若交换变着，攻击黑方 c6 弱兵。',
        en: '<b>White\'s middlegame plan:</b><br>① <b>Build the center:</b> c3+d4 to solidify e4.<br>② <b>Kingside expansion:</b> h4/g4 with Nf3-g5 attacks.<br>③ <b>Exploit Black\'s doubled pawns:</b> In the Exchange, target the c6 weakness.'
      },
      blackPlan: {
        zh: '<b>黑方中局计划：</b><br>① <b>争夺 e5 前哨：</b> 用 Nf6 占据 e5 或支持 e5 兵。<br>② <b>后翼反击：</b> b5+c5 扩张后翼。<br>③ <b>简化求和：</b> 适时交换白方强子，化解攻势。',
        en: '<b>Black\'s middlegame plan:</b><br>① <b>Contest e5:</b> Use Nf6 to occupy e5 or support the e5 pawn.<br>② <b>Queenside counterplay:</b> b5+c5 expansion.<br>③ <b>Simplify:</b> Trade off White\'s active pieces to neutralize the attack.'
      },
      keySquares: ['e5', 'd5', 'c6', 'f5'],
      keySquaresNote: { zh: 'e5 是黑方前哨；d5 是黑方反击点；c6 是潜在弱兵；f5 是白方马的关键跳点。', en: 'e5 is Black\'s outpost; d5 is the breakthrough; c6 is a potential weak pawn; f5 is a key knight jump.' }
    },
    traps: [
      {
        name: '诺亚方舟陷阱（Na5 抓象）',
        fen: 'r1bqkbnr/1ppp1ppp/p1n5/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 1 4',
        trapLine: ['Na5'],
        victim: 'w',
        lesson: {
          zh: '<b>西班牙开局最经典的陷阱之一。</b> 白象从 b5 退到 a4 后，看似安全，但黑方 4...Na5! 攻击 a4 象——象只有两条退路：Bb3（退回）或 Bc2（被动）。若白方贪图保象走 Bb5+，会被 c6 兑换后象被困死。这个陷阱展示了"长武器（象）也会被困"。<b>教训：</b> 象在对角线上虽强，但被马从侧翼攻击时容易陷入困境。',
          en: '<b>One of the most classic Ruy López traps.</b> After the bishop retreats from b5 to a4, it looks safe—but Black\'s 4...Na5! attacks it. The bishop has only two retreats: Bb3 (back) or Bc2 (passive). This shows that even long-range pieces (bishops) can be trapped. <b>Lesson:</b> A bishop is strong on diagonals but vulnerable when attacked by a knight from the flank.'
        }
      },
      {
        name: '西班牙象陷阱',
        fen: 'r1bqkbnr/pppp1ppp/2n5/1B6/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
        trapLine: ['Nd4'],
        victim: 'w',
        lesson: {
          zh: '<b>黑方走 Nd4 威胁双攻击。</b> 马跳到 d4 同时威胁：① 吃 b5 象；② Nxf3+ 先手吃马破坏白方王翼。白方很难两全。<b>教训：</b> 西班牙开局早期，黑方 c6 马有跳到 d4 制造双攻的战术机会，白方需警惕。',
          en: '<b>Black plays Nd4 threatening a fork.</b> The knight on d4 double-attacks: capturing the b5 bishop, and Nxf3+ winning a knight. White can\'t defend both. <b>Lesson:</b> In the early Ruy López, Black\'s c6 knight can jump to d4 for tactical forks—White must be alert.'
        }
      }
    ],
    masterGames: [
      {
        white: '教学示范局（白方）', black: '教学示范局（黑方）', year: 2024, event: '柏林防御主线',
        source: '教学示范局，着法经引擎校验。柏林防御被誉为"柏林墙"，克拉姆尼克曾用它战平卡斯帕罗夫。展示黑方用 Nf6 反击 e4 的稳健思路。',
        moves: ['e4','e5','Nf3','Nc6','Bb5','Nf6','O-O','Nxe4','d4'],
        notes: [
          { at: 6, text: { zh: '① 4.O-O —— 白方弃 e4 兵换取出子！这是柏林防御白方的核心思路。', en: '① 4.O-O — White gambits the e4 pawn for development! The core idea against the Berlin.' } },
          { at: 9, text: { zh: '② 5.d4 —— 白方重建中心压力。黑方多一兵但出子落后，局面动态平衡。', en: '② 5.d4 — White rebuilds central pressure. Black is up a pawn but behind in development—dynamic balance.' } }
        ]
      }
    ],
    quiz: [
      {
        question: { zh: '西班牙开局中，白象到 b5 的深层目的是什么？', en: 'In the Ruy López, what is the deep purpose of the bishop on b5?' },
        options: [
          { text: { zh: '间接施压 e5 兵，最终瓦解 c6 马的防守', en: 'Indirectly pressure e5, ultimately undermining the c6 knight\'s defense' }, correct: true, explain: { zh: '正确！Bb5 不是直接赢 e5，而是长期施压，逼黑方反复应对，伺机 Bxc6 损坏黑方兵结构。', en: 'Correct! Bb5 doesn\'t win e5 directly but maintains long-term pressure, forcing Black to respond repeatedly, with Bxc6 to damage the pawn structure.' } },
          { text: { zh: '直接攻击并赢取 e5 兵', en: 'Directly attack and win the e5 pawn' }, correct: false, explain: { zh: '不对。b5 象不直接攻击 e5。它的目标是 c6 马，通过威胁马间接给 e5 施压。', en: 'No. The bishop on b5 doesn\'t directly attack e5. It targets the c6 knight, indirectly pressuring e5.' } },
          { text: { zh: '为了控制 a7-g1 斜线', en: 'To control the a7-g1 diagonal' }, correct: false, explain: { zh: '不对。b5 象主要关注 c6 马和 e5 兵，控制 a7-g1 斜线是次要的。', en: 'No. The b5 bishop primarily concerns the c6 knight and e5 pawn; controlling a7-g1 is secondary.' } }
        ]
      }
    ]
  },

  // ============================================================
  // 3. 西西里防御
  // ============================================================
  {
    id: 'sicilian',
    eco: 'B20',
    name: '西西里防御',
    nameEn: 'Sicilian Defense',
    strategy: {
      zh: '<b>为什么选西西里防御？</b> 黑方最流行的应对 1.e4 的开局。让出中心后从侧翼反击，争取不对称的复杂局面——黑方追求的不是平局，而是赢棋。攻势凌厉，是攻击型棋手的最爱。' +
        '<br><br><b>核心争点：半开放的 c 线。</b> 黑方用 cxd4 换掉白方 d4 中心兵后，c 线半开放，黑车居高临下。' +
        '<br><br><b>兵结构（非对称）：</b> 白方中心兵在 e4，黑方后翼兵在 d6——这是西西里最本质的特征，双方在棋盘不同区域作战。',
      en: '<b>Why the Sicilian?</b> The most popular response to 1.e4. Black yields the center then counterattacks from the flank, seeking asymmetry and complex play—Black plays to win, not draw. Sharp and favored by attacking players.' +
        '<br><br><b>Key battle: the half-open c-file.</b> After cxd4, Black\'s rook dominates the half-open c-file.' +
        '<br><br><b>Pawn structure (asymmetric):</b> White\'s center on e4, Black\'s queenside on d6—the essence of the Sicilian. Both sides fight on different parts of the board.'
    },
    moves: [
      { san: 'e4', principle: 'center', comment: { zh: '白方抢占中心。', en: 'White claims the center.' } },
      { san: 'c5', principle: 'structure', comment: { zh: '<b>西西里防御！</b>黑方不从正面争夺 e4，而是攻击 d4 格——目的是在白方走 d4 后用 cxd4 换取中心兵，获得半开放 c 线反击权。', en: '<b>The Sicilian!</b> Black doesn\'t contest e4 directly but attacks d4—planning to trade the c-pawn for White\'s d-pawn to gain the half-open c-file for counterplay.' } },
      { san: 'Nf3', principle: 'develop', comment: { zh: '白方出马，准备 d4 推进中心兵。', en: 'White develops and prepares d4.' } },
      { san: 'd6', principle: 'structure', comment: { zh: '黑方为 c5 兵腾路，同时控制 e5 格，阻止白方 e5 推进。', en: 'Black makes room for the c-pawn and controls e5, preventing White\'s e5 push.' } },
      { san: 'd4', principle: 'center', comment: { zh: '白方推进 d4，建立经典的双兵中心。', en: 'White advances d4, building a classic pawn center.' } },
      { san: 'cxd4', principle: 'structure', comment: { zh: '<b>关键交换！</b>黑方用侧翼兵换中心兵，开始不对称结构——半开放 c 线是黑方反击的命脉。', en: '<b>The key trade!</b> Black swaps a flank pawn for a center pawn, creating asymmetry—the half-open c-file is Black\'s lifeline.' } },
      { san: 'Nxd4', principle: 'develop', comment: { zh: '白方回吃，马占据中心。', en: 'White recaptures, posting the knight centrally.' } },
      { san: 'Nf6', principle: 'develop', comment: { zh: '黑方出马攻击 e4 兵，进一步发展。', en: 'Black develops and attacks the e4 pawn.' } },
      { san: 'Nc3', principle: 'develop', comment: { zh: '白方保 e4，进入"开放西西里"——双方都有机会的尖锐局面。', en: 'White defends e4. The "Open Sicilian"—sharp and double-edged.' } }
    ],
    variations: [
      {
        name: '龙式变着', nameEn: 'Dragon Variation',
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6'],
        style: { zh: '王翼堡垒型，攻防激烈', en: 'Kingside fianchetto, fierce mutual attacks' },
        note: { zh: '黑方王翼兵阵 g6+Bg7 形似龙脊。著名的"龙式对攻"——白方后翼攻王，黑方王翼反扑。', en: 'Black\'s g6+Bg7 structure resembles a dragon\'s spine. The famous "Dragon duel"—White attacks the queenside, Black counterattacks the kingside.' }
      },
      {
        name: '纳伊多夫变着', nameEn: 'Najdorf Variation',
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
        style: { zh: '现代主流，灵活多变', en: 'Modern main line, flexible' },
        note: { zh: '现代最主流的西西里。a6 准备 b5 后翼扩张，灵活多变。卡斯帕洛夫、费舍尔的招牌。', en: 'The most modern main-line Sicilian. a6 prepares b5 queenside expansion—flexible and rich. A signature of Kasparov and Fischer.' }
      }
    ],
    middlegame: {
      whitePlan: {
        zh: '<b>白方中局计划：</b><br>① <b>王翼进攻：</b> 走 g4/g5 配合 Qd2-0-0-0 长易位后冲王翼（龙式经典攻法）。<br>② <b>利用 d5 格：</b> 黑方 d6 兵让出 d5，白方伺机 Nd5 或 e5 突破。<br>③ <b>开放 c 线争夺：</b> 在 c 线布车压制黑方反击。',
        en: '<b>White\'s middlegame plan:</b><br>① <b>Kingside attack:</b> g4/g5 with Qd2-0-0-0 long castling then kingside storm (classic Dragon attack).<br>② <b>Exploit d5:</b> Black\'s d6 pawn vacates d5—White eyes Nd5 or e5 breaks.<br>③ <b>Contest the c-file:</b> Post rooks to suppress Black\'s counterplay.'
      },
      blackPlan: {
        zh: '<b>黑方中局计划：</b><br>① <b>半开放 c 线反击：</b> 车到 c8，配合后翼 b5 兵扩张。<br>② <b>争夺 d5 格：</b> d5 是西西里的战略核心，谁占 d5 谁主动。<br>③ <b>龙象（g7）远程支援：</b> g7 象沿长斜线支援后翼。',
        en: '<b>Black\'s middlegame plan:</b><br>① <b>Counterattack via the c-file:</b> Rook to c8 with b5 queenside expansion.<br>② <b>Contest d5:</b> The strategic core of the Sicilian— whoever controls d5 has the initiative.<br>③ <b>Dragon bishop (g7):</b> The g7 bishop supports the queenside along the long diagonal.'
      },
      keySquares: ['d5', 'c6', 'c8', 'e6'],
      keySquaresNote: { zh: 'd5 是双方争夺的战略核心；c6/c8 是黑方半开放线据点；e6 是黑方防守要点。', en: 'd5 is the strategic core both sides contest; c6/c8 are Black\'s outposts on the half-open file; e6 is a key defensive square.' }
    },
    traps: [
      {
        name: '西西里 d5 突破',
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/3nP3/2N5/PPP2PPP/R1BQKBNR b KQkq - 0 4',
        trapLine: ['d5'],
        victim: 'w',
        lesson: {
          zh: '<b>黑方 d5 突破！</b> 在开放西西里中，黑方常在适当时机走 d5 打开中心，解放被压制的出子。这步棋同时攻击白方 e4 马和中心结构。<b>教训：</b> d5 是西西里黑方的战略核心，白方若过度追求王翼进攻而忽视 d5，会失去中心控制。',
          en: '<b>Black\'s d5 break!</b> In the Open Sicilian, Black often strikes with d5 at the right moment to open the center and liberate development. It simultaneously attacks the e4 knight and central structure. <b>Lesson:</b> d5 is Black\'s strategic core in the Sicilian—White\'s over-eagerness for a kingside attack while ignoring d5 loses central control.'
        }
      },
      {
        name: '西西里王翼弃子陷阱',
        fen: 'rnbqkbnr/pp2pppp/8/2pp4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3',
        trapLine: ['exd5', 'Qxd5'],
        victim: 'b',
        lesson: {
          zh: '<b>中心交换的时机陷阱。</b> 白方过早 exd5 让黑方 Qxd5 快速出后，黑方获得先手。<b>教训：</b> 西西里中，中心交换的时机至关重要——白方应先用 Nc3 控制 d5 再考虑交换，避免让黑方后过早活跃。',
          en: '<b>The timing trap of central exchanges.</b> White\'s premature exd5 allows Black\'s Qxd5, activating the queen with tempo. <b>Lesson:</b> In the Sicilian, the timing of central exchanges is crucial—White should play Nc3 to control d5 before exchanging, avoiding early queen activity for Black.'
        }
      }
    ],
    masterGames: [
      {
        white: '教学示范局（白方）', black: '教学示范局（黑方）', year: 2024, event: '开放西西里主线',
        source: '教学示范局，着法经引擎校验。展示开放西西里的典型发展：白方建立 d4 中心，黑方换取半开放 c 线反击权。这是西西里最主流的对抗形态。',
        moves: ['e4','c5','Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6'],
        notes: [
          { at: 5, text: { zh: '① 3.d4 —— 白方建立中心。这是开放西西里的开端。', en: '① 3.d4 — White builds the center. The start of the Open Sicilian.' } },
          { at: 7, text: { zh: '② 4...Nf6 —— 黑方出马攻击 e4，这是西西里的核心反击思路。', en: '② 4...Nf6 — Black develops and attacks e4, the core counterattacking idea.' } },
          { at: 10, text: { zh: '③ 6...a6 —— 纳伊多夫变着！a6 准备 b5 后翼扩张，是现代西西里最主流的走法。', en: '③ 6...a6 — The Najdorf! a6 prepares b5 queenside expansion, the most modern main-line Sicilian.' } }
        ]
      }
    ],
    quiz: [
      {
        question: { zh: '西西里防御中，黑方为什么用 c5 攻击 d4 而不是直接 e5 争夺中心？', en: 'In the Sicilian, why does Black attack d4 with c5 rather than contesting the center directly with e5?' },
        options: [
          { text: { zh: '为了制造不对称结构，争取赢棋机会而非平局', en: 'To create an asymmetric structure, seeking winning chances rather than a draw' }, correct: true, explain: { zh: '正确！对称的 e5 会导致平局倾向的局面；c5 制造非对称，黑方获得半开放 c 线反击权——西西里是"为赢而战"的开局。', en: 'Correct! Symmetric e5 leads to drawish positions; c5 creates asymmetry and Black gets the half-open c-file for counterplay—the Sicilian is a "play to win" opening.' } },
          { text: { zh: '因为 e5 不合法', en: 'Because e5 is illegal' }, correct: false, explain: { zh: '不对。1...e5 完全合法（双王兵开局）。选 c5 是战略选择，不是合法性限制。', en: 'No. 1...e5 is perfectly legal (double king pawn). Choosing c5 is a strategic choice, not a legality issue.' } },
          { text: { zh: '因为 c5 能立即赢取 e4 兵', en: 'Because c5 immediately wins the e4 pawn' }, correct: false, explain: { zh: '不对。c5 不攻击 e4（c5 攻击的是 d4 和 b4）。黑方并未立即得兵。', en: 'No. c5 doesn\'t attack e4 (it attacks d4 and b4). Black doesn\'t win a pawn immediately.' } }
        ]
      }
    ]
  },

  // ============================================================
  // 4. 法兰西防御
  // ============================================================
  {
    id: 'french',
    eco: 'C00',
    name: '法兰西防御',
    nameEn: 'French Defense',
    strategy: {
      zh: '<b>为什么选法兰西防御？</b> 黑方用 d5 直接挑战 e4，形成封闭-半封闭局面。黑方在后翼反击，白方在王翼进攻——局面类型分明，适合喜欢战略规划的棋手。' +
        '<br><br><b>核心争点：白方 e5 推进 vs 黑方 c5 反击。</b> 白方走 e5 封锁局面，黑方用 c5 攻击 d4。' +
        '<br><br><b>兵结构：</b> 白方 e5 兵是前哨，黑方 c5/d5 形成后翼兵链。黑方 c8 象常被自己的 e6 兵困住——这是法兰西的"阿喀琉斯之踵"。',
      en: '<b>Why the French?</b> Black challenges e4 directly with d5, leading to closed/semi-closed positions. Black counterattacks on the queenside, White attacks the kingside—strategic and structured.' +
        '<br><br><b>Key battle: White\'s e5 push vs Black\'s c5 counter.</b> White locks with e5; Black attacks d4 with c5.' +
        '<br><br><b>Pawn structure:</b> White\'s e5 pawn is an outpost; Black\'s c5/d5 form a queenside chain. Black\'s c8 bishop is often trapped by its own e6 pawn—the French\'s "Achilles\' heel."'
    },
    moves: [
      { san: 'e4', principle: 'center', comment: { zh: '白方抢占中心。', en: 'White claims the center.' } },
      { san: 'e6', principle: 'structure', comment: { zh: '<b>法兰西防御！</b>黑方为 d5 腾路，准备下一回合直接挑战 e4。稳健而灵活，但 e6 会挡住 c8 象。', en: '<b>The French!</b> Black clears the path for d5 to challenge e4 next. Solid yet flexible, but e6 blocks the c8 bishop.' } },
      { san: 'd4', principle: 'center', comment: { zh: '白方建立第二个中心兵。', en: 'White builds a second center pawn.' } },
      { san: 'd5', principle: 'structure', comment: { zh: '黑方按计划冲击 e4，中心兵相撞。', en: 'Black strikes at e4 as planned—central pawns clash.' } },
      { san: 'Nc3', principle: 'develop', comment: { zh: '白方出马保 e4，标准应对。', en: 'White develops the knight to defend e4—the standard reply.' } },
      { san: 'Bb4', principle: 'develop', comment: { zh: '<b>皮尔坎/尼姆佐维奇变着。</b>黑象钉住 c3 马，威胁赢取 e4 兵。', en: '<b>Pilkan/Nimzowitsch Variation.</b> Black pins the c3 knight, threatening to win e4.' } },
      { san: 'e5', principle: 'structure', comment: { zh: '白方推进 e5 驱赶黑方王翼马，封堵局面——这是法兰西的典型白方计划。', en: 'White advances e5 to lock the position and displace Black\'s kingside pieces—a typical French plan for White.' } }
    ],
    variations: [
      {
        name: '推进变着', nameEn: 'Advance Variation',
        moves: ['e4', 'e6', 'd4', 'd5', 'e5'],
        style: { zh: '白方锁中心，战略对抗', en: 'White locks the center, strategic battle' },
        note: { zh: '白方直接 e5 封锁，黑方针对 d4 弱点反击。经典战略对抗，黑方 c5 是关键反击点。', en: 'White locks with e5; Black targets the d4 pawn. A classic strategic battle—Black\'s c5 is the key counter.'
        }
      },
      {
        name: '交换变着', nameEn: 'Exchange Variation',
        moves: ['e4', 'e6', 'd4', 'd5', 'exd5', 'exd5'],
        style: { zh: '简化平稳型', en: 'Simplified, calm' },
        note: { zh: '白方简化局面，避免法兰西的复杂战略。局面平稳，对称兵结构。', en: 'White simplifies to avoid French complications—a calm, symmetric structure.' }
      }
    ],
    middlegame: {
      whitePlan: {
        zh: '<b>白方中局计划：</b><br>① <b>王翼进攻：</b> 利用 e5 前哨，走 f4/f5 配合 Ne2-g3 攻王。<br>② <b>压制黑方 c8 象：</b> 黑象被 e6 困住，白方保持中心封锁让它长期被动。<br>③ <b>保护 d4 弱点：</b> d4 是黑方反击目标，需用 c3 支撑。',
        en: '<b>White\'s middlegame plan:</b><br>① <b>Kingside attack:</b> Use the e5 outpost, play f4/f5 with Ne2-g3 to attack the king.<br>② <b>Suppress the c8 bishop:</b> The bishop is trapped by e6; keep the center locked to keep it passive.<br>③ <b>Defend d4:</b> d4 is Black\'s target—support it with c3.'
      },
      blackPlan: {
        zh: '<b>黑方中局计划：</b><br>① <b>后翼反击：</b> c5 + Qc7/Nc6 攻击 d4，这是法兰西黑方的生命线。<br>② <b>解放 c8 象：</b> 走 ...b6 或 ...Ba6 换象，或伺机 ...f6 突破中心解放象。<br>③ <b>争夺 e5/d4：</b> 用马和兵交换削弱白方前哨。',
        en: '<b>Black\'s middlegame plan:</b><br>① <b>Queenside counter:</b> c5 + Qc7/Nc6 against d4—Black\'s lifeline in the French.<br>② <b>Liberate the c8 bishop:</b> Play ...b6 or ...Ba6 to trade it, or break with ...f6 to free it.<br>③ <b>Contest e5/d4:</b> Use knights and pawns to erode White\'s outposts.'
      },
      keySquares: ['d4', 'e5', 'c5', 'c8'],
      keySquaresNote: { zh: 'd4 是白方弱点/黑方目标；e5 是白方前哨；c5 是黑方反击点；c8 象是黑方难题。', en: 'd4 is White\'s weakness/Black\'s target; e5 is White\'s outpost; c5 is Black\'s counter; the c8 bishop is Black\'s problem.' }
    },
    traps: [
      {
        name: '法兰西象陷阱',
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
        trapLine: ['f5'],
        victim: 'w',
        lesson: {
          zh: '<b>黑方走 f5 威胁反击中心。</b> 在法兰西防御中，黑方常在适当时机走 f5 打开 f 线反击白方 e5 前哨。若白方处理不当，会失去中心控制。<b>教训：</b> 法兰西不是单纯防御，黑方的 c5 和 f5 反击是核心——白方需在保中心和攻王翼之间找平衡。',
          en: '<b>Black plays f5 to counterattack the center.</b> In the French, Black often strikes with f5 at the right moment to open the f-file against White\'s e5 outpost. Mishandled, White loses central control. <b>Lesson:</b> The French isn\'t purely defensive—Black\'s c5 and f5 counters are core; White must balance center defense with kingside attack.'
        }
      }
    ],
    masterGames: [
      {
        white: '教学示范局（白方）', black: '教学示范局（黑方）', year: 2024, event: '推进变着主线',
        source: '教学示范局，着法经引擎校验。展示法兰西推进变着的典型发展：白方 e5 封锁中心，黑方用 c5 攻击 d4 弱点。',
        moves: ['e4','e6','d4','d5','e5','c5','c3','Nc6'],
        notes: [
          { at: 5, text: { zh: '① 3.e5 —— 白方封锁中心！这是推进变着的标志，形成封闭局面。', en: '① 3.e5 — White locks the center! The signature of the Advance Variation, creating a closed position.' } },
          { at: 6, text: { zh: '② 3...c5 —— 黑方立即反击 d4，这是法兰西黑方的生命线。', en: '② 3...c5 — Black immediately strikes at d4, the lifeline of the French for Black.' } },
          { at: 8, text: { zh: '③ 4.c3 + 4...Nc6 —— 白方加固 d4，黑方持续施压。典型战略对抗成型。', en: '③ 4.c3 + 4...Nc6 — White reinforces d4, Black keeps pressuring. A classic strategic battle takes shape.' } }
        ]
      }
    ],
    quiz: [
      {
        question: { zh: '法兰西防御中，黑方 c8 象为什么常被称为"问题象"？', en: 'In the French, why is Black\'s c8 bishop often called the "problem bishop"?' },
        options: [
          { text: { zh: '因为它被自己的 e6 兵挡住，长期难以出动', en: 'It\'s blocked by its own e6 pawn and hard to develop' }, correct: true, explain: { zh: '正确！e6 兵挡在 c8 象的前面，象难以出动。这是法兰西黑方最大的战略难题——解放 c8 象是黑方中局的核心任务。', en: 'Correct! The e6 pawn blocks the c8 bishop, making it hard to develop. This is Black\'s biggest strategic problem in the French—liberating the bishop is a core middlegame task.' } },
          { text: { zh: '因为它太弱，价值低', en: 'Because it\'s weak and low-value' }, correct: false, explain: { zh: '不对。象本身价值正常，问题是出不来（被 e6 挡），不是它弱。', en: 'No. The bishop\'s value is normal; the issue is it can\'t get out (blocked by e6), not that it\'s weak.' } },
          { text: { zh: '因为白方会立即吃掉它', en: 'Because White immediately captures it' }, correct: false, explain: { zh: '不对。白方不会立即吃象，问题是象被自己的兵困住出不来。', en: 'No. White doesn\'t immediately win it; the problem is it\'s trapped by its own pawns.' } }
        ]
      }
    ]
  },

  // ============================================================
  // 5. 后翼弃兵
  // ============================================================
  {
    id: 'queens_gambit',
    eco: 'D06',
    name: '后翼弃兵',
    nameEn: "Queen's Gambit",
    strategy: {
      zh: '<b>为什么选后翼弃兵？</b> 封闭性开局之王。白方"弃"c4 兵换取中心 d5，建立强大的兵中心。注意：所谓"弃兵"通常只是暂时的，黑方很难真正保住 c4 兵。局面稳健、战略深邃。' +
        '<br><br><b>核心争点：中心 d5 格。</b> 白方用 c4 诱使 dxc4，从而 e4 建立中心。黑方若不收（QGD），则保 d5 拼局面。' +
        '<br><br><b>兵结构：</b> 白方 d4+e3 兵链，黑方 d5+e6 兵链，对称而稳固。',
      en: '<b>Why the Queen\'s Gambit?</b> The king of closed openings. White "gambits" the c4 pawn to seize central d5. Note: the "gambit" is often temporary—Black rarely holds c4. Solid and strategically deep.' +
        '<br><br><b>Key battle: the central d5 square.</b> White offers c4 to induce dxc4 then play e4. If Black declines (QGD), both hold d5 and play for position.' +
        '<br><br><b>Pawn structure:</b> White\'s d4+e3 chain, Black\'s d5+e6 chain—symmetric and solid.'
    },
    moves: [
      { san: 'd4', principle: 'center', comment: { zh: '后前兵开局，控制中心，打开象线。', en: 'Queen pawn opening—controls the center and opens bishop lines.' } },
      { san: 'd5', principle: 'center', comment: { zh: '黑方对称应对，争夺中心。', en: 'Black mirrors, contesting the center.' } },
      { san: 'c4', principle: 'structure', comment: { zh: '<b>后翼弃兵！</b>白方用 c4 兵诱使黑方 dxc4，从而白方 e4 推进建立中心优势。这是"假弃兵"——黑方很难真正保住 c4。', en: '<b>The Queen\'s Gambit!</b> White offers the c4 pawn to induce dxc4 then play e4 for a strong center. A "sham gambit"—Black rarely holds c4.' } },
      { san: 'e6', principle: 'structure', comment: { zh: '<b>"拒绝后翼弃兵"的稳健应法。</b>黑方保 d5 兵，为象腾路。', en: '<b>The solid QGD reply.</b> Black holds d5 and opens the bishop\'s diagonal.' } },
      { san: 'Nc3', principle: 'develop', comment: { zh: '白方出马再保 d4/e5 中心。', en: 'White develops the knight, reinforcing the d4/e5 center.' } },
      { san: 'Nf6', principle: 'develop', comment: { zh: '黑方出马攻击 e4 格，发展王翼。', en: 'Black develops and pressures e4.' } },
      { san: 'Bg5', principle: 'develop', comment: { zh: '<b>白方出象到 g5 钉住黑方 f6 马</b>——这是后翼弃兵的经典发展着法，威胁 Bxf6 损坏黑方兵结构。', en: '<b>White develops and pins the f6 knight</b>—a classical QGD move, threatening Bxf6 to damage Black\'s pawn structure.' } }
    ],
    variations: [
      {
        name: '接受后翼弃兵', nameEn: "Queen's Gambit Accepted",
        moves: ['d4', 'd5', 'c4', 'dxc4'],
        style: { zh: '黑方简化中心，用出子补偿', en: 'Black simplifies, compensates with development' },
        note: { zh: '黑方吃兵简化中心，用出子速度补偿。白方通常走 e3/e4 重建中心。', en: 'Black captures to simplify, compensating with rapid development. White usually plays e3/e4 to rebuild the center.' }
      },
      {
        name: '斯拉夫防御', nameEn: 'Slav Defense',
        moves: ['d4', 'd5', 'c4', 'c6'],
        style: { zh: '保住象的活动空间', en: 'Keeps the bishop\'s diagonal open' },
        note: { zh: '黑方用 c6 支撑 d5 而非用 e6，保住 c8 象的活动空间。极其坚固。', en: 'Black supports d5 with c6 (not e6), keeping the c8 bishop\'s diagonal open. Extremely solid.' }
      }
    ],
    middlegame: {
      whitePlan: {
        zh: '<b>白方中局计划：</b><br>① <b>中心 e4 突破：</b> 走 e3-e4 建立大中心，打开象和后的线路。<br>② <b>利用 c 线：</b> 若黑方走 ...dxc4，半开放 c 线让白车介入。<br>③ <b>卡尔斯巴德阵型：</b> 在后翼走 b4-b5 扩张，缓慢压制黑方。',
        en: '<b>White\'s middlegame plan:</b><br>① <b>e4 center break:</b> Play e3-e4 for a big center, opening lines.<br>② <b>Use the c-file:</b> If Black plays ...dxc4, the half-open c-file lets White\'s rook in.<br>③ <b>Carlsbad structure:</b> Queenside b4-b5 expansion to slowly squeeze Black.'
      },
      blackPlan: {
        zh: '<b>黑方中局计划：</b><br>① <b>争夺 e4：</b> 用 ...c5 或 ...Ne4 反击白方中心。<br>② <b>解放 c8 象：</b> 走 ...b6 或 ...Bd7 出动被困的 c8 象。<br>③ <b>反压力：</b> 在后翼走 ...c5 或王翼 ...e5 突破。',
        en: '<b>Black\'s middlegame plan:</b><br>① <b>Contest e4:</b> Strike back with ...c5 or ...Ne4.<br>② <b>Liberate the c8 bishop:</b> Play ...b6 or ...Bd7 to develop the trapped bishop.<br>③ <b>Counter-pressure:</b> Break with ...c5 (queenside) or ...e5 (kingside).'
      },
      keySquares: ['e4', 'c5', 'd5', 'c8'],
      keySquaresNote: { zh: 'e4 是白方突破点；c5 是黑方反击点；d5 是中心支撑；c8 象需解放。', en: 'e4 is White\'s break; c5 is Black\'s counter; d5 is central support; the c8 bishop needs liberation.' }
    },
    traps: [
      {
        name: '后翼弃兵 e5 突破陷阱',
        fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2',
        trapLine: ['e5'],
        victim: 'w',
        lesson: {
          zh: '<b>黑方走 e5 反击中心！</b> 面对 2.c4，黑方除了走 e6（QGD）或 dxc4（QGA），也可走 e5（阿拉宾反弃兵），从中心反击。<b>教训：</b> 后翼弃兵并非白方单向施压，黑方有多种中心反击手段，白方不可掉以轻心。',
          en: '<b>Black plays e5 to counterattack the center!</b> Against 2.c4, besides e6 (QGD) or dxc4 (QGA), Black can play e5 (Albin Countergambit) to strike from the center. <b>Lesson:</b> The Queen\'s Gambit isn\'t one-way pressure—Black has multiple central counters; White must stay alert.'
        }
      }
    ],
    masterGames: [
      {
        white: '教学示范局（白方）', black: '教学示范局（黑方）', year: 2024, event: 'QGD 主线',
        source: '教学示范局，着法经引擎校验。展示拒绝后翼弃兵（QGD）的典型发展：黑方保 d5 兵，双方对称发展，进入战略对抗。',
        moves: ['d4','d5','c4','e6','Nc3','Nf6','Bg5','Be7'],
        notes: [
          { at: 4, text: { zh: '① 2...e6 —— 拒绝弃兵，保 d5 兵。这是 QGD 的稳健选择。', en: '① 2...e6 — Declining the gambit, holding d5. The solid QGD choice.' } },
          { at: 7, text: { zh: '② 4.Bg5 —— 白象钉住 f6 马，威胁 Bxf6 损坏黑方兵结构。经典发展着法。', en: '② 4.Bg5 — The bishop pins the f6 knight, threatening Bxf6 to damage Black\'s pawns. A classic developing move.' } }
        ]
      }
    ],
    quiz: [
      {
        question: { zh: '后翼弃兵被称为"假弃兵"，为什么？', en: 'The Queen\'s Gambit is called a "sham gambit"—why?' },
        options: [
          { text: { zh: '因为黑方很难真正保住 c4 兵，白方迟早会赢回', en: 'Black can rarely hold the c4 pawn—White regains it sooner or later' }, correct: true, explain: { zh: '正确！白方走 c4 后，黑方若 dxc4，白方会很快用 e3/Qa4+ 等赢回兵。所以这不是真弃兵，只是换取中心的手段。', en: 'Correct! After c4, if Black plays dxc4, White quickly regains the pawn with e3/Qa4+. So it\'s not a real sacrifice—just a means to seize the center.' } },
          { text: { zh: '因为 c4 兵不值钱', en: 'Because the c4 pawn is worthless' }, correct: false, explain: { zh: '不对。所有兵价值相同。"假弃兵"是指能赢回，不是不值钱。', en: 'No. All pawns have the same value. "Sham gambit" means it\'s regained, not worthless.' } },
          { text: { zh: '因为白方根本不打算弃兵', en: 'Because White never intends to sacrifice' }, correct: false, explain: { zh: '不对。白方确实临时弃了 c4，但预期赢回。意图是弃，只是结果上能收回。', en: 'No. White does temporarily sacrifice c4 but expects to regain it. The intent is to gambit; the result is recovery.' } }
        ]
      }
    ]
  },

  // ============================================================
  // 6. 王翼弃兵
  // ============================================================
  {
    id: 'kings_gambit',
    eco: 'C30',
    name: '王翼弃兵',
    nameEn: "King's Gambit",
    strategy: {
      zh: '<b>为什么选王翼弃兵？</b> 浪漫主义时代的开局代表。白方弃 f4 兵换取中心 e5 和快速出子，局面极其尖锐。现代大师赛少见，但在历史名局和战术训练中地位崇高。' +
        '<br><br><b>核心争点：f4 兵的得失 vs 中心控制。</b> 白方弃兵换中心，黑方保住 f4 还是反弃？' +
        '<br><br><b>兵结构：</b> 白方走 f4 后王翼空虚，王暴露——这是冒险的代价，也是浪漫主义的魅力。',
      en: '<b>Why the King\'s Gambit?</b> The romantic era\'s signature opening. White sacrifices the f4 pawn for central e5 and rapid development. Sharp and rare in modern master play, but iconic in classic games and tactics training.' +
        '<br><br><b>Key battle: the f4 pawn vs central control.</b> White gambits for the center; Black decides whether to hold f4 or counter-gambit.' +
        '<br><br><b>Pawn structure:</b> After f4, White\'s kingside is hollow and the king exposed—the price of adventure, the charm of romanticism.'
    },
    moves: [
      { san: 'e4', principle: 'center', comment: { zh: '王前兵开局。', en: 'King pawn opening.' } },
      { san: 'e5', principle: 'center', comment: { zh: '黑方对称应对。', en: 'Black mirrors.' } },
      { san: 'f4', principle: 'structure', comment: { zh: '<b>王翼弃兵！</b>白方弃掉 f4 兵，目标是吃回 e5 兵建立 d4-e4 强兵中心，并打开 f 线攻王。浪漫主义棋风的巅峰。', en: '<b>The King\'s Gambit!</b> White sacrifices f4 to recapture e5, build a d4-e4 center, and open the f-file against the king. The peak of romantic chess.' } },
      { san: 'exf4', principle: 'structure', comment: { zh: '<b>接受王翼弃兵。</b>黑方吃兵，暂时让白方占据中心。', en: '<b>Accepted.</b> Black takes the pawn, temporarily conceding the center.' } },
      { san: 'Nf3', principle: 'develop', comment: { zh: '白方出马攻击 f4 兵（试图赢回），同时为王翼易位做准备。', en: 'White develops the knight attacking f4 (to regain it) and prepares kingside castling.' } },
      { san: 'g5', principle: 'structure', comment: { zh: '<b>现代防御：</b>黑方用 g5 兵死保 f4 兵，局面极度尖锐复杂。', en: '<b>Modern defense:</b> Black holds f4 with g5. Extremely sharp and complex.' } }
    ],
    variations: [
      {
        name: '王翼弃兵拒绝', nameEn: "King's Gambit Declined",
        moves: ['e4', 'e5', 'f4', 'Bc5'],
        style: { zh: '黑方不接受，反瞄 f2', en: 'Black declines, instead targeting f2' },
        note: { zh: '黑方不接受弃兵，反而出象瞄准 f2 弱点——这是聪明的拒绝方式。', en: 'Black declines the pawn, instead developing the bishop to target the weak f2—a smart way to refuse.' }
      },
      {
        name: '法尔克比尔反弃兵', nameEn: 'Falkbeer Counter-Gambit',
        moves: ['e4', 'e5', 'f4', 'd5'],
        style: { zh: '黑方反向弃兵，阻止白方理想阵形', en: 'Black counter-gambits, disrupting White\'s ideal setup' },
        note: { zh: '黑方反向弃兵！用 d5 阻止白方 e4-f4 理想阵形，把白方推回防守。', en: 'A counter-gambit! Black plays d5 to disrupt White\'s ideal e4-f4 setup, putting White on the back foot.' }
      }
    ],
    middlegame: {
      whitePlan: {
        zh: '<b>白方中局计划：</b><br>① <b>建立中心：</b> d4+e4 兵链，配合 Nf3/Bc4 控制局面。<br>② <b>利用 f 线：</b> f 线半开放，车到 f1 攻击。<br>③ <b>快速出子攻王：</b> 利用出子优势，在后翼未完成发展前发动王翼攻势。',
        en: '<b>White\'s middlegame plan:</b><br>① <b>Build the center:</b> d4+e4 pawn chain with Nf3/Bc4 for control.<br>② <b>Use the f-file:</b> The half-open f-file—rook to f1 to attack.<br>③ <b>Rapid development for the attack:</b> Use the lead in development to launch a kingside attack before Black develops.'
      },
      blackPlan: {
        zh: '<b>黑方中局计划：</b><br>① <b>利用白王暴露：</b> 白方王翼空虚，黑方后+象瞄准白王（经典 Qh4+）。<br>② <b>巩固 f4 兵：</b> 若保住 f4，可作为前哨攻击 e3/g3。<br>③ <b>简化局面：</b> 交换强子降低白方攻势，转入残局利用多兵。',
        en: '<b>Black\'s middlegame plan:</b><br>① <b>Exploit the exposed king:</b> White\'s kingside is hollow—the queen + bishop aim at the king (classic Qh4+).<br>② <b>Consolidate f4:</b> If holding f4, use it as an outpost to attack e3/g3.<br>③ <b>Simplify:</b> Trade pieces to reduce White\'s attack, reaching an endgame up a pawn.'
      },
      keySquares: ['f4', 'e5', 'f2', 'h4'],
      keySquaresNote: { zh: 'f4 是弃兵的焦点；e5 是白方目标；f2 是白方弱点；h4 是黑后攻王的关键格。', en: 'f4 is the gambit focus; e5 is White\'s target; f2 is White\'s weakness; h4 is the key square for Black\'s queen attack.' }
    },
    traps: [
      {
        name: '王翼弃兵 Qh4+ 陷阱',
        fen: 'rnbqkbnr/pppp1ppp/8/8/2B1pP2/5N2/PPPP2PP/RNBQK2R b KQkq - 1 3',
        trapLine: ['Qh4+', 'Kf1', 'g5'],
        victim: 'w',
        lesson: {
          zh: '<b>黑方 Qh4+ 将军！利用白方王翼空虚。</b> 白方走 f4 弃兵后，王翼暴露。黑方 Qh4+ 逼白王 Kf1 逃命，再 g5 保住 f4 兵。<b>教训：</b> 王翼弃兵的代价就是王翼空虚——白方追求出子和中心补偿时，绝不能忽视王的安全。这是浪漫主义开局的本质风险。',
          en: '<b>Black\'s Qh4+ check! Exploiting White\'s hollow kingside.</b> After f4, White\'s king is exposed. Qh4+ forces Kf1, then g5 secures the f4 pawn. <b>Lesson:</b> The price of the King\'s Gambit is kingside exposure—White must never neglect king safety while chasing development and center. The essential risk of romantic openings.'
        }
      }
    ],
    masterGames: [
      {
        white: '教学示范局（白方）', black: '教学示范局（黑方）', year: 2024, event: '接受王翼弃兵主线',
        source: '教学示范局，着法经引擎校验。展示接受王翼弃兵的典型发展：黑方吃 f4 兵，白方用 Nf3 谋求中心与出子补偿。',
        moves: ['e4','e5','f4','exf4','Nf3','g5'],
        notes: [
          { at: 4, text: { zh: '① 2...exf4 —— 接受弃兵！黑方多吃一兵，暂时让出中心。', en: '① 2...exf4 — Accepted! Black wins a pawn, temporarily conceding the center.' } },
          { at: 5, text: { zh: '② 3.Nf3 —— 白方出马，防止 Qh4+，准备 d4 重建中心和短易位。', en: '② 3.Nf3 — White develops, preventing Qh4+, preparing d4 for the center and short castling.' } },
          { at: 6, text: { zh: '③ 3...g5 —— 黑方用 g5 死保 f4 兵！局面极度尖锐，双方剑拔弩张。', en: '③ 3...g5 — Black holds the f4 pawn with g5! Extremely sharp play with both sides loading their weapons.' } }
        ]
      }
    ],
    quiz: [
      {
        question: { zh: '王翼弃兵中，白方走 f4 弃兵的根本目的是什么？', en: 'In the King\'s Gambit, what is White\'s fundamental purpose in sacrificing with f4?' },
        options: [
          { text: { zh: '换取中心控制（d4-e4）并打开 f 线攻王', en: 'To gain central control (d4-e4) and open the f-file for a king attack' }, correct: true, explain: { zh: '正确！f4 弃兵的回报是：黑方 exf4 后，白方 d4 建立中心；同时 f 线半开放，车可介入攻王。这是浪漫主义的经典思路。', en: 'Correct! The reward for f4: after exf4, White plays d4 for a center; the f-file becomes half-open for the rook to join the attack. Classic romanticism.' } },
          { text: { zh: '为了立即将杀黑王', en: 'To immediately checkmate the black king' }, correct: false, explain: { zh: '不对。f4 不会立即将杀。弃兵换取的是长期中心+出子优势，不是即刻杀王。', en: 'No. f4 doesn\'t lead to immediate mate. The gambit gains long-term center + development, not an instant kill.' } },
          { text: { zh: '因为 f4 兵没用，弃了无所谓', en: 'Because the f4 pawn is useless, sacrificing doesn\'t matter' }, correct: false, explain: { zh: '不对。f4 是真弃兵（不像后翼弃兵能赢回）。白方付出了物质代价换取消极优势。', en: 'No. f4 is a real sacrifice (unlike the Queen\'s Gambit, it\'s often not regained). White pays material for activity.' } }
        ]
      }
    ]
  },

  // ============================================================
  // 7. 卡罗-坎防御
  // ============================================================
  {
    id: 'caro_kann',
    eco: 'B10',
    name: '卡罗-坎防御',
    nameEn: 'Caro-Kann Defense',

    strategy: {
      zh: '<b>为什么走卡罗-坎？</b> 这是最稳健的半开放防御之一。黑方用 c6 支撑 d5 出击中心，再出象到 f5/g4。<br><br><b>核心思想：稳固的兵结构。</b> 与法兰西不同，黑方的轻子（象）不会被自己的兵困住——因为 c6+d5 结构不挡 c8-h3 斜线。<br><br><b>代价：</b> 黑方出子稍慢（c6 走了两次兵），局面偏被动。',
      en: '<b>Why the Caro-Kann?</b> One of the most solid semi-open defenses. Black supports d5 with c6, then develops the light bishop to f5/g4 before castling.<br><br><b>Key idea: solid pawn structure.</b> Unlike the French, the light-squared bishop is not trapped — c6+d5 doesn\'t block the c8-h3 diagonal.<br><br><b>Cost:</b> Slower development (c6 played before d5), position can be passive.'
    },

    moves: [
      { san: 'e4', principle: 'center', comment: { zh: '<b>1.e4 —— 占中心。</b>', en: '<b>1.e4 — Seize the center.</b>' } },
      { san: 'c6', principle: 'structure', comment: { zh: '<b>1...c6 —— 准备 d5。</b> 卡罗坎的标志。先 c6 支撑，下一步 d5 打中心。', en: '<b>1...c6 — Preparing d5.</b> The signature move. Supports d5 in advance.' } },
      { san: 'd4', principle: 'center', comment: { zh: '<b>2.d4 —— 白方占大中心。</b>', en: '<b>2.d4 — White claims the center.</b>' } },
      { san: 'd5', principle: 'center', comment: { zh: '<b>2...d5 —— 对抗中心。</b> 黑方正式挑战 e4 兵。', en: '<b>2...d5 — Challenge the center.</b> Black contests e4.' } },
      { san: 'Nc3', principle: 'develop', comment: { zh: '<b>3.Nc3 —— 出马保 e4。</b> 经典应对。也可走 Nd2 或 e5（进兵变着）。', en: '<b>3.Nc3 — Develop and defend e4.</b> Classical. Nd2 or e5 (Advance) are alternatives.' } },
      { san: 'dxe4', principle: 'structure', comment: { zh: '<b>3...dxe4 —— 交换。</b> 卡罗坎的标准走法，黑方先交换再出子。', en: '<b>3...dxe4 — Exchange.</b> Standard Caro-Kann, trade then develop.' } }
    ],

    variations: [
      {
        name: '进兵变着', nameEn: 'Advance Variation',
        moves: ['e4', 'c6', 'd4', 'd5', 'e5'],
        style: { zh: '空间压制型', en: 'Spatial, crushing' },
        note: { zh: '<b>白方进 e5 压制。</b> 白方获得空间优势，黑方要在 g6 打击。局面封闭，适合局面型棋手。', en: '<b>White advances e5.</b> Space advantage, Black attacks with g6. Closed, positional play.' }
      },
      {
        name: '交换变着', nameEn: 'Exchange Variation',
        moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5'],
        style: { zh: '平稳型', en: 'Solid, equal' },
        note: { zh: '<b>简单交换。</b> 局面均势，黑方兵结构稳固。适合求稳的黑方。', en: '<b>Simple exchange.</b> Equal positions, solid for Black.' }
      }
    ],

    middlegame: {
      whitePlan: { zh: '利用空间优势压制，在王翼或后翼突破。', en: 'Use space advantage, break on kingside or queenside.' },
      blackPlan: { zh: '完成出子，用 c8 象在斜线活跃，伺机在后翼反击。', en: 'Complete development, activate c8 bishop, counter on queenside.' },
      whiteStrength: '空间优势', blackStrength: '兵结构稳固', keySquares: ['e5', 'c5', 'f5']
    },

    traps: [
      {
        name: '卡罗坎盲点陷阱',
        fen: 'rnbqkbnr/pp2pppp/2p5/3p4/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3',
        setup: 'e4 c6 Nf3 d5',
        trapLine: ['exd5', 'cxd5', 'Bb5+', 'Nc6', 'd4', 'e6'],
        victim: 'b',
        lesson: { zh: '黑方要注意 Bb5+ 的牵制，及时 Nc6 防御。', en: 'Black must watch Bb5+ pin, play Nc6 to defend.' }
      }
    ],

    quiz: [
      {
        question: { zh: '卡罗坎防御的核心优势是什么？', en: 'What is the main advantage of the Caro-Kann?' },
        options: [
          { text: { zh: '快速攻击白方王', en: 'Fast attack on white king' }, correct: false, explain: { zh: '不，卡罗坎是稳健型防御，不是攻击型。', en: 'No, Caro-Kann is solid, not aggressive.' } },
          { text: { zh: '象不会被自己的兵困住', en: 'Bishop is not trapped by own pawns' }, correct: true, explain: { zh: '对！与法兰西不同，c6+d5 结构不挡 c8 象的斜线。', en: 'Correct! Unlike French, c6+d5 doesn\'t block the bishop.' } },
          { text: { zh: '能快速将杀白方', en: 'Can quickly checkmate white' }, correct: false, explain: { zh: '不对，卡罗坎是防御型开局。', en: 'No, Caro-Kann is defensive.' } }
        ]
      }
    ]
  },

  // ============================================================
  // 8. 彼得罗夫防御（俄罗斯防御）
  // ============================================================
  {
    id: 'petrov',
    eco: 'C42',
    name: '彼得罗夫防御',
    nameEn: 'Petrov Defense',

    strategy: {
      zh: '<b>为什么走彼得罗夫？</b> 黑方第二步就反击 e4 兵（2...Nf6），而不是被动防守 e5。<br><br><b>核心思想：以攻代守。</b> 与对称的 2...Nc6 不同，Nf6 直接威胁 e4，逼白方应对。如果白方走得不好，黑方甚至能反先。<br><br><b>特点：</b> 局面均势偏枯燥，但极其稳固。擅长防守的棋手喜欢用它。',
      en: '<b>Why the Petrov?</b> Black counterattacks e4 immediately (2...Nf6) instead of passively defending e5.<br><br><b>Key idea: counterattack.</b> Unlike 2...Nc6, Nf6 directly threatens e4, forcing White to respond. With inaccurate play, Black can even seize initiative.<br><br><b>Character:</b> Equal and dry, but extremely solid. Defensive players love it.'
    },

    moves: [
      { san: 'e4', principle: 'center', comment: { zh: '<b>1.e4 —— 占中心。</b>', en: '<b>1.e4 — Center.</b>' } },
      { san: 'e5', principle: 'center', comment: { zh: '<b>1...e5 —— 对称占中心。</b>', en: '<b>1...e5 — Symmetric center.</b>' } },
      { san: 'Nf3', principle: 'develop', comment: { zh: '<b>2.Nf3 —— 攻击 e5。</b>', en: '<b>2.Nf3 — Attack e5.</b>' } },
      { san: 'Nf6', principle: 'develop', comment: { zh: '<b>2...Nf6 —— 反击 e4！</b> 这就是彼得罗夫的精髓——不守 e5，反攻 e4。', en: '<b>2...Nf6 — Counterattack e4!</b> The essence of Petrov — don\'t defend e5, attack e4 instead.' } }
    ],

    variations: [
      {
        name: '主变', nameEn: 'Main Line',
        moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'd4', 'd5', 'Nd3'],
        style: { zh: '均势型', en: 'Equal' },
        note: { zh: '<b>双方交换马。</b> 局面均势，黑方兵结构稍好。', en: '<b>Knights exchanged.</b> Equal, Black has slightly better pawns.' }
      }
    ],

    middlegame: {
      whitePlan: { zh: '利用出子先手施压，在中心或王翼扩大优势。', en: 'Use tempo to pressure, expand in center or kingside.' },
      blackPlan: { zh: '稳固防守，伺机在后翼反击，利用对称结构求和。', en: 'Solid defense, counter on queenside, use symmetry to equalize.' },
      whiteStrength: '出子先手', blackStrength: '对称稳固', keySquares: ['e4', 'e5', 'd5']
    },

    traps: [],
    quiz: [
      {
        question: { zh: '彼得罗夫防御与对称防御(2...Nc6)的根本区别？', en: 'What fundamentally differs Petrov from 2...Nc6?' },
        options: [
          { text: { zh: 'Nf6 反击 e4 而非防守 e5', en: 'Nf6 attacks e4 instead of defending e5' }, correct: true, explain: { zh: '对！以攻代守是彼得罗夫的核心。', en: 'Correct! Counterattack is the core idea.' } },
          { text: { zh: 'Nf6 攻击白方王', en: 'Nf6 attacks white king' }, correct: false, explain: { zh: '不，Nf6 是反击 e4 兵。', en: 'No, Nf6 counterattacks the e4 pawn.' } }
        ]
      }
    ]
  },

  // ============================================================
  // 9. 苏格兰开局
  // ============================================================
  {
    id: 'scotch',
    eco: 'C44',
    name: '苏格兰开局',
    nameEn: 'Scotch Game',

    strategy: {
      zh: '<b>为什么走苏格兰？</b> 白方第三步就交换中心兵（3.d4），快速打开局面。<br><br><b>核心思想：中心交换后快速出子。</b> 与意大利/西班牙不同，白方不保留中心张力，而是直接交换——局面更开放，出子更快。<br><br><b>风格：</b> 适合喜欢开放局面、快速出子的棋手。卡斯帕罗夫曾用它赢过世界冠军赛。',
      en: '<b>Why the Scotch?</b> White exchanges center pawns on move 3 (3.d4), opening the position quickly.<br><br><b>Key idea: rapid development after central exchange.</b> Unlike Italian/Spanish, White releases central tension immediately — more open, faster development.<br><br><b>Style:</b> For players who like open positions. Kasparov used it in World Championship matches.'
    },

    moves: [
      { san: 'e4', principle: 'center', comment: { zh: '<b>1.e4 —— 占中心。</b>', en: '<b>1.e4 — Center.</b>' } },
      { san: 'e5', principle: 'center', comment: { zh: '<b>1...e5 —— 对称。</b>', en: '<b>1...e5 — Symmetric.</b>' } },
      { san: 'Nf3', principle: 'develop', comment: { zh: '<b>2.Nf3 —— 攻 e5。</b>', en: '<b>2.Nf3 — Attack e5.</b>' } },
      { san: 'Nc6', principle: 'develop', comment: { zh: '<b>2...Nc6 —— 保 e5。</b>', en: '<b>2...Nc6 — Defend e5.</b>' } },
      { san: 'd4', principle: 'center', comment: { zh: '<b>3.d4 —— 中心交换！</b> 这就是苏格兰开局。白方主动打开中心。', en: '<b>3.d4 — Central exchange!</b> The Scotch. White opens the center immediately.' } },
      { san: 'exd4', principle: 'structure', comment: { zh: '<b>3...exd4 —— 交换。</b> 标准走法。黑方也可以不换走 3...d6。', en: '<b>3...exd4 — Exchange.</b> Standard. Black can also decline with 3...d6.' } }
    ],

    variations: [
      {
        name: '苏格兰弃兵', nameEn: 'Scotch Gambit',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Bc4'],
        style: { zh: '尖锐进攻型', en: 'Sharp, aggressive' },
        note: { zh: '<b>白方出象不回吃。</b> 弃兵换取出子优势，攻击 f7。适合进攻型棋手。', en: '<b>White develops bishop instead of recapturing.</b> Gambit for development, attacks f7.' }
      }
    ],

    middlegame: {
      whitePlan: { zh: '利用 d 线出子优势，在中心和王翼进攻。', en: 'Use d-file development, attack center and kingside.' },
      blackPlan: { zh: '稳固出子，利用 d4 兵作为反击目标。', en: 'Solid development, target the d4 pawn.' },
      whiteStrength: '出子领先', blackStrength: '多一兵(若接受弃兵)', keySquares: ['d4', 'd5', 'f7']
    },

    traps: [],
    quiz: [
      {
        question: { zh: '苏格兰开局与意大利开局的主要区别？', en: 'Main difference between Scotch and Italian?' },
        options: [
          { text: { zh: '苏格兰第3步就交换中心兵(d4 exd4)', en: 'Scotch exchanges center pawn on move 3' }, correct: true, explain: { zh: '对！意大利保留中心张力(3.Bc4),苏格兰直接交换。', en: 'Correct! Italian keeps tension (Bc4), Scotch exchanges.' } },
          { text: { zh: '苏格兰走后翼', en: 'Scotch plays queenside' }, correct: false, explain: { zh: '不，苏格兰也是王兵开局。', en: 'No, Scotch is also a king pawn opening.' } }
        ]
      }
    ]
  },

  // ============================================================
  // 10. 卡塔兰开局
  // ============================================================
  {
    id: 'catalan',
    eco: 'E00',
    name: '卡塔兰开局',
    nameEn: 'Catalan Opening',

    strategy: {
      zh: '<b>为什么走卡塔兰？</b> 白方走 d4 + c4 + g3，用侧翼出象(g2)控制长斜线。<br><br><b>核心思想：侧翼象 + 中心压力。</b> g2 象瞄准 h1-a8 斜线，配合 c4+d4 给黑方中心施压。这是现代开局理论中最流行的白方体系之一。<br><br><b>风格：</b> 局面型，注重子力协调和长线规划。适合喜欢战略对抗的棋手。',
      en: '<b>Why the Catalan?</b> White plays d4 + c4 + g3, using a fianchettoed bishop (g2) to control the long diagonal.<br><br><b>Key idea: fianchetto + central pressure.</b> The g2 bishop aims at h1-a8, combined with c4+d4 to pressure Black\'s center. One of the most popular White systems in modern theory.<br><br><b>Style:</b> Positional, coordination and long-term planning.'
    },

    moves: [
      { san: 'd4', principle: 'center', comment: { zh: '<b>1.d4 —— 后兵占中心。</b>', en: '<b>1.d4 — Queen pawn center.</b>' } },
      { san: 'Nf6', principle: 'develop', comment: { zh: '<b>1...Nf6 —— 出马控 e4。</b>', en: '<b>1...Nf6 — Develop, control e4.</b>' } },
      { san: 'c4', principle: 'center', comment: { zh: '<b>2.c4 —— 后翼兵冲击。</b>', en: '<b>2.c4 — Queenside advance.</b>' } },
      { san: 'e6', principle: 'structure', comment: { zh: '<b>2...e6 —— 支撑 d5。</b>', en: '<b>2...e6 — Support d5.</b>' } },
      { san: 'g3', principle: 'structure', comment: { zh: '<b>3.g3 —— 卡塔兰的标志！</b> 准备 Bg2 控长斜线。', en: '<b>3.g3 — The Catalan signature!</b> Preparing Bg2 for the long diagonal.' } },
      { san: 'd5', principle: 'center', comment: { zh: '<b>3...d5 —— 打中心。</b> 黑方也可以走 b6（开放卡塔兰）。', en: '<b>3...d5 — Center. Black can also play b6 (Open Catalan).</b>' } }
    ],

    variations: [
      {
        name: '封闭卡塔兰', nameEn: 'Closed Catalan',
        moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'Be7', 'Nf3', 'O-O'],
        style: { zh: '局面型', en: 'Positional' },
        note: { zh: '<b>双方封闭中心。</b> 白方用 g2 象施压，黑方稳固防守。长线战略对抗。', en: '<b>Closed center.</b> White pressures with g2 bishop, Black defends solidly.' }
      },
      {
        name: '开放卡塔兰', nameEn: 'Open Catalan',
        moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'dxc4'],
        style: { zh: '动态型', en: 'Dynamic' },
        note: { zh: '<b>黑方吃 c4。</b> 白方后续力争赢回 c4 兵，同时利用出子优势。', en: '<b>Black takes c4.</b> White fights to regain the pawn while using development lead.' }
      }
    ],

    middlegame: {
      whitePlan: { zh: '利用 g2 象的长斜线压力，在中心或后翼突破。', en: 'Use g2 bishop pressure on the diagonal, break in center or queenside.' },
      blackPlan: { zh: '稳固中心，完成后翼出子，伺机在后翼反击 c4。', en: 'Solid center, complete development, counter on c4.' },
      whiteStrength: '侧翼象长斜线', blackStrength: '中心兵数', keySquares: ['d5', 'c4', 'e4']
    },

    traps: [],
    quiz: [
      {
        question: { zh: '卡塔兰开局的核心武器是什么？', en: 'What is the Catalan\'s key weapon?' },
        options: [
          { text: { zh: '侧翼出的 g2 象控制长斜线', en: 'Fianchettoed g2 bishop on the long diagonal' }, correct: true, explain: { zh: '对！g2 象配合 c4+d4 给黑方巨大压力。', en: 'Correct! g2 bishop combined with c4+d4 pressures Black.' } },
          { text: { zh: '后翼弃兵攻击', en: 'Queenside pawn storm' }, correct: false, explain: { zh: '不，卡塔兰是局面型，不是后翼冲兵。', en: 'No, Catalan is positional, not a pawn storm.' } }
        ]
      }
    ]
  }

];

// ============================================================
// 开局探索辅助（保留，自由探索/局面诊断用）
// ============================================================
var OpeningExplorer = (function () {
  function buildIndex() {
    var index = [];
    OPENINGS.forEach(function (op) {
      index.push({
        openingId: op.id,
        name: op.name,
        nameEn: op.nameEn,
        moves: op.moves.map(function (m) { return m.san; }),
        isMain: true
      });
      (op.variations || []).forEach(function (v) {
        index.push({
          openingId: op.id,
          name: op.name + ' · ' + v.name,
          nameEn: op.nameEn + ' · ' + v.nameEn,
          moves: v.moves,
          isMain: false
        });
      });
    });
    return index;
  }

  var index = buildIndex();

  function lookup(playedSans) {
    var bestMatch = null;
    var bestLen = 0;
    index.forEach(function (entry) {
      var matchLen = 0;
      for (var i = 0; i < entry.moves.length && i < playedSans.length; i++) {
        if (normalize(entry.moves[i]) === normalize(playedSans[i])) {
          matchLen = i + 1;
        } else {
          break;
        }
      }
      if (matchLen > bestLen) {
        bestLen = matchLen;
        bestMatch = entry;
      }
    });

    // 本地 6 大开局库命中(有深度讲解)
    // 关键:必须完整匹配到玩家走的最后一步(bestLen === playedSans.length),
    // 否则只匹配了前缀(如 e4)不算命中,该走 ECO 兜底识别更精确的开局
    if (bestMatch && bestLen === playedSans.length && bestLen > 0) {
      var onTheory = bestLen === playedSans.length && playedSans.length <= bestMatch.moves.length;
      var nextTheory = onTheory && playedSans.length < bestMatch.moves.length
        ? [bestMatch.moves[playedSans.length]]
        : [];
      return {
        matched: true, opening: bestMatch, matchedLength: bestLen,
        onTheory: onTheory, nextTheoryMoves: nextTheory, deviated: !onTheory,
        source: 'deep'  // 深度教学库
      };
    }

    // 本地库未命中 → 用 ECO 数据库兜底识别(3750+ 开局,无讲解但有权威走法)
    if (typeof ECO_OPENINGS !== 'undefined' && playedSans.length > 0) {
      var ecoBest = null, ecoBestLen = 0;
      for (var e = 0; e < ECO_OPENINGS.length; e++) {
        var entry = ECO_OPENINGS[e];
        var ml = 0;
        for (var j = 0; j < entry.moves.length && j < playedSans.length; j++) {
          if (normalize(entry.moves[j]) === normalize(playedSans[j])) {
            ml = j + 1;
          } else {
            break;
          }
        }
        if (ml > ecoBestLen) { ecoBestLen = ml; ecoBest = entry; }
      }
      if (ecoBest && ecoBestLen > 0) {
        var ecoOnTheory = ecoBestLen === playedSans.length;
        var ecoNext = ecoOnTheory && playedSans.length < ecoBest.moves.length
          ? [ecoBest.moves[playedSans.length]] : [];
        return {
          matched: true,
          opening: {
            openingId: ecoBest.eco,
            name: ecoBest.name,         // 英文名(由 ChessZH.opening 翻译)
            nameEn: ecoBest.name,
            moves: ecoBest.moves,
            eco: ecoBest.eco
          },
          matchedLength: ecoBestLen,
          onTheory: ecoOnTheory,
          nextTheoryMoves: ecoNext,
          deviated: !ecoOnTheory,
          source: 'eco'  // ECO 目录库
        };
      }
    }

    return { matched: false, opening: null, nextTheoryMoves: [], deviated: playedSans.length > 0 };
  }

  function normalize(san) {
    return String(san).replace(/[+#!?]/g, '');
  }

  return { lookup: lookup, index: index };
})();
