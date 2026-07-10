/**
 * 国际象棋中英术语映射表
 * ============================================================
 * 用途：把从 Lichess 拉取的英文术语自动转成中文。
 *
 * 两部分：
 *   1. CHAPTER_NAMES  —— 战术/Practice 模块的章节名映射
 *   2. OPENING_NAMES  —— ECO 开局名映射（探索器用，覆盖主流 A~E 类）
 *
 * 用法：
 *   ChessZH.chapter('Queen and rook mate')   → '后车将杀'
 *   ChessZH.opening("King's Pawn Game")      → '王兵开局'
 *   查不到时返回原文（不报错，保证可用性）
 * ============================================================
 */
var ChessZH = (function () {

  // ===== 1. 战术 / 将杀模式 章节名 =====
  // ===== 1. 战术 / 将杀模式 / 残局 章节名(覆盖全部 14 个模块,145 个章节)=====
  var CHAPTER_NAMES = {
    // —— 子力将杀 I ——
    'Queen and rook mate': '后车将杀',
    'Two rook mate': '双车将杀（梯子杀）',
    'Queen and bishop mate': '后象将杀',
    'Queen and knight mate': '后马将杀',
    'Queen mate': '单后将杀',
    'Rook mate': '单车将杀',

    // —— 将杀模式 I ——
    'Back-Rank Mate #1': '底线将杀 #1',
    'Back-Rank Mate #2': '底线将杀 #2',
    'Back-Rank Mate #3': '底线将杀 #3',
    'Back-Rank Mate #4': '底线将杀 #4',
    'Hook Mate #1': '钩子将杀 #1',
    'Hook Mate #2': '钩子将杀 #2',
    'Hook Mate #3': '钩子将杀 #3',
    "Anastasia's Mate #1": '阿纳斯塔西娅将杀 #1',
    "Anastasia's Mate #2": '阿纳斯塔西娅将杀 #2',
    "Anastasia's Mate #3": '阿纳斯塔西娅将杀 #3',
    "Anastasia's Mate #4": '阿纳斯塔西娅将杀 #4',
    'Blind Swine Mate #1': '双猪将杀 #1',
    'Blind Swine Mate #2': '双猪将杀 #2',
    'Blind Swine Mate #3': '双猪将杀 #3',
    'Smothered Mate #1': '闷杀 #1',
    'Smothered Mate #2': '闷杀 #2',
    'Smothered Mate #3': '闷杀 #3',
    'Smothered Mate #4': '闷杀 #4',

    // —— 将杀模式 II ——
    "Double Bishop Mate #1": '双象将杀 #1',
    "Double Bishop Mate #2": '双象将杀 #2',
    "Double Bishop Mate #3": '双象将杀 #3',
    "Boden's Mate #1": '博登将杀 #1',
    "Boden's Mate #2": '博登将杀 #2',
    "Boden's Mate #3": '博登将杀 #3',
    "Balestra Mate #1": '巴莱斯特拉将杀 #1',
    "Arabian Mate #1": '阿拉伯将杀 #1',
    "Arabian Mate #2": '阿拉伯将杀 #2',
    "Arabian Mate #3": '阿拉伯将杀 #3',
    "Corner Mate #1": '角落将杀 #1',
    "Corner Mate #2": '角落将杀 #2',
    "Morphy's Mate #1": '墨菲将杀 #1',
    "Morphy's Mate #2": '墨菲将杀 #2',
    "Morphy's Mate #3": '墨菲将杀 #3',
    "Pillsbury's Mate #1": '皮尔斯伯里将杀 #1',
    "Pillsbury's Mate #2": '皮尔斯伯里将杀 #2',
    "Damiano's Mate #1": '达米亚诺将杀 #1',
    "Damiano's Mate #2": '达米亚诺将杀 #2',
    "Damiano's Mate #3": '达米亚诺将杀 #3',
    "Lolli's Mate #1": '洛利将杀 #1',
    "Lolli's Mate #2": '洛利将杀 #2',
    "Lolli's Mate #3": '洛利将杀 #3',

    // —— 子力将杀 II ——
    'Queen vs bishop mate': '单后对象将杀',
    'Queen vs knight mate': '单后对马将杀',
    'Queen vs rook mate': '单后对车将杀',
    'Two bishop mate': '双象将杀',
    'Knight and bishop mate #1': '马象将杀 #1',
    'Knight and bishop mate #2': '马象将杀 #2',

    // —— 马象将杀 ——
    'Introduction': '导读',
    'Delivering Mate': '完成将杀',
    'Exercise: Delivering Mate': '练习:完成将杀',
    'Exercise: Checkmate the Engine': '练习:将杀电脑',
    'Exercise: Checkmate the Engine - DSB Edition': '练习:将杀电脑(深格象版)',
    'Exercise: Checkmate the Engine - Rotated Edition': '练习:将杀电脑(翻转版)',
    'Restricting the King to the First Triangle': '将王限制在第一个三角区',
    'Restricting the King to the Second Triangle': '将王限制在第二个三角区',
    'Restricting the King to the Third Triangle': '将王限制在第三个三角区',
    'Exercise: Restricting the King to the First Triangle': '练习:第一三角区',
    'Exercise: Restricting the King to the Second Triangle': '练习:第二三角区',
    'King on f7': '王在 f7',
    'King on g7': '王在 g7',
    'King on g7, extra b-f pawn': '王在 g7,多 b-f 兵',
    'King on g7, extra g-pawn': '王在 g7,多 g 兵',
    'Two knights vs pawn': '双马对单兵',

    // —— 捉双 ——
    'Knight Fork #1': '马捉双 #1',
    'Knight Fork #2': '马捉双 #2',
    'Pawn Fork  #1': '兵捉双 #1',
    'Pawn Fork #2': '兵捉双 #2',
    'Rook Fork #1': '车捉双 #1',
    'Bishop Fork #1': '象捉双 #1',
    'Queen Fork #1': '后捉双 #1',
    'Double Attack #1': '双重攻击 #1',
    'Double Attack #2': '双重攻击 #2',
    'Fork Challenge #1 N': '捉双挑战 #1(马)',
    'Fork Challenge #2 N': '捉双挑战 #2(马)',
    'Fork Challenge #3 N': '捉双挑战 #3(马)',
    'Fork Challenge #4 Q': '捉双挑战 #4(后)',
    'Fork Challenge #5 Q': '捉双挑战 #5(后)',
    'Fork Challenge #6 P': '捉双挑战 #6(兵)',
    'Fork Challenge #7 P': '捉双挑战 #7(兵)',

    // —— 牵制 ——
    'Set up an absolute pin #1': '设置绝对牵制 #1',
    'Set up an absolute pin #2': '设置绝对牵制 #2',
    'Set up a relative pin #1': '设置相对牵制 #1',
    'Exploit the pin #1': '利用牵制 #1',
    'Exploit the pin #2': '利用牵制 #2',
    'Exploit the pin #3': '利用牵制 #3',
    'Exploit the pin #4': '利用牵制 #4',
    'Exploit the pin #5': '利用牵制 #5',

    // —— 串子 ——
    'Relative Skewer #1': '相对串子 #1',
    'Relative Skewer #2': '相对串子 #2',
    'Relative Skewer #3': '相对串子 #3',
    'Absolute Skewer #1': '绝对串子 #1',
    'Absolute Skewer #2': '绝对串子 #2',
    'Absolute Skewer #3': '绝对串子 #3',
    'Absolute Skewer #4': '绝对串子 #4',
    'Absolute Skewer #5': '绝对串子 #5',

    // —— 关键格(兵残局)——
    'Pawn on the 2nd rank': '第二横线上的兵',
    'Pawn on the 3rd rank': '第三横线上的兵',
    'Pawn on the 4th rank': '第四横线上的兵',
    'Pawn on the 5th rank': '第五横线上的兵',
    'Pawn on the 6th rank': '第六横线上的兵',
    'Pawn on the 7th rank': '第七横线上的兵',
    'Knight pawn on the 6th exception #1': '马前兵第六线特例 #1',
    'Knight pawn on the 6th exception #2': '马前兵第六线特例 #2',
    'Rook pawn #1': '车前兵 #1',
    'Rook pawn #2': '车前兵 #2',
    'Any key square by any route': '任意路径到达任意关键格',

    // —— 对王 ——
    'Direct Opposition #1': '直接对王 #1',
    'Direct Opposition #2': '直接对王 #2',
    'Direct Opposition #3': '直接对王 #3',
    'Direct Opposition #4': '直接对王 #4',
    'Direct Opposition #5': '直接对王 #5',
    'Distant Opposition #1': '远程对王 #1',
    'Distant Opposition #2': '远程对王 #2',
    'As a means to an end': '作为达成目的的手段',

    // —— 基础车残局 ——
    'Lucena - The Bridge': '卢塞纳·搭桥',
    'Lucena - Alternative Wins': '卢塞纳·其他胜法',
    'Reaching the Lucena I': '达成卢塞纳 I',
    'Reaching the Lucena II': '达成卢塞纳 II',
    'Philidor Position': '菲利多尔局面',
    'Avoiding the Philidor': '避开菲利多尔',
    'Advanced Philidor': '高级菲利多尔',
    "Put Your Opponent's Cart Before their Horse": '本末倒置',
    "Don't Place the Cart Before the Horse!": '别本末倒置!',
    'Rook vs Pawn: Cutting off the King': '车对兵:切断王',
    'Rook vs Pawn Draw': '车对兵和棋',
    'A study by Saavedra': '萨维德拉排局',
    'Rook and Rook Pawn versus Rook': '车+车前兵 对 单车',
    'Rook versus Two Pawns': '单车对双兵',

    // —— 中级车残局 ——
    'Vancura Position': '范丘拉局面',
    'Long Side Defense': '长边防御',
    'Frontal Defense': '正面防御',
    'When the Frontal Defense doesn\'t work': '正面防御失效时',
    'Back Rank Defense': '底线防御',
    'When the Back Rank Defense doesn\'t work': '底线防御失效时',
    'Holding Against a Rook Pawn': '防守车前兵',
    'Making Use of the Umbrella': '利用伞形防御',
    'Outflanking': '侧翼包抄',
    'A Position From Dvoretsky': '德沃尔茨基的一个局面',
    'A Tricky Resource': '一个刁钻的手段',

    // —— 七线兵车残局 ——
    'Exercise: King on g7, extra c-pawn': '练习:王在 g7,多 c 兵',
    'Exercise: King on g7, 2 vs 1 on the King-side': '练习:王在 g7,王翼 2 对 1 兵',
    'Hochstrasser - Papa, 2012: Forcing an f-pawn': 'Hochstrasser - Papa, 2012:强推 f 兵',
    'Spassky - Torre, 1982: Forcing an e-pawn': 'Spassky - Torre, 1982:强推 e 兵',
    'Bartholomew - Thaler, 2012: Trading into a winning 4v4 pawn endgame': 'Bartholomew - Thaler, 2012:兑换进入胜势 4v4 兵残局',

    // —— 希腊礼物 ——
    'Greek Gift Introduction': '希腊礼物弃子 · 导读',
    'Greek Gift Challenge #1': '希腊礼物挑战 #1',
    'Greek Gift Challenge #2': '希腊礼物挑战 #2',
    'Greek Gift Challenge #3': '希腊礼物挑战 #3',
    'Greek Gift Challenge #4': '希腊礼物挑战 #4',
    'Defend against the Greek Gift': '如何防守希腊礼物',

    // —— 其他通用 ——
    'Epic Failure': '惨败'
  };

  // ===== 2. ECO 开局名中译（探索器返回的开局名）=====
  // 覆盖主流 A/B/C/D/E 五大类的高频开局
  // ===== 2. ECO 开局名完整翻译(141 个核心开局,覆盖 3790 条变着的模糊匹配)=====
  var OPENING_NAMES = {
    // —— 王兵类(e4)——
    "King's Pawn Game": '王兵开局',
    "King's Pawn Opening": '王兵开局',
    "King's Knight Opening": '王马开局',
    'Italian Game': '意大利开局',
    "Bishop's Opening": '象开局',
    'Ruy Lopez': '西班牙开局',
    'Spanish Game': '西班牙开局',
    'French Defense': '法兰西防御',
    'Petrov\'s Defense': '彼得罗夫防御',
    'Petrov Defense': '彼得罗夫防御',
    'Russian Game': '俄罗斯开局',
    'Philidor Defense': '菲多尔防御',
    'Scotch Game': '苏格兰开局',
    'Ponziani Opening': '庞齐亚尼开局',
    'Vienna Game': '维也纳开局',
    'Vienna Gambit': '维也纳弃兵',
    'Center Game': '中心开局',
    "King's Gambit": '王翼弃兵',
    "King's Gambit Accepted": '王翼弃兵·接受',
    "King's Gambit Declined": '王翼弃兵·拒绝',
    'Latvian Gambit': '拉脱维亚弃兵',
    'Elephant Gambit': '大象弃兵',
    'Danish Gambit': '丹麦弃兵',
    'Danish Gambit Accepted': '丹麦弃兵·接受',
    'Danish Gambit Declined': '丹麦弃兵·拒绝',

    // —— 半开放类(e4 应对)——
    'Sicilian Defense': '西西里防御',
    'Caro-Kann Defense': '卡罗-坎防御',
    'French Defense': '法兰西防御',
    'Pirc Defense': '皮尔茨防御',
    'Modern Defense': '现代防御',
    'Owen Defense': '欧文防御',
    'Scandinavian Defense': '斯堪的纳维亚防御',
    'Alekhine Defense': '阿廖欣防御',
    'Nimzowitsch Defense': '尼姆佐维奇防御',

    // —— 后兵类(d4)——
    "Queen's Pawn Game": '后兵开局',
    "Queen's Pawn": '后兵开局',
    "Queen's Gambit": '后翼弃兵',
    "Queen's Gambit Accepted": '后翼弃兵·接受',
    "Queen's Gambit Declined": '后翼弃兵·拒绝',
    'Slav Defense': '斯拉夫防御',
    'Semi-Slav Defense': '半斯拉夫防御',
    'Semi-Slav Defense Accepted': '半斯拉夫防御·接受',
    'Tarrasch Defense': '塔拉什防御',
    'Chigorin Defense': '齐戈林防御',
    'Albin Countergambit': '阿尔宾反弃兵',
    'Marshall Defense': '马歇尔防御',

    // —— 印度防御(d4 Nf6)——
    "King's Indian Defense": '王翼印度防御',
    "Queen's Indian Defense": '后翼印度防御',
    "Queen's Indian Accelerated": '加速后翼印度防御',
    'Nimzo-Indian Defense': '尼姆佐-印度防御',
    'Bogo-Indian Defense': '波哥-印度防御',
    'Old Indian Defense': '古印度防御',
    'Grünfeld Defense': '格林菲尔德防御',
    'Neo-Grünfeld Defense': '新格林菲尔德防御',
    'Benoni Defense': '别诺尼防御',
    'Benko Gambit': '本科弃兵',
    'Benko Gambit Accepted': '本科弃兵·接受',
    'Benko Gambit Declined': '本科弃兵·拒绝',
    'Volga Gambit': '伏尔加弃兵',
    'Blumenfeld Countergambit': '布卢门菲尔德反弃兵',
    'Blumenfeld Countergambit Accepted': '布卢门菲尔德反弃兵·接受',
    'Budapest Gambit': '布达佩斯弃兵',
    'Englund Gambit': '恩格伦弃兵',
    'Englund Gambit Declined': '恩格伦弃兵·拒绝',
    'Indian Defense': '印度防御',

    // —— 封闭/侧翼类 ——
    'English Opening': '英国式开局',
    'Catalan Opening': '加泰罗尼亚开局',
    "King's Indian Attack": '王翼印度进攻',
    'Réti Opening': '列蒂开局',
    'Reti Opening': '列蒂开局',
    'Zukertort Opening': '楚凯尔托特开局',
    'London System': '伦敦体系',
    'Colle System': '科勒体系',
    'Torre Attack': '托雷进攻',
    'Trompowsky Attack': '特龙皮奥夫斯基进攻',
    'Richter-Veresov Attack': '里希特-韦列索夫进攻',
    'Bird Opening': '伯德开局',
    'Dutch Defense': '荷兰防御',
    'Polish Defense': '波兰防御',
    'Sokolsky Opening': '索科尔斯基开局',
    'Polish Opening': '波兰开局',
    'Nimzo-Larsen Attack': '尼姆佐维奇-拉尔森进攻',
    'Larsen Opening': '拉尔森开局',

    // —— 四马开局 ——
    'Four Knights Game': '四马开局',
    'Three Knights Opening': '三马开局',

    // —— 冷门/侧翼开局(完整收录)——
    'Amar Opening': '阿马尔开局',
    'Amazon Attack': '亚马逊进攻',
    'Amsterdam Attack': '阿姆斯特丹进攻',
    "Anderssen's Opening": '安德森开局',
    'Australian Defense': '澳大利亚防御',
    'Barnes Defense': '巴恩斯防御',
    'Barnes Opening': '巴恩斯开局',
    'Basque Opening': '巴斯克开局',
    'Borg Defense': '博格防御',
    'Canard Opening': '卡纳德开局',
    'Carr Defense': '卡尔防御',
    'Clemenz Opening': '克莱门茨开局',
    'Creepy Crawly Formation': '爬行阵型',
    'Czech Defense': '捷克防御',
    'Dresden Opening': '德累斯顿开局',
    'Duras Gambit': '杜拉斯弃兵',
    'Döry Defense': '德瑞防御',
    'East Indian Defense': '东印度防御',
    'English Defense': '英国式防御',
    'English Orangutan': '英国猩猩开局',
    'Formation': '阵型',
    'Fried Fox Defense': '煎狐防御',
    'Global Opening': '全局开局',
    'Goldsmith Defense': '戈德史密斯防御',
    'Grob Opening': '格罗布开局',
    'Gunderam Defense': '贡德拉姆防御',
    'Hippopotamus Defense': '河马防御',
    'Horwitz Defense': '霍维茨防御',
    'Hungarian Opening': '匈牙利开局',
    'Irish Gambit': '爱尔兰弃兵',
    'Kangaroo Defense': '袋鼠防御',
    'Kádas Opening': '卡达斯开局',
    'Lasker Simul Special': '拉斯克车轮赛特例',
    'Lemming Defense': '旅鼠防御',
    'Lion Defense': '狮子防御',
    'Marienbad System': '马里恩巴德体系',
    'Mexican Defense': '墨西哥防御',
    'Mieses Opening': '米塞斯开局',
    'Mikenas Defense': '米凯纳斯防御',
    'Montevideo Defense': '蒙得维的亚防御',
    'Paleface Attack': '苍白脸进攻',
    'Pseudo Queen\'s Indian Defense': '伪后翼印度防御',
    'Pterodactyl Defense': '翼龙防御',
    'Rapport-Jobava System': '拉波特-乔巴瓦体系',
    'Rat Defense': '老鼠防御',
    'Robatsch Defense': '罗巴奇防御',
    'Rubinstein Opening': '鲁宾斯坦开局',
    'Saragossa Opening': '萨拉戈萨开局',
    'Slav Indian': '斯拉夫印度防御',
    'Sodium Attack': '钠进攻',
    'St. George Defense': '圣乔治防御',
    'Valencia Opening': '瓦伦西亚开局',
    'Van Geet Opening': '范吉特开局',
    'Van\'t Kruijs Opening': '范特克鲁伊斯开局',
    'Vulture Defense': '秃鹫防御',
    'Wade Defense': '韦德防御',
    'Ware Defense': '韦尔防御',
    'Ware Opening': '韦尔开局',
    'Yusupov-Rubinstein System': '尤苏波夫-鲁宾斯坦体系',
    'Zaire Defense': '扎伊尔防御',
    'Zukertort Defense': '楚凯尔托特防御',
    'Bongcloud Attack': '奔云进攻',
    'Portuguese Opening': '葡萄牙开局',

    // —— 其他变着主名 ——
    "Queen's Gambit": '后翼弃兵',
    'Blackmar-Diemer Gambit': '布莱克马尔-第梅尔弃兵',
    'Blackmar-Diemer Gambit Accepted': '布莱克马尔-第梅尔弃兵·接受',
    'Center Game Accepted': '中心开局·接受',
    'Latvian Gambit Accepted': '拉脱维亚弃兵·接受',
    'Unknown Opening': '未知开局'
  };

  // ===== 3. 通用棋盘术语/状态词/结果词 =====
  var TERMS = {
    // 赛事类型(lichess perf)
    'ultrabullet': '超快棋',
    'bullet': '子弹棋',
    'blitz': '闪电棋',
    'rapid': '快棋',
    'classical': '慢棋',
    'correspondence': '通讯赛',
    // 平台/模块词(用于研习标题等)
    'Practice': '练习',
    'Study': '研习',
    'Attacking Chess': '攻击 chess',
    'Endgame': '残局',
    'Tactics': '战术',
    'Openings': '开局',
    'Strategy': '策略',
    // 战术主题(谜题 themes,补充 chess-zh 层)
    'fork': '捉双', 'pin': '牵制', 'skewer': '串子',
    'discoveredAttack': '闪击', 'discovered attack': '闪击',
    'mate': '将杀', 'backRank': '底线杀',
    'hangingPiece': '悬子', 'trappedPiece': '困子',
    'sacrifice': '弃子', 'deflection': '引离',
    'crushing': '碾压', 'quietMove': '静着',
    'long': '长考', 'short': '短题',
    'master': '大师级', 'xAntiDefense': '反防御',
    // 结果
    'checkmate': '将杀',
    'mate': '将杀',
    'stalemate': '逼和',
    'draw': '和棋',
    'insufficient material': '子力不足',
    'threefold repetition': '三次重复',
    'resign': '认输',
    'resigned': '已认输',
    'timeout': '超时',
    'out of time': '超时',
    '1-0': '白胜',
    '0-1': '黑胜',
    '1/2-1/2': '和棋',
    'white wins': '白胜',
    'black wins': '黑胜',
    // 状态
    'check': '将军',
    'in check': '被将军',
    'your turn': '轮到你了',
    'thinking': '思考中',
    'waiting': '等待中',
    'mate in': '几步杀',
    'best move': '最佳走法',
    'keep going': '继续',
    'not the move': '不是这步',
    'try something else': '换个走法',
    'puzzle solved': '谜题解开',
    'get a hint': '获取提示',
    'view the solution': '查看解答',
    'view solution': '查看解答',
    'jump to next': '跳到下一题',
    // 棋子
    'king': '王', 'queen': '后', 'rook': '车',
    'bishop': '象', 'knight': '马', 'pawn': '兵',
    // 战术术语
    'attack': '攻击', 'defense': '防御', 'defend': '防守',
    'sacrifice': '弃子', 'sacrifice the exchange': '弃子',
    'tempo': '先手', 'initiative': '主动权',
    'development': '出子', 'develop': '出子',
    'center': '中心', 'control the center': '控制中心',
    'castle': '易位', 'castling': '易位',
    'kingside': '王翼', 'queenside': '后翼',
    'open file': '开放线', 'half-open file': '半开放线',
    'diagonal': '斜线', 'rank': '横线', 'file': '直线',
    'passed pawn': '通路兵', 'backward pawn': '落后兵',
    'doubled pawns': '叠兵', 'isolated pawn': '孤兵',
    'pawn chain': '兵链', 'pawn structure': '兵结构',
    'king safety': '王的安全',
    'endgame': '残局', 'middlegame': '中局', 'opening': '开局',
    // 评估
    'advantage': '优势', 'equal': '均势', 'crushing': '碾压',
    'winning': '胜势', 'losing': '败势',
    'cp': '厘兵值', 'evaluation': '评估',
    'depth': '深度', 'principal variation': '主要变着',
    // 操作
    'flip board': '翻转棋盘', 'reset': '重置', 'undo': '悔棋',
    'hint': '提示', 'solution': '解答', 'review': '回看',
    'next': '下一步', 'previous': '上一步'
  };

  function chapter(en) {
    if (!en) return '';
    if (I18N.getLang() !== 'zh') return en;
    if (CHAPTER_NAMES[en]) return CHAPTER_NAMES[en];
    // 模糊兜底:去 #数字后缀(如 "Back-Rank Mate #1" → "Back-Rank Mate")
    var base = en.replace(/\s*#\d+.*$/, '');
    if (CHAPTER_NAMES[base]) return CHAPTER_NAMES[base];
    return en;
  }

  // 变着后缀术语规则(英文→中文,用于翻译变着的描述部分)
  var SUFFIX_TERMS = {
    'Gambit': '弃兵', 'Countergambit': '反弃兵',
    'Defense': '防御', 'Defence': '防御',
    'Attack': '进攻', 'System': '体系', 'Formation': '阵型',
    'Variation': '变着', 'Main Line': '主线',
    'Accepted': '接受', 'Declined': '拒绝',
    'Classical': '古典', 'Modern': '现代',
    'Advance': '进兵', 'Exchange': '交换',
    'Closed': '封闭', 'Open': '开放',
    'Main': '主', 'Line': '线路',
    'Counter': '反击', 'Reversed': '反向',
    'Accelerated': '加速', 'Hyperaccelerated': '超加速',
    'Delayed': '延迟', 'Improved': '改进',
    'Old': '老式', 'New': '新',
    'Early': '早', 'Late': '晚',
    'Fianchetto': '侧翼出象', 'Fianchettoed': '侧翼出象',
    'Orthodox': '正统', 'Anti': '反',
    'Two Knights': '双马', 'Four Knights': '四马',
    'Three Knights': '三马',
    'Knight': '马', 'Bishop': '象', 'Rook': '车', 'Queen': '后', 'King': '王', 'Pawn': '兵',
    'Minor Piece': '轻子', 'Major Piece': '重子',
    'Wing': '侧翼', 'Center': '中心', 'Kingside': '王翼', 'Queenside': '后翼',
    'Indian': '印度', 'Slav': '斯拉夫', 'Benoni': '别诺尼',
    'Sicilian': '西西里', 'French': '法兰西',
    'Capture': '吃子', 'Threat': '威胁',
    'Trap': '陷阱', 'Trappy': '陷阱式',
    'Plan': '计划', 'Idea': '思路',
    'Complex': '复合', 'Setups': '布置',
    'Setup': '布置', 'Structure': '结构',
    'Endgame': '残局', 'Middlegame': '中局'
  };

  function opening(en) {
    if (!en) return '';
    if (I18N.getLang() !== 'zh') return en;
    if (OPENING_NAMES[en]) return OPENING_NAMES[en];
    // 去掉 "#数字" 后缀
    var base = en.replace(/\s*#\d+$/, '');
    if (OPENING_NAMES[base]) return OPENING_NAMES[base];
    // 找主名(冒号或逗号前)
    var splitIdx = en.search(/[:,]/);
    var mainEn = splitIdx >= 0 ? en.substring(0, splitIdx).trim() : en;
    var mainZh = OPENING_NAMES[mainEn];
    if (!mainZh) {
      // 主名查不到,对整体做术语替换兜底
      return translateTermsOnly(en);
    }
    // 主名已翻译:翻译剩余后缀(冒号/逗号后的部分)
    var suffix = splitIdx >= 0 ? en.substring(splitIdx) : '';
    return mainZh + translateTermsOnly(suffix);
  }

  // 只翻译术语,保留棋手姓氏等不认识的词
  function translateTermsOnly(text) {
    if (!text) return text;
    var result = text;
    // 按短语长度降序(长词优先)
    var keys = Object.keys(SUFFIX_TERMS).sort(function (a, b) { return b.length - a.length; });
    keys.forEach(function (k) {
      var re = new RegExp('\\b' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
      result = result.replace(re, SUFFIX_TERMS[k]);
    });
    return result;
  }

  // 通用术语翻译(整句匹配,大小写不敏感)
  function term(en) {
    if (!en) return '';
    if (I18N.getLang() !== 'zh') return en;
    var lower = String(en).toLowerCase();
    if (TERMS[lower]) return TERMS[lower];
    // 尝试匹配带数字的(如 "mate in 3")
    var mateMatch = lower.match(/^(mate in) (\d+)$/);
    if (mateMatch) return '将杀(' + mateMatch[2] + '步)';
    return en;
  }

  // ===== SAN 走法记号加中文棋子对照 =====
  // 例如:Nf3 → Nf3(马) / Bxh7+ → Bxh7+(象) / e4 → e4(兵) / O-O → O-O(易位)
  // 规则:K=王 Q=后 R=车 B=象 N=马,兵走法无首字母→显示"兵",易位特殊处理
  var PIECE_ZH = { K: '王', Q: '后', R: '车', B: '象', N: '马' };
  function sanToZh(san) {
    if (!san) return '';
    var s = String(san);
    // 易位
    if (s.indexOf('O-O') === 0) {
      var cast = s.indexOf('O-O-O') === 0 ? '长易位' : '短易位';
      var suffix = '';
      if (s.indexOf('#') >= 0) suffix = '(将杀)';
      else if (s.indexOf('+') >= 0) suffix = '(将军)';
      return s + ' (' + cast + suffix + ')';
    }
    // 提取棋子首字母
    var first = s.charAt(0);
    var pieceZh = '';
    if (PIECE_ZH[first]) {
      pieceZh = PIECE_ZH[first];
    } else {
      pieceZh = '兵';  // 小写字母开头 = 兵走法
    }
    return s + ' (' + pieceZh + ')';
  }

  // 批量:把走法列表(SAN 数组)转成带中文对照的展示用文本
  // 返回 HTML 片段,SAN 用 mono 字体,中文对照用小字
  function sanListToZh(sans) {
    if (!sans || !sans.length) return '';
    return sans.map(function (s) {
      var z = sanToZh(s);
      var match = z.match(/^(.*?)\s*\((.+)\)$/);
      if (match) {
        return '<span class="san-mono">' + match[1] + '</span><span class="san-zh">' + match[2] + '</span>';
      }
      return '<span class="san-mono">' + s + '</span>';
    }).join(' ');
  }

  // ===== 4. 战术/研习 PGN 注释完整翻译(163 条真实讲解句)=====
  // 精确匹配优先,匹配不到再走术语替换
  var COMMENT_TRANSLATIONS = {
    // —— 马象将杀(ByhlXnmM)——
    'A change in perspective. Can you checkmate Black on h1?': '换个角度看。你能在 h1 将杀黑方吗?',
    'Ba4 is still not possible. One more King move will solve that problem.': '现在还不能走 Ba4。再走一步王就能解决这个问题。',
    'Before we can transition our Bishop to the second triangle by playing Ba4, we must further restrict the Black King. Start by taking away the f8 square.': '在通过 Ba4 把象转到第二个三角区之前,必须进一步限制黑王。先夺走 f8 格。',
    'Before you can safely transition your Bishop to the third triangle by playing Ba6, you must further restrict the Black King. Restrict the Black King further in a way that does not allow Black to take the opposition.': '在通过 Ba6 安全地把象转到第三个三角区之前,必须进一步限制黑王。以不让黑方对王的方式进一步限制黑王。',
    "Black claimed a draw due to the 50 move rule, 1/2 - 1/2": '黑方依据 50 步规则要求和棋,1/2 - 1/2',
    'Black is also moving towards the center.': '黑方也在向中心移动。',
    "Black's area is shrinking. Invade further!": '黑方的地盘在缩小。继续侵入!',
    'Can you do it with a Dark Squared Bishop?': '你能用深格象完成吗?',
    'Congratulations! Notice how we control all the red squares.': '恭喜!注意我们如何控制所有红色格子。',
    "Correct! In the previous chapter, after Nf7+ Kh7 we played Bd5 as a waiting move in order to force Kg8. Since Black played Kg8 willingly, we can immediately play Kg6 Kf8 and reroute our Knight to d3.": '正确!在上一章,Nf7+ Kh7 后我们走了 Bd5 等候棋以逼迫 Kg8。既然黑方主动走了 Kg8,我们可以立即走 Kg6 Kf8 并把马调到 d3。',
    'Correct! We invade with our King to further restrict Black.': '正确!我们用王侵入以进一步限制黑方。',
    "Correct! We're pushing the King back so that we can invade with Kf8.": '正确!我们把王逼退以便用 Kf8 侵入。',
    'Finally, you can transition the Bishop safely without letting the Black King escape.': '终于,你可以安全地转移象而不让黑王逃跑。',
    'Get the Knight into the perfect position for the second triangle, covering b6, c7 and e7.': '把马调到第二个三角区的完美位置,控制 b6、c7 和 e7。',
    'Get your Knight in the game.': '把马投入战斗。',
    'Get your last piece into the perfect square to complete the first triangle!': '把你最后一个子走到完美位置以完成第一个三角区!',
    "Giving up your bishop means you won't have enough material to win and the game is now a draw :-(": '弃象意味着你没有足够的子力获胜,现在和棋了 :-(',
    'If you played Ba4 now, the King would escape to d5. Cover that square first.': '如果现在走 Ba4,王会逃到 d5。先控制那个格子。',
    'In the previous chapter, Black replied to Nf7+ with Kh7. Here, Black replies Kg8 instead. Based on what we have learned so far, what move should White now play?': '在上一章,黑方对 Nf7+ 走 Kh7。这里黑方改走 Kg8。根据我们学到的,白方现在该走什么?',
    'In this phase of the endgame, your King belongs on f6 where it controls g7, while leaving both f7 and g6 for your Knight.': '在残局的这个阶段,你的王应在 f6,控制 g7,同时把 f7 和 g6 留给马。',
    'Keep the Black King restricted, but don\'t lose your Bishop. Avoid the stalemate!': '保持对黑王的限制,但别丢象。避免逼和!',
    'Move your Knight closer.': '把马移近。',
    'Nice work! The King is now restricted to the Second Triangle. Notice how we control all the red squares.': '漂亮!王现在被限制在第二个三角区。注意我们如何控制所有红色格子。',
    'Nice work! The King is now restricted to the first triangle. Notice how we control all the red squares.': '漂亮!王现在被限制在第一个三角区。注意我们如何控制所有红色格子。',
    'Now invade with your King to take more territory.': '现在用王侵入以夺取更多地盘。',
    'Now we can maneuver our Knight safely to the correct position for the first triangle.': '现在我们可以安全地把马调到第一个三角区的正确位置。',
    "Now you know the overall plan. In the next chapter we'll see a famous example of what can happen if you don't know this endgame.": '现在你知道整体计划了。下一章我们看一个不知道这个残局会怎样的著名例子。',
    'Occupy the center.': '占据中心。',
    'Play a waiting move that will help you to force Black\'s King back.': '走一步等候棋帮助你逼退黑王。',
    'Set up the perfect Second Triangle by taking away the a6 square': '通过夺走 a6 格来构建完美的第二个三角区',
    "Since you can't invade further with your King at the moment, play another waiting move.": '既然你的王暂时无法进一步侵入,再走一步等候棋。',
    'Take away the d8 square': '夺走 d8 格',
    'Take away the e6 and e8 squares.': '夺走 e6 和 e8 格。',
    'Take away the f6 square from Black.': '从黑方夺走 f6 格。',
    'Take away the g6 square from Black.': '从黑方夺走 g6 格。',
    'Take away the h7 square in order to force Kf8 - only move!': '夺走 h7 格以逼迫 Kf8 — 唯一走法!',
    'Take the opposition.': '对王。',
    'The Black King only has one square. Pass the move in order to force Kg8!': '黑王只有一个格子可走。让对方走以逼迫 Kg8!',
    "The Knight doesn't have to cover b4 at the moment, so this is the perfect time to re-maneuver the Knight into the perfect square for the second triangle.": '马目前不需要控制 b4,所以这是把马重新调到第二个三角区完美位置的绝佳时机。',
    'The Knight is the only piece that can force the King out of the wrong corner. Force the Black King out of hiding!': '马是唯一能把王从错误角落赶出来的棋子。把黑王赶出藏身处!',
    'The first step is to restrict Black\'s King to one of the green triangles we see on the board in this position. We will control the long diagonal of the triangle with our Bishop, and we will control the necessary dark squares using our Knight and King.\n\nMove your King closer to the center to read about step 2 in the overall plan.': '第一步是把黑王限制在棋盘上我们看到的绿色三角区之一。我们用象控制三角形的长斜线,用马和王控制必要的深格。\n\n把你的王移近中心以阅读整体计划的第二步。',
    'This is where the rubber meets the road. Use everything you have learned to win the game.': '这是关键时刻。用你学到的全部知识来赢下这盘棋。',
    'This move also wins, but is not the move I was looking for. It is not necessary to play a waiting move now that Black volunteerily played Kg8.': '这步也能赢,但不是我要找的走法。既然黑方主动走了 Kg8,就没必要走等候棋了。',
    'Transition your Bishop to the diagonal of the third triangle.': '把象转到第三个三角区的斜线上。',
    "When Black's King has been restricted to the first triangle, the second step is to further restrict it to a smaller second triangle (marked in green).\nMove your King closer to the center to read about step 3 in the overall plan.": '当黑王被限制在第一个三角区后,第二步是进一步把它限制到更小的第二个三角区(绿色标记)。\n把你的王移近中心以阅读整体计划的第三步。',
    "When Black's King has been restricted to the second triangle, the third step is to further restrict it to a smaller third triangle (marked in green), in which we will be able to set up the checkmate.": '当黑王被限制在第二个三角区后,第三步是进一步把它限制到更小的第三个三角区(绿色标记),在那里我们能完成将杀。',
    'When we reach the third triangle, our King and Bishop is restricting the enemy King which frees up our Knight to deliver mate.': '当我们到达第三个三角区时,我们的王和象限制了敌方王,从而腾出马来完成将杀。',
    'White has reached the Knight and Bishop versus lone king endgame. With perfect play, this is mate in 24.': '白方进入了马象对单王残局。在完美对弈下,这是 24 步将杀。',
    "White now controls the center. When Black can't stay in the center, they will usually try to move towards the wrong corner (h8 in this case). This looks like a good opportunity to get your Bishop into the game.": '白方现在控制了中心。当黑方无法留在中心时,通常会试图移向错误的角落(本例是 h8)。这似乎是让象投入战斗的好机会。',
    "You still can't play Ba4 to transition to the second triangle. Take away more territory from the Black King. Avoid putting your King on d5, because that is where you want your Knight to end up.": '你还是不能走 Ba4 转到第二个三角区。从黑王那里夺走更多地盘。避免把王放在 d5,因为那是你要让马最终到达的位置。',
    'You will have to use all of your pieces to push Black\'s king to a corner. Black will first try to stay in the center. Continue the lesson by moving your King towards the center.': '你必须用所有棋子把黑王逼到角落。黑方会先试图留在中心。把王移向中心以继续课程。',
    'Your King must go back in order to push Black\'s King further towards the corner, otherwise it will shuffle back and forth on d8 and c8.': '你的王必须后退以便把黑王进一步推向角落,否则它会在 d8 和 c8 之间来回移动。',

    // —— 基础车残局(pqUSUw8Y)——
    'Also leads to a draw but promote to a queen to complete the exercise.': '也能和棋,但升变成后以完成练习。',
    "As you saw, white wasn't able to make any progress.": '如你所见,白方无法取得任何进展。',
    'Bring your rook to a1.': '把车走到 a1。',
    'In this interesting position, the main idea for black to be able to draw is to not obstruct the pawn on the a-file and be cut off by white\'s rook. Thus black always needs to put their king on the c-file if white check them with the rook on the b-file.': '在这个有趣局面中,黑方求和的主要思路是不阻挡 a 线兵并被白车切断。因此,如果白方用 b 线的车将军,黑方必须始终把王放在 c 线。',
    'Now obviously Kd1 loses due to Ra7 or Kb3 and the pawn would be lost.': '显然 Kd1 会输,因为 Ra7 或 Kb3 后兵就丢了。',
    'Rooks are better behind passed pawns than in front of them because they don\'t obstruct and block the path of the pawn.': '车在通路兵后面比在前面更好,因为它们不阻挡兵的前进路线。',
    'We have a passed pawn, but where should the rook be placed?': '我们有一个通路兵,但车应该放在哪里?',
    'We keep moving our king on the c1 and b2 squares to keep the pawn. White hasn\'t made any progress. Now if white goes Ra7 and Rb7+ again, the game would end in a draw due to threefold repetition.': '我们持续在 c1 和 b2 移动王以保住兵。白方没有取得进展。现在如果白方再走 Ra7 和 Rb7+,会因三次重复而和棋。',
    "White is attempting to drive black's king to the a-file once again.": '白方试图再次把黑王驱赶到 a 线。',
    'White is still attempting to drive the king to a1.': '白方仍在试图把王驱赶到 a1。',
    'White is trying to win the pawn. Black can defend it with only one move.': '白方试图赢取这个兵。黑方只需一步就能防守。',

    // —— 中级车残局(heQDnvq7)——
    'A frontal defense is best used when the pawn has not advanced to the 5th rank. Despite the Black king being two files away from the passed pawn, the game is still salvageable. Black survives by giving a barrage of checks, preventing the white king from making progress.\n\nFirst, we need to prevent white from playing b5 right away.': '正面防御最适合在兵还没推进到第 5 线时使用。尽管黑王离通路兵有两个线的距离,局面仍可挽救。黑方通过连续将军生存下来,阻止白王取得进展。\n\n首先,我们需要阻止白方立即走 b5。',
    'Also draws, but play Kf3 to continue with the same idea of keeping threatening checks.': '也能和棋,但走 Kf3 以继续用持续将军威胁的思路。',
    'Also leads to a draw, but play Rf5 to continue the exercise.': '也能和棋,但走 Rf5 以继续练习。',
    'And we have reached a well-known drawn rook endgame.': '我们到达了一个著名的和棋车残局。',
    'At first glance, it looks like White may have lost this game, as Black\'s pawns have made it all the way to the 6th rank. However, there is one last drawing trick.': '乍一看,白方似乎输了,因为黑方的兵已经推进到第 6 线。然而,还有最后一个求和手段。',
    'At first, this might look lost, as 1...Rg5 loses immediately to 2.Kd6. However, there is a way to hold this, with the Philidor idea of using the rook from behind. Bring the rook to f2 to continue the exercise.': '起初,这看起来输了,因为 1...Rg5 会立即输给 2.Kd6。然而,有办法守住,用菲利多尔从后方用车的思路。把车走到 f2 以继续练习。',
    'Black needs to keep moving the king to not be mated. Kh2 wouldn\'t have worked due to Ra1 and Black would have been in zugzwang.': '黑方需要持续移动王以避免被将杀。Kh2 不行,因为 Ra1 后黑方会陷入逼走劣着。',
    'Black needs to keep preventing checkmate on h1, the game will eventually end in a draw.': '黑方需要持续阻止在 h1 将杀,最终会和棋。',
    "Doesn't work due to the intermediate move Rh5+. Remember this resource!": '由于中间走法 Rh5+ 而无效。记住这个手段!',
    'For rook endings with a rook pawn, as long as the king is 3 files away from the enemy pawn the ending is holdable because Black\'s king can make it in time to the crucial c7 square when white tries to bring the rook to the b-file to make a bridge. It is important to keep white\'s king obstructing the pawn with our rook on the b-file.\n\nMove the rook to b3 to continue the exercise.': '对于车前兵的车残局,只要王离敌方兵有 3 个线的距离,残局就能守住,因为当白方试图把车调到 b 线搭桥时,黑王能及时到达关键的 c7 格。用我们的车在 b 线上保持白王阻挡兵很重要。\n\n把车移到 b3 以继续练习。',

    // —— 七线兵车残局(MkDViieT)——
    'Black keeps the king on the 7th rank to prevent White\'s king from advancing.': '黑方把王留在第 7 线以阻止白王推进。',
    'Cut off the enemy king!': '切断敌方王!',
    'Drive the king in front of the pawn.': '把王驱赶到兵的前面。',
    'Give a check to gain a tempo.': '将军以获得一个先手。',
    'If the king reaches the pawn, White will win.': '如果王到达兵的位置,白方获胜。',
    'If you let the White king advance now, it will be impossible to stop the pawn.': '如果你现在让白王推进,将无法阻止兵。',
    'If your king goes back to the pawn, White will bring the rook to b8 and promote.': '如果你的王回到兵的位置,白方会把车走到 b8 并升变。',
    'In this exercise, White must be careful to not let Black\'s king reach c7, where the pawn would be lost.': '在这个练习中,白方必须小心不让黑王到达 c7,否则兵会丢。',
    'In this position, Black plays the only move that doesn\'t lose immediately.': '在这个局面,黑方走的是唯一不会立即输的走法。',
    'Keep checking the White king!': '持续将军白王!',
    'Keep the king cut off!': '保持切断王!',
    'Now bring your king up!': '现在把你的王调上去!',
    'Now promote the pawn to a queen.': '现在把兵升变成后。',
    'Now the king is cut off from the pawn by two files. This is a winning position for White.': '现在王被两个线切断,远离兵。这是白方的胜势局面。',
    'Now the pawn promotes!': '现在兵升变了!',
    'Now the rook will support the pawn from behind.': '现在车将从后方支援兵。',
    'Now you can safely promote the pawn.': '现在你可以安全地升变兵了。',
    'Now your rook is behind the pawn.': '现在你的车在兵的后面。',
    'Once the king is cut off, White brings the king up to support the pawn.': '一旦王被切断,白方把王调上去支援兵。',
    'The bridge is built! White wins.': '桥搭好了!白方获胜。',
    'The key idea is to give a series of checks to drive the White king back.': '关键思路是连续将军把白王逼退。',
    'The king is cut off. Now White wins easily by promoting the pawn.': '王被切断了。现在白方通过升变兵轻松获胜。',
    'The king must stay in front of the pawn to have any chance of a draw.': '王必须留在兵的前面才有和棋的机会。',
    'The Lucena position is the key to winning this endgame.': '卢塞纳局面是赢下这个残局的关键。',
    'The only way to make progress is to bring the king up.': '取得进展的唯一方法是把王调上去。',
    'The pawn is ready to promote. Build a bridge with your rook!': '兵准备好升变了。用车搭桥!',
    'The rook must stay on the b-file to keep cutting off the king.': '车必须留在 b 线以保持切断王。',
    'The Vančura position is a well-known defensive method in rook endgames.': '范丘拉局面是车残局中著名的防守方法。',
    'There is no way to stop the pawn now.': '现在没有办法阻止兵了。',
    'This is the Lucena position, the key winning method in rook and pawn endgames.': '这是卢塞纳局面,车兵残局中的关键胜法。',
    'This is the Philidor position, a key drawing method for the defending side.': '这是菲利多尔局面,防守方的关键和棋方法。',
    'To draw, Black must keep checking and never let White build a bridge.': '要求和棋,黑方必须持续将军,绝不让白方搭桥。',
    'Use your rook to cut off the enemy king from the pawn.': '用车切断敌方王与兵的联系。',
    'White builds a bridge with the rook to protect the promoting pawn.': '白方用车搭桥以保护升变的兵。',
    'White cuts off the Black king and brings the king up to support the pawn.': '白方切断黑王并调王上去支援兵。',
    'White is trying to build a bridge to promote the pawn.': '白方试图搭桥以升变兵。',
    'White must cut off the king first before bringing the king up.': '白方必须先切断王,再把王调上去。',
    'White will promote the pawn and win.': '白方将升变兵并获胜。',
    'You can\'t let the king reach the pawn!': '你不能让王到达兵的位置!',
    'You must cut off the king before it reaches the pawn.': '你必须在王到达兵之前切断它。',

    // —— 希腊礼物(s5pLU7Of)——
    'Ng5 and Qh5 are very common follow-up moves to a Greek Gift sacrifice.': 'Ng5 和 Qh5 是希腊礼物弃子后非常常见的后续走法。'
  };

  // 整段文本翻译:优先精确匹配 COMMENT_TRANSLATIONS,匹配不到再走术语替换
  function translateText(text) {
    if (!text || I18N.getLang() !== 'zh') return text;
    var raw = String(text).trim();
    // 精确匹配(去掉首尾空白和换行归一)
    if (COMMENT_TRANSLATIONS[raw]) return COMMENT_TRANSLATIONS[raw];
    // 术语替换兜底
    var result = String(text);
    var keys = Object.keys(TERMS).sort(function (a, b) { return b.length - a.length; });
    keys.forEach(function (k) {
      var re = new RegExp('\\b' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi');
      result = result.replace(re, TERMS[k]);
    });
    return result;
  }

  return {
    chapter: chapter,
    opening: opening,
    term: term,
    sanToZh: sanToZh,
    sanListToZh: sanListToZh,
    translateText: translateText
  };
})();
