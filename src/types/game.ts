export type ScenarioCategory = 'school' | 'sports' | 'college' | 'custom';
export type WorldTheme = 'suburban-school' | 'spain-academy' | 'university-quad' | 'custom-city';
export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';
export type WeatherType =
  | 'Clear'
  | 'Cloudy'
  | 'Rain'
  | 'HeavyRain'
  | 'Thunderstorm'
  | 'Fog'
  | 'GoldenHour'
  | 'Windy'
  | 'Snow';

export type StatKey =
  | 'confidence'
  | 'intelligence'
  | 'fitness'
  | 'communication'
  | 'socialSkills'
  | 'leadership'
  | 'discipline'
  | 'reputation'
  | 'finances'
  | 'professionalSkills';

export type PlayerStats = Record<StatKey, number>;

export type MoodType =
  | 'neutral'
  | 'happy'
  | 'excited'
  | 'warm'
  | 'shy'
  | 'thoughtful'
  | 'sad'
  | 'jealous'
  | 'annoyed';

export type HairStyle = 'short' | 'wavy' | 'curls' | 'long' | 'bun' | 'fade' | 'bob';
export type BodyType = 'slim' | 'athletic' | 'average' | 'broad';
export type VoiceStyle = 'warm' | 'confident' | 'calm' | 'energetic' | 'thoughtful';
export type Occasion = 'casual' | 'formal' | 'athletic' | 'rainy' | 'warm' | 'party';

export interface CharacterAppearance {
  name: string;
  age: number;
  skinTone: string;
  hairColor: string;
  hairStyle: HairStyle;
  eyeColor: string;
  faceShape: 'oval' | 'round' | 'angular' | 'heart';
  heightCm: number;
  bodyType: BodyType;
  voice: VoiceStyle;
  accessory: 'none' | 'glasses' | 'watch' | 'scarf' | 'cap' | 'necklace';
  topId: string;
  bottomId: string;
  shoeId: string;
  personality: string[];
  background: string;
}

export interface ClothingItem {
  id: string;
  name: string;
  slot: 'top' | 'bottom' | 'shoe' | 'accessory';
  color: string;
  secondaryColor?: string;
  price: number;
  style: Occasion[];
  weatherSuitability: WeatherType[];
  confidenceBonus: number;
  description: string;
}

export interface LocationDef {
  id: string;
  name: string;
  type:
    | 'home'
    | 'school'
    | 'college'
    | 'academy'
    | 'pitch'
    | 'cafe'
    | 'restaurant'
    | 'park'
    | 'shop'
    | 'street'
    | 'transit'
    | 'workplace';
  description: string;
  position: { x: number; z: number };
  radius: number;
  color: string;
}

export interface ScheduleEntry {
  startHour: number; // 0-24
  endHour: number;   // 0-24
  locationId: string;
  activity: string;
  weekend?: boolean;
  spotOffset?: { x: number; z: number };
}

export interface NpcAppearance {
  skinTone: string;
  hairColor: string;
  hairStyle: HairStyle;
  shirtColor: string;
  pantsColor: string;
  shoeColor: string;
  heightScale: number;
  accentAccessory?: 'glasses' | 'cap' | 'scarf' | 'clipboard' | 'bag';
}

export interface NpcDefinition {
  id: string;
  name: string;
  role: string;
  age: number;
  bio: string;
  birthdayDay: number;
  personality: string[];
  interests: string[];
  likes: string[];
  dislikes: string[];
  goals: string[];
  romanceable: boolean;
  voiceTone: string;
  startingAffinity: number;
  startingTrust: number;
  appearance: NpcAppearance;
  schedule: ScheduleEntry[];
  greetingLines: string[];
  smallTalkLines: string[];
  initialMemories?: string[];
  initialRelationshipWith?: Record<string, string>;
}

export type MemoryType =
  | 'conversation'
  | 'promise'
  | 'argument'
  | 'secret'
  | 'birthday'
  | 'gift'
  | 'event'
  | 'romance'
  | 'decision'
  | 'npc_social';

export interface MemoryEntry {
  id: string;
  npcId: string;
  type: MemoryType;
  summary: string;
  day: number;
  hour: number;
  importance: number; // 1-10
  emotionalValence: number; // -10 to +10
  tags: string[];
  promisedFulfilled?: boolean;
}

export type RelationshipStage =
  | 'stranger'
  | 'acquaintance'
  | 'friend'
  | 'close_friend'
  | 'crush'
  | 'dating'
  | 'partner'
  | 'rival'
  | 'ex';

export interface RelationshipState {
  npcId: string;
  affinity: number; // -100 to 100
  trust: number; // 0 to 100
  romance: number; // 0 to 100
  compatibility: number; // 0 to 100
  emotionalConnection: number; // 0 to 100
  jealousy: number; // 0 to 100
  stage: RelationshipStage;
  met: boolean;
  lastInteractionDay: number;
  datesCount: number;
  argumentsCount: number;
  giftsGiven: number;
  unlockedInteractions: string[];
}

