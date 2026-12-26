import { Grade, SaveData, Subject, TrainColorId } from './types';

const SAVE_KEY = 'navian_railway_save_v1';
const memoryFallback = new Map<string, string>();

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 7,
  coins: 40,
  unlockedStageIds: [
    'meadow_1',
    'clockwork_1',
    'volcano_1',
    'aurora_1',
    'deepsea_1',
    'skyway_1',
    'sweets_1',
    'ruins_1',
    'rainbow_1',
    'special_gold_1',
    'special_festival_1',
    'junction_1',
    'junction_2',
    'sakura_1',
    'coral_1',
    'bamboo_1',
    'galaxy_1',
  ],
  clearedStageIds: [],
  collectedNavianIds: ['leaf'],
  trainLevel: 1,
  equippedTrainModel: 1,
  equippedColor: 'classic_red',
  unlockedColors: ['classic_red'],
  assignedSeats: ['leaf', null, null, null, null, null],
  stationLevels: {},
  grade: 3,
  subject: 'sansu',
  totalQuizAnswered: 0,
  totalQuizCorrect: 0,
  missedQuestionIds: [],
  muted: false,
  playMode: 'rush',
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
  const validGrades: Grade[] = [1, 2, 3, 4, 5, 6];
  const validSubjects: Subject[] = ['kokugo', 'sansu', 'rika', 'shakai', 'eigo'];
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

  const seats = Array.isArray(obj.assignedSeats)
    ? obj.assignedSeats.slice(0, 6).map((s) => (typeof s === 'string' ? s : null))
    : [...DEFAULT_SAVE.assignedSeats];
  while (seats.length < 6) seats.push(null);

  const defaultOpenIds = [
    'meadow_1',
    'clockwork_1',
    'volcano_1',
    'aurora_1',
    'deepsea_1',
    'skyway_1',
    'sweets_1',
    'ruins_1',
    'rainbow_1',
    'special_gold_1',
    'special_festival_1',
    'junction_1',
    'junction_2',
    'sakura_1',
    'coral_1',
    'bamboo_1',
    'galaxy_1',
  ];
  const unlockedStages = Array.isArray(obj.unlockedStageIds) && obj.unlockedStageIds.length > 0
    ? obj.unlockedStageIds.filter((s): s is string => typeof s === 'string')
    : [...defaultOpenIds];
  for (const openId of defaultOpenIds) {
    if (!unlockedStages.includes(openId)) unlockedStages.push(openId);
  }

  const collectedNavians = Array.isArray(obj.collectedNavianIds) && obj.collectedNavianIds.length > 0
    ? obj.collectedNavianIds.filter((s): s is string => typeof s === 'string')
    : ['leaf'];
  if (!collectedNavians.includes('leaf')) collectedNavians.unshift('leaf');

  const stationLevels: Record<string, 1 | 2 | 3> = {};
  if (obj.stationLevels && typeof obj.stationLevels === 'object') {
    for (const [k, v] of Object.entries(obj.stationLevels)) {
      if (v === 1 || v === 2 || v === 3) {
        stationLevels[k] = v;
      }
    }
  }

  const missionProgress: Record<string, number> = {};
  if (obj.missionProgress && typeof obj.missionProgress === 'object') {
    for (const [k, v] of Object.entries(obj.missionProgress)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        missionProgress[k] = Math.floor(v);
      }
    }
  }

  const routeChoices: Record<string, string> = {};
  if (obj.routeChoices && typeof obj.routeChoices === 'object') {
    for (const [k, v] of Object.entries(obj.routeChoices)) {
      if (typeof v === 'string') routeChoices[k] = v;
    }
  }

  const specialScheduleClears: Record<string, number> = {};
  if (obj.specialScheduleClears && typeof obj.specialScheduleClears === 'object') {
    for (const [k, v] of Object.entries(obj.specialScheduleClears)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        specialScheduleClears[k] = Math.floor(v);
      }
    }
  }

  // Upgrade saves from schema < 4 so ドキドキモード becomes the default main mode
  const isV4 = typeof obj.schemaVersion === 'number' && obj.schemaVersion >= 4;
  const playMode = isV4 ? (obj.playMode === 'normal' ? 'normal' : 'rush') : 'rush';

  return {
    ...structuredClone(DEFAULT_SAVE),
    schemaVersion: 7,
    coins: Number.isFinite(obj.coins) && (obj.coins as number) >= 0 ? Math.floor(obj.coins as number) : DEFAULT_SAVE.coins,
    unlockedStageIds: unlockedStages,
    clearedStageIds: Array.isArray(obj.clearedStageIds)
      ? obj.clearedStageIds.filter((s): s is string => typeof s === 'string')
      : [],
    collectedNavianIds: collectedNavians,
    trainLevel,
    equippedTrainModel,
    equippedColor: validColors.includes(obj.equippedColor as TrainColorId)
      ? (obj.equippedColor as TrainColorId)
      : 'classic_red',
    unlockedColors: Array.isArray(obj.unlockedColors) && obj.unlockedColors.length > 0
      ? obj.unlockedColors.filter((c): c is TrainColorId => validColors.includes(c as TrainColorId))
      : ['classic_red'],
    assignedSeats: seats,
    stationLevels,
    grade: validGrades.includes(obj.grade as Grade) ? (obj.grade as Grade) : 3,
    subject: validSubjects.includes(obj.subject as Subject) ? (obj.subject as Subject) : 'sansu',
    totalQuizAnswered: Number.isFinite(obj.totalQuizAnswered) ? (obj.totalQuizAnswered as number) : 0,
    totalQuizCorrect: Number.isFinite(obj.totalQuizCorrect) ? (obj.totalQuizCorrect as number) : 0,
    missedQuestionIds: Array.isArray(obj.missedQuestionIds)
      ? obj.missedQuestionIds.filter((s): s is string => typeof s === 'string').slice(0, 40)
      : [],
    muted: Boolean(obj.muted),
    playMode,
    missionProgress,
    claimedMissionIds: Array.isArray(obj.claimedMissionIds)
      ? obj.claimedMissionIds.filter((s): s is string => typeof s === 'string')
      : [],
    earnedBadgeIds: Array.isArray(obj.earnedBadgeIds)
      ? obj.earnedBadgeIds.filter((s): s is string => typeof s === 'string')
      : [],
    currentRushStreak: Number.isFinite(obj.currentRushStreak) && (obj.currentRushStreak as number) >= 0
      ? Math.floor(obj.currentRushStreak as number)
      : 0,
    bestRushStreak: Number.isFinite(obj.bestRushStreak) && (obj.bestRushStreak as number) >= 0
      ? Math.floor(obj.bestRushStreak as number)
      : 0,
    specialEventsCleared: Array.isArray(obj.specialEventsCleared)
      ? obj.specialEventsCleared.filter((s): s is string => typeof s === 'string')
      : [],
    totalSpecialEvents: Number.isFinite(obj.totalSpecialEvents) && (obj.totalSpecialEvents as number) >= 0
      ? Math.floor(obj.totalSpecialEvents as number)
      : 0,
    routeChoices,
    branchRoutesCleared: Number.isFinite(obj.branchRoutesCleared) && (obj.branchRoutesCleared as number) >= 0
      ? Math.floor(obj.branchRoutesCleared as number)
      : 0,
    specialScheduleClears,
    specialScheduleStamps: Array.isArray(obj.specialScheduleStamps)
      ? obj.specialScheduleStamps.filter((s): s is string => typeof s === 'string')
      : [],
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
