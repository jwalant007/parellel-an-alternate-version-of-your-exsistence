# UE5 Migration Guide — Bringing LIFEVERSE 2.0 to Unreal Engine 5.4+

When you move to a workstation with **120+ GB free**, **Unreal Engine 5.4+**, and **Visual Studio 2022 (Game Development with C++)**:

1. Open `ue5-blueprint/Lifeverse.uproject` and allow UE5 to generate project files.
2. Compile the `Lifeverse` module (`Lifeverse.Build.cs`).
3. Implement `.cpp` bodies for the three provided subsystem headers using the exact verified logic from:
   - `src/core/butterflyEngine.ts` → `UButterflyEffectSubsystem`
   - `src/core/memoryEngine.ts` → `UNpcMemorySubsystem`
   - `src/core/dialogueEngine.ts` → `UHybridDialogueSubsystem` (using UE `FHttpModule` for optional LLM calls)
4. Import scenario JSON files conforming to `shared/schemas/scenario.schema.json` into `ULifeverseScenarioAsset` DataAssets.
5. Enable **Lumen** (Global Illumination & Reflections) and **Nanite** for static environment architecture; bind **MetaHuman** facial rigs to the `MoodType` enum for expressive dialogue scenes.
6. Use **Enhanced Input** for WASD, sprint, crouch/sit, interact (`E`), phone (`P`), and vehicle driving.
7. Map `src/core/saveSystem.ts` fields directly into a `USaveGame` subclass with async slot saving.
