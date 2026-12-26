import { getNavianById, getStationSprite, getTrainColor, TRAIN_LEVELS } from '../data/navians';
import { BoardState, Direction, PathStep, RegionDef, SaveData, TileData } from '../types';
import { buildStartStep, evaluateRoute, getMovableDirections, getTileConnections, resolveNextDynamicStep } from './engine';

interface SlideAnim {
  tileId: number;
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  progress: number;
}

const BOARDING_SPEECH_LINES = [
  'のせてくれてありがとう！',
  'いっしょにいこう！',
  '出発しんこう！',
  'たのしみだね！',
  'やったー！乗れたよ！',
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'steam' | 'sparkle' | 'confetti' | 'star';
}

interface WhistleEffect {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  text: string;
}

interface SteamRing {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
}

interface FloatingNote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  symbol: string;
  color: string;
  phase: number;
  life: number;
  maxLife: number;
  size: number;
}

interface TrainRunState {
  active: boolean;
  dynamicMode: boolean;
  derailed: boolean;
  derailReason: string;
  steps: PathStep[];
  /** Continuous progress in tile-steps: 0 .. steps.length */
  progress: number;
  speed: number; // steps per second
  pauseTimer: number;
  /** Rush Mode intermediate stop/boarding pause metadata */
  stopPauseKind: 'none' | 'station' | 'rest';
  stopPauseDuration: number;
  stopPauseLabel: string;
  stopPauseSpeech: string;
  stopPauseStep: PathStep | null;
  boardingSparkleTimer: number;
  boardingLandedSparkled: boolean;
  stationStopCount: number;
  visitedStations: Set<string>;
  passedRestStops: Set<string>;
  departureBounceTimer: number;
  lastStationStepIdx: number;
  lastRestStopStepIdx: number;
  lastSwitchStepIdx: number;
  lastSpecialEventStepIdx: number;
  visitedSpecialEvent: boolean;
  usedBonusBranch: boolean;
  chugTimer: number;
  finished: boolean;
  nextExpectedWaypoint: number;
  activeSwitches: Set<string>;
  speedBoosted: boolean;
  onStationArrive?: (step: PathStep) => void;
  onRestStopArrive?: (step: PathStep) => void;
  onStopResume?: () => void;
  onSwitchActivate?: (switchId: string) => void;
  onSpecialEventArrive?: (step: PathStep) => void;
  onComplete?: () => void;
  onDerail?: (reason: string) => void;
  onSpeedBoost?: () => void;
}

