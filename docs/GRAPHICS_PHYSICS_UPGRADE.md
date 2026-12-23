# PARALLEL — Graphics, Realism & Physics Upgrade

All existing scenarios, NPCs, relationships, AI memory, storylines, save files, and Butterfly Effect systems were preserved intact.

## What Was Upgraded (Live in Web & Android Prototype)
1. **Procedural PBR Textures (`src/world/ProceduralTextures.ts`)**: Seeded canvas diffuse + bump maps for grass, asphalt road, concrete sidewalks, wood plank flooring, stucco walls, brick café walls, and mowed turf pitch stripes (zero external downloads).
2. **Rigid-Body Physics Engine (`src/world/PhysicsEngine.ts`)**:
   - Gravity, mass, bounce restitution, friction, angular spin, sleeping optimization, collider rebound, and object-to-object bump separation.
   - **Grab / Carry / Throw / Drop** (`E` to grab/throw, `G` to drop) on **Hardcover Book** (`paper`), **Ceramic Mug** (`ceramic`), **Movable Wooden Chair** (`wood`), **Football** (`rubber`), and **Fragile Glass Vase** (`glass` — shatters into 14 flying glass shards on hard impact!).
3. **Vehicle Physics (`src/world/WorldEngine.ts`)**: Real acceleration, braking, drag/tyre friction, velocity-scaled steering, collision rebound, and suspension bounce.
4. **Dynamic Weather & Surface Realism**: Added `HeavyRain`, `Fog`, and `Thunderstorm` (timed lightning flashes + thunder audio). Wet roads shift roughness/metalness dynamically, reflective rain puddles fade in, window curtains sway in wind, falling leaves drift, and **NPC umbrellas automatically open** in wet weather.
5. **Interior Furnishings**: Wood plank floors, living room rug, framed wall art, warm pendant lighting, and animated window curtains inside Home.
6. **NPC Facial Realism (`src/world/NpcRenderer.ts`)**: White sclera eyes with **player-tracking pupils**, nose bridge, subtle cheek blush in `shy`/`warm` moods, smooth expression `lerp`ing, breathing torso, and wind-swaying hair.
7. **Spatial Audio & Occlusion (`src/core/audioEngine.ts`)**: Surface-specific footsteps (`wood`, `asphalt`, `concrete`, `turf`, `grass`), **indoor low-pass sound occlusion** when inside Home, wind & heavy rain beds, thunder rumble, door creaks, material-aware collision sounds, and glass shatter.
8. **5 Graphics Presets (`src/world/GraphicsSettings.ts` + Pause → Graphics & Physics)**: `Low`, `Medium`, `High`, `Ultra`, `Cinematic` with hardware auto-detection, live weather tester, and **Physics Test Area** fast-travel button.
9. **UE5 Blueprint Config**: Added [DefaultGraphicsAndPhysics.ini](../ue5-blueprint/Config/DefaultGraphicsAndPhysics.ini) mapping Lumen, Nanite, Virtual Shadow Maps, Chaos Physics substepping, and all 5 scalability presets.

## Honest Scope Notes
- The live runnable engine is Three.js WebGL (upgraded above). UE5 Lumen/Nanite/Chaos `.ini` config is included for future PC compilation since UE5/MSVC are not installed on this machine.
- Stylized procedural geometry is used instead of photorealistic MetaHuman scans so the APK stays ~4.4 MB and runs offline on mobile.
