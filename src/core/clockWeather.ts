import { GameClock, ScenarioDefinition, Season, WeatherType } from '../types/game';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

export function getWeekday(day: number): { weekday: string; isWeekend: boolean } {
  const idx = ((day - 1) % 7 + 7) % 7;
  return { weekday: WEEKDAYS[idx], isWeekend: idx >= 5 };
}

export function getSeasonForDay(startSeason: Season, day: number): Season {
  const startIdx = Math.max(0, SEASONS.indexOf(startSeason));
  const offset = Math.floor((day - 1) / 30);
  return SEASONS[(startIdx + offset) % 4];
}

export function pickWeatherForDay(season: Season, day: number): WeatherType {
  // Deterministic pseudo-random based on day so save/load feels consistent
  const hash = Math.abs(Math.sin(day * 12.9898 + season.length * 78.233) * 43758.5453) % 1;
  if (season === 'Winter') {
    if (hash < 0.24) return 'Snow';
    if (hash < 0.42) return 'Fog';
    if (hash < 0.65) return 'Cloudy';
    if (hash < 0.82) return 'Windy';
    return 'Clear';
  }
  if (season === 'Autumn') {
    if (hash < 0.16) return 'Thunderstorm';
    if (hash < 0.34) return 'Rain';
    if (hash < 0.48) return 'HeavyRain';
    if (hash < 0.62) return 'Fog';
    if (hash < 0.78) return 'Windy';
    return 'GoldenHour';
  }
  if (season === 'Summer') {
    if (hash < 0.48) return 'Clear';
    if (hash < 0.7) return 'GoldenHour';
    if (hash < 0.82) return 'Cloudy';
    if (hash < 0.92) return 'Rain';
    return 'Thunderstorm';
  }
  // Spring
  if (hash < 0.35) return 'Clear';
  if (hash < 0.55) return 'Cloudy';
  if (hash < 0.68) return 'Rain';
  if (hash < 0.8) return 'Fog';
  return 'GoldenHour';
}

export function createInitialClock(scenario: ScenarioDefinition): GameClock {
  const { weekday, isWeekend } = getWeekday(1);
  const holiday = scenario.holidays.find((h) => h.day === 1);
  return {
    day: 1,
    hour: 7.5,
    minute: 30,
    weekday,
    isWeekend,
    season: scenario.season,
    year: scenario.startingYear,
    weather: pickWeatherForDay(scenario.season, 1),
    holidayName: holiday?.name,
  };
}

export function advanceClock(
  clock: GameClock,
  deltaHours: number,
  scenario: ScenarioDefinition,
): { clock: GameClock; crossedDay: boolean; daysAdvanced: number } {
  const totalStart = clock.day * 24 + clock.hour;
  const totalEnd = totalStart + deltaHours;
  const newDay = Math.floor(totalEnd / 24);
  const newHourFloat = totalEnd - newDay * 24;
  const clampedHour = Math.max(0, Math.min(23.99, newHourFloat));
  const minute = Math.floor((clampedHour % 1) * 60);
  const daysAdvanced = Math.max(0, newDay - clock.day);

  const { weekday, isWeekend } = getWeekday(newDay);
  const season = getSeasonForDay(scenario.season, newDay);
  const year = scenario.startingYear + Math.floor((newDay - 1) / 120);
  const weather = daysAdvanced > 0 ? pickWeatherForDay(season, newDay) : clock.weather;
  const holiday = scenario.holidays.find((h) => h.day === ((newDay - 1) % 120) + 1);

  return {
    clock: {
      day: newDay,
      hour: clampedHour,
      minute,
      weekday,
      isWeekend,
      season,
      year,
      weather,
      holidayName: holiday?.name,
    },
    crossedDay: daysAdvanced > 0,
    daysAdvanced,
  };
}

export function formatTime(hourFloat: number): string {
  const whole = Math.floor(hourFloat) % 24;
  const min = Math.floor((hourFloat % 1) * 60);
  const ampm = whole >= 12 ? 'PM' : 'AM';
  const h12 = whole % 12 === 0 ? 12 : whole % 12;
  return `${h12}:${String(min).padStart(2, '0')} ${ampm}`;
}

export function formatTime24(hourFloat: number): string {
  const whole = Math.floor(hourFloat) % 24;
  const min = Math.floor((hourFloat % 1) * 60);
  return `${String(whole).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function getDayPeriod(hour: number): 'Dawn' | 'Morning' | 'Afternoon' | 'Evening' | 'Night' {
  if (hour >= 5 && hour < 7.5) return 'Dawn';
  if (hour >= 7.5 && hour < 12) return 'Morning';
  if (hour >= 12 && hour < 17.5) return 'Afternoon';
  if (hour >= 17.5 && hour < 21) return 'Evening';
  return 'Night';
}
