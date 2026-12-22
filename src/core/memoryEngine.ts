import { MemoryEntry, MemoryType } from '../types/game';

let memCounter = 0;

export function createMemory(
  npcId: string,
  type: MemoryType,
  summary: string,
  day: number,
  hour: number,
  importance = 5,
  emotionalValence = 1,
  tags: string[] = [],
): MemoryEntry {
  memCounter += 1;
  return {
    id: `mem_${day}_${Date.now().toString(36)}_${memCounter}`,
    npcId,
    type,
    summary,
    day,
    hour,
    importance: Math.max(1, Math.min(10, importance)),
    emotionalValence: Math.max(-10, Math.min(10, emotionalValence)),
    tags,
  };
}

export function addMemory(
  memories: MemoryEntry[],
  entry: MemoryEntry,
  maxPerNpc = 40,
): MemoryEntry[] {
  const next = [entry, ...memories];
  const forNpc = next.filter((m) => m.npcId === entry.npcId);
  if (forNpc.length <= maxPerNpc) return next;

  // Keep highest importance & newest entries for that NPC
  const keepIds = new Set(
    [...forNpc]
      .sort((a, b) => b.importance * 2 + b.day * 0.25 - (a.importance * 2 + a.day * 0.25))
      .slice(0, maxPerNpc)
      .map((m) => m.id),
  );
  return next.filter((m) => m.npcId !== entry.npcId || keepIds.has(m.id));
}

export function getRelevantMemories(
  memories: MemoryEntry[],
  npcId: string,
  currentDay: number,
  limit = 6,
  queryTags: string[] = [],
): MemoryEntry[] {
  const tagSet = new Set(queryTags.map((t) => t.toLowerCase()));
  return memories
    .filter((m) => m.npcId === npcId)
    .map((m) => {
      const recency = Math.max(0, 10 - (currentDay - m.day) * 0.15);
      const tagBoost = m.tags.some((t) => tagSet.has(t.toLowerCase())) ? 4 : 0;
      const typeBoost =
        m.type === 'promise' || m.type === 'secret' || m.type === 'argument' || m.type === 'romance'
          ? 3
          : 0;
      const score = m.importance * 1.6 + recency + tagBoost + typeBoost;
      return { m, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.m);
}

export function summarizeMemoriesForPrompt(memories: MemoryEntry[]): string {
  if (memories.length === 0) return 'No notable shared memories yet.';
  return memories
    .map((m) => `- Day ${m.day} [${m.type}]: ${m.summary}`)
    .join('\n');
}

export function pickMemoryCallbackLine(
  memories: MemoryEntry[],
  npcName: string,
): string | null {
  if (memories.length === 0) return null;
  const top = [...memories].sort((a, b) => b.importance - a.importance || b.day - a.day)[0];
  switch (top.type) {
    case 'promise':
      return `I haven't forgotten what you promised on Day ${top.day}: "${top.summary}"`;
    case 'argument':
      return `I'm still thinking about our disagreement on Day ${top.day}. Hope we can stay honest.`;
    case 'secret':
      return `Thanks for keeping what we talked about on Day ${top.day} between us.`;
    case 'gift':
      return `I still smile when I think about that gift you gave me on Day ${top.day}.`;
    case 'romance':
      return `I keep replaying our moment from Day ${top.day} in my head.`;
    case 'birthday':
      return `Really meant a lot that you remembered the birthday on Day ${top.day}.`;
    default:
      return `${npcName} recalls Day ${top.day}: ${top.summary}`;
  }
}
