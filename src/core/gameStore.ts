import {
  AIConfig,
  CalendarEntry,
  CharacterAppearance,
  DialogueChoice,
  EventChoice,
  GameState,
  NoteEntry,
  PhotoEntry,
  ScenarioDefinition,
  UnexpectedEvent,
} from '../types/game';
import { DEFAULT_OWNED_CLOTHING_IDS, getClothingById } from '../data/wardrobe';
import { advanceClock, createInitialClock } from './clockWeather';
import { applyStatDeltas } from './progressionEngine';
import { addMemory, createMemory } from './memoryEngine';
import {
  applyJealousyRipple,
  createInitialRelationship,
  updateRelationship,
} from './relationshipEngine';
import { evaluateButterflyChains, recordDecision } from './butterflyEngine';
import {
  createFreshRoutine,
  createInitialNeeds,
  decayNeeds,
  resolveAllNpcLocations,
} from './routineEngine';
import { rollUnexpectedEvent } from './eventEngine';
import {
  createNotification,
  createPhoneMessage,
  createPlayerSocialPost,
  flushScheduledMessages,
} from './smartphoneEngine';

export const DEFAULT_AI_CONFIG: AIConfig = {
  enabled: false,
  provider: 'offline',
  apiKey: '',
  model: 'gemini-2.0-flash',
};

export function createInitialGameState(
  scenario: ScenarioDefinition,
  playerOverride?: CharacterAppearance,
  aiConfig?: AIConfig,
): GameState {
  const player = playerOverride ?? { ...scenario.defaultPlayer };
  const clock = createInitialClock(scenario);
  const ownedClothingIds = Array.from(
    new Set([
      ...DEFAULT_OWNED_CLOTHING_IDS,
      player.topId,
      player.bottomId,
      player.shoeId,
    ]),
  );

  const relationships: GameState['relationships'] = {};
  const memories: GameState['memories'] = [];

  for (const npc of scenario.npcs) {
    relationships[npc.id] = createInitialRelationship(npc, player);
    if (npc.initialMemories) {
      for (const memText of npc.initialMemories) {
        memories.push(createMemory(npc.id, 'event', memText, 1, 7.5, 6, 3, ['origin']));
      }
    }
  }

  const { npcStates } = resolveAllNpcLocations(scenario, clock.hour, clock.isWeekend, {});

  return {
    version: '2.0.0',
    scenarioId: scenario.id,
    customScenario: scenario.category === 'custom' ? scenario : undefined,
    player,
    ownedClothingIds,
    stats: { ...scenario.startingStats },
    needs: createInitialNeeds(),
    routineToday: createFreshRoutine(),
    clock,
    currentLocationId: 'home',
    isSitting: false,
    isDriving: false,
    flags: { [`scenario_${scenario.id}`]: true },
    decisions: [],
    butterflyLog: [],
    triggeredButterflyIds: [],
    seenBeatIds: [],
    seenEventIds: [],
    memories,
    relationships,
    npcStates,
    messages: [...scenario.initialMessages],
    scheduledMessages: [],
    calls: [],
    socialPosts: [...scenario.initialPosts],
    socialReputation: 50,
    calendar: [...scenario.initialCalendar],
    photos: [],
    notes: [
      {
        id: 'note_welcome',
        title: `Day 1 — ${scenario.title}`,
        body: scenario.startingGoal,
        day: 1,
      },
    ],
    notifications: [
      createNotification(
        `Welcome to ${scenario.title}`,
        `Day 1 begins in ${scenario.location}. Explore, meet people, and check your smartphone [P].`,
        'routine',
        1,
        clock.hour,
      ),
    ],
    aiConfig: aiConfig ?? { ...DEFAULT_AI_CONFIG },
    skippedRoutineDays: 0,
    playtimeSeconds: 0,
    lastAutosaveDay: 1,
    ambientLog: [`Day 1 morning in ${scenario.location}. Weather: ${clock.weather}.`],
  };
}

