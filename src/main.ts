import { sound } from './audio';
import { CelebrationOverlay } from './celebration';
import { CollectionController } from './collection';
import { ALL_BADGES } from './data/collection';
import {
  getClaimableMissions,
  getMissionProgress,
  isMissionClaimable,
  isMissionClaimed,
  OUTING_MISSIONS,
} from './data/missions';
import { getNavianById, getStationSprite, getTrainColor, NAVIANS, TRAIN_COLORS, TRAIN_LEVELS } from './data/navians';
import { GRADES, pickQuizQuestion, SUBJECT_LABELS, SUBJECTS } from './data/quizzes';
import { getNextStageId, getRegionById, getRegionZone, getStageById, getStagesByRegion, REGIONS, STAGES } from './data/stages';
import {
  getBranchOptionById,
  getBranchPointAfterStage,
  getBranchPointById,
  getBranchPointForRegion,
  ROUTE_BRANCH_POINTS,
} from './data/routes';
import {
  getActiveScheduleInfo,
  getSpecialScheduleByStageId,
  SPECIAL_SCHEDULES,
} from './data/specialSchedules';
import { DEFAULT_SAVE, loadSaveData, persistSaveData, registerAutoSave } from './platform';
import {
  buildSolvedBoard,
  canRotateTile,
  canSlideTile,
  canToggleBranch,
  DIR_DELTA,
  evaluateRoute,
  findAdjacentEmptyCells,
  findSlideChainInDirection,
  generateSolvableBoard,
  getHintTile,
  getRushBoardSize,
  getRushCountdownSeconds,
  rotateTile,
  slideTile,
  slideTileInDirection,
  toggleBranchJunction,
} from './puzzle/engine';
import { PuzzleRenderer } from './puzzle/renderer';
import {
  BoardState,
  Direction,
  OutingMissionDef,
  PlayMode,
  QuizMode,
  QuizQuestion,
  RouteBranchOption,
  SaveData,
  ScreenId,
  StageDef,
  TrainColorId,
} from './types';

const STATION_RANK_INFO: Record<1 | 2 | 3, { stars: string; label: string; upgradeCost: number; desc: string }> = {
  1: {
    stars: '★☆☆',
    label: '小さな木造駅舎',
    upgradeCost: 0,
    desc: 'あたたかい木のぬくもりがある駅舎。コインやエリア制覇で豪華にできるよ！',
  },
  2: {
    stars: '★★☆',
    label: 'レンガの豪華駅舎',
    upgradeCost: 80,
    desc: '美しいレンガと時計塔がそびえる立派な駅舎！たくさんの旅人が集まるよ！',
  },
  3: {
    stars: '★★★',
    label: '黄金のグランド駅舎',
    upgradeCost: 140,
    desc: '黄金の屋根とガラスドームがきらめく最高峰の豪華駅舎！',
  },
};

class NavianRailwayApp {
  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private currentScreen: ScreenId = 'title';
  private selectedRegionId = 'meadow';
  private currentStage: StageDef | null = null;
  private board: BoardState | null = null;
  private moves = 0;
  private hintsUsed = 0;
  private gateQuizCleared = false;
  private selectedSeatIndex: number | null = null;
  private missionsOpen = false;
  private missionsTab: 'list' | 'badges' = 'list';
  private missionToastTimer: number | null = null;
  private specialEventOpen = false;
  private branchModalOpen = false;
  private activeBranchPointId = ROUTE_BRANCH_POINTS[0].id;
  private activeBranchOption: RouteBranchOption | null = null;
  private scheduleModalOpen = false;
  private lastScheduleFeaturedId = '';
  private lastVariantIdByStage = new Map<string, string>();
  private specialEventBonusEarned = 0;
  private encReturnScreen: 'title' | 'world' | 'depot' = 'world';

  // Rush Mode (ドキドキモード) state — primary default mode
  private playMode: PlayMode = 'rush';
  private playModeTouched = false;
  private rushPhase: 'idle' | 'countdown' | 'running' | 'derailed' | 'cleared' = 'idle';
  private rushTimer = 0;
  private rushMaxTimer = 18;
  private lastCountdownTickSec = -1;

  private paused = false;
  private lastTs = 0;
  private titleTime = 0;
  private titleCanvas: HTMLCanvasElement;
  private titleCtx: CanvasRenderingContext2D;
  private titleBgImg = new Image();
  private titleTrainImg = new Image();
  private titleCarImg = new Image();

  private puzzleCanvas: HTMLCanvasElement;
  private puzzleRenderer: PuzzleRenderer;
  private celebration: CelebrationOverlay;
  private collection: CollectionController;

  private dragState: {
    pointerId: number;
    startX: number;
    startY: number;
    row: number;
    col: number;
    tileId: number;
    moved: boolean;
    blockedDragged: boolean;
  } | null = null;

  private activeQuiz: {
    question: QuizQuestion;
    mode: QuizMode;
    navianId: string;
    solved: boolean;
    onSolved: () => void;
  } | null = null;

  constructor() {
    this.titleCanvas = document.getElementById('title-canvas') as HTMLCanvasElement;
    this.titleCtx = this.titleCanvas.getContext('2d')!;
    this.titleBgImg.src = 'assets/backgrounds/title_bg.png';
    this.titleTrainImg.src = 'assets/sprites/train_lvl1.png';
    this.titleCarImg.src = 'assets/sprites/train_car.png';

    this.puzzleCanvas = document.getElementById('puzzle-canvas') as HTMLCanvasElement;
    this.puzzleRenderer = new PuzzleRenderer(this.puzzleCanvas);
    this.celebration = new CelebrationOverlay();
    this.collection = new CollectionController({
      getSave: () => this.save,
      isRegionCleared: (regionId) => this.isRegionCleared(regionId),
      getStationLevel: (regionId) => this.getStationLevel(regionId),
      onEquipColor: (colorId) => {
        if (!this.save.unlockedColors.includes(colorId)) return;
        this.save.equippedColor = colorId;
        this.saveNow();
        this.syncGameHandle();
      },
      onEquipModel: (modelLvl) => {
        if (modelLvl > this.save.trainLevel) return;
        this.save.equippedTrainModel = modelLvl;
        this.titleTrainImg.src = TRAIN_LEVELS[modelLvl].sprite;
        this.saveNow();
        this.syncGameHandle();
      },
      onGotoRegion: (regionId) => {
        this.selectedRegionId = regionId;
        this.showScreen('world');
      },
      onGotoDepot: () => {
        this.showScreen('depot');
      },
      onOpenMissions: () => {
        this.openMissionsModal();
      },
      onOpenSpecialSchedule: () => {
        this.showScreen('world');
        this.openSpecialScheduleModal();
      },
      onStateChange: () => {
        this.syncGameHandle();
      },
    });

    this.bindEvents();
    this.registerWindowGame();
    this.resizeAll();
    this.hydrateSave();

    // Update live limited-time schedule countdown every second
    window.setInterval(() => this.tickScheduleCountdown(), 1000);

    requestAnimationFrame((ts) => this.loop(ts));
  }

  private async hydrateSave(): Promise<void> {
    this.save = await loadSaveData();
    if (!this.playModeTouched) {
      this.playMode = this.save.playMode === 'normal' ? 'normal' : 'rush';
    }
    sound.setMuted(this.save.muted);
    this.titleTrainImg.src = TRAIN_LEVELS[this.save.equippedTrainModel ?? this.save.trainLevel].sprite;
    this.updateMuteButtons();
    registerAutoSave(() => this.save);
    this.refreshWorldUI();
    this.updateStartButtonCopy();
  }

  private saveNow(): void {
    persistSaveData(this.save);
  }

  private setPlayMode(mode: PlayMode, restartIfInPuzzle = false): void {
    this.playModeTouched = true;
    if (this.playMode === mode && !restartIfInPuzzle) return;
    this.playMode = mode;
    this.save.playMode = mode;
    this.saveNow();
    this.updatePuzzleModeToggleUI();
    if (this.currentScreen === 'world') {
      this.renderRegionDrawer();
    } else if (restartIfInPuzzle && this.currentScreen === 'puzzle' && this.currentStage) {
      this.startStage(this.currentStage.id);
    }
    this.syncGameHandle();
  }

  private updatePuzzleModeToggleUI(): void {
    const btnN = document.getElementById('btn-puzzle-mode-normal');
    const btnR = document.getElementById('btn-puzzle-mode-rush');
    if (btnN) {
      btnN.className = `mode-toggle-btn${this.playMode === 'normal' ? ' active-normal' : ''}`;
    }
    if (btnR) {
      btnR.className = `mode-toggle-btn${this.playMode === 'rush' ? ' active-rush' : ''}`;
    }
  }

  private updateStartButtonCopy(): void {
    const btn = document.getElementById('btn-start-game');
    if (!btn) return;
    btn.textContent =
      this.save.clearedStageIds.length > 0 ? '🚂 旅のつづきへ' : '🚂 旅をはじめる';
  }

