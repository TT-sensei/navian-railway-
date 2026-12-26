export type Direction = 'N' | 'E' | 'S' | 'W';

export type PlayMode = 'normal' | 'rush';

export type ScreenId = 'title' | 'world' | 'puzzle' | 'depot' | 'encyclopedia';

export type Grade = 1 | 2 | 3 | 4 | 5 | 6;

export type Subject = 'kokugo' | 'sansu' | 'rika' | 'shakai' | 'eigo';

export type QuizMode = 'from_navian' | 'help_navian';

export type TrainColorId =
  | 'classic_red'
  | 'emerald_voyage'
  | 'royal_blue'
  | 'sunshine_gold'
  | 'sakura_pink'
  | 'sunset_amber'
  | 'starlight_violet'
  | 'strawberry_macaron'
  | 'ancient_gold'
  | 'rainbow_prism'
  | 'midnight_galaxy'
  | 'mint_cream'
  | 'golden_festival'
  | 'lucky_starlight'
  | 'starlight_night'
  | 'sunrise_caramel'
  | 'winter_illumination'
  | 'blossom_gold';

export type TileKind =
  | 'empty'
  | 'straight_ns'
  | 'straight_ew'
  | 'curve_ne'
  | 'curve_es'
  | 'curve_sw'
  | 'curve_wn'
  | 'tee_nes'
  | 'tee_esw'
  | 'tee_swn'
  | 'tee_wne'
  | 'cross'
  | 'start'
  | 'waypoint'
  | 'goal'
  | 'obstacle'
  | 'warp';

export interface BranchJunctionData {
  entry: Direction;
  exits: [Direction, Direction];
  selected: 0 | 1;
  labels?: [string, string];
}

export interface TileData {
  id: number;
  kind: TileKind;
  /** Explicit connections for start/waypoint/goal/warp tiles; standard tracks derive from kind */
  connections?: Direction[];
  fixed: boolean;
  /** 1-based station visit order for waypoint tiles */
  waypointOrder?: number;
  stationName?: string;
  /** Pairing id for warp tunnels ('A', 'B', etc.) */
  warpPair?: string;
  /** Bridge visual decoration (e.g., lake region) */
  isBridge?: boolean;
  /** Clockwork turntable panel: rotates 90 deg CW on tap instead of sliding */
  rotatable?: boolean;
  /** Linked gear group id ('A', 'B', ...): tapping one rotates all in the group */
  gearGroup?: string;
  /** Current clockwise 90-degree rotation offset from solved state (0..3) */
  rotationSteps?: number;
  /** Switch id activated when train passes this tile ('A', 'B', 'C', 'M') */
  switchId?: string;
  /** Visual style for switch tile */
  switchVisual?: 'heat' | 'signal' | 'pearl' | 'star';
  /** Gate id required to be active before train can enter this tile */
  gateId?: string;
  /** Visual style for gate tile */
  gateVisual?: 'lava' | 'signal' | 'pressure' | 'starbridge';
  /** Directional one-way track: train must exit in this direction (and enter from opposite) */
  oneWayExit?: Direction;
  /** Designated Rush Mode signal/rest stop tile where the train briefly pauses */
  isRestStop?: boolean;
  /** Special Event bonus stop tile: triggers festive sparkles & special event rewards */
  isSpecialEvent?: boolean;
  /** Optional custom label for Special Event tile */
  specialEventLabel?: string;
  /** Dynamic switchable branch junction: tapping toggles between standard (0) and bonus (1) exit */
  branchJunction?: BranchJunctionData;
}

export interface BoardState {
  size: number;
  grid: TileData[][];
  emptyCells: Array<{ row: number; col: number }>;
  /** First empty cell row (kept for compatibility) */
  emptyRow: number;
  /** First empty cell col (kept for compatibility) */
  emptyCol: number;
  waypointCount: number;
  /** Solution hint stack: moving (row,col) into (toRow,toCol) undoes the shuffle */
  undoHistory: Array<{ row: number; col: number; toRow: number; toCol: number }>;
  /** Active random route variant metadata (for random branching stages) */
  activeVariantId?: string;
  activeVariantName?: string;
  activeVariantDesc?: string;
  activeStationNames?: Record<string, string>;
}

