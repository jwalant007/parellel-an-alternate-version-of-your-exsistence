import {
  AppNotification,
  ButterflyLogEntry,
  ButterflyNode,
  DecisionRecord,
  GameState,
  ScenarioDefinition,
} from '../types/game';
import { applyStatDeltas } from './progressionEngine';
import { updateRelationship } from './relationshipEngine';

export interface ButterflyEvaluationResult {
  triggeredNodes: ButterflyNode[];
  newButterflyLog: ButterflyLogEntry[];
  newNotifications: AppNotification[];
  updatedState: GameState;
}

export function recordDecision(
  state: GameState,
  flag: string,
  label: string,
  npcId?: string,
  consequenceHint?: string,
): GameState {
  const decision: DecisionRecord = {
    id: `dec_${state.clock.day}_${state.decisions.length + 1}`,
    day: state.clock.day,
    hour: state.clock.hour,
    flag,
    label,
    npcId,
    locationId: state.currentLocationId,
    consequenceHint,
  };
  return {
    ...state,
    flags: { ...state.flags, [flag]: true },
    decisions: [decision, ...state.decisions],
  };
}

export function evaluateButterflyChains(
  state: GameState,
  scenario: ScenarioDefinition,
): ButterflyEvaluationResult {
  const triggeredNodes: ButterflyNode[] = [];
  const newButterflyLog: ButterflyLogEntry[] = [];
  const newNotifications: AppNotification[] = [];
  let working: GameState = {
    ...state,
    flags: { ...state.flags },
    stats: { ...state.stats },
    relationships: { ...state.relationships },
    butterflyLog: [...state.butterflyLog],
    triggeredButterflyIds: [...state.triggeredButterflyIds],
    notifications: [...state.notifications],
  };

  for (const node of scenario.butterflyChains) {
    if (working.triggeredButterflyIds.includes(node.id)) continue;
    if (!working.flags[node.decisionFlag]) continue;
    if (node.requiresFlags && !node.requiresFlags.every((f) => working.flags[f])) continue;
    if (node.forbidsFlags && node.forbidsFlags.some((f) => working.flags[f])) continue;

    // Find earliest day this decision flag was recorded
    const originDecision = working.decisions.find((d) => d.flag === node.decisionFlag);
    const originDay = originDecision ? originDecision.day : 1;
    if (working.clock.day - originDay < node.dayDelay) continue;

    // Trigger this Butterfly Effect node!
    triggeredNodes.push(node);
    working.triggeredButterflyIds.push(node.id);

    if (node.unlocksFlag) {
      working.flags[node.unlocksFlag] = true;
    }
    if (node.blocksFlag) {
      delete working.flags[node.blocksFlag];
    }
    if (node.statDeltas) {
      working.stats = applyStatDeltas(working.stats, node.statDeltas);
    }
    if (node.npcId && node.relationshipDeltas && working.relationships[node.npcId]) {
      const npcDef = scenario.npcs.find((n) => n.id === node.npcId);
      working.relationships[node.npcId] = updateRelationship(
        working.relationships[node.npcId],
        node.relationshipDeltas,
        working.clock.day,
        Boolean(npcDef?.romanceable),
      );
    }

    const logEntry: ButterflyLogEntry = {
      nodeId: node.id,
      title: node.title,
      horizon: node.horizon,
      triggeredDay: working.clock.day,
      originFlag: node.decisionFlag,
      effectSummary: node.effectSummary,
      hiddenRevealed: node.horizon !== 'hidden',
    };
    working.butterflyLog.unshift(logEntry);
    newButterflyLog.push(logEntry);

    if (node.horizon !== 'hidden' && (node.notificationTitle || node.effectSummary)) {
      const notif: AppNotification = {
        id: `notif_bf_${node.id}_${working.clock.day}`,
        title: node.notificationTitle ?? `Ripple Effect: ${node.title}`,
        body: node.notificationBody ?? node.effectSummary,
        category: 'butterfly',
        day: working.clock.day,
        hour: working.clock.hour,
        read: false,
      };
      working.notifications.unshift(notif);
      newNotifications.push(notif);
    }
  }

  return {
    triggeredNodes,
    newButterflyLog,
    newNotifications,
    updatedState: working,
  };
}

export function revealHiddenConsequences(state: GameState): ButterflyLogEntry[] {
  return state.butterflyLog.map((entry) => ({
    ...entry,
    hiddenRevealed: true,
  }));
}

export function getPendingRipplesCount(state: GameState, scenario: ScenarioDefinition): number {
  return scenario.butterflyChains.filter(
    (node) =>
      !state.triggeredButterflyIds.includes(node.id) &&
      Boolean(state.flags[node.decisionFlag]),
  ).length;
}
