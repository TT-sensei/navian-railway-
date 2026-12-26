import { RegionDef, StageDef } from '../types';

/**
 * 4 Brand-New Regions + 30 Brand-New Handcrafted Stages!
 * - 4 new regions: さくら渓谷 (sakura), サンゴ海岸リゾート (coral), 竹林温泉 (bamboo), 銀河ステーション (galaxy)
 * - 16 stages across the 4 new regions (4 stages each)
 * - 14 new bonus/advanced stages across existing regions
 */
export const EXTRA_REGIONS: RegionDef[] = [
  {
    id: 'sakura',
    order: 19,
    name: '⑯ さくら渓谷',
    subtitle: '満開の桜並木と花びらの回転橋',
    themeColor: '#e86898',
    groundColor: '#ffdce8',
    groundAccent: '#f5b8ce',
    mapX: 0.65,
    mapY: 0.42,
    navianId: 'leaf',
    gimmickLabel: '🌸 水上橋＆回転ギア＆ワープ (4×4〜5×5)',
    mapZone: 'west',
  },
  {
    id: 'coral',
    order: 20,
    name: '⑰ サンゴ海岸リゾート',
    subtitle: '南国の海風とエメラルド水上駅',
    themeColor: '#12a3b8',
    groundColor: '#88e3ec',
    groundAccent: '#5ccfd9',
    mapX: 0.14,
    mapY: 0.52,
    navianId: 'aqua',
    gimmickLabel: '🏖️ 水上橋＆潮流一方通行＆分岐切替 (4×4〜5×5)',
    mapZone: 'west',
  },
  {
    id: 'bamboo',
    order: 21,
    name: '⑱ 竹林温泉・星空渓谷',
    subtitle: '湯けむりの竹林とからくり信号橋',
    themeColor: '#3a8f5e',
    groundColor: '#a2d49a',
    groundAccent: '#82bf7a',
    mapX: 0.50,
    mapY: 0.46,
    navianId: 'mori',
    gimmickLabel: '🎋 連動ギア＆カラー信号＆ワープ (5×5〜6×6)',
    mapZone: 'east',
  },
  {
    id: 'galaxy',
    order: 22,
    name: '⑲ 銀河ステーション特級',
    subtitle: '星雲を駆ける光の橋とダブルワープ',
    themeColor: '#5c4de1',
    groundColor: '#1d1c4d',
    groundAccent: '#131238',
    mapX: 0.60,
    mapY: 0.16,
    navianId: 'celeste',
    gimmickLabel: '🌌 スターブリッジ＆ダブルワープ＆6×6特級！',
    mapZone: 'east',
  },
];

