import * as THREE from 'three';
import {
  GameState,
  InteractableTarget,
  ScenarioDefinition,
} from '../types/game';
import { getClothingById } from '../data/wardrobe';
import { audioEngine, SurfaceMaterial } from '../core/audioEngine';
import { buildWorld, BuiltWorld } from './WorldBuilder';
import { createNpcVisual, NpcVisual, updateNpcVisual } from './NpcRenderer';
import { FirstPersonHands } from './FirstPersonHands';
import { PhysicsWorld } from './PhysicsEngine';
import {
  buildOptionsFromPreset,
  GRAPHICS_PRESETS,
  GraphicsOptions,
  GraphicsPresetId,
  loadSavedGraphicsOptions,
} from './GraphicsSettings';
import { EnvironmentIBL } from './EnvironmentIBL';
import { computeClothSway } from './ClothMaterials';

export interface WorldCallbacks {
  onHoverTarget: (target: InteractableTarget | null) => void;
  onInteract: (target: InteractableTarget) => void;
  onLocationChange: (locationId: string) => void;
  onPhysicsToast?: (message: string) => void;
}

export class WorldEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private built: BuiltWorld;
  private physics: PhysicsWorld;
  private ibl: EnvironmentIBL;
  private rippleRings: Array<{ mesh: THREE.Mesh; phase: number; maxScale: number }> = [];
  private npcVisuals: Map<string, NpcVisual> = new Map();
  private hands: FirstPersonHands;
  private scenario: ScenarioDefinition;
  private state: GameState;
  private callbacks: WorldCallbacks;
  private options: GraphicsOptions = loadSavedGraphicsOptions();
  private presetId: GraphicsPresetId = this.options.preset;

  private keys = new Set<string>();
  private yaw = -0.35;
  private pitch = -0.05;
  private isDragging = false;
  private lastMouse = { x: 0, y: 0 };
  private touchId: number | null = null;
  private lastTouch = { x: 0, y: 0 };
  private virtualForward = 0;
  private virtualStrafe = 0;
  private raycaster = new THREE.Raycaster();
  private rafId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private stepTimer = 0;
  private lightningTimer = 6.0;
  private lightningFlash = 0;

  // Vehicle physics state (acceleration, braking, steering, suspension)
  private carSpeed = 0;
  private carSteer = 0;

  private paused = false;
  private phoneOpen = false;
  private activeHover: InteractableTarget | null = null;
  private lastLocationId = '';
  private destroyed = false;

  constructor(
    container: HTMLElement,
    scenario: ScenarioDefinition,
    initialState: GameState,
    callbacks: WorldCallbacks,
  ) {
    this.container = container;
    this.scenario = scenario;
    this.state = initialState;
    this.callbacks = callbacks;

    const preset = GRAPHICS_PRESETS[this.presetId];

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#9ec9ea', 0.01 * preset.fogMultiplier);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(preset.fovBase, w / h, 0.1, preset.drawDistance);

    const startLoc = scenario.locations.find((l) => l.id === initialState.currentLocationId) ?? scenario.locations[0];
    this.camera.position.set(startLoc.position.x + 6, 1.72, startLoc.position.z + 10);
    this.yaw = Math.atan2(startLoc.position.x - this.camera.position.x, -4 - this.camera.position.z) + Math.PI;
    this.lastLocationId = startLoc.id;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap));
    this.renderer.shadowMap.enabled = preset.enableShadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = preset.exposure;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Real-time procedural PMREM Image-Based Lighting & Reflections
    this.ibl = new EnvironmentIBL(this.renderer);
    this.ibl.update(this.scene, initialState.clock.hour, initialState.clock.weather, this.options.enableIBLReflections);

    this.hemiLight = new THREE.HemisphereLight('#d9eeff', '#4b5563', 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff3d6', 2.05);
    this.sunLight.position.set(32, 48, 22);
    this.sunLight.castShadow = preset.enableShadows;
    this.sunLight.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 140;
    const d = 50;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.built = buildWorld(this.scene, scenario);

    // Animated expanding water ripples on puddles & park fountain
    const ringGeo = new THREE.RingGeometry(0.18, 0.24, 24);
    for (let i = 0; i < this.built.puddles.length; i++) {
      const p = this.built.puddles[i];
      const rMat = new THREE.MeshBasicMaterial({
        color: '#dbeafe',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, rMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.position.x, 0.045, p.position.z);
      this.scene.add(ring);
      this.rippleRings.push({ mesh: ring, phase: i * 0.65, maxScale: 4.5 });
    }

    // Initialize rigid-body physics world with sound & shatter callbacks
    this.physics = new PhysicsWorld(this.scene, {
      onImpact: (mat, speed) => audioEngine.playImpact(mat, speed),
      onShatter: (label) => {
        audioEngine.playGlassShatter();
        this.callbacks.onPhysicsToast?.(`${label} shattered into glass shards!`);
      },
    });
    for (const body of this.built.initialPhysicsBodies) {
      this.physics.addBody(body);
    }

    for (const npc of scenario.npcs) {
      const visual = createNpcVisual(npc);
      const rt = initialState.npcStates[npc.id];
      visual.root.position.set(
        rt?.position.x ?? npc.schedule[0]?.spotOffset?.x ?? 0,
        0,
        rt?.position.z ?? npc.schedule[0]?.spotOffset?.z ?? 0,
      );
      this.scene.add(visual.root);
      this.npcVisuals.set(npc.id, visual);
      this.built.interactables.push(visual.root);
    }

    const topItem = getClothingById(initialState.player.topId);
    this.hands = new FirstPersonHands(initialState.player.skinTone, topItem?.color ?? '#1e3a5f');
    this.camera.add(this.hands.group);
    this.scene.add(this.camera);

    this.bindEvents();
    this.animate();
  }

  applyGraphicsPreset(id: GraphicsPresetId) {
    this.applyGraphicsOptions(buildOptionsFromPreset(id));
  }

  applyGraphicsOptions(opts: GraphicsOptions) {
    this.options = opts;
    this.presetId = opts.preset;
    const p = GRAPHICS_PRESETS[opts.preset];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.pixelRatioCap));
    this.renderer.shadowMap.enabled = opts.enableShadows;
    this.renderer.toneMappingExposure = p.exposure;
    this.sunLight.castShadow = opts.enableShadows;
    this.sunLight.shadow.mapSize.set(opts.shadowMapSize, opts.shadowMapSize);
    this.sunLight.shadow.map?.dispose();
    this.sunLight.shadow.map = null;
    this.camera.far = opts.drawDistance;
    this.camera.updateProjectionMatrix();
    this.built.weatherParticles.geometry.setDrawRange(0, Math.min(1400, opts.weatherParticleCount));
    this.ibl.update(this.scene, this.state.clock.hour, this.state.clock.weather, opts.enableIBLReflections);
  }

  updateState(state: GameState, paused: boolean, phoneOpen: boolean) {
    this.state = state;
    this.paused = paused;
    this.phoneOpen = phoneOpen;
    const topItem = getClothingById(state.player.topId);
    this.hands.setAppearance(state.player.skinTone, topItem?.color ?? '#1e3a5f');
    audioEngine.setWeatherAmbience(state.clock.weather);
  }

  teleportToLocation(locationId: string) {
    const loc = this.scenario.locations.find((l) => l.id === locationId);
    if (!loc) return;
    this.camera.position.set(loc.position.x, 1.72, loc.position.z + (loc.id === 'home' ? 7 : 8.5));
    this.yaw = 0;
    this.pitch = -0.04;
    this.lastLocationId = loc.id;
    this.callbacks.onLocationChange(loc.id);
  }

  teleportToPhysicsSandbox() {
    const homeLoc = this.scenario.locations.find((l) => l.id === 'home') ?? this.scenario.locations[0];
    this.camera.position.set(homeLoc.position.x + 9.2, 1.72, homeLoc.position.z + 2.4);
    this.yaw = 0.08;
    this.pitch = -0.22;
    this.callbacks.onPhysicsToast?.('Physics Test Area: Press E to grab, E again to throw! (Glass Vase shatters)');
  }

  capturePhoto(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/jpeg', 0.78);
  }

  triggerHandInteract() {
    this.hands.triggerInteract();
  }

  setVirtualMove(forward: number, strafe: number) {
    this.virtualForward = forward;
    this.virtualStrafe = strafe;
  }

  private detectSurface(x: number, z: number): SurfaceMaterial {
    const hb = this.built.homeBounds;
    if (x >= hb.minX && x <= hb.maxX && z >= hb.minZ && z <= hb.maxZ) return 'wood';
    if (Math.abs(x) < 3.8 || Math.abs(z) < 3.8) return 'asphalt';
    if (Math.abs(x) < 5.9 || Math.abs(z) < 5.9) return 'concrete';
    const pitchLoc = this.scenario.locations.find((l) => l.id === 'pitch');
    if (pitchLoc && Math.abs(x - pitchLoc.position.x) < 12 && Math.abs(z - pitchLoc.position.z) < 7.5) return 'turf';
    return 'grass';
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = e.key.toLowerCase();
    this.keys.add(k);
    if (!this.paused && (k === 'e' || k === 'f')) {
      if (this.physics.heldBodyId) {
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
        const dropped = this.physics.drop(fwd, 9.5);
        if (dropped) {
          this.hands.triggerInteract();
          this.callbacks.onPhysicsToast?.(`Threw ${dropped.label}`);
        }
        return;
      }
      if (this.activeHover) this.triggerInteractTarget(this.activeHover);
    }
    if (!this.paused && k === 'g' && this.physics.heldBodyId) {
      const dropped = this.physics.drop();
      if (dropped) this.callbacks.onPhysicsToast?.(`Dropped ${dropped.label}`);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.paused || e.button !== 0) return;
    audioEngine.unlock();
    this.isDragging = true;
    this.lastMouse = { x: e.clientX, y: e.clientY };
    if (document.pointerLockElement === this.renderer.domElement && this.activeHover) {
      this.triggerInteractTarget(this.activeHover);
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.paused) return;
    if (document.pointerLockElement === this.renderer.domElement) {
      this.yaw -= e.movementX * 0.0024;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * 0.0022, -1.0, 1.0);
    } else if (this.isDragging) {
      const dx = e.clientX - this.lastMouse.x;
      const dy = e.clientY - this.lastMouse.y;
      this.lastMouse = { x: e.clientX, y: e.clientY };
      this.yaw -= dx * 0.0042;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0038, -1.0, 1.0);
    }
  };

  private onMouseUp = () => { this.isDragging = false; };

  private onTouchStart = (e: TouchEvent) => {
    if (this.paused || this.touchId !== null) return;
    audioEngine.unlock();
    const t = e.changedTouches[0];
    if (!t) return;
    this.touchId = t.identifier;
    this.lastTouch = { x: t.clientX, y: t.clientY };
  };

  private onTouchMove = (e: TouchEvent) => {
    if (this.paused || this.touchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.touchId) {
        const dx = t.clientX - this.lastTouch.x;
        const dy = t.clientY - this.lastTouch.y;
        this.lastTouch = { x: t.clientX, y: t.clientY };
        this.yaw -= dx * 0.0052;
        this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0046, -1.0, 1.0);
        break;
      }
    }
  };

  private onTouchEnd = (e: TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.touchId) {
        this.touchId = null;
        break;
      }
    }
  };

  private onDoubleClick = () => {
    if (this.paused) return;
    try { this.renderer.domElement.requestPointerLock?.(); } catch {}
  };

  private onResize = () => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.addEventListener('dblclick', this.onDoubleClick);
    this.renderer.domElement.addEventListener('touchstart', this.onTouchStart, { passive: true });
    this.renderer.domElement.addEventListener('touchmove', this.onTouchMove, { passive: true });
    this.renderer.domElement.addEventListener('touchend', this.onTouchEnd, { passive: true });
    this.renderer.domElement.addEventListener('touchcancel', this.onTouchEnd, { passive: true });
  }

  private triggerInteractTarget(target: InteractableTarget) {
    this.hands.triggerInteract();
    if (target.kind === 'door') {
      const doorObj = this.built.doors.find(
        (d) => target.id === `door_${this.built.doors.indexOf(d)}`,
      );
      if (doorObj) {
        doorObj.isOpen = !doorObj.isOpen;
        audioEngine.playDoorCreak();
      }
      return;
    }
    if (target.kind === 'ball') {
      const fwd = new THREE.Vector3(0, 0.35, -1).applyEuler(new THREE.Euler(0, this.yaw, 0));
      this.physics.applyImpulse('football', fwd.multiplyScalar(5.8));
      audioEngine.playImpact('rubber', 4.5);
      this.callbacks.onInteract(target);
      return;
    }
    if ((target as { kind: string }).kind === 'physics_prop') {
      const ok = this.physics.grab(target.id);
      if (ok) {
        audioEngine.playInteract();
        this.callbacks.onPhysicsToast?.(`Carrying ${target.label.replace('Grab / Throw ', '')} • [E] Throw  [G] Drop`);
      }
      return;
    }
    audioEngine.playInteract();
    this.callbacks.onInteract(target);
  }

  private updateLighting(hour: number, weather: string, dt: number) {
    const preset = GRAPHICS_PRESETS[this.presetId];
    const isNight = hour < 6 || hour >= 20.5;
    const isGolden = (hour >= 6 && hour < 8.5) || (hour >= 17.5 && hour < 20.5);
    const isWet = weather === 'Rain' || weather === 'HeavyRain' || weather === 'Thunderstorm';
    const isFog = weather === 'Fog';

    let skyColor = '#7cc2f5';
    let fogColor = '#a7cde8';
    let fogDensity = 0.0085;
    let sunIntensity = 2.1;
    let sunColor = '#fff7e6';
    let hemiIntensity = 0.92;

    if (weather === 'Thunderstorm') {
      skyColor = '#1e293b';
      fogColor = '#283548';
      fogDensity = 0.022;
      sunIntensity = 0.42;
      sunColor = '#94a3b8';
      hemiIntensity = 0.48;
      // Lightning flashes & thunder rumble
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 1.0;
        this.lightningTimer = 7 + Math.random() * 10;
        setTimeout(() => audioEngine.playThunder(), 450);
      }
    } else if (isNight) {
      skyColor = '#0c162b';
      fogColor = '#101d36';
      fogDensity = 0.014;
      sunIntensity = 0.35;
      sunColor = '#93c5fd';
      hemiIntensity = 0.38;
    } else if (isGolden || weather === 'GoldenHour') {
      skyColor = '#f59e62';
      fogColor = '#e2a77f';
      fogDensity = 0.01;
      sunIntensity = 1.72;
      sunColor = '#ffd08a';
      hemiIntensity = 0.72;
    } else if (isFog) {
      skyColor = '#cbd5e1';
      fogColor = '#cbd5e1';
      fogDensity = 0.036;
      sunIntensity = 0.9;
      sunColor = '#e2e8f0';
      hemiIntensity = 0.85;
    } else if (isWet || weather === 'Cloudy') {
      skyColor = '#5b6c82';
      fogColor = '#667588';
      fogDensity = weather === 'HeavyRain' ? 0.021 : 0.015;
      sunIntensity = weather === 'HeavyRain' ? 0.65 : 0.88;
      sunColor = '#cbd5e1';
      hemiIntensity = 0.65;
    }

    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4.5);
    (this.built.skyBackdrop.material as THREE.MeshBasicMaterial).color.set(skyColor);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(fogColor);
      this.scene.fog.density = fogDensity * preset.fogMultiplier;
    }
    this.sunLight.intensity = sunIntensity + this.lightningFlash * 5.0;
    this.sunLight.color.set(this.lightningFlash > 0.2 ? '#e0f2fe' : sunColor);
    this.hemiLight.intensity = hemiIntensity + this.lightningFlash * 1.4;

    const sunAngle = ((hour - 6) / 12) * Math.PI;
    this.sunLight.position.set(
      Math.cos(sunAngle) * 44,
      Math.max(8, Math.sin(sunAngle) * 48),
      22,
    );

    // Update real-time PMREM environment map for reflections
    this.ibl.update(this.scene, hour, weather, this.options.enableIBLReflections);

    // Wet road sheen & reflective puddles during rain
    const targetRoughness = isWet ? 0.16 : 0.88;
    const targetMetal = isWet ? 0.58 : 0.06;
    this.built.roadMat.roughness = THREE.MathUtils.lerp(this.built.roadMat.roughness, targetRoughness, dt * 1.6);
    this.built.roadMat.metalness = THREE.MathUtils.lerp(this.built.roadMat.metalness, targetMetal, dt * 1.6);
    const puddleAlphaTarget = isWet && this.options.enablePuddles ? 0.72 : 0.0;
    for (const p of this.built.puddles) {
      const mat = p.material as THREE.MeshStandardMaterial;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, puddleAlphaTarget, dt * 1.5);
    }

    // Expanding raindrop ripples on puddles
    for (const rr of this.rippleRings) {
      const mat = rr.mesh.material as THREE.MeshBasicMaterial;
      if (isWet && this.options.enablePuddles && this.options.enableWeatherEffects) {
        rr.phase = (rr.phase + dt * 0.95) % 1.0;
        const sc = 0.4 + rr.phase * rr.maxScale;
        rr.mesh.scale.set(sc, sc, 1);
        mat.opacity = (1.0 - rr.phase) * 0.42;
      } else {
        mat.opacity = 0;
      }
    }

    // Streetlamps & warm windows
    const lampOn = isNight || isGolden || isWet || isFog;
    for (const light of this.built.streetLampLights) {
      light.intensity = isNight ? 2.5 : weather === 'Thunderstorm' ? 2.0 : isGolden ? 1.15 : isWet ? 0.7 : 0;
    }
    for (const mat of this.built.windowMats) {
      mat.emissiveIntensity = isNight ? 0.9 : isGolden ? 0.42 : isWet ? 0.3 : 0.08;
    }
    for (const b of this.built.lampBulbMats) {
      b.color.set(lampOn ? '#fde68a' : '#94a3b8');
    }

    // Weather precipitation
    const showPrecip = this.options.enableWeatherEffects && (isWet || weather === 'Snow');
    this.built.weatherParticles.visible = showPrecip;
    if (showPrecip) {
      const pMat = this.built.weatherParticles.material as THREE.PointsMaterial;
      pMat.color.set(weather === 'Snow' ? '#ffffff' : '#bfdbfe');
      pMat.size = weather === 'Snow' ? 0.24 : weather === 'HeavyRain' || weather === 'Thunderstorm' ? 0.17 : 0.13;
    }
  }

  private animate = () => {
    if (this.destroyed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    const preset = GRAPHICS_PRESETS[this.presetId];
    let moveSpeed = 0;
    const running = this.keys.has('shift') || this.state.isDriving;

    if (!this.paused) {
      const keyForward = (this.keys.has('w') || this.keys.has('arrowup') ? 1 : 0) - (this.keys.has('s') || this.keys.has('arrowdown') ? 1 : 0);
      const keyStrafe = (this.keys.has('d') || this.keys.has('arrowright') ? 1 : 0) - (this.keys.has('a') || this.keys.has('arrowleft') ? 1 : 0);
      const forward = keyForward !== 0 ? keyForward : this.virtualForward;
      const strafe = keyStrafe !== 0 ? keyStrafe : this.virtualStrafe;

      if (this.state.isDriving) {
        // Vehicle Physics: acceleration, braking, steering, tyre friction & suspension bob
        const accel = forward * 16.0;
        this.carSpeed += accel * dt;
        const drag = Math.exp(-dt * (forward === 0 ? 2.6 : 0.8));
        this.carSpeed = THREE.MathUtils.clamp(this.carSpeed * drag, -6.5, 16.5);
        this.carSteer = THREE.MathUtils.lerp(this.carSteer, -strafe * 1.45, dt * 6);
        if (Math.abs(this.carSpeed) > 0.35) {
          this.yaw += this.carSteer * dt * Math.sign(this.carSpeed) * Math.min(1, Math.abs(this.carSpeed) / 5);
        }
        const fwd = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, this.yaw, 0));
        const nextX = THREE.MathUtils.clamp(this.camera.position.x + fwd.x * this.carSpeed * dt, -46, 46);
        const nextZ = THREE.MathUtils.clamp(this.camera.position.z + fwd.z * this.carSpeed * dt, -46, 46);
        const hitsBox = (x: number, z: number) =>
          this.built.colliders.some((c) => x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ);
        if (!hitsBox(nextX, this.camera.position.z)) this.camera.position.x = nextX;
        else this.carSpeed *= -0.35;
        if (!hitsBox(this.camera.position.x, nextZ)) this.camera.position.z = nextZ;
        else this.carSpeed *= -0.35;
        this.built.carGroup.position.set(this.camera.position.x, Math.sin(this.elapsed * 14) * Math.abs(this.carSpeed) * 0.0025, this.camera.position.z);
        this.built.carGroup.rotation.y = this.yaw + Math.PI / 2;
        moveSpeed = Math.abs(this.carSpeed);
      } else if ((forward !== 0 || strafe !== 0) && !this.state.isSitting) {
        this.carSpeed = 0;
        const speed = this.keys.has('shift') ? 8.2 : 4.8;
        const dir = new THREE.Vector3(strafe, 0, -forward).normalize();
        dir.applyEuler(new THREE.Euler(0, this.yaw, 0));
        const nextX = THREE.MathUtils.clamp(this.camera.position.x + dir.x * speed * dt, -46, 46);
        const nextZ = THREE.MathUtils.clamp(this.camera.position.z + dir.z * speed * dt, -46, 46);
        const hitsBox = (x: number, z: number) =>
          this.built.colliders.some((c) => x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ);
        if (!hitsBox(nextX, this.camera.position.z)) this.camera.position.x = nextX;
        if (!hitsBox(this.camera.position.x, nextZ)) this.camera.position.z = nextZ;
        moveSpeed = speed;

        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          const surface = this.detectSurface(this.camera.position.x, this.camera.position.z);
          audioEngine.playFootstep(this.keys.has('shift'), surface);
          this.stepTimer = this.keys.has('shift') ? 0.34 : 0.48;
        }
      }
    }

    // Indoor acoustic occlusion check
    const hb = this.built.homeBounds;
    const isIndoor =
      this.camera.position.x >= hb.minX &&
      this.camera.position.x <= hb.maxX &&
      this.camera.position.z >= hb.minZ &&
      this.camera.position.z <= hb.maxZ;
    audioEngine.setIndoorOcclusion(isIndoor);

    // Smooth camera height + natural head-bob
    const targetHeight = this.state.isSitting ? 1.12 : this.state.isDriving ? 1.86 : 1.72;
    const bob = moveSpeed > 0.2 && !this.state.isDriving ? Math.sin(this.elapsed * (running ? 11 : 7)) * 0.045 : 0;
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetHeight + bob, dt * 8);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    const targetFov = this.state.isDriving
      ? preset.fovBase + Math.min(10, moveSpeed * 0.65)
      : this.paused && this.options.enableCinematicCamera
        ? preset.fovBase - 6
        : moveSpeed > 6 ? preset.fovBase + 4 : preset.fovBase;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 6);
      this.camera.updateProjectionMatrix();
    }

    this.hands.update(dt, this.elapsed, moveSpeed, running, this.phoneOpen, this.state.isDriving);

    for (const d of this.built.doors) {
      const target = d.isOpen ? d.openYaw : d.closedYaw;
      d.mesh.rotation.y = THREE.MathUtils.lerp(d.mesh.rotation.y, target, dt * 7);
    }

    // Curtain cloth sway driven by real fabric physics profile (cotton)
    const windSpeed =
      this.state.clock.weather === 'Thunderstorm' ? 9.5 :
      this.state.clock.weather === 'Windy' ? 7.0 :
      this.state.clock.weather === 'HeavyRain' ? 5.2 : 1.8;
    for (let i = 0; i < this.built.curtains.length; i++) {
      this.built.curtains[i].rotation.x = this.options.enableClothAndHair
        ? computeClothSway('cotton', windSpeed, this.elapsed, i * 1.3)
        : 0;
    }

    this.built.fountainRing.position.y = 0.56 + Math.sin(this.elapsed * 3) * 0.025;
    const swayAmp = this.state.clock.weather === 'Thunderstorm' ? 0.06 : this.state.clock.weather === 'Windy' ? 0.045 : 0.012;
    for (let i = 0; i < this.built.trees.length; i++) {
      this.built.trees[i].rotation.z = Math.sin(this.elapsed * 1.4 + i) * swayAmp;
    }

    // Step Rigid-Body Physics Engine
    this.physics.step(dt, this.built.colliders, this.camera, this.yaw, preset.maxPhysicsBodies);

    // Precipitation & drifting wind leaves
    if (this.built.weatherParticles.visible) {
      const posAttr = this.built.weatherParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
      const fallSpeed =
        this.state.clock.weather === 'Snow' ? 2.4 :
        this.state.clock.weather === 'HeavyRain' || this.state.clock.weather === 'Thunderstorm' ? 24.0 : 18.0;
      const windX = this.state.clock.weather === 'Thunderstorm' ? 4.5 : this.state.clock.weather === 'Windy' ? 2.6 : 0.4;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - fallSpeed * dt;
        let x = posAttr.getX(i) + windX * dt;
        if (y < 0) y = 26;
        if (x > 45) x = -45;
        posAttr.setY(i, y);
        posAttr.setX(i, x);
      }
      posAttr.needsUpdate = true;
    }

    const leafAttr = this.built.leafParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
    const leafWind = this.state.clock.weather === 'Windy' || this.state.clock.weather === 'Thunderstorm' ? 3.2 : 0.85;
    for (let i = 0; i < leafAttr.count; i++) {
      let y = leafAttr.getY(i) - 0.65 * dt;
      let x = leafAttr.getX(i) + leafWind * dt;
      if (y < 0.2) y = 12 + Math.random() * 4;
      if (x > 36) x = -36;
      leafAttr.setY(i, y);
      leafAttr.setX(i, x);
    }
    leafAttr.needsUpdate = true;

    for (const [npcId, visual] of this.npcVisuals.entries()) {
      const rt = this.state.npcStates[npcId];
      if (!rt) continue;
      updateNpcVisual(visual, rt.targetPosition, this.camera.position, rt.mood, this.state.clock.weather, dt, this.elapsed);
    }

    this.updateLighting(this.state.clock.hour, this.state.clock.weather, dt);

    let nearest = this.scenario.locations[0];
    let nearestDist = Infinity;
    for (const loc of this.scenario.locations) {
      const dist = Math.hypot(this.camera.position.x - loc.position.x, this.camera.position.z - loc.position.z);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = loc;
      }
    }
    if (nearest.id !== this.lastLocationId) {
      this.lastLocationId = nearest.id;
      this.callbacks.onLocationChange(nearest.id);
    }

    if (!this.paused) {
      this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
      const hits = this.raycaster.intersectObjects(this.built.interactables, true);
      let found: InteractableTarget | null = null;
      for (const hit of hits) {
        if (hit.distance > 7.5) break;
        let obj: THREE.Object3D | null = hit.object;
        while (obj && !obj.userData?.interactKind) obj = obj.parent;
        if (obj?.userData?.interactKind) {
          const ud = obj.userData;
          found = {
            id: ud.bodyId ?? (ud.interactKind === 'door' ? `door_${ud.doorIndex}` : ud.npcId ?? ud.interactKind),
            kind: ud.interactKind,
            label: ud.label,
            hint: ud.hint ?? '',
            npcId: ud.npcId,
            position: { x: hit.point.x, y: hit.point.y, z: hit.point.z },
          };
          break;
        }
      }
      if (found?.id !== this.activeHover?.id) {
        this.activeHover = found;
        this.callbacks.onHoverTarget(found);
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.removeEventListener('dblclick', this.onDoubleClick);
    this.renderer.domElement.removeEventListener('touchstart', this.onTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.onTouchMove);
    this.renderer.domElement.removeEventListener('touchend', this.onTouchEnd);
    this.renderer.domElement.removeEventListener('touchcancel', this.onTouchEnd);
    this.ibl.dispose();
    this.renderer.dispose();
  }
}
