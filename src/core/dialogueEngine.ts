import {
  AIConfig,
  GameState,
  MoodType,
  NpcDefinition,
  RelationshipState,
  ScenarioDefinition,
  StoryBeat,
} from '../types/game';
import {
  getRelevantMemories,
  pickMemoryCallbackLine,
  summarizeMemoriesForPrompt,
} from './memoryEngine';
import { getStageLabel } from './relationshipEngine';

const PG13_BLOCKLIST = [
  'explicit', 'nsfw', 'nude', 'naked', 'sex ', 'erotic', 'porn', 'xxx',
];

export function enforcePg13Guardrail(text: string): string {
  const lower = text.toLowerCase();
  if (PG13_BLOCKLIST.some((w) => lower.includes(w))) {
    return "Let's keep things warm and respectful — tell me more about what's on your mind today.";
  }
  return text.trim();
}

export function findActiveStoryBeat(
  state: GameState,
  scenario: ScenarioDefinition,
  npcId: string,
): StoryBeat | null {
  const beats = scenario.storyBeats.filter((b) => {
    if (b.npcId !== npcId) return false;
    if (b.oneTime !== false && state.seenBeatIds.includes(b.id)) return false;
    if (state.clock.day < b.minDay) return false;
    if (b.maxDay && state.clock.day > b.maxDay) return false;
    if (b.requiresFlags && !b.requiresFlags.every((f) => state.flags[f])) return false;
    if (b.forbidsFlags && b.forbidsFlags.some((f) => state.flags[f])) return false;
    return true;
  });
  return beats[0] ?? null;
}

export function buildNpcContextPrompt(
  state: GameState,
  scenario: ScenarioDefinition,
  npc: NpcDefinition,
  rel: RelationshipState,
  playerMessage: string,
): string {
  const memories = getRelevantMemories(state.memories, npc.id, state.clock.day, 6);
  const memBlock = summarizeMemoriesForPrompt(memories);
  const mood = state.npcStates[npc.id]?.mood ?? 'neutral';
  const activity = state.npcStates[npc.id]?.currentActivity ?? 'hanging out';

  return [
    `You are roleplaying as ${npc.name} (${npc.age}, ${npc.role}) inside the life simulation game LIFEVERSE 2.0.`,
    `Scenario: "${scenario.title}" (${scenario.location}, Day ${state.clock.day}, ${state.clock.season}, ${state.clock.weather}).`,
    `Personality: ${npc.personality.join(', ')}. Interests: ${npc.interests.join(', ')}.`,
    `Goals: ${npc.goals.join('; ')}. Voice tone: ${npc.voiceTone}.`,
    `Current mood: ${mood}. Currently doing: ${activity}.`,
    `Player: ${state.player.name}, ${state.player.age}. Relationship stage: ${getStageLabel(rel.stage)} (affinity ${rel.affinity}, trust ${rel.trust}, romance ${rel.romance}).`,
    `Persistent shared memories:\n${memBlock}`,
    `Rules: Reply naturally in 1-3 short conversational sentences as ${npc.name}. Stay consistent with personality and memories. Never contradict established events. Strictly PG-13, warm, respectful, non-explicit.`,
    `Player says: "${playerMessage}"`,
  ].join('\n');
}

export interface HybridReplyResult {
  reply: string;
  moodAfter: MoodType;
  source: 'offline' | 'openai' | 'gemini';
  affinityDelta: number;
  trustDelta: number;
  romanceDelta: number;
  memorySummary?: string;
}

