import { OUTING_MISSIONS } from './missions';
import { NAVIANS, TRAIN_COLORS, TRAIN_LEVELS, TrainColorTheme } from './navians';
import { SPECIAL_SCHEDULES } from './specialSchedules';
import { REGIONS, STAGES } from './stages';
import { NavianDef, SaveData, TrainColorId } from '../types';

export interface BadgeCatalogItem {
  id: string;
  icon: string;
  name: string;
  category: 'mission' | 'special' | 'schedule';
  sourceTitle: string;
  description: string;
  unlockHint: string;
  navianId?: string;
  missionId?: string;
  scheduleId?: string;
  unlockColor?: TrainColorId;
}

export const SPECIAL_BADGES: BadgeCatalogItem[] = [
  {
    id: 'badge_special_gold',
    icon: '🏅',
    name: '黄金の招待状バッジ',
    category: 'special',
    sourceTitle: '幸運のゴールド駅イベント',
    description:
      'スペシャル駅「幸運のゴールド駅」でクローバーマンドラゴラの幸運ルーレットに挑戦した運転士に贈られる、きらめく黄金の招待状バッジ！',
    unlockHint: 'ワールドマップの「★ 幸運のゴールド駅」をクリアしてスペシャルイベントを達成しよう！',
    navianId: 'lucky',
    unlockColor: 'lucky_starlight',
  },
  {
    id: 'badge_special_festival',
    icon: '🏮',
    name: '祝祭ランタン勲章',
    category: 'special',
    sourceTitle: 'お祭りランタン駅イベント',
    description:
      'スペシャル駅「お祭りランタン駅」でランタンホタルの祝祭宝箱パレードを盛り上げた証のあたたかな勲章！',
    unlockHint: '東の新大陸の「★ お祭りランタン駅」をクリアしてスペシャルイベントを達成しよう！',
    navianId: 'matsuri',
    unlockColor: 'golden_festival',
  },
];

export const SCHEDULE_BADGES: BadgeCatalogItem[] = SPECIAL_SCHEDULES.map<BadgeCatalogItem>((sched) => ({
  id: sched.badgeId,
  icon: sched.badgeIcon,
  name: sched.badgeName,
  category: 'schedule',
  sourceTitle: `特別ダイヤ「${sched.name}」`,
  description: `期間限定の特別ダイヤ「${sched.name}」を完走した運転士に押される特製記念スタンプ！`,
  unlockHint: `ワールドマップの「⏰ 特別ダイヤ」から「${sched.name}」に挑戦してクリアしよう！`,
  navianId: sched.stage.navianId,
  scheduleId: sched.id,
  unlockColor: sched.unlockColor,
}));

export const ALL_BADGES: BadgeCatalogItem[] = [
  ...OUTING_MISSIONS.map<BadgeCatalogItem>((m) => ({
    id: m.reward.badgeId,
    icon: m.reward.badgeIcon,
    name: m.reward.badgeName,
    category: 'mission',
    sourceTitle: m.title,
    description: m.requestText,
    unlockHint: `おでかけミッション「${m.title}」を達成して報酬を受け取ろう！`,
    navianId: m.navianId,
    missionId: m.id,
    unlockColor: m.reward.unlockColor,
  })),
  ...SPECIAL_BADGES,
  ...SCHEDULE_BADGES,
];

const RARE_NAVIAN_BASE_IDS = ['lucky', 'matsuri', 'hoshi'];

export function isRareNavian(id: string): boolean {
  return RARE_NAVIAN_BASE_IDS.some((base) => id === base || id.startsWith(`${base}_`));
}

export function getNavianUnlockHint(nav: NavianDef): string {
  if (nav.homeRegionId === 'special_gold') {
    return 'ワールドマップ（西の大陸）のスペシャル駅「★ 幸運のゴールド駅」をクリアすると出会えるよ！';
  }
  if (nav.homeRegionId === 'special_festival') {
    return 'ワールドマップ（東の新大陸）のスペシャル駅「★ お祭りランタン駅」をクリアすると出会えるよ！';
  }
  if (nav.id.startsWith('hoshi')) {
    return '「ランダム分岐駅」や「銀河ステーション」の駅をクリアすると出会えるよ！';
  }
  return `「${nav.homeRegionName}」の駅をクリアすると、列車に乗って仲間になってくれるよ！`;
}

export function getTrainColorCategory(
  theme: TrainColorTheme
): { label: string; kind: 'shop' | 'mission' | 'special' | 'schedule' } {
  if (!theme.missionOnly) {
    return { label: theme.cost === 0 ? '初期カラー' : '列車基地ショップ', kind: 'shop' };
  }
  if (theme.scheduleOnly) {
    return { label: '⏰ 特別ダイヤ限定', kind: 'schedule' };
  }
  if (theme.id === 'golden_festival' || theme.id === 'lucky_starlight') {
    return { label: '★ スペシャル駅限定', kind: 'special' };
  }
  return { label: '🎯 ミッション限定', kind: 'mission' };
}

export interface CollectionStats {
  naviansOwned: number;
  naviansTotal: number;
  modelsOwned: number;
  modelsTotal: number;
  colorsOwned: number;
  colorsTotal: number;
  badgesOwned: number;
  badgesTotal: number;
  stagesCleared: number;
  stagesTotal: number;
  luxuryStations: number;
  regionsTotal: number;
  overallOwned: number;
  overallTotal: number;
  overallPercent: number;
}

export function computeCollectionStats(save: SaveData): CollectionStats {
  const naviansOwned = NAVIANS.filter((n) => save.collectedNavianIds.includes(n.id)).length;
  const naviansTotal = NAVIANS.length;

  const modelsOwned = save.trainLevel;
  const modelsTotal = Object.keys(TRAIN_LEVELS).length;

  const colorsOwned = TRAIN_COLORS.filter((c) => save.unlockedColors.includes(c.id)).length;
  const colorsTotal = TRAIN_COLORS.length;

  const badgesOwned = ALL_BADGES.filter((b) => save.earnedBadgeIds.includes(b.id)).length;
  const badgesTotal = ALL_BADGES.length;

  const stagesCleared = save.clearedStageIds.length;
  const stagesTotal = STAGES.length;

  const standardRegions = REGIONS.filter((r) => !r.isSpecialRegion);
  const luxuryStations = standardRegions.filter((r) => (save.stationLevels[r.id] ?? 1) >= 2).length;
  const regionsTotal = REGIONS.length;

  const overallOwned = naviansOwned + modelsOwned + colorsOwned + badgesOwned;
  const overallTotal = naviansTotal + modelsTotal + colorsTotal + badgesTotal;
  const overallPercent = overallTotal > 0 ? Math.round((overallOwned / overallTotal) * 100) : 0;

  return {
    naviansOwned,
    naviansTotal,
    modelsOwned,
    modelsTotal,
    colorsOwned,
    colorsTotal,
    badgesOwned,
    badgesTotal,
    stagesCleared,
    stagesTotal,
    luxuryStations,
    regionsTotal,
    overallOwned,
    overallTotal,
    overallPercent,
  };
}