export class PuzzleRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private images = new Map<string, HTMLImageElement>();
  private tintedCache = new Map<string, HTMLCanvasElement>();
  private boardPx = 480;
  private padPx = 14;
  private tilePx = 90;
  private time = 0;

  private slideAnims: SlideAnim[] = [];
  private dragPreview: { tileId: number; dx: number; dy: number } | null = null;
  private rotateAnims = new Map<number, number>();
  private hintCell: { row: number; col: number; timer: number } | null = null;
  private particles: Particle[] = [];
  private whistleEffects: WhistleEffect[] = [];
  private steamRings: SteamRing[] = [];
  private floatingNotes: FloatingNote[] = [];

  public train: TrainRunState = {
    active: false,
    dynamicMode: false,
    derailed: false,
    derailReason: '',
    steps: [],
    progress: 0,
    speed: 2.1,
    pauseTimer: 0,
    stopPauseKind: 'none',
    stopPauseDuration: 0,
    stopPauseLabel: '',
    stopPauseSpeech: '',
    stopPauseStep: null,
    boardingSparkleTimer: 0,
    boardingLandedSparkled: false,
    stationStopCount: 0,
    visitedStations: new Set<string>(),
    passedRestStops: new Set<string>(),
    departureBounceTimer: 0,
    lastStationStepIdx: -1,
    lastRestStopStepIdx: -1,
    lastSwitchStepIdx: -1,
    lastSpecialEventStepIdx: -1,
    visitedSpecialEvent: false,
    usedBonusBranch: false,
    chugTimer: 0,
    finished: false,
    nextExpectedWaypoint: 1,
    activeSwitches: new Set<string>(),
    speedBoosted: false,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas not supported');
    this.ctx = ctx;
    this.preloadSprites();
  }

  private preloadSprites(): void {
    const paths = [
      'assets/sprites/train_lvl1.png',
      'assets/sprites/train_lvl2.png',
      'assets/sprites/train_lvl3.png',
      'assets/sprites/train_car.png',
      'assets/sprites/station_basic.png',
      'assets/sprites/station_luxury.png',
      'assets/sprites/station_grand.png',
      'assets/sprites/station_special.png',
      'assets/sprites/obstacle_tree.png',
      'assets/sprites/obstacle_rock.png',
      'assets/sprites/obstacle_crystal.png',
      'assets/backgrounds/board_terrain_tile.png',
      'assets/sprites/navian_leaf.png',
      'assets/sprites/navian_mori.png',
      'assets/sprites/navian_aqua.png',
      'assets/sprites/navian_flame.png',
      'assets/sprites/navian_rock.png',
      'assets/sprites/navian_snow.png',
      'assets/sprites/navian_star.png',
      'assets/sprites/navian_hoshi.png',
      'assets/sprites/navian_clock.png',
      'assets/sprites/navian_magma.png',
      'assets/sprites/navian_aurora.png',
      'assets/sprites/navian_pearl.png',
      'assets/sprites/navian_celeste.png',
      'assets/sprites/navian_milky.png',
      'assets/sprites/navian_relic.png',
      'assets/sprites/navian_prism.png',
      'assets/sprites/navian_lucky.png',
      'assets/sprites/navian_matsuri.png',
    ];
    for (const p of paths) {
      const img = new Image();
      img.decoding = 'async';
      img.src = p;
      this.images.set(p, img);
    }
  }

  /**
   * Returns a loaded sprite image, or a cached hue-rotated offscreen canvas when hueDeg != 0.
   * Works reliably on all browsers including mobile Safari/WebKit where ctx.filter may be ignored.
   */
  private getDrawableSprite(path: string, hueDeg = 0): HTMLImageElement | HTMLCanvasElement | null {
    const img = this.images.get(path);
    if (!img || !img.complete || img.naturalWidth <= 0) return null;
    const normHue = ((hueDeg % 360) + 360) % 360;
    if (normHue === 0) return img;

    const key = `${path}#${normHue}`;
    const cached = this.tintedCache.get(key);
    if (cached) return cached;

    const off = document.createElement('canvas');
    off.width = img.naturalWidth;
    off.height = img.naturalHeight;
    const octx = off.getContext('2d');
    if (!octx) return img;
    octx.drawImage(img, 0, 0);

    try {
      const id = octx.getImageData(0, 0, off.width, off.height);
      const d = id.data;
      const rad = (normHue * Math.PI) / 180;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);
      const r0 = 0.213 + cosA * 0.787 - sinA * 0.213;
      const r1 = 0.715 - cosA * 0.715 - sinA * 0.715;
      const r2 = 0.072 - cosA * 0.072 + sinA * 0.928;
      const g0 = 0.213 - cosA * 0.213 + sinA * 0.143;
      const g1 = 0.715 + cosA * 0.285 + sinA * 0.140;
      const g2 = 0.072 - cosA * 0.072 - sinA * 0.283;
      const b0 = 0.213 - cosA * 0.213 - sinA * 0.787;
      const b1 = 0.715 - cosA * 0.715 + sinA * 0.715;
      const b2 = 0.072 + cosA * 0.928 + sinA * 0.072;

      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        d[i] = Math.max(0, Math.min(255, r * r0 + g * r1 + b * r2));
        d[i + 1] = Math.max(0, Math.min(255, r * g0 + g * g1 + b * g2));
        d[i + 2] = Math.max(0, Math.min(255, r * b0 + g * b1 + b * b2));
      }
      octx.putImageData(id, 0, 0);
      this.tintedCache.set(key, off);
      return off;
    } catch {
      return img;
    }
  }

  public resize(containerWidth: number, containerHeight: number, boardSize: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const side = Math.max(180, Math.floor(Math.min(containerWidth - 6, containerHeight - 6, 680)));
    this.boardPx = side;
    this.padPx = Math.max(8, Math.floor(side * 0.03));
    this.tilePx = (side - this.padPx * 2) / boardSize;
    this.canvas.style.width = `${side}px`;
    this.canvas.style.height = `${side}px`;
    this.canvas.width = Math.floor(side * dpr);
    this.canvas.height = Math.floor(side * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public getTilePx(): number {
    return this.tilePx;
  }

  public hitTestCell(clientX: number, clientY: number, boardSize: number): { row: number; col: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left - this.padPx;
    const y = clientY - rect.top - this.padPx;
    const col = Math.floor(x / this.tilePx);
    const row = Math.floor(y / this.tilePx);
    if (row < 0 || row >= boardSize || col < 0 || col >= boardSize) return null;
    return { row, col };
  }

  public getCellLocalOffset(clientX: number, clientY: number, row: number, col: number): { lx: number; ly: number } {
    const rect = this.canvas.getBoundingClientRect();
    const cx = rect.left + this.padPx + (col + 0.5) * this.tilePx;
    const cy = rect.top + this.padPx + (row + 0.5) * this.tilePx;
    return { lx: clientX - cx, ly: clientY - cy };
  }

  public setDragPreview(tileId: number, dx: number, dy: number): void {
    this.dragPreview = { tileId, dx, dy };
  }

  public clearDragPreview(): void {
    this.dragPreview = null;
  }

  public triggerSlideAnim(tileId: number, fromR: number, fromC: number, toR: number, toC: number): void {
    this.slideAnims = this.slideAnims.filter((a) => a.tileId !== tileId);
    this.slideAnims.push({ tileId, fromR, fromC, toR, toC, progress: 0 });
  }

  public triggerSlideAnims(
    items: Array<{ tileId: number; fromRow: number; fromCol: number; toRow: number; toCol: number }>
  ): void {
    for (const item of items) {
      this.triggerSlideAnim(item.tileId, item.fromRow, item.fromCol, item.toRow, item.toCol);
    }
  }

  public triggerRotateAnim(affected: Array<{ row: number; col: number; tileId: number }>): void {
    for (const item of affected) {
      this.rotateAnims.set(item.tileId, 0);
      this.spawnSparklesAtCell(item.row, item.col, 10);
    }
  }

  public spawnSparklesAtCell(row: number, col: number, count = 10, colors?: string[]): void {
    const cx = this.padPx + (col + 0.5) * this.tilePx;
    const cy = this.padPx + (row + 0.5) * this.tilePx;
    const palette = colors ?? ['#ffe08a', '#ffd23f', '#c792ff', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 28 + Math.random() * 58;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        size: 3 + Math.random() * 3,
        color: palette[i % palette.length],
        kind: 'sparkle',
      });
    }
  }

  public showHint(row: number, col: number): void {
    this.hintCell = { row, col, timer: 2.6 };
  }

  public startTrainRun(
    steps: PathStep[],
    onStationArrive: (step: PathStep) => void,
    onComplete: () => void,
    onSwitchActivate?: (switchId: string) => void,
    onSpecialEventArrive?: (step: PathStep) => void
  ): void {
    this.whistleEffects = [];
    this.steamRings = [];
    this.floatingNotes = [];
    this.train = {
      active: true,
      dynamicMode: false,
      derailed: false,
      derailReason: '',
      steps,
      progress: 0.15,
      speed: 2.05,
      pauseTimer: 0.35,
      stopPauseKind: 'none',
      stopPauseDuration: 0,
      stopPauseLabel: '',
      stopPauseSpeech: '',
      stopPauseStep: null,
      boardingSparkleTimer: 0,
      boardingLandedSparkled: false,
      stationStopCount: 0,
      visitedStations: new Set<string>(),
      passedRestStops: new Set<string>(),
      departureBounceTimer: 0,
      lastStationStepIdx: 0,
      lastRestStopStepIdx: -1,
      lastSwitchStepIdx: -1,
      lastSpecialEventStepIdx: -1,
      visitedSpecialEvent: false,
      usedBonusBranch: steps.some((s) => s.branchChoice === 1),
      chugTimer: 0,
      finished: false,
      nextExpectedWaypoint: 1,
      activeSwitches: new Set<string>(),
      speedBoosted: false,
      onStationArrive,
      onSwitchActivate,
      onSpecialEventArrive,
      onComplete,
    };
  }

  public startDynamicTrainRun(
    board: BoardState,
    onStationArrive: (step: PathStep) => void,
    onSwitchActivate: (switchId: string) => void,
    onComplete: () => void,
    onDerail: (reason: string) => void,
    onSpeedBoost?: () => void,
    onRestStopArrive?: (step: PathStep) => void,
    onStopResume?: () => void,
    onSpecialEventArrive?: (step: PathStep) => void
  ): void {
    const startStep = buildStartStep(board);
    if (!startStep) {
      onDerail('スタート駅が見つかりません！');
      return;
    }
    this.whistleEffects = [];
    this.steamRings = [];
    this.floatingNotes = [];
    this.train = {
      active: true,
      dynamicMode: true,
      derailed: false,
      derailReason: '',
      steps: [startStep],
      progress: 0.2,
      speed: 0.62, // Steady exciting pace so players can slide tiles ahead in real time!
      pauseTimer: 0.35,
      stopPauseKind: 'none',
      stopPauseDuration: 0,
      stopPauseLabel: '',
      stopPauseSpeech: '',
      stopPauseStep: null,
      boardingSparkleTimer: 0,
      boardingLandedSparkled: false,
      stationStopCount: 0,
      visitedStations: new Set<string>(),
      passedRestStops: new Set<string>(),
      departureBounceTimer: 0,
      lastStationStepIdx: 0,
      lastRestStopStepIdx: -1,
      lastSwitchStepIdx: -1,
      lastSpecialEventStepIdx: -1,
      visitedSpecialEvent: false,
      usedBonusBranch: false,
      chugTimer: 0,
      finished: false,
      nextExpectedWaypoint: 1,
      activeSwitches: new Set<string>(),
      speedBoosted: false,
      onStationArrive,
      onRestStopArrive,
      onStopResume,
      onSwitchActivate,
      onSpecialEventArrive,
      onComplete,
      onDerail,
      onSpeedBoost,
    };
  }

  public isStopPaused(): boolean {
    return this.train.active && !this.train.finished && !this.train.derailed && this.train.stopPauseKind !== 'none' && this.train.pauseTimer > 0;
  }

  private finishStopPauseAndResume(): void {
    const step = this.train.stopPauseStep;
    const prevKind = this.train.stopPauseKind;
    if (prevKind === 'rest' && step) {
      this.train.passedRestStops.add(`${step.row},${step.col}`);
      this.spawnSparklesAtCell(step.row, step.col, 14, ['#2ee878', '#a8f5c7', '#ffe08a', '#ffffff']);
    } else if (prevKind === 'station' && step) {
      this.train.visitedStations.add(`${step.row},${step.col}`);
    }
    const pos = this.samplePath(this.train.progress);
    if (pos) {
      this.triggerDepartureWhistleEffect(pos.x, pos.y);
    }
    this.train.pauseTimer = 0;
    this.train.stopPauseKind = 'none';
    this.train.stopPauseDuration = 0;
    this.train.stopPauseLabel = '';
    this.train.stopPauseSpeech = '';
    this.train.stopPauseStep = null;
    this.train.boardingSparkleTimer = 0;
    this.train.boardingLandedSparkled = false;
    this.train.departureBounceTimer = 0.36;
    this.train.onStopResume?.();
  }

  public skipStopPause(): boolean {
    if (!this.isStopPaused()) return false;
    this.finishStopPauseAndResume();
    return true;
  }

  public triggerDepartureWhistleEffect(x: number, y: number): void {
    // 1. Bouncy "ポッポー！" comic callout above locomotive
    this.whistleEffects.push({
      x,
      y: y - this.tilePx * 0.35,
      life: 0,
      maxLife: 1.35,
      text: 'ポッポー！',
    });

    // 2. Two expanding rising steam rings from chimney
    for (let i = 0; i < 2; i++) {
      this.steamRings.push({
        x: x + (i === 0 ? -4 : 5),
        y: y - this.tilePx * 0.16 - i * 8,
        vx: (i === 0 ? -8 : 10),
        vy: -26 - i * 10,
        radius: 6 + i * 3,
        life: i * 0.08,
        maxLife: 0.85,
      });
    }

    // 3. Fluffy steam puff burst
    for (let i = 0; i < 7; i++) {
      const spread = (i - 3) * 9;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y - 6,
        vx: spread + (Math.random() - 0.5) * 12,
        vy: -28 - Math.random() * 22,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.35,
        size: 5 + Math.random() * 3.5,
        color: i % 2 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(255,248,224,0.88)',
        kind: 'steam',
      });
    }

    // 4. Cheerful floating musical notes (♪, ♫) fanned out around the callout
    const symbols = ['♪', '♫', '♪', '♬'];
    const colors = ['#ff6b57', '#f2a41d', '#25b887', '#ff6ec7'];
    for (let i = 0; i < 4; i++) {
      const side = i < 2 ? -1 : 1;
      const spreadX = side * (28 + (i % 2) * 18);
      this.floatingNotes.push({
        x: x + spreadX,
        y: y - this.tilePx * 0.24 - (i % 2) * 14,
        vx: side * (16 + (i % 2) * 10),
        vy: -34 - Math.random() * 14,
        symbol: symbols[i % symbols.length],
        color: colors[i % colors.length],
        phase: i * 1.4,
        life: 0,
        maxLife: 1.25 + Math.random() * 0.25,
        size: Math.max(15, Math.floor(this.tilePx * 0.21)),
      });
    }
  }

  private spawnStarBurstAtPoint(x: number, y: number, count = 8, colors?: string[]): void {
    const palette = colors ?? ['#ffe066', '#ff8ed4', '#52e5c7', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = 22 + Math.random() * 44;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        size: 4 + Math.random() * 3,
        color: palette[i % palette.length],
        kind: 'star',
      });
    }
  }

  /**
   * Returns tile coordinates locked by the moving train in Rush Mode:
   * locomotive tile, committed next tile, and trailing passenger car tiles.
   */
  public getLockedTrainCoords(carCount = 3): Set<string> {
    const locked = new Set<string>();
    if (!this.train.active || this.train.steps.length === 0) return locked;
    const curIdx = Math.min(this.train.steps.length - 1, Math.max(0, Math.floor(this.train.progress)));
    // Lock current tile and immediate committed next tile
    for (let i = Math.max(0, curIdx - carCount); i <= Math.min(this.train.steps.length - 1, curIdx + 1); i++) {
      const s = this.train.steps[i];
      if (s) locked.add(`${s.row},${s.col}`);
    }
    return locked;
  }

  public stopTrainRun(): void {
    this.train.active = false;
    this.train.dynamicMode = false;
    this.train.derailed = false;
    this.train.derailReason = '';
    this.train.finished = false;
    this.train.pauseTimer = 0;
    this.train.stopPauseKind = 'none';
    this.train.stopPauseDuration = 0;
    this.train.stopPauseLabel = '';
    this.train.stopPauseSpeech = '';
    this.train.stopPauseStep = null;
    this.train.boardingSparkleTimer = 0;
    this.train.boardingLandedSparkled = false;
    this.train.stationStopCount = 0;
    this.train.visitedStations.clear();
    this.train.passedRestStops.clear();
    this.train.departureBounceTimer = 0;
    this.train.activeSwitches.clear();
    this.particles = [];
    this.whistleEffects = [];
    this.steamRings = [];
    this.floatingNotes = [];
  }

  public spawnConfettiAtCell(row: number, col: number, count = 26): void {
    const cx = this.padPx + (col + 0.5) * this.tilePx;
    const cy = this.padPx + (row + 0.5) * this.tilePx;
    const colors = ['#ff6b57', '#ffd447', '#4cd182', '#52b6f7', '#ff8ed4', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 45 + Math.random() * 110;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.6,
        size: 4 + Math.random() * 4,
        color: colors[i % colors.length],
        kind: 'confetti',
      });
    }
  }

  public update(dt: number, onChug?: () => void, board?: BoardState | null): void {
    this.time += dt;

    if (this.slideAnims.length > 0) {
      for (let i = this.slideAnims.length - 1; i >= 0; i--) {
        this.slideAnims[i].progress += dt / 0.14;
        if (this.slideAnims[i].progress >= 1) {
          this.slideAnims.splice(i, 1);
        }
      }
    }

    if (this.rotateAnims.size > 0) {
      for (const [id, prog] of this.rotateAnims.entries()) {
        const next = prog + dt / 0.2;
        if (next >= 1) {
          this.rotateAnims.delete(id);
        } else {
          this.rotateAnims.set(id, next);
        }
      }
    }

    if (this.hintCell) {
      this.hintCell.timer -= dt;
      if (this.hintCell.timer <= 0) this.hintCell = null;
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'confetti') {
        p.vy += 120 * dt;
      } else if (p.kind === 'steam') {
        p.size += 12 * dt;
        p.vx *= 0.98;
      } else if (p.kind === 'star') {
        p.vy += 28 * dt;
      }
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }

    // Update steam rings
    for (let i = this.steamRings.length - 1; i >= 0; i--) {
      const r = this.steamRings[i];
      r.life += dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.radius += 26 * dt;
      if (r.life >= r.maxLife) {
        this.steamRings.splice(i, 1);
      }
    }

    // Update floating musical notes
    for (let i = this.floatingNotes.length - 1; i >= 0; i--) {
      const n = this.floatingNotes[i];
      n.life += dt;
      n.x += (n.vx + Math.sin(this.time * 7 + n.phase) * 18) * dt;
      n.y += n.vy * dt;
      if (n.life >= n.maxLife) {
        this.floatingNotes.splice(i, 1);
      }
    }

    // Update "ポッポー！" whistle callouts
    for (let i = this.whistleEffects.length - 1; i >= 0; i--) {
      const w = this.whistleEffects[i];
      w.life += dt;
      w.y -= 18 * dt;
      if (w.life >= w.maxLife) {
        this.whistleEffects.splice(i, 1);
      }
    }

    if (this.train.departureBounceTimer > 0) {
      this.train.departureBounceTimer = Math.max(0, this.train.departureBounceTimer - dt);
    }

    // Update train run animation
    if (this.train.active && !this.train.finished && !this.train.derailed) {
      if (this.train.pauseTimer > 0) {
        this.train.pauseTimer -= dt;
        // Gentle idle steam puffs & boarding sparkles while stopped at a station or signal stop
        if (this.train.stopPauseKind !== 'none') {
          this.train.chugTimer += dt;
          if (this.train.chugTimer >= 0.36) {
            this.train.chugTimer = 0;
            const pos = this.samplePath(this.train.progress);
            if (pos) {
              const chimneyX = pos.x + Math.cos(pos.angle) * (this.tilePx * 0.14);
              const chimneyY = pos.y + Math.sin(pos.angle) * (this.tilePx * 0.14) - 6;
              this.particles.push({
                x: chimneyX + (Math.random() - 0.5) * 4,
                y: chimneyY,
                vx: (Math.random() - 0.5) * 12,
                vy: -16 - Math.random() * 12,
                life: 0,
                maxLife: 0.85,
                size: 4 + Math.random() * 2,
                color: 'rgba(255,255,255,0.86)',
                kind: 'steam',
              });
            }
          }

          // Emit sparkling star trail & arrival burst as Navian hops onto the train!
          if (this.train.stopPauseKind === 'station') {
            const dur = Math.max(0.1, this.train.stopPauseDuration);
            const boardProg = Math.max(0, Math.min(1, 1 - this.train.pauseTimer / dur));
            const pos = this.samplePath(this.train.progress);
            if (pos) {
              const hopSideDir = pos.x < this.boardPx * 0.55 ? 1 : -1;
              if (boardProg >= 0.18 && boardProg <= 0.74) {
                this.train.boardingSparkleTimer += dt;
                if (this.train.boardingSparkleTimer >= 0.14) {
                  this.train.boardingSparkleTimer = 0;
                  const moveT = (boardProg - 0.18) / (0.74 - 0.18);
                  const nx = pos.x + hopSideDir * (1 - moveT) * (this.tilePx * 0.44);
                  const ny = pos.y - this.tilePx * 0.14 - Math.abs(Math.sin(moveT * Math.PI * 3)) * 12;
                  this.spawnStarBurstAtPoint(nx, ny, 3, ['#ffe066', '#ff8ed4', '#ffffff']);
                }
              } else if (boardProg > 0.74 && !this.train.boardingLandedSparkled) {
                this.train.boardingLandedSparkled = true;
                this.spawnStarBurstAtPoint(pos.x, pos.y - 8, 12, ['#ffe066', '#ff8ed4', '#4cd182', '#ffffff']);
              }
            }
          }
        }
        if (this.train.pauseTimer <= 0) {
          this.train.pauseTimer = 0;
          if (this.train.stopPauseKind !== 'none') {
            this.finishStopPauseAndResume();
          }
        }
      } else {
        // In dynamic Rush Mode, if the full route is already valid, speed up for an exciting finish!
        if (this.train.dynamicMode && board && !this.train.speedBoosted) {
          const ev = evaluateRoute(board);
          if (ev.status === 'valid') {
            this.train.speedBoosted = true;
            this.train.speed = 1.55;
            this.train.onSpeedBoost?.();
          }
        }

        this.train.progress += this.train.speed * dt;
        this.train.chugTimer += dt;
        const chugInterval = this.train.dynamicMode && !this.train.speedBoosted ? 0.36 : 0.24;
        if (this.train.chugTimer >= chugInterval) {
          this.train.chugTimer = 0;
          onChug?.();
          const pos = this.samplePath(this.train.progress);
          if (pos) {
            this.particles.push({
              x: pos.x,
              y: pos.y,
              vx: (Math.random() - 0.5) * 18,
              vy: -24 - Math.random() * 14,
              life: 0,
              maxLife: 0.65,
              size: 5,
              color: 'rgba(255,255,255,0.85)',
              kind: 'steam',
            });
          }
        }

        const curIdx = Math.floor(this.train.progress);
        const curStep = this.train.steps[curIdx];
        const frac = this.train.progress - curIdx;

        // Trigger switch activation when train passes center of a switch tile
        if (curStep && curStep.activatesSwitch && curIdx > this.train.lastSwitchStepIdx && frac >= 0.35) {
          this.train.lastSwitchStepIdx = curIdx;
          if (!this.train.activeSwitches.has(curStep.activatesSwitch)) {
            this.train.activeSwitches.add(curStep.activatesSwitch);
            this.spawnSparklesAtCell(curStep.row, curStep.col, 16, ['#ff9f43', '#ffe08a', '#3ec6b8', '#ffffff']);
            this.train.onSwitchActivate?.(curStep.activatesSwitch);
          }
        }

        // Record bonus branch choice when train crosses a switchable junction
        if (curStep && curStep.branchChoice === 1) {
          this.train.usedBonusBranch = true;
        }

        // Trigger Special Event bonus stop burst when train passes an SE tile
        if (curStep && curStep.isSpecialEvent && curIdx > this.train.lastSpecialEventStepIdx && frac >= 0.38) {
          this.train.lastSpecialEventStepIdx = curIdx;
          this.train.visitedSpecialEvent = true;
          this.spawnConfettiAtCell(curStep.row, curStep.col, 24);
          this.spawnSparklesAtCell(curStep.row, curStep.col, 18, ['#ffd84d', '#ff6b8b', '#4cd182', '#ffffff']);
          this.train.onSpecialEventArrive?.(curStep);
        }

        // Station & Goal arrival
        if (curStep && curIdx > this.train.lastStationStepIdx && curStep.isStation) {
          if (frac >= 0.45) {
            this.train.lastStationStepIdx = curIdx;
            if (curStep.isGoal) {
              this.train.progress = curIdx + 0.5;
              if (this.train.dynamicMode && board && this.train.nextExpectedWaypoint <= board.waypointCount) {
                this.train.derailed = true;
                this.train.derailReason = '中継駅を順番に通っていないよ！';
                this.spawnSparklesAtCell(curStep.row, curStep.col, 18, ['#ff3b30', '#ff9500', '#ffe08a']);
                this.train.onDerail?.(this.train.derailReason);
              } else {
                this.train.finished = true;
                this.spawnConfettiAtCell(curStep.row, curStep.col, 36);
                this.train.onComplete?.();
              }
            } else {
              if (this.train.dynamicMode && curStep.waypointOrder) {
                if (curStep.waypointOrder === this.train.nextExpectedWaypoint) {
                  this.train.nextExpectedWaypoint++;
                }
              }
              if (this.train.dynamicMode) {
                this.train.progress = curIdx + 0.5;
                this.train.pauseTimer = 3.5;
                this.train.stopPauseKind = 'station';
                this.train.stopPauseDuration = 3.5;
                this.train.stopPauseLabel = 'ナビアン乗車中…';
                this.train.stopPauseSpeech =
                  BOARDING_SPEECH_LINES[this.train.stationStopCount % BOARDING_SPEECH_LINES.length];
                this.train.stationStopCount++;
                this.train.stopPauseStep = curStep;
                this.train.boardingSparkleTimer = 0;
                this.train.boardingLandedSparkled = false;
                this.train.chugTimer = 0;
              } else {
                this.train.pauseTimer = 0.55;
              }
              this.spawnConfettiAtCell(curStep.row, curStep.col, 14);
              this.train.onStationArrive?.(curStep);
            }
          }
        }

        // Designated Signal / Rest Stop arrival in Rush Mode
        if (
          this.train.dynamicMode &&
          curStep &&
          curStep.isRestStop &&
          curIdx > this.train.lastRestStopStepIdx &&
          frac >= 0.45
        ) {
          this.train.lastRestStopStepIdx = curIdx;
          this.train.progress = curIdx + 0.5;
          this.train.pauseTimer = 3.0;
          this.train.stopPauseKind = 'rest';
          this.train.stopPauseDuration = 3.0;
          this.train.stopPauseLabel = '信号停車中…';
          this.train.stopPauseStep = curStep;
          this.train.chugTimer = 0;
          this.spawnSparklesAtCell(curStep.row, curStep.col, 14, ['#2ec492', '#ffe08a', '#ffffff']);
          this.train.onRestStopArrive?.(curStep);
        }

        // Dynamic Rush Mode: resolve next tile from live board as locomotive approaches edge
        if (this.train.dynamicMode && board && !this.train.finished && !this.train.derailed && this.train.stopPauseKind === 'none') {
          const isAtEndOfCommitted = curIdx >= this.train.steps.length - 1;
          if (isAtEndOfCommitted && curStep && !curStep.isGoal) {
            // Try to commit next tile early (at frac >= 0.72) if connected;
            // if not yet connected, give the player until frac >= 0.94 before derailing!
            if (frac >= 0.72) {
              const res = resolveNextDynamicStep(board, curStep, this.train.activeSwitches);
              if ('nextSteps' in res) {
                this.train.steps.push(...res.nextSteps);
              } else if (frac >= 0.94) {
                this.train.progress = curIdx + 0.92;
                this.train.derailed = true;
                this.train.derailReason = res.reason;
                this.spawnSparklesAtCell(curStep.row, curStep.col, 22, ['#ff3b30', '#ff9500', '#ffffff']);
                this.train.onDerail?.(res.reason);
              }
            }
          }
        } else if (!this.train.dynamicMode) {
          if (this.train.progress >= this.train.steps.length - 0.45 && !this.train.finished) {
            const lastStep = this.train.steps[this.train.steps.length - 1];
            this.train.finished = true;
            if (lastStep) this.spawnConfettiAtCell(lastStep.row, lastStep.col, 36);
            this.train.onComplete?.();
          }
        }
      }
    }
  }

  private edgePoint(row: number, col: number, dir: Direction): { x: number; y: number } {
    const x0 = this.padPx + col * this.tilePx;
    const y0 = this.padPx + row * this.tilePx;
    const half = this.tilePx / 2;
    switch (dir) {
      case 'N': return { x: x0 + half, y: y0 };
      case 'E': return { x: x0 + this.tilePx, y: y0 + half };
      case 'S': return { x: x0 + half, y: y0 + this.tilePx };
      case 'W': return { x: x0, y: y0 + half };
    }
  }

  private samplePath(progress: number): { x: number; y: number; angle: number } | null {
    const steps = this.train.steps;
    if (steps.length === 0) return null;
    const clamped = Math.max(0, Math.min(progress, steps.length - 0.001));
    const idx = Math.floor(clamped);
    const t = clamped - idx;
    const step = steps[idx];
    const cx = this.padPx + (step.col + 0.5) * this.tilePx;
    const cy = this.padPx + (step.row + 0.5) * this.tilePx;

    const p0 = step.enterDir ? this.edgePoint(step.row, step.col, step.enterDir) : { x: cx, y: cy };
    const p2 = step.exitDir ? this.edgePoint(step.row, step.col, step.exitDir) : { x: cx, y: cy };

    // Quadratic Bezier through tile center for smooth curves & straight lines!
    const omt = 1 - t;
    const x = omt * omt * p0.x + 2 * omt * t * cx + t * t * p2.x;
    const y = omt * omt * p0.y + 2 * omt * t * cy + t * t * p2.y;
    const dx = 2 * omt * (cx - p0.x) + 2 * t * (p2.x - cx);
    const dy = 2 * omt * (cy - p0.y) + 2 * t * (p2.y - cy);
    const angle = Math.abs(dx) + Math.abs(dy) > 0.001 ? Math.atan2(dy, dx) : 0;
    return { x, y, angle };
  }

  public render(
    board: BoardState,
    region: RegionDef,
    connectedCoords: Set<string>,
    save: SaveData,
    activatedSwitches?: Set<string>,
    stageNavianId?: string
  ): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.boardPx, this.boardPx);

    // 1. Scenic region backdrop with illustrated terrain texture
    ctx.fillStyle = region.groundColor;
    ctx.fillRect(0, 0, this.boardPx, this.boardPx);

    const terrainImg = this.images.get('assets/backgrounds/board_terrain_tile.png');
    if (terrainImg && terrainImg.complete && terrainImg.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = 0.38;
      ctx.drawImage(terrainImg, 0, 0, this.boardPx, this.boardPx);
      ctx.restore();
    }

    // Subtle checkered meadow/terrain grid overlay
    for (let r = 0; r < board.size; r++) {
      for (let c = 0; c < board.size; c++) {
        const x = this.padPx + c * this.tilePx;
        const y = this.padPx + r * this.tilePx;
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)';
        ctx.fillRect(x, y, this.tilePx, this.tilePx);
      }
    }

    // Recessed board frame
    ctx.strokeStyle = 'rgba(74, 46, 27, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(this.padPx - 2, this.padPx - 2, this.tilePx * board.size + 4, this.tilePx * board.size + 4);

    const stationLevel = (save.stationLevels[region.id] ?? 1) as 1 | 2 | 3;
    const carCount = TRAIN_LEVELS[save.trainLevel].cars;
    const lockedCoords =
      this.train.active && this.train.dynamicMode ? this.getLockedTrainCoords(carCount) : undefined;
    const canInteractNow =
      !this.train.derailed && !this.train.finished && (!this.train.active || this.train.dynamicMode);
    const liveSwitches =
      this.train.active && this.train.dynamicMode
        ? this.train.activeSwitches
        : (activatedSwitches ?? new Set<string>());

    // 2. Draw all tiles
    for (let r = 0; r < board.size; r++) {
      for (let c = 0; c < board.size; c++) {
        const tile = board.grid[r][c];
        if (tile.kind === 'empty') {
          this.drawEmptyCell(r, c, region);
          continue;
        }

        let drawX = this.padPx + c * this.tilePx;
        let drawY = this.padPx + r * this.tilePx;
        const anim = this.slideAnims.find((a) => a.tileId === tile.id);
        if (anim) {
          const ease = 1 - Math.pow(1 - anim.progress, 3);
          const fx = this.padPx + anim.fromC * this.tilePx;
          const fy = this.padPx + anim.fromR * this.tilePx;
          const tx = this.padPx + anim.toC * this.tilePx;
          const ty = this.padPx + anim.toR * this.tilePx;
          drawX = fx + (tx - fx) * ease;
          drawY = fy + (ty - fy) * ease;
        } else if (this.dragPreview && this.dragPreview.tileId === tile.id) {
          drawX += this.dragPreview.dx;
          drawY += this.dragPreview.dy;
        }

        const isTrainLocked = Boolean(lockedCoords && lockedCoords.has(`${r},${c}`));
        const movableDirs = canInteractNow ? getMovableDirections(board, r, c, lockedCoords) : [];
        const isMovable = movableDirs.length > 0;
        const isConnected = connectedCoords.has(`${r},${c}`);
        const isHint = Boolean(this.hintCell && this.hintCell.row === r && this.hintCell.col === c);
        const coordKey = `${r},${c}`;
        const restStopState: 'idle' | 'stopping' | 'passed' =
          this.train.stopPauseKind === 'rest' &&
          this.train.stopPauseStep &&
          this.train.stopPauseStep.row === r &&
          this.train.stopPauseStep.col === c
            ? 'stopping'
            : this.train.passedRestStops.has(coordKey)
              ? 'passed'
              : 'idle';
        const restStopProgress =
          restStopState === 'stopping'
            ? Math.max(0, Math.min(1, 1 - this.train.pauseTimer / Math.max(0.1, this.train.stopPauseDuration)))
            : restStopState === 'passed'
              ? 1
              : 0;
        const stationStopState: 'idle' | 'stopping' | 'visited' =
          this.train.stopPauseKind === 'station' &&
          this.train.stopPauseStep &&
          this.train.stopPauseStep.row === r &&
          this.train.stopPauseStep.col === c
            ? 'stopping'
            : this.train.visitedStations.has(coordKey)
              ? 'visited'
              : 'idle';

        this.drawTile(
          tile,
          drawX,
          drawY,
          region,
          isMovable,
          isConnected,
          isHint,
          isTrainLocked,
          liveSwitches,
          restStopState,
          restStopProgress,
          stationStopState,
          stationLevel,
          stageNavianId,
          movableDirs
        );
      }
    }

    // 3. Draw parked train at Start (when not running) OR animated train along path!
    if (this.train.active) {
      this.drawAnimatedTrain(save);
    } else {
      this.drawParkedTrainAtStart(board, save);
    }

    // 4. Draw particles (steam, star sparkles & confetti)
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.kind === 'steam') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'star') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 6);
        this.drawStarShape(ctx, 0, 0, 4, p.size * 1.15, p.size * 0.45);
        ctx.fill();
      } else {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 8);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      }
      ctx.restore();
    }

    // 5. Draw departure steam rings, floating musical notes, and "ポッポー！" callouts
    this.drawWhistleEffects();

    // 6. Draw on-canvas Rush Mode stop/boarding countdown overlay above the paused train!
    if (this.isStopPaused()) {
      this.drawStopPauseOverlay(save, stageNavianId);
    }
  }

  private drawEmptyCell(row: number, col: number, region: RegionDef): void {
    const ctx = this.ctx;
    const x = this.padPx + col * this.tilePx + 4;
    const y = this.padPx + row * this.tilePx + 4;
    const s = this.tilePx - 8;

    ctx.save();
    ctx.fillStyle = 'rgba(42, 26, 12, 0.22)';
    this.roundRect(ctx, x, y, s, s, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.45)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    this.roundRect(ctx, x + 3, y + 3, s - 6, s - 6, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = region.id === 'snow' ? 'rgba(60, 80, 110, 0.45)' : 'rgba(255, 252, 238, 0.65)';
    ctx.font = `800 ${Math.max(10, Math.floor(this.tilePx * 0.14))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('あきマス', x + s / 2, y + s / 2);
    ctx.restore();
  }

  private drawTile(
    tile: TileData,
    x: number,
    y: number,
    region: RegionDef,
    isMovable: boolean,
    isConnected: boolean,
    isHint: boolean,
    isTrainLocked: boolean,
    liveSwitches: Set<string>,
    restStopState: 'idle' | 'stopping' | 'passed' = 'idle',
    restStopProgress = 0,
    stationStopState: 'idle' | 'stopping' | 'visited' = 'idle',
    stationLevel: 1 | 2 | 3 = 1,
    stageNavianId?: string,
    movableDirs: Direction[] = []
  ): void {
    const ctx = this.ctx;
    const m = 3;
    const s = this.tilePx - m * 2;
    const tx = x + m;
    const ty = y + m;

    const isGateOpen = tile.gateId ? liveSwitches.has(tile.gateId) : true;
    const isSwitchActive = tile.switchId ? liveSwitches.has(tile.switchId) : false;

    ctx.save();

    // Base panel card
    let fill = '#f8edd2';
    let border = '#5a3921';
    if (tile.kind === 'obstacle') {
      fill = region.groundAccent;
      border = '#4b3626';
    } else if (tile.gateVisual === 'lava') {
      fill = isGateOpen ? '#5c2b1f' : '#c93818';
      border = isGateOpen ? '#ff9f43' : '#ff5226';
    } else if (tile.gateVisual === 'signal') {
      fill = isGateOpen ? '#1c3d59' : '#2a2245';
      border = tile.gateId === 'M' ? '#ff6ec7' : '#3ec6b8';
    } else if (tile.gateVisual === 'pressure') {
      fill = isGateOpen ? '#145a7a' : '#0c2c42';
      border = isGateOpen ? '#48e5ff' : '#1b8ab8';
    } else if (tile.gateVisual === 'starbridge') {
      fill = isGateOpen ? '#342978' : '#1a143d';
      border = isGateOpen ? '#ffe066' : '#8570e6';
    } else if (tile.switchVisual === 'heat') {
      fill = isSwitchActive ? '#ffe2b8' : '#ffd2a6';
      border = '#e04826';
    } else if (tile.switchVisual === 'signal') {
      fill = '#25345c';
      border = tile.switchId === 'M' ? '#ff6ec7' : '#3ec6b8';
    } else if (tile.switchVisual === 'pearl') {
      fill = isSwitchActive ? '#d9fbff' : '#aeeefa';
      border = '#159ec4';
    } else if (tile.switchVisual === 'star') {
      fill = isSwitchActive ? '#4a3899' : '#2e2366';
      border = '#ffd859';
    } else if (tile.oneWayExit) {
      fill = region.id === 'skyway' ? '#ede8ff' : '#d6f7ff';
      border = region.id === 'skyway' ? '#7c63f0' : '#159ec4';
    } else if (tile.isSpecialEvent) {
      fill = '#fff3c4';
      border = '#e08b12';
    } else if (tile.branchJunction) {
      fill = tile.branchJunction.selected === 1 ? '#fff0d6' : '#dff7f0';
      border = tile.branchJunction.selected === 1 ? '#e07b16' : '#1b8a6b';
    } else if (tile.rotatable) {
      fill = tile.gearGroup ? '#efe2ff' : '#fff0c7';
      border = tile.gearGroup ? '#7e3ec2' : '#c97e10';
    } else if (tile.isRestStop) {
      fill =
        restStopState === 'stopping'
          ? restStopProgress >= 0.85
            ? '#d4faea'
            : restStopProgress >= 0.55
              ? '#fff4d4'
              : '#ffe6e0'
          : '#e6f7f0';
      border =
        restStopState === 'stopping'
          ? restStopProgress >= 0.85
            ? '#1f8a68'
            : restStopProgress >= 0.55
              ? '#d98a12'
              : '#d94c3d'
          : '#2b7a62';
    } else if (tile.fixed) {
      fill =
        region.id === 'aurora' || region.id === 'skyway'
          ? '#dbe8ff'
          : region.id === 'deepsea'
            ? '#cdebf5'
            : '#efe0bc';
      border = '#4a2e1b';
    } else if (isConnected) {
      fill = '#fff8df';
      border = '#2b8f54';
    }
    if (tile.isBridge) {
      fill = '#4fa7db';
    }

    // Drop shadow
    ctx.fillStyle = 'rgba(40, 22, 8, 0.28)';
    this.roundRect(ctx, tx, ty + 3, s, s, 12);
    ctx.fill();

    // Panel body
    ctx.fillStyle = fill;
    this.roundRect(ctx, tx, ty, s, s, 12);
    ctx.fill();

    // Animated magma / pressure / starlight / special-event / branch-junction / rest-stop / station-stop glow
    if (tile.isSpecialEvent) {
      const glow = 0.22 + 0.16 * Math.sin(this.time * 5.2 + x * 0.05);
      ctx.fillStyle = `rgba(255, 206, 56, ${glow})`;
      this.roundRect(ctx, tx + 3, ty + 3, s - 6, s - 6, 9);
      ctx.fill();
    } else if (tile.branchJunction) {
      const glow = 0.18 + 0.12 * Math.sin(this.time * 4.8);
      ctx.fillStyle =
        tile.branchJunction.selected === 1
          ? `rgba(255, 168, 40, ${glow})`
          : `rgba(46, 196, 146, ${glow})`;
      this.roundRect(ctx, tx + 3, ty + 3, s - 6, s - 6, 9);
      ctx.fill();
    } else if (tile.gateVisual === 'lava') {
      const glow = 0.28 + 0.16 * Math.sin(this.time * 4.5 + x * 0.05);
      ctx.fillStyle = isGateOpen ? `rgba(255, 140, 40, ${glow * 0.6})` : `rgba(255, 180, 40, ${glow})`;
      this.roundRect(ctx, tx + 4, ty + 4, s - 8, s - 8, 9);
      ctx.fill();
    } else if (tile.gateVisual === 'pressure') {
      const glow = 0.22 + 0.14 * Math.sin(this.time * 3.8 + y * 0.05);
      ctx.fillStyle = isGateOpen ? `rgba(72, 229, 255, ${glow * 0.7})` : `rgba(30, 155, 196, ${glow})`;
      this.roundRect(ctx, tx + 4, ty + 4, s - 8, s - 8, 9);
      ctx.fill();
    } else if (tile.gateVisual === 'starbridge') {
      const glow = 0.22 + 0.16 * Math.sin(this.time * 5.2 + x * 0.06);
      ctx.fillStyle = isGateOpen ? `rgba(255, 224, 102, ${glow * 0.85})` : `rgba(133, 112, 230, ${glow * 0.6})`;
      this.roundRect(ctx, tx + 4, ty + 4, s - 8, s - 8, 9);
      ctx.fill();
    } else if (tile.isRestStop && restStopState === 'stopping') {
      const glow = 0.2 + 0.15 * Math.sin(this.time * 7);
      ctx.fillStyle =
        restStopProgress >= 0.85
          ? `rgba(46, 232, 120, ${glow + 0.06})`
          : restStopProgress >= 0.55
            ? `rgba(255, 190, 11, ${glow})`
            : `rgba(255, 82, 66, ${glow * 0.85})`;
      this.roundRect(ctx, tx + 4, ty + 4, s - 8, s - 8, 9);
      ctx.fill();
    } else if (tile.kind === 'waypoint' && stationStopState === 'stopping') {
      const glow = 0.22 + 0.16 * Math.sin(this.time * 6.5);
      ctx.fillStyle = `rgba(255, 214, 70, ${glow})`;
      this.roundRect(ctx, tx + 4, ty + 4, s - 8, s - 8, 9);
      ctx.fill();
    }

    ctx.lineWidth = isTrainLocked
      ? 3.5
      : isMovable || tile.rotatable || tile.isRestStop || tile.isSpecialEvent || tile.branchJunction
        ? 3.2
        : 2.2;
    ctx.strokeStyle = isHint
      ? '#ff3b30'
      : isTrainLocked
        ? '#ff5e3a'
        : tile.isSpecialEvent
          ? '#e59617'
          : tile.branchJunction
            ? tile.branchJunction.selected === 1
              ? '#e07b16'
              : '#1b8a6b'
            : tile.rotatable
              ? tile.gearGroup
                ? '#8e44d6'
                : '#e09612'
              : isMovable
                ? '#f2a41d'
                : border;
    this.roundRect(ctx, tx, ty, s, s, 12);
    ctx.stroke();

    // Pulsing movable highlight ring
    if (isMovable) {
      const pulse = 0.22 + 0.18 * Math.sin(this.time * 5.2);
      ctx.strokeStyle = `rgba(255, 198, 56, ${pulse + 0.45})`;
      ctx.lineWidth = 3;
      this.roundRect(ctx, tx + 2, ty + 2, s - 4, s - 4, 10);
      ctx.stroke();
    }

    // Subtle train-locked rim during Rush Mode
    if (isTrainLocked && !tile.fixed) {
      ctx.fillStyle = 'rgba(255, 94, 58, 0.13)';
      this.roundRect(ctx, tx + 2, ty + 2, s - 4, s - 4, 10);
      ctx.fill();
    }

    // Hint pulsing overlay
    if (isHint) {
      const pulse = 0.28 + 0.25 * Math.sin(this.time * 10);
      ctx.fillStyle = `rgba(255, 80, 60, ${pulse})`;
      this.roundRect(ctx, tx, ty, s, s, 12);
      ctx.fill();
    }

    // Draw obstacle or tracks
    if (tile.kind === 'obstacle') {
      this.drawObstacle(x, y, region);
    } else {
      const conns = getTileConnections(tile);
      const rotProg = this.rotateAnims.get(tile.id);

      // Clockwork turntable gear ring behind tracks
      if (tile.rotatable) {
        this.drawGearRing(x, y, Boolean(tile.gearGroup), rotProg);
      }

      if (tile.isBridge) {
        this.drawBridgeDeck(x, y, conns);
      }

      // Gated bridges (lava, pressure, starbridge): draw full tracks when open, ghosted rails when closed
      if (tile.gateVisual === 'lava' || tile.gateVisual === 'pressure' || tile.gateVisual === 'starbridge') {
        if (isGateOpen) {
          if (tile.gateVisual === 'lava') {
            this.drawBridgeDeck(x, y, conns);
          }
          this.drawTracks(x, y, conns, true);
        } else {
          ctx.save();
          ctx.globalAlpha = 0.42;
          this.drawTracks(x, y, conns, false);
          ctx.restore();
        }
        this.drawGateBadge(x, y, tile.gateVisual, tile.gateId ?? 'A', isGateOpen);
      } else if (tile.branchJunction) {
        // Draw inactive branch subtly ghosted, then active branch brightly highlighted!
        const bj = tile.branchJunction;
        const inactiveExit = bj.exits[bj.selected === 0 ? 1 : 0];
        const activeExit = bj.exits[bj.selected];
        ctx.save();
        ctx.globalAlpha = 0.34;
        this.drawTracks(x, y, [bj.entry, inactiveExit], false);
        ctx.restore();
        this.drawTracks(x, y, [bj.entry, activeExit], true);
        this.drawBranchJunctionOverlay(x, y, bj);
      } else if (rotProg !== undefined) {
        const ease = 1 - Math.pow(1 - rotProg, 3);
        const animAngle = -(Math.PI / 2) * (1 - ease);
        const cx = x + this.tilePx / 2;
        const cy = y + this.tilePx / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(animAngle);
        ctx.translate(-cx, -cy);
        this.drawTracks(x, y, conns, isConnected);
        ctx.restore();
      } else {
        this.drawTracks(x, y, conns, isConnected);
      }

      if (tile.oneWayExit) {
        this.drawOneWayArrows(x, y, tile.oneWayExit, region.id === 'skyway');
      }

      if (tile.gateVisual === 'signal') {
        this.drawGateBadge(x, y, 'signal', tile.gateId ?? 'C', isGateOpen);
      }

      if (tile.switchId) {
        this.drawSwitchBadge(x, y, tile.switchVisual ?? 'heat', tile.switchId, isSwitchActive);
      }

      if (tile.rotatable) {
        this.drawGearBadge(x, y, tile.gearGroup);
      }

      if (tile.isRestStop) {
        this.drawRestStopBadge(x, y, restStopState, restStopProgress);
      }

      if (tile.isSpecialEvent) {
        this.drawSpecialEventBadge(x, y, this.train.visitedSpecialEvent);
      }

      if (tile.kind === 'start') {
        this.drawStationBadge(x, y, 'START', '#279458', tile.stationName ?? 'スタート', 'idle', stationLevel);
      } else if (tile.kind === 'goal') {
        this.drawStationBadge(
          x,
          y,
          region.isSpecialRegion ? '★ GOAL' : 'GOAL',
          region.isSpecialRegion ? '#e08b12' : '#d94c3d',
          tile.stationName ?? 'ゴール',
          'idle',
          stationLevel,
          undefined,
          region.isSpecialRegion
        );
      } else if (tile.kind === 'waypoint') {
        const num = tile.waypointOrder ?? 1;
        this.drawStationBadge(
          x,
          y,
          `駅 ${num}`,
          '#e59617',
          tile.stationName ?? `中継${num}`,
          stationStopState,
          stationLevel,
          stageNavianId
        );
      } else if (tile.kind === 'warp') {
        this.drawWarpPortal(x, y, tile.warpPair ?? 'A');
      }
    }

    // Pin rivets for fixed tiles (except obstacles, rotatable gears, and branch junctions)
    if (tile.fixed && tile.kind !== 'obstacle' && !tile.rotatable && !tile.branchJunction) {
      ctx.fillStyle = '#7a4b2a';
      const rOff = 8;
      for (const [rx, ry] of [
        [tx + rOff, ty + rOff],
        [tx + s - rOff, ty + rOff],
        [tx + rOff, ty + s - rOff],
        [tx + s - rOff, ty + s - rOff],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle directional slide chevrons on movable tiles bordering empty spaces
    if (isMovable && movableDirs.length > 0 && !isTrainLocked) {
      this.drawSlideDirectionHints(tx, ty, s, movableDirs);
    }

    ctx.restore();
  }

  private drawSpecialEventBadge(x: number, y: number, visited: boolean): void {
    const ctx = this.ctx;
    const cx = x + this.tilePx / 2;
    const cy = y + this.tilePx / 2;
    const pulse = 1 + 0.08 * Math.sin(this.time * 6.5);

    ctx.save();
    // Sparkling star halo in center
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, this.tilePx * 0.36 * pulse);
    grad.addColorStop(0, visited ? 'rgba(76, 209, 130, 0.5)' : 'rgba(255, 224, 90, 0.65)');
    grad.addColorStop(1, 'rgba(255, 224, 90, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, this.tilePx * 0.36 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Top festive pill badge
    const bw = Math.min(this.tilePx * 0.86, Math.max(50, this.tilePx * 0.82));
    const bh = Math.max(17, this.tilePx * 0.22);
    const bx = x + (this.tilePx - bw) / 2;
    const by = y + 5;
    ctx.fillStyle = visited ? '#279458' : '#e59617';
    ctx.strokeStyle = '#4a2e1b';
    ctx.lineWidth = 2;
    this.roundRect(ctx, bx, by, bw, bh, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(9, Math.floor(this.tilePx * 0.12))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(visited ? '✨GET!' : '🎁イベント', bx + bw / 2, by + bh / 2 + 0.5);

    // Bottom mini star pavilion / crown icon
    const specImg = this.images.get('assets/sprites/station_special.png');
    if (specImg && specImg.complete && specImg.naturalWidth > 0) {
      const sz = Math.max(20, this.tilePx * 0.32);
      ctx.drawImage(specImg, cx - sz / 2, y + this.tilePx - sz - 4, sz, sz);
    }
    ctx.restore();
  }

  private drawBranchJunctionOverlay(
    x: number,
    y: number,
    bj: NonNullable<TileData['branchJunction']>
  ): void {
    const ctx = this.ctx;
    const cx = x + this.tilePx / 2;
    const cy = y + this.tilePx / 2;
    const activeExit = bj.exits[bj.selected];
    const isBonus = bj.selected === 1;

    ctx.save();
    // Active branch glowing direction arrow
    const dirAngles: Record<Direction, number> = {
      E: 0,
      S: Math.PI / 2,
      W: Math.PI,
      N: -Math.PI / 2,
    };
    const ang = dirAngles[activeExit];
    const off = this.tilePx * 0.24;
    const ax = cx + Math.cos(ang) * off;
    const ay = cy + Math.sin(ang) * off;
    const pulse = 1 + 0.12 * Math.sin(this.time * 6.5);

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = isBonus ? '#ff9f1c' : '#27b87d';
    ctx.strokeStyle = '#3b2110';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -6.5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Top tap-to-switch pill badge
    const bw = Math.min(this.tilePx * 0.88, Math.max(52, this.tilePx * 0.84));
    const bh = Math.max(17, this.tilePx * 0.22);
    const bx = x + (this.tilePx - bw) / 2;
    const by = y + 5;
    ctx.fillStyle = isBonus ? '#e07b16' : '#1b8a6b';
    ctx.strokeStyle = '#3b2110';
    ctx.lineWidth = 2;
    this.roundRect(ctx, bx, by, bw, bh, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(9, Math.floor(this.tilePx * 0.118))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isBonus ? '🔀🎁分岐' : '🔀切替', bx + bw / 2, by + bh / 2 + 0.5);
    ctx.restore();
  }

  private drawSlideDirectionHints(tx: number, ty: number, s: number, dirs: Direction[]): void {
    const ctx = this.ctx;
    const cx = tx + s / 2;
    const cy = ty + s / 2;
    const bob = Math.sin(this.time * 5.2) * 1.4;
    const edgeOff = s / 2 - 7.5;
    const arm = Math.max(3.8, Math.min(5.5, s * 0.068));

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const dir of dirs) {
      let ax = cx;
      let ay = cy;
      let angle = 0;
      if (dir === 'E') {
        ax = cx + edgeOff + bob;
        angle = 0;
      } else if (dir === 'S') {
        ay = cy + edgeOff + bob;
        angle = Math.PI / 2;
      } else if (dir === 'W') {
        ax = cx - edgeOff - bob;
        angle = Math.PI;
      } else {
        ay = cy - edgeOff - bob;
        angle = -Math.PI / 2;
      }

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(angle);
      // Dark outline for contrast
      ctx.strokeStyle = 'rgba(74, 46, 27, 0.72)';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-arm * 0.65, -arm);
      ctx.lineTo(arm * 0.55, 0);
      ctx.lineTo(-arm * 0.65, arm);
      ctx.stroke();

      // Warm golden chevron fill
      ctx.strokeStyle = 'rgba(255, 224, 112, 0.96)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-arm * 0.65, -arm);
      ctx.lineTo(arm * 0.55, 0);
      ctx.lineTo(-arm * 0.65, arm);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawRestStopBadge(
    x: number,
    y: number,
    state: 'idle' | 'stopping' | 'passed',
    progress = 0
  ): void {
    const ctx = this.ctx;
    const bw = Math.min(this.tilePx * 0.84, Math.max(46, this.tilePx * 0.76));
    const bh = Math.max(17, this.tilePx * 0.22);
    const bx = x + (this.tilePx - bw) / 2;
    const by = y + 5;

    // Determine active signal lamp: red -> amber -> green
    let activeLamp: 'red' | 'amber' | 'green' = 'red';
    if (state === 'passed') {
      activeLamp = 'green';
    } else if (state === 'stopping') {
      if (progress >= 0.85) activeLamp = 'green';
      else if (progress >= 0.55) activeLamp = 'amber';
      else activeLamp = 'red';
    }

    ctx.save();
    // Top badge pill
    ctx.fillStyle =
      state === 'passed'
        ? '#279458'
        : state === 'stopping'
          ? activeLamp === 'green'
            ? '#279458'
            : activeLamp === 'amber'
              ? '#e58e17'
              : '#d94c3d'
          : '#1b7a68';
    ctx.strokeStyle = '#3b2110';
    ctx.lineWidth = 2;
    this.roundRect(ctx, bx, by, bw, bh, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(9, Math.floor(this.tilePx * 0.12))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label =
      state === 'passed'
        ? '🚦GO!'
        : state === 'stopping'
          ? activeLamp === 'green'
            ? '🚦青信号!'
            : '🚦停車中'
          : '🚦停車P';
    ctx.fillText(label, bx + bw / 2, by + bh / 2 + 0.5);

    // Miniature 3-lamp railway signal box at bottom of tile
    const sigW = Math.max(36, Math.min(this.tilePx * 0.58, 52));
    const sigH = Math.max(14, Math.min(this.tilePx * 0.19, 18));
    const sigX = x + (this.tilePx - sigW) / 2;
    const sigY = y + this.tilePx - sigH - 6;

    ctx.fillStyle = '#252932';
    ctx.strokeStyle = '#5a6375';
    ctx.lineWidth = 1.6;
    this.roundRect(ctx, sigX, sigY, sigW, sigH, sigH / 2);
    ctx.fill();
    ctx.stroke();

    const lampR = Math.max(3.2, sigH * 0.28);
    const lamps: Array<{ kind: 'red' | 'amber' | 'green'; onColor: string; offColor: string; glowColor: string }> = [
      { kind: 'red', onColor: '#ff4338', offColor: '#4f2020', glowColor: 'rgba(255, 67, 56, 0.72)' },
      { kind: 'amber', onColor: '#ffca28', offColor: '#544519', glowColor: 'rgba(255, 202, 40, 0.72)' },
      { kind: 'green', onColor: '#2ee878', offColor: '#194a2d', glowColor: 'rgba(46, 232, 120, 0.78)' },
    ];
    const spacing = sigW / 3.2;
    const startLx = sigX + sigW / 2 - spacing;
    const ly = sigY + sigH / 2;

    for (let i = 0; i < lamps.length; i++) {
      const lamp = lamps[i];
      const lx = startLx + i * spacing;
      const isLit =
        state === 'idle'
          ? lamp.kind === 'red'
          : lamp.kind === activeLamp;
      const bright = state !== 'idle' && isLit;

      if (bright) {
        const pulse = 1 + 0.2 * Math.sin(this.time * 10);
        const grad = ctx.createRadialGradient(lx, ly, lampR * 0.2, lx, ly, lampR * 2.4 * pulse);
        grad.addColorStop(0, lamp.glowColor);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly, lampR * 2.4 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = isLit ? lamp.onColor : lamp.offColor;
      ctx.beginPath();
      ctx.arc(lx, ly, lampR, 0, Math.PI * 2);
      ctx.fill();

      if (bright) {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(lx - lampR * 0.28, ly - lampR * 0.28, lampR * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawStopPauseOverlay(save: SaveData, stageNavianId?: string): void {
    const pos = this.samplePath(this.train.progress);
    if (!pos) return;
    const ctx = this.ctx;
    const rem = Math.max(0, this.train.pauseTimer);
    const dur = Math.max(0.1, this.train.stopPauseDuration);
    const ratio = Math.max(0, Math.min(1, rem / dur));
    const elapsedRatio = 1 - ratio;
    const isStation = this.train.stopPauseKind === 'station';

    // Clamp overlay elements cleanly inside canvas bounds so nothing clips or overlaps
    const pillW = Math.min(152, Math.max(118, this.tilePx * 1.48));
    const pillH = 24;
    const ringR = Math.max(15, Math.min(19, this.tilePx * 0.21));
    const anchorX = Math.max(pillW / 2 + 8, Math.min(this.boardPx - pillW / 2 - 8, pos.x));

    // Layout: during station stops, place boarding Navian + speech bubble above and countdown below (or stack cleanly near edges)
    let ringY: number;
    let pillY: number;
    let speechY: number;
    if (isStation) {
      const roomBelow = this.boardPx - pos.y > ringR * 2 + pillH + 28;
      const roomAbove = pos.y > this.tilePx * 0.55 + 34;
      if (roomBelow && roomAbove) {
        ringY = pos.y + this.tilePx * 0.36 + ringR;
        pillY = ringY + ringR + 4;
        speechY = pos.y - this.tilePx * 0.52 - 14;
      } else if (roomAbove) {
        ringY = pos.y - this.tilePx * 0.38 - ringR;
        pillY = ringY - ringR - pillH - 4;
        speechY = Math.max(20, pillY - 26);
      } else {
        speechY = pos.y + this.tilePx * 0.32 + 12;
        ringY = speechY + 24 + ringR;
        pillY = ringY + ringR + 4;
      }
    } else {
      const preferAbove = pos.y > ringR * 2 + pillH + 22;
      ringY = preferAbove ? pos.y - this.tilePx * 0.42 - ringR : pos.y + this.tilePx * 0.42 + ringR;
      pillY = preferAbove ? ringY - ringR - pillH - 5 : ringY + ringR + 5;
      speechY = pillY;
    }

    ctx.save();

    // Lively 3-phase Navian boarding animation + Japanese speech bubble during intermediate station stops!
    if (isStation) {
      const navId = stageNavianId ?? save.assignedSeats.find((s) => s !== null) ?? 'leaf';
      const nav = getNavianById(navId);
      const navImg = this.images.get(nav.sprite);
      const hopSideDir = pos.x < this.boardPx * 0.55 ? 1 : -1;

      // Phase 1 (0..0.18): pop up on platform with bounce
      // Phase 2 (0.18..0.74): 3 energetic parabolic hops from platform onto the train
      // Phase 3 (0.74..1.0): happy celebration bounce aboard the train
      let nx = pos.x;
      let ny = pos.y - this.tilePx * 0.14;
      let scaleX = 1;
      let scaleY = 1;
      let tilt = 0;
      let hopHeight = 0;

      if (elapsedRatio < 0.18) {
        const t = elapsedRatio / 0.18;
        const pop = Math.min(1, t * 1.4);
        nx = pos.x + hopSideDir * (this.tilePx * 0.44);
        hopHeight = Math.abs(Math.sin(t * Math.PI)) * 9;
        scaleX = pop * (1 + 0.12 * Math.sin(t * Math.PI * 2));
        scaleY = pop * (1 - 0.12 * Math.sin(t * Math.PI * 2));
        tilt = -hopSideDir * 0.14 * Math.sin(t * Math.PI * 2);
      } else if (elapsedRatio <= 0.74) {
        const moveT = (elapsedRatio - 0.18) / (0.74 - 0.18);
        const easeX = 1 - Math.pow(1 - moveT, 1.5);
        nx = pos.x + hopSideDir * (1 - easeX) * (this.tilePx * 0.44);
        const hopWave = Math.abs(Math.sin(moveT * Math.PI * 3));
        hopHeight = hopWave * 15;
        scaleX = 1 - hopWave * 0.12;
        scaleY = 1 + hopWave * 0.14;
        tilt = -hopSideDir * (0.18 * Math.sin(moveT * Math.PI * 3));
      } else {
        const landT = (elapsedRatio - 0.74) / 0.26;
        nx = pos.x;
        hopHeight = Math.abs(Math.sin(landT * Math.PI * 2)) * 7 * (1 - landT * 0.5);
        const bounce = Math.sin(landT * Math.PI * 3) * (1 - landT) * 0.14;
        scaleX = 1 + bounce;
        scaleY = 1 - bounce;
      }

      nx = Math.max(20, Math.min(this.boardPx - 20, nx));
      ny = pos.y - this.tilePx * 0.14 - hopHeight;
      const nSize = Math.max(26, this.tilePx * 0.42);

      // Cute ground shadow beneath hopping Navian
      ctx.save();
      ctx.fillStyle = 'rgba(42, 26, 12, 0.25)';
      const shadowScale = Math.max(0.55, 1 - hopHeight / 28);
      ctx.beginPath();
      ctx.ellipse(nx, pos.y - this.tilePx * 0.02, nSize * 0.34 * shadowScale, nSize * 0.12 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const navDrawable = this.getDrawableSprite(nav.sprite, nav.hueRotate ?? 0);
      if (navDrawable) {
        ctx.save();
        ctx.translate(nx, ny);
        ctx.rotate(tilt);
        ctx.scale(scaleX, scaleY);
        ctx.drawImage(navDrawable, -nSize / 2, -nSize / 2, nSize, nSize);
        ctx.restore();
      }

      // Brief Japanese speech bubble ("のせてくれてありがとう！" etc.)
      const speech = this.train.stopPauseSpeech || BOARDING_SPEECH_LINES[0];
      const bubblePop = Math.min(1, elapsedRatio / 0.12);
      const bubbleFade = elapsedRatio > 0.9 ? Math.max(0, (1 - elapsedRatio) / 0.1) : 1;
      if (bubblePop > 0.05 && bubbleFade > 0.05) {
        ctx.save();
        ctx.globalAlpha = bubbleFade;
        ctx.font = `900 ${Math.max(10, Math.min(12, Math.floor(this.tilePx * 0.145)))}px sans-serif`;
        const textW = ctx.measureText(speech).width;
        const bw = Math.min(this.boardPx - 16, textW + 20);
        const bh = 24;
        const bx = Math.max(8, Math.min(this.boardPx - bw - 8, nx - bw / 2));
        const by = Math.max(8, Math.min(this.boardPx - bh - 8, speechY - bh / 2));

        // Elastic pop-in transform around bubble center
        const bcx = bx + bw / 2;
        const bcy = by + bh / 2;
        const bScale = 0.7 + 0.3 * (1 - Math.pow(1 - bubblePop, 3));
        ctx.translate(bcx, bcy);
        ctx.scale(bScale, bScale);
        ctx.translate(-bcx, -bcy);

        // Bubble shadow
        ctx.fillStyle = 'rgba(51, 32, 20, 0.22)';
        this.roundRect(ctx, bx, by + 2, bw, bh, 11);
        ctx.fill();

        // Bubble body
        ctx.fillStyle = '#fffdf5';
        ctx.strokeStyle = '#3b2110';
        ctx.lineWidth = 2.2;
        this.roundRect(ctx, bx, by, bw, bh, 11);
        ctx.fill();
        ctx.stroke();

        // Speech tail pointing toward Navian
        const tailX = Math.max(bx + 12, Math.min(bx + bw - 12, nx));
        const tailDown = bcy < ny;
        ctx.fillStyle = '#fffdf5';
        ctx.beginPath();
        if (tailDown) {
          ctx.moveTo(tailX - 5, by + bh - 1);
          ctx.lineTo(tailX + 5, by + bh - 1);
          ctx.lineTo(tailX, by + bh + 6);
        } else {
          ctx.moveTo(tailX - 5, by + 1);
          ctx.lineTo(tailX + 5, by + 1);
          ctx.lineTo(tailX, by - 6);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Clean inner fill to cover tail seam
        ctx.fillStyle = '#fffdf5';
        ctx.fillRect(tailX - 4.5, tailDown ? by + bh - 3 : by + 1, 9, 3);

        // Japanese text
        ctx.fillStyle = '#3b2110';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(speech, bcx, bcy + 0.5);
        ctx.restore();
      }
    }

    // Circular countdown ring backdrop
    ctx.fillStyle = 'rgba(255, 252, 240, 0.96)';
    ctx.strokeStyle = '#3b2110';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(anchorX, ringY, ringR + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Track ring background
    ctx.strokeStyle = 'rgba(74, 46, 27, 0.18)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(anchorX, ringY, ringR - 2, 0, Math.PI * 2);
    ctx.stroke();

    // Active countdown arc (shifts Red -> Amber -> Green on signal stops!)
    const ringColor = isStation
      ? '#25b887'
      : elapsedRatio >= 0.85
        ? '#2ee878'
        : elapsedRatio >= 0.55
          ? '#ffbe0b'
          : '#ff5242';
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(anchorX, ringY, ringR - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();

    // Remaining seconds inside ring
    ctx.fillStyle = '#3b2110';
    ctx.font = `900 ${Math.max(11, Math.floor(ringR * 0.72))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.ceil(rem)}s`, anchorX, ringY + 0.5);

    // Status label pill
    const pillBg = isStation
      ? '#1f8a68'
      : elapsedRatio >= 0.85
        ? '#1f8a68'
        : elapsedRatio >= 0.55
          ? '#c97410'
          : '#c43e2f';
    ctx.fillStyle = pillBg;
    ctx.strokeStyle = '#3b2110';
    ctx.lineWidth = 2.2;
    this.roundRect(ctx, anchorX - pillW / 2, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 11px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const statusText = isStation
      ? `🐾 ${this.train.stopPauseLabel}`
      : elapsedRatio >= 0.85
        ? '🚦 青信号！発車！'
        : elapsedRatio >= 0.55
          ? '🚦 まもなく青信号…'
          : '🚦 信号停車中…';
    ctx.fillText(statusText, anchorX, pillY + pillH / 2 + 0.5);

    ctx.restore();
  }

  private drawWhistleEffects(): void {
    const ctx = this.ctx;

    // 1. Expanding white/gold steam rings
    for (const r of this.steamRings) {
      const t = Math.max(0, Math.min(1, r.life / r.maxLife));
      const alpha = (1 - t) * 0.82;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, 4.5 * (1 - t));
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Cheerful floating musical notes (♪, ♫, ♬)
    for (const n of this.floatingNotes) {
      const t = Math.max(0, Math.min(1, n.life / n.maxLife));
      const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
      const scale = 0.85 + 0.3 * Math.sin(t * Math.PI);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(n.x, n.y);
      ctx.scale(scale, scale);
      ctx.font = `900 ${n.size}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#3b2110';
      ctx.strokeText(n.symbol, 0, 0);
      ctx.fillStyle = n.color;
      ctx.fillText(n.symbol, 0, 0);
      ctx.restore();
    }

    // 3. Bouncy "ポッポー！" callout badge
    for (const w of this.whistleEffects) {
      const t = Math.max(0, Math.min(1, w.life / w.maxLife));
      const pop = t < 0.18 ? 0.5 + 0.65 * Math.sin((t / 0.18) * (Math.PI / 2)) : t < 0.28 ? 1.15 - ((t - 0.18) / 0.1) * 0.15 : 1;
      const alpha = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;
      const bw = 96;
      const bh = 26;
      const cx = Math.max(bw / 2 + 8, Math.min(this.boardPx - bw / 2 - 8, w.x));
      const cy = Math.max(bh / 2 + 8, Math.min(this.boardPx - bh / 2 - 8, w.y));

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.scale(pop, pop);

      // Warm golden starburst pill
      ctx.fillStyle = '#fff5cc';
      ctx.strokeStyle = '#d94c3d';
      ctx.lineWidth = 2.6;
      this.roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 13);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c43123';
      ctx.font = '900 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🎵 ${w.text}`, 0, 0.5);
      ctx.restore();
    }
  }

  private drawStarShape(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    spikes: number,
    outerR: number,
    innerR: number
  ): void {
    ctx.beginPath();
    let rot = -Math.PI / 2;
    const step = Math.PI / spikes;
    ctx.moveTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    for (let i = 0; i < spikes; i++) {
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    }
    ctx.closePath();
  }

  private drawOneWayArrows(x: number, y: number, exitDir: Direction, isSky: boolean): void {
    const ctx = this.ctx;
    const cx = x + this.tilePx / 2;
    const cy = y + this.tilePx / 2;
    const angle =
      exitDir === 'E' ? 0 : exitDir === 'S' ? Math.PI / 2 : exitDir === 'W' ? Math.PI : -Math.PI / 2;
    const shift = ((this.time * 2.2) % 1) * (this.tilePx * 0.22) - this.tilePx * 0.11;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // Draw two glowing directional chevrons moving along the rail
    const sz = Math.max(7, this.tilePx * 0.12);
    for (const offset of [-this.tilePx * 0.16 + shift, this.tilePx * 0.12 + shift]) {
      ctx.beginPath();
      ctx.moveTo(offset - sz * 0.7, -sz * 0.85);
      ctx.lineTo(offset + sz * 0.8, 0);
      ctx.lineTo(offset - sz * 0.7, sz * 0.85);
      ctx.closePath();
      ctx.fillStyle = isSky ? '#ffe066' : '#00e5ff';
      ctx.strokeStyle = isSky ? '#4a2e9e' : '#0a4a63';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSwitchBadge(
    x: number,
    y: number,
    visual: 'heat' | 'signal' | 'pearl' | 'star',
    id: string,
    active: boolean
  ): void {
    const ctx = this.ctx;
    const bw = Math.max(30, this.tilePx * 0.42);
    const bh = Math.max(18, this.tilePx * 0.24);
    const bx = x + 6;
    const by = y + 6;

    ctx.save();
    if (visual === 'heat') {
      ctx.fillStyle = active ? '#279458' : '#e04826';
    } else if (visual === 'pearl') {
      ctx.fillStyle = active ? '#279458' : '#1294b8';
    } else if (visual === 'star') {
      ctx.fillStyle = active ? '#279458' : '#6c4ce0';
    } else {
      ctx.fillStyle = id === 'M' ? '#d946a8' : '#0fa3a3';
    }
    ctx.strokeStyle = active ? '#ffe08a' : '#2e1a0d';
    ctx.lineWidth = 2;
    this.roundRect(ctx, bx, by, bw, bh, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.max(10, Math.floor(this.tilePx * 0.135))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const icon =
      visual === 'heat' ? '🔥' : visual === 'pearl' ? '🫧' : visual === 'star' ? '⭐' : '🔑';
    ctx.fillText(`${icon}${id}`, bx + bw / 2, by + bh / 2 + 0.5);
    ctx.restore();
  }

  private drawGateBadge(
    x: number,
    y: number,
    visual: 'lava' | 'signal' | 'pressure' | 'starbridge',
    id: string,
    open: boolean
  ): void {
    const ctx = this.ctx;
    const bw = Math.max(38, this.tilePx * 0.54);
    const bh = Math.max(19, this.tilePx * 0.24);
    const bx = x + (this.tilePx - bw) / 2;
    const by = y + this.tilePx - bh - 6;

    ctx.save();
    if (visual === 'lava') {
      ctx.fillStyle = open ? '#279458' : '#b82414';
    } else if (visual === 'pressure') {
      ctx.fillStyle = open ? '#159e78' : '#0f4c6e';
    } else if (visual === 'starbridge') {
      ctx.fillStyle = open ? '#d99b1e' : '#3a2b78';
    } else {
      ctx.fillStyle = open ? (id === 'M' ? '#e84db8' : '#18b8b8') : '#382c4d';
    }
    ctx.strokeStyle = open ? '#ffe08a' : '#ff6b57';
    ctx.lineWidth = 2;
    this.roundRect(ctx, bx, by, bw, bh, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.max(9, Math.floor(this.tilePx * 0.125))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label =
      visual === 'lava'
        ? open
          ? `橋${id} OK`
          : `🌋${id} 閉`
        : visual === 'pressure'
          ? open
            ? `🌊${id} 開`
            : `🌊${id} 閉`
          : visual === 'starbridge'
            ? open
              ? `✨${id} OK`
              : `✨${id} 閉`
            : open
              ? `🚦${id} 開`
              : `🚦${id} 止`;
    ctx.fillText(label, bx + bw / 2, by + bh / 2 + 0.5);
    ctx.restore();
  }

  private drawGearRing(x: number, y: number, isLinked: boolean, rotProg?: number): void {
    const ctx = this.ctx;
    const cx = x + this.tilePx / 2;
    const cy = y + this.tilePx / 2;
    const outerR = this.tilePx * 0.39;
    const innerR = this.tilePx * 0.31;
    const teeth = 12;
    const spinOffset =
      rotProg !== undefined
        ? -(Math.PI / 2) * (1 - (1 - Math.pow(1 - rotProg, 3)))
        : Math.sin(this.time * 2.2) * 0.04;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spinOffset);
    ctx.fillStyle = isLinked ? 'rgba(155, 89, 214, 0.24)' : 'rgba(232, 168, 37, 0.28)';
    ctx.strokeStyle = isLinked ? '#8e44d6' : '#c98212';
    ctx.lineWidth = 2;

    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (Math.PI * i) / teeth;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawGearBadge(x: number, y: number, gearGroup?: string): void {
    const ctx = this.ctx;
    const bw = gearGroup ? Math.max(26, this.tilePx * 0.34) : Math.max(20, this.tilePx * 0.25);
    const bh = Math.max(17, this.tilePx * 0.22);
    const bx = x + this.tilePx - bw - 6;
    const by = y + 6;

    ctx.save();
    ctx.fillStyle = gearGroup ? '#7c3aed' : '#d98a12';
    ctx.strokeStyle = '#3b2110';
    ctx.lineWidth = 1.8;
    this.roundRect(ctx, bx, by, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.max(10, Math.floor(this.tilePx * 0.135))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(gearGroup ? `⚙${gearGroup}` : '↻', bx + bw / 2, by + bh / 2 + 0.5);
    ctx.restore();
  }

  private drawBridgeDeck(x: number, y: number, conns: Direction[]): void {
    const ctx = this.ctx;
    const cx = x + this.tilePx / 2;
    const cy = y + this.tilePx / 2;
    const bw = this.tilePx * 0.44;
    ctx.save();
    ctx.fillStyle = '#b57b45';
    ctx.strokeStyle = '#633c1b';
    ctx.lineWidth = 2;
    if (conns.includes('E') || conns.includes('W')) {
      ctx.fillRect(x + 3, cy - bw / 2, this.tilePx - 6, bw);
      ctx.strokeRect(x + 3, cy - bw / 2, this.tilePx - 6, bw);
    }
    if (conns.includes('N') || conns.includes('S')) {
      ctx.fillRect(cx - bw / 2, y + 3, bw, this.tilePx - 6);
      ctx.strokeRect(cx - bw / 2, y + 3, bw, this.tilePx - 6);
    }
    ctx.restore();
  }

  private drawTracks(x: number, y: number, conns: Direction[], isConnected: boolean): void {
    if (conns.length === 0) return;
    const ctx = this.ctx;
    const s = this.tilePx;
    const cx = x + s / 2;
    const cy = y + s / 2;
    const edgePt = (d: Direction) => {
      if (d === 'N') return { x: cx, y: y + 3 };
      if (d === 'E') return { x: x + s - 3, y: cy };
      if (d === 'S') return { x: cx, y: y + s - 3 };
      return { x: x + 3, y: cy };
    };

    const drawCurveOrLine = (stroke: string, width: number, dash: number[] = []) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.lineCap = 'butt';
      ctx.setLineDash(dash);

      if (conns.length === 2) {
        const p1 = edgePt(conns[0]);
        const p2 = edgePt(conns[1]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(cx, cy, p2.x, p2.y);
        ctx.stroke();
      } else {
        for (const d of conns) {
          const p = edgePt(d);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
    };

    const bedW = Math.max(14, s * 0.30);
    const sleeperW = Math.max(12, s * 0.26);
    const railOuter = Math.max(9, s * 0.18);
    const railInner = Math.max(4, s * 0.10);

    // 1. Gravel ballast bed
    drawCurveOrLine(isConnected ? '#d6c198' : '#c9bca3', bedW);
    // 2. Wooden sleepers (dashed)
    drawCurveOrLine('#7a4b2a', sleeperW, [Math.max(3, s * 0.05), Math.max(5, s * 0.08)]);
    // 3. Steel rails outer
    drawCurveOrLine(isConnected ? '#3b4a59' : '#57606a', railOuter);
    // 4. Inner rail cutout (creates twin rails!)
    drawCurveOrLine(isConnected ? '#ffe9a3' : '#dfd2b7', railInner);
  }

  private drawStationBadge(
    x: number,
    y: number,
    tag: string,
    color: string,
    name: string,
    stationState: 'idle' | 'stopping' | 'visited' = 'idle',
    stationLevel: 1 | 2 | 3 = 1,
    stageNavianId?: string,
    isSpecial = false
  ): void {
    const ctx = this.ctx;
    const cx = x + this.tilePx / 2;
    const cy = y + this.tilePx / 2;
    const bw = Math.min(this.tilePx * 0.84, Math.max(48, this.tilePx * 0.78));
    const bh = Math.max(18, this.tilePx * 0.24);
    const isWaypoint = tag.startsWith('駅');

    ctx.save();

    // Draw miniature illustrated station building sprite (Special Pavilion or LV.1-3!)
    const stPath = isSpecial ? 'assets/sprites/station_special.png' : getStationSprite(stationLevel);
    const stSprite = this.getDrawableSprite(stPath);
    if (stSprite) {
      const stSize = Math.max(24, this.tilePx * (isSpecial || stationLevel >= 2 ? 0.44 : 0.38));
      const sx = x + this.tilePx - stSize - 4;
      const sy = cy - stSize * 0.45;
      ctx.save();
      ctx.globalAlpha = 0.96;
      ctx.drawImage(stSprite, sx, sy, stSize, stSize);
      ctx.restore();
    }

    // Draw waiting Navian sprite on unvisited intermediate station platforms!
    if (isWaypoint && stationState === 'idle' && stageNavianId) {
      const nav = getNavianById(stageNavianId);
      const navDrawable = this.getDrawableSprite(nav.sprite, nav.hueRotate ?? 0);
      if (navDrawable) {
        const nSize = Math.max(20, this.tilePx * 0.34);
        const bob = Math.sin(this.time * 4.5 + x * 0.05) * 2.2;
        ctx.drawImage(navDrawable, x + 5, cy - nSize * 0.45 + bob, nSize, nSize);
      }
    }

    ctx.fillStyle = stationState === 'stopping' ? '#f59e0b' : color;
    ctx.strokeStyle = stationState === 'stopping' ? '#fff3a1' : '#3b2110';
    ctx.lineWidth = stationState === 'stopping' ? 2.8 : 2.4;
    this.roundRect(ctx, cx - bw / 2, y + 5, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.max(10, Math.floor(this.tilePx * 0.135))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, cx, y + 5 + bh / 2);

    // Charming station welcome flag & warm lantern for intermediate stations!
    if (isWaypoint) {
      const badgeLeft = cx - bw / 2;
      const badgeRight = cx + bw / 2;
      const badgeTop = y + 5;

      // Left corner: Waving welcome pennant flag (waves briskly when train is stopped here!)
      const poleX = badgeLeft + 6;
      const poleBottomY = badgeTop + 2;
      const poleTopY = badgeTop - 10;
      ctx.save();
      ctx.strokeStyle = '#5a3921';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(poleX, poleBottomY);
      ctx.lineTo(poleX, poleTopY);
      ctx.stroke();

      const wave =
        stationState === 'stopping'
          ? Math.sin(this.time * 13) * 3.8
          : stationState === 'visited'
            ? Math.sin(this.time * 4) * 1.4
            : 0;
      ctx.fillStyle = stationState === 'stopping' ? '#ff5242' : stationState === 'visited' ? '#4cd182' : '#d6a456';
      ctx.strokeStyle = '#3b2110';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(poleX, poleTopY);
      ctx.quadraticCurveTo(poleX + 7, poleTopY + 1 + wave * 0.6, poleX + 14, poleTopY + 3.5 + wave);
      ctx.lineTo(poleX, poleTopY + 7.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Right corner: Station lantern (lights up with a warm pulsing glow when stopped or visited!)
      const lanX = badgeRight - 7;
      const lanY = badgeTop + bh + 4;
      const lit = stationState === 'stopping' || stationState === 'visited';
      ctx.save();
      if (lit) {
        const pulse = stationState === 'stopping' ? 1 + 0.25 * Math.sin(this.time * 9) : 0.92;
        const glowR = 11 * pulse;
        const grad = ctx.createRadialGradient(lanX, lanY, 1.5, lanX, lanY, glowR);
        grad.addColorStop(0, 'rgba(255, 240, 130, 0.95)');
        grad.addColorStop(0.55, 'rgba(255, 190, 50, 0.5)');
        grad.addColorStop(1, 'rgba(255, 190, 50, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lanX, lanY, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
      // Lantern cap & globe
      ctx.fillStyle = '#3b2110';
      ctx.fillRect(lanX - 3, lanY - 5, 6, 2);
      ctx.fillStyle = lit ? '#fff3a1' : '#b8a88a';
      ctx.strokeStyle = '#3b2110';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(lanX, lanY, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Station name pill at bottom
    const pillH = Math.max(15, this.tilePx * 0.2);
    ctx.fillStyle = 'rgba(51, 32, 20, 0.86)';
    this.roundRect(ctx, x + 6, y + this.tilePx - pillH - 6, this.tilePx - 12, pillH, 6);
    ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.font = `800 ${Math.max(9, Math.floor(this.tilePx * 0.115))}px sans-serif`;
    const shortName = name.length > 6 ? `${name.slice(0, 5)}…` : name;
    ctx.fillText(shortName, cx, y + this.tilePx - pillH / 2 - 6);

    // Center station marker dot
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(4, this.tilePx * 0.055), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawWarpPortal(x: number, y: number, pairId: string): void {
    const ctx = this.ctx;
    const cx = x + this.tilePx / 2;
    const cy = y + this.tilePx / 2;
    const r = this.tilePx * 0.26;
    const pulse = 1 + 0.08 * Math.sin(this.time * 6);

    ctx.save();
    ctx.fillStyle = '#5c4bd9';
    ctx.strokeStyle = '#ffe08a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.max(11, Math.floor(this.tilePx * 0.17))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🌀${pairId}`, cx, cy);
    ctx.restore();
  }

  private drawObstacle(x: number, y: number, region: RegionDef): void {
    const ctx = this.ctx;
    const cx = x + this.tilePx / 2;
    const cy = y + this.tilePx / 2;
    const r = this.tilePx * 0.28;

    let spritePath = 'assets/sprites/obstacle_rock.png';
    let hue = 0;
    if (region.id === 'forest' || region.id === 'meadow') {
      spritePath = 'assets/sprites/obstacle_tree.png';
    } else if (region.id === 'snow' || region.id === 'aurora' || region.id === 'skyway') {
      spritePath = 'assets/sprites/obstacle_crystal.png';
      if (region.id === 'aurora') hue = 35;
      else if (region.id === 'skyway') hue = 75;
    } else if (region.id === 'deepsea') {
      spritePath = 'assets/sprites/obstacle_crystal.png';
      hue = 140;
    } else if (region.id === 'volcano') {
      spritePath = 'assets/sprites/obstacle_rock.png';
      hue = -25;
    }

    const obsDrawable = this.getDrawableSprite(spritePath, hue);
    if (obsDrawable) {
      const sz = this.tilePx * 0.78;
      ctx.save();
      ctx.fillStyle = 'rgba(35, 20, 10, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + sz * 0.34, sz * 0.36, sz * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(obsDrawable, cx - sz / 2, cy - sz / 2, sz, sz);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.fillStyle = '#8f7965';
    ctx.strokeStyle = '#4a3a2c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, r, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawParkedTrainAtStart(board: BoardState, save: SaveData): void {
    for (let r = 0; r < board.size; r++) {
      for (let c = 0; c < board.size; c++) {
        const t = board.grid[r][c];
        if (t.kind === 'start') {
          const cx = this.padPx + (c + 0.5) * this.tilePx;
          const cy = this.padPx + (r + 0.5) * this.tilePx;
          const dir = getTileConnections(t)[0] ?? 'E';
          const angle = dir === 'E' ? 0 : dir === 'S' ? Math.PI / 2 : dir === 'W' ? Math.PI : -Math.PI / 2;
          this.drawTrainUnit(cx, cy, angle, save, true, 0);
          return;
        }
      }
    }
  }

  private drawAnimatedTrain(save: SaveData): void {
    const lvlInfo = TRAIN_LEVELS[save.trainLevel];
    const carSpacing = 0.56;

    // Draw trailing passenger cars first (back to front)
    for (let i = lvlInfo.cars; i >= 1; i--) {
      const carProg = this.train.progress - i * carSpacing;
      if (carProg < 0) continue;
      const pos = this.samplePath(carProg);
      if (pos) {
        this.drawTrainUnit(pos.x, pos.y, pos.angle, save, false, i - 1);
      }
    }

    // Draw locomotive on top
    const locoPos = this.samplePath(this.train.progress);
    if (locoPos) {
      this.drawTrainUnit(locoPos.x, locoPos.y, locoPos.angle, save, true, -1);
    }
  }

  private drawTrainUnit(
    x: number,
    y: number,
    angle: number,
    save: SaveData,
    isLocomotive: boolean,
    carIndex: number
  ): void {
    const ctx = this.ctx;
    const modelInfo = TRAIN_LEVELS[save.equippedTrainModel ?? save.trainLevel];
    const colorTheme = getTrainColor(save.equippedColor);
    const spritePath = isLocomotive ? modelInfo.sprite : 'assets/sprites/train_car.png';

    const w = this.tilePx * 0.68;
    const h = w * 0.5;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Subtle idle engine breathing while stopped + joyful bounce on whistle departure!
    if (isLocomotive && this.train.active) {
      if (this.train.departureBounceTimer > 0) {
        const bt = this.train.departureBounceTimer / 0.36;
        const kick = Math.sin(bt * Math.PI * 2) * bt * 0.14;
        ctx.scale(1 + kick, 1 - kick * 0.7);
      } else if (this.isStopPaused()) {
        const idleBreath = Math.sin(this.time * 9) * 0.032;
        ctx.scale(1 + idleBreath, 1 - idleBreath);
      }
    }

    // Headlight cone when locomotive is running!
    if (isLocomotive && this.train.active) {
      const grad = ctx.createRadialGradient(w * 0.45, 0, 2, w * 0.9, 0, w * 0.85);
      grad.addColorStop(0, 'rgba(255, 245, 160, 0.72)');
      grad.addColorStop(1, 'rgba(255, 245, 160, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(w * 0.35, -h * 0.25);
      ctx.lineTo(w * 1.35, -h * 0.95);
      ctx.lineTo(w * 1.35, h * 0.95);
      ctx.lineTo(w * 0.35, h * 0.25);
      ctx.closePath();
      ctx.fill();
    }

    const trainDrawable = this.getDrawableSprite(spritePath, colorTheme.hueRotate);
    if (trainDrawable) {
      ctx.drawImage(trainDrawable, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = isLocomotive ? colorTheme.swatch : '#f5e4be';
      this.roundRect(ctx, -w / 2, -h / 2, w, h, 6);
      ctx.fill();
    }
    ctx.restore();

    // Draw Navian companions peeking out of passenger car windows!
    if (!isLocomotive && carIndex >= 0) {
      const seatIdxA = carIndex * 2;
      const seatIdxB = carIndex * 2 + 1;
      const navId = save.assignedSeats[seatIdxA] ?? save.assignedSeats[seatIdxB];
      if (navId) {
        const nav = getNavianById(navId);
        const navDrawable = this.getDrawableSprite(nav.sprite, nav.hueRotate ?? 0);
        if (navDrawable) {
          const bob = Math.sin(this.time * 9 + carIndex * 1.7) * 2.5;
          const nw = this.tilePx * 0.34;
          ctx.save();
          ctx.translate(x, y - nw * 0.32 + bob);
          ctx.drawImage(navDrawable, -nw / 2, -nw / 2, nw, nw);
          ctx.restore();
        }
      }
    }
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const cr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + cr, y);
    ctx.arcTo(x + w, y, x + w, y + h, cr);
    ctx.arcTo(x + w, y + h, x, y + h, cr);
    ctx.arcTo(x, y + h, x, y, cr);
    ctx.arcTo(x, y, x + w, y, cr);
    ctx.closePath();
  }
}