export function advanceTimeAndSimulate(
  state: GameState,
  scenario: ScenarioDefinition,
  deltaHours: number,
): { state: GameState; pendingEvent: UnexpectedEvent | null } {
  const { clock, crossedDay } = advanceClock(state.clock, deltaHours, scenario);
  let next: GameState = {
    ...state,
    clock,
    needs: decayNeeds(state.needs, deltaHours),
    notifications: [...state.notifications],
    messages: [...state.messages],
    ambientLog: [...state.ambientLog],
    memories: [...state.memories],
  };

  // Resolve NPC schedules & autonomous interactions
  const { npcStates, socialPairs } = resolveAllNpcLocations(
    scenario,
    clock.hour,
    clock.isWeekend,
    state.npcStates,
  );
  next.npcStates = npcStates;

  if (socialPairs.length > 0 && deltaHours >= 0.4) {
    const [aId, bId, locId] = socialPairs[0];
    const aName = scenario.npcs.find((n) => n.id === aId)?.name ?? aId;
    const bName = scenario.npcs.find((n) => n.id === bId)?.name ?? bId;
    const locName = scenario.locations.find((l) => l.id === locId)?.name ?? locId;
    const line = `${aName} and ${bName} chatted briefly at ${locName}.`;
    next.ambientLog = [line, ...next.ambientLog].slice(0, 12);
  }

  let pendingEvent: UnexpectedEvent | null = null;

  if (crossedDay) {
    // Check skipped routine consequence
    const neglected = !state.routineToday.showered && !state.routineToday.ateBreakfast && !state.routineToday.attendedCore;
    next.skippedRoutineDays = neglected ? state.skippedRoutineDays + 1 : 0;
    if (neglected) {
      next.stats = applyStatDeltas(next.stats, { discipline: -2, reputation: -1 });
      next.notifications.unshift(
        createNotification(
          'Routine Slipped',
          'You skipped most of yesterday’s routine. Skipping repeatedly hurts discipline and reputation.',
          'routine',
          clock.day,
          clock.hour,
        ),
      );
    }

    next.routineToday = createFreshRoutine();
    next.needs = {
      ...next.needs,
      energy: Math.min(100, Math.max(next.needs.energy, 78)),
      stress: Math.max(0, next.needs.stress - 15),
    };

    // Flush scheduled messages
    const npcNameMap: Record<string, string> = {};
    for (const n of scenario.npcs) npcNameMap[n.id] = n.name;
    const flushed = flushScheduledMessages(next.scheduledMessages, clock.day, clock.hour, npcNameMap);
    next.scheduledMessages = flushed.remaining;
    if (flushed.delivered.length > 0) {
      next.messages = [...next.messages, ...flushed.delivered];
      next.notifications = [...flushed.notifications, ...next.notifications];
    }

    // Birthday & Holiday alerts
    const cycleDay = ((clock.day - 1) % 120) + 1;
    for (const npc of scenario.npcs) {
      if (npc.birthdayDay === cycleDay) {
        next.notifications.unshift(
          createNotification(
            `${npc.name}’s Birthday!`,
            `Today is ${npc.name}’s birthday. Send a message or bring a gift!`,
            'calendar',
            clock.day,
            clock.hour,
          ),
        );
      }
    }
    if (clock.holidayName) {
      next.notifications.unshift(
        createNotification(
          `Holiday: ${clock.holidayName}`,
          'Special atmosphere across the neighborhood today.',
          'calendar',
          clock.day,
          clock.hour,
        ),
      );
    }

    // Evaluate Butterfly Effect DAG chains
    const bfResult = evaluateButterflyChains(next, scenario);
    next = bfResult.updatedState;

    // Possibly roll an unexpected dynamic event
    pendingEvent = rollUnexpectedEvent(next, scenario, false);

    // Trigger natural ending check after target days
    if (clock.day >= scenario.endDayTarget && !next.activeEndingId) {
      next.notifications.unshift(
        createNotification(
          'Chapter Milestone Reached!',
          `You’ve lived ${scenario.endDayTarget} days in ${scenario.title}. Check your Life Summary from the Pause menu anytime.`,
          'event',
          clock.day,
          clock.hour,
        ),
      );
    }
  } else {
    // Still evaluate short-delay/same-day butterfly ripples
    next = evaluateButterflyChains(next, scenario).updatedState;
  }

  return { state: next, pendingEvent };
}

