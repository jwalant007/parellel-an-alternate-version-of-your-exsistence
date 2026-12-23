export type GraphicsPresetId = 'low' | 'medium' | 'high' | 'ultra' | 'cinematic';

export interface GraphicsPreset {
  id: GraphicsPresetId;
  label: string;
  description: string;
  pixelRatioCap: number;
  shadowMapSize: number;
  enableShadows: boolean;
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
    description: 'Best battery & FPS on older phones and laptops.',
    pixelRatioCap: 1.0,
    shadowMapSize: 512,
    enableShadows: false,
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
    description: 'Balanced crispness and smooth frame rate.',
    pixelRatioCap: 1.25,
    shadowMapSize: 1024,
    enableShadows: true,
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
    description: 'Detailed shadows, puddles, full weather & lighting.',
    pixelRatioCap: 1.75,
    shadowMapSize: 2048,
    enableShadows: true,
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
    description: 'Sharp 2K+ shadows, rich atmospheric depth, dense particles.',
    pixelRatioCap: 2.0,
    shadowMapSize: 2048,
    enableShadows: true,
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
    description: '4K soft shadows, filmic framing & maximum realism.',
    pixelRatioCap: 2.0,
    shadowMapSize: 4096,
    enableShadows: true,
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
