import * as THREE from 'three';

/**
 * Generates real-time procedural Image-Based Lighting (PMREM) environment maps
 * so glass, puddles, wet asphalt, cars, and metals reflect authentic sky/horizon tones.
 */
export class EnvironmentIBL {
  private pmrem: THREE.PMREMGenerator;
  private currentRT: THREE.WebGLRenderTarget | null = null;
  private lastBucket = '';

  constructor(renderer: THREE.WebGLRenderer) {
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
  }

  update(scene: THREE.Scene, hour: number, weather: string, enabled: boolean) {
    if (!enabled) {
      if (scene.environment) scene.environment = null;
      this.lastBucket = 'off';
      return;
    }

    const period =
      weather === 'Thunderstorm' ? 'storm' :
      weather === 'Rain' || weather === 'HeavyRain' || weather === 'Cloudy' ? 'overcast' :
      weather === 'Fog' ? 'fog' :
      hour < 6 || hour >= 20.5 ? 'night' :
      (hour >= 6 && hour < 8.5) || (hour >= 17.5 && hour < 20.5) || weather === 'GoldenHour' ? 'golden' :
      'day';

    if (period === this.lastBucket) return;
    this.lastBucket = period;

    const palette: Record<string, [string, string, string]> = {
      day: ['#3882d6', '#cfe8ff', '#4b6346'],
      golden: ['#2b3467', '#f59e52', '#523c2a'],
      night: ['#050b18', '#162440', '#0a0f18'],
      overcast: ['#475569', '#94a3b8', '#334155'],
      fog: ['#94a3b8', '#e2e8f0', '#64748b'],
      storm: ['#0f172a', '#334155', '#18202c'],
    };
    const [top, mid, bottom] = palette[period];

    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, top);
    grad.addColorStop(0.48, mid);
    grad.addColorStop(0.55, mid);
    grad.addColorStop(1.0, bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Sun / moon glow hotspot for crisp specular reflection highlights
    if (period === 'day' || period === 'golden' || period === 'night') {
      const gx = period === 'golden' ? 360 : 256;
      const gy = period === 'golden' ? 112 : 58;
      const rg = ctx.createRadialGradient(gx, gy, 2, gx, gy, 56);
      rg.addColorStop(0, period === 'night' ? 'rgba(200,225,255,0.9)' : 'rgba(255,250,225,1.0)');
      rg.addColorStop(0.3, period === 'golden' ? 'rgba(255,180,90,0.65)' : 'rgba(255,245,210,0.45)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, 512, 256);
    }

    const eqTex = new THREE.CanvasTexture(c);
    eqTex.mapping = THREE.EquirectangularReflectionMapping;
    eqTex.colorSpace = THREE.SRGBColorSpace;

    const nextRT = this.pmrem.fromEquirectangular(eqTex);
    eqTex.dispose();
    if (this.currentRT) this.currentRT.dispose();
    this.currentRT = nextRT;
    scene.environment = nextRT.texture;
  }

  dispose() {
    if (this.currentRT) this.currentRT.dispose();
    this.pmrem.dispose();
  }
}