export function applyDialogueChoice(
  state: GameState,
  scenario: ScenarioDefinition,
  beatId: string,
  npcId: string,
  choice: DialogueChoice,
): GameState {
  let next: GameState = {
    ...state,
    seenBeatIds: Array.from(new Set([...state.seenBeatIds, beatId])),
    stats: applyStatDeltas(state.stats, choice.statDeltas),
    routineToday: { ...state.routineToday, socialized: true },
    needs: { ...state.needs, social: Math.min(100, state.needs.social + 16), fun: Math.min(100, state.needs.fun + 6) },
    npcStates: { ...state.npcStates },
    relationships: { ...state.relationships },
    scheduledMessages: [...state.scheduledMessages],
    notifications: [...state.notifications],
  };

  if (choice.setsFlag) {
    next = recordDecision(next, choice.setsFlag, choice.label, npcId, choice.butterflyTag);
  }

  const npc = scenario.npcs.find((n) => n.id === npcId);
  if (npc && next.relationships[npcId]) {
    next.relationships[npcId] = updateRelationship(
      next.relationships[npcId],
      {
        affinity: choice.affinityDelta,
        trust: choice.trustDelta,
        romance: choice.romanceDelta,
        jealousy: choice.jealousyDelta,
      },
      next.clock.day,
      npc.romanceable,
    );

    if ((choice.romanceDelta ?? 0) >= 6) {
      const romMap: Record<string, boolean> = {};
      scenario.npcs.forEach((n) => (romMap[n.id] = n.romanceable));
      const ripple = applyJealousyRipple(next.relationships, npcId, choice.romanceDelta ?? 0, romMap);
      next.relationships = ripple.relationships;
      for (const jId of ripple.jealousNpcIds) {
        const jName = scenario.npcs.find((n) => n.id === jId)?.name ?? jId;
        next.notifications.unshift(
          createNotification(
            `${jName} seems quiet...`,
            `Rumors spread quickly — ${jName} noticed you growing closer to ${npc.name}.`,
            'romance',
            next.clock.day,
            next.clock.hour,
          ),
        );
      }
    }
  }

  if (choice.memorySummary) {
    next.memories = addMemory(
      next.memories,
      createMemory(
        npcId,
        choice.memoryType ?? 'conversation',
        choice.memorySummary,
        next.clock.day,
        next.clock.hour,
        choice.setsFlag ? 8 : 6,
        (choice.affinityDelta ?? 0) >= 0 ? 4 : -4,
        choice.butterflyTag ? ['butterfly'] : [],
      ),
    );
  }

  if (next.npcStates[npcId]) {
    next.npcStates[npcId] = {
      ...next.npcStates[npcId],
      mood: choice.npcMoodAfter ?? 'warm',
      lastSpokenLine: choice.reply,
    };
  }

  if (choice.scheduleMessage) {
    next.scheduledMessages.push({
      deliverDay: next.clock.day + choice.scheduleMessage.delayDays,
      senderId: choice.scheduleMessage.senderId,
      text: choice.scheduleMessage.text,
    });
  }

  if (choice.butterflyTag) {
    next.notifications.unshift(
      createNotification(
        choice.butterflyTag,
        `Your choice with ${npc?.name ?? npcId} may ripple into future days.`,
        'butterfly',
        next.clock.day,
        next.clock.hour,
      ),
    );
  }

  next = evaluateButterflyChains(next, scenario).updatedState;
  return next;
}

