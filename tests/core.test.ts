import { describe, it, expect } from 'vitest';
import { NEW_KID_SCENARIO } from '../src/data/scenarios/newKid';
import { COACHING_SPAIN_SCENARIO } from '../src/data/scenarios/coachingSpain';
import { COLLEGE_DAY_SCENARIO } from '../src/data/scenarios/collegeDay';
import { buildCustomScenario, DEFAULT_CUSTOM_DRAFT } from '../src/data/scenarios/customBuilder';
import {
  advanceTimeAndSimulate,
  applyDialogueChoice,
  applyEventChoice,
  createInitialGameState,
  equipOrBuyClothing,
  performRomanceAction,
  performRoutineAction,
  resolveEnding,
  sendPlayerMessage,
} from '../src/core/gameStore';
import { enforcePg13Guardrail, generateOfflineReply } from '../src/core/dialogueEngine';
import { getRelevantMemories, addMemory, createMemory } from '../src/core/memoryEngine';
import { exportSaveJson, importSaveJson } from '../src/core/saveSystem';
import { revealHiddenConsequences } from '../src/core/butterflyEngine';
import { rollUnexpectedEvent } from '../src/core/eventEngine';
import { GRAPHICS_PRESET_ORDER, GRAPHICS_PRESETS, buildOptionsFromPreset, detectRecommendedPreset } from '../src/world/GraphicsSettings';
import { computeClothSway, FABRIC_PROFILES } from '../src/world/ClothMaterials';