export function generateOfflineReply(
  state: GameState,
  scenario: ScenarioDefinition,
  npc: NpcDefinition,
  rel: RelationshipState,
  playerMessage: string,
): HybridReplyResult {
  const msg = playerMessage.toLowerCase();
  const memories = getRelevantMemories(state.memories, npc.id, state.clock.day, 4);
  const weather = state.clock.weather;
  const isRomantic = /like you|miss you|date|cute|pretty|handsome|heart|crush|love|hold hands|flirt/.test(msg);
  const isApology = /sorry|apologize|my fault|forgive/.test(msg);
  const isPromise = /promise|swear|i'll be there|count on me/.test(msg);
  const isMean = /hate|stupid|leave me|annoying|don't care|shut up/.test(msg);
  const isCareer = /coach|football|match|exam|study|career|job|dream|goal|future/.test(msg);
  const isGreeting = /^(hi|hey|hello|yo|good morning|morning|evening|hola)/.test(msg.trim());
  const isMemoryAsk = /remember|promise|before|last time|day /.test(msg);

  let reply = '';
  let moodAfter: MoodType = 'warm';
  let affinityDelta = 2;
  let trustDelta = 1;
  let romanceDelta = 0;
  let memorySummary: string | undefined;

  if (isMean) {
    reply = `Whoa... that hurt a bit, ${state.player.name}. If something's bothering you, just talk to me honestly instead of pushing me away.`;
    moodAfter = 'sad';
    affinityDelta = -8;
    trustDelta = -5;
    memorySummary = `${state.player.name} snapped at ${npc.name} during a tense conversation.`;
  } else if (isApology) {
    reply = `I appreciate you saying that. Honestly, it takes guts to apologize — let's move forward together, okay?`;
    moodAfter = 'warm';
    affinityDelta = 6;
    trustDelta = 7;
    memorySummary = `${state.player.name} apologized sincerely and cleared the air.`;
  } else if (isPromise) {
    reply = `I'm going to hold you to that, ${state.player.name}. Knowing I can actually count on you means a lot.`;
    moodAfter = 'happy';
    affinityDelta = 5;
    trustDelta = 8;
    memorySummary = `${state.player.name} made a promise: "${playerMessage.slice(0, 90)}"`;
  } else if (isRomantic && npc.romanceable) {
    if (rel.affinity >= 20) {
      reply =
        rel.stage === 'dating' || rel.stage === 'partner'
          ? `You still know how to make me blush, even after everything we've shared. Being around you makes ${scenario.location} feel like home.`
          : `Wait — are you actually flirting with me right now? Because... I'm definitely not complaining. Let's spend more time together soon.`;
      moodAfter = 'shy';
      affinityDelta = 4;
      trustDelta = 2;
      romanceDelta = 7;
      memorySummary = `Shared a sweet, affectionate moment talking with ${npc.name}.`;
    } else {
      reply = `Haha, smooth. Let's get to know each other a little better first — I like taking things at a real pace.`;
      moodAfter = 'thoughtful';
      affinityDelta = 2;
      romanceDelta = 2;
    }
  } else if (isMemoryAsk) {
    const callback = pickMemoryCallbackLine(memories, npc.name);
    reply = callback
      ? `Of course I remember. ${callback}`
      : `We're still building our story, ${state.player.name}. Give it a few more days — I have a feeling we'll have plenty to remember.`;
    moodAfter = 'thoughtful';
    trustDelta = 2;
  } else if (isCareer) {
    const goal = npc.goals[0] ?? 'finding my path';
    reply = `I respect how seriously you take your future. Right now I'm focused on ${goal.toLowerCase()} — maybe we can push each other toward our goals.`;
    moodAfter = 'excited';
    affinityDelta = 4;
    trustDelta = 3;
    memorySummary = `Talked about ambitions and future goals (${goal}).`;
  } else if (isGreeting) {
    const line = npc.greetingLines[state.clock.day % Math.max(1, npc.greetingLines.length)];
    const weatherNote =
      weather === 'Rain'
        ? ' Rain kind of changes the whole mood today, huh?'
        : weather === 'GoldenHour'
          ? ' Look at that golden light right now.'
          : '';
    reply = `${line}${weatherNote}`;
    moodAfter = 'happy';
    affinityDelta = 2;
  } else {
    const interest = npc.interests[playerMessage.length % Math.max(1, npc.interests.length)] ?? 'life';
    const baseLine =
      npc.smallTalkLines[(state.clock.day + playerMessage.length) % Math.max(1, npc.smallTalkLines.length)];
    const memHint =
      memories.length > 0 && state.clock.day % 2 === 0
        ? ` Also, ${pickMemoryCallbackLine(memories, npc.name)?.toLowerCase()}`
        : '';
    reply = `${baseLine} Speaking of which, you remind me of why I love talking about ${interest}.${memHint}`;
    moodAfter = 'warm';
    affinityDelta = 3;
    trustDelta = 1;
  }

  return {
    reply: enforcePg13Guardrail(reply),
    moodAfter,
    source: 'offline',
    affinityDelta,
    trustDelta,
    romanceDelta,
    memorySummary,
  };
}

export async function generateHybridReply(
  config: AIConfig,
  state: GameState,
  scenario: ScenarioDefinition,
  npc: NpcDefinition,
  rel: RelationshipState,
  playerMessage: string,
): Promise<HybridReplyResult> {
  const sanitized = enforcePg13Guardrail(playerMessage);
  const offlineBase = generateOfflineReply(state, scenario, npc, rel, sanitized);

  if (!config.enabled || config.provider === 'offline' || !config.apiKey.trim()) {
    return offlineBase;
  }

  const prompt = buildNpcContextPrompt(state, scenario, npc, rel, sanitized);

  try {
    if (config.provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: config.model || 'gpt-4o-mini',
          temperature: 0.8,
          max_tokens: 140,
          messages: [
            { role: 'system', content: 'Keep replies concise (1-3 sentences), in-character, and strictly PG-13.' },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!res.ok) return offlineBase;
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (typeof text === 'string' && text.trim()) {
        return {
          ...offlineBase,
          reply: enforcePg13Guardrail(text),
          source: 'openai',
          memorySummary: offlineBase.memorySummary ?? `Talked with ${npc.name}: "${sanitized.slice(0, 65)}"`,
        };
      }
    }

    if (config.provider === 'gemini') {
      const model = config.model || 'gemini-2.0-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.apiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 140, temperature: 0.8 },
        }),
      });
      if (!res.ok) return offlineBase;
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text === 'string' && text.trim()) {
        return {
          ...offlineBase,
          reply: enforcePg13Guardrail(text),
          source: 'gemini',
          memorySummary: offlineBase.memorySummary ?? `Talked with ${npc.name}: "${sanitized.slice(0, 65)}"`,
        };
      }
    }
  } catch {
    // Graceful fallback when offline or CORS/network fails
  }

  return offlineBase;
}
