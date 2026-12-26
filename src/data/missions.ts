import { OutingMissionDef, SaveData } from '../types';

export const OUTING_MISSIONS: OutingMissionDef[] = [
  {
    id: 'm_leaf_outing',
    navianId: 'leaf',
    title: 'リーフンとおでかけ！',
    requestText: 'ぼくを列車に乗せて、どこかの駅を1回クリアしてほしいな！いっしょに旅しよう！',
    kind: 'bring_navian',
    targetNavianId: 'leaf',
    target: 1,
    reward: {
      coins: 60,
      badgeId: 'badge_leaf_trip',
      badgeIcon: '🌿',
      badgeName: '草原の相棒バッジ',
    },
  },
  {
    id: 'm_rush_first',
    navianId: 'celeste',
    title: 'はじめてのドキドキ運転！',
    requestText: 'ドキドキモードで駅を1回クリアして、カッコいい運転を見せてよ！',
    kind: 'rush_clear',
    target: 1,
    reward: {
      coins: 70,
      badgeId: 'badge_rush_debut',
      badgeIcon: '⚡',
      badgeName: 'ドキドキ運転士バッジ',
    },
  },
  {
    id: 'm_no_hint',
    navianId: 'aqua',
    title: 'ヒントなしで名運転！',
    requestText: 'ヒントを1回も使わずにステージをクリアしてみよう！きみならできるよ！',
    kind: 'no_hint_clear',
    target: 1,
    reward: {
      coins: 75,
      badgeId: 'badge_no_hint',
      badgeIcon: '🧭',
      badgeName: 'ひらめき車掌バッジ',
    },
  },
  {
    id: 'm_quiz_starter',
    navianId: 'star',
    title: '学習クイズに挑戦！',
    requestText: '学習クイズ（駅のクイズや特訓クイズ）に合計3問せいかいしよう！',
    kind: 'quiz_correct',
    target: 3,
    reward: {
      coins: 80,
      badgeId: 'badge_quiz_3',
      badgeIcon: '📚',
      badgeName: 'ものしり見習いバッジ',
    },
  },
  {
    id: 'm_fast_moves',
    navianId: 'rock',
    title: 'ぴったりエコ運転！',
    requestText: '12手以内で駅をクリアしてみよう！ムダのない線路づくりが見たいぞ！',
    kind: 'fast_moves_clear',
    maxMoves: 12,
    target: 1,
    reward: {
      coins: 90,
      badgeId: 'badge_fast_moves',
      badgeIcon: '⏱️',
      badgeName: 'スピード保線バッジ',
      unlockColor: 'sunset_amber',
    },
  },
  {
    id: 'm_clockwork_visit',
    navianId: 'clock',
    title: 'からくり時計台へ出発！',
    requestText: '「からくり時計台」の駅を1回クリアして、黄金の歯車を見においでよ！',
    kind: 'region_clear',
    targetRegionId: 'clockwork',
    target: 1,
    reward: {
      coins: 90,
      badgeId: 'badge_clockwork',
      badgeIcon: '⚙️',
      badgeName: 'からくり技師バッジ',
    },
  },
  {
    id: 'm_volcano_visit',
    navianId: 'magma',
    title: 'マグマ火山を駆け抜けろ！',
    requestText: '「マグマ火山」の駅を1回クリアしよう！熱い溶岩ブリッジを渡るんだ！',
    kind: 'region_clear',
    targetRegionId: 'volcano',
    target: 1,
    reward: {
      coins: 95,
      badgeId: 'badge_volcano',
      badgeIcon: '🌋',
      badgeName: '溶岩突破バッジ',
    },
  },
  {
    id: 'm_rush_ace',
    navianId: 'flame',
    title: 'ドキドキ特急エース！',
    requestText: 'ドキドキモードで合計3回クリアを目指そう！ボイラー全開だ！',
    kind: 'rush_clear',
    target: 3,
    reward: {
      coins: 120,
      badgeId: 'badge_rush_ace',
      badgeIcon: '🔥',
      badgeName: '特急エースバッジ',
    },
  },
  {
    id: 'm_deepsea_visit',
    navianId: 'pearl',
    title: '深海トンネル探検隊！',
    requestText: '「深海トンネル」の駅を1回クリアして、キラキラのサンゴを見に行こう！',
    kind: 'region_clear',
    targetRegionId: 'deepsea',
    target: 1,
    reward: {
      coins: 100,
      badgeId: 'badge_deepsea',
      badgeIcon: '🫧',
      badgeName: '深海たんけんバッジ',
    },
  },
  {
    id: 'm_aurora_visit',
    navianId: 'aurora',
    title: 'オーロラ星空の旅！',
    requestText: '「オーロラ星空」の駅を1回クリアしよう！銀河のワープを体験してね！',
    kind: 'region_clear',
    targetRegionId: 'aurora',
    target: 1,
    reward: {
      coins: 110,
      badgeId: 'badge_aurora',
      badgeIcon: '🌌',
      badgeName: '銀河トラベラーバッジ',
      unlockColor: 'starlight_violet',
    },
  },
  {
    id: 'm_clock_crew',
    navianId: 'clock',
    title: 'クロックンと時間旅行！',
    requestText: 'ぼくを客車に乗せて、どこかの駅を1回クリアしてほしいんだ！',
    kind: 'bring_navian',
    targetNavianId: 'clock',
    target: 1,
    reward: {
      coins: 110,
      badgeId: 'badge_clock_crew',
      badgeIcon: '🕰️',
      badgeName: '時の旅人バッジ',
    },
  },
  {
    id: 'm_quiz_master',
    navianId: 'hoshi',
    title: 'ナビアン鉄道の博識博士！',
    requestText: '学習クイズに合計10問せいかいしよう！星のように輝く知識の証だよ！',
    kind: 'quiz_correct',
    target: 10,
    reward: {
      coins: 150,
      badgeId: 'badge_quiz_10',
      badgeIcon: '🌟',
      badgeName: '鉄道博士バッジ',
    },
  },
  // === 新エリア＆多彩な追加ミッション ===
  {
    id: 'm_sweets_visit',
    navianId: 'milky',
    title: 'お菓子の国へスイーツ旅！',
    requestText: '「お菓子の国」の駅を1回クリアして、あま〜いケーキ駅に遊びにきてね！',
    kind: 'region_clear',
    targetRegionId: 'sweets',
    target: 1,
    reward: {
      coins: 120,
      badgeId: 'badge_sweets',
      badgeIcon: '🍰',
      badgeName: 'スイーツ特急バッジ',
      unlockColor: 'strawberry_macaron',
    },
  },
  {
    id: 'm_ruins_visit',
    navianId: 'relic',
    title: '古代遺跡のナゾを追え！',
    requestText: '「古代遺跡」の駅を1回クリアして、黄金石碑のスイッチを目覚めさせよう！',
    kind: 'region_clear',
    targetRegionId: 'ruins',
    target: 1,
    reward: {
      coins: 135,
      badgeId: 'badge_ruins',
      badgeIcon: '🏛️',
      badgeName: '古代探検家バッジ',
      unlockColor: 'ancient_gold',
    },
  },
  {
    id: 'm_rainbow_visit',
    navianId: 'prism',
    title: '虹の架け橋を駆け抜けろ！',
    requestText: '「虹の架け橋」の駅を1回クリアしよう！七色の限定カラーをプレゼントするよ！',
    kind: 'region_clear',
    targetRegionId: 'rainbow',
    target: 1,
    reward: {
      coins: 160,
      badgeId: 'badge_rainbow',
      badgeIcon: '🌈',
      badgeName: 'レインボー車掌バッジ',
      unlockColor: 'rainbow_prism',
    },
  },
  {
    id: 'm_rush_streak_2',
    navianId: 'celeste',
    title: 'ドキドキ2連勝チャレンジ！',
    requestText: 'ドキドキモードで脱線せずに2回連続クリアしよう！銀河カラーを贈るよ！',
    kind: 'rush_streak',
    target: 2,
    reward: {
      coins: 130,
      badgeId: 'badge_rush_streak_2',
      badgeIcon: '🌠',
      badgeName: '連勝スライダーバッジ',
      unlockColor: 'midnight_galaxy',
    },
  },
  {
    id: 'm_rush_streak_3',
    navianId: 'flame',
    title: 'ドキドキ3連勝マスター！',
    requestText: 'ドキドキモードで3回連続クリアに挑戦だ！真のスピード運転士を見せてくれ！',
    kind: 'rush_streak',
    target: 3,
    reward: {
      coins: 180,
      badgeId: 'badge_rush_streak_3',
      badgeIcon: '🏆',
      badgeName: '無敗特急マスターバッジ',
    },
  },
  {
    id: 'm_station_luxury_1',
    navianId: 'mori',
    title: '豪華駅舎を建てよう！',
    requestText: 'どこかのエリアの駅舎を豪華駅舎(★★以上)にグレードアップしてみよう！',
    kind: 'station_upgrade',
    target: 1,
    reward: {
      coins: 110,
      badgeId: 'badge_station_luxury',
      badgeIcon: '🏰',
      badgeName: '豪華駅長バッジ',
      unlockColor: 'mint_cream',
    },
  },
  {
    id: 'm_train_lvl2',
    navianId: 'rock',
    title: '冒険列車へパワーアップ！',
    requestText: '列車基地で列車をLEVEL 2「冒険列車」以上に強化してみよう！',
    kind: 'train_upgrade',
    target: 2,
    reward: {
      coins: 120,
      badgeId: 'badge_train_lvl2',
      badgeIcon: '🚂',
      badgeName: '車両ビルダーバッジ',
    },
  },
  {
    id: 'm_milky_crew',
    navianId: 'milky',
    title: 'ミルキーとスイーツおでかけ！',
    requestText: 'わたしを客車に乗せて、どこかの駅を1回クリアしてほしいな！',
    kind: 'bring_navian',
    targetNavianId: 'milky',
    target: 1,
    reward: {
      coins: 125,
      badgeId: 'badge_milky_crew',
      badgeIcon: '🍭',
      badgeName: 'キャンディ相棒バッジ',
    },
  },
  {
    id: 'm_prism_crew',
    navianId: 'prism',
    title: 'プリズンと七色の旅！',
    requestText: 'ぼくを客車に乗せて、どこかの駅を1回クリアしよう！虹色の思い出を作ろうね！',
    kind: 'bring_navian',
    targetNavianId: 'prism',
    target: 1,
    reward: {
      coins: 145,
      badgeId: 'badge_prism_crew',
      badgeIcon: '💎',
      badgeName: 'プリズム相棒バッジ',
    },
  },
  {
    id: 'm_stages_10',
    navianId: 'snow',
    title: 'めざせ10駅制覇の旅！',
    requestText: 'いろんなエリアの駅を合計10駅クリアしよう！世界が広がるよ！',
    kind: 'total_stages_clear',
    target: 10,
    reward: {
      coins: 170,
      badgeId: 'badge_stages_10',
      badgeIcon: '🗺️',
      badgeName: '大陸トラベラーバッジ',
    },
  },
  {
    id: 'm_navians_6',
    navianId: 'aqua',
    title: 'にぎやかナビアン仲間！',
    requestText: 'ナビアンの仲間を合計6体あつめよう！客車がどんどんにぎやかになるよ！',
    kind: 'collect_navians',
    target: 6,
    reward: {
      coins: 140,
      badgeId: 'badge_navians_6',
      badgeIcon: '🐾',
      badgeName: '人気者車掌バッジ',
    },
  },
  {
    id: 'm_quiz_grand',
    navianId: 'relic',
    title: '古代の知恵・クイズ15問！',
    requestText: '学習クイズに合計15問せいかいしよう！きみの知識は宝物だよ！',
    kind: 'quiz_correct',
    target: 15,
    reward: {
      coins: 200,
      badgeId: 'badge_quiz_15',
      badgeIcon: '📜',
      badgeName: '知恵の探検家バッジ',
    },
  },
  // === 分岐ルート・特別ダイヤ・新エリア追加ミッション ===
  {
    id: 'm_branch_first',
    navianId: 'leaf',
    title: '分岐ルートの旅へ出発！',
    requestText: '「次の目的地」分岐ルートを選んでステージを1回クリアしよう！旅の幅が広がるよ！',
    kind: 'branch_route_clear',
    target: 1,
    reward: {
      coins: 95,
      badgeId: 'badge_branch_pioneer',
      badgeIcon: '🔀',
      badgeName: '分岐パイオニアバッジ',
    },
  },
  {
    id: 'm_branch_master',
    navianId: 'hoshi',
    title: '気ままな分岐ルートマスター！',
    requestText: '分岐ルートを選んで合計3回クリアしよう！いろんな景色とごほうびに出会えるよ！',
    kind: 'branch_route_clear',
    target: 3,
    reward: {
      coins: 165,
      badgeId: 'badge_branch_master',
      badgeIcon: '🧭',
      badgeName: '自由な旅人バッジ',
    },
  },
  {
    id: 'm_schedule_first',
    navianId: 'aurora',
    title: '特別ダイヤに乗ってみよう！',
    requestText: '期間限定の「⏰ 特別ダイヤ」に挑戦して1回クリアしよう！限定スタンプがもらえるよ！',
    kind: 'special_schedule_clear',
    target: 1,
    reward: {
      coins: 120,
      badgeId: 'badge_schedule_rider',
      badgeIcon: '⏰',
      badgeName: '特別ダイヤ乗車バッジ',
    },
  },
  {
    id: 'm_schedule_master',
    navianId: 'celeste',
    title: '特別ダイヤ・特急マスター！',
    requestText: '期間限定の「⏰ 特別ダイヤ」を合計3回クリアしよう！真のダイヤ博士の証だよ！',
    kind: 'special_schedule_clear',
    target: 3,
    reward: {
      coins: 195,
      badgeId: 'badge_schedule_master',
      badgeIcon: '🎫',
      badgeName: '特別ダイヤマスターバッジ',
    },
  },
  {
    id: 'm_sakura_visit',
    navianId: 'leaf',
    title: 'さくら渓谷の花見特急！',
    requestText: '新エリア「さくら渓谷」の駅を1回クリアして、満開の桜並木を駆け抜けよう！',
    kind: 'region_clear',
    targetRegionId: 'sakura',
    target: 1,
    reward: {
      coins: 115,
      badgeId: 'badge_sakura_valley',
      badgeIcon: '🌸',
      badgeName: 'さくら渓谷バッジ',
    },
  },
  {
    id: 'm_coral_visit',
    navianId: 'aqua',
    title: 'サンゴ海岸リゾート特急！',
    requestText: '新エリア「サンゴ海岸リゾート」の駅を1回クリアして、南国の海風を感じよう！',
    kind: 'region_clear',
    targetRegionId: 'coral',
    target: 1,
    reward: {
      coins: 120,
      badgeId: 'badge_coral_resort',
      badgeIcon: '🏖️',
      badgeName: 'サンゴ海岸バッジ',
    },
  },
  {
    id: 'm_bamboo_visit',
    navianId: 'mori',
    title: '竹林温泉・星空渓谷の旅！',
    requestText: '新エリア「竹林温泉・星空渓谷」の駅を1回クリアして、湯けむり路線を満喫しよう！',
    kind: 'region_clear',
    targetRegionId: 'bamboo',
    target: 1,
    reward: {
      coins: 140,
      badgeId: 'badge_bamboo_onsen',
      badgeIcon: '🎋',
      badgeName: '竹林温泉バッジ',
    },
  },
  {
    id: 'm_galaxy_visit',
    navianId: 'celeste',
    title: '銀河ステーション特級へ！',
    requestText: '新エリア「銀河ステーション特級」の駅を1回クリアして、星雲の旅を制覇しよう！',
    kind: 'region_clear',
    targetRegionId: 'galaxy',
    target: 1,
    reward: {
      coins: 175,
      badgeId: 'badge_galaxy_station',
      badgeIcon: '🌌',
      badgeName: '銀河特級車掌バッジ',
    },
  },
  {
    id: 'm_stages_20',
    navianId: 'star',
    title: '大冒険！20駅制覇チャレンジ！',
    requestText: '新エリアも含めて合計20駅クリアしよう！ナビアン鉄道の伝説の運転士だ！',
    kind: 'total_stages_clear',
    target: 20,
    reward: {
      coins: 240,
      badgeId: 'badge_stages_20',
      badgeIcon: '👑',
      badgeName: '大冒険マスターバッジ',
    },
  },
];