export function performRoutineAction(
  state: GameState,
  scenario: ScenarioDefinition,
  action:
    | 'sleep'
    | 'shower'
    | 'brush_teeth'
    | 'eat_breakfast'
    | 'attend_core'
    | 'study_or_train'
    | 'exercise'
    | 'cafe_drink'
    | 'use_computer',
): { state: GameState; feedback: string; pendingEvent: UnexpectedEvent | null } {
  let next: GameState = {
    ...state,
    needs: { ...state.needs },
    routineToday: { ...state.routineToday },
    stats: { ...state.stats },
  };
  let hours = 0.5;
  let feedback = '';

  switch (action) {
    case 'shower':
      next.needs.hygiene = 100;
      next.needs.stress = Math.max(0, next.needs.stress - 14);
      next.routineToday.showered = true;
      next.stats = applyStatDeltas(next.stats, { confidence: 1 });
      hours = 0.4;
      feedback = 'Refreshed after a warm shower. Hygiene 100%, Confidence +1.';
      break;
    case 'brush_teeth':
      next.needs.hygiene = Math.min(100, next.needs.hygiene + 15);
      next.routineToday.brushedTeeth = true;
      hours = 0.15;
      feedback = 'Fresh start — teeth brushed.';
      break;
    case 'eat_breakfast':
      next.needs.hunger = 100;
      next.needs.energy = Math.min(100, next.needs.energy + 18);
      next.routineToday.ateBreakfast = true;
      next.stats = applyStatDeltas(next.stats, { discipline: 1 });
      hours = 0.45;
      feedback = 'Great meal! Hunger restored, Energy +18, Discipline +1.';
      break;
    case 'attend_core':
      next.routineToday.attendedCore = true;
      next.needs.energy = Math.max(0, next.needs.energy - 14);
      next.needs.social = Math.min(100, next.needs.social + 10);
      next.stats = applyStatDeltas(
        next.stats,
        scenario.category === 'sports'
          ? { leadership: 3, professionalSkills: 4, discipline: 2 }
          : { intelligence: 4, discipline: 3, professionalSkills: 2 },
      );
      hours = 2.0;
      feedback =
        scenario.category === 'sports'
          ? 'Led a focused academy session! Leadership +3, Craft +4, Discipline +2.'
          : 'Attended core classes/work! Intelligence +4, Discipline +3.';
      break;
    case 'study_or_train':
      next.routineToday.studiedOrTrained = true;
      next.needs.energy = Math.max(0, next.needs.energy - 12);
      next.needs.stress = Math.min(100, next.needs.stress + 6);
      next.stats = applyStatDeltas(
        next.stats,
        scenario.category === 'sports'
          ? { professionalSkills: 5, intelligence: 2, leadership: 2 }
          : { intelligence: 5, professionalSkills: 3, discipline: 2 },
      );
      hours = 1.5;
      feedback =
        scenario.category === 'sports'
          ? 'Studied match film & pressing traps! Craft +5, Leadership +2.'
          : 'Focused study session! Intelligence +5, Craft +3, Discipline +2.';
      break;
    case 'exercise':
      next.routineToday.exercised = true;
      next.needs.energy = Math.max(0, next.needs.energy - 15);
      next.needs.stress = Math.max(0, next.needs.stress - 18);
      next.needs.fun = Math.min(100, next.needs.fun + 10);
      next.stats = applyStatDeltas(next.stats, { fitness: 5, confidence: 2, discipline: 2 });
      hours = 1.0;
      feedback = 'Great workout! Fitness +5, Confidence +2, Stress reduced.';
      break;
    case 'cafe_drink':
      if (next.stats.finances >= 6) {
        next.stats = applyStatDeltas(next.stats, { finances: -6, communication: 1 });
      }
      next.needs.energy = Math.min(100, next.needs.energy + 22);
      next.needs.hunger = Math.min(100, next.needs.hunger + 18);
      next.needs.fun = Math.min(100, next.needs.fun + 12);
      next.needs.stress = Math.max(0, next.needs.stress - 10);
      hours = 0.5;
      feedback = 'Warm espresso break. Energy +22, Stress -10.';
      break;
    case 'use_computer':
      next.stats = applyStatDeltas(next.stats, { professionalSkills: 3, intelligence: 2, finances: 25 });
      next.needs.energy = Math.max(0, next.needs.energy - 8);
      hours = 1.0;
      feedback = 'Productive laptop session (+$25 freelance/project progress, Craft +3).';
      break;
    case 'sleep': {
      const targetMorning = next.clock.hour >= 7.5 ? 24 - next.clock.hour + 7.5 : 7.5 - next.clock.hour;
      next.needs.energy = 100;
      next.needs.stress = Math.max(0, next.needs.stress - 28);
      hours = Math.max(1, targetMorning);
      feedback = `Good morning! Day ${next.clock.day + (next.clock.hour >= 7.5 ? 1 : 0)} begins.`;
      break;
    }
  }

  const advanced = advanceTimeAndSimulate(next, scenario, hours);
  return {
    state: advanced.state,
    feedback,
    pendingEvent: advanced.pendingEvent,
  };
}

