# PARALLEL — Blender, Ray Tracing & Photorealism Pipeline

## Honest Environment Status
- **Blender** and **Unreal Engine 5** are **not installed** on this machine (`48.7 GB` free disk space).
- Therefore, hardware ray tracing (DXR/Lumen HWRT), Path Tracing, MetaHuman facial rigs, and Blender `.blend` renders **cannot execute locally here**.
- What **IS** implemented and tested live right now in Three.js WebGL + Android APK:
  1. **Real-Time Image-Based Lighting (`PMREMGenerator`)**: Procedural sky/ground/sun environment reflections across cars, glass vases, shower glass, windows, puddles, and wet asphalt — dynamically updated by time-of-day and weather!
  2. **Water Ripples, Rain Splashes & Wet Clothing Sheen**: Expanding ring ripples across puddles and park fountain during rain, plus lower roughness on wet NPC fabrics.
  3. **Aerodynamic Football Spin (Magnus Effect)**: Real `ω × v` curve force, spin decay, drag, bounce, and ground friction in [PhysicsEngine.ts](../src/world/PhysicsEngine.ts).
  4. **Fabric-Specific Cloth Profiles**: `cotton`, `denim`, `wool`, `leather`, and `polyester` parameters in [ClothMaterials.ts](../src/world/ClothMaterials.ts) driving curtain, hair, and fabric sway physics.
  5. **Granular Graphics Settings**: Independent controls for Ray-Traced Env/Reflections, Global Illumination, Shadows, Texture Quality, View Distance, Weather Effects, Character Detail, and Hair/Cloth Simulation — plus all 5 presets (`Low`–`Cinematic`).
  6. **Cinematic Dialogue Camera Framing**: Smooth optional focus shift when talking to NPCs or entering romance scenes, returning seamlessly to first-person.
  7. **Drop-In Blender GLTF/GLB Asset Loader**: [AssetPipeline.ts](../src/world/AssetPipeline.ts) automatically upgrades procedural meshes when you drop exported `.glb` models from Blender into `public/models/`.

## Running the Blender 4.x Pipeline (On a Workstation with Blender)
```bash
blender --background --python blender-pipeline/build_assets.py -- \
  --out public/models \
  --fbx-out ue5-blueprint/Content/Imports
```
Then restart `npm run build` (or import the `.fbx` files into UE5.4+ with [DefaultRayTracingAndAnimation.ini](../ue5-blueprint/Config/DefaultRayTracingAndAnimation.ini)).