export interface DialogueChoice {
  id: string;
  label: string;
  tone?: 'warm' | 'bold' | 'honest' | 'playful' | 'guarded' | 'romantic' | 'ambitious';
  setsFlag?: string;
  requiresFlag?: string;
  memoryType?: MemoryType;
  memorySummary?: string;
  affinityDelta?: number;
  trustDelta?: number;
  romanceDelta?: number;
  jealousyDelta?: number;
  statDeltas?: Partial<PlayerStats>;
  reply: string;
  npcMoodAfter?: MoodType;
  butterflyTag?: string;
  nextBeatId?: string;
  scheduleMessage?: {
    delayDays: number;
    senderId: string;
    text: string;
  };
}

export interface StoryBeat {
  id: string;
  npcId: string;
  title: string;
  minDay: number;
  maxDay?: number;
  requiresFlags?: string[];
  forbidsFlags?: string[];
  locationId?: string;
  openingLine: string;
  choices: DialogueChoice[];
  oneTime?: boolean;
}

export type ButterflyHorizon = 'short' | 'long' | 'hidden';

export interface ButterflyNode {
  id: string;
  title: string;
  decisionFlag: string;
  requiresFlags?: string[];
  forbidsFlags?: string[];
  horizon: ButterflyHorizon;
  dayDelay: number;
  effectSummary: string;
  notificationTitle?: string;
  notificationBody?: string;
  unlocksFlag?: string;
  blocksFlag?: string;
  npcId?: string;
  statDeltas?: Partial<PlayerStats>;
  relationshipDeltas?: {
    affinity?: number;
    trust?: number;
    romance?: number;
    jealousy?: number;
  };
}

export interface ButterflyLogEntry {
  nodeId: string;
  title: string;
  horizon: ButterflyHorizon;
  triggeredDay: number;
  originFlag: string;
  effectSummary: string;
  hiddenRevealed: boolean;
}

export interface DecisionRecord {
  id: string;
  day: number;
  hour: number;
  flag: string;
  label: string;
  npcId?: string;
  locationId: string;
  consequenceHint?: string;
}

export type EventCategory = 'social' | 'personal' | 'career' | 'sports';

export interface EventChoice {
  id: string;
  label: string;
  outcome: string;
  setsFlag?: string;
  statDeltas?: Partial<PlayerStats>;
  npcDeltas?: Record<string, { affinity?: number; trust?: number; romance?: number; jealousy?: number }>;
  memorySummary?: string;
  memoryNpcId?: string;
  butterflyTag?: string;
}

export interface UnexpectedEvent {
  id: string;
  category: EventCategory;
  title: string;
  description: string;
  minDay: number;
  requiresFlags?: string[];
  forbidsFlags?: string[];
  locationId?: string;
  chanceWeight?: number;
  choices: EventChoice[];
}

export interface EndingDef {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  requiresFlags?: string[];
  minStats?: Partial<PlayerStats>;
  minRomanceNpc?: boolean;
  tone: 'triumph' | 'heartwarming' | 'bittersweet' | 'growth' | 'unexpected';
}

export interface ScenarioDefinition {
  id: string;
  title: string;
  subtitle: string;
  category: ScenarioCategory;
  location: string;
  country: string;
  worldTheme: WorldTheme;
  startingAge: number;
  startingYear: number;
  season: Season;
  accentColor: string;
  description: string;
  startingGoal: string;
  startingMoney: number;
  startingStats: PlayerStats;
  defaultPlayer: CharacterAppearance;
  locations: LocationDef[];
  npcs: NpcDefinition[];
  storyBeats: StoryBeat[];
  butterflyChains: ButterflyNode[];
  events: UnexpectedEvent[];
  endings: EndingDef[];
  holidays: Array<{ day: number; name: string; description: string }>;
  initialPosts: SocialPost[];
  initialMessages: PhoneMessage[];
  initialCalendar: CalendarEntry[];
  endDayTarget: number;
}

export interface PhoneMessage {
  id: string;
  threadNpcId: string;
  sender: 'player' | 'npc' | 'system';
  text: string;
  day: number;
  hour: number;
  read: boolean;
  replyOptions?: Array<{
    label: string;
    setsFlag?: string;
    affinityDelta?: number;
    trustDelta?: number;
    romanceDelta?: number;
    npcReply: string;
    memorySummary?: string;
  }>;
}

export interface CallLogEntry {
  id: string;
  npcId: string;
  direction: 'incoming' | 'outgoing' | 'missed';
  day: number;
  hour: number;
  summary: string;
}

export interface SocialComment {
  id: string;
  author: string;
  text: string;
}

export interface SocialPost {
  id: string;
  authorId: string;
  authorName: string;
  handle: string;
  caption: string;
  imageMood: string;
  day: number;
  likes: number;
  likedByPlayer: boolean;
  comments: SocialComment[];
}