export interface PathStep {
  row: number;
  col: number;
  enterDir: Direction | null;
  exitDir: Direction | null;
  isStation: boolean;
  stationName?: string;
  waypointOrder?: number;
  isGoal?: boolean;
  isWarpJump?: boolean;
  activatesSwitch?: string;
  gateId?: string;
  isRestStop?: boolean;
  isSpecialEvent?: boolean;
  branchChoice?: 0 | 1;
}

export interface RouteEvaluation {
  status: 'valid' | 'incomplete' | 'wrong_order';
  steps: PathStep[];
  reachedWaypoints: number[];
  connectedCoords: Set<string>;
  activatedSwitches: Set<string>;
  blockedByGate?: 'lava' | 'signal' | 'pressure' | 'starbridge' | 'oneway';
  visitedSpecialEvent?: boolean;
  usedBonusBranch?: boolean;
  message: string;
}

export interface RegionDef {
  id: string;
  order: number;
  name: string;
  subtitle: string;
  themeColor: string;
  groundColor: string;
  groundAccent: string;
  mapX: number; // 0..1
  mapY: number; // 0..1
  navianId: string;
  gimmickLabel: string;
  /** Explicit continent zone override ('west' | 'east'); defaults to order <= 8 ? 'west' : 'east' */
  mapZone?: 'west' | 'east';
  /** Marks a Special Event Station region on the World Map */
  isSpecialRegion?: boolean;
  /** Marks a Random Branching Route region on the World Map */
  isBranchRegion?: boolean;
}

export interface StageRouteVariant {
  id: string;
  name: string;
  desc: string;
  solvedLayout: string[][];
  stationNames: Record<string, string>;
}

export interface StageDef {
  id: string;
  regionId: string;
  order: number;
  name: string;
  size: number;
  difficultyLabel: string;
  shuffleMoves: number;
  rewardCoins: number;
  navianId: string;
  quizMode: QuizMode;
  /** ASCII/token solved layout rows; exact connections guaranteed */
  solvedLayout: string[][];
  stationNames: Record<string, string>;
  hasGateQuiz?: boolean;
  /** Optional override for number of empty spaces (1..3) */
  emptyCount?: number;
  /** Marks a Special Event Station stage */
  isSpecialStage?: boolean;
  specialEventType?: 'gold_roulette' | 'festival_chest';
  /** Marks a Random Branching Route stage */
  isRandomBranchStage?: boolean;
  /** Optional list of solvable random route variants picked per play/reset */
  randomVariants?: StageRouteVariant[];
  /** Extra coins awarded when reaching a special event stop or bonus branch */
  bonusBranchCoins?: number;
}

export interface NavianDef {
  id: string;
  name: string;
  attribute: string;
  attributeColor: string;
  sprite: string;
  hueRotate?: number;
  homeRegionId: string;
  homeRegionName: string;
  roleTitle: string;
  bio: string;
  cheerLines: string[];
}

export interface QuizQuestion {
  id: string;
  grade: Grade;
  subject: Subject;
  prompt: string;
  choices: string[];
  answerIndex: number;
  hint: string;
  explanation: string;
}

export type MissionKind =
  | 'rush_clear'
  | 'rush_streak'
  | 'bring_navian'
  | 'region_clear'
  | 'no_hint_clear'
  | 'fast_moves_clear'
  | 'quiz_correct'
  | 'station_upgrade'
  | 'train_upgrade'
  | 'total_stages_clear'
  | 'collect_navians'
  | 'branch_route_clear'
  | 'special_schedule_clear';

export type RouteOptionTrait = 'safe_coin' | 'gimmick_rare' | 'scenic_mission';

export interface RouteBranchOption {
  id: string;
  title: string;
  badge: string;
  trait: RouteOptionTrait;
  targetStageId: string;
  targetRegionId: string;
  navianId: string;
  bonusCoins: number;
  gimmickSummary: string;
  missionAdvantage: string;
  accentColor: string;
}

