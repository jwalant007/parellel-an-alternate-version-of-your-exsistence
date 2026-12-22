import { GameState, SaveEnvelope, SaveSlotMeta } from '../types/game';

const STORAGE_PREFIX = 'lifeverse2_save_';
const AUTOSAVE_SLOT = 'autosave';
const SLOT_IDS = ['autosave', 'slot_1', 'slot_2', 'slot_3'];

export function listSaveSlots(): SaveSlotMeta[] {
  if (typeof localStorage === 'undefined') return [];
  const results: SaveSlotMeta[] = [];
  for (const slotId of SLOT_IDS) {
    const raw = localStorage.getItem(STORAGE_PREFIX + slotId);
    if (!raw) continue;
    try {
      const env = JSON.parse(raw) as SaveEnvelope;
      if (!env?.state || !env?.scenarioId) continue;
      results.push({
        slotId: env.slotId,
        label: env.label || slotId,
        scenarioId: env.scenarioId,
        scenarioTitle: env.scenarioTitle || env.scenarioId,
        playerName: env.playerName || 'Player',
        day: env.day ?? env.state.clock.day,
        season: env.state.clock.season,
        savedAt: env.savedAt,
      });
    } catch {
      // ignore corrupted slot
    }
  }
  return results;
}

export function saveGameToSlot(
  state: GameState,
  slotId: string,
  scenarioTitle: string,
  label?: string,
): SaveEnvelope {
  const envelope: SaveEnvelope = {
    version: '2.0.0',
    slotId,
    label: label ?? (slotId === AUTOSAVE_SLOT ? 'Autosave' : `Save Slot ${slotId.replace('slot_', '')}`),
    savedAt: new Date().toISOString(),
    scenarioId: state.scenarioId,
    scenarioTitle,
    day: state.clock.day,
    playerName: state.player.name,
    state,
  };
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_PREFIX + slotId, JSON.stringify(envelope));
    } catch {
      // Storage quota fallback: strip large camera photo dataUrls if needed
      const trimmed: SaveEnvelope = {
        ...envelope,
        state: {
          ...state,
          photos: state.photos.slice(0, 4),
        },
      };
      localStorage.setItem(STORAGE_PREFIX + slotId, JSON.stringify(trimmed));
    }
  }
  return envelope;
}

export function autosaveGame(state: GameState, scenarioTitle: string): SaveEnvelope {
  return saveGameToSlot(state, AUTOSAVE_SLOT, scenarioTitle, 'Autosave');
}

export function loadGameFromSlot(slotId: string): SaveEnvelope | null {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem(STORAGE_PREFIX + slotId);
  if (!raw) return null;
  try {
    const env = JSON.parse(raw) as SaveEnvelope;
    return env?.state ? env : null;
  } catch {
    return null;
  }
}

export function deleteSaveSlot(slotId: string): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(STORAGE_PREFIX + slotId);
}

export function exportSaveJson(state: GameState, scenarioTitle: string): string {
  const env: SaveEnvelope = {
    version: '2.0.0',
    slotId: 'export',
    label: `${scenarioTitle} — Day ${state.clock.day}`,
    savedAt: new Date().toISOString(),
    scenarioId: state.scenarioId,
    scenarioTitle,
    day: state.clock.day,
    playerName: state.player.name,
    state,
  };
  return JSON.stringify(env, null, 2);
}

export function importSaveJson(raw: string): SaveEnvelope | null {
  try {
    const env = JSON.parse(raw) as SaveEnvelope;
    if (!env?.state?.clock || !env?.state?.stats || !env?.scenarioId) return null;
    return env;
  } catch {
    return null;
  }
}
