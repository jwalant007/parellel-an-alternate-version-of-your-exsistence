import { ScenarioDefinition } from '../../types/game';
import { NEW_KID_SCENARIO } from './newKid';
import { COACHING_SPAIN_SCENARIO } from './coachingSpain';
import { COLLEGE_DAY_SCENARIO } from './collegeDay';

/**
 * Data-driven scenario registry.
 * Adding a new scenario only requires registering a ScenarioDefinition object here
 * (or importing a JSON file conforming to shared/schemas/scenario.schema.json).
 * Zero changes to core engines are required.
 */
export const SCENARIO_REGISTRY: ScenarioDefinition[] = [
  NEW_KID_SCENARIO,
  COACHING_SPAIN_SCENARIO,
  COLLEGE_DAY_SCENARIO,
];

export function getScenarioById(id: string, customScenario?: ScenarioDefinition): ScenarioDefinition {
  if (customScenario && customScenario.id === id) return customScenario;
  return SCENARIO_REGISTRY.find((s) => s.id === id) ?? NEW_KID_SCENARIO;
}
