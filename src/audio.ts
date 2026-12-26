class SoundManager {
  private ctx: AudioContext | null = null;
  private bgm: HTMLAudioElement | null = null;
  private muted = false;
  private unlocked = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.bgm) {
      this.bgm.muted = muted;
      if (!muted && this.unlocked && this.bgm.paused) {
        void this.bgm.play().catch(() => {});
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      if (this.bgm && !this.muted && this.bgm.paused) {
        void this.bgm.play().catch(() => {});
      }
      return;
    }
    this.unlocked = true;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    } catch {
      this.ctx = null;
    }

    try {
      this.bgm = new Audio('assets/audio/bgm_adventure.mp3');
      this.bgm.loop = true;
      this.bgm.volume = 0.28;
      this.bgm.muted = this.muted;
      if (!this.muted) {
        void this.bgm.play().catch(() => {});
      }
    } catch {
      this.bgm = null;
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    delay = 0,
    endFreq?: number
  ): void {
    if (this.muted || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.tone(540, 0.07, 'triangle', 0.1, 0, 680);
  }

  public playSlide(): void {
    this.tone(240, 0.08, 'triangle', 0.14, 0, 380);
    this.tone(480, 0.05, 'sine', 0.08, 0.03, 520);
  }

  public playWhistle(): void {
    // Warm two-chord steam train whistle ("Pooo-pooo!")
    this.tone(587.33, 0.24, 'triangle', 0.13, 0);
    this.tone(739.99, 0.24, 'sine', 0.09, 0);
    this.tone(587.33, 0.38, 'triangle', 0.14, 0.28);
    this.tone(880.0, 0.38, 'sine', 0.09, 0.28);
  }

  public playChug(): void {
    this.tone(130, 0.06, 'sawtooth', 0.04, 0, 85);
  }

  public playStationBell(): void {
    // Cheerful Japanese railway station arrival chime (sparkling glockenspiel arpeggio)
    this.tone(783.99, 0.14, 'sine', 0.13, 0);      // G5
    this.tone(1046.5, 0.15, 'sine', 0.14, 0.09);   // C6
    this.tone(1318.5, 0.16, 'sine', 0.14, 0.18);   // E6
    this.tone(1567.98, 0.28, 'sine', 0.15, 0.27);  // G6
    this.tone(2093.0, 0.24, 'triangle', 0.07, 0.31); // C7 shimmer
  }

  public playCorrect(): void {
    this.tone(523.25, 0.12, 'triangle', 0.15, 0);
    this.tone(659.25, 0.12, 'triangle', 0.15, 0.1);
    this.tone(783.99, 0.14, 'triangle', 0.16, 0.2);
    this.tone(1046.5, 0.28, 'sine', 0.16, 0.3);
  }

  public playWrong(): void {
    this.tone(320, 0.14, 'sine', 0.12, 0, 260);
    this.tone(240, 0.2, 'sine', 0.11, 0.12, 210);
  }

  public playCoin(): void {
    this.tone(987.77, 0.08, 'sine', 0.12, 0);
    this.tone(1318.5, 0.16, 'sine', 0.13, 0.07);
  }

  public playUpgrade(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.tone(n, 0.18, 'triangle', 0.14, i * 0.08);
    });
  }

  public playEvolution(): void {
    // Rising sparkle arpeggio into a bright reveal chord (muted setting respected in tone())
    const notes = [659.25, 783.99, 987.77, 1174.66, 1318.5, 1567.98];
    notes.forEach((n, i) => {
      this.tone(n, 0.16, 'sine', 0.13, i * 0.09);
    });
    this.tone(1046.5, 0.5, 'triangle', 0.16, 0.58);
    this.tone(1567.98, 0.42, 'sine', 0.11, 0.58);
    this.tone(2093.0, 0.34, 'sine', 0.08, 0.72);
  }

  public playGearRotate(): void {
    // Crisp clockwork brass gear click-whir
    this.tone(420, 0.05, 'square', 0.07, 0, 560);
    this.tone(760, 0.07, 'triangle', 0.11, 0.04, 620);
    this.tone(1120, 0.05, 'sine', 0.07, 0.08, 1280);
  }

  public playTrainFanfare(): void {
    // Triumphant brass-like train upgrade fanfare + sparkling chimes
    const fanfare = [
      { f: 523.25, d: 0.14, t: 0.0, type: 'triangle' as OscillatorType, v: 0.16 },
      { f: 659.25, d: 0.14, t: 0.11, type: 'triangle' as OscillatorType, v: 0.16 },
      { f: 783.99, d: 0.14, t: 0.22, type: 'triangle' as OscillatorType, v: 0.17 },
      { f: 1046.5, d: 0.22, t: 0.34, type: 'triangle' as OscillatorType, v: 0.18 },
      { f: 783.99, d: 0.12, t: 0.54, type: 'triangle' as OscillatorType, v: 0.14 },
      { f: 1046.5, d: 0.45, t: 0.66, type: 'triangle' as OscillatorType, v: 0.18 },
      // Harmonic fifth & sparkle chimes
      { f: 1567.98, d: 0.35, t: 0.66, type: 'sine' as OscillatorType, v: 0.11 },
      { f: 2093.0, d: 0.22, t: 0.80, type: 'sine' as OscillatorType, v: 0.09 },
      { f: 2637.0, d: 0.28, t: 0.92, type: 'sine' as OscillatorType, v: 0.08 },
    ];
    fanfare.forEach((n) => this.tone(n.f, n.d, n.type, n.v, n.t));
  }

  public playStationFanfare(): void {
    // Grand station luxury bell chime + golden arpeggio + firework sparkle
    const notes = [
      { f: 587.33, d: 0.18, t: 0.0, type: 'sine' as OscillatorType, v: 0.15 },
      { f: 739.99, d: 0.18, t: 0.12, type: 'sine' as OscillatorType, v: 0.15 },
      { f: 880.0, d: 0.18, t: 0.24, type: 'sine' as OscillatorType, v: 0.16 },
      { f: 1174.66, d: 0.35, t: 0.36, type: 'triangle' as OscillatorType, v: 0.17 },
      { f: 880.0, d: 0.14, t: 0.58, type: 'triangle' as OscillatorType, v: 0.14 },
      { f: 1174.66, d: 0.52, t: 0.72, type: 'triangle' as OscillatorType, v: 0.18 },
      { f: 1479.98, d: 0.45, t: 0.72, type: 'sine' as OscillatorType, v: 0.12 },
      // Shimmering golden bells
      { f: 1760.0, d: 0.25, t: 0.88, type: 'sine' as OscillatorType, v: 0.09 },
      { f: 2349.32, d: 0.32, t: 1.0, type: 'sine' as OscillatorType, v: 0.08 },
    ];
    notes.forEach((n) => this.tone(n.f, n.d, n.type, n.v, n.t));
  }

  public playClear(): void {
    const melody = [
      { f: 523.25, d: 0.13, t: 0 },
      { f: 659.25, d: 0.13, t: 0.12 },
      { f: 783.99, d: 0.13, t: 0.24 },
      { f: 1046.5, d: 0.24, t: 0.36 },
      { f: 783.99, d: 0.12, t: 0.56 },
      { f: 1046.5, d: 0.42, t: 0.68 },
    ];
    melody.forEach((m) => this.tone(m.f, m.d, 'triangle', 0.15, m.t));
  }

  public playCountdownTick(secsLeft: number): void {
    // Urgent rising clock tick in the final 5 seconds
    const urgent = secsLeft <= 3;
    const baseFreq = urgent ? 980 + (4 - secsLeft) * 120 : 760;
    this.tone(baseFreq, 0.06, 'square', urgent ? 0.11 : 0.08, 0, baseFreq * 0.85);
    this.tone(baseFreq * 1.5, 0.04, 'sine', 0.07, 0.03);
  }

  public playDerail(): void {
    // Dramatic emergency brake screech + warning horn
    this.tone(620, 0.18, 'sawtooth', 0.11, 0, 210);
    this.tone(190, 0.28, 'sawtooth', 0.13, 0.1, 75);
    this.tone(440, 0.12, 'square', 0.09, 0.04, 330);
  }

  public playSwitchActivate(): void {
    // Exciting bridge extension / signal unlock chime
    this.tone(440, 0.09, 'triangle', 0.13, 0, 587.33);
    this.tone(659.25, 0.12, 'triangle', 0.14, 0.07, 880);
    this.tone(1174.66, 0.18, 'sine', 0.12, 0.14);
  }

  public playSignalStop(): void {
    // Crisp, pleasant two-tone railway signal chime when pausing at a signal stop
    this.tone(880.0, 0.14, 'sine', 0.13, 0);       // A5
    this.tone(659.25, 0.18, 'sine', 0.12, 0.12);   // E5
    this.tone(1046.5, 0.24, 'sine', 0.11, 0.24);   // C6
  }

  public playResumeWhistle(): void {
    // Cheerful two-blast steam/express train whistle ("ポッ・ポー！") with rich harmonics
    // First short blast ("ポッ")
    this.tone(587.33, 0.14, 'triangle', 0.15, 0, 622.25);     // D5 -> D#5 scoop
    this.tone(739.99, 0.14, 'sine', 0.11, 0, 783.99);         // F#5 -> G5
    this.tone(1174.66, 0.12, 'sine', 0.07, 0.01, 1244.51);    // airy harmonic
    // Second bright sustained blast ("ポー！")
    this.tone(659.25, 0.34, 'triangle', 0.16, 0.18, 698.46);  // E5 -> F5 warmth
    this.tone(880.0, 0.34, 'sine', 0.12, 0.18, 932.33);       // A5 harmony
    this.tone(1046.5, 0.32, 'sine', 0.09, 0.19);              // C6 bright overtone
    this.tone(1318.5, 0.24, 'triangle', 0.06, 0.22);          // E6 sparkle
  }

  public playBranchToggle(): void {
    // Crisp railway point-switch clack + bright chime
    this.tone(280, 0.05, 'square', 0.09, 0, 460);
    this.tone(660, 0.08, 'triangle', 0.13, 0.03, 880);
    this.tone(1174.66, 0.09, 'sine', 0.09, 0.07);
  }

  public playSpecialEvent(): void {
    // Festive sparkling chime arpeggio for Special Event stops & modals
    const notes = [659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0];
    notes.forEach((f, i) => {
      this.tone(f, 0.18, i % 2 === 0 ? 'triangle' : 'sine', 0.13, i * 0.065);
    });
  }

  public playRouletteTick(pitchStep = 0): void {
    const freq = 520 + (pitchStep % 6) * 75;
    this.tone(freq, 0.045, 'triangle', 0.1, 0, freq * 1.12);
  }
}

export const sound = new SoundManager();
