# LIFEVERSE 2.0 — Architecture Overview

## Why Hybrid (Playable 3D Web Prototype + Portable UE5 Blueprint)?
The current machine does not have Unreal Engine 5, MSVC, or CMake installed and has **48.7 GB** free disk space (below UE5 + Visual Studio C++ requirements of ~70–120+ GB). To keep every implemented feature genuinely runnable and testable while preserving an effortless migration path to Unreal Engine 5:

1. **Playable 3D First-Person Prototype (`src/`)**: Built with TypeScript, React 18, Vite, and Three.js using the already-installed Node.js runtime.
2. **Portable Data Contracts (`shared/schemas/`)**: JSON schemas for scenarios, NPCs, Butterfly Effect nodes, unexpected events, and save envelopes.
3. **UE5 C++ Architecture Blueprint (`ue5-blueprint/`)**: Matching `.uproject`, `Build.cs`, `UDataAsset`/`USTRUCT` definitions, and `UGameInstanceSubsystem` headers ready for UE 5.4+.

## Modular Subsystem Map
| Subsystem | Web Prototype Module | UE5 Blueprint Counterpart |
|---|---|---|
| Scenario Registry | `src/data/scenarios/index.ts` | `ULifeverseScenarioAsset` DataAssets |
| Clock, Seasons & Weather | `src/core/clockWeather.ts` | `UWorldClockSubsystem` |
| Butterfly Effect Engine | `src/core/butterflyEngine.ts` | `UButterflyEffectSubsystem` |
| Persistent NPC Memory | `src/core/memoryEngine.ts` | `UNpcMemorySubsystem` |
| Relationships & Romance (PG-13) | `src/core/relationshipEngine.ts` | `URelationshipSubsystem` |
| Hybrid AI Dialogue + Fallback | `src/core/dialogueEngine.ts` | `UHybridDialogueSubsystem` |
| Daily Routines & NPC Schedules | `src/core/routineEngine.ts` | `URoutineSubsystem` + Behavior Trees |
| Dynamic Unexpected Events | `src/core/eventEngine.ts` | `UDynamicEventSubsystem` |
| Player Progression (10 Stats) | `src/core/progressionEngine.ts` | `UProgressionComponent` |
| Smartphone OS (9 Apps) | `src/core/smartphoneEngine.ts` + `src/ui/Smartphone.tsx` | `UPhoneWidget` (CommonUI/UMG) |
| Save / Load System | `src/core/saveSystem.ts` | `ULifeverseSaveGame` (`USaveGame`) |
| 3D First-Person Controller | `src/world/WorldEngine.ts` | `ALifeverseCharacter` + EnhancedInput |
| Expressive NPC Visuals | `src/world/NpcRenderer.ts` | MetaHuman + Control Rig / Live Link |
| First-Person Hands | `src/world/FirstPersonHands.ts` | First-Person Arms AnimBP |
| Procedural Audio | `src/core/audioEngine.ts` | MetaSounds |

## Adding New Scenarios Without Rebuilding Core Systems
1. Create a new scenario definition matching `shared/schemas/scenario.schema.json`.
2. Register it in `src/data/scenarios/index.ts` (or generate dynamically via `CustomLifeCreator`).
3. Zero edits to core simulation engines, smartphone, dialogue, save system, or 3D builder are required.