export function performRomanceAction(
  state: GameState,
  scenario: ScenarioDefinition,
  npcId: string,
  kind: 'flirt' | 'hold_hands' | 'hug' | 'kiss' | 'date' | 'movie' | 'walk' | 'gift' | 'confess' | 'apologize' | 'reconcile' | 'breakup',
): { state: GameState; sceneTitle: string; sceneText: string } {
  const npc = scenario.npcs.find((n) => n.id === npcId);
  if (!npc || !state.relationships[npcId]) {
    return { state, sceneTitle: 'Moment', sceneText: 'Nothing happened.' };
  }

  let relDelta = { affinity: 0, trust: 0, romance: 0, jealousy: 0, isDate: false, isGift: false, isBreakup: false };
  let sceneTitle = '';
  let sceneText = '';
  let memSummary = '';
  let cost = 0;

  switch (kind) {
    case 'flirt':
      relDelta = { ...relDelta, affinity: 5, trust: 2, romance: 8 };
      sceneTitle = `Playful Spark with ${npc.name}`;
      sceneText = `You catch ${npc.name}’s eye and share a warm, teasing smile. They laugh softly and lean in a little closer, genuinely delighted by your honesty.`;
      memSummary = `Flirted playfully with ${npc.name}.`;
      break;
    case 'hold_hands':
      relDelta = { ...relDelta, affinity: 6, trust: 6, romance: 10 };
      sceneTitle = 'Holding Hands';
      sceneText = `As the light softens around you, your fingers brush gently against ${npc.name}’s — and they intertwine their hand with yours without hesitation.`;
      memSummary = `Held hands with ${npc.name} during a quiet moment.`;
      break;
    case 'hug':
      relDelta = { ...relDelta, affinity: 8, trust: 8, romance: 9 };
      sceneTitle = 'Warm Embrace';
      sceneText = `You pull ${npc.name} into a genuine, lingering hug. The noise of the day fades away for a heartbeat as they rest their chin on your shoulder.`;
      memSummary = `Shared a warm, comforting hug with ${npc.name}.`;
      break;
    case 'kiss':
      relDelta = { ...relDelta, affinity: 10, trust: 10, romance: 16 };
      sceneTitle = 'A Cinematic First Kiss';
      sceneText = `For a second the whole world holds still. ${npc.name} smiles shyly, whispers your name, and shares a gentle, unforgettable kiss beneath the evening sky.`;
      memSummary = `Shared a sweet, PG-13 romantic kiss with ${npc.name}.`;
      break;
    case 'date':
      cost = 35;
      relDelta = { ...relDelta, affinity: 12, trust: 10, romance: 14, isDate: true };
      sceneTitle = `Evening Date with ${npc.name}`;
      sceneText = `Candlelight, unhurried conversation, and laughter that makes time disappear. By the end of the night, neither of you wants to walk home alone.`;
      memSummary = `Went on a memorable evening date with ${npc.name}.`;
      break;
    case 'movie':
      cost = 20;
      relDelta = { ...relDelta, affinity: 8, trust: 6, romance: 8 };
      sceneTitle = 'Movie Night Together';
      sceneText = `Shared popcorn, quiet commentary, and a shoulder resting gently beside yours as the credits roll.`;
      memSummary = `Watched a movie together with ${npc.name}.`;
      break;
    case 'walk':
      relDelta = { ...relDelta, affinity: 9, trust: 8, romance: 7 };
      sceneTitle = 'Golden Hour Walk';
      sceneText = `You stroll side by side beneath swaying trees, trading stories about childhood dreams and what comes next.`;
      memSummary = `Took a long golden-hour walk together with ${npc.name}.`;
      break;
    case 'gift':
      cost = 30;
      relDelta = { ...relDelta, affinity: 12, trust: 8, romance: 7, isGift: true };
      sceneTitle = `Thoughtful Gift for ${npc.name}`;
      sceneText = `You surprise ${npc.name} with something tied to ${npc.interests[0] ?? 'their favorite hobby'}. Their face lights up: “You actually remembered!”`;
      memSummary = `Gave ${npc.name} a thoughtful gift tied to ${npc.interests[0] ?? 'their interests'}.`;
      break;
    case 'confess':
      relDelta = { ...relDelta, affinity: 14, trust: 14, romance: 18 };
      sceneTitle = 'Honest Confession';
      sceneText = `You take a steady breath and tell ${npc.name} how deeply you care about them. Eyes shining, they smile: “I’ve been hoping you’d say that.”`;
      memSummary = `Confessed your genuine feelings to ${npc.name}.`;
      break;
    case 'apologize':
      relDelta = { ...relDelta, affinity: 10, trust: 10, jealousy: -25 };
      sceneTitle = 'Clearing the Air';
      sceneText = `You listen without excuses and apologize sincerely. ${npc.name}’s shoulders drop in relief: “Thank you for actually hearing me.”`;
      memSummary = `Apologized sincerely and rebuilt trust with ${npc.name}.`;
      break;
    case 'reconcile':
      relDelta = { ...relDelta, affinity: 12, trust: 12, romance: 8, jealousy: -40 };
      sceneTitle = 'Reconciliation';
      sceneText = `After an honest heart-to-heart, you both agree to fight for the relationship rather than against each other.`;
      memSummary = `Reconciled after tension with ${npc.name}.`;
      break;
    case 'breakup':
      relDelta = { ...relDelta, affinity: -18, trust: -15, romance: -100, isBreakup: true };
      sceneTitle = 'Parting Ways';
      sceneText = `It’s quiet and bittersweet, but you choose honesty over pretending. You wish ${npc.name} the best as a chapter closes.`;
      memSummary = `Ended your romantic relationship with ${npc.name} honestly.`;
      break;
  }

  let next: GameState = {
    ...state,
    stats: applyStatDeltas(state.stats, {
      finances: -cost,
      communication: kind === 'breakup' ? 0 : 2,
      confidence: kind === 'confess' || kind === 'kiss' ? 3 : 1,
    }),
    relationships: { ...state.relationships },
    npcStates: { ...state.npcStates },
    needs: { ...state.needs, social: Math.min(100, state.needs.social + 22), fun: Math.min(100, state.needs.fun + 16), stress: Math.max(0, state.needs.stress - 12) },
    routineToday: { ...state.routineToday, socialized: true },
    notifications: [...state.notifications],
  };

  next.relationships[npcId] = updateRelationship(
    next.relationships[npcId],
    relDelta,
    next.clock.day,
    npc.romanceable,
  );

  if (relDelta.romance >= 6) {
    const romMap: Record<string, boolean> = {};
    scenario.npcs.forEach((n) => (romMap[n.id] = n.romanceable));
    const ripple = applyJealousyRipple(next.relationships, npcId, relDelta.romance, romMap);
    next.relationships = ripple.relationships;
  }

  next.memories = addMemory(
    next.memories,
    createMemory(npcId, kind === 'breakup' ? 'argument' : kind === 'gift' ? 'gift' : 'romance', memSummary, next.clock.day, next.clock.hour, 8, kind === 'breakup' ? -6 : 8, ['romance']),
  );

  if (next.npcStates[npcId]) {
    next.npcStates[npcId] = {
      ...next.npcStates[npcId],
      mood: kind === 'breakup' ? 'sad' : kind === 'kiss' || kind === 'confess' ? 'shy' : 'warm',
    };
  }

  next.notifications.unshift(
    createNotification(sceneTitle, memSummary, 'romance', next.clock.day, next.clock.hour),
  );

  return { state: next, sceneTitle, sceneText };
}