describe('LIFEVERSE 2.0 Core Systems', () => {
  it('initializes all 4 scenarios cleanly including Custom Life Creator', () => {
    const custom = buildCustomScenario(DEFAULT_CUSTOM_DRAFT);
    for (const s of [NEW_KID_SCENARIO, COACHING_SPAIN_SCENARIO, COLLEGE_DAY_SCENARIO, custom]) {
      const state = createInitialGameState(s);
      expect(state.scenarioId).toBe(s.id);
      expect(state.clock.day).toBe(1);
      expect(Object.keys(state.relationships).length).toBe(s.npcs.length);
      expect(Object.keys(state.npcStates).length).toBe(s.npcs.length);
    }
  });

  it('triggers Butterfly Effect chains (short, long, hidden) after day delays', () => {
    const scen = NEW_KID_SCENARIO;
    let state = createInitialGameState(scen);
    const beat = scen.storyBeats.find((b) => b.id === 'nk_day1_seat')!;
    const sitMaya = beat.choices.find((c) => c.id === 'sit_maya')!;
    state = applyDialogueChoice(state, scen, beat.id, 'maya', sitMaya);
    expect(state.flags['sat_beside_maya']).toBe(true);
    expect(state.decisions.length).toBe(1);
    expect(state.memories.some((m) => m.npcId === 'maya' && m.type === 'decision')).toBe(true);

    // Advance 3 full days — short-term ripple & scheduled message should trigger
    const adv = advanceTimeAndSimulate(state, scen, 72);
    state = adv.state;
    expect(state.clock.day).toBe(4);
    expect(state.flags['maya_regular_talks']).toBe(true);
    expect(state.butterflyLog.some((b) => b.nodeId === 'bf_nk_1')).toBe(true);
    expect(state.messages.some((m) => m.threadNpcId === 'maya')).toBe(true);

    // Hidden consequence branch
    let alt = createInitialGameState(scen);
    const sitAlone = beat.choices.find((c) => c.id === 'sit_alone')!;
    alt = applyDialogueChoice(alt, scen, beat.id, 'maya', sitAlone);
    alt = advanceTimeAndSimulate(alt, scen, 96).state;
    const hidden = alt.butterflyLog.find((b) => b.nodeId === 'bf_nk_3');
    expect(hidden).toBeDefined();
    expect(hidden?.hiddenRevealed).toBe(false);
    expect(revealHiddenConsequences(alt).find((b) => b.nodeId === 'bf_nk_3')?.hiddenRevealed).toBe(true);
  });

  it('persists and retrieves relevant NPC memories with importance scoring', () => {
    let mems = addMemory([], createMemory('maya', 'promise', 'Will attend showcase', 1, 9, 9, 6));
    mems = addMemory(mems, createMemory('maya', 'conversation', 'Talked about rain', 2, 10, 3, 2));
    mems = addMemory(mems, createMemory('leo', 'event', 'Ran sprints', 2, 16, 7, 4));
    const top = getRelevantMemories(mems, 'maya', 3, 1);
    expect(top.length).toBe(1);
    expect(top[0].type).toBe('promise');
  });

  it('enforces PG-13 guardrails and produces contextual offline AI fallback replies', () => {
    const scen = COACHING_SPAIN_SCENARIO;
    const state = createInitialGameState(scen);
    const npc = scen.npcs[0];
    expect(enforcePg13Guardrail('something explicit here')).not.toContain('explicit');

    const rep = generateOfflineReply(state, scen, npc, state.relationships[npc.id], 'I promise we will win this match');
    expect(rep.source).toBe('offline');
    expect(rep.trustDelta).toBeGreaterThan(0);
    expect(rep.memorySummary).toBeDefined();
  });

  it('supports PG-13 romance progression, jealousy ripples, and breakup', () => {
    const scen = COLLEGE_DAY_SCENARIO;
    let state = createInitialGameState(scen);
    for (let i = 0; i < 6; i++) {
      state = performRomanceAction(state, scen, 'clara', 'flirt').state;
    }
    state = performRomanceAction(state, scen, 'clara', 'date').state;
    state = performRomanceAction(state, scen, 'clara', 'kiss').state;
    expect(state.relationships['clara'].romance).toBeGreaterThan(50);
    expect(['dating', 'partner', 'crush']).toContain(state.relationships['clara'].stage);

    // Flirting heavily with another NPC causes jealousy ripple
    state = performRomanceAction(state, scen, 'marcus', 'date').state;
    expect(state.relationships['clara'].jealousy).toBeGreaterThan(0);

    // Breakup transitions stage to ex cleanly
    state = performRomanceAction(state, scen, 'clara', 'breakup').state;
    expect(state.relationships['clara'].stage).toBe('ex');
  });

  it('tracks daily routines, wardrobe purchases, unexpected events, and smartphone messages', () => {
    const scen = NEW_KID_SCENARIO;
    let state = createInitialGameState(scen);
    state = performRoutineAction(state, scen, 'shower').state;
    state = performRoutineAction(state, scen, 'eat_breakfast').state;
    state = performRoutineAction(state, scen, 'exercise').state;
    expect(state.routineToday.showered).toBe(true);
    expect(state.routineToday.ateBreakfast).toBe(true);
    expect(state.routineToday.exercised).toBe(true);
    expect(state.stats.fitness).toBeGreaterThan(scen.startingStats.fitness);

    const buy = equipOrBuyClothing(state, 'top_olive_bomber');
    expect(buy.ok).toBe(true);
    expect(buy.state.ownedClothingIds).toContain('top_olive_bomber');
    expect(buy.state.player.topId).toBe('top_olive_bomber');

    state = sendPlayerMessage(buy.state, scen, 'maya', 'Hey, want coffee later?');
    expect(state.messages.some((m) => m.sender === 'player' && m.threadNpcId === 'maya')).toBe(true);

    // Advance to day 4 and force event
    state = advanceTimeAndSimulate(state, scen, 72).state;
    const ev = rollUnexpectedEvent(state, scen, true);
    expect(ev).not.toBeNull();
    if (ev) {
      state = applyEventChoice(state, scen, ev.id, ev.choices[0]);
      expect(state.seenEventIds).toContain(ev.id);
    }
  });

  it('serializes and restores full game state via JSON save export/import and resolves endings', () => {
    const scen = COACHING_SPAIN_SCENARIO;
    let state = createInitialGameState(scen);
    state = { ...state, flags: { ...state.flags, first_team_debut: true }, stats: { ...state.stats, professionalSkills: 80 } };
    const json = exportSaveJson(state, scen.title);
    const loaded = importSaveJson(json);
    expect(loaded).not.toBeNull();
    expect(loaded?.state.scenarioId).toBe(scen.id);
    expect(loaded?.state.flags['first_team_debut']).toBe(true);

    const ending = resolveEnding(loaded!.state, scen);
    expect(ending.id).toBe('end_cs_pro');
  });

  it('cascades Day 1 decision all the way through Day 15, Day 30, Day 60, and Day 120 hidden legacy', () => {
    const scen = NEW_KID_SCENARIO;
    let state = createInitialGameState(scen);
    const beat = scen.storyBeats.find((b) => b.id === 'nk_day1_seat')!;
    const sitMaya = beat.choices.find((c) => c.id === 'sit_maya')!;
    state = applyDialogueChoice(state, scen, beat.id, 'maya', sitMaya);

    // Day 15
    state = advanceTimeAndSimulate(state, scen, 14 * 24).state;
    expect(state.flags['day15_circle_regular']).toBe(true);
    // Day 30
    state = advanceTimeAndSimulate(state, scen, 15 * 24).state;
    expect(state.flags['day30_inner_circle']).toBe(true);
    // Day 60
    state = advanceTimeAndSimulate(state, scen, 30 * 24).state;
    expect(state.flags['day60_gala_invite']).toBe(true);
    // Day 120
    state = advanceTimeAndSimulate(state, scen, 60 * 24).state;
    expect(state.flags['day120_transformed_life']).toBe(true);

    const hidden120 = state.butterflyLog.find((b) => b.nodeId === 'bf_nk_day120_legacy');
    expect(hidden120).toBeDefined();
    expect(hidden120?.hiddenRevealed).toBe(false);
    expect(revealHiddenConsequences(state).find((b) => b.nodeId === 'bf_nk_day120_legacy')?.hiddenRevealed).toBe(true);
  });

  it('defines all 5 graphics presets and returns a valid auto-detected recommendation', () => {
    expect(GRAPHICS_PRESET_ORDER).toEqual(['low', 'medium', 'high', 'ultra', 'cinematic']);
    expect(GRAPHICS_PRESETS.cinematic.shadowMapSize).toBe(4096);
    expect(GRAPHICS_PRESETS.low.enableShadows).toBe(false);
    const rec = detectRecommendedPreset();
    expect(GRAPHICS_PRESET_ORDER).toContain(rec);
    expect(buildOptionsFromPreset('low').enableIBLReflections).toBe(false);
    expect(buildOptionsFromPreset('ultra').enableIBLReflections).toBe(true);
  });

  it('computes distinct fabric-specific cloth sway profiles', () => {
    expect(Object.keys(FABRIC_PROFILES)).toEqual(['cotton', 'denim', 'wool', 'leather', 'polyester']);
    const poly = Math.abs(computeClothSway('polyester', 8, 1.0, 0));
    const leather = Math.abs(computeClothSway('leather', 8, 1.0, 0));
    expect(FABRIC_PROFILES.polyester.windResponse).toBeGreaterThan(FABRIC_PROFILES.leather.windResponse);
    expect(poly).toBeGreaterThan(leather);
  });
});