export const EXTRA_STAGES: StageDef[] = [
  // =========================================================
  // 既存エリアへの追加ステージ (14ステージ)
  // =========================================================

  // ① はじまりの草原 - 3面目
  {
    id: 'meadow_3',
    regionId: 'meadow',
    order: 101,
    name: '1-3 菜の花カーブの展望駅',
    size: 4,
    difficultyLabel: '初級 4×4',
    shuffleMoves: 9,
    rewardCoins: 65,
    navianId: 'leaf',
    quizMode: 'from_navian',
    stationNames: { start: '草原テラス駅', w1: '菜の花駅', w2: '風車みはらし駅', goal: '草原ジャンクション' },
    // (0,0)S:E -> (0,1)EW -> (0,2)W1:SW -> (1,2)NS -> (2,2)WN -> (2,1)EW -> (2,0)ES -> (3,0)NE -> (3,1)W2:EW -> (3,2)EW -> (3,3)G:W
    solvedLayout: [
      ['S:E', 'EW', 'W1:SW', '.'],
      ['ES', 'O', 'NS', 'NS'],
      ['ES', 'EW', 'WN', 'SW'],
      ['NE', 'W2:EW', 'EW', 'G:W'],
    ],
  },

  // ② ふしぎな森 - 3面目
  {
    id: 'forest_3',
    regionId: 'forest',
    order: 102,
    name: '2-3 きのこ谷のジグザグ線',
    size: 4,
    difficultyLabel: '初級 4×4',
    shuffleMoves: 11,
    rewardCoins: 80,
    navianId: 'mori',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: 'こもれび南駅', w1: '切り株駅', w2: 'ホタル沢駅', goal: '森の奥テラス駅' },
    // (0,0)S:S -> (1,0)W1:NE -> (1,1)EW -> (1,2)SW -> (2,2)NE -> (2,3)SW -> (3,3)G:N  Wait W2:
    // (0,0)S:S -> (1,0)W1:NE -> (1,1)SW -> (2,1)NE -> (2,2)W2:EW -> (2,3)SW -> (3,3)G:N
    solvedLayout: [
      ['S:S', 'EW', 'O', '.'],
      ['W1:NE', 'SW', 'ES', 'SW'],
      ['NS', 'NE', 'W2:EW', 'SW'],
      ['NE', 'EW', 'O', 'G:N'],
    ],
  },

  // ③ きらめく湖 - 3面目
  {
    id: 'lake_3',
    regionId: 'lake',
    order: 103,
    name: '3-3 白鳥の島めぐり大橋',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '中級 5×5',
    shuffleMoves: 13,
    rewardCoins: 105,
    navianId: 'aqua',
    quizMode: 'from_navian',
    stationNames: { start: '湖畔桟橋駅', w1: '白鳥島駅', w2: '灯台岬駅', goal: '大湖リゾート駅' },
    // (0,0)S:E -> (0,1)EW~ -> (0,2)EW~ -> (0,3)SW -> (1,3)W1:NS~ -> (2,3)WN -> (2,2)EW~ -> (2,1)ES -> (3,1)W2:NS~ -> (4,1)NE -> (4,2)EW~ -> (4,3)EW~ -> (4,4)G:W
    solvedLayout: [
      ['S:E', 'EW~', 'EW~', 'SW', '.'],
      ['NS', 'O', 'ES', 'W1:NS~', 'NS'],
      ['EW', 'ES', 'EW~', 'WN', 'SW'],
      ['.', 'W2:NS~', 'O', 'NS', 'WN'],
      ['EW', 'NE', 'EW~', 'EW~', 'G:W'],
    ],
  },

  // ④ そびえる山 - 3面目
  {
    id: 'mountain_3',
    regionId: 'mountain',
    order: 104,
    name: '4-3 雲海スイッチバック特急',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '上級 5×5',
    shuffleMoves: 14,
    rewardCoins: 125,
    navianId: 'rock',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: '岩肌トンネル駅', w1: '見晴らし峠駅', w2: '雲海テラス駅', goal: 'アルプス山頂駅' },
    // (0,0)S:E -> (0,1)EW -> (0,2)SW -> (1,2)W1:NS -> (2,2)NE -> (2,3)EW -> (2,4)SW -> (3,4)W2:NS -> (4,4)G:N
    solvedLayout: [
      ['S:E', 'EW', 'SW', 'EW', '.'],
      ['NS', 'O', 'W1:NS', 'O', 'SW'],
      ['ES', 'EW', 'NE', 'EW', 'SW'],
      ['NS', 'O', 'ES', 'WN', 'W2:NS'],
      ['.', 'NE', 'EW', 'EW', 'G:N'],
    ],
  },

  // ⑤ 砂の王国 - 3面目
  {
    id: 'desert_3',
    regionId: 'desert',
    order: 105,
    name: '5-3 蜃気楼ワープの黄金砂丘',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '上級 5×5',
    shuffleMoves: 14,
    rewardCoins: 135,
    navianId: 'flame',
    quizMode: 'from_navian',
    stationNames: { start: '黄金バザール駅', w1: 'らくだ駅', w2: 'ピラミッド駅', goal: '太陽宮殿駅' },
    // (0,0)S:E -> (0,1)W1:EW -> (0,2)P:A:W -> warp -> (2,0)P:A:E -> (2,1)EW -> (2,2)SW -> (3,2)W2:NS -> (4,2)NE -> (4,3)EW -> (4,4)G:W
    solvedLayout: [
      ['S:E', 'W1:EW', 'P:A:W', '.', 'SW'],
      ['NS', 'O', 'EW', 'O', 'NS'],
      ['P:A:E', 'EW', 'SW', 'ES', 'WN'],
      ['.', 'O', 'W2:NS', 'NS', 'EW'],
      ['EW', 'NE', 'NE', 'EW', 'G:W'],
    ],
  },

  // ⑥ 雪の大地 - 3面目
  {
    id: 'snow_3',
    regionId: 'snow',
    order: 106,
    name: '6-3 白銀ダブルワープ急行',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '上級 5×5',
    shuffleMoves: 14,
    rewardCoins: 145,
    navianId: 'snow',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: '氷河ホーム駅', w1: 'かまくら駅', w2: 'クリスタル駅', goal: '白銀パレス駅' },
    // (0,0)S:E -> (0,1)W1:EW -> (0,2)P:A:W -> warp A -> (2,4)P:A:W -> (2,3)EW -> (2,2)P:B:E -> warp B -> (4,0)P:B:E -> (4,1)EW -> (4,2)W2:EW -> (4,3)EW -> (4,4)G:W
    solvedLayout: [
      ['S:E', 'W1:EW', 'P:A:W', '.', 'SW'],
      ['NS', 'O', 'EW', 'O', 'NS'],
      ['ES', 'EW', 'P:B:E', 'EW', 'P:A:W'],
      ['.', 'O', 'NS', 'O', 'WN'],
      ['P:B:E', 'EW', 'W2:EW', 'EW', 'G:W'],
    ],
  },

  // ⑧ からくり時計台 - 3面目
  {
    id: 'clockwork_3',
    regionId: 'clockwork',
    order: 107,
    name: '8-3 黄金振り子の連動ギア線',
    size: 5,
    emptyCount: 2,
    difficultyLabel: 'ギア特級 5×5',
    shuffleMoves: 12,
    rewardCoins: 150,
    navianId: 'clock',
    quizMode: 'from_navian',
    stationNames: { start: '振り子ゲート駅', w1: '秒針テラス駅', w2: '大時計駅', goal: '黄金タワー駅' },
    // (0,0)S:E -> (0,1)RL:A:EW -> (0,2)W1:SW -> (1,2)NS -> (2,2)RL:A:NE -> (2,3)EW -> (2,4)R:SW -> (3,4)W2:NS -> (4,4)G:N
    solvedLayout: [
      ['S:E', 'RL:A:EW', 'W1:SW', '.', 'SW'],
      ['NS', 'O', 'NS', 'O', 'NS'],
      ['ES', 'EW', 'RL:A:NE', 'EW', 'R:SW'],
      ['.', 'O', 'EW', 'WN', 'W2:NS'],
      ['EW', 'NE', 'EW', 'EW', 'G:N'],
    ],
  },

  // ⑨ マグマ火山 - 3面目
  {
    id: 'volcano_3',
    regionId: 'volcano',
    order: 108,
    name: '9-3 灼熱ダブルブリッジ突破線',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '溶岩上級 5×5',
    shuffleMoves: 13,
    rewardCoins: 165,
    navianId: 'magma',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: '溶岩ドーム駅', w1: '火口スイッチ駅', w2: '黒曜石駅', goal: 'マグマ中央駅' },
    // (0,0)S:E -> (0,1)SW:A:EW -> (0,2)W1:SW -> (1,2)NS -> (2,2)LB:A:NE -> (2,3)SW:B:EW -> (2,4)SW -> (3,4)LB:B:NS -> (4,4)G:N
    solvedLayout: [
      ['S:E', 'SW:A:EW', 'W1:SW', '.', 'SW'],
      ['NS', 'O', 'NS', 'O', 'NS'],
      ['ES', 'EW', 'LB:A:NE', 'SW:B:EW', 'W2:SW'],
      ['.', 'O', 'EW', 'EW', 'LB:B:NS'],
      ['EW', 'NE', 'EW', 'EW', 'G:N'],
    ],
  },

  // ⑩ オーロラ星空 - 3面目
  {
    id: 'aurora_3',
    regionId: 'aurora',
    order: 109,
    name: '10-3 星空シグナル・ワープ急行',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '星光上級 5×5',
    shuffleMoves: 14,
    rewardCoins: 170,
    navianId: 'aurora',
    quizMode: 'from_navian',
    stationNames: { start: 'オーロラ岬駅', w1: '星座キー駅', w2: '極光ドーム駅', goal: '夜空ターミナル駅' },
    // (0,0)S:E -> (0,1)SK:C:EW -> (0,2)W1:EW -> (0,3)P:A:W -> warp -> (2,0)P:A:E -> (2,1)SG:C:EW -> (2,2)SW -> (3,2)NS -> (4,2)W2:NE -> (4,3)EW -> (4,4)G:W
    solvedLayout: [
      ['S:E', 'SK:C:EW', 'W1:EW', 'P:A:W', '.'],
      ['NS', 'O', 'EW', 'O', 'SW'],
      ['P:A:E', 'SG:C:EW', 'SW', 'ES', 'NS'],
      ['.', 'O', 'NS', 'WN', 'EW'],
      ['EW', 'NE', 'W2:NE', 'EW', 'G:W'],
    ],
  },

  // ⑪ 深海トンネル - 3面目
  {
    id: 'deepsea_3',
    regionId: 'deepsea',
    order: 110,
    name: '11-3 深海潮流と真珠エアロック',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '深海上級 5×5',
    shuffleMoves: 13,
    rewardCoins: 175,
    navianId: 'pearl',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: '海底基地駅', w1: '真珠貝駅', w2: '珊瑚アーチ駅', goal: 'アトランティス駅' },
    // (0,0)S:E -> (0,1)PV:A:EW -> (0,2)O1:E -> (0,3)W1:SW -> (1,3)NS -> (2,3)WG:A:SW -> (2,2)EW -> (2,1)ES -> (3,1)O1:S -> (4,1)W2:NE -> (4,2)EW -> (4,3)EW -> (4,4)G:W
    // Wait: (2,3) enters from N, exits W -> curve_wn! Let's fix (2,3) to WG:A:WN!
    solvedLayout: [
      ['S:E', 'PV:A:EW', 'O1:E', 'W1:SW', '.'],
      ['NS', 'O', 'EW', 'NS', 'SW'],
      ['ES', 'ES', 'EW', 'WG:A:WN', 'NS'],
      ['.', 'O1:S', 'O', 'EW', 'WN'],
      ['EW', 'W2:NE', 'EW', 'EW', 'G:W'],
    ],
  },

  // ⑫ 星空の空中駅 - 3面目
  {
    id: 'skyway_3',
    regionId: 'skyway',
    order: 111,
    name: '12-3 雲海スターブリッジ特級',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '天空特級 5×5',
    shuffleMoves: 14,
    rewardCoins: 185,
    navianId: 'celeste',
    quizMode: 'from_navian',
    stationNames: { start: '雲海ホーム駅', w1: '星風デッキ駅', w2: '虹雲テラス駅', goal: '天空パレス駅' },
    // (0,0)S:S -> (1,0)ST:A:NE -> (1,1)W1:EW -> (1,2)R:SW -> (2,2)SB:A:NS -> (3,2)NE -> (3,3)O1:E -> (3,4)SW -> (4,4)G:N
    // Add W2 at (3,3)? Keep W2 at (3,2) as W2:NE and SB:A:NS at (2,2)!
    solvedLayout: [
      ['S:S', 'EW', 'O', '.', 'SW'],
      ['ST:A:NE', 'W1:EW', 'R:SW', 'ES', 'NS'],
      ['NS', 'O', 'SB:A:NS', 'WN', 'EW'],
      ['.', 'EW', 'W2:NE', 'O1:E', 'SW'],
      ['EW', 'NE', 'EW', 'O', 'G:N'],
    ],
  },

  // ⑬ お菓子の国 - 3面目
  {
    id: 'sweets_3',
    regionId: 'sweets',
    order: 112,
    name: '13-3 ビスケット歯車のケーキ特急',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '菓子上級 5×5',
    shuffleMoves: 13,
    rewardCoins: 175,
    navianId: 'milky',
    quizMode: 'from_navian',
    stationNames: { start: 'マカロン駅', w1: 'プリン広場駅', w2: 'ショコラ橋駅', goal: 'デコレーション城駅' },
    // (0,0)S:E -> (0,1)R:EW -> (0,2)W1:SW -> (1,2)RS:NS -> (2,2)NE -> (2,3)EW~ -> (2,4)SW -> (3,4)W2:NS -> (4,4)G:N
    solvedLayout: [
      ['S:E', 'R:EW', 'W1:SW', '.', 'SW'],
      ['NS', 'O', 'SP:NS', 'O', 'NS'],
      ['ES', 'EW', 'NE', 'EW~', 'SW'],
      ['.', 'O', 'EW', 'WN', 'W2:NS'],
      ['EW', 'NE', 'EW', 'EW', 'G:N'],
    ],
  },

  // ⑭ 古代遺跡 - 3面目
  {
    id: 'ruins_3',
    regionId: 'ruins',
    order: 113,
    name: '14-3 ヒスイ神殿のワープ回廊',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '遺跡特級 5×5',
    shuffleMoves: 14,
    rewardCoins: 190,
    navianId: 'relic',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: '石碑ゲート駅', w1: 'ヒスイ回廊駅', w2: '黄金の間駅', goal: '古代神殿中央駅' },
    // (0,0)S:E -> (0,1)SW:A:EW -> (0,2)W1:EW -> (0,3)P:A:W -> warp -> (2,0)P:A:E -> (2,1)LB:A:EW -> (2,2)O1:E -> (2,3)SW -> (3,3)W2:NS -> (4,3)NE -> (4,4)G:W
    solvedLayout: [
      ['S:E', 'SW:A:EW', 'W1:EW', 'P:A:W', '.'],
      ['NS', 'O', 'EW', 'O', 'SW'],
      ['P:A:E', 'LB:A:EW', 'O1:E', 'SW', 'NS'],
      ['.', 'O', 'EW', 'W2:NS', 'WN'],
      ['EW', 'NE', 'EW', 'NE', 'G:W'],
    ],
  },

  // ⑮ 虹の架け橋 - 3面目
  {
    id: 'rainbow_3',
    regionId: 'rainbow',
    order: 114,
    name: '15-3 七色グランド・オールスター線',
    size: 6,
    emptyCount: 2,
    difficultyLabel: '🌈特級 6×6',
    shuffleMoves: 15,
    rewardCoins: 240,
    navianId: 'prism',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: '虹色ゲート駅', w1: 'プリズム橋駅', w2: '七色ドーム駅', goal: 'グランド・レインボー駅' },
    // 6x6 clean path:
    // (0,0)S:E -> (0,1)ST:A:EW -> (0,2)W1:EW~ -> (0,3)SW -> (1,3)R:NS -> (2,3)P:A:N
    // Warp A -> (3,0)P:A:E -> (3,1)SB:A:EW -> (3,2)O1:E -> (3,3)SW -> (4,3)W2:NS -> (5,3)NE -> (5,4)EW~ -> (5,5)G:W
    solvedLayout: [
      ['S:E', 'ST:A:EW', 'W1:EW~', 'SW', '.', 'SW'],
      ['NS', 'O', 'EW', 'R:NS', 'ES', 'NS'],
      ['ES', 'EW', 'O', 'P:A:N', 'WN', 'EW'],
      ['P:A:E', 'SB:A:EW', 'O1:E', 'SW', 'O', 'NS'],
      ['.', 'EW', 'O', 'W2:NS', 'ES', 'WN'],
      ['EW', 'NE', 'EW', 'NE', 'EW~', 'G:W'],
    ],
  },

  // =========================================================
  // 新エリア⑯ さくら渓谷 (4ステージ)
  // =========================================================
  {
    id: 'sakura_1',
    regionId: 'sakura',
    order: 115,
    name: '16-1 花びら舞う桜並木駅',
    size: 4,
    difficultyLabel: '初級 4×4',
    shuffleMoves: 10,
    rewardCoins: 95,
    navianId: 'leaf',
    quizMode: 'from_navian',
    stationNames: { start: 'さくら入口駅', w1: '花見茶屋駅', goal: '桜トンネル駅' },
    // (0,0)S:E -> (0,1)EW~ -> (0,2)SW -> (1,2)W1:NS -> (2,2)NE -> (2,3)SW -> (3,3)G:N
    solvedLayout: [
      ['S:E', 'EW~', 'SW', '.'],
      ['NS', 'O', 'W1:NS', 'SW'],
      ['ES', 'EW', 'NE', 'SW'],
      ['NE', 'EW', 'O', 'G:N'],
    ],
  },
  {
    id: 'sakura_2',
    regionId: 'sakura',
    order: 116,
    name: '16-2 渓谷の回転水車橋',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '中級 5×5',
    shuffleMoves: 12,
    rewardCoins: 115,
    navianId: 'leaf',
    quizMode: 'from_navian',
    stationNames: { start: '桜トンネル駅', w1: '水車小屋駅', w2: '花吹雪橋駅', goal: 'さくら渓谷展望駅' },
    // (0,0)S:S -> (1,0)NE -> (1,1)R:EW -> (1,2)W1:SW -> (2,2)NS~ -> (3,2)R:NE -> (3,3)W2:EW~ -> (3,4)SW -> (4,4)G:N
    solvedLayout: [
      ['S:S', 'EW', 'O', '.', 'SW'],
      ['NE', 'R:EW', 'W1:SW', 'ES', 'NS'],
      ['NS', 'O', 'NS~', 'WN', 'EW'],
      ['.', 'EW', 'R:NE', 'W2:EW~', 'SW'],
      ['EW', 'NE', 'EW', 'O', 'G:N'],
    ],
  },
  {
    id: 'sakura_3',
    regionId: 'sakura',
    order: 117,
    name: '16-3 夜桜ワープと提灯ロード',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '中級 5×5',
    shuffleMoves: 13,
    rewardCoins: 135,
    navianId: 'lucky',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: '夜桜広場駅', w1: '提灯通り駅', w2: '月見台駅', goal: '満開パノラマ駅' },
    // (0,0)S:E -> (0,1)W1:EW -> (0,2)P:A:W -> warp -> (2,0)P:A:E -> (2,1)R:EW -> (2,2)SW -> (3,2)W2:NS~ -> (4,2)NE -> (4,3)EW -> (4,4)G:W
    solvedLayout: [
      ['S:E', 'W1:EW', 'P:A:W', '.', 'SW'],
      ['NS', 'O', 'EW', 'O', 'NS'],
      ['P:A:E', 'R:EW', 'SW', 'ES', 'WN'],
      ['.', 'O', 'W2:NS~', 'NS', 'EW'],
      ['EW', 'NE', 'NE', 'EW', 'G:W'],
    ],
  },
  {
    id: 'sakura_4',
    regionId: 'sakura',
    order: 118,
    name: '16-4 さくら渓谷・グランド花見特急',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '上級 5×5',
    shuffleMoves: 14,
    rewardCoins: 160,
    navianId: 'leaf',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: '満開パノラマ駅', w1: 'しだれ桜駅', w2: '渓谷大橋駅', goal: 'さくら大駅舎' },
    // (0,0)S:E -> (0,1)W1:EW -> (0,2)BJ:W:E:S
    //   Standard: (0,3)EW~ -> (0,4)SW -> (1,4)O1:S -> (2,4)SWN -> (3,4)W2:NS~ -> (4,4)G:N
    //   Bonus: (1,2)R:NS -> (2,2)NE -> (2,3)SE:EW -> (2,4)SWN -> (3,4)W2:NS~ -> (4,4)G:N
    solvedLayout: [
      ['S:E', 'W1:EW', 'BJ:W:E:S', 'EW~', 'SW'],
      ['.', 'O', 'R:NS', 'O', 'O1:S'],
      ['EW', 'ES', 'NE', 'SE:EW', 'SWN'],
      ['NS', 'WN', 'O', 'EW', 'W2:NS~'],
      ['.', 'NE', 'EW', 'EW', 'G:N'],
    ],
  },

  // =========================================================
  // 新エリア⑰ サンゴ海岸リゾート (4ステージ)
  // =========================================================
  {
    id: 'coral_1',
    regionId: 'coral',
    order: 119,
    name: '17-1 エメラルドビーチ水上駅',
    size: 4,
    difficultyLabel: '初級 4×4',
    shuffleMoves: 10,
    rewardCoins: 100,
    navianId: 'aqua',
    quizMode: 'from_navian',
    stationNames: { start: 'ヤシの木駅', w1: '白砂ビーチ駅', goal: 'サンゴ桟橋駅' },
    // (0,0)S:E -> (0,1)EW~ -> (0,2)W1:EW~ -> (0,3)SW -> (1,3)NS~ -> (2,3)WN -> (2,2)ES -> (3,2)NE -> (3,3)G:W
    solvedLayout: [
      ['S:E', 'EW~', 'W1:EW~', 'SW'],
      ['.', 'O', 'ES', 'NS~'],
      ['ES', 'EW', 'ES', 'WN'],
      ['NE', 'EW', 'NE', 'G:W'],
    ],
  },
  {
    id: 'coral_2',
    regionId: 'coral',
    order: 120,
    name: '17-2 南国トロピカル潮流ライン',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '中級 5×5',
    shuffleMoves: 12,
    rewardCoins: 120,
    navianId: 'aqua',
    quizMode: 'from_navian',
    stationNames: { start: 'サンゴ桟橋駅', w1: 'イルカ湾駅', w2: '貝殻テラス駅', goal: 'トロピカル港駅' },
    // (0,0)S:E -> (0,1)O1:E -> (0,2)W1:SW -> (1,2)NS~ -> (2,2)NE -> (2,3)O1:E -> (2,4)SW -> (3,4)W2:NS~ -> (4,4)G:N
    solvedLayout: [
      ['S:E', 'O1:E', 'W1:SW', '.', 'SW'],
      ['NS', 'O', 'NS~', 'ES', 'NS'],
      ['ES', 'EW', 'NE', 'O1:E', 'SW'],
      ['.', 'O', 'EW', 'WN', 'W2:NS~'],
      ['EW', 'NE', 'EW', 'EW', 'G:N'],
    ],
  },
  {
    id: 'coral_3',
    regionId: 'coral',
    order: 121,
    name: '17-3 真珠ラグーンの二股リゾート',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '中級 5×5',
    shuffleMoves: 13,
    rewardCoins: 145,
    navianId: 'pearl',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: 'トロピカル港駅', w1: 'ラグーン分岐駅', w2: '夕日デッキ駅', goal: 'オーシャンパレス駅' },
    // (0,0)S:E -> (0,1)W1:EW~ -> (0,2)BJ:W:E:S
    //   Standard: (0,3)EW~ -> (0,4)SW -> (1,4)O1:S -> (2,4)SWN -> (3,4)W2:NS~ -> (4,4)G:N
    //   Bonus: (1,2)NS~ -> (2,2)NE -> (2,3)SE:EW~ -> (2,4)SWN -> (3,4)W2:NS~ -> (4,4)G:N
    solvedLayout: [
      ['S:E', 'W1:EW~', 'BJ:W:E:S', 'EW~', 'SW'],
      ['.', 'O', 'NS~', 'O', 'O1:S'],
      ['EW', 'ES', 'NE', 'SE:EW~', 'SWN'],
      ['NS', 'WN', 'O', 'EW', 'W2:NS~'],
      ['.', 'NE', 'EW', 'EW', 'G:N'],
    ],
  },
  {
    id: 'coral_4',
    regionId: 'coral',
    order: 122,
    name: '17-4 サンゴ大環礁・真珠ゲート特急',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '上級 5×5',
    shuffleMoves: 14,
    rewardCoins: 165,
    navianId: 'aqua',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: 'オーシャンパレス駅', w1: 'サンゴ礁駅', w2: '青の洞窟駅', goal: 'サンゴ海岸中央駅' },
    // (0,0)S:S -> (1,0)PV:A:NE -> (1,1)W1:EW~ -> (1,2)SW -> (2,2)WG:A:NS~ -> (3,2)NE -> (3,3)W2:EW~ -> (3,4)SW -> (4,4)G:N
    solvedLayout: [
      ['S:S', 'EW', 'O', '.', 'SW'],
      ['PV:A:NE', 'W1:EW~', 'SW', 'ES', 'NS'],
      ['NS', 'O', 'WG:A:NS~', 'WN', 'EW'],
      ['.', 'EW', 'NE', 'W2:EW~', 'SW'],
      ['EW', 'NE', 'EW', 'O', 'G:N'],
    ],
  },

  // =========================================================
  // 新エリア⑱ 竹林温泉・星空渓谷 (4ステージ)
  // =========================================================
  {
    id: 'bamboo_1',
    regionId: 'bamboo',
    order: 123,
    name: '18-1 湯けむり竹林の入口駅',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '中級 5×5',
    shuffleMoves: 12,
    rewardCoins: 150,
    navianId: 'mori',
    quizMode: 'from_navian',
    stationNames: { start: '竹林ゲート駅', w1: '足湯テラス駅', w2: 'せせらぎ駅', goal: '湯けむり宿駅' },
    // (0,0)S:E -> (0,1)R:EW -> (0,2)W1:SW -> (1,2)NS -> (2,2)NE -> (2,3)RS:EW -> (2,4)SW -> (3,4)W2:NS -> (4,4)G:N
    solvedLayout: [
      ['S:E', 'R:EW', 'W1:SW', '.', 'SW'],
      ['NS', 'O', 'NS', 'O', 'NS'],
      ['ES', 'EW', 'NE', 'SP:EW', 'SW'],
      ['.', 'O', 'EW', 'WN', 'W2:NS'],
      ['EW', 'NE', 'EW', 'EW', 'G:N'],
    ],
  },
  {
    id: 'bamboo_2',
    regionId: 'bamboo',
    order: 124,
    name: '18-2 からくり露天風呂の連動ギア',
    size: 5,
    emptyCount: 2,
    difficultyLabel: 'ギア上級 5×5',
    shuffleMoves: 13,
    rewardCoins: 165,
    navianId: 'clock',
    quizMode: 'from_navian',
    stationNames: { start: '湯けむり宿駅', w1: '竹あかり駅', w2: '露天みはらし駅', goal: '温泉やぐら駅' },
    // (0,0)S:S -> (1,0)RL:A:NE -> (1,1)W1:EW -> (1,2)SW -> (2,2)RL:A:NS -> (3,2)NE -> (3,3)O1:E -> (3,4)SW -> (4,4)G:N
    // Wait: W2 at (3,2) -> W2:NE!
    solvedLayout: [
      ['S:S', 'EW', 'O', '.', 'SW'],
      ['RL:A:NE', 'W1:EW', 'SW', 'ES', 'NS'],
      ['NS', 'O', 'RL:A:NS', 'WN', 'EW'],
      ['.', 'EW', 'W2:NE', 'O1:E', 'SW'],
      ['EW', 'NE', 'EW', 'O', 'G:N'],
    ],
  },
  {
    id: 'bamboo_3',
    regionId: 'bamboo',
    order: 125,
    name: '18-3 蛍の渓谷・信号ワープ線',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '上級 5×5',
    shuffleMoves: 14,
    rewardCoins: 185,
    navianId: 'mori',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: '温泉やぐら駅', w1: 'ほたる橋駅', w2: '星見の湯駅', goal: '渓谷グランド駅' },
    // (0,0)S:E -> (0,1)SK:C:EW -> (0,2)W1:EW~ -> (0,3)P:A:W -> warp -> (2,0)P:A:E -> (2,1)SG:C:EW -> (2,2)R:SW -> (3,2)W2:NS -> (4,2)NE -> (4,3)EW -> (4,4)G:W
    solvedLayout: [
      ['S:E', 'SK:C:EW', 'W1:EW~', 'P:A:W', '.'],
      ['NS', 'O', 'EW', 'O', 'SW'],
      ['P:A:E', 'SG:C:EW', 'R:SW', 'ES', 'NS'],
      ['.', 'O', 'W2:NS', 'WN', 'EW'],
      ['EW', 'NE', 'NE', 'EW', 'G:W'],
    ],
  },
  {
    id: 'bamboo_4',
    regionId: 'bamboo',
    order: 126,
    name: '18-4 竹林星空・6×6湯けむり特級',
    size: 6,
    emptyCount: 2,
    difficultyLabel: '特級 6×6',
    shuffleMoves: 15,
    rewardCoins: 215,
    navianId: 'mori',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: '渓谷グランド駅', w1: '月光竹林駅', w2: '秘湯テラス駅', goal: '星空温泉パレス駅' },
    // 6x6 clean path:
    // (0,0)S:E -> (0,1)R:EW -> (0,2)W1:EW -> (0,3)SW -> (1,3)RS:NS -> (2,3)NE -> (2,4)EW -> (2,5)SW -> (3,5)NS -> (4,5)WN -> (4,4)W2:EW -> (4,3)ES -> (5,3)NE -> (5,4)EW -> (5,5)G:W
    solvedLayout: [
      ['S:E', 'R:EW', 'W1:EW', 'SW', '.', 'SW'],
      ['NS', 'O', 'EW', 'SP:NS', 'ES', 'NS'],
      ['ES', 'EW', 'O', 'NE', 'EW', 'SW'],
      ['NS', 'O', 'EW', 'EW', 'O', 'NS'],
      ['.', 'EW', 'ES', 'ES', 'W2:EW', 'WN'],
      ['EW', 'NE', 'EW', 'NE', 'EW', 'G:W'],
    ],
  },

  // =========================================================
  // 新エリア⑲ 銀河ステーション特級 (4ステージ)
  // =========================================================
  {
    id: 'galaxy_1',
    regionId: 'galaxy',
    order: 127,
    name: '19-1 星雲ポートのスターブリッジ',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '宇宙上級 5×5',
    shuffleMoves: 13,
    rewardCoins: 185,
    navianId: 'celeste',
    quizMode: 'from_navian',
    stationNames: { start: '星雲ポート駅', w1: '彗星ドッグ駅', w2: '光年テラス駅', goal: 'コスモ第1駅' },
    // (0,0)S:E -> (0,1)ST:A:EW -> (0,2)W1:SW -> (1,2)NS -> (2,2)SB:A:NE -> (2,3)O1:E -> (2,4)SW -> (3,4)W2:NS -> (4,4)G:N
    solvedLayout: [
      ['S:E', 'ST:A:EW', 'W1:SW', '.', 'SW'],
      ['NS', 'O', 'NS', 'O', 'NS'],
      ['ES', 'EW', 'SB:A:NE', 'O1:E', 'SW'],
      ['.', 'O', 'EW', 'WN', 'W2:NS'],
      ['EW', 'NE', 'EW', 'EW', 'G:N'],
    ],
  },
  {
    id: 'galaxy_2',
    regionId: 'galaxy',
    order: 128,
    name: '19-2 ダブルワープ銀河回廊',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '宇宙上級 5×5',
    shuffleMoves: 14,
    rewardCoins: 200,
    navianId: 'hoshi',
    quizMode: 'from_navian',
    stationNames: { start: 'コスモ第1駅', w1: '土星リング駅', w2: 'アンドロメダ駅', goal: '星雲中央駅' },
    // (0,0)S:E -> (0,1)W1:EW -> (0,2)P:A:W -> warp A -> (2,4)P:A:W -> (2,3)R:EW -> (2,2)P:B:E -> warp B -> (4,0)P:B:E -> (4,1)O1:E -> (4,2)W2:EW -> (4,3)EW -> (4,4)G:W
    solvedLayout: [
      ['S:E', 'W1:EW', 'P:A:W', '.', 'SW'],
      ['NS', 'O', 'EW', 'O', 'NS'],
      ['ES', 'EW', 'P:B:E', 'R:EW', 'P:A:W'],
      ['.', 'O', 'NS', 'O', 'WN'],
      ['P:B:E', 'O1:E', 'W2:EW', 'EW', 'G:W'],
    ],
  },
  {
    id: 'galaxy_3',
    regionId: 'galaxy',
    order: 129,
    name: '19-3 流星分岐のボーナス軌道',
    size: 5,
    emptyCount: 2,
    difficultyLabel: '宇宙特級 5×5',
    shuffleMoves: 14,
    rewardCoins: 220,
    navianId: 'celeste',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    isSpecialStage: true,
    specialEventType: 'gold_roulette',
    bonusBranchCoins: 110,
    stationNames: { start: '星雲中央駅', w1: '流星ポイント駅', w2: '新星合流駅', goal: 'ミルキーウェイ駅' },
    // (0,0)S:E -> (0,1)W1:EW -> (0,2)BJ:W:E:S
    //   Standard: (0,3)R:EW -> (0,4)SW -> (1,4)O1:S -> (2,4)SWN -> (3,4)W2:NS -> (4,4)G:N
    //   Bonus: (1,2)NS -> (2,2)NE -> (2,3)SE:EW -> (2,4)SWN -> (3,4)W2:NS -> (4,4)G:N
    solvedLayout: [
      ['S:E', 'W1:EW', 'BJ:W:E:S', 'R:EW', 'SW'],
      ['.', 'O', 'NS', 'O', 'O1:S'],
      ['EW', 'ES', 'NE', 'SE:EW', 'SWN'],
      ['NS', 'WN', 'O', 'EW', 'W2:NS'],
      ['.', 'NE', 'EW', 'EW', 'G:N'],
    ],
  },
  {
    id: 'galaxy_4',
    regionId: 'galaxy',
    order: 130,
    name: '19-4 銀河ステーション・グランド特級',
    size: 6,
    emptyCount: 2,
    difficultyLabel: '🌌最上級 6×6',
    shuffleMoves: 16,
    rewardCoins: 260,
    navianId: 'hoshi',
    quizMode: 'help_navian',
    hasGateQuiz: true,
    stationNames: { start: 'ミルキーウェイ駅', w1: '星光ゲート駅', w2: '銀河展望ドーム駅', goal: 'グランド銀河ステーション' },
    // 6x6 clean path:
    // (0,0)S:E -> (0,1)ST:A:EW -> (0,2)W1:EW -> (0,3)P:A:W
    // Warp A -> (2,0)P:A:E -> (2,1)SB:A:EW -> (2,2)R:SW -> (3,2)NS -> (4,2)W2:NE -> (4,3)O1:E -> (4,4)SW -> (5,4)NE -> (5,5)G:W
    solvedLayout: [
      ['S:E', 'ST:A:EW', 'W1:EW', 'P:A:W', '.', 'SW'],
      ['NS', 'O', 'EW', 'O', 'ES', 'NS'],
      ['P:A:E', 'SB:A:EW', 'R:SW', 'ES', 'WN', 'EW'],
      ['.', 'O', 'NS', 'O', 'EW', 'NS'],
      ['EW', 'ES', 'W2:NE', 'O1:E', 'SW', 'WN'],
      ['EW', 'NE', 'EW', 'O', 'NE', 'G:W'],
    ],
  },
];
