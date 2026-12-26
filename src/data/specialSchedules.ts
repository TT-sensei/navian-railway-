import { SpecialScheduleDef, StageDef } from '../types';

/** Rotation slot duration: 30 minutes per featured limited-time express */
export const SCHEDULE_SLOT_MS = 30 * 60 * 1000;

export const SPECIAL_SCHEDULES: SpecialScheduleDef[] = [
  {
    id: 'sched_starlight',
    name: '星降る夜行特急',
    subtitle: '満天の銀河をワープで駆ける、ロマンチックな夜行特別便！',
    timeSlotLabel: '夜行タイム・銀河便',
    icon: '🌌',
    themeColor: '#3b4fd4',
    accentColor: '#ffe37a',
    badgeId: 'badge_schedule_starlight',
    badgeIcon: '🌠',
    badgeName: '星降る夜行スタンプ',
    unlockColor: 'starlight_night',
    bonusCoins: 150,
    featuredMultiplier: 1.5,
    region: {
      id: 'sched_starlight',
      order: 101,
      name: '🌌 星降る夜行特急',
      subtitle: '満天の星空と銀河ワープ回廊',
      themeColor: '#3b4fd4',
      groundColor: '#1b2054',
      groundAccent: '#12163b',
      mapX: 0.5,
      mapY: 0.5,
      navianId: 'hoshi',
      gimmickLabel: '⏰ 特別ダイヤ：星スイッチ＆銀河ワープ！',
      isSpecialRegion: true,
    },
    stage: {
      id: 'schedule_starlight_1',
      regionId: 'sched_starlight',
      order: 101,
      name: '⏰ 星降る夜行特急・銀河ライン',
      size: 5,
      emptyCount: 2,
      difficultyLabel: '⏰特別ダイヤ 5×5',
      shuffleMoves: 13,
      rewardCoins: 180,
      navianId: 'hoshi',
      quizMode: 'from_navian',
      isSpecialStage: true,
      specialEventType: 'gold_roulette',
      bonusBranchCoins: 90,
      stationNames: {
        start: '星空ターミナル',
        w1: '流星ホーム駅',
        w2: '天の川展望駅',
        goal: '銀河ドーム駅',
      },
      // Path:
      // (0,0)S:E -> (0,1)EW -> (0,2)ST:A:SW -> (1,2)W1:NS -> (2,2)P:A:N
      // Warp A -> (0,4)P:A:S -> (1,4)NS -> (2,4)SW -> (2,3)SE:EW -> (2,2)? No, let's keep strictly non-overlapping!
      // Clean path:
      // (0,0)S:E -> (0,1)ST:A:EW -> (0,2)W1:EW -> (0,3)P:A:W
      // Warp A -> (2,0)P:A:E -> (2,1)SE:EW -> (2,2)SB:A:SW -> (3,2)NS -> (4,2)W2:NE -> (4,3)EW -> (4,4)G:W
      solvedLayout: [
        ['S:E', 'ST:A:EW', 'W1:EW', 'P:A:W', '.'],
        ['EW', 'O', 'NS', 'O', 'SW'],
        ['P:A:E', 'SE:EW', 'SB:A:SW', 'ES', 'NS'],
        ['NE', 'EW', 'NS', 'WN', 'O'],
        ['.', 'ES', 'W2:NE', 'EW', 'G:W'],
      ],
    },
  },
  {
    id: 'sched_sweets',
    name: '朝焼けのスイーツ急行',
    subtitle: '焼きたてパンと苺クリームの香り！朝陽を浴びて走るスイーツ特別便！',
    timeSlotLabel: 'モーニング・スイーツ便',
    icon: '🌅',
    themeColor: '#f06543',
    accentColor: '#ffd89e',
    badgeId: 'badge_schedule_sweets',
    badgeIcon: '🥐',
    badgeName: '朝焼けスイーツスタンプ',
    unlockColor: 'sunrise_caramel',
    bonusCoins: 140,
    featuredMultiplier: 1.5,
    region: {
      id: 'sched_sweets',
      order: 102,
      name: '🌅 朝焼けのスイーツ急行',
      subtitle: '朝焼けピンクの空とキャラメル線路',
      themeColor: '#f06543',
      groundColor: '#ffe0cc',
      groundAccent: '#f7c5a8',
      mapX: 0.5,
      mapY: 0.5,
      navianId: 'milky',
      gimmickLabel: '⏰ 特別ダイヤ：回転ギア＆スイーツ信号停車！',
      isSpecialRegion: true,
    },
    stage: {
      id: 'schedule_sweets_1',
      regionId: 'sched_sweets',
      order: 102,
      name: '⏰ 朝焼けのスイーツ急行・カフェ線',
      size: 5,
      emptyCount: 2,
      difficultyLabel: '⏰特別ダイヤ 5×5',
      shuffleMoves: 12,
      rewardCoins: 175,
      navianId: 'milky',
      quizMode: 'from_navian',
      isSpecialStage: true,
      specialEventType: 'festival_chest',
      bonusBranchCoins: 85,
      stationNames: {
        start: '朝焼けベーカリー駅',
        w1: 'キャラメル広場駅',
        w2: 'いちごパフェ駅',
        goal: 'サンライズカフェ駅',
      },
      // Clean path:
      // (0,0)S:E -> (0,1)R:EW -> (0,2)W1:SW -> (1,2)NS -> (2,2)R:NE -> (2,3)SE:EW -> (2,4)SW -> (3,4)NS -> (4,4)WN -> (4,3)W2:EW -> (4,2)EW -> (4,1)NE -> (3,1)NS? No, go straight to goal:
      // (0,0)S:E -> (0,1)R:EW -> (0,2)W1:SW -> (1,2)RS:NS -> (2,2)R:NE -> (2,3)SE:EW -> (2,4)SW -> (3,4)W2:NS -> (4,4)G:N
      solvedLayout: [
        ['S:E', 'R:EW', 'W1:SW', '.', 'SW'],
        ['EW', 'O', 'SP:NS', 'ES', 'NS'],
        ['NE', 'EW', 'R:NE', 'SE:EW', 'SW'],
        ['.', 'O', 'EW', 'WN', 'W2:NS'],
        ['EW', 'NE', 'EW', 'EW', 'G:N'],
      ],
    },
  },
  {
    id: 'sched_winter',
    name: '冬のイルミネーション特別便',
    subtitle: '雪の夜空に黄金の光がきらめく！切替分岐でツリー広場へ寄り道できるよ！',
    timeSlotLabel: 'ウィンター・イルミ便',
    icon: '🎄',
    themeColor: '#2589d8',
    accentColor: '#ffe066',
    badgeId: 'badge_schedule_winter',
    badgeIcon: '🎄',
    badgeName: 'イルミネーション特別スタンプ',
    unlockColor: 'winter_illumination',
    bonusCoins: 160,
    featuredMultiplier: 1.5,
    region: {
      id: 'sched_winter',
      order: 103,
      name: '🎄 冬のイルミネーション特別便',
      subtitle: '白銀の街並みと黄金のイルミネーション',
      themeColor: '#2589d8',
      groundColor: '#d0e8fa',
      groundAccent: '#b0d6f5',
      mapX: 0.5,
      mapY: 0.5,
      navianId: 'snow',
      gimmickLabel: '⏰ 特別ダイヤ：切替分岐＆ワープイルミ！',
      isSpecialRegion: true,
    },
    stage: {
      id: 'schedule_winter_1',
      regionId: 'sched_winter',
      order: 103,
      name: '⏰ 冬のイルミネーション・ツリー号',
      size: 5,
      emptyCount: 2,
      difficultyLabel: '⏰特別ダイヤ 5×5',
      shuffleMoves: 13,
      rewardCoins: 190,
      navianId: 'snow',
      quizMode: 'help_navian',
      hasGateQuiz: true,
      isSpecialStage: true,
      specialEventType: 'gold_roulette',
      bonusBranchCoins: 100,
      stationNames: {
        start: 'スノーライト駅',
        w1: '光の並木道駅',
        w2: 'ツリー広場駅',
        goal: 'クリスタル大聖堂駅',
      },
      // Path with branch junction (standard & bonus both reach goal!):
      // (0,0)S:E -> (0,1)W1:EW -> (0,2)BJ:W:E:S
      //   Standard (E): (0,3)EW -> (0,4)SW -> (1,4)O1:S -> (2,4)SWN -> (3,4)W2:NS -> (4,4)G:N
      //   Bonus (S): (1,2)NS -> (2,2)NE -> (2,3)SE:EW -> (2,4)SWN -> (3,4)W2:NS -> (4,4)G:N
      solvedLayout: [
        ['S:E', 'W1:EW', 'BJ:W:E:S', 'EW', 'SW'],
        ['.', 'O', 'NS', 'O', 'O1:S'],
        ['EW', 'ES', 'NE', 'SE:EW', 'SWN'],
        ['NS', 'WN', 'O', 'EW', 'W2:NS'],
        ['.', 'NE', 'EW', 'EW', 'G:N'],
      ],
    },
  },
  {
    id: 'sched_sakura',
    name: '春風の桜吹雪ライナー',
    subtitle: '水面に舞う花びらと水上橋！爽やかな春風を浴びて走る特別ライナー！',
    timeSlotLabel: 'スプリング・桜吹雪便',
    icon: '🌸',
    themeColor: '#e0538b',
    accentColor: '#ffe3ef',
    badgeId: 'badge_schedule_sakura',
    badgeIcon: '🌸',
    badgeName: '桜吹雪特別スタンプ',
    unlockColor: 'blossom_gold',
    bonusCoins: 155,
    featuredMultiplier: 1.5,
    region: {
      id: 'sched_sakura',
      order: 104,
      name: '🌸 春風の桜吹雪ライナー',
      subtitle: '満開の桜並木と花びらの水上橋',
      themeColor: '#e0538b',
      groundColor: '#ffdbe9',
      groundAccent: '#f5bcd4',
      mapX: 0.5,
      mapY: 0.5,
      navianId: 'leaf',
      gimmickLabel: '⏰ 特別ダイヤ：水上橋＆一方通行＆回転ギア！',
      isSpecialRegion: true,
    },
    stage: {
      id: 'schedule_sakura_1',
      regionId: 'sched_sakura',
      order: 104,
      name: '⏰ 春風の桜吹雪ライナー・花見線',
      size: 5,
      emptyCount: 2,
      difficultyLabel: '⏰特別ダイヤ 5×5',
      shuffleMoves: 13,
      rewardCoins: 185,
      navianId: 'leaf',
      quizMode: 'from_navian',
      isSpecialStage: true,
      specialEventType: 'festival_chest',
      bonusBranchCoins: 95,
      stationNames: {
        start: '桜並木スタート駅',
        w1: '花見橋駅',
        w2: '春風テラス駅',
        goal: '満開パレス駅',
      },
      // Clean path:
      // (0,0)S:S -> (1,0)NS~ -> (2,0)NE -> (2,1)W1:EW~ -> (2,2)O1:E -> (2,3)R:SW -> (3,3)NS~ -> (4,3)W2:WN -> (4,2)? Wait:
      // Let's trace carefully:
      // (0,0)S:S -> (1,0)NS~ -> (2,0)NE -> (2,1)W1:EW~ -> (2,2)O1:E -> (2,3)SE:EW~ -> (2,4)R:SW -> (3,4)W2:NS -> (4,4)G:N
      solvedLayout: [
        ['S:S', 'EW', 'O', '.', 'SW'],
        ['NS~', 'ES', 'EW~', 'SW', 'NS'],
        ['NE', 'W1:EW~', 'O1:E', 'SE:EW~', 'R:SW'],
        ['.', 'NS', 'O', 'WN', 'W2:NS'],
        ['EW', 'NE', 'EW', 'EW', 'G:N'],
      ],
    },
  },
];

