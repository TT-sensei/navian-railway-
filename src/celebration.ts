import { sound } from './audio';

export type CelebrationKind = 'train_upgrade' | 'train_model' | 'station_luxury' | 'navian_evolution';

export interface CelebrationPayload {
  kind: CelebrationKind;
  badgeText: string;
  headline: string;
  subheadline: string;
  description: string;
  /** Before-transformation sprite (optional, used for train upgrade / station upgrade) */
  beforeSprite?: string;
  beforeFilter?: string;
  /** Main revealed sprite */
  afterSprite: string;
  afterFilter?: string;
  /** Extra trailing car sprite to show a mini consist for trains */
  carSprite?: string;
  carCount?: number;
  /** Stat/feature pill badges shown beneath the stage */
  highlights: string[];
  /** Enable periodic firework bursts (station luxury / area milestone) */
  fireworks?: boolean;
  /** Optional callback when dismissed */
  onClose?: () => void;
}

interface CelebParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  rot: number;
  vrot: number;
  shape: 'confetti' | 'star' | 'orb' | 'spark';
}

const CONFETTI_COLORS = [
  '#ff6b57',
  '#ffd447',
  '#4cd182',
  '#52b6f7',
  '#ff8ed4',
  '#c084fc',
  '#fff6cc',
];

const GOLD_COLORS = ['#ffe885', '#ffd23f', '#ffaa2b', '#fff8d6', '#ff82a9', '#7ee8fa'];

export class CelebrationOverlay {
  private modal: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private okBtn: HTMLButtonElement;

  private active = false;
  private elapsed = 0;
  private fireworkTimer = 0;
  private confettiTimer = 0;
  private particles: CelebParticle[] = [];
  private payload: CelebrationPayload | null = null;
  private transformed = false;

  constructor() {
    this.modal = document.getElementById('modal-celebration')!;
    this.canvas = document.getElementById('celebration-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.okBtn = document.getElementById('btn-celebration-ok') as HTMLButtonElement;

    this.okBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playClick();
      this.close();
    });

    this.modal.addEventListener('click', (e) => {
      if (this.elapsed < 0.35) return;
      const target = e.target as HTMLElement | null;
      if (target === this.modal || target === this.canvas) {
        sound.playClick();
        this.close();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (!this.active || this.elapsed < 0.35) return;
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') {
        e.preventDefault();
        sound.playClick();
        this.close();
      }
    });