export function getMissionById(id: string): OutingMissionDef | undefined {
  return OUTING_MISSIONS.find((m) => m.id === id);
}

export function getMissionProgress(save: SaveData, mission: OutingMissionDef): number {
  const stored = save.missionProgress[mission.id] ?? 0;
  if (mission.kind === 'quiz_correct') {
    return Math.min(mission.target, Math.max(stored, save.totalQuizCorrect));
  }
  if (mission.kind === 'rush_streak') {
    return Math.min(mission.target, Math.max(stored, save.bestRushStreak ?? 0));
  }
  if (mission.kind === 'station_upgrade') {
    const luxuryCount = Object.values(save.stationLevels).filter((lvl) => lvl >= 2).length;
    return Math.min(mission.target, Math.max(stored, luxuryCount));
  }
  if (mission.kind === 'train_upgrade') {
    return Math.min(mission.target, Math.max(stored, save.trainLevel));
  }
  if (mission.kind === 'total_stages_clear') {
    return Math.min(mission.target, Math.max(stored, save.clearedStageIds.length));
  }
  if (mission.kind === 'collect_navians') {
    return Math.min(mission.target, Math.max(stored, save.collectedNavianIds.length));
  }
  if (mission.kind === 'branch_route_clear') {
    return Math.min(mission.target, Math.max(stored, save.branchRoutesCleared ?? 0));
  }
  if (mission.kind === 'special_schedule_clear') {
    return Math.min(mission.target, Math.max(stored, save.totalSpecialSchedulesCleared ?? 0));
  }
  return Math.min(mission.target, stored);
}

export function isMissionClaimed(save: SaveData, missionId: string): boolean {
  return save.claimedMissionIds.includes(missionId);
}

export function isMissionClaimable(save: SaveData, mission: OutingMissionDef): boolean {
  return !isMissionClaimed(save, mission.id) && getMissionProgress(save, mission) >= mission.target;
}

export function getClaimableMissions(save: SaveData): OutingMissionDef[] {
  return OUTING_MISSIONS.filter((m) => isMissionClaimable(save, m));
}