export function getSpecialScheduleById(id: string): SpecialScheduleDef | undefined {
  return SPECIAL_SCHEDULES.find((s) => s.id === id);
}

export function getSpecialScheduleByStageId(stageId: string): SpecialScheduleDef | undefined {
  return SPECIAL_SCHEDULES.find((s) => s.stage.id === stageId);
}

export function getAllSpecialScheduleStages(): StageDef[] {
  return SPECIAL_SCHEDULES.map((s) => s.stage);
}

export interface ActiveScheduleInfo {
  featured: SpecialScheduleDef;
  featuredIndex: number;
  remainingMs: number;
  remainingFormatted: string;
  nextSchedule: SpecialScheduleDef;
}

export function getActiveScheduleInfo(nowMs = Date.now()): ActiveScheduleInfo {
  const slotIndex = Math.floor(nowMs / SCHEDULE_SLOT_MS);
  const featuredIndex = ((slotIndex % SPECIAL_SCHEDULES.length) + SPECIAL_SCHEDULES.length) % SPECIAL_SCHEDULES.length;
  const nextIndex = (featuredIndex + 1) % SPECIAL_SCHEDULES.length;
  const elapsedInSlot = ((nowMs % SCHEDULE_SLOT_MS) + SCHEDULE_SLOT_MS) % SCHEDULE_SLOT_MS;
  const remainingMs = Math.max(0, SCHEDULE_SLOT_MS - elapsedInSlot);
  const totalSec = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const remainingFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return {
    featured: SPECIAL_SCHEDULES[featuredIndex],
    featuredIndex,
    remainingMs,
    remainingFormatted,
    nextSchedule: SPECIAL_SCHEDULES[nextIndex],
  };
}
