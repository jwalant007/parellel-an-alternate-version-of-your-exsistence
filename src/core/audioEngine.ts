// Procedural Web Audio engine with spatial occlusion, surface footsteps, weather & physics foley
export type SurfaceMaterial = 'grass' | 'asphalt' | 'concrete' | 'wood' | 'turf';

class LifeverseAudio {
  private ctx: AudioContext | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private muted = false;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private initialized = false;
  private indoor = false;

  unlock() {
    if (this.initialized || typeof window === 'undefined') return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterFilter = this.ctx.createBiquadFilter();
      this.masterFilter.type = 'lowpass';
      this.masterFilter.frequency.value = 14000;
      this.masterFilter.connect(this.ctx.destination);
      this.initialized = true;
      this.startAmbientBeds();
    } catch {
      // Ignore audio block
    }
  }

  private outputNode(): AudioNode | null {
    return this.masterFilter ?? this.ctx?.destination ?? null;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(muted ? 0 : 0.02, this.ctx.currentTime, 0.25);
    }
    if (this.rainGain && this.ctx && muted) {
      this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
    }
    if (this.windGain && this.ctx && muted) {
      this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setIndoorOcclusion(isIndoor: boolean) {
    if (this.indoor === isIndoor || !this.ctx || !this.masterFilter) return;
    this.indoor = isIndoor;
    const cutoff = isIndoor ? 1850 : 14000;
    this.masterFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.28);
  }

  private startAmbientBeds() {
    if (!this.ctx) return;
    const outNode = this.outputNode();
    if (!outNode) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 110;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = this.muted ? 0 : 0.018;
    osc.connect(filter);
    filter.connect(this.ambientGain);
    this.ambientGain.connect(outNode);
    osc.start();

    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const out = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) out[i] = Math.random() * 2 - 1;

    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 980;
    rainFilter.Q.value = 0.55;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(outNode);
    rainSrc.start();

    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 340;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(outNode);
    windSrc.start();
  }

  setWeatherAmbience(weather: string) {
    if (!this.ctx || !this.rainGain || !this.windGain) return;
    if (this.muted) {
      this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      return;
    }
    const rainTarget =
      weather === 'Thunderstorm' ? 0.085 :
      weather === 'HeavyRain' ? 0.072 :
      weather === 'Rain' ? 0.045 : 0;
    const windTarget =
      weather === 'Thunderstorm' ? 0.05 :
      weather === 'Windy' || weather === 'HeavyRain' ? 0.036 :
      weather === 'Fog' || weather === 'Snow' ? 0.015 : 0;
    this.rainGain.gain.setTargetAtTime(rainTarget, this.ctx.currentTime, 0.45);
    this.windGain.gain.setTargetAtTime(windTarget, this.ctx.currentTime, 0.55);
  }

  playFootstep(running = false, surface: SurfaceMaterial = 'grass') {
    if (this.muted || !this.ctx) return;
    const outNode = this.outputNode();
    if (!outNode) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const spec: Record<SurfaceMaterial, { f0: number; f1: number; type: OscillatorType; vol: number }> = {
      wood: { f0: 155, f1: 58, type: 'triangle', vol: 0.045 },
      asphalt: { f0: 112, f1: 42, type: 'square', vol: 0.022 },
      concrete: { f0: 138, f1: 52, type: 'triangle', vol: 0.032 },
      turf: { f0: 76, f1: 32, type: 'sine', vol: 0.032 },
      grass: { f0: 88, f1: 36, type: 'sine', vol: 0.028 },
    };
    const s = spec[surface];
    osc.type = s.type;
    osc.frequency.setValueAtTime(running ? s.f0 * 1.18 : s.f0, now);
    osc.frequency.exponentialRampToValueAtTime(s.f1, now + 0.075);
    gain.gain.setValueAtTime(running ? s.vol * 1.45 : s.vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(outNode);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playImpact(material: string, speed: number) {
    if (this.muted || !this.ctx) return;
    const outNode = this.outputNode();
    if (!outNode) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.09, 0.015 + speed * 0.011);
    const freqMap: Record<string, number> = {
      rubber: 95,
      wood: 220,
      paper: 140,
      ceramic: 620,
      glass: 1420,
    };
    const freq = freqMap[material] ?? 180;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = material === 'glass' || material === 'ceramic' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.11);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(outNode);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playGlassShatter() {
    if (this.muted || !this.ctx) return;
    const freqs = [1800, 2400, 3100, 1450, 2750];
    freqs.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.09, 0.035, 'triangle'), idx * 22);
    });
  }

  playThunder() {
    if (this.muted || !this.ctx) return;
    const outNode = this.outputNode();
    if (!outNode) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(64, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 1.8);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 140;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(outNode);
    osc.start(now);
    osc.stop(now + 2.3);
  }

  playTone(freq: number, duration = 0.14, volume = 0.06, type: OscillatorType = 'sine') {
    if (this.muted || !this.ctx) return;
    const outNode = this.outputNode();
    if (!outNode) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(outNode);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playNotification() {
    this.playTone(587.33, 0.12, 0.055, 'sine');
    setTimeout(() => this.playTone(880, 0.22, 0.05, 'sine'), 85);
  }

  playButterflyChime() {
    this.playTone(392, 0.22, 0.05, 'triangle');
    setTimeout(() => this.playTone(523.25, 0.24, 0.05, 'triangle'), 120);
    setTimeout(() => this.playTone(659.25, 0.35, 0.045, 'sine'), 240);
  }

  playRomanceChime() {
    this.playTone(440, 0.24, 0.045, 'sine');
    setTimeout(() => this.playTone(554.37, 0.28, 0.045, 'sine'), 140);
    setTimeout(() => this.playTone(659.25, 0.42, 0.04, 'sine'), 280);
  }

  playInteract() {
    this.playTone(310, 0.08, 0.04, 'triangle');
  }

  playDoorCreak() {
    this.playTone(190, 0.18, 0.032, 'triangle');
    setTimeout(() => this.playTone(145, 0.16, 0.024, 'sine'), 70);
  }

  playShutter() {
    this.playTone(1200, 0.04, 0.05, 'square');
    setTimeout(() => this.playTone(220, 0.06, 0.04, 'triangle'), 35);
  }
}

export const audioEngine = new LifeverseAudio();
