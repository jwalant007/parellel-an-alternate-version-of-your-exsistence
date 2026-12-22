import { PlayerStats, StatKey } from '../types/game';

export const STAT_META: Record<StatKey, { label: string; description: string; color: string }> = {
  confidence: { label: 'Confidence', description: 'Self-assurance in bold conversations and big moments.', color: '#f59e0b' },
  intelligence: { label: 'Intelligence', description: 'Analytical clarity for studies, exams, and tactics.', color: '#38bdf8' },
  fitness: { label: 'Fitness', description: 'Stamina, health, and athletic presence.', color: '#22c55e' },
  communication: { label: 'Communication', description: 'How naturally others understand and connect with you.', color: '#a78bfa' },
  socialSkills: { label: 'Social Skills', description: 'Ease in groups, parties, and new circles.', color: '#ec4899' },
  leadership: { label: 'Leadership', description: 'Ability to inspire teams, coach, and guide decisions.', color: '#fb923c' },
  discipline: { label: 'Discipline', description: 'Consistency with routines, habits, and commitments.', color: '#14b8a6' },
  reputation: { label: 'Reputation', description: 'How the wider world views you.', color: '#eab308' },
  finances: { label: 'Finances ($)', description: 'Available money for wardrobe, gifts, dates, and life.', color: '#4ade80' },
  professionalSkills: { label: 'Craft / Career', description: 'Domain mastery in your chosen path or coaching.', color: '#60a5fa' },
};

export const ALL_STAT_KEYS = Object.keys(STAT_META) as StatKey[];

export function applyStatDeltas(
  stats: PlayerStats,
  deltas?: Partial<PlayerStats>,
): PlayerStats {
  if (!deltas) return stats;
  const next: PlayerStats = { ...stats };
  for (const key of ALL_STAT_KEYS) {
    const delta = deltas[key];
    if (typeof delta === 'number' && !Number.isNaN(delta)) {
      if (key === 'finances') {
        next.finances = Math.max(0, Math.round(next.finances + delta));
      } else {
        next[key] = Math.max(0, Math.min(100, Math.round((next[key] + delta) * 10) / 10));
      }
    }
  }
  return next;
}

export function getStatTier(value: number): string {
  if (value >= 85) return 'Master';
  if (value >= 70) return 'Strong';
  if (value >= 50) return 'Growing';
  if (value >= 30) return 'Developing';
  return 'Novice';
}

export function computeOverallScore(stats: PlayerStats): number {
  const keys = ALL_STAT_KEYS.filter((k) => k !== 'finances');
  const sum = keys.reduce((acc, k) => acc + stats[k], 0);
  return Math.round(sum / keys.length);
}

export function formatMoney(amount: number): string {
  return `$${Math.round(amount).toLocaleString()}`;
}