export function applyEventChoice(
  state: GameState,
  scenario: ScenarioDefinition,
  eventId: string,
  choice: EventChoice,
): GameState {
  let next: GameState = {
    ...state,
    seenEventIds: Array.from(new Set([...state.seenEventIds, eventId])),
    stats: applyStatDeltas(state.stats, choice.statDeltas),
    relationships: { ...state.relationships },
    notifications: [...state.notifications],
  };

  if (choice.setsFlag) {
    next = recordDecision(next, choice.setsFlag, choice.label, choice.memoryNpcId, choice.butterflyTag);
  }

  if (choice.npcDeltas) {
    for (const [npcId, delta] of Object.entries(choice.npcDeltas)) {
      const npc = scenario.npcs.find((n) => n.id === npcId);
      if (npc && next.relationships[npcId]) {
        next.relationships[npcId] = updateRelationship(
          next.relationships[npcId],
          delta,
          next.clock.day,
          npc.romanceable,
        );
      }
    }
  }

  if (choice.memoryNpcId && choice.memorySummary) {
    next.memories = addMemory(
      next.memories,
      createMemory(choice.memoryNpcId, 'event', choice.memorySummary, next.clock.day, next.clock.hour, 8, 5, ['event']),
    );
  }

  next = evaluateButterflyChains(next, scenario).updatedState;
  return next;
}

