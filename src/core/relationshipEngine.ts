import {
  CharacterAppearance,
  NpcDefinition,
  RelationshipStage,
  RelationshipState,
} from '../types/game';

export function computeCompatibility(player: CharacterAppearance, npc: NpcDefinition): number {
  const pTraits = new Set(player.personality.map((p) => p.toLowerCase()));
  const nTraits = npc.personality.map((p) => p.toLowerCase());
  const shared = nTraits.filter((t) => pTraits.has(t)).length;
  const base = 52 + shared * 12;
  // Mild deterministic variety based on name hash
  const hash = (npc.id.charCodeAt(0) + (player.name.charCodeAt(0) || 65)) % 17;
  return Math.max(30, Math.min(98, base + hash - 6));
}

export function createInitialRelationship(
  npc: NpcDefinition,
  player: CharacterAppearance,
): RelationshipState {
  const affinity = npc.startingAffinity;
  const trust = npc.startingTrust;
  const compatibility = computeCompatibility(player, npc);
  const state: RelationshipState = {
    npcId: npc.id,
    affinity,
    trust,
    romance: 0,
    compatibility,
    emotionalConnection: Math.round((Math.max(0, affinity) + trust) * 0.35),
    jealousy: 0,
    stage: deriveStage(affinity, trust, 0, false),
    met: affinity >= 15,
    lastInteractionDay: 0,
    datesCount: 0,
    argumentsCount: 0,
    giftsGiven: 0,
    unlockedInteractions: [],
  };
  state.unlockedInteractions = getUnlockedInteractions(state, npc.romanceable);
  return state;
}

export function deriveStage(
  affinity: number,
  trust: number,
  romance: number,
  wasPartnerOrDating: boolean,
): RelationshipStage {
  if (affinity <= -25) return 'rival';
  if (romance >= 75 && trust >= 65 && affinity >= 60) return 'partner';
  if (romance >= 45 && affinity >= 35) return 'dating';
  if (romance >= 20 && affinity >= 20) return 'crush';
  if (wasPartnerOrDating && romance < 15 && affinity < 20) return 'ex';
  if (affinity >= 65 && trust >= 55) return 'close_friend';
  if (affinity >= 30) return 'friend';
  if (affinity >= 8) return 'acquaintance';
  return 'stranger';
}

export function getUnlockedInteractions(rel: RelationshipState, romanceable: boolean): string[] {
  const list = ['talk', 'compliment', 'ask_day', 'joke'];
  if (rel.affinity >= 15) list.push('hang_out', 'gift');
  if (rel.affinity >= 30) list.push('deep_talk', 'walk_together', 'watch_movie');
  if (rel.trust >= 45) list.push('share_secret', 'promise');
  if (romanceable && rel.affinity >= 20) list.push('flirt');
  if (romanceable && rel.romance >= 20) list.push('hold_hands', 'date_invite');
  if (romanceable && rel.romance >= 35) list.push('hug');
  if (romanceable && rel.romance >= 55 && rel.trust >= 45) list.push('kiss');
  if (romanceable && rel.romance >= 70 && rel.trust >= 60) list.push('confess_love');
  if (rel.stage === 'dating' || rel.stage === 'partner') list.push('private_talk', 'reconcile', 'breakup');
  if (rel.affinity < 0 || rel.argumentsCount > 0) list.push('apologize');
  return list;
}

export interface RelationshipDelta {
  affinity?: number;
  trust?: number;
  romance?: number;
  jealousy?: number;
  emotionalConnection?: number;
  isDate?: boolean;
  isGift?: boolean;
  isArgument?: boolean;
  isBreakup?: boolean;
}

export function updateRelationship(
  rel: RelationshipState,
  delta: RelationshipDelta,
  day: number,
  romanceable: boolean,
): RelationshipState {
  const wasDating = rel.stage === 'dating' || rel.stage === 'partner';
  const affinity = clamp(rel.affinity + (delta.affinity ?? 0), -100, 100);
  const trust = clamp(rel.trust + (delta.trust ?? 0), 0, 100);
  const rawRomance = romanceable ? rel.romance + (delta.romance ?? 0) : 0;
  const romance = delta.isBreakup ? 5 : clamp(rawRomance, 0, 100);
  const jealousy = clamp(rel.jealousy + (delta.jealousy ?? 0), 0, 100);
  const emoBoost =
    (delta.emotionalConnection ?? 0) +
    ((delta.trust ?? 0) > 0 ? 1.5 : 0) +
    ((delta.romance ?? 0) > 0 ? 2 : 0) +
    (delta.isDate ? 5 : 0);
  const emotionalConnection = clamp(rel.emotionalConnection + emoBoost, 0, 100);
  const stage = delta.isBreakup
    ? 'ex'
    : deriveStage(affinity, trust, romance, wasDating);

  const next: RelationshipState = {
    ...rel,
    affinity,
    trust,
    romance,
    jealousy,
    emotionalConnection,
    stage,
    met: true,
    lastInteractionDay: day,
    datesCount: rel.datesCount + (delta.isDate ? 1 : 0),
    argumentsCount: rel.argumentsCount + (delta.isArgument ? 1 : 0),
    giftsGiven: rel.giftsGiven + (delta.isGift ? 1 : 0),
  };
  next.unlockedInteractions = getUnlockedInteractions(next, romanceable);
  return next;
}

export function applyJealousyRipple(
  relationships: Record<string, RelationshipState>,
  activeNpcId: string,
  romanceGain: number,
  romanceableMap: Record<string, boolean>,
): { relationships: Record<string, RelationshipState>; jealousNpcIds: string[] } {
  if (romanceGain < 6) return { relationships, jealousNpcIds: [] };
  const next = { ...relationships };
  const jealousNpcIds: string[] = [];
  for (const [id, rel] of Object.entries(next)) {
    if (id === activeNpcId) continue;
    if (rel.stage === 'dating' || rel.stage === 'partner' || rel.romance >= 35) {
      const jealousyHit = rel.stage === 'partner' ? 22 : rel.stage === 'dating' ? 16 : 9;
      next[id] = updateRelationship(
        rel,
        { jealousy: jealousyHit, trust: -4, affinity: -3 },
        rel.lastInteractionDay,
        Boolean(romanceableMap[id]),
      );
      jealousNpcIds.push(id);
    }
  }
  return { relationships: next, jealousNpcIds };
}

export function getStageLabel(stage: RelationshipStage): string {
  switch (stage) {
    case 'stranger': return 'Stranger';
    case 'acquaintance': return 'Acquaintance';
    case 'friend': return 'Friend';
    case 'close_friend': return 'Close Friend';
    case 'crush': return 'Crush';
    case 'dating': return 'Dating';
    case 'partner': return 'Partner';
    case 'rival': return 'Rival';
    case 'ex': return 'Ex-Partner';
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v * 10) / 10));
}
