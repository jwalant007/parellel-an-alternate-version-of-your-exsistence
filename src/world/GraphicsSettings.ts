export type GraphicsPresetId = 'low' | 'medium' | 'high' | 'ultra' | 'cinematic';

export interface GraphicsOptions {
  preset: GraphicsPresetId;
  enableIBLReflections: boolean;   // PMREM sky/sun reflections (WebGL equivalent of GI/reflections)
  enableShadows: boolean;
  enablePuddles: boolean;
  enableWeatherEffects: boolean;
  enableClothAndHair: boolean;
  enableCinematicCamera: boolean;
  shadowMapSize: number;
  drawDistance: number;
  pixelRatioCap: number;
  weatherParticleCount: number;
}

export interface GraphicsPreset {
  id: GraphicsPresetId;
  label: string;
  description: string;
  pixelRatioCap: number;
  shadowMapSize: number;
  enableShadows: boolean;
  enableIBLReflections: boolean;
  enableClothAndHair: boolean;
  fogMultiplier: number;
  weatherParticleCount: number;
  enablePuddles: boolean;
  exposure: number;
  fovBase: number;
  maxPhysicsBodies: number;
  drawDistance: number;
}

export const GRAPHICS_PRESETS: Record<GraphicsPresetId, GraphicsPreset> = {
  low: {
    id: 'low',
    label: 'Low',
    description: 'Best battery & FPS on entry-level phones and laptops.',
    pixelRatioCap: 1.0,
    shadowMapSize: 512,
    enableShadows: false,
    enableIBLReflections: false,
    enableClothAndHair: false,
    fogMultiplier: 1.2,
    weatherParticleCount: 300,
    enablePuddles: false,
    exposure: 1.02,
    fovBase: 68,
    maxPhysicsBodies: 12,
    drawDistance: 150,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced visual quality and smooth frame rate.',
    pixelRatioCap: 1.25,
    shadowMapSize: 1024,
    enableShadows: true,
    enableIBLReflections: true,
    enableClothAndHair: true,
    fogMultiplier: 1.05,
    weatherParticleCount: 650,
    enablePuddles: true,
    exposure: 1.04,
    fovBase: 68,
    maxPhysicsBodies: 24,
    drawDistance: 190,
  },
  high: {
    id: 'high',
    label: 'High',
    description: 'IBL reflections, crisp shadows, puddles, full weather.',
    pixelRatioCap: 1.75,
    shadowMapSize: 2048,
    enableShadows: true,
    enableIBLReflections: true,
    enableClothAndHair: true,
    fogMultiplier: 0.95,
    weatherParticleCount: 950,
    enablePuddles: true,
    exposure: 1.08,
    fovBase: 68,
    maxPhysicsBodies: 40,
    drawDistance: 230,
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra',
    description: '2K shadows, full IBL reflections, rich atmosphere.',
    pixelRatioCap: 2.0,
    shadowMapSize: 2048,
    enableShadows: true,
    enableIBLReflections: true,
    enableClothAndHair: true,
    fogMultiplier: 0.85,
    weatherParticleCount: 1300,
    enablePuddles: true,
    exposure: 1.1,
    fovBase: 66,
    maxPhysicsBodies: 60,
    drawDistance: 260,
  },
  cinematic: {
    id: 'cinematic',
    label: 'Cinematic',
    description: '4K soft shadows, filmic framing & maximum WebGL realism.',
    pixelRatioCap: 2.0,
    shadowMapSize: 4096,
    enableShadows: true,
    enableIBLReflections: true,
    enableClothAndHair: true,
    fogMultiplier: 0.8,
    weatherParticleCount: 1500,
    enablePuddles: true,
    exposure: 1.12,
    fovBase: 62,
    maxPhysicsBodies: 80,
    drawDistance: 300,
  },
};

export const GRAPHICS_PRESET_ORDER: GraphicsPresetId[] = ['low', 'medium', 'high', 'ultra', 'cinematic'];

const STORAGE_KEY = 'parallel_graphics_preset_v1';
const OPTIONS_STORAGE_KEY = 'parallel_graphics_options_v1';

export function buildOptionsFromPreset(id: GraphicsPresetId): GraphicsOptions {
  const p = GRAPHICS_PRESETS[id];
  return {
    preset: id,
    enableIBLReflections: p.enableIBLReflections,
    enableShadows: p.enableShadows,
    enablePuddles: p.enablePuddles,
    enableWeatherEffects: true,
    enableClothAndHair: p.enableClothAndHair,
    enableCinematicCamera: true,
    shadowMapSize: p.shadowMapSize,
    drawDistance: p.drawDistance,
    pixelRatioCap: p.pixelRatioCap,
    weatherParticleCount: p.weatherParticleCount,
  };
}

export function detectRecommendedPreset(): GraphicsPresetId {
  if (typeof navigator === 'undefined') return 'high';
  const ua = navigator.userAgent || '';
  const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 4;

  if (isMobile) {
    return mem <= 4 || cores <= 4 ? 'low' : 'medium';
  }
  if (mem >= 8 && cores >= 8) return 'ultra';
  if (mem >= 4 && cores >= 4) return 'high';
  return 'medium';
}

export function loadSavedGraphicsPreset(): GraphicsPresetId {
  if (typeof localStorage === 'undefined') return detectRecommendedPreset();
  const saved = localStorage.getItem(STORAGE_KEY) as GraphicsPresetId | null;
  if (saved && saved in GRAPHICS_PRESETS) return saved;
  return detectRecommendedPreset();
}

export function saveGraphicsPreset(id: GraphicsPresetId): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, id);
}

export function loadSavedGraphicsOptions(): GraphicsOptions {
  const base = buildOptionsFromPreset(loadSavedGraphicsPreset());
  if (typeof localStorage === 'undefined') return base;
  try {
    const raw = localStorage.getItem(OPTIONS_STORAGE_KEY);
    if (!raw) return base;
    return { ...base, ...JSON.parse(raw) };
  } catch {
    return base;
  }
}

export function saveGraphicsOptions(opts: GraphicsOptions): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(OPTIONS_STORAGE_KEY, JSON.stringify(opts));
  localStorage.setItem(STORAGE_KEY, opts.preset);
}