export interface CalendarEntry {
  id: string;
  title: string;
  day: number;
  hour: number;
  category: 'class' | 'work' | 'social' | 'birthday' | 'holiday' | 'date' | 'sports';
  locationId?: string;
  notes?: string;
  completed?: boolean;
}

export interface PhotoEntry {
  id: string;
  day: number;
  hour: number;
  locationName: string;
  caption: string;
  dataUrl: string;
}

export interface NoteEntry {
  id: string;
  title: string;
  body: string;
  day: number;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  category: 'message' | 'call' | 'butterfly' | 'event' | 'routine' | 'romance' | 'calendar' | 'social';
  day: number;
  hour: number;
  read: boolean;
}

export interface ScheduledMessage {
  deliverDay: number;
  senderId: string;
  text: string;
}

export interface DailyNeeds {
  energy: number;   // 0-100
  hunger: number;   // 0-100 (100 = full)
  hygiene: number;  // 0-100
  fun: number;      // 0-100
  stress: number;   // 0-100 (0 = calm)
  social: number;   // 0-100
}

export interface RoutineCompletion {
  wokeUp: boolean;
  showered: boolean;
  brushedTeeth: boolean;
  dressed: boolean;
  ateBreakfast: boolean;
  attendedCore: boolean;
  studiedOrTrained: boolean;
  exercised: boolean;
  socialized: boolean;
}

export interface AIConfig {
  enabled: boolean;
  provider: 'offline' | 'openai' | 'gemini';
  apiKey: string;
  model: string;
}

export interface NpcRuntimeState {
  id: string;
  mood: MoodType;
  currentLocationId: string;
  currentActivity: string;
  lastSpokenLine: string;
  position: { x: number; z: number };
  targetPosition: { x: number; z: number };
  interactingWithNpcId?: string;
}

export interface GameClock {
  day: number; // starts at 1
  hour: number; // 0-23.99
  minute: number;
  weekday: string;
  isWeekend: boolean;
  season: Season;
  year: number;
  weather: WeatherType;
  holidayName?: string;
}

export interface GameState {
  version: string;
  scenarioId: string;
  customScenario?: ScenarioDefinition;
  player: CharacterAppearance;
  ownedClothingIds: string[];
  stats: PlayerStats;
  needs: DailyNeeds;
  routineToday: RoutineCompletion;
  clock: GameClock;
  currentLocationId: string;
  isSitting: boolean;
  isDriving: boolean;
  flags: Record<string, boolean>;
  decisions: DecisionRecord[];
  butterflyLog: ButterflyLogEntry[];
  triggeredButterflyIds: string[];
  seenBeatIds: string[];
  seenEventIds: string[];
  memories: MemoryEntry[];
  relationships: Record<string, RelationshipState>;
  npcStates: Record<string, NpcRuntimeState>;
  messages: PhoneMessage[];
  scheduledMessages: ScheduledMessage[];
  calls: CallLogEntry[];
  socialPosts: SocialPost[];
  socialReputation: number;
  calendar: CalendarEntry[];
  photos: PhotoEntry[];
  notes: NoteEntry[];
  notifications: AppNotification[];
  activeEndingId?: string;
  aiConfig: AIConfig;
  skippedRoutineDays: number;
  playtimeSeconds: number;
  lastAutosaveDay: number;
  ambientLog: string[];
}

export interface SaveSlotMeta {
  slotId: string;
  label: string;
  scenarioId: string;
  scenarioTitle: string;
  playerName: string;
  day: number;
  season: Season;
  savedAt: string;
}

export interface SaveEnvelope {
  version: string;
  slotId: string;
  label: string;
  savedAt: string;
  scenarioId: string;
  scenarioTitle: string;
  day: number;
  playerName: string;
  state: GameState;
}

export interface CustomLifeDraft {
  name: string;
  age: number;
  country: string;
  city: string;
  familyBackground: string;
  financialBackground: 'modest' | 'middle' | 'comfortable' | 'wealthy';
  education: string;
  career: string;
  personality: string[];
  ambition: string;
  startingRelationship: 'solo' | 'best_friend' | 'supportive_family' | 'rival_colleague';
  difficulty: 'relaxed' | 'balanced' | 'challenging';
  worldTheme: WorldTheme;
  accentColor: string;
  scenarioTitle: string;
  scenarioSubtitle: string;
}

export interface InteractableTarget {
  id: string;
  kind: 'npc' | 'door' | 'bed' | 'shower' | 'sink' | 'wardrobe' | 'fridge' | 'desk' | 'gym' | 'seat' | 'computer' | 'shop' | 'car' | 'ball' | 'cafe' | 'physics_prop';
  label: string;
  hint: string;
  npcId?: string;
  locationId?: string;
  position: { x: number; y: number; z: number };
}
