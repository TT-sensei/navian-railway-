import { SaveData, TrainColorId } from './types';
import { REGIONS, STAGES } from './data/stages';
import { NAVIANS } from './data/navians';
import { OUTING_MISSIONS } from './data/missions';
import { ALL_BADGES } from './data/collection';
import { SPECIAL_SCHEDULES } from './data/specialSchedules';
import { ROUTE_BRANCH_POINTS } from './data/routes';

const VALID_STAGE_IDS = new Set(STAGES.map((s) => s.id));
const VALID_REGION_IDS = new Set(REGIONS.map((r) => r.id));
const VALID_NAVIAN_IDS = new Set(NAVIANS.map((n) => n.id));
const VALID_MISSION_IDS = new Set(OUTING_MISSIONS.map((m) => m.id));
const VALID_BADGE_IDS = new Set(ALL_BADGES.map((b) => b.id));
const VALID_SCHEDULE_IDS = new Set(SPECIAL_SCHEDULES.map((s) => s.id));
const VALID_BRANCH_IDS = new Map(
  ROUTE_BRANCH_POINTS.map((bp) => [bp.id, new Set(bp.options.map((o) => o.id))])
);

/** 文字列配列から、有効なIDだけを重複なしで残す */
function validIds(raw: unknown, valid: Set<string>): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((s): s is string => typeof s === 'string' && valid.has(s)))];
}

const SAVE_KEY = 'navian_railway_save_v1';
const memoryFallback = new Map<string, string>();

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 8,
  coins: 40,
  unlockedStageIds: ['meadow_1'],
  clearedStageIds: [],
  collectedNavianIds: ['leaf'],
  trainLevel: 1,
  equippedTrainModel: 1,
  equippedColor: 'classic_red',
  unlockedColors: ['classic_red'],
  assignedSeats: ['leaf', null, null, null, null, null],
  stationLevels: {},
  muted: false,
  playMode: 'normal',
  missionProgress: {},
  claimedMissionIds: [],
  earnedBadgeIds: [],
  currentRushStreak: 0,
  bestRushStreak: 0,
  specialEventsCleared: [],
  totalSpecialEvents: 0,
  routeChoices: {},
  branchRoutesCleared: 0,
  specialScheduleClears: {},
  specialScheduleStamps: [],
  totalSpecialSchedulesCleared: 0,
};

function sanitizeSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const obj = raw as Partial<SaveData>;
  const validColors: TrainColorId[] = [
    'classic_red',
    'emerald_voyage',
    'royal_blue',
    'sunshine_gold',
    'sakura_pink',
    'sunset_amber',
    'starlight_violet',
    'strawberry_macaron',
    'ancient_gold',
    'rainbow_prism',
    'midnight_galaxy',
    'mint_cream',
    'golden_festival',
    'lucky_starlight',
    'starlight_night',
    'sunrise_caramel',
    'winter_illumination',
    'blossom_gold',
  ];

  const trainLevel: 1 | 2 | 3 = obj.trainLevel === 2 || obj.trainLevel === 3 ? obj.trainLevel : 1;
  const rawModel = obj.equippedTrainModel === 1 || obj.equippedTrainModel === 2 || obj.equippedTrainModel === 3
    ? obj.equippedTrainModel
    : trainLevel;
  const equippedTrainModel: 1 | 2 | 3 = (Math.min(rawModel, trainLevel) as 1 | 2 | 3);


  const defaultOpenIds = ['meadow_1'];
  const unlockedStages = validIds(obj.unlockedStageIds, VALID_STAGE_IDS);
  if (unlockedStages.length === 0) unlockedStages.push(...defaultOpenIds);
  // 旧版でIDが重複していた追加ステージ（deepsea_4等）を、前の駅クリア済みなら解放する
  const clearedForMigration = Array.isArray(obj.clearedStageIds) ? obj.clearedStageIds : [];
  for (const [prev, next] of [
    ['deepsea_3', 'deepsea_4'],
    ['skyway_3', 'skyway_4'],
    ['sweets_3', 'sweets_4'],
    ['ruins_3', 'ruins_4'],
    ['rainbow_4', 'rainbow_5'],
  ] as const) {
    if (clearedForMigration.includes(prev) && !unlockedStages.includes(next)) unlockedStages.push(next);
  }

  const collectedNavians = validIds(obj.collectedNavianIds, VALID_NAVIAN_IDS);
  if (!collectedNavians.includes('leaf')) collectedNavians.unshift('leaf');

  // 座席は「所持している有効なナビアン」だけ。重複乗車も除く
  const seated = new Set<string>();
  const seats: (string | null)[] = Array.isArray(obj.assignedSeats)
    ? obj.assignedSeats.slice(0, 6).map((s) => {
        if (typeof s === 'string' && collectedNavians.includes(s) && !seated.has(s)) {
          seated.add(s);
          return s;
        }
        return null;
      })
    : [...DEFAULT_SAVE.assignedSeats];
  while (seats.length < 6) seats.push(null);

  const stationLevels: Record<string, 1 | 2 | 3> = {};
  if (obj.stationLevels && typeof obj.stationLevels === 'object') {
    for (const [k, v] of Object.entries(obj.stationLevels)) {
      if (VALID_REGION_IDS.has(k) && (v === 1 || v === 2 || v === 3)) {
        stationLevels[k] = v;
      }
    }
  }

  const missionProgress: Record<string, number> = {};
  if (obj.missionProgress && typeof obj.missionProgress === 'object') {
    for (const [k, v] of Object.entries(obj.missionProgress)) {
      if (VALID_MISSION_IDS.has(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        missionProgress[k] = Math.floor(v);
      }
    }
  }

  const routeChoices: Record<string, string> = {};
  if (obj.routeChoices && typeof obj.routeChoices === 'object') {
    for (const [k, v] of Object.entries(obj.routeChoices)) {
      if (typeof v === 'string' && VALID_BRANCH_IDS.get(k)?.has(v)) routeChoices[k] = v;
    }
  }

  const specialScheduleClears: Record<string, number> = {};
  if (obj.specialScheduleClears && typeof obj.specialScheduleClears === 'object') {
    for (const [k, v] of Object.entries(obj.specialScheduleClears)) {
      if (VALID_SCHEDULE_IDS.has(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        specialScheduleClears[k] = Math.floor(v);
      }
    }
  }

  // 既存ユーザーが明示的に選んだモードは保持し、新規・旧形式データはじっくりを初期値にする
  const isV4 = typeof obj.schemaVersion === 'number' && obj.schemaVersion >= 4;
  const playMode = isV4 && obj.playMode === 'rush' ? 'rush' : 'normal';

  return {
    ...structuredClone(DEFAULT_SAVE),
    schemaVersion: 8,
    coins: Number.isFinite(obj.coins) && (obj.coins as number) >= 0 ? Math.floor(obj.coins as number) : DEFAULT_SAVE.coins,
    unlockedStageIds: unlockedStages,
    clearedStageIds: validIds(obj.clearedStageIds, VALID_STAGE_IDS),
    collectedNavianIds: collectedNavians,
    trainLevel,
    equippedTrainModel,
    equippedColor: validColors.includes(obj.equippedColor as TrainColorId)
      ? (obj.equippedColor as TrainColorId)
      : 'classic_red',
    unlockedColors: (() => {
      const colors = Array.isArray(obj.unlockedColors)
        ? [...new Set(obj.unlockedColors.filter((c): c is TrainColorId => validColors.includes(c as TrainColorId)))]
        : [];
      if (!colors.includes('classic_red')) colors.unshift('classic_red');
      return colors;
    })(),
    assignedSeats: seats,
    stationLevels,
    muted: Boolean(obj.muted),
    playMode,
    missionProgress,
    claimedMissionIds: validIds(obj.claimedMissionIds, VALID_MISSION_IDS),
    earnedBadgeIds: validIds(obj.earnedBadgeIds, VALID_BADGE_IDS),
    currentRushStreak: Number.isFinite(obj.currentRushStreak) && (obj.currentRushStreak as number) >= 0
      ? Math.floor(obj.currentRushStreak as number)
      : 0,
    bestRushStreak: Number.isFinite(obj.bestRushStreak) && (obj.bestRushStreak as number) >= 0
      ? Math.floor(obj.bestRushStreak as number)
      : 0,
    specialEventsCleared: validIds(obj.specialEventsCleared, VALID_STAGE_IDS),
    totalSpecialEvents: Number.isFinite(obj.totalSpecialEvents) && (obj.totalSpecialEvents as number) >= 0
      ? Math.floor(obj.totalSpecialEvents as number)
      : 0,
    routeChoices,
    branchRoutesCleared: Number.isFinite(obj.branchRoutesCleared) && (obj.branchRoutesCleared as number) >= 0
      ? Math.floor(obj.branchRoutesCleared as number)
      : 0,
    specialScheduleClears,
    specialScheduleStamps: validIds(obj.specialScheduleStamps, VALID_SCHEDULE_IDS),
    totalSpecialSchedulesCleared:
      Number.isFinite(obj.totalSpecialSchedulesCleared) && (obj.totalSpecialSchedulesCleared as number) >= 0
        ? Math.floor(obj.totalSpecialSchedulesCleared as number)
        : 0,
  };
}

function readLocalFallback(): unknown {
  try {
    const str = window.localStorage.getItem(SAVE_KEY);
    return str ? JSON.parse(str) : null;
  } catch {
    const str = memoryFallback.get(SAVE_KEY);
    return str ? JSON.parse(str) : null;
  }
}

function writeLocalFallback(data: SaveData): void {
  const serialized = JSON.stringify(data);
  try {
    window.localStorage.setItem(SAVE_KEY, serialized);
  } catch {
    memoryFallback.set(SAVE_KEY, serialized);
  }
}

export async function loadSaveData(): Promise<SaveData> {
  const storage = window.pillowfort?.storage;
  if (storage) {
    try {
      const raw = await Promise.race([
        storage.get<SaveData>(SAVE_KEY, undefined),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 500)),
      ]);
      if (raw) return sanitizeSave(raw);
    } catch {
      // Fall through to default/local
    }
  }
  return sanitizeSave(readLocalFallback());
}

export function persistSaveData(data: SaveData): void {
  const storage = window.pillowfort?.storage;
  if (storage) {
    void storage.set(SAVE_KEY, data).catch(() => {
      writeLocalFallback(data);
    });
  } else {
    writeLocalFallback(data);
  }
}

export function registerAutoSave(getSnapshot: () => SaveData): () => void {
  const storage = window.pillowfort?.storage;
  if (storage?.onAutoSave) {
    return storage.onAutoSave(
      () => ({ [SAVE_KEY]: getSnapshot() }),
      { intervalMs: 12000 }
    );
  }
  const onHide = () => writeLocalFallback(getSnapshot());
  window.addEventListener('pagehide', onHide);
  return () => window.removeEventListener('pagehide', onHide);
}