export function equipOrBuyClothing(
  state: GameState,
  clothingId: string,
): { state: GameState; ok: boolean; message: string } {
  const item = getClothingById(clothingId);
  if (!item) return { state, ok: false, message: 'Item not found.' };

  let owned = state.ownedClothingIds;
  let stats = state.stats;

  if (!owned.includes(item.id)) {
    if (stats.finances < item.price) {
      return { state, ok: false, message: `Need $${item.price} — you have $${stats.finances}.` };
    }
    stats = applyStatDeltas(stats, { finances: -item.price, reputation: 1 });
    owned = [...owned, item.id];
  }

  const player = { ...state.player };
  if (item.slot === 'top') player.topId = item.id;
  if (item.slot === 'bottom') player.bottomId = item.id;
  if (item.slot === 'shoe') player.shoeId = item.id;
  if (item.slot === 'accessory') {
    player.accessory = item.id === 'acc_glasses' ? 'glasses' : item.id === 'acc_watch' ? 'watch' : item.id === 'acc_scarf' ? 'scarf' : 'none';
  }

  return {
    state: {
      ...state,
      player,
      ownedClothingIds: owned,
      stats,
      routineToday: { ...state.routineToday, dressed: true },
    },
    ok: true,
    message: owned.length > state.ownedClothingIds.length ? `Purchased & equipped ${item.name}!` : `Equipped ${item.name}.`,
  };
}