  private registerWindowGame(): void {
    window.game = {
      state: {
        screen: this.currentScreen,
        score: this.save.coins,
        coins: this.save.coins,
        stageId: this.currentStage?.id ?? null,
        moves: this.moves,
        trainRunning: this.puzzleRenderer.train.active,
        trainLevel: this.save.trainLevel,
        quizOpen: this.activeQuiz !== null,
        celebrationOpen: this.celebration.isOpen(),
        missionsOpen: this.missionsOpen,
        specialEventOpen: this.specialEventOpen,
        branchModalOpen: this.branchModalOpen,
        scheduleModalOpen: this.scheduleModalOpen,
        activeRouteBonus: this.activeBranchOption?.bonusCoins ?? 0,
        activeScheduleId: this.currentStage ? (getSpecialScheduleByStageId(this.currentStage.id)?.id ?? null) : null,
        totalStages: STAGES.length + SPECIAL_SCHEDULES.length,
        totalRegions: REGIONS.length,
        activeVariantName: this.board?.activeVariantName ?? null,
        visitedSpecialEvent: this.puzzleRenderer.train.visitedSpecialEvent,
        claimableMissions: getClaimableMissions(this.save).length,
        claimedMissions: this.save.claimedMissionIds.length,
        playMode: this.playMode,
        boardSize: this.board?.size ?? 0,
        emptyCount: this.board?.emptyCells.length ?? 0,
        rushPhase: this.rushPhase,
        rushTimer: Number(this.rushTimer.toFixed(2)),
        derailed: this.puzzleRenderer.train.derailed,
        stopPaused: this.puzzleRenderer.isStopPaused(),
        stopPauseRemaining: Number(Math.max(0, this.puzzleRenderer.train.pauseTimer).toFixed(2)),
        stopPauseKind: this.puzzleRenderer.isStopPaused() ? this.puzzleRenderer.train.stopPauseKind : 'none',
        encyclopediaTab: this.collection.getMainTab(),
        collectionDetailOpen: this.collection.isDetailOpen(),
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
        this.renderFrame();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      solveCurrentForDebug: () => {
        if (this.currentStage) {
          const varId = this.board?.activeVariantId;
          this.board = buildSolvedBoard(this.currentStage, this.playMode, varId);
          this.gateQuizCleared = true;
          this.refreshPuzzleHUD();
        }
      },
      addCoinsForDebug: (amount: number) => {
        this.save.coins += amount;
        this.saveNow();
        this.refreshWorldUI();
        if (this.currentScreen === 'depot') this.renderDepotScreen();
        this.syncGameHandle();
      },
      triggerCelebrationForDebug: (kind: 'train_upgrade' | 'train_model' | 'station_luxury') => {
        if (kind === 'train_upgrade') {
          this.showTrainUpgradeCelebration(1, 2);
        } else if (kind === 'train_model') {
          this.showTrainModelCelebration(3, getTrainColor(this.save.equippedColor), false);
        } else {
          this.showStationLuxuryCelebration(this.selectedRegionId, 1, 2, true);
        }
      },
    };
  }

  private syncGameHandle(): void {
    if (!window.game) return;
    window.game.state.screen = this.currentScreen;
    window.game.state.score = this.save.coins;
    window.game.state.coins = this.save.coins;
    window.game.state.stageId = this.currentStage?.id ?? null;
    window.game.state.moves = this.moves;
    window.game.state.trainRunning = this.puzzleRenderer.train.active;
    window.game.state.trainLevel = this.save.trainLevel;
    window.game.state.quizOpen = this.activeQuiz !== null;
    window.game.state.celebrationOpen = this.celebration.isOpen();
    window.game.state.missionsOpen = this.missionsOpen;
    window.game.state.specialEventOpen = this.specialEventOpen;
    window.game.state.branchModalOpen = this.branchModalOpen;
    window.game.state.scheduleModalOpen = this.scheduleModalOpen;
    window.game.state.activeRouteBonus = this.activeBranchOption?.bonusCoins ?? 0;
    window.game.state.activeScheduleId = this.currentStage
      ? (getSpecialScheduleByStageId(this.currentStage.id)?.id ?? null)
      : null;
    window.game.state.totalStages = STAGES.length + SPECIAL_SCHEDULES.length;
    window.game.state.totalRegions = REGIONS.length;
    window.game.state.activeVariantName = this.board?.activeVariantName ?? null;
    window.game.state.visitedSpecialEvent = this.puzzleRenderer.train.visitedSpecialEvent;
    window.game.state.claimableMissions = getClaimableMissions(this.save).length;
    window.game.state.claimedMissions = this.save.claimedMissionIds.length;
    window.game.state.playMode = this.playMode;
    window.game.state.boardSize = this.board?.size ?? 0;
    window.game.state.emptyCount = this.board?.emptyCells.length ?? 0;
    window.game.state.rushPhase = this.rushPhase;
    window.game.state.rushTimer = Number(this.rushTimer.toFixed(2));
    window.game.state.derailed = this.puzzleRenderer.train.derailed;
    window.game.state.stopPaused = this.puzzleRenderer.isStopPaused();
    window.game.state.stopPauseRemaining = Number(Math.max(0, this.puzzleRenderer.train.pauseTimer).toFixed(2));
    window.game.state.stopPauseKind = this.puzzleRenderer.isStopPaused()
      ? this.puzzleRenderer.train.stopPauseKind
      : 'none';
    window.game.state.encyclopediaTab = this.collection.getMainTab();
    window.game.state.collectionDetailOpen = this.collection.isDetailOpen();
  }

  private bindEvents(): void {
    const unlockOnce = () => {
      sound.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);

    const scheduleResize = () => {
      this.resizeAll();
      requestAnimationFrame(() => this.resizeAll());
    };
    window.addEventListener('resize', scheduleResize);
    window.addEventListener('orientationchange', () => {
      scheduleResize();
      setTimeout(() => this.resizeAll(), 150);
    });
    window.visualViewport?.addEventListener('resize', scheduleResize);

    // Title buttons
    document.getElementById('btn-start-game')?.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlock();
      sound.playClick();
      this.showScreen('world');
    });
    document.getElementById('screen-title')?.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('button')) return;
      sound.unlock();
      sound.playClick();
      this.showScreen('world');
    });
    document.getElementById('btn-title-encyclopedia')?.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlock();
      sound.playClick();
      this.encReturnScreen = 'title';
      this.showScreen('encyclopedia');
    });
    document.getElementById('btn-title-settings')?.addEventListener('click', () => {
      sound.unlock();
      sound.playClick();
      this.openSettingsModal();
    });

    // Mute toggles
    for (const id of ['btn-title-mute', 'btn-world-mute', 'btn-puzzle-mute']) {
      document.getElementById(id)?.addEventListener('click', () => {
        sound.unlock();
        this.save.muted = !this.save.muted;
        sound.setMuted(this.save.muted);
        this.saveNow();
        this.updateMuteButtons();
      });
    }

    // World navigation
    document.getElementById('btn-open-schedule')?.addEventListener('click', () => {
      sound.playClick();
      this.openSpecialScheduleModal();
    });
    document.getElementById('btn-open-missions')?.addEventListener('click', () => {
      sound.playClick();
      this.openMissionsModal();
    });
    document.getElementById('btn-open-depot')?.addEventListener('click', () => {
      sound.playClick();
      this.showScreen('depot');
    });
    document.getElementById('btn-open-encyclopedia')?.addEventListener('click', () => {
      sound.playClick();
      this.encReturnScreen = 'world';
      this.showScreen('encyclopedia');
    });
    document.getElementById('btn-world-settings')?.addEventListener('click', () => {
      sound.playClick();
      this.openSettingsModal();
    });

    // World map mouse drag-to-scroll
    const mapStage = document.getElementById('world-map-stage');
    if (mapStage) {
      let panning = false;
      let startX = 0;
      let startScroll = 0;
      mapStage.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        if ((e.target as HTMLElement | null)?.closest('button')) return;
        panning = true;
        startX = e.clientX;
        startScroll = mapStage.scrollLeft;
        mapStage.classList.add('dragging');
      });
      window.addEventListener('pointermove', (e) => {
        if (!panning) return;
        mapStage.scrollLeft = startScroll - (e.clientX - startX);
      });
      const stopPan = () => {
        if (!panning) return;
        panning = false;
        mapStage.classList.remove('dragging');
      };
      window.addEventListener('pointerup', stopPan);
      window.addEventListener('pointercancel', stopPan);
    }

    // Depot navigation
    document.getElementById('btn-depot-back')?.addEventListener('click', () => {
      sound.playClick();
      this.showScreen('world');
    });
    document.getElementById('btn-depot-missions')?.addEventListener('click', () => {
      sound.playClick();
      this.openMissionsModal();
    });
    document.getElementById('btn-depot-encyclopedia')?.addEventListener('click', () => {
      sound.playClick();
      this.encReturnScreen = 'depot';
      this.showScreen('encyclopedia');
    });

    // Encyclopedia navigation
    document.getElementById('btn-enc-back')?.addEventListener('click', () => {
      sound.playClick();
      this.collection.closeDetail();
      this.showScreen(this.encReturnScreen);
    });
    document.getElementById('btn-enc-depot')?.addEventListener('click', () => {
      sound.playClick();
      this.showScreen('depot');
    });
    document.getElementById('btn-enc-practice')?.addEventListener('click', () => {
      sound.playClick();
      this.startPracticeQuiz();
    });

    // Puzzle controls
    document.getElementById('btn-puzzle-back')?.addEventListener('click', () => {
      sound.playClick();
      this.hideDerailOverlay();
      this.rushPhase = 'idle';
      this.puzzleRenderer.stopTrainRun();
      this.showScreen('world');
    });
    document.getElementById('btn-puzzle-settings')?.addEventListener('click', () => {
      sound.playClick();
      this.openSettingsModal();
    });
    document.getElementById('btn-puzzle-mode-normal')?.addEventListener('click', () => {
      sound.playClick();
      this.setPlayMode('normal', true);
    });
    document.getElementById('btn-puzzle-mode-rush')?.addEventListener('click', () => {
      sound.playClick();
      this.setPlayMode('rush', true);
    });
    document.getElementById('btn-depart')?.addEventListener('click', () => this.onDepartClick());
    document.getElementById('btn-rush-skip-wait')?.addEventListener('click', () => this.skipTrainStopPause());
    document.getElementById('btn-hint')?.addEventListener('click', () => this.onHintClick());
    document.getElementById('btn-reset')?.addEventListener('click', () => this.onResetClick());
    document.getElementById('btn-derail-retry')?.addEventListener('click', () => {
      sound.playClick();
      this.onResetClick();
    });
    document.getElementById('btn-derail-world')?.addEventListener('click', () => {
      sound.playClick();
      this.hideDerailOverlay();
      this.rushPhase = 'idle';
      this.puzzleRenderer.stopTrainRun();
      this.showScreen('world');
    });
    document.getElementById('btn-quiz-gate')?.addEventListener('click', () => {
      if (!this.currentStage) return;
      sound.playClick();
      this.triggerStageQuiz(this.currentStage, () => {
        this.gateQuizCleared = true;
        this.refreshPuzzleHUD();
      });
    });

    // Puzzle board directional swipe/drag + tap-to-slide OR tap-to-rotate gear panel
    // (also works in real time during Rush Mode!)
    this.puzzleCanvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!this.canManipulateBoard() || !this.board) return;
      sound.unlock();
      e.preventDefault();
      const hit = this.puzzleRenderer.hitTestCell(e.clientX, e.clientY, this.board.size);
      if (!hit) return;

      const locked = this.getActiveLockedCoords();
      if (canRotateTile(this.board, hit.row, hit.col, locked)) {
        this.clearDragState();
        this.tryRotate(hit.row, hit.col);
        return;
      }

      const tile = this.board.grid[hit.row][hit.col];
      if (tile.fixed || tile.kind === 'empty') return;
      if (locked && locked.has(`${hit.row},${hit.col}`)) return;

      this.clearDragState();
      try {
        this.puzzleCanvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported in synthetic test events
      }
      this.dragState = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        row: hit.row,
        col: hit.col,
        tileId: tile.id,
        moved: false,
        blockedDragged: false,
      };
    });

    window.addEventListener('pointermove', (e) => {
      const ds = this.dragState;
      if (!ds || e.pointerId !== ds.pointerId) return;
      if (!this.canManipulateBoard() || !this.board) {
        this.clearDragState();
        return;
      }
      e.preventDefault();

      const dx = e.clientX - ds.startX;
      const dy = e.clientY - ds.startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const dist = Math.max(absX, absY);
      const threshold = Math.max(16, Math.min(24, this.puzzleRenderer.getTilePx() * 0.24));

      if (dist >= threshold) {
        const dir: Direction = absX >= absY ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N';
        const slid = this.trySlideInDirection(ds.row, ds.col, dir);
        if (slid) {
          ds.moved = true;
          ds.blockedDragged = false;
          ds.row += DIR_DELTA[dir].dr;
          ds.col += DIR_DELTA[dir].dc;
          ds.startX = e.clientX;
          ds.startY = e.clientY;
          this.puzzleRenderer.clearDragPreview();
        } else {
          // User deliberately swiped toward a blocked direction: do not accidentally tap-slide elsewhere on release
          ds.blockedDragged = true;
          const nudge = 4;
          this.puzzleRenderer.setDragPreview(
            ds.tileId,
            absX >= absY ? Math.sign(dx) * nudge : 0,
            absY > absX ? Math.sign(dy) * nudge : 0
          );
        }
      } else if (dist >= 3) {
        const dir: Direction = absX >= absY ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N';
        const locked = this.getActiveLockedCoords();
        const canPush = findSlideChainInDirection(this.board, ds.row, ds.col, dir, locked) !== null;
        const maxPreview = canPush ? 12 : 4;
        const mag = Math.min(maxPreview, dist * (canPush ? 0.55 : 0.22));
        this.puzzleRenderer.setDragPreview(
          ds.tileId,
          absX >= absY ? Math.sign(dx) * mag : 0,
          absY > absX ? Math.sign(dy) * mag : 0
        );
      } else {
        this.puzzleRenderer.clearDragPreview();
      }
    });

    const handlePointerEnd = (e: PointerEvent) => {
      const ds = this.dragState;
      if (!ds || e.pointerId !== ds.pointerId) return;
      const wasTap = e.type === 'pointerup' && !ds.moved && !ds.blockedDragged;
      this.clearDragState();

      if (wasTap && this.canManipulateBoard() && this.board) {
        const locked = this.getActiveLockedCoords();
        const adj = findAdjacentEmptyCells(this.board, ds.row, ds.col, locked);
        if (adj.length === 1) {
          this.trySlide(ds.row, ds.col, adj[0]);
        } else if (adj.length > 1) {
          // If the tile borders multiple empty spaces, prefer the empty space in the direction
          // of where the player tapped within the tile (when off-center), else fallback to default.
          const { lx, ly } = this.puzzleRenderer.getCellLocalOffset(e.clientX, e.clientY, ds.row, ds.col);
          let targetEmpty: { row: number; col: number } | undefined;
          if (Math.hypot(lx, ly) >= 6) {
            let bestDot = 0;
            for (const ec of adj) {
              const dr = ec.row - ds.row;
              const dc = ec.col - ds.col;
              const dot = dc * lx + dr * ly;
              if (dot > bestDot) {
                bestDot = dot;
                targetEmpty = ec;
              }
            }
          }
          this.trySlide(ds.row, ds.col, targetEmpty);
        }
      }
    };

    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);

    // Keyboard controls for puzzle sliding + Enter to depart / skip stop pause
    window.addEventListener('keydown', (e) => {
      if (!this.canManipulateBoard()) return;
      const keyMap: Record<string, Direction> = {
        ArrowUp: 'S',
        ArrowDown: 'N',
        ArrowLeft: 'E',
        ArrowRight: 'W',
        KeyW: 'S',
        KeyS: 'N',
        KeyA: 'E',
        KeyD: 'W',
      };
      const dir = keyMap[e.code];
      if (dir) {
        e.preventDefault();
        const locked = this.getActiveLockedCoords();
        for (const ec of this.board!.emptyCells) {
          const tr = ec.row + DIR_DELTA[dir].dr;
          const tc = ec.col + DIR_DELTA[dir].dc;
          if (canSlideTile(this.board!, tr, tc, locked)) {
            this.trySlide(tr, tc, ec);
            break;
          }
        }
      } else if (e.code === 'Space' || e.code === 'Enter') {
        if (this.playMode === 'rush' && this.puzzleRenderer.isStopPaused()) {
          e.preventDefault();
          this.skipTrainStopPause();
        } else if (!this.puzzleRenderer.train.active) {
          e.preventDefault();
          this.onDepartClick();
        }
      }
    });

    // Quiz modal buttons
    document.getElementById('btn-quiz-hint')?.addEventListener('click', () => {
      if (!this.activeQuiz) return;
      sound.playClick();
      const fb = document.getElementById('quiz-feedback')!;
      fb.className = 'quiz-feedback show wrong';
      fb.textContent = `💡 ヒント：${this.activeQuiz.question.hint}`;
    });
    document.getElementById('btn-quiz-continue')?.addEventListener('click', () => {
      if (!this.activeQuiz || !this.activeQuiz.solved) return;
      sound.playClick();
      const cb = this.activeQuiz.onSolved;
      this.closeQuizModal();
      cb();
    });

    // Settings modal close
    document.getElementById('btn-settings-close')?.addEventListener('click', () => {
      sound.playClick();
      document.getElementById('modal-settings')?.classList.remove('open');
      this.refreshWorldUI();
    });

    // Clear modal buttons
    document.getElementById('btn-clear-branch')?.addEventListener('click', () => {
      sound.playClick();
      document.getElementById('modal-clear')?.classList.remove('open');
      const bp = this.currentStage ? getBranchPointAfterStage(this.currentStage.id) : undefined;
      this.openBranchRouteModal(bp?.id);
    });
    document.getElementById('btn-clear-next')?.addEventListener('click', () => {
      sound.playClick();
      document.getElementById('modal-clear')?.classList.remove('open');
      if (this.currentStage) {
        const nextId = getNextStageId(this.currentStage.id);
        if (nextId) {
          this.startStage(nextId);
          return;
        }
      }
      this.showScreen('world');
    });
    document.getElementById('btn-clear-world')?.addEventListener('click', () => {
      sound.playClick();
      document.getElementById('modal-clear')?.classList.remove('open');
      this.showScreen('world');
    });
    document.getElementById('btn-clear-open-missions')?.addEventListener('click', () => {
      sound.playClick();
      document.getElementById('modal-clear')?.classList.remove('open');
      this.showScreen('world');
      this.openMissionsModal();
    });

    // Branch Route Selection modal controls
    document.getElementById('btn-branch-close')?.addEventListener('click', () => {
      sound.playClick();
      this.closeBranchRouteModal();
    });
    document.getElementById('modal-branch-route')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        sound.playClick();
        this.closeBranchRouteModal();
      }
    });

    // Limited-Time Special Schedule modal controls
    document.getElementById('btn-schedule-close')?.addEventListener('click', () => {
      sound.playClick();
      this.closeSpecialScheduleModal();
    });
    document.getElementById('modal-special-schedule')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        sound.playClick();
        this.closeSpecialScheduleModal();
      }
    });

    // Outing Missions modal controls
    document.getElementById('btn-missions-close')?.addEventListener('click', () => {
      sound.playClick();
      this.closeMissionsModal();
    });
    document.getElementById('modal-missions')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        sound.playClick();
        this.closeMissionsModal();
      }
    });
    document.getElementById('tab-missions-list')?.addEventListener('click', () => {
      sound.playClick();
      this.missionsTab = 'list';
      this.renderMissionsModal();
    });
    document.getElementById('tab-missions-badges')?.addEventListener('click', () => {
      sound.playClick();
      this.missionsTab = 'badges';
      this.renderMissionsModal();
    });
  }

  private updateMuteButtons(): void {
    const label = this.save.muted ? '🔇 音 OFF' : '🔊 音 ON';
    const short = this.save.muted ? '🔇' : '🔊';
    const tBtn = document.getElementById('btn-title-mute');
    if (tBtn) tBtn.textContent = label;
    const wBtn = document.getElementById('btn-world-mute');
    if (wBtn) wBtn.textContent = short;
    const pBtn = document.getElementById('btn-puzzle-mute');
    if (pBtn) pBtn.textContent = short;
  }

  public showScreen(screen: ScreenId): void {
    this.clearDragState();
    this.currentScreen = screen;
    for (const id of ['title', 'world', 'puzzle', 'depot', 'encyclopedia'] as ScreenId[]) {
      document.getElementById(`screen-${id}`)?.classList.toggle('active', id === screen);
    }

    if (screen === 'world') {
      this.refreshWorldUI();
    } else if (screen === 'depot') {
      this.renderDepotScreen();
    } else if (screen === 'encyclopedia') {
      this.renderEncyclopediaScreen();
    } else if (screen === 'puzzle') {
      this.resizeAll();
    }
    this.syncGameHandle();
  }

  private resizeAll(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Title canvas
    const tw = window.innerWidth;
    const th = window.innerHeight;
    this.titleCanvas.width = Math.floor(tw * dpr);
    this.titleCanvas.height = Math.floor(th * dpr);
    this.titleCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Puzzle canvas
    if (this.board) {
      const wrap = document.getElementById('puzzle-board-wrap');
      if (wrap) {
        const rect = wrap.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          this.puzzleRenderer.resize(rect.width, rect.height, this.board.size);
        }
      }
    }
  }

  // ==================== WORLD MAP ====================

  private isRegionUnlocked(regionId: string): boolean {
    const stages = getStagesByRegion(regionId);
    return stages.some((s) => this.save.unlockedStageIds.includes(s.id));
  }

  private isRegionCleared(regionId: string): boolean {
    const stages = getStagesByRegion(regionId);
    return stages.length > 0 && stages.every((s) => this.save.clearedStageIds.includes(s.id));
  }

  private getStationLevel(regionId: string): 1 | 2 | 3 {
    const saved = this.save.stationLevels[regionId];
    if (saved) return saved;
    return this.isRegionCleared(regionId) ? 2 : 1;
  }

  private refreshWorldUI(): void {
    const coinsEl = document.getElementById('world-coins');
    const lvlEl = document.getElementById('world-train-lvl');
    const navEl = document.getElementById('world-navian-count');
    const studyEl = document.getElementById('world-study-label');

    if (coinsEl) coinsEl.textContent = String(this.save.coins);
    if (lvlEl) lvlEl.textContent = `LV.${this.save.trainLevel}`;
    if (navEl) navEl.textContent = `${this.save.collectedNavianIds.length}/${NAVIANS.length}`;
    if (studyEl) studyEl.textContent = `${this.save.grade}年・${SUBJECT_LABELS[this.save.subject]}`;

    const selectedReg = getRegionById(this.selectedRegionId);
    const activeZone: 'west' | 'east' = getRegionZone(selectedReg);
    const stageEl = document.getElementById('world-map-stage');
    stageEl?.classList.toggle('zone-east', activeZone === 'east');

    const visibleRegions = REGIONS.filter((r) => getRegionZone(r) === activeZone);

    // Draw SVG rail connections for the active map zone (1000x562)
    const svg = document.getElementById('world-tracks-svg');
    if (svg) {
      let pathsHtml = '';
      const pairs: Array<[string, string]> =
        activeZone === 'west'
          ? [
              ['meadow', 'forest'],
              ['meadow', 'coral'],
              ['coral', 'forest'],
              ['forest', 'lake'],
              ['lake', 'mountain'],
              ['mountain', 'sakura'],
              ['sakura', 'snow'],
              ['sakura', 'desert'],
              ['mountain', 'desert'],
              ['desert', 'snow'],
              ['snow', 'kingdom'],
              ['desert', 'clockwork'],
              ['snow', 'clockwork'],
              ['meadow', 'special_gold'],
              ['special_gold', 'lake'],
              ['forest', 'junction'],
              ['junction', 'mountain'],
            ]
          : [
              ['volcano', 'deepsea'],
              ['deepsea', 'aurora'],
              ['aurora', 'galaxy'],
              ['galaxy', 'skyway'],
              ['aurora', 'skyway'],
              ['volcano', 'sweets'],
              ['aurora', 'bamboo'],
              ['sweets', 'bamboo'],
              ['bamboo', 'ruins'],
              ['skyway', 'ruins'],
              ['sweets', 'ruins'],
              ['sweets', 'rainbow'],
              ['ruins', 'rainbow'],
              ['volcano', 'special_festival'],
              ['special_festival', 'sweets'],
            ];
      for (const [idA, idB] of pairs) {
        const a = getRegionById(idA);
        const b = getRegionById(idB);
        const x1 = a.mapX * 1000;
        const y1 = a.mapY * 562;
        const x2 = b.mapX * 1000;
        const y2 = b.mapY * 562;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2 - 22;
        const unlocked = this.isRegionUnlocked(b.id) && this.isRegionUnlocked(a.id);
        const isSpecialLink = Boolean(a.isSpecialRegion || b.isSpecialRegion);
        const isBranchLink = Boolean(a.isBranchRegion || b.isBranchRegion);
        const outerStroke = isSpecialLink
          ? '#b4690e'
          : isBranchLink
            ? '#1d6f43'
            : unlocked
              ? '#4a2e1b'
              : 'rgba(74,46,27,0.35)';
        const innerStroke = isSpecialLink
          ? '#ffe47a'
          : isBranchLink
            ? '#7ef0b5'
            : unlocked
              ? '#ffe08a'
              : 'rgba(255,255,255,0.4)';
        pathsHtml += `<path d="M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}" fill="none" stroke="${outerStroke}" stroke-width="9" stroke-linecap="round" />`;
        pathsHtml += `<path d="M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}" fill="none" stroke="${innerStroke}" stroke-width="4" stroke-dasharray="10 8" stroke-linecap="round" />`;
      }
      svg.innerHTML = pathsHtml;
    }

    // Render West / East Frontier Zone Switcher + Live Special Schedule & Branch Route Quick Chips!
    const quickStrip = document.getElementById('world-quick-strip');
    if (quickStrip) {
      const hasUnclearWestNew = ['sakura', 'coral'].some((id) => !this.isRegionCleared(id));
      const hasUnclearEastNew = ['bamboo', 'galaxy', 'sweets', 'ruins', 'rainbow'].some((id) => !this.isRegionCleared(id));
      const schedInfo = getActiveScheduleInfo();
      this.lastScheduleFeaturedId = schedInfo.featured.id;
      quickStrip.innerHTML = `
        <button id="btn-zone-west" class="world-quick-chip${activeZone === 'west' && !selectedReg.isSpecialRegion && !selectedReg.isBranchRegion ? ' active' : ''}">🗺️ 西の大陸${
          hasUnclearWestNew ? ' <span class="world-quick-new">新エリア</span>' : ''
        }</button>
        <button id="btn-zone-east" class="world-quick-chip${activeZone === 'east' && !selectedReg.isSpecialRegion ? ' active' : ''}">✨ 東の新大陸${
          hasUnclearEastNew ? ' <span class="world-quick-new">新エリア</span>' : ''
        }</button>
        <button id="btn-quick-schedule" class="world-quick-chip schedule-chip">⏰ ${schedInfo.featured.icon} ${schedInfo.featured.name}<span id="world-schedule-timer" class="schedule-timer-pill">${schedInfo.remainingFormatted}</span></button>
        <button id="btn-quick-branch" class="world-quick-chip route-chip-btn">🔀 次の目的地・分岐</button>
        <button id="btn-jump-special" class="world-quick-chip special-chip${selectedReg.isSpecialRegion ? ' active' : ''}">★ スペシャル駅</button>
        <button id="btn-jump-branch" class="world-quick-chip branch-chip${selectedReg.isBranchRegion ? ' active' : ''}">🎲 ランダム分岐駅</button>
      `;
      quickStrip.querySelector('#btn-zone-west')?.addEventListener('click', () => {
        sound.playClick();
        if (getRegionZone(getRegionById(this.selectedRegionId)) !== 'west') {
          this.selectedRegionId = 'meadow';
        }
        this.refreshWorldUI();
      });
      quickStrip.querySelector('#btn-zone-east')?.addEventListener('click', () => {
        sound.playClick();
        if (getRegionZone(getRegionById(this.selectedRegionId)) !== 'east') {
          this.selectedRegionId = 'bamboo';
        }
        this.refreshWorldUI();
      });
      quickStrip.querySelector('#btn-quick-schedule')?.addEventListener('click', () => {
        sound.playClick();
        this.openSpecialScheduleModal();
      });
      quickStrip.querySelector('#btn-quick-branch')?.addEventListener('click', () => {
        sound.playClick();
        const bp = getBranchPointForRegion(this.selectedRegionId);
        this.openBranchRouteModal(bp?.id);
      });
      quickStrip.querySelector('#btn-jump-special')?.addEventListener('click', () => {
        sound.playClick();
        this.selectedRegionId = this.selectedRegionId === 'special_gold' ? 'special_festival' : 'special_gold';
        this.refreshWorldUI();
      });
      quickStrip.querySelector('#btn-jump-branch')?.addEventListener('click', () => {
        sound.playClick();
        this.selectedRegionId = 'junction';
        this.refreshWorldUI();
      });
    }

    // Render Region Pins for active zone
    const pinsLayer = document.getElementById('world-pins-layer');
    if (pinsLayer) {
      pinsLayer.innerHTML = '';
      for (const reg of visibleRegions) {
        const unlocked = this.isRegionUnlocked(reg.id);
        const cleared = this.isRegionCleared(reg.id);
        const stLevel = this.getStationLevel(reg.id);
        const nav = getNavianById(reg.navianId);

        const btn = document.createElement('button');
        btn.className = `region-pin${!unlocked ? ' locked' : ''}${cleared ? ' cleared' : ''}${
          stLevel >= 2 ? ` luxury-${stLevel}` : ''
        }${reg.isSpecialRegion ? ' special-station' : ''}${reg.isBranchRegion ? ' branch-station' : ''}${
          this.selectedRegionId === reg.id ? ' current' : ''
        }`;
        btn.style.left = `${reg.mapX * 100}%`;
        btn.style.top = `${reg.mapY * 100}%`;
        const crownIcon = reg.isSpecialRegion ? '👑' : reg.isBranchRegion ? '🔀' : stLevel === 3 ? '👑' : stLevel === 2 ? '✨' : '';
        const miniStationIcon = reg.isSpecialRegion
          ? 'assets/sprites/station_special.png'
          : stLevel >= 2
            ? getStationSprite(stLevel)
            : '';
        btn.innerHTML = `
          ${crownIcon ? `<span class="region-pin-crown" aria-hidden="true">${crownIcon}</span>` : ''}
          <div class="region-pin-badge">
            <img src="${nav.sprite}" alt="${nav.name}" style="${
              nav.hueRotate ? `filter:hue-rotate(${nav.hueRotate}deg)` : ''
            }" />
          </div>
          ${miniStationIcon ? `<img class="region-pin-station-icon" src="${miniStationIcon}" alt="" aria-hidden="true" />` : ''}
          <span class="region-pin-label">${
            reg.isSpecialRegion
              ? '✨ '
              : reg.isBranchRegion
                ? ''
                : stLevel === 3
                  ? '👑 '
                  : cleared
                    ? '★ '
                    : !unlocked
                      ? '🔒 '
                      : ''
          }${reg.name}</span>
        `;
        btn.addEventListener('click', () => {
          sound.playClick();
          this.selectedRegionId = reg.id;
          this.refreshWorldUI();
        });
        pinsLayer.appendChild(btn);
      }
    }

    // Render Region Stage Drawer & Mission Pips
    this.updateMissionPips();
    this.renderRegionDrawer();
  }

  private scrollWorldMapToRegion(_regionId: string): void {
    // Active map zone automatically switches to the selected region in refreshWorldUI
  }

  private renderRegionDrawer(): void {
    const drawer = document.getElementById('region-drawer');
    if (!drawer) return;
    const reg = getRegionById(this.selectedRegionId);
    const nav = getNavianById(reg.navianId);
    const stages = getStagesByRegion(reg.id);
    const regionUnlocked = this.isRegionUnlocked(reg.id);
    const stLevel = this.getStationLevel(reg.id);
    const rankInfo = STATION_RANK_INFO[stLevel];
    const nextRank = stLevel < 3 ? STATION_RANK_INFO[(stLevel + 1) as 2 | 3] : null;
    const stationSprite = reg.isSpecialRegion ? 'assets/sprites/station_special.png' : getStationSprite(stLevel);
    const isRush = this.playMode === 'rush';

    // Pick a contextual mission banner for this region (claimable first, then region-specific, then any active)
    const claimable = getClaimableMissions(this.save);
    const regionMission =
      claimable[0] ??
      OUTING_MISSIONS.find((m) => !isMissionClaimed(this.save, m.id) && m.targetRegionId === reg.id) ??
      OUTING_MISSIONS.find((m) => !isMissionClaimed(this.save, m.id));
    let missionBannerHtml = '';
    if (regionMission) {
      const mNav = getNavianById(regionMission.navianId);
      const isReady = isMissionClaimable(this.save, regionMission);
      const prog = getMissionProgress(this.save, regionMission);
      missionBannerHtml = `
        <button id="btn-drawer-mission-banner" class="drawer-mission-banner${isReady ? ' claimable' : ''}">
          <img src="${mNav.sprite}" alt="${mNav.name}" />
          <div class="drawer-mission-banner-body">
            <div class="drawer-mission-banner-tag">${
              isReady
                ? `🎁 達成！報酬を受け取れるよ（${claimable.length}件）`
                : `🎯 おでかけミッション（${prog}/${regionMission.target}）`
            }</div>
            <div class="drawer-mission-banner-text">${mNav.name}のお願い：${regionMission.title}</div>
          </div>
          <span style="font-size:15px;font-weight:900;color:var(--wood-dark);">▶</span>
        </button>
      `;
    }

    const regionBranch = getBranchPointForRegion(reg.id);
    let branchBoxHtml = '';
    if (regionBranch) {
      const savedOptId = this.save.routeChoices?.[regionBranch.id];
      const savedOpt = savedOptId ? getBranchOptionById(regionBranch.id, savedOptId) : undefined;
      branchBoxHtml = `
        <div class="drawer-branch-box">
          <div class="drawer-branch-head">
            <span class="drawer-branch-title">🔀 ${regionBranch.title}</span>
            <button id="btn-drawer-branch-open" class="btn btn-green btn-sm">目的地をえらぶ ▶</button>
          </div>
          <div class="drawer-branch-sub">${
            savedOpt
              ? `いま選択中：<strong>${savedOpt.title}</strong>（+${savedOpt.bonusCoins}🪙ボーナス）`
              : `${regionBranch.options.length}つの分岐ルートから次の目的地を選べるよ！`
          }</div>
        </div>
      `;
    }

    drawer.innerHTML = `
      <div class="region-drawer-head">
        <img src="${nav.sprite}" alt="${nav.name}" style="${
          nav.hueRotate ? `filter:hue-rotate(${nav.hueRotate}deg)` : ''
        }" />
        <div>
          <h3 class="region-drawer-title">${reg.name}</h3>
          <p class="region-drawer-desc">${reg.subtitle} ・ ${reg.gimmickLabel}</p>
        </div>
      </div>

      <div class="station-luxury-box${stLevel === 3 || reg.isSpecialRegion ? ' grand' : ''}">
        <img class="station-luxury-thumb" src="${stationSprite}" alt="${reg.isSpecialRegion ? 'スペシャル駅舎' : rankInfo.label}" />
        <div class="station-luxury-info">
          <div class="station-luxury-rank">${
            reg.isSpecialRegion ? '👑★ スペシャル祝祭駅舎' : `${rankInfo.stars} ${rankInfo.label}`
          }</div>
          <div class="station-luxury-sub">${
            reg.isSpecialRegion
              ? 'クリアで幸運ルーレット＆レアナビアン・特別カラー解放！'
              : nextRank
                ? `つぎ：${nextRank.label}（🪙${nextRank.upgradeCost}）`
                : '✨ 最高ランクの豪華駅舎が完成！'
          }</div>
          ${
            !reg.isSpecialRegion && regionUnlocked && nextRank
              ? `<button id="btn-upgrade-station" class="btn btn-gold btn-sm" style="align-self:flex-start;margin-top:2px;" ${
                  this.save.coins < nextRank.upgradeCost ? 'disabled' : ''
                }>🏰 駅舎を豪華にする (🪙${nextRank.upgradeCost})</button>`
              : ''
          }
        </div>
      </div>

      ${branchBoxHtml}

      ${missionBannerHtml}

      <div style="margin-bottom:10px;">
        <div class="mode-toggle-wrap" role="group" aria-label="あそび方モード選択">
          <button id="btn-drawer-mode-rush" class="mode-toggle-btn${isRush ? ' active-rush' : ''}">⚡ ドキドキ（メイン）</button>
          <button id="btn-drawer-mode-normal" class="mode-toggle-btn${!isRush ? ' active-normal' : ''}">🐢 じっくり</button>
        </div>
        <div class="mode-toggle-hint" style="${
          isRush ? '' : 'color:var(--emerald-dark);background:#ecfff3;border-color:var(--emerald);'
        }">${
          isRush
            ? '⚡ メインモード！盤面拡大＋自動発車カウントダウン！電車が走っている間も線路をつなごう！報酬 +50%！'
            : '🐢 タイマーなしでゆっくり線路を考えられる練習モードだよ！'
        }</div>
      </div>

      <div class="stage-list" id="drawer-stage-list"></div>
    `;

    drawer.querySelector('#btn-drawer-branch-open')?.addEventListener('click', () => {
      sound.playClick();
      if (regionBranch) this.openBranchRouteModal(regionBranch.id);
    });

    drawer.querySelector('#btn-drawer-mission-banner')?.addEventListener('click', () => {
      sound.playClick();
      this.openMissionsModal();
    });

    drawer.querySelector('#btn-drawer-mode-normal')?.addEventListener('click', () => {
      sound.playClick();
      this.setPlayMode('normal');
    });
    drawer.querySelector('#btn-drawer-mode-rush')?.addEventListener('click', () => {
      sound.playClick();
      this.setPlayMode('rush');
    });

    drawer.querySelector('#btn-upgrade-station')?.addEventListener('click', () => {
      if (!nextRank || this.save.coins < nextRank.upgradeCost) return;
      const beforeClaimable = new Set(getClaimableMissions(this.save).map((m) => m.id));
      const prevLvl = stLevel;
      const newLvl = (stLevel + 1) as 2 | 3;
      this.save.coins -= nextRank.upgradeCost;
      this.save.stationLevels[reg.id] = newLvl;
      this.saveNow();
      this.refreshWorldUI();
      this.syncGameHandle();
      const newlyReady = getClaimableMissions(this.save).filter((m) => !beforeClaimable.has(m.id));
      if (newlyReady.length > 0) {
        this.showMissionToast(`🎯 ミッション達成！「${newlyReady[0].title}」`);
      }
      this.showStationLuxuryCelebration(reg.id, prevLvl, newLvl, false);
    });

    const list = drawer.querySelector('#drawer-stage-list')!;
    for (const st of stages) {
      const unlocked = this.save.unlockedStageIds.includes(st.id);
      const cleared = this.save.clearedStageIds.includes(st.id);
      const rushSize = getRushBoardSize(st);
      const displayCoins = isRush ? Math.round(st.rewardCoins * 1.5) : st.rewardCoins;
      const displayDiff = isRush ? `⚡拡大 ${rushSize}×${rushSize}` : st.difficultyLabel;
      const card = document.createElement('div');
      card.className = `stage-card${cleared ? ' cleared' : ''}${!unlocked ? ' locked' : ''}${
        st.isSpecialStage ? ' special-stage' : st.isRandomBranchStage ? ' branch-stage' : ''
      }`;
      const bonusTag = st.isSpecialStage
        ? ' ・ 🎁スペシャルイベント'
        : st.isRandomBranchStage
          ? ' ・ 🎲ランダム分岐'
          : '';
      const stagePrefix = cleared
        ? '✅ '
        : !unlocked
          ? '🔒 '
          : st.name.startsWith('★') || st.name.startsWith('🔀')
            ? ''
            : '🚉 ';
      card.innerHTML = `
        <div class="stage-card-info">
          <span class="stage-card-name">${stagePrefix}${st.name}</span>
          <span class="stage-card-meta">${displayDiff} ・ 報酬 🪙${displayCoins}${isRush ? ' (+50%)' : ''}${bonusTag}</span>
        </div>
      `;
      const goBtn = document.createElement('button');
      goBtn.className = `btn btn-sm ${st.isSpecialStage ? 'btn-gold' : isRush ? 'btn-primary' : cleared ? 'btn-green' : 'btn-primary'}`;
      goBtn.textContent = unlocked ? (st.isSpecialStage ? '★ 遊ぶ！' : isRush ? '⚡ 挑戦！' : cleared ? 'もういちど' : '出発準備') : '未解放';
      goBtn.disabled = !unlocked;
      goBtn.addEventListener('click', () => {
        sound.playClick();
        this.startStage(st.id);
      });
      card.appendChild(goBtn);
      list.appendChild(card);
    }
  }

  // ==================== PUZZLE STAGE ====================

  private canManipulateBoard(): boolean {
    if (
      this.currentScreen !== 'puzzle' ||
      !this.board ||
      this.activeQuiz ||
      this.celebration.isOpen() ||
      this.specialEventOpen ||
      this.branchModalOpen ||
      this.scheduleModalOpen
    ) {
      return false;
    }
    if (this.puzzleRenderer.train.derailed || this.puzzleRenderer.train.finished) {
      return false;
    }
    // In Normal mode, lock board while train runs; in Rush mode, allow real-time sliding on unlocked tiles!
    if (this.puzzleRenderer.train.active && this.playMode !== 'rush') {
      return false;
    }
    return true;
  }

  private getActiveLockedCoords(): Set<string> | undefined {
    if (this.playMode === 'rush' && this.puzzleRenderer.train.active) {
      return this.puzzleRenderer.getLockedTrainCoords(TRAIN_LEVELS[this.save.trainLevel].cars);
    }
    return undefined;
  }

  private showDerailOverlay(reason: string): void {
    const overlay = document.getElementById('rush-derail-overlay');
    const reasonEl = document.getElementById('rush-derail-reason');
    if (reasonEl) reasonEl.textContent = reason;
    overlay?.classList.add('open');
  }

  private hideDerailOverlay(): void {
    document.getElementById('rush-derail-overlay')?.classList.remove('open');
  }

  private startStage(stageId: string, chosenBranchOption?: RouteBranchOption | null): void {
    const stage = getStageById(stageId);
    this.currentStage = stage;
    this.activeBranchOption =
      chosenBranchOption && chosenBranchOption.targetStageId === stage.id ? chosenBranchOption : null;
    const prevVariant = this.lastVariantIdByStage.get(stage.id);
    this.board = generateSolvableBoard(stage, this.playMode, prevVariant);
    if (this.board.activeVariantId) {
      this.lastVariantIdByStage.set(stage.id, this.board.activeVariantId);
    }
    this.moves = 0;
    this.hintsUsed = 0;
    this.specialEventBonusEarned = 0;
    this.gateQuizCleared = this.playMode === 'rush' ? true : !stage.hasGateQuiz;
    this.puzzleRenderer.stopTrainRun();
    this.hideDerailOverlay();

    if (this.playMode === 'rush') {
      this.rushMaxTimer = getRushCountdownSeconds(this.board.size);
      this.rushTimer = this.rushMaxTimer;
      this.rushPhase = 'countdown';
      this.lastCountdownTickSec = Math.ceil(this.rushTimer);
    } else {
      this.rushPhase = 'idle';
      this.rushTimer = 0;
      this.lastCountdownTickSec = -1;
    }

    this.updatePuzzleModeToggleUI();
    const region = getRegionById(stage.regionId);
    const puzzleScreenEl = document.getElementById('screen-puzzle');
    if (puzzleScreenEl) {
      puzzleScreenEl.style.background = `radial-gradient(circle at 50% 35%, ${region.groundColor}38 0%, ${region.groundAccent}70 100%), linear-gradient(180deg, #eef6ea 0%, #d8e8cf 100%)`;
    }
    this.showScreen('puzzle');
    requestAnimationFrame(() => this.resizeAll());
    this.refreshPuzzleHUD();
    this.refreshRushHUD();

    // If this stage introduces an uncollected Navian in Mode A, greet with a fun boarding quiz!
    // (Countdown automatically pauses while quiz modal is open!)
    if (stage.quizMode === 'from_navian' && !this.save.collectedNavianIds.includes(stage.navianId)) {
      this.triggerStageQuiz(stage, () => {
        const nav = getNavianById(stage.navianId);
        this.setCheerMessage(stage.navianId, `ありがとう！${nav.name}も列車に乗るよ！ゴールまでよろしくね！`);
      });
    }
  }

  private clearDragState(): void {
    if (this.dragState) {
      try {
        if (this.puzzleCanvas.hasPointerCapture(this.dragState.pointerId)) {
          this.puzzleCanvas.releasePointerCapture(this.dragState.pointerId);
        }
      } catch {
        // Ignore if pointer capture is unsupported
      }
      this.dragState = null;
    }
    this.puzzleRenderer.clearDragPreview();
  }

  private trySlide(row: number, col: number, targetEmpty?: { row: number; col: number }): void {
    const locked = this.getActiveLockedCoords();
    if (!this.board || !canSlideTile(this.board, row, col, locked)) return;
    const tile = this.board.grid[row][col];
    const res = slideTile(this.board, row, col, true, locked, targetEmpty);
    if (res) {
      this.moves++;
      sound.playSlide();
      this.puzzleRenderer.triggerSlideAnim(tile.id, row, col, res.toRow, res.toCol);
      this.refreshPuzzleHUD();
    }
  }

  private trySlideInDirection(row: number, col: number, dir: Direction): boolean {
    const locked = this.getActiveLockedCoords();
    if (!this.board) return false;
    const moved = slideTileInDirection(this.board, row, col, dir, true, locked);
    if (moved.length === 0) return false;
    this.moves++;
    sound.playSlide();
    this.puzzleRenderer.triggerSlideAnims(moved);
    this.refreshPuzzleHUD();
    return true;
  }

  private tryRotate(row: number, col: number): void {
    const locked = this.getActiveLockedCoords();
    if (!this.board || !canRotateTile(this.board, row, col, locked)) return;
    const affected = rotateTile(this.board, row, col, locked);
    if (affected.length > 0) {
      this.moves++;
      sound.playGearRotate();
      this.puzzleRenderer.triggerRotateAnim(affected);
      this.refreshPuzzleHUD();
    }
  }

  private tryToggleBranch(row: number, col: number): void {
    const locked = this.getActiveLockedCoords();
    if (!this.board || !canToggleBranch(this.board, row, col, locked)) return;
    const res = toggleBranchJunction(this.board, row, col, locked);
    if (res) {
      this.moves++;
      sound.playBranchToggle();
      this.puzzleRenderer.spawnSparklesAtCell(
        row,
        col,
        14,
        res.selected === 1 ? ['#ffb830', '#ffe066', '#ff6b57', '#ffffff'] : ['#2ec492', '#a8f5c7', '#ffffff']
      );
      this.setCheerMessage(
        this.currentStage?.navianId ?? 'hoshi',
        res.selected === 1
          ? '🔀 🎁ボーナス分岐に切り替えたよ！スペシャル駅を通って報酬アップ！'
          : '🔀 直通ルートに切り替えたよ！ゴールへまっすぐ進もう！'
      );
      this.refreshPuzzleHUD();
    }
  }

  private refreshRushHUD(): void {
    const card = document.getElementById('rush-hud-card');
    const badge = document.getElementById('rush-hud-badge');
    const timerText = document.getElementById('rush-timer-text');
    const fill = document.getElementById('rush-gauge-fill');
    const sub = document.getElementById('rush-sub-text');
    const skipBtn = document.getElementById('btn-rush-skip-wait') as HTMLButtonElement | null;
    const departBtn = document.getElementById('btn-depart') as HTMLButtonElement | null;

    if (!card) return;
    if (this.playMode !== 'rush') {
      card.className = 'rush-hud-card';
      skipBtn?.classList.remove('visible');
      if (departBtn) {
        departBtn.textContent = '🚂 出発！';
        departBtn.disabled = false;
      }
      return;
    }

    if (this.rushPhase === 'countdown') {
      const warning = this.rushTimer <= 5.0;
      card.className = `rush-hud-card visible${warning ? ' warning' : ''}`;
      skipBtn?.classList.remove('visible');
      if (badge) badge.textContent = warning ? '🚨 まもなく発車！' : '⚡ ドキドキモード';
      if (timerText) timerText.textContent = `${Math.max(0, this.rushTimer).toFixed(1)}秒`;
      if (fill) {
        const pct = Math.max(0, Math.min(100, (this.rushTimer / this.rushMaxTimer) * 100));
        fill.style.width = `${pct}%`;
      }
      if (sub) {
        sub.textContent = warning
          ? '急いで！あと少しで電車が勝手に発車するよ！'
          : '0秒で自動発車！中継駅や信号ポイントでひと休み停車するよ！';
      }
      if (departBtn) {
        departBtn.textContent = '⚡ 今すぐ発車！';
        departBtn.disabled = false;
      }
    } else if (this.rushPhase === 'running') {
      if (this.puzzleRenderer.isStopPaused()) {
        const rem = Math.max(0, this.puzzleRenderer.train.pauseTimer);
        const dur = Math.max(0.1, this.puzzleRenderer.train.stopPauseDuration);
        const isStation = this.puzzleRenderer.train.stopPauseKind === 'station';
        const routeReady = this.board ? evaluateRoute(this.board).status === 'valid' : false;
        card.className = 'rush-hud-card visible stopping';
        skipBtn?.classList.add('visible');
        if (badge) badge.textContent = isStation ? '🚉 停車中！' : '🚦 信号停車！';
        if (timerText) timerText.textContent = `あと ${rem.toFixed(1)}秒`;
        if (fill) {
          const pct = Math.max(0, Math.min(100, (rem / dur) * 100));
          fill.style.width = `${pct}%`;
        }
        if (sub) {
          sub.textContent = routeReady
            ? '✨ ゴールまで線路完成！「すぐ出発！」で一気に発車できるよ！'
            : isStation
              ? '🐾 ナビアン乗車中！今のうちに先のパネルを動かそう！'
              : '🚦 信号待ちでひと休み！先のパネルを動かして準備しよう！';
        }
        if (departBtn) {
          departBtn.textContent = '⚡ すぐ出発！';
          departBtn.disabled = false;
        }
      } else {
        card.className = 'rush-hud-card visible running';
        skipBtn?.classList.remove('visible');
        if (badge) badge.textContent = '🚂 走行中！';
        if (timerText) timerText.textContent = this.puzzleRenderer.train.speedBoosted ? '⚡全速力！' : 'RUN!';
        if (fill) fill.style.width = '100%';
        if (sub) {
          sub.textContent = this.puzzleRenderer.train.speedBoosted
            ? '✨ ゴールまで線路完成！全速力でフィニッシュ！'
            : '電車が進行中！先のパネルを動かして線路をつなげよう！';
        }
        if (departBtn) {
          departBtn.textContent = '🚂 走行中…';
          departBtn.disabled = true;
        }
      }
    } else if (this.rushPhase === 'derailed') {
      card.className = 'rush-hud-card visible warning';
      skipBtn?.classList.remove('visible');
      if (badge) badge.textContent = '⚠️ 緊急停車';
      if (timerText) timerText.textContent = 'STOP';
      if (fill) fill.style.width = '0%';
      if (sub) sub.textContent = '線路が途切れてしまった！「やり直す」で再挑戦しよう！';
      if (departBtn) {
        departBtn.textContent = '🔄 やり直し';
        departBtn.disabled = true;
      }
    } else {
      card.className = 'rush-hud-card visible';
      skipBtn?.classList.remove('visible');
    }
  }

  private refreshPuzzleHUD(): void {
    if (!this.currentStage || !this.board) return;
    const stage = this.currentStage;
    const evalRes = evaluateRoute(this.board);
    const activeNames = this.board.activeStationNames ?? stage.stationNames;

    const titleEl = document.getElementById('puzzle-stage-title');
    const movesEl = document.getElementById('puzzle-moves');
    const coinsEl = document.getElementById('puzzle-coins');
    const emptyTag = this.board.emptyCells.length > 1 ? `・空白×${this.board.emptyCells.length}` : '';
    const sizeLabel =
      this.playMode === 'rush'
        ? `⚡${this.board.size}×${this.board.size}${emptyTag}`
        : `${stage.difficultyLabel}${emptyTag}`;
    if (titleEl) titleEl.textContent = `${stage.name} (${sizeLabel})`;
    if (movesEl) movesEl.textContent = String(this.moves);
    if (coinsEl) coinsEl.textContent = String(this.save.coins);

    // Random Route / Branch Junction / Special Event info banner
    const branchBanner = document.getElementById('puzzle-branch-banner');
    const branchTitle = document.getElementById('puzzle-branch-title');
    const branchDesc = document.getElementById('puzzle-branch-desc');
    if (branchBanner && branchTitle && branchDesc) {
      let activeBranchTile: { selected: 0 | 1 } | null = null;
      for (let r = 0; r < this.board.size; r++) {
        for (let c = 0; c < this.board.size; c++) {
          const bj = this.board.grid[r][c].branchJunction;
          if (bj) activeBranchTile = bj;
        }
      }

      const activeSched = getSpecialScheduleByStageId(stage.id);
      const activeRouteOpt =
        this.activeBranchOption && this.activeBranchOption.targetStageId === stage.id
          ? this.activeBranchOption
          : null;

      if (activeSched) {
        const schedInfo = getActiveScheduleInfo();
        const isFeatured = schedInfo.featured.id === activeSched.id;
        branchBanner.className = 'puzzle-branch-banner visible special-theme';
        branchTitle.textContent = `⏰ 特別ダイヤ：${activeSched.icon} ${activeSched.name}${
          isFeatured ? '（運行中ボーナス1.5倍！）' : '（臨時便）'
        }`;
        branchDesc.textContent = `クリアで ${activeSched.badgeIcon}${activeSched.badgeName} ＆ 🎨限定カラー「${
          getTrainColor(activeSched.unlockColor).name
        }」獲得！`;
      } else if (activeRouteOpt) {
        branchBanner.className = 'puzzle-branch-banner visible';
        branchTitle.textContent = `🔀 選択ルート：${activeRouteOpt.title}（+${activeRouteOpt.bonusCoins}🪙ボーナス！）`;
        branchDesc.textContent = `${activeRouteOpt.badge} ・ ${activeRouteOpt.missionAdvantage}`;
      } else if (this.board.activeVariantName) {
        branchBanner.className = `puzzle-branch-banner visible${stage.isSpecialStage ? ' special-theme' : ''}`;
        branchTitle.textContent = `🎲 今回のルート：${this.board.activeVariantName}`;
        branchDesc.textContent = activeBranchTile
          ? activeBranchTile.selected === 1
            ? `🔀 🎁ボーナス分岐中！(+${stage.bonusBranchCoins ?? 80}🪙＋イベント)`
            : `${this.board.activeVariantDesc ?? ''}（🔀切替で🎁ボーナス分岐へ！）`
          : (this.board.activeVariantDesc ?? 'やり直しで別のランダムルートにも挑戦できるよ！');
      } else if (activeBranchTile) {
        branchBanner.className = `puzzle-branch-banner visible${activeBranchTile.selected === 1 ? ' special-theme' : ''}`;
        branchTitle.textContent =
          activeBranchTile.selected === 1
            ? `🔀 🎁ボーナス分岐を選択中！（+${stage.bonusBranchCoins ?? 80}🪙）`
            : '🔀 直通ルートを選択中（分岐をタップで切替！）';
        branchDesc.textContent =
          activeBranchTile.selected === 1
            ? '🎁イベント駅を通って豪華ボーナス＆特別イベントを狙おう！'
            : '「🔀切替」パネルをタップすると、🎁スペシャル分岐ルートに切り替えられるよ！';
      } else if (stage.isSpecialStage) {
        branchBanner.className = 'puzzle-branch-banner visible special-theme';
        branchTitle.textContent = '★ スペシャル駅イベント開催中！';
        branchDesc.textContent = '🎁イベント駅を通ってゴールすると、豪華ルーレット＆レアナビアンが待っているよ！';
      } else {
        branchBanner.className = 'puzzle-branch-banner';
      }
    }

    // Ordered route tracker chips
    const tracker = document.getElementById('puzzle-route-tracker');
    if (tracker) {
      const chips: string[] = [];
      chips.push(`<span class="route-chip start">スタート</span>`);
      for (let i = 1; i <= this.board.waypointCount; i++) {
        const done = evalRes.reachedWaypoints.includes(i);
        const wName = activeNames[`w${i}`] ?? `駅${i}`;
        chips.push(`<span class="route-arrow">→</span>`);
        chips.push(`<span class="route-chip waypoint${done ? ' done' : ''}">${i}. ${wName}</span>`);
      }
      chips.push(`<span class="route-arrow">→</span>`);
      chips.push(`<span class="route-chip goal${evalRes.status === 'valid' ? ' done' : ''}">ゴール</span>`);
      tracker.innerHTML = chips.join('');
    }

    // Status message
    const msgEl = document.getElementById('puzzle-status-msg');
    if (msgEl) {
      if (this.playMode === 'rush' && this.rushPhase === 'running') {
        if (this.puzzleRenderer.isStopPaused()) {
          msgEl.className = 'puzzle-status-msg ok';
          msgEl.textContent =
            evalRes.status === 'valid'
              ? '✨ 線路完成！「すぐ出発！」を押すとすぐ走り出すよ！'
              : '🚉 停車中！今のうちに先のパネルをスライドして線路をつなごう！';
        } else {
          msgEl.className = evalRes.status === 'valid' ? 'puzzle-status-msg ok' : 'puzzle-status-msg warn';
          msgEl.textContent =
            evalRes.status === 'valid'
              ? '✨ ゴールまで線路がつながった！そのままゴールへ！'
              : '⚡ 電車が走行中！赤い枠のパネル以外はスライドできるよ！';
        }
      } else if (evalRes.status === 'valid') {
        msgEl.className = 'puzzle-status-msg ok';
        msgEl.textContent = !this.gateQuizCleared
          ? '線路がつながったよ！出発前に駅のゲート問題をとこう！'
          : evalRes.message;
      } else if (evalRes.status === 'wrong_order') {
        msgEl.className = 'puzzle-status-msg warn';
        msgEl.textContent = evalRes.message;
      } else {
        msgEl.className = 'puzzle-status-msg';
        msgEl.textContent = evalRes.message;
      }
    }

    // Optional gate quiz button
    const gateBtn = document.getElementById('btn-quiz-gate') as HTMLButtonElement | null;
    if (gateBtn) {
      gateBtn.style.display = !this.gateQuizCleared ? 'inline-flex' : 'none';
    }

    // Crew cheer portrait
    const activeCrewId = this.save.assignedSeats.find((s) => s !== null) ?? stage.navianId;
    const nav = getNavianById(activeCrewId);
    let cheerLine: string;
    if (this.playMode === 'rush' && this.rushPhase === 'running') {
      if (this.puzzleRenderer.isStopPaused()) {
        const stopStep = this.puzzleRenderer.train.stopPauseStep;
        cheerLine =
          this.puzzleRenderer.train.stopPauseKind === 'station'
            ? `🚉 ${stopStep?.stationName ?? '中継駅'}に停車中！ナビアンが乗車しているよ！`
            : '🚦 信号ポイントでひと休み停車中！先の線路を準備しよう！';
      } else {
        cheerLine =
          evalRes.status === 'valid'
            ? '🚂 ポッポー！しゅっぱーつ進行！ゴールまで全速力で駆け抜けよう！'
            : '⚡ 電車が走行中！先のパネルを動かして線路をつなごう！';
      }
    } else {
      cheerLine =
        evalRes.status === 'valid'
          ? 'やったぁ！線路がつながったよ！「出発！」を押して走らせよう！'
          : nav.cheerLines[this.moves % nav.cheerLines.length];
    }
    this.setCheerMessage(activeCrewId, cheerLine);
    this.refreshRushHUD();
    this.syncGameHandle();
  }

  private setCheerMessage(navianId: string, text: string): void {
    const nav = getNavianById(navianId);
    const img = document.getElementById('puzzle-cheer-img') as HTMLImageElement | null;
    const bubble = document.getElementById('puzzle-cheer-text');
    if (img) {
      img.src = nav.sprite;
      img.style.filter = nav.hueRotate ? `hue-rotate(${nav.hueRotate}deg)` : '';
    }
    if (bubble) bubble.textContent = text;
  }

  private onHintClick(): void {
    if (!this.canManipulateBoard() || !this.board) return;
    sound.playClick();
    const hint = getHintTile(this.board, this.getActiveLockedCoords());
    if (hint) {
      this.hintsUsed++;
      this.puzzleRenderer.showHint(hint.row, hint.col);
      this.setCheerMessage(
        this.currentStage?.navianId ?? 'leaf',
        hint.action === 'rotate'
          ? '赤く光ったギアパネルをタップして回転させてね！'
          : '赤く光ったパネルをスライドしてみてね！'
      );
    }
  }

  private onResetClick(): void {
    if (!this.currentStage) return;
    sound.playClick();
    this.clearDragState();
    this.hideDerailOverlay();
    this.puzzleRenderer.stopTrainRun();
    const prevVariant = this.lastVariantIdByStage.get(this.currentStage.id);
    this.board = generateSolvableBoard(this.currentStage, this.playMode, prevVariant);
    if (this.board.activeVariantId) {
      this.lastVariantIdByStage.set(this.currentStage.id, this.board.activeVariantId);
    }
    this.moves = 0;
    this.hintsUsed = 0;
    this.specialEventBonusEarned = 0;
    if (this.playMode === 'rush') {
      this.rushMaxTimer = getRushCountdownSeconds(this.board.size);
      this.rushTimer = this.rushMaxTimer;
      this.rushPhase = 'countdown';
      this.lastCountdownTickSec = Math.ceil(this.rushTimer);
    } else {
      this.rushPhase = 'idle';
      this.rushTimer = 0;
    }
    this.refreshPuzzleHUD();
  }

  private skipTrainStopPause(): void {
    if (this.playMode !== 'rush' || !this.puzzleRenderer.isStopPaused()) return;
    if (this.puzzleRenderer.skipStopPause()) {
      this.refreshPuzzleHUD();
    }
  }

  private onDepartClick(): void {
    if (!this.currentStage || !this.board) return;
    if (this.playMode === 'rush' && this.puzzleRenderer.isStopPaused()) {
      this.skipTrainStopPause();
      return;
    }
    if (this.puzzleRenderer.train.active) return;
    const stage = this.currentStage;

    // In ドキドキモード, clicking "今すぐ発車！" immediately starts the live dynamic train!
    if (this.playMode === 'rush') {
      this.launchDynamicRushTrain(stage);
      return;
    }

    const evalRes = evaluateRoute(this.board);
    if (evalRes.status !== 'valid') {
      sound.playWrong();
      const msgEl = document.getElementById('puzzle-status-msg');
      if (msgEl) {
        msgEl.className = 'puzzle-status-msg warn';
        msgEl.textContent = evalRes.message;
      }
      return;
    }

    // If stage has a Mode B gate challenge not yet cleared, prompt quiz before departure!
    if (!this.gateQuizCleared) {
      sound.playClick();
      this.triggerStageQuiz(stage, () => {
        this.gateQuizCleared = true;
        this.refreshPuzzleHUD();
        this.launchTrain(stage, evalRes.steps);
      });
      return;
    }

    this.launchTrain(stage, evalRes.steps);
  }

  private launchTrain(stage: StageDef, steps: ReturnType<typeof evaluateRoute>['steps']): void {
    sound.playWhistle();
    this.setCheerMessage(stage.navianId, 'しゅっぱーつ進行！みんな窓から手をふってるよ！');
    this.puzzleRenderer.startTrainRun(
      steps,
      (wpStep) => {
        sound.playStationBell();
        this.setCheerMessage(
          stage.navianId,
          `${wpStep.stationName ?? '中継駅'} に到着！次の駅へレッツゴー！`
        );
      },
      () => {
        this.onStageCleared(stage);
      },
      (swId) => {
        sound.playSwitchActivate();
        this.setCheerMessage(stage.navianId, `スイッチ ${swId} 作動！先の道が開いたよ！`);
      },
      () => {
        sound.playSpecialEvent();
        this.specialEventBonusEarned += 30;
        this.setCheerMessage(stage.navianId, '🎁 スペシャルイベント駅を通過！+30🪙 ＆ ゴール後に特別イベント発生！');
      }
    );
    this.syncGameHandle();
  }

  private launchDynamicRushTrain(stage: StageDef): void {
    if (!this.board || this.puzzleRenderer.train.active) return;
    this.rushPhase = 'running';
    this.rushTimer = 0;
    sound.playWhistle();
    this.setCheerMessage(stage.navianId, '⚡ 自動発車！電車が走る前に先の線路をつないでね！');
    this.puzzleRenderer.startDynamicTrainRun(
      this.board,
      (wpStep) => {
        sound.playStationBell();
        this.setCheerMessage(
          stage.navianId,
          `🚉 ${wpStep.stationName ?? '中継駅'} に停車！ナビアン乗車中だよ！今のうちに先をつなごう！`
        );
        this.refreshPuzzleHUD();
      },
      (swId) => {
        sound.playSwitchActivate();
        this.setCheerMessage(stage.navianId, `✨ スイッチ ${swId} が作動！橋・ゲートが開いたよ！`);
      },
      () => {
        this.rushPhase = 'cleared';
        this.refreshRushHUD();
        this.onStageCleared(stage);
      },
      (reason) => {
        this.rushPhase = 'derailed';
        this.save.currentRushStreak = 0;
        this.saveNow();
        sound.playDerail();
        this.setCheerMessage(stage.navianId, 'うわぁっ！線路が途切れて緊急停車したよ！もう一回挑戦しよう！');
        this.refreshRushHUD();
        this.showDerailOverlay(reason);
        this.syncGameHandle();
      },
      () => {
        sound.playStationBell();
        this.setCheerMessage(stage.navianId, '✨ 線路完成！全速力でゴールへ駆け抜けるよ！');
        this.refreshRushHUD();
      },
      () => {
        sound.playSignalStop();
        this.setCheerMessage(
          stage.navianId,
          '🚦 信号ポイントでひと休み停車！今のうちに先の線路を準備しよう！'
        );
        this.refreshPuzzleHUD();
      },
      () => {
        sound.playResumeWhistle();
        this.setCheerMessage(stage.navianId, '🚂 ポッポー！しゅっぱーつ進行！次の駅をめざして走ろう！');
        this.refreshPuzzleHUD();
      },
      () => {
        sound.playSpecialEvent();
        this.specialEventBonusEarned += 30;
        this.setCheerMessage(stage.navianId, '🎁 スペシャルイベント駅を通過！+30🪙 ＆ ゴール後に特別イベント発生！');
      }
    );
    this.refreshPuzzleHUD();
  }

  private onStageCleared(stage: StageDef): void {
    sound.playClear();
    const beforeClaimable = new Set(getClaimableMissions(this.save).map((m) => m.id));
    const wasRegionCleared = this.isRegionCleared(stage.regionId);
    const prevStationLvl = this.getStationLevel(stage.regionId);

    const firstClear = !this.save.clearedStageIds.includes(stage.id);
    const baseCoins = firstClear ? stage.rewardCoins : Math.round(stage.rewardCoins * 0.6);
    const rushBonus = this.playMode === 'rush' ? Math.round(baseCoins * 0.5) : 0;
    const branchBonus = this.puzzleRenderer.train.usedBonusBranch ? (stage.bonusBranchCoins ?? 80) : 0;
    const trackSpecialBonus = this.specialEventBonusEarned;

    // Chosen Branch Route bonus!
    let routeBonusCoins = 0;
    let routeBonusTitle = '';
    if (this.activeBranchOption && this.activeBranchOption.targetStageId === stage.id) {
      routeBonusCoins = this.activeBranchOption.bonusCoins;
      routeBonusTitle = this.activeBranchOption.title;
      this.save.branchRoutesCleared = (this.save.branchRoutesCleared ?? 0) + 1;
      this.activeBranchOption = null;
    }

    // Limited-Time Special Schedule rewards!
    const sched = getSpecialScheduleByStageId(stage.id);
    let scheduleBonusCoins = 0;
    const scheduleExtras: string[] = [];
    if (sched) {
      const schedInfo = getActiveScheduleInfo();
      const isFeatured = schedInfo.featured.id === sched.id;
      scheduleBonusCoins = isFeatured
        ? Math.round(sched.bonusCoins * sched.featuredMultiplier)
        : sched.bonusCoins;
      const clearsMap = this.save.specialScheduleClears ?? {};
      clearsMap[sched.id] = (clearsMap[sched.id] ?? 0) + 1;
      this.save.specialScheduleClears = clearsMap;
      this.save.totalSpecialSchedulesCleared = (this.save.totalSpecialSchedulesCleared ?? 0) + 1;

      const stamps = this.save.specialScheduleStamps ?? [];
      if (!stamps.includes(sched.badgeId)) {
        stamps.push(sched.badgeId);
        this.save.specialScheduleStamps = stamps;
      }
      if (!this.save.earnedBadgeIds.includes(sched.badgeId)) {
        this.save.earnedBadgeIds.push(sched.badgeId);
        scheduleExtras.push(`${sched.badgeIcon}「${sched.badgeName}」獲得！`);
      }
      if (!this.save.unlockedColors.includes(sched.unlockColor)) {
        this.save.unlockedColors.push(sched.unlockColor);
        scheduleExtras.push(`🎨 限定カラー「${getTrainColor(sched.unlockColor).name}」解放！`);
      }
    }

    const coinsEarned =
      baseCoins + rushBonus + branchBonus + trackSpecialBonus + routeBonusCoins + scheduleBonusCoins;
    this.save.coins += coinsEarned;

    if (this.playMode === 'rush') {
      const nextStreak = (this.save.currentRushStreak ?? 0) + 1;
      this.save.currentRushStreak = nextStreak;
      this.save.bestRushStreak = Math.max(this.save.bestRushStreak ?? 0, nextStreak);
    }

    if (firstClear && !sched) {
      this.save.clearedStageIds.push(stage.id);
    }
    const nextId = getNextStageId(stage.id);
    if (nextId && !this.save.unlockedStageIds.includes(nextId)) {
      this.save.unlockedStageIds.push(nextId);
    }

    // Check if clearing this stage completes the entire region's final station milestone!
    const nowRegionCleared = !sched && this.isRegionCleared(stage.regionId);
    let areaMilestoneStationLvl: (2 | 3) | null = null;
    if (!sched && !wasRegionCleared && nowRegionCleared) {
      const upgraded = Math.min(3, Math.max(2, prevStationLvl + 1)) as 2 | 3;
      this.save.stationLevels[stage.regionId] = upgraded;
      areaMilestoneStationLvl = upgraded;
    }

    let newlyCollected = false;
    if (!this.save.collectedNavianIds.includes(stage.navianId)) {
      this.save.collectedNavianIds.push(stage.navianId);
      newlyCollected = true;
      const maxSeats = TRAIN_LEVELS[this.save.trainLevel].seats;
      for (let i = 0; i < maxSeats; i++) {
        if (!this.save.assignedSeats[i]) {
          this.save.assignedSeats[i] = stage.navianId;
          break;
        }
      }
    }

    const newlyCompletedMissions = this.evaluateStageClearMissions(stage, beforeClaimable);
    const shouldTriggerSpecialEvent = Boolean(
      !sched && (stage.isSpecialStage || this.puzzleRenderer.train.visitedSpecialEvent || this.puzzleRenderer.train.usedBonusBranch)
    );
    const outgoingBranch = !sched ? getBranchPointAfterStage(stage.id) : undefined;

    this.saveNow();
    this.updateStartButtonCopy();
    this.updateMissionPips();
    this.syncGameHandle();

    const activeNames = this.board?.activeStationNames ?? stage.stationNames;

    const openClearModal = () => {
      const modal = document.getElementById('modal-clear');
      const title = document.getElementById('clear-title');
      const stats = document.getElementById('clear-stats');
      const navBox = document.getElementById('clear-navian-box');
      const navImg = document.getElementById('clear-navian-img') as HTMLImageElement | null;
      const navName = document.getElementById('clear-navian-name');
      const missionBox = document.getElementById('clear-mission-box');
      const missionList = document.getElementById('clear-mission-list');
      const branchBtn = document.getElementById('btn-clear-branch') as HTMLButtonElement | null;
      const nextBtn = document.getElementById('btn-clear-next') as HTMLButtonElement | null;

      if (title) {
        title.textContent = sched
          ? `⏰ ${sched.icon} ${sched.name} 完走！`
          : `${activeNames.goal ?? 'ゴール駅'} に到着！`;
      }
      if (stats) {
        const parts: string[] = [`手数 ${this.moves}回`, `報酬 +${baseCoins} 🪙`];
        if (rushBonus > 0) parts.push(`⚡ドキドキ +${rushBonus} 🪙`);
        if (routeBonusCoins > 0) parts.push(`🔀${routeBonusTitle} +${routeBonusCoins} 🪙`);
        if (scheduleBonusCoins > 0) parts.push(`⏰特別ダイヤ +${scheduleBonusCoins} 🪙`);
        if (branchBonus > 0) parts.push(`🔀ボーナス分岐 +${branchBonus} 🪙`);
        if (trackSpecialBonus > 0) parts.push(`🎁イベント駅 +${trackSpecialBonus} 🪙`);
        if (scheduleExtras.length > 0) parts.push(...scheduleExtras);
        stats.textContent = parts.join(' ・ ');
      }

      if (navBox && navImg && navName) {
        if (newlyCollected) {
          const nav = getNavianById(stage.navianId);
          navBox.style.display = 'flex';
          navImg.src = nav.sprite;
          navImg.style.filter = nav.hueRotate ? `hue-rotate(${nav.hueRotate}deg)` : '';
          navName.textContent = `🎉 「${nav.name}」が仲間になった！`;
        } else {
          navBox.style.display = 'none';
        }
      }

      if (missionBox && missionList) {
        const claimable = getClaimableMissions(this.save);
        if (newlyCompletedMissions.length > 0) {
          missionBox.style.display = 'flex';
          missionList.textContent = newlyCompletedMissions.map((m) => `「${m.title}」`).join('・');
        } else if (claimable.length > 0) {
          missionBox.style.display = 'flex';
          missionList.textContent = `受け取れるミッション報酬が ${claimable.length}件 あるよ！`;
        } else {
          missionBox.style.display = 'none';
        }
      }

      if (branchBtn) {
        branchBtn.style.display = outgoingBranch ? 'inline-flex' : 'none';
        if (outgoingBranch) {
          branchBtn.textContent = `🔀 次の目的地をえらぶ（${outgoingBranch.options.length}択）▶`;
        }
      }
      if (nextBtn) {
        nextBtn.style.display = nextId ? 'inline-flex' : 'none';
      }
      modal?.classList.add('open');
    };

    const runPostSpecialFlow = () => {
      if (areaMilestoneStationLvl) {
        this.showStationLuxuryCelebration(
          stage.regionId,
          prevStationLvl,
          areaMilestoneStationLvl,
          true,
          openClearModal
        );
      } else {
        openClearModal();
      }
    };

    setTimeout(() => {
      if (shouldTriggerSpecialEvent) {
        this.openSpecialEventModal(stage, runPostSpecialFlow);
      } else {
        runPostSpecialFlow();
      }
    }, 650);
  }

  // ==================== FESTIVE SPECIAL EVENT MODAL ====================

  private openSpecialEventModal(stage: StageDef, onDone: () => void): void {
    const modal = document.getElementById('modal-special-event');
    const card = document.getElementById('special-event-card');
    const badge = document.getElementById('special-event-badge');
    const title = document.getElementById('special-event-title');
    const navImg = document.getElementById('special-event-navian-img') as HTMLImageElement | null;
    const navName = document.getElementById('special-event-navian-name');
    const dialogue = document.getElementById('special-event-dialogue');
    const grid = document.getElementById('special-chest-grid');
    const banner = document.getElementById('special-reward-banner');
    const headline = document.getElementById('special-reward-headline');
    const detail = document.getElementById('special-reward-detail');
    const quizBtn = document.getElementById('btn-special-bonus-quiz') as HTMLButtonElement | null;
    const contBtn = document.getElementById('btn-special-continue') as HTMLButtonElement | null;
    if (!modal || !grid || !banner || !contBtn) {
      onDone();
      return;
    }

    const isFestival = stage.specialEventType === 'festival_chest' || stage.regionId === 'special_festival';
    const hostNavianId = isFestival ? 'matsuri' : 'lucky';
    const hostNav = getNavianById(hostNavianId);
    const unlockColorId: TrainColorId = isFestival ? 'golden_festival' : 'lucky_starlight';
    const unlockColorName = isFestival ? '黄金フェスティバル' : 'ラッキースター';

    this.specialEventOpen = true;
    this.syncGameHandle();
    sound.playSpecialEvent();

    if (card) card.className = `modal-card special-event-card${isFestival ? ' festival-theme' : ''}`;
    if (badge) {
      badge.style.background = isFestival ? '#d94c3d' : '#e59617';
      badge.textContent = isFestival ? '🏮 お祭りスペシャルイベント！' : '★ 幸運のスペシャルイベント！';
    }
    if (title) {
      title.textContent = isFestival ? 'お祭りランタン宝箱パレード！' : '幸運のゴールド・ルーレット！';
    }
    if (navImg) navImg.src = hostNav.sprite;
    if (navName) navName.textContent = `★ レアナビアン「${hostNav.name}」`;
    if (dialogue) {
      dialogue.textContent = isFestival
        ? 'わっしょい！スペシャル駅へようこそ！3つの祝祭宝箱から1つえらんでお宝をゲットしよう！'
        : 'きらきらスペシャル駅へようこそ！3つの幸運宝箱から1つえらんで、豪華なごほうびをもらってね！';
    }

    banner.classList.remove('show');
    contBtn.style.display = 'none';
    if (quizBtn) {
      quizBtn.style.display = 'none';
      quizBtn.disabled = false;
      quizBtn.textContent = '✨ ボーナスクイズ (+80🪙)';
    }

    const chestOptions = isFestival
      ? [
          { icon: '🏮', label: '提灯の宝箱', coins: 100, title: '🎊 大吉・祝祭ジャックポット！' },
          { icon: '🎁', label: '花火の宝箱', coins: 120, title: '🎆 超大当たり・花火ボーナス！' },
          { icon: '🥁', label: '太鼓の宝箱', coins: 90, title: '✨ お祭りラッキーボーナス！' },
        ]
      : [
          { icon: '🍀', label: '四つ葉の宝箱', coins: 110, title: '🌟 幸運の大当たり！' },
          { icon: '👑', label: '王冠の宝箱', coins: 130, title: '👑 ゴールド・ジャックポット！' },
          { icon: '💎', label: '星くずの宝箱', coins: 95, title: '✨ きらめきラッキー賞！' },
        ];

    // Shuffle rewards behind the 3 chests
    const shuffledCoins = [...chestOptions].sort(() => Math.random() - 0.5);
    let picked = false;
    grid.innerHTML = '';

    const buttons: HTMLButtonElement[] = [];
    chestOptions.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = 'special-chest-btn';
      btn.innerHTML = `<span class="special-chest-icon">${opt.icon}</span><span class="special-chest-label">${opt.label}</span>`;
      btn.addEventListener('click', () => {
        if (picked) return;
        picked = true;
        buttons.forEach((b) => (b.disabled = true));

        // Short festive roulette highlight spin before revealing!
        let tick = 0;
        const spinTimer = window.setInterval(() => {
          buttons.forEach((b, bi) => b.classList.toggle('spinning', bi === tick % buttons.length));
          sound.playRouletteTick(tick);
          tick++;
          if (tick >= 7) {
            window.clearInterval(spinTimer);
            buttons.forEach((b) => b.classList.remove('spinning'));
            btn.classList.add('picked');
            const prize = shuffledCoins[idx];
            btn.innerHTML = `<span class="special-chest-icon">🎉</span><span class="special-chest-label">+${prize.coins}🪙</span>`;

            // Grant rewards
            this.save.coins += prize.coins;
            this.save.totalSpecialEvents = (this.save.totalSpecialEvents ?? 0) + 1;
            const clearedList = this.save.specialEventsCleared ?? [];
            if (!clearedList.includes(stage.id)) clearedList.push(stage.id);
            this.save.specialEventsCleared = clearedList;

            const extras: string[] = [`レールコイン +${prize.coins}🪙`];

            // Recruit rare Navian if not yet collected!
            if (!this.save.collectedNavianIds.includes(hostNavianId)) {
              this.save.collectedNavianIds.push(hostNavianId);
              const maxSeats = TRAIN_LEVELS[this.save.trainLevel].seats;
              for (let s = 0; s < maxSeats; s++) {
                if (!this.save.assignedSeats[s]) {
                  this.save.assignedSeats[s] = hostNavianId;
                  break;
                }
              }
              extras.push(`★ レアナビアン「${hostNav.name}」が仲間に！`);
            }

            // Unlock special festive train color!
            if (!this.save.unlockedColors.includes(unlockColorId)) {
              this.save.unlockedColors.push(unlockColorId);
              extras.push(`🎨 特別カラー「${unlockColorName}」解放！`);
            }

            // Grant special commemorative badge!
            const specBadgeId = isFestival ? 'badge_special_festival' : 'badge_special_gold';
            if (!this.save.earnedBadgeIds.includes(specBadgeId)) {
              this.save.earnedBadgeIds.push(specBadgeId);
              extras.push(isFestival ? '🏅 祝祭ランタン勲章ゲット！' : '🏅 黄金の招待状バッジゲット！');
            }

            this.saveNow();
            sound.playTrainFanfare();
            this.syncGameHandle();

            if (headline) headline.textContent = prize.title;
            if (detail) detail.textContent = extras.join(' ／ ');
            banner.classList.add('show');
            contBtn.style.display = 'inline-flex';
            if (quizBtn) quizBtn.style.display = 'inline-flex';
          }
        }, 75);
      });
      buttons.push(btn);
      grid.appendChild(btn);
    });

    if (quizBtn) {
      quizBtn.onclick = () => {
        sound.playClick();
        quizBtn.disabled = true;
        const q = pickQuizQuestion(this.save.grade, this.save.subject, this.save.missedQuestionIds, false);
        this.openQuizModal(q, 'from_navian', hostNavianId, () => {
          this.save.coins += 80;
          sound.playCoin();
          this.saveNow();
          this.syncGameHandle();
          quizBtn.textContent = '✅ ボーナス +80🪙 獲得！';
          if (detail) detail.textContent += ' ／ ✨ クイズボーナス +80🪙！';
        });
      };
    }

    contBtn.onclick = () => {
      sound.playClick();
      this.specialEventOpen = false;
      modal.classList.remove('open');
      this.syncGameHandle();
      onDone();
    };

    modal.classList.add('open');
  }

  // ==================== LEARNING QUIZ SYSTEM ====================

  private triggerStageQuiz(stage: StageDef, onSolved: () => void): void {
    const q = pickQuizQuestion(this.save.grade, this.save.subject, this.save.missedQuestionIds, false);
    this.openQuizModal(q, stage.quizMode, stage.navianId, onSolved);
  }

  private startPracticeQuiz(): void {
    const q = pickQuizQuestion(this.save.grade, this.save.subject, this.save.missedQuestionIds, true);
    const navId = this.save.collectedNavianIds[Math.floor(Math.random() * this.save.collectedNavianIds.length)] ?? 'leaf';
    this.openQuizModal(q, 'help_navian', navId, () => {
      this.save.coins += 15;
      sound.playCoin();
      this.saveNow();
      this.renderEncyclopediaScreen();
    });
  }

  private openQuizModal(
    question: QuizQuestion,
    mode: QuizMode,
    navianId: string,
    onSolved: () => void
  ): void {
    this.activeQuiz = { question, mode, navianId, solved: false, onSolved };
    this.syncGameHandle();

    const nav = getNavianById(navianId);
    const img = document.getElementById('quiz-navian-img') as HTMLImageElement;
    const pill = document.getElementById('quiz-mode-pill')!;
    const dlg = document.getElementById('quiz-dialogue')!;
    const meta = document.getElementById('quiz-meta')!;
    const qBox = document.getElementById('quiz-question-box')!;
    const choicesWrap = document.getElementById('quiz-choices')!;
    const fb = document.getElementById('quiz-feedback')!;
    const contBtn = document.getElementById('btn-quiz-continue') as HTMLButtonElement;

    img.src = nav.sprite;
    img.style.filter = nav.hueRotate ? `hue-rotate(${nav.hueRotate}deg)` : '';

    if (mode === 'from_navian') {
      pill.className = 'quiz-mode-pill';
      pill.textContent = 'ナビアンから出題';
      dlg.textContent = `「${nav.name}だよ！ぼくを列車に乗せてほしいな！この問題に答えてね！」`;
    } else {
      pill.className = 'quiz-mode-pill help';
      pill.textContent = 'ナビアンをサポート';
      dlg.textContent = `「${nav.name}だよ！駅のゲートを開けるのに、この問題を解かなくちゃ！答えをいっしょに選んで！」`;
    }

    meta.textContent = `小学${question.grade}年 ・ ${SUBJECT_LABELS[question.subject]}（何度でもやり直せます）`;
    qBox.innerHTML = question.prompt.replace(/\n/g, '<br>');
    fb.className = 'quiz-feedback';
    fb.textContent = '';
    contBtn.style.display = 'none';

    choicesWrap.innerHTML = '';
    question.choices.forEach((choiceText, idx) => {
      const btn = document.createElement('button');
      btn.className = 'btn quiz-choice-btn';
      btn.textContent = choiceText;
      btn.addEventListener('click', () => this.handleQuizAnswer(idx, btn));
      choicesWrap.appendChild(btn);
    });

    document.getElementById('modal-quiz')?.classList.add('open');
  }

  private handleQuizAnswer(choiceIdx: number, btn: HTMLButtonElement): void {
    if (!this.activeQuiz || this.activeQuiz.solved) return;
    const { question, mode } = this.activeQuiz;
    const fb = document.getElementById('quiz-feedback')!;
    const contBtn = document.getElementById('btn-quiz-continue') as HTMLButtonElement;

    this.save.totalQuizAnswered++;

    if (choiceIdx === question.answerIndex) {
      this.activeQuiz.solved = true;
      const beforeClaimable = new Set(getClaimableMissions(this.save).map((m) => m.id));
      this.save.totalQuizCorrect++;
      this.save.missedQuestionIds = this.save.missedQuestionIds.filter((id) => id !== question.id);
      for (const m of OUTING_MISSIONS) {
        if (m.kind === 'quiz_correct' && !isMissionClaimed(this.save, m.id)) {
          this.save.missionProgress[m.id] = Math.min(m.target, this.save.totalQuizCorrect);
        }
      }
      this.saveNow();
      this.updateMissionPips();
      this.syncGameHandle();

      const newlyReady = getClaimableMissions(this.save).filter((m) => !beforeClaimable.has(m.id));
      if (newlyReady.length > 0) {
        this.showMissionToast(`🎯 ミッション達成！「${newlyReady[0].title}」`);
      }

      sound.playCorrect();
      btn.classList.add('btn-green');
      fb.className = 'quiz-feedback show correct';
      fb.textContent =
        mode === 'from_navian'
          ? `⭕ せいかい！ ${question.explanation} 「やったー！列車に乗せてくれてありがとう！」`
          : `⭕ せいかい！ ${question.explanation} 「すごい！駅のゲートが開いたよ！」`;
      contBtn.style.display = 'inline-flex';
    } else {
      if (!this.save.missedQuestionIds.includes(question.id)) {
        this.save.missedQuestionIds.push(question.id);
      }
      this.saveNow();
      sound.playWrong();
      btn.disabled = true;
      fb.className = 'quiz-feedback show wrong';
      fb.textContent = `おしい！もういちど考えてみよう！ 💡 ヒント：${question.hint}`;
    }
  }

  private closeQuizModal(): void {
    this.activeQuiz = null;
    document.getElementById('modal-quiz')?.classList.remove('open');
    this.syncGameHandle();
  }

  // ==================== LEARNING SETTINGS MODAL ====================

  private openSettingsModal(): void {
    const gradeGrid = document.getElementById('settings-grade-grid')!;
    const subjectGrid = document.getElementById('settings-subject-grid')!;

    const renderPills = () => {
      gradeGrid.innerHTML = '';
      for (const g of GRADES) {
        const b = document.createElement('button');
        b.className = `pill-choice${this.save.grade === g ? ' active' : ''}`;
        b.textContent = `${g}年生`;
        b.addEventListener('click', () => {
          sound.playClick();
          this.save.grade = g;
          this.saveNow();
          renderPills();
        });
        gradeGrid.appendChild(b);
      }

      subjectGrid.innerHTML = '';
      for (const s of SUBJECTS) {
        const b = document.createElement('button');
        b.className = `pill-choice${this.save.subject === s ? ' active' : ''}`;
        b.textContent = SUBJECT_LABELS[s];
        b.addEventListener('click', () => {
          sound.playClick();
          this.save.subject = s;
          this.saveNow();
          renderPills();
        });
        subjectGrid.appendChild(b);
      }
    };

    renderPills();
    document.getElementById('modal-settings')?.classList.add('open');
  }

  // ==================== TRAIN DEPOT ====================

  private renderDepotScreen(): void {
    const coinsEl = document.getElementById('depot-coins');
    if (coinsEl) coinsEl.textContent = String(this.save.coins);

    const wrap = document.getElementById('depot-content');
    if (!wrap) return;

    const lvl = TRAIN_LEVELS[this.save.trainLevel];
    const activeModel = TRAIN_LEVELS[this.save.equippedTrainModel ?? this.save.trainLevel];
    const nextLvl = this.save.trainLevel < 3 ? TRAIN_LEVELS[(this.save.trainLevel + 1) as 2 | 3] : null;
    const colorTheme = getTrainColor(this.save.equippedColor);
    const hueStyle = colorTheme.hueRotate ? `filter:hue-rotate(${colorTheme.hueRotate}deg)` : '';

    // Build visual consist preview
    let carsHtml = '';
    for (let c = lvl.cars - 1; c >= 0; c--) {
      const sA = c * 2;
      const sB = c * 2 + 1;
      const renderSlot = (seatIdx: number) => {
        const navId = this.save.assignedSeats[seatIdx];
        const selected = this.selectedSeatIndex === seatIdx;
        if (navId) {
          const nav = getNavianById(navId);
          return `<button class="seat-slot filled${selected ? ' selected' : ''}" data-seat="${seatIdx}" title="${nav.name}">
            <img src="${nav.sprite}" alt="${nav.name}" style="${nav.hueRotate ? `filter:hue-rotate(${nav.hueRotate}deg)` : ''}" />
          </button>`;
        }
        return `<button class="seat-slot${selected ? ' selected' : ''}" data-seat="${seatIdx}" title="あき席">＋</button>`;
      };
      carsHtml += `
        <div class="depot-car-box">
          <div class="depot-seat-slots">${renderSlot(sA)}${renderSlot(sB)}</div>
          <img class="depot-car-img" src="assets/sprites/train_car.png" alt="客車" style="${hueStyle}" />
          <span style="font-size:12px;font-weight:800;color:#fff;text-shadow:0 1px 3px #000;">${c + 1}号車</span>
        </div>
      `;
    }

    wrap.innerHTML = `
      <div class="depot-train-preview">
        <div style="font-size:18px;font-weight:900;color:var(--wood-dark);background:rgba(255,255,255,0.85);padding:4px 16px;border-radius:999px;border:2px solid var(--wood-dark);">
          LEVEL ${lvl.level}：${activeModel.name}（乗車人数 ${lvl.seats}体）
        </div>
        <div class="depot-train-consist">
          ${carsHtml}
          <div class="depot-car-box">
            <div style="height:52px;display:flex;align-items:flex-end;font-size:12px;font-weight:800;color:var(--wood-dark);">先頭機関車</div>
            <img class="depot-car-img" src="${activeModel.sprite}" alt="${activeModel.name}" style="${hueStyle}" />
            <span style="font-size:12px;font-weight:800;color:#fff;text-shadow:0 1px 3px #000;">${colorTheme.name}</span>
          </div>
        </div>
        <div style="font-size:13px;font-weight:800;color:var(--wood-dark);background:rgba(255,255,255,0.8);padding:4px 12px;border-radius:10px;">
          上の座席をタップしてから、下の仲間を選ぶと客車に乗せかえられます！
        </div>
      </div>

      <div class="depot-grid">
        <div class="story-card">
          <h3 class="section-title">🚂 列車のレベル強化</h3>
          <p style="font-size:14px;margin:0 0 10px;line-height:1.45;">${lvl.desc}</p>
          ${
            nextLvl
              ? `<div style="background:#fff;border:2px solid var(--wood-light);border-radius:14px;padding:10px;margin-bottom:10px;">
                  <div style="font-weight:800;color:var(--emerald-dark);">つぎの強化：LEVEL ${nextLvl.level}「${nextLvl.name}」</div>
                  <div style="font-size:13px;color:var(--ink-soft);margin-top:3px;">乗車人数 ${nextLvl.seats}体 ・ 客車 ${nextLvl.cars}両</div>
                </div>
                <button id="btn-upgrade-train" class="btn btn-primary" style="width:100%;" ${
                  this.save.coins < nextLvl.upgradeCost ? 'disabled' : ''
                }>🪙 ${nextLvl.upgradeCost} コインで強化する</button>`
              : `<div class="puzzle-status-msg ok">✨ 最高レベル「ナビアン特急」に到達しました！</div>`
          }
        </div>

        <div class="story-card">
          <h3 class="section-title">🎨 車体カラー・装飾</h3>
          <div class="color-swatch-row" id="depot-color-row"></div>
        </div>
      </div>

      <div class="story-card">
        <h3 class="section-title">🚃 車両モデルをのりかえる</h3>
        <div class="train-model-grid" id="depot-model-grid"></div>
      </div>

      <div class="story-card">
        <h3 class="section-title">🐾 乗せるナビアンをえらぶ（座席 ${
          this.selectedSeatIndex !== null ? `#${this.selectedSeatIndex + 1} を選択中` : 'をタップして選択'
        }）</h3>
        <div class="color-swatch-row" id="depot-crew-picker"></div>
      </div>
    `;

    // Bind seat clicks
    wrap.querySelectorAll<HTMLButtonElement>('[data-seat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.selectedSeatIndex = Number(btn.dataset.seat);
        this.renderDepotScreen();
      });
    });

    // Bind upgrade button
    wrap.querySelector('#btn-upgrade-train')?.addEventListener('click', () => {
      if (!nextLvl || this.save.coins < nextLvl.upgradeCost) return;
      const beforeClaimable = new Set(getClaimableMissions(this.save).map((m) => m.id));
      const prevLevel = this.save.trainLevel;
      this.save.coins -= nextLvl.upgradeCost;
      this.save.trainLevel = nextLvl.level;
      this.save.equippedTrainModel = nextLvl.level;
      this.titleTrainImg.src = nextLvl.sprite;
      this.saveNow();
      this.renderDepotScreen();
      this.syncGameHandle();
      const newlyReady = getClaimableMissions(this.save).filter((m) => !beforeClaimable.has(m.id));
      if (newlyReady.length > 0) {
        this.showMissionToast(`🎯 ミッション達成！「${newlyReady[0].title}」`);
      }
      this.showTrainUpgradeCelebration(prevLevel, nextLvl.level);
    });

    // Bind train model switcher
    const modelGrid = wrap.querySelector('#depot-model-grid')!;
    for (const modelLvl of [1, 2, 3] as const) {
      const info = TRAIN_LEVELS[modelLvl];
      const unlocked = modelLvl <= this.save.trainLevel;
      const equipped = (this.save.equippedTrainModel ?? this.save.trainLevel) === modelLvl;
      const card = document.createElement('button');
      card.className = `train-model-card${equipped ? ' equipped' : ''}${!unlocked ? ' locked' : ''}`;
      card.disabled = !unlocked;
      card.innerHTML = `
        <img src="${info.sprite}" alt="${info.name}" style="${unlocked ? hueStyle : ''}" />
        <div style="font-size:14px;font-weight:900;color:var(--wood-dark);">${info.name}</div>
        <div style="font-size:12px;font-weight:800;color:${
          equipped ? 'var(--emerald-dark)' : unlocked ? 'var(--wood-mid)' : 'var(--ink-soft)'
        };">${equipped ? '✅ 乗車中' : unlocked ? 'のりかえる ▶' : `🔒 LV.${modelLvl}で解放`}</div>
      `;
      card.addEventListener('click', () => {
        if (!unlocked || equipped) return;
        this.save.equippedTrainModel = modelLvl;
        this.titleTrainImg.src = info.sprite;
        this.saveNow();
        this.renderDepotScreen();
        this.syncGameHandle();
        this.showTrainModelCelebration(modelLvl, colorTheme, false);
      });
      modelGrid.appendChild(card);
    }

    // Bind color swatches
    this.updateMissionPips();
    const colorRow = wrap.querySelector('#depot-color-row')!;
    for (const theme of TRAIN_COLORS) {
      const owned = this.save.unlockedColors.includes(theme.id);
      const equipped = this.save.equippedColor === theme.id;
      const lockedByMission = !owned && Boolean(theme.missionOnly);
      const b = document.createElement('button');
      b.className = `swatch-btn${equipped ? ' equipped' : ''}`;
      if (theme.unlockHint) {
        b.title = lockedByMission ? `解放条件：${theme.unlockHint}` : `ミッション限定カラー（${theme.unlockHint}）`;
      }
      const statusLabel = equipped
        ? ' ✓'
        : owned
          ? theme.missionOnly
            ? ' 🎯限定'
            : ''
          : lockedByMission
            ? ' (🎯ミッション限定)'
            : ` (🪙${theme.cost})`;
      b.innerHTML = `<span class="swatch-dot" style="background:${theme.swatch}"></span>${theme.name}${statusLabel}`;
      b.disabled = lockedByMission || (!owned && this.save.coins < theme.cost);
      b.addEventListener('click', () => {
        let newlyBought = false;
        if (!owned) {
          if (lockedByMission || this.save.coins < theme.cost) return;
          this.save.coins -= theme.cost;
          this.save.unlockedColors.push(theme.id as TrainColorId);
          newlyBought = true;
        } else {
          sound.playClick();
        }
        this.save.equippedColor = theme.id;
        this.saveNow();
        this.renderDepotScreen();
        this.syncGameHandle();
        if (newlyBought) {
          this.showTrainModelCelebration(this.save.equippedTrainModel ?? this.save.trainLevel, theme, true);
        }
      });
      colorRow.appendChild(b);
    }

    // Bind crew picker
    const crewRow = wrap.querySelector('#depot-crew-picker')!;
    for (const navId of this.save.collectedNavianIds) {
      const nav = getNavianById(navId);
      const b = document.createElement('button');
      b.className = 'swatch-btn';
      b.innerHTML = `<img src="${nav.sprite}" alt="${nav.name}" style="width:28px;height:28px;object-fit:contain;${
        nav.hueRotate ? `filter:hue-rotate(${nav.hueRotate}deg)` : ''
      }" /> ${nav.name}`;
      b.addEventListener('click', () => {
        const seatIdx = this.selectedSeatIndex ?? 0;
        // Remove from any other seat so each Navian rides in one seat
        for (let i = 0; i < this.save.assignedSeats.length; i++) {
          if (this.save.assignedSeats[i] === navId) this.save.assignedSeats[i] = null;
        }
        this.save.assignedSeats[seatIdx] = navId;
        sound.playClick();
        this.saveNow();
        this.renderDepotScreen();
      });
      crewRow.appendChild(b);
    }

    // Add "おりる" option
    const clearBtn = document.createElement('button');
    clearBtn.className = 'swatch-btn';
    clearBtn.textContent = '座席をあける';
    clearBtn.addEventListener('click', () => {
      if (this.selectedSeatIndex !== null) {
        this.save.assignedSeats[this.selectedSeatIndex] = null;
        sound.playClick();
        this.saveNow();
        this.renderDepotScreen();
      }
    });
    crewRow.appendChild(clearBtn);
  }

  // ==================== CELEBRATION TRIGGERS ====================

  private showTrainUpgradeCelebration(prevLevel: 1 | 2 | 3, newLevel: 1 | 2 | 3): void {
    const prev = TRAIN_LEVELS[prevLevel];
    const next = TRAIN_LEVELS[newLevel];
    const color = getTrainColor(this.save.equippedColor);
    const filter = color.hueRotate ? `hue-rotate(${color.hueRotate}deg)` : undefined;

    this.celebration.show({
      kind: 'train_upgrade',
      badgeText: `✨ LEVEL ${next.level} にパワーアップ！`,
      headline: '列車がパワーアップ！',
      subheadline: `「${next.name}」が誕生したよ！`,
      description: next.desc,
      beforeSprite: prev.sprite,
      beforeFilter: filter,
      afterSprite: next.sprite,
      afterFilter: filter,
      carSprite: 'assets/sprites/train_car.png',
      carCount: next.cars,
      highlights: [
        `🚃 客車 ${prev.cars}両 → ${next.cars}両`,
        `🐾 乗車人数 ${prev.seats}体 → ${next.seats}体`,
        `✨ 新型ボディ解放！`,
      ],
      fireworks: false,
      onClose: () => this.syncGameHandle(),
    });
    this.syncGameHandle();
  }

  private showTrainModelCelebration(
    modelLevel: 1 | 2 | 3,
    colorTheme: ReturnType<typeof getTrainColor>,
    isNewColor: boolean
  ): void {
    const info = TRAIN_LEVELS[modelLevel];
    const lvl = TRAIN_LEVELS[this.save.trainLevel];
    const filter = colorTheme.hueRotate ? `hue-rotate(${colorTheme.hueRotate}deg)` : undefined;

    this.celebration.show({
      kind: 'train_model',
      badgeText: isNewColor ? '🎨 新カラー解放！' : '🚃 車両チェンジ！',
      headline: isNewColor ? '新しいカラーにおめかし！' : '新しい車両に乗り換えた！',
      subheadline: `${info.name}（${colorTheme.name}）`,
      description: isNewColor
        ? `${colorTheme.name}カラーのピカピカな車体で、さあ次の駅へ出発しよう！`
        : `先頭車両を「${info.name}」にチェンジ！新しい気分で鉄道の旅を楽しもう！`,
      afterSprite: info.sprite,
      afterFilter: filter,
      carSprite: 'assets/sprites/train_car.png',
      carCount: lvl.cars,
      highlights: [
        `🚂 ${info.name}`,
        `🎨 ${colorTheme.name}`,
        `🐾 最大${lvl.seats}体乗車`,
      ],
      fireworks: false,
      onClose: () => this.syncGameHandle(),
    });
    this.syncGameHandle();
  }

  private showStationLuxuryCelebration(
    regionId: string,
    prevLvl: 1 | 2 | 3,
    newLvl: 2 | 3,
    isAreaMilestone: boolean,
    onClose?: () => void
  ): void {
    const reg = getRegionById(regionId);
    const rank = STATION_RANK_INFO[newLvl];
    const beforeSprite = getStationSprite(prevLvl);

    this.celebration.show({
      kind: 'station_luxury',
      badgeText: isAreaMilestone ? '👑 エリア制覇おめでとう！' : '🏰 駅舎グレードアップ！',
      headline: isAreaMilestone ? '駅舎が豪華になった！' : '駅舎が豪華になった！',
      subheadline: `${reg.name}・${rank.stars} ${rank.label}`,
      description: isAreaMilestone
        ? `${reg.name}の最終駅をクリア！お祝いに時計塔と黄金の屋根がきらめく豪華な駅舎へ生まれ変わったよ！`
        : rank.desc,
      beforeSprite,
      afterSprite: getStationSprite(newLvl),
      highlights: [
        `${rank.stars} ${rank.label}`,
        isAreaMilestone ? '🎉 エリア全駅制覇！' : '✨ ワールドマップが豪華に！',
        '🎆 祝賀花火打ち上げ！',
      ],
      fireworks: true,
      onClose: () => {
        this.refreshWorldUI();
        this.syncGameHandle();
        onClose?.();
      },
    });
    this.syncGameHandle();
  }

  // ==================== OUTING MISSIONS (おでかけミッション) ====================

  private updateMissionPips(): void {
    const count = getClaimableMissions(this.save).length;
    for (const id of ['world-mission-pip', 'depot-mission-pip']) {
      const el = document.getElementById(id);
      if (!el) continue;
      el.textContent = String(count);
      el.classList.toggle('show', count > 0);
    }
  }

  private showMissionToast(text: string): void {
    const toast = document.getElementById('mission-toast');
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('show');
    if (this.missionToastTimer !== null) {
      window.clearTimeout(this.missionToastTimer);
    }
    this.missionToastTimer = window.setTimeout(() => {
      toast.classList.remove('show');
      this.missionToastTimer = null;
    }, 3200);
  }

  private evaluateStageClearMissions(stage: StageDef, beforeClaimable?: Set<string>): OutingMissionDef[] {
    const activeSeats = this.save.assignedSeats.slice(0, TRAIN_LEVELS[this.save.trainLevel].seats);
    const newlyCompleted: OutingMissionDef[] = [];

    for (const m of OUTING_MISSIONS) {
      if (isMissionClaimed(this.save, m.id)) continue;
      const prev = getMissionProgress(this.save, m);

      // Derived-progress missions (rush_streak, station_upgrade, train_upgrade, total_stages_clear, collect_navians, branch_route_clear, special_schedule_clear)
      if (
        m.kind === 'rush_streak' ||
        m.kind === 'station_upgrade' ||
        m.kind === 'train_upgrade' ||
        m.kind === 'total_stages_clear' ||
        m.kind === 'collect_navians' ||
        m.kind === 'branch_route_clear' ||
        m.kind === 'special_schedule_clear'
      ) {
        this.save.missionProgress[m.id] = prev;
        if (prev >= m.target && (!beforeClaimable || !beforeClaimable.has(m.id))) {
          newlyCompleted.push(m);
        }
        continue;
      }

      if (prev >= m.target) continue;

      let matched = false;
      if (m.kind === 'rush_clear') {
        matched = this.playMode === 'rush';
      } else if (m.kind === 'bring_navian') {
        matched = Boolean(m.targetNavianId && activeSeats.includes(m.targetNavianId));
      } else if (m.kind === 'region_clear') {
        matched = stage.regionId === m.targetRegionId;
      } else if (m.kind === 'no_hint_clear') {
        matched = this.hintsUsed === 0;
      } else if (m.kind === 'fast_moves_clear') {
        matched = this.moves <= (m.maxMoves ?? 12);
      }

      if (matched) {
        const next = Math.min(m.target, prev + 1);
        this.save.missionProgress[m.id] = next;
        if (next >= m.target && prev < m.target) {
          newlyCompleted.push(m);
        }
      }
    }

    if (newlyCompleted.length > 0) {
      this.showMissionToast(`🎯 ミッション達成！「${newlyCompleted[0].title}」`);
    }
    return newlyCompleted;
  }

  private openMissionsModal(): void {
    document.getElementById('mission-toast')?.classList.remove('show');
    if (this.missionToastTimer !== null) {
      window.clearTimeout(this.missionToastTimer);
      this.missionToastTimer = null;
    }
    this.missionsOpen = true;
    this.renderMissionsModal();
    document.getElementById('modal-missions')?.classList.add('open');
    this.syncGameHandle();
  }

  private closeMissionsModal(): void {
    this.missionsOpen = false;
    document.getElementById('modal-missions')?.classList.remove('open');
    this.syncGameHandle();
  }

  private renderMissionsModal(): void {
    const countPill = document.getElementById('missions-count-pill');
    const badgePill = document.getElementById('missions-badge-pill');
    const tabList = document.getElementById('tab-missions-list');
    const tabBadges = document.getElementById('tab-missions-badges');
    const body = document.getElementById('missions-list-body');
    if (!body) return;

    if (countPill) {
      countPill.textContent = `達成 ${this.save.claimedMissionIds.length}/${OUTING_MISSIONS.length}`;
    }
    if (badgePill) {
      badgePill.textContent = `🏅 バッジ ${this.save.earnedBadgeIds.length}個`;
    }
    tabList?.classList.toggle('active', this.missionsTab === 'list');
    tabList?.setAttribute('aria-selected', String(this.missionsTab === 'list'));
    tabBadges?.classList.toggle('active', this.missionsTab === 'badges');
    tabBadges?.setAttribute('aria-selected', String(this.missionsTab === 'badges'));

    body.innerHTML = '';

    if (this.missionsTab === 'badges') {
      const shelf = document.createElement('div');
      shelf.className = 'badge-shelf-grid';
      for (const b of ALL_BADGES) {
        const earned = this.save.earnedBadgeIds.includes(b.id);
        const item = document.createElement('div');
        item.className = `badge-shelf-item${earned ? '' : ' locked'}`;
        item.innerHTML = `
          <div class="badge-shelf-icon">${earned ? b.icon : '🔒'}</div>
          <div class="badge-shelf-name">${earned ? b.name : '？？？バッジ'}</div>
          <div style="font-size:11px;font-weight:700;color:var(--ink-soft);">${b.sourceTitle}</div>
        `;
        shelf.appendChild(item);
      }
      body.appendChild(shelf);
      return;
    }

    // Sort: Claimable first -> In Progress -> Claimed
    const sorted = [...OUTING_MISSIONS].sort((a, b) => {
      const rank = (m: OutingMissionDef) => {
        if (isMissionClaimable(this.save, m)) return 0;
        if (!isMissionClaimed(this.save, m.id)) return 1;
        return 2;
      };
      return rank(a) - rank(b);
    });

    const activeSeats = this.save.assignedSeats.slice(0, TRAIN_LEVELS[this.save.trainLevel].seats);

    for (const m of sorted) {
      const nav = getNavianById(m.navianId);
      const prog = getMissionProgress(this.save, m);
      const claimed = isMissionClaimed(this.save, m.id);
      const claimable = isMissionClaimable(this.save, m);
      const pct = Math.min(100, Math.round((prog / m.target) * 100));

      const card = document.createElement('div');
      card.className = `mission-card${claimable ? ' claimable' : claimed ? ' claimed' : ''}`;

      const colorRewardChip = m.reward.unlockColor
        ? `<span class="mission-reward-chip special">🎨 限定カラー：${getTrainColor(m.reward.unlockColor).name}</span>`
        : '';

      let actionHtml = '';
      if (claimable) {
        actionHtml = `<button class="btn btn-green btn-sm" data-claim-mission="${m.id}">🎁 報酬を受け取る！</button>`;
      } else if (claimed) {
        actionHtml = `<span style="font-size:12px;font-weight:900;color:var(--wood-mid);">✅ 受取ずみ</span>`;
      } else if (
        m.kind === 'bring_navian' &&
        m.targetNavianId &&
        this.save.collectedNavianIds.includes(m.targetNavianId) &&
        !activeSeats.includes(m.targetNavianId)
      ) {
        actionHtml = `<button class="btn btn-gold btn-sm" data-seat-navian="${m.targetNavianId}">🚂 列車に乗せる</button>`;
      } else if (m.kind === 'region_clear' && m.targetRegionId && this.isRegionUnlocked(m.targetRegionId)) {
        actionHtml = `<button class="btn btn-blue btn-sm" data-goto-region="${m.targetRegionId}">🗺️ エリアを見る</button>`;
      } else if (m.kind === 'train_upgrade') {
        actionHtml = `<button class="btn btn-gold btn-sm" data-goto-depot="1">🏭 列車基地へ</button>`;
      } else if (m.kind === 'station_upgrade') {
        actionHtml = `<button class="btn btn-blue btn-sm" data-goto-world="1">🏰 ワールドへ</button>`;
      } else if (m.kind === 'branch_route_clear') {
        actionHtml = `<button class="btn btn-green btn-sm" data-goto-branch="1">🔀 分岐ルートへ</button>`;
      } else if (m.kind === 'special_schedule_clear') {
        actionHtml = `<button class="btn btn-primary btn-sm" data-goto-schedule="1">⏰ 特別ダイヤへ</button>`;
      }

      card.innerHTML = `
        <div class="mission-navian-col">
          <img src="${nav.sprite}" alt="${nav.name}" style="${nav.hueRotate ? `filter:hue-rotate(${nav.hueRotate}deg)` : ''}" />
          <span class="mission-navian-name" style="background:${nav.attributeColor}">${nav.name}</span>
        </div>
        <div class="mission-main-col">
          <div class="mission-title-row">
            <span class="mission-title">${m.title}</span>
            <span class="mission-status-tag">${claimable ? '🎉 達成！' : claimed ? '✅ クリア' : '挑戦中'}</span>
          </div>
          <div class="mission-speech">「${m.requestText}」</div>
          <div class="mission-progress-row">
            <div class="mission-progress-bar">
              <div class="mission-progress-fill" style="width:${pct}%"></div>
            </div>
            <span class="mission-progress-num">${prog} / ${m.target}</span>
          </div>
          <div class="mission-footer-row">
            <div class="mission-rewards-wrap">
              <span class="mission-reward-chip">🪙 +${m.reward.coins}</span>
              <span class="mission-reward-chip">${m.reward.badgeIcon} ${m.reward.badgeName}</span>
              ${colorRewardChip}
            </div>
            ${actionHtml}
          </div>
        </div>
      `;

      card.querySelector<HTMLButtonElement>('[data-claim-mission]')?.addEventListener('click', () => {
        this.claimMissionReward(m);
      });
      card.querySelector<HTMLButtonElement>('[data-seat-navian]')?.addEventListener('click', () => {
        sound.playClick();
        this.closeMissionsModal();
        this.showScreen('depot');
      });
      card.querySelector<HTMLButtonElement>('[data-goto-depot]')?.addEventListener('click', () => {
        sound.playClick();
        this.closeMissionsModal();
        this.showScreen('depot');
      });
      card.querySelector<HTMLButtonElement>('[data-goto-world]')?.addEventListener('click', () => {
        sound.playClick();
        this.closeMissionsModal();
        this.showScreen('world');
      });
      card.querySelector<HTMLButtonElement>('[data-goto-branch]')?.addEventListener('click', () => {
        sound.playClick();
        this.closeMissionsModal();
        this.openBranchRouteModal();
      });
      card.querySelector<HTMLButtonElement>('[data-goto-schedule]')?.addEventListener('click', () => {
        sound.playClick();
        this.closeMissionsModal();
        this.openSpecialScheduleModal();
      });
      card.querySelector<HTMLButtonElement>('[data-goto-region]')?.addEventListener('click', () => {
        sound.playClick();
        if (m.targetRegionId) {
          this.selectedRegionId = m.targetRegionId;
        }
        this.closeMissionsModal();
        this.showScreen('world');
        requestAnimationFrame(() => {
          if (m.targetRegionId) this.scrollWorldMapToRegion(m.targetRegionId);
        });
      });

      body.appendChild(card);
    }
  }

  private claimMissionReward(mission: OutingMissionDef): void {
    if (!isMissionClaimable(this.save, mission)) return;
    sound.playClear();

    this.save.claimedMissionIds.push(mission.id);
    this.save.coins += mission.reward.coins;
    if (!this.save.earnedBadgeIds.includes(mission.reward.badgeId)) {
      this.save.earnedBadgeIds.push(mission.reward.badgeId);
    }

    let unlockedColorName: string | null = null;
    if (mission.reward.unlockColor && !this.save.unlockedColors.includes(mission.reward.unlockColor)) {
      this.save.unlockedColors.push(mission.reward.unlockColor);
      unlockedColorName = getTrainColor(mission.reward.unlockColor).name;
    }

    this.saveNow();
    this.updateMissionPips();
    this.renderMissionsModal();
    if (this.currentScreen === 'world') this.refreshWorldUI();
    if (this.currentScreen === 'depot') this.renderDepotScreen();
    if (this.currentScreen === 'encyclopedia') this.renderEncyclopediaScreen();
    this.syncGameHandle();

    const nav = getNavianById(mission.navianId);
    const highlights = [
      `🪙 レールコイン +${mission.reward.coins}`,
      `${mission.reward.badgeIcon} ${mission.reward.badgeName}`,
    ];
    if (unlockedColorName) {
      highlights.push(`🎨 特別カラー「${unlockedColorName}」解放！`);
    }

    this.celebration.show({
      kind: 'station_luxury',
      badgeText: '🎯 おでかけミッション達成！',
      headline: 'お願いごとクリア！',
      subheadline: `${nav.name}「${mission.title}」`,
      description: `${nav.name}が大よろこび！お礼のレールコインと記念バッジを受け取ったよ！`,
      afterSprite: nav.sprite,
      afterFilter: nav.hueRotate ? `hue-rotate(${nav.hueRotate}deg)` : undefined,
      highlights,
      fireworks: true,
      onClose: () => {
        this.updateMissionPips();
        if (this.currentScreen === 'world') this.refreshWorldUI();
        if (this.currentScreen === 'depot') this.renderDepotScreen();
        if (this.currentScreen === 'encyclopedia') this.renderEncyclopediaScreen();
        this.syncGameHandle();
      },
    });
    this.syncGameHandle();
  }

  // ==================== BRANCH ROUTE SELECTION (次の目的地・分岐ルート) ====================

  private openBranchRouteModal(branchPointId?: string): void {
    if (branchPointId && getBranchPointById(branchPointId)) {
      this.activeBranchPointId = branchPointId;
    }
    this.branchModalOpen = true;
    this.renderBranchRouteModal();
    document.getElementById('modal-branch-route')?.classList.add('open');
    this.syncGameHandle();
  }

  private closeBranchRouteModal(): void {
    if (!this.branchModalOpen) return;
    this.branchModalOpen = false;
    document.getElementById('modal-branch-route')?.classList.remove('open');
    this.syncGameHandle();
  }

  private renderBranchRouteModal(): void {
    const bp = getBranchPointById(this.activeBranchPointId) ?? ROUTE_BRANCH_POINTS[0];
    const titleEl = document.getElementById('branch-modal-title');
    const subEl = document.getElementById('branch-modal-sub');
    const tabsEl = document.getElementById('branch-point-tabs');
    const gridEl = document.getElementById('branch-options-grid');
    if (!tabsEl || !gridEl) return;

    if (titleEl) titleEl.textContent = `🔀 ${bp.title}`;
    if (subEl) subEl.textContent = bp.subtitle;

    tabsEl.innerHTML = '';
    for (const point of ROUTE_BRANCH_POINTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `branch-point-tab${point.id === bp.id ? ' active' : ''}`;
      btn.textContent = point.title.replace('分岐ポイント', '').replace('分岐', '');
      btn.addEventListener('click', () => {
        sound.playClick();
        this.activeBranchPointId = point.id;
        this.renderBranchRouteModal();
      });
      tabsEl.appendChild(btn);
    }

    const chosenOptId = this.save.routeChoices?.[bp.id];
    gridEl.innerHTML = '';

    for (const opt of bp.options) {
      const nav = getNavianById(opt.navianId);
      const reg = getRegionById(opt.targetRegionId);
      const stg = getStageById(opt.targetStageId);
      const isChosen = chosenOptId === opt.id;
      const isCleared = this.save.clearedStageIds.includes(opt.targetStageId);

      const card = document.createElement('div');
      card.className = `branch-option-card${isChosen ? ' chosen' : ''}`;
      card.innerHTML = `
        <div class="branch-opt-top">
          <span class="branch-opt-badge" style="background:${opt.accentColor}">${opt.badge}</span>
          <span class="branch-opt-coins">🪙 +${opt.bonusCoins} ボーナス</span>
        </div>
        <div class="branch-opt-hero">
          <img src="${nav.sprite}" alt="${nav.name}" style="${nav.hueRotate ? `filter:hue-rotate(${nav.hueRotate}deg)` : ''}" />
          <div>
            <div class="branch-opt-title">${opt.title}</div>
            <div class="branch-opt-region">📍 ${reg.name} ・ ${nav.name}${isCleared ? ' ・ ✅クリア済' : ''}</div>
          </div>
        </div>
        <p class="branch-opt-desc">${opt.gimmickSummary}</p>
        <div class="branch-opt-mission">🎯 ${opt.missionAdvantage}</div>
        <div style="font-size:11.5px;font-weight:800;color:var(--wood-mid);">
          行き先駅：${stg.name}（${stg.difficultyLabel}）
        </div>
      `;

      const goBtn = document.createElement('button');
      goBtn.className = `btn btn-sm ${opt.trait === 'gimmick_rare' ? 'btn-primary' : opt.trait === 'safe_coin' ? 'btn-gold' : 'btn-green'}`;
      goBtn.style.width = '100%';
      goBtn.style.marginTop = 'auto';
      goBtn.textContent = isChosen ? '🚂 このルートでもう一度出発！' : '🚂 この目的地へ出発！';
      goBtn.addEventListener('click', () => {
        sound.playClick();
        if (!this.save.unlockedStageIds.includes(opt.targetStageId)) {
          this.save.unlockedStageIds.push(opt.targetStageId);
        }
        const choices = this.save.routeChoices ?? {};
        choices[bp.id] = opt.id;
        this.save.routeChoices = choices;
        this.selectedRegionId = opt.targetRegionId;
        this.saveNow();
        this.closeBranchRouteModal();
        this.startStage(opt.targetStageId, opt);
      });

      card.appendChild(goBtn);
      gridEl.appendChild(card);
    }
  }

  // ==================== LIMITED-TIME SPECIAL SCHEDULE (期間限定・特別ダイヤ) ====================

  private tickScheduleCountdown(): void {
    const info = getActiveScheduleInfo();
    const worldTimer = document.getElementById('world-schedule-timer');
    if (worldTimer) {
      worldTimer.textContent = info.remainingFormatted;
    }
    const modalTimer = document.getElementById('schedule-modal-timer');
    if (modalTimer) {
      modalTimer.textContent = info.remainingFormatted;
    }
    if (this.lastScheduleFeaturedId && this.lastScheduleFeaturedId !== info.featured.id) {
      this.lastScheduleFeaturedId = info.featured.id;
      if (this.currentScreen === 'world') this.refreshWorldUI();
      if (this.scheduleModalOpen) this.renderSpecialScheduleModal();
    }
  }

  private openSpecialScheduleModal(): void {
    this.scheduleModalOpen = true;
    this.renderSpecialScheduleModal();
    document.getElementById('modal-special-schedule')?.classList.add('open');
    this.syncGameHandle();
  }

  private closeSpecialScheduleModal(): void {
    if (!this.scheduleModalOpen) return;
    this.scheduleModalOpen = false;
    document.getElementById('modal-special-schedule')?.classList.remove('open');
    this.syncGameHandle();
  }

  private renderSpecialScheduleModal(): void {
    const info = getActiveScheduleInfo();
    this.lastScheduleFeaturedId = info.featured.id;
    const timerEl = document.getElementById('schedule-modal-timer');
    const bodyEl = document.getElementById('schedule-list-body');
    const summaryEl = document.getElementById('schedule-stamp-summary');
    if (!bodyEl) return;

    if (timerEl) timerEl.textContent = info.remainingFormatted;
    const stampsOwned = SPECIAL_SCHEDULES.filter((s) => this.save.earnedBadgeIds.includes(s.badgeId)).length;
    if (summaryEl) {
      summaryEl.textContent = `🎫 獲得スタンプ：${stampsOwned} / ${SPECIAL_SCHEDULES.length}（図鑑で確認できるよ！）`;
    }

    // Featured express first, then the other 3 rotating expresses
    const ordered = [
      info.featured,
      ...SPECIAL_SCHEDULES.filter((s) => s.id !== info.featured.id),
    ];

    bodyEl.innerHTML = '';
    for (const sched of ordered) {
      const isFeatured = sched.id === info.featured.id;
      const nav = getNavianById(sched.stage.navianId);
      const colorTheme = getTrainColor(sched.unlockColor);
      const clearCount = this.save.specialScheduleClears?.[sched.id] ?? 0;
      const hasStamp = this.save.earnedBadgeIds.includes(sched.badgeId);
      const hasColor = this.save.unlockedColors.includes(sched.unlockColor);
      const bonusDisplay = isFeatured
        ? Math.round(sched.bonusCoins * sched.featuredMultiplier)
        : sched.bonusCoins;

      const card = document.createElement('div');
      card.className = `schedule-card${isFeatured ? ' featured' : ''}`;
      card.innerHTML = `
        <div class="schedule-card-top">
          <img src="${nav.sprite}" alt="${nav.name}" style="${nav.hueRotate ? `filter:hue-rotate(${nav.hueRotate}deg)` : ''}" />
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:2px;">
              <span class="schedule-status-badge">${
                isFeatured ? `🔥 いま運行中！報酬1.5倍（残り ${info.remainingFormatted}）` : `🕒 ${sched.timeSlotLabel}（臨時便で今すぐ乗車OK）`
              }</span>
              ${clearCount > 0 ? `<span class="mission-reward-chip">✅ ${clearCount}回完走</span>` : ''}
            </div>
            <div class="schedule-card-title">${sched.icon} ${sched.name}</div>
            <div class="schedule-card-sub">${sched.subtitle}</div>
          </div>
        </div>
        <div class="schedule-reward-chips">
          <span class="mission-reward-chip">🪙 ボーナス +${bonusDisplay}</span>
          <span class="mission-reward-chip">${sched.badgeIcon} ${sched.badgeName}${hasStamp ? ' ✅' : ''}</span>
          <span class="mission-reward-chip special">🎨 ${colorTheme.name}${hasColor ? ' ✅' : ''}</span>
        </div>
        <div class="schedule-card-foot">
          <span style="font-size:12px;font-weight:800;color:var(--wood-mid);">${sched.region.gimmickLabel}</span>
        </div>
      `;

      const goBtn = document.createElement('button');
      goBtn.className = `btn btn-sm ${isFeatured ? 'btn-primary' : 'btn-blue'}`;
      goBtn.textContent = isFeatured ? '⏰ 今すぐ出発！（報酬1.5倍）' : '🎫 臨時便で出発！';
      goBtn.addEventListener('click', () => {
        sound.playClick();
        this.closeSpecialScheduleModal();
        this.startStage(sched.stage.id);
      });
      card.querySelector('.schedule-card-foot')?.appendChild(goBtn);
      bodyEl.appendChild(card);
    }
  }

  // ==================== NAVIAN ENCYCLOPEDIA & RAILWAY COLLECTION ====================

  private renderEncyclopediaScreen(): void {
    const backBtn = document.getElementById('btn-enc-back');
    if (backBtn) {
      backBtn.textContent =
        this.encReturnScreen === 'title'
          ? '◀ タイトルへ'
          : this.encReturnScreen === 'depot'
            ? '◀ 列車基地へ'
            : '◀ ワールドへ';
    }
    this.collection.render();
  }

  // ==================== ANIMATION LOOP ====================

  private loop(ts: number): void {
    const dt = this.lastTs ? Math.min(0.05, (ts - this.lastTs) / 1000) : 1 / 60;
    this.lastTs = ts;
    if (!this.paused) {
      this.step(dt);
    }
    this.renderFrame();
    requestAnimationFrame((t) => this.loop(t));
  }

  private step(dt: number): void {
    this.titleTime += dt;
    if (this.currentScreen === 'puzzle' && this.board && this.currentStage) {
      // Rush Mode auto-departure countdown (pauses while quiz or celebration modal is open)
      if (
        this.playMode === 'rush' &&
        this.rushPhase === 'countdown' &&
        !this.activeQuiz &&
        !this.celebration.isOpen()
      ) {
        this.rushTimer = Math.max(0, this.rushTimer - dt);
        const ceilSec = Math.ceil(this.rushTimer);
        if (ceilSec <= 5 && ceilSec >= 1 && ceilSec !== this.lastCountdownTickSec) {
          this.lastCountdownTickSec = ceilSec;
          sound.playCountdownTick(ceilSec);
        }
        if (this.rushTimer <= 0) {
          this.launchDynamicRushTrain(this.currentStage);
        } else {
          this.refreshRushHUD();
          this.syncGameHandle();
        }
      }
      this.puzzleRenderer.update(dt, () => sound.playChug(), this.board);
      if (this.playMode === 'rush' && this.rushPhase === 'running' && this.puzzleRenderer.isStopPaused()) {
        this.refreshRushHUD();
        this.syncGameHandle();
      }
    }
    if (this.celebration.isOpen()) {
      this.celebration.update(dt);
    }
  }

  private renderFrame(): void {
    if (this.currentScreen === 'title') {
      this.renderTitleCanvas();
    } else if (this.currentScreen === 'puzzle' && this.board && this.currentStage) {
      const region = getRegionById(this.currentStage.regionId);
      const evalRes = evaluateRoute(this.board);
      this.puzzleRenderer.render(
        this.board,
        region,
        evalRes.connectedCoords,
        this.save,
        evalRes.activatedSwitches,
        this.currentStage.navianId
      );
    }
    if (this.celebration.isOpen()) {
      this.celebration.render();
    }
  }

  private renderTitleCanvas(): void {
    const ctx = this.titleCtx;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // Draw cover-fitted storybook panorama
    if (this.titleBgImg.complete && this.titleBgImg.naturalWidth > 0) {
      const iw = this.titleBgImg.naturalWidth;
      const ih = this.titleBgImg.naturalHeight;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(this.titleBgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#8ad3f0';
      ctx.fillRect(0, 0, w, h);
    }

    // Animated miniature train gliding across the lower meadow track (reflects train level & color!)
    const trackY = h * 0.86;
    const carCount = TRAIN_LEVELS[this.save.trainLevel].cars;
    const colorTheme = getTrainColor(this.save.equippedColor);
    const cycleW = w + 260 + carCount * 104;
    const trainX = ((this.titleTime * 95) % cycleW) - 120;
    const bob = Math.sin(this.titleTime * 10) * 2;

    ctx.save();
    if (colorTheme.hueRotate !== 0) {
      ctx.filter = `hue-rotate(${colorTheme.hueRotate}deg)`;
    }
    if (this.titleCarImg.complete && this.titleCarImg.naturalWidth > 0) {
      for (let i = carCount; i >= 1; i--) {
        ctx.drawImage(this.titleCarImg, trainX - 16 - i * 102, trackY - 22 + bob, 96, 48);
      }
    }
    if (this.titleTrainImg.complete && this.titleTrainImg.naturalWidth > 0) {
      ctx.drawImage(this.titleTrainImg, trainX - 16, trackY - 24 + bob, 104, 52);
    }
    ctx.filter = 'none';
    ctx.restore();

    // Little rising steam puffs on title train
    for (let i = 0; i < 4; i++) {
      const p = (this.titleTime * 1.4 + i * 0.25) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.7;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(trainX + 48 - p * 35, trackY - 22 - p * 38, 6 + p * 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new NavianRailwayApp();
});