    window.addEventListener('resize', () => {
      if (this.active) this.resize();
    });
  }

  public isOpen(): boolean {
    return this.active;
  }

  public show(payload: CelebrationPayload): void {
    this.payload = payload;
    this.active = true;
    this.elapsed = 0;
    this.fireworkTimer = 0.25;
    this.confettiTimer = 0;
    this.particles = [];
    this.transformed = !payload.beforeSprite;

    // Populate modal DOM
    const card = document.getElementById('celebration-card')!;
    const badge = document.getElementById('celebration-badge')!;
    const headline = document.getElementById('celebration-headline')!;
    const sub = document.getElementById('celebration-sub')!;
    const desc = document.getElementById('celebration-desc')!;
    const stage = document.getElementById('celebration-stage')!;
    const highlightsWrap = document.getElementById('celebration-highlights')!;

    card.classList.remove('theme-train', 'theme-station', 'theme-evolution');
    card.classList.add(
      payload.kind === 'station_luxury'
        ? 'theme-station'
        : payload.kind === 'navian_evolution'
          ? 'theme-evolution'
          : 'theme-train'
    );

    badge.textContent = payload.badgeText;
    headline.textContent = payload.headline;
    sub.textContent = payload.subheadline;
    desc.textContent = payload.description;

    highlightsWrap.innerHTML = '';
    for (const h of payload.highlights) {
      const pill = document.createElement('span');
      pill.className = 'celeb-highlight-pill';
      pill.textContent = h;
      highlightsWrap.appendChild(pill);
    }

    // Build visual reveal stage
    if (payload.beforeSprite) {
      stage.innerHTML = `
        <div class="celeb-aura"></div>
        <div class="celeb-flash" id="celeb-flash"></div>
        <div class="celeb-visual-wrap celeb-before-state" id="celeb-visual-wrap">
          <img class="celeb-main-img" id="celeb-main-img" src="${payload.beforeSprite}" alt="演出ビジュアル" style="${
            payload.beforeFilter ? `filter:${payload.beforeFilter}` : ''
          }" />
        </div>
        ${payload.kind === 'station_luxury' ? '<div class="celeb-crown" id="celeb-crown">👑</div>' : ''}
      `;
    } else {
      stage.innerHTML = this.buildAfterStageHtml(payload);
    }

    this.modal.classList.add('open');
    this.resize();

    // Initial celebratory burst
    this.spawnCenterBurst(46, payload.kind === 'station_luxury');
    if (payload.kind === 'station_luxury') {
      sound.playStationFanfare();
    } else if (payload.kind === 'navian_evolution') {
      sound.playEvolution();
    } else {
      sound.playTrainFanfare();
    }
  }

  private buildAfterStageHtml(payload: CelebrationPayload): string {
    const isTrain = payload.kind === 'train_upgrade' || payload.kind === 'train_model';
    const filterCss = payload.afterFilter ? `filter:${payload.afterFilter};` : '';
    let consistHtml = '';
    if (isTrain && payload.carSprite && payload.carCount && payload.carCount > 0) {
      const cars: string[] = [];
      for (let i = 0; i < payload.carCount; i++) {
        cars.push(
          `<img class="celeb-car-img" src="${payload.carSprite}" alt="客車" style="${filterCss}" />`
        );
      }
      consistHtml = `
        <div class="celeb-consist">
          ${cars.join('')}
          <img class="celeb-loco-img" src="${payload.afterSprite}" alt="列車" style="${filterCss}" />
        </div>
      `;
    } else {
      consistHtml = `<img class="celeb-main-img" src="${payload.afterSprite}" alt="演出ビジュアル" style="${filterCss}" />`;
    }

    return `
      <div class="celeb-aura"></div>
      <div class="celeb-flash active" id="celeb-flash"></div>
      <div class="celeb-visual-wrap celeb-reveal-bounce" id="celeb-visual-wrap">
        ${consistHtml}
      </div>
      ${payload.kind === 'station_luxury' ? '<div class="celeb-crown visible" id="celeb-crown">👑</div>' : ''}
    `;
  }

  public close(): void {
    if (!this.active) return;
    this.active = false;
    this.modal.classList.remove('open');
    const cb = this.payload?.onClose;
    this.payload = null;
    this.particles = [];
    cb?.();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public update(dt: number): void {
    if (!this.active || !this.payload) return;
    this.elapsed += dt;

    // Trigger before -> after transformation at 0.55s!
    if (!this.transformed && this.elapsed >= 0.55) {
      this.transformed = true;
      const stage = document.getElementById('celebration-stage');
      if (stage) {
        stage.innerHTML = this.buildAfterStageHtml(this.payload);
      }
      this.spawnCenterBurst(64, this.payload.kind === 'station_luxury');
      if (this.payload.fireworks) {
        this.spawnFirework(window.innerWidth * 0.24, window.innerHeight * 0.25);
        this.spawnFirework(window.innerWidth * 0.76, window.innerHeight * 0.28);
      }
    }

    // Continuous gentle confetti & sparkles
    this.confettiTimer -= dt;
    if (this.confettiTimer <= 0) {
      this.confettiTimer = 0.08;
      this.spawnFallingConfetti();
    }

    // Periodic fireworks for station luxury / area milestone
    if (this.payload.fireworks) {
      this.fireworkTimer -= dt;
      if (this.fireworkTimer <= 0) {
        this.fireworkTimer = 0.85 + Math.random() * 0.45;
        const fx = window.innerWidth * (0.14 + Math.random() * 0.72);
        const fy = window.innerHeight * (0.12 + Math.random() * 0.36);
        this.spawnFirework(fx, fy);
      }
    }

    // Step particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      if (p.shape === 'confetti') {
        p.vy += 150 * dt;
        p.vx *= 0.99;
      } else if (p.shape === 'spark') {
        p.vy += 120 * dt;
        p.vx *= 0.96;
      } else if (p.shape === 'orb') {
        p.vy -= 18 * dt;
      }

      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }

  public render(): void {
    if (!this.active || !this.payload) return;
    const ctx = this.ctx;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // 1. Rotating sunburst golden light rays behind the card
    const cx = w / 2;
    const cy = h * 0.46;
    const maxR = Math.hypot(w, h) * 0.75;
    const rayCount = 16;
    const baseAngle = this.elapsed * 0.35;
    const isStation = this.payload.kind === 'station_luxury';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(baseAngle);
    for (let i = 0; i < rayCount; i++) {
      const a0 = (Math.PI * 2 * i) / rayCount;
      const a1 = a0 + Math.PI / rayCount;
      const grad = ctx.createRadialGradient(0, 0, 20, 0, 0, maxR);
      if (isStation) {
        grad.addColorStop(0, 'rgba(255, 232, 128, 0.42)');
        grad.addColorStop(0.55, 'rgba(255, 198, 72, 0.16)');
        grad.addColorStop(1, 'rgba(255, 180, 50, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 240, 150, 0.38)');
        grad.addColorStop(0.55, 'rgba(110, 215, 255, 0.14)');
        grad.addColorStop(1, 'rgba(110, 215, 255, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Render particles
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;

      if (p.shape === 'confetti') {
        const flip = Math.cos(p.life * 10 + p.rot);
        ctx.fillRect(-p.size / 2, (-p.size * 0.55 * flip) / 2, p.size, Math.max(2, Math.abs(p.size * 0.55 * flip)));
      } else if (p.shape === 'star') {
        this.drawFourPointStar(ctx, p.size);
      } else if (p.shape === 'orb') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Firework spark streak
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawFourPointStar(ctx: CanvasRenderingContext2D, r: number): void {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.35;
      const a = (Math.PI * i) / 4;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  private spawnCenterBurst(count: number, goldenBias: boolean): void {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.44;
    const palette = goldenBias ? GOLD_COLORS : CONFETTI_COLORS;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 110 + Math.random() * 260;
      const isStar = i % 3 === 0;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.9,
        size: isStar ? 7 + Math.random() * 7 : 6 + Math.random() * 6,
        color: palette[i % palette.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        shape: isStar ? 'star' : 'confetti',
      });
    }
  }

  private spawnFallingConfetti(): void {
    const w = window.innerWidth;
    const isStation = this.payload?.kind === 'station_luxury';
    const palette = isStation ? GOLD_COLORS : CONFETTI_COLORS;
    for (let i = 0; i < 2; i++) {
      const isStar = Math.random() < 0.32;
      this.particles.push({
        x: Math.random() * w,
        y: -12,
        vx: (Math.random() - 0.5) * 45,
        vy: 55 + Math.random() * 75,
        life: 0,
        maxLife: 2.6 + Math.random() * 1.4,
        size: isStar ? 6 + Math.random() * 5 : 6 + Math.random() * 5,
        color: palette[Math.floor(Math.random() * palette.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 7,
        shape: isStar ? 'star' : 'confetti',
      });
    }
  }

  private spawnFirework(x: number, y: number): void {
    const color = GOLD_COLORS[Math.floor(Math.random() * GOLD_COLORS.length)];
    const count = 26;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
      const spd = 75 + Math.random() * 135;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.8 + Math.random() * 0.55,
        size: i % 4 === 0 ? 6 : 3.5,
        color: i % 3 === 0 ? '#ffffff' : color,
        rot: Math.random() * Math.PI,
        vrot: 4,
        shape: i % 4 === 0 ? 'star' : 'spark',
      });
    }
  }
}
