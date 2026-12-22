import {
  DailyNeeds,
  NpcDefinition,
  NpcRuntimeState,
  RoutineCompletion,
  ScenarioDefinition,
  ScheduleEntry,
} from '../types/game';

export function createInitialNeeds(): DailyNeeds {
  return {
    energy: 86,
    hunger: 78,
    hygiene: 88,
    fun: 72,
    stress: 22,
    social: 62,
  };
}

export function createFreshRoutine(): RoutineCompletion {
  return {
    wokeUp: true,
    showered: false,
    brushedTeeth: false,
    dressed: true,
    ateBreakfast: false,
    attendedCore: false,
    studiedOrTrained: false,
    exercised: false,
    socialized: false,
  };
}

export function decayNeeds(needs: DailyNeeds, deltaHours: number): DailyNeeds {
  return {
    energy: clamp(needs.energy - deltaHours * 3.1, 0, 100),
    hunger: clamp(needs.hunger - deltaHours * 4.2, 0, 100),
    hygiene: clamp(needs.hygiene - deltaHours * 2.1, 0, 100),
    fun: clamp(needs.fun - deltaHours * 2.4, 0, 100),
    stress: clamp(needs.stress + deltaHours * 1.2, 0, 100),
    social: clamp(needs.social - deltaHours * 2.0, 0, 100),
  };
}

export function resolveScheduleEntry(
  npc: NpcDefinition,
  hour: number,
  isWeekend: boolean,
): ScheduleEntry {
  const candidates = npc.schedule.filter((s) =>
    isWeekend ? s.weekend !== false : s.weekend !== true,
  );
  const pool = candidates.length > 0 ? candidates : npc.schedule;
  const active = pool.find((s) => {
    if (s.startHour <= s.endHour) return hour >= s.startHour && hour < s.endHour;
    return hour >= s.startHour || hour < s.endHour;
  });
  return active ?? pool[0] ?? {
    startHour: 0,
    endHour: 24,
    locationId: 'park',
    activity: 'Relaxing outdoors',
  };
}

export function resolveAllNpcLocations(
  scenario: ScenarioDefinition,
  hour: number,
  isWeekend: boolean,
  currentStates: Record<string, NpcRuntimeState>,
): { npcStates: Record<string, NpcRuntimeState>; socialPairs: Array<[string, string, string]> } {
  const next: Record<string, NpcRuntimeState> = {};
  const byLocation: Record<string, string[]> = {};

  for (let i = 0; i < scenario.npcs.length; i++) {
    const npc = scenario.npcs[i];
    const entry = resolveScheduleEntry(npc, hour, isWeekend);
    const loc =
      scenario.locations.find((l) => l.id === entry.locationId) ?? scenario.locations[0];
    const angle = (i * 1.65) % (Math.PI * 2);
    const dist = 2.1 + (i % 3) * 0.9;
    const offsetX = entry.spotOffset?.x ?? Math.cos(angle) * dist;
    const offsetZ = entry.spotOffset?.z ?? Math.sin(angle) * dist;
    const target = { x: loc.position.x + offsetX, z: loc.position.z + offsetZ };
    const existing = currentStates[npc.id];

    next[npc.id] = {
      id: npc.id,
      mood: existing?.mood ?? 'neutral',
      currentLocationId: loc.id,
      currentActivity: entry.activity,
      lastSpokenLine: existing?.lastSpokenLine ?? '',
      position: existing ? { ...existing.position } : { ...target },
      targetPosition: target,
      interactingWithNpcId: undefined,
    };

    if (!byLocation[loc.id]) byLocation[loc.id] = [];
    byLocation[loc.id].push(npc.id);
  }

  // Detect autonomous NPC-to-NPC social interactions when two+ NPCs share a location
  const socialPairs: Array<[string, string, string]> = [];
  for (const [locId, npcIds] of Object.entries(byLocation)) {
    if (npcIds.length >= 2) {
      const a = npcIds[0];
      const b = npcIds[1];
      next[a].interactingWithNpcId = b;
      next[b].interactingWithNpcId = a;
      socialPairs.push([a, b, locId]);
    }
  }

  return { npcStates: next, socialPairs };
}

export function getRoutineScore(r: RoutineCompletion): number {
  const vals = [
    r.showered,
    r.brushedTeeth,
    r.ateBreakfast,
    r.attendedCore,
    r.studiedOrTrained,
    r.exercised,
    r.socialized,
  ];
  return Math.round((vals.filter(Boolean).length / vals.length) * 100);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v * 10) / 10));
}
