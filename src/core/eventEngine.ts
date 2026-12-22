import { GameState, ScenarioDefinition, UnexpectedEvent } from '../types/game';

export function rollUnexpectedEvent(
  state: GameState,
  scenario: ScenarioDefinition,
  force = false,
): UnexpectedEvent | null {
  const eligible = scenario.events.filter((ev) => {
    if (state.seenEventIds.includes(ev.id)) return false;
    if (state.clock.day < ev.minDay) return false;
    if (ev.requiresFlags && !ev.requiresFlags.every((f) => state.flags[f])) return false;
    if (ev.forbidsFlags && ev.forbidsFlags.some((f) => state.flags[f])) return false;
    return true;
  });

  if (eligible.length === 0) return null;

  if (!force) {
    // Deterministic daily pacing so events feel organic and surprising
    const chance = 0.45;
    const roll = Math.abs(Math.sin(state.clock.day * 37.17 + state.decisions.length * 19.3)) % 1;
    if (roll > chance) return null;
  }

  const pickIdx = (state.clock.day + state.decisions.length) % eligible.length;
  return eligible[pickIdx];
}

export function getEventCategoryLabel(category: UnexpectedEvent['category']): string {
  switch (category) {
    case 'social': return 'Social Event';
    case 'personal': return 'Personal Moment';
    case 'career': return 'Career Turning Point';
    case 'sports': return 'Sports Opportunity';
  }
}

export function getEventCategoryColor(category: UnexpectedEvent['category']): string {
  switch (category) {
    case 'social': return '#ec4899';
    case 'personal': return '#a78bfa';
    case 'career': return '#38bdf8';
    case 'sports': return '#22c55e';
  }
}