export interface RouteBranchPoint {
  id: string;
  title: string;
  subtitle: string;
  triggerAfterStageIds: string[];
  homeRegionIds: string[];
  options: RouteBranchOption[];
}

export interface SpecialScheduleDef {
  id: string;
  name: string;
  subtitle: string;
  timeSlotLabel: string;
  icon: string;
  themeColor: string;
  accentColor: string;
  badgeId: string;
  badgeIcon: string;
  badgeName: string;
  unlockColor: TrainColorId;
  bonusCoins: number;
  featuredMultiplier: number;
  region: RegionDef;
  stage: StageDef;
}

export interface MissionReward {
  coins: number;
  badgeId: string;
  badgeIcon: string;
  badgeName: string;
  unlockColor?: TrainColorId;
}

export interface OutingMissionDef {
  id: string;
  navianId: string;
  title: string;
  requestText: string;
  kind: MissionKind;
  target: number;
  targetNavianId?: string;
  targetRegionId?: string;
  maxMoves?: number;
  reward: MissionReward;
}

export interface SaveData {
  schemaVersion: number;
  coins: number;
  unlockedStageIds: string[];
  clearedStageIds: string[];
  collectedNavianIds: string[];
  trainLevel: 1 | 2 | 3;
  /** Active visual locomotive model (1..trainLevel) */
  equippedTrainModel: 1 | 2 | 3;
  equippedColor: TrainColorId;
  unlockedColors: TrainColorId[];
  assignedSeats: Array<string | null>; // length 6 max; active seats = trainLevel * 2
  /** Per-region station luxury level: 1=Basic, 2=Brick Luxury, 3=Golden Grand */
  stationLevels: Record<string, 1 | 2 | 3>;
  grade: Grade;
  subject: Subject;
  totalQuizAnswered: number;
  totalQuizCorrect: number;
  missedQuestionIds: string[];
  muted: boolean;
  playMode?: PlayMode;
  missionProgress: Record<string, number>;
  claimedMissionIds: string[];
  earnedBadgeIds: string[];
  currentRushStreak?: number;
  bestRushStreak?: number;
  specialEventsCleared?: string[];
  totalSpecialEvents?: number;
  /** Chosen branch route option per branch point id */
  routeChoices?: Record<string, string>;
  /** Total stages cleared via a chosen branch route */
  branchRoutesCleared?: number;
  /** Clear counts per special schedule id */
  specialScheduleClears?: Record<string, number>;
  /** Collected special schedule stamp/badge ids */
  specialScheduleStamps?: string[];
  /** Total special schedule runs cleared */
  totalSpecialSchedulesCleared?: number;
}

export interface GameHandle {
  state: {
    screen: ScreenId;
    score: number;
    coins: number;
    stageId: string | null;
    moves: number;
    trainRunning: boolean;
    trainLevel: number;
    quizOpen: boolean;
    celebrationOpen: boolean;
    missionsOpen: boolean;
    specialEventOpen: boolean;
    branchModalOpen: boolean;
    scheduleModalOpen: boolean;
    activeRouteBonus: number;
    activeScheduleId: string | null;
    totalStages: number;
    totalRegions: number;
    activeVariantName: string | null;
    visitedSpecialEvent: boolean;
    claimableMissions: number;
    claimedMissions: number;
    playMode: PlayMode;
    boardSize: number;
    emptyCount: number;
    rushPhase: string;
    rushTimer: number;
    derailed: boolean;
    stopPaused: boolean;
    stopPauseRemaining: number;
    stopPauseKind: 'none' | 'station' | 'rest';
    encyclopediaTab: 'navian' | 'railway';
    collectionDetailOpen: boolean;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  solveCurrentForDebug?: () => void;
  addCoinsForDebug?: (amount: number) => void;
  triggerCelebrationForDebug?: (kind: 'train_upgrade' | 'train_model' | 'station_luxury') => void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
