export type FabricType = 'cotton' | 'denim' | 'wool' | 'leather' | 'polyester';

export interface FabricPhysicsProfile {
  id: FabricType;
  label: string;
  massKgPerM2: number;
  stiffness: number;     // 0..1 (higher = bends less)
  damping: number;       // 0..1 (higher = settles faster)
  windResponse: number;  // multiplier on curtain / cloth / hair sway
  roughnessDry: number;
  roughnessWet: number;
  sheen: number;
}

export const FABRIC_PROFILES: Record<FabricType, FabricPhysicsProfile> = {
  cotton: {
    id: 'cotton',
    label: 'Cotton',
    massKgPerM2: 0.2,
    stiffness: 0.55,
    damping: 0.35,
    windResponse: 1.0,
    roughnessDry: 0.88,
    roughnessWet: 0.48,
    sheen: 0.15,
  },
  denim: {
    id: 'denim',
    label: 'Denim',
    massKgPerM2: 0.42,
    stiffness: 0.82,
    damping: 0.42,
    windResponse: 0.45,
    roughnessDry: 0.92,
    roughnessWet: 0.56,
    sheen: 0.1,
  },
  wool: {
    id: 'wool',
    label: 'Wool',
    massKgPerM2: 0.36,
    stiffness: 0.48,
    damping: 0.52,
    windResponse: 0.65,
    roughnessDry: 0.96,
    roughnessWet: 0.62,
    sheen: 0.22,
  },
  leather: {
    id: 'leather',
    label: 'Leather',
    massKgPerM2: 0.58,
    stiffness: 0.9,
    damping: 0.38,
    windResponse: 0.22,
    roughnessDry: 0.42,
    roughnessWet: 0.18,
    sheen: 0.35,
  },
  polyester: {
    id: 'polyester',
    label: 'Polyester',
    massKgPerM2: 0.14,
    stiffness: 0.38,
    damping: 0.22,
    windResponse: 1.35,
    roughnessDry: 0.64,
    roughnessWet: 0.28,
    sheen: 0.4,
  },
};

export function computeClothSway(
  fabric: FabricType,
  windSpeed: number,
  elapsed: number,
  phase = 0,
): number {
  const p = FABRIC_PROFILES[fabric];
  const amp = Math.min(0.45, windSpeed * 0.032 * p.windResponse * (1.15 - p.stiffness * 0.6));
  const freq = 1.6 + (1.0 - p.damping) * 2.4;
  return Math.sin(elapsed * freq + phase) * amp;
}
