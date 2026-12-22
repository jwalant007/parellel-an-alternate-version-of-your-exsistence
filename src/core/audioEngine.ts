// Procedural Web Audio engine — requires zero external asset downloads
class LifeverseAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private rainGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private initialized = false;

  unlock() {
    if (this.initialized || typeof window === 'undefined') return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.initialized = true;
      this.startAmbientBeds();
    } catch {
      // Ignore audio block
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(muted ? 0 : 0.025, this.ctx.currentTime, 0.25);
    }
    if (this.rainGain && this.ctx && muted) {
      this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  private startAmbientBeds() {
    if (!this.ctx) return;
    // Soft warm drone pad
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 110;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = this.muted ? 0 : 0.02;
    osc.connect(filter);
    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.ctx.destination);
    osc.start();

    // Soft filtered noise buffer for rain ambience
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const out = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) out[i] = Math.random() * 2 - 1;
    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 900;
    rainFilter.Q.value = 0.6;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    whiteNoise.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.ctx.destination);
    whiteNoise.start();
  }

  setWeatherAmbience(weather: string) {
    if (!this.ctx || !this.rainGain) return;
    const target = !this.muted && weather === 'Rain' ? 0.045 : !this.muted && weather === 'Windy' ? 0.018 : 0;
    this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  }

  playFootstep(running = false) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(running ? 115 : 88, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.08);
    gain.gain.setValueAtTime(running ? 0.055 : 0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playTone(freq: number, duration = 0.14, volume = 0.06, type: OscillatorType = 'sine') {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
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

  playShutter() {
    this.playTone(1200, 0.04, 0.05, 'square');
    setTimeout(() => this.playTone(220, 0.06, 0.04, 'triangle'), 35);
  }
}

export const audioEngine = new LifeverseAudio();