export function sendPlayerMessage(
  state: GameState,
  scenario: ScenarioDefinition,
  threadNpcId: string,
  text: string,
  option?: NonNullable<GameState['messages'][number]['replyOptions']>[number],
): GameState {
  const npc = scenario.npcs.find((n) => n.id === threadNpcId);
  const playerMsg = createPhoneMessage(threadNpcId, 'player', option?.label ?? text, state.clock.day, state.clock.hour, true);
  const replyText =
    option?.npcReply ??
    `Hey! Got your message — ${npc?.smallTalkLines[state.clock.day % Math.max(1, npc.smallTalkLines.length)] ?? 'let’s catch up in person soon!'}`;
  const npcMsg = createPhoneMessage(threadNpcId, 'npc', replyText, state.clock.day, state.clock.hour + 0.05, true);

  let next: GameState = {
    ...state,
    messages: [...state.messages, playerMsg, npcMsg],
    relationships: { ...state.relationships },
  };

  if (npc && next.relationships[threadNpcId]) {
    next.relationships[threadNpcId] = updateRelationship(
      next.relationships[threadNpcId],
      {
        affinity: option?.affinityDelta ?? 3,
        trust: option?.trustDelta ?? 1,
        romance: option?.romanceDelta ?? 0,
      },
      next.clock.day,
      npc.romanceable,
    );
  }
  if (option?.setsFlag) {
    next = recordDecision(next, option.setsFlag, option.label, threadNpcId);
  }
  if (option?.memorySummary) {
    next.memories = addMemory(
      next.memories,
      createMemory(threadNpcId, 'conversation', option.memorySummary, next.clock.day, next.clock.hour, 6, 4),
    );
  }
  return next;
}

export function addPhotoEntry(state: GameState, locationName: string, caption: string, dataUrl: string): GameState {
  const entry: PhotoEntry = {
    id: `photo_${Date.now().toString(36)}`,
    day: state.clock.day,
    hour: state.clock.hour,
    locationName,
    caption,
    dataUrl,
  };
  return {
    ...state,
    photos: [entry, ...state.photos].slice(0, 12),
    stats: applyStatDeltas(state.stats, { socialSkills: 1 }),
  };
}

export function addSocialPost(state: GameState, caption: string, imageMood: string): GameState {
  const post = createPlayerSocialPost(state.player.name, caption, imageMood, state.clock.day);
  return {
    ...state,
    socialPosts: [post, ...state.socialPosts],
    socialReputation: Math.min(100, state.socialReputation + 3),
    stats: applyStatDeltas(state.stats, { reputation: 2, confidence: 1 }),
  };
}

export function addNoteEntry(state: GameState, title: string, body: string): GameState {
  const note: NoteEntry = {
    id: `note_${Date.now().toString(36)}`,
    title: title.trim() || 'Untitled Note',
    body: body.trim(),
    day: state.clock.day,
  };
  return { ...state, notes: [note, ...state.notes] };
}

export function addCalendarEntry(state: GameState, entry: Omit<CalendarEntry, 'id'>): GameState {
  return {
    ...state,
    calendar: [...state.calendar, { ...entry, id: `cal_${Date.now().toString(36)}` }],
  };
}

export function resolveEnding(state: GameState, scenario: ScenarioDefinition) {
  const hasPartnerOrCrush = Object.values(state.relationships).some(
    (r) => r.stage === 'partner' || r.stage === 'dating' || r.romance >= 50,
  );
  for (const ending of scenario.endings) {
    if (ending.requiresFlags && !ending.requiresFlags.every((f) => state.flags[f])) continue;
    if (ending.minRomanceNpc && !hasPartnerOrCrush) continue;
    if (ending.minStats) {
      const ok = Object.entries(ending.minStats).every(
        ([k, v]) => state.stats[k as keyof GameState['stats']] >= (v ?? 0),
      );
      if (!ok) continue;
    }
    return ending;
  }
  return scenario.endings[scenario.endings.length - 1];
}
