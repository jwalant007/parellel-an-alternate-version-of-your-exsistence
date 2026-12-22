import * as THREE from 'three';
import {
  GameState,
  InteractableTarget,
  ScenarioDefinition,
} from '../types/game';
import { getClothingById } from '../data/wardrobe';
import { audioEngine } from '../core/audioEngine';
import { buildWorld, BuiltWorld } from './WorldBuilder';
import { createNpcVisual, NpcVisual, updateNpcVisual } from './NpcRenderer';
import { FirstPersonHands } from './FirstPersonHands';

export interface WorldCallbacks {
  onHoverTarget: (target: InteractableTarget | null) => void;
  onInteract: (target: InteractableTarget) => void;
  onLocationChange: (locationId: string) => void;
}

export class WorldEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private built: BuiltWorld;
  private npcVisuals: Map<string, NpcVisual> = new Map();
  private hands: FirstPersonHands;
  private scenario: ScenarioDefinition;
  private state: GameState;
  private callbacks: WorldCallbacks;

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
  private ballVel = new THREE.Vector3();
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

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#9ec9ea', 0.011);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(68, w / h, 0.1, 240);

    const startLoc = scenario.locations.find((l) => l.id === initialState.currentLocationId) ?? scenario.locations[0];
    this.camera.position.set(startLoc.position.x + 6, 1.72, startLoc.position.z + 10);
    this.yaw = Math.atan2(startLoc.position.x - this.camera.position.x, -4 - this.camera.position.z) + Math.PI;
    this.lastLocationId = startLoc.id;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.hemiLight = new THREE.HemisphereLight('#d9eeff', '#4b5563', 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff3d6', 2.0);
    this.sunLight.position.set(32, 48, 22);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 140;
    const d = 48;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);

    this.built = buildWorld(this.scene, scenario);

    // Build NPC visuals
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

    // First-person hands attached to camera
    const topItem = getClothingById(initialState.player.topId);
    this.hands = new FirstPersonHands(initialState.player.skinTone, topItem?.color ?? '#1e3a5f');
    this.camera.add(this.hands.group);
    this.scene.add(this.camera);

    this.bindEvents();
    this.animate();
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

  capturePhoto(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/jpeg', 0.72);
  }

  triggerHandInteract() {
    this.hands.triggerInteract();
  }

  setVirtualMove(forward: number, strafe: number) {
    this.virtualForward = forward;
    this.virtualStrafe = strafe;
  }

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

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = e.key.toLowerCase();
    this.keys.add(k);
    if (!this.paused && (k === 'e' || k === 'f') && this.activeHover) {
      this.triggerInteractTarget(this.activeHover);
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

  private onMouseUp = () => {
    this.isDragging = false;
  };

  private onDoubleClick = () => {
    if (this.paused) return;
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Fallback drag-look already works
    }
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
        audioEngine.playInteract();
      }
      return;
    }
    if (target.kind === 'ball') {
      const fwd = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, this.yaw, 0));
      this.ballVel.copy(fwd.multiplyScalar(7.5));
      this.ballVel.y = 2.4;
    }
    audioEngine.playInteract();
    this.callbacks.onInteract(target);
  }

  private updateLighting(hour: number, weather: string) {
    const isNight = hour < 6 || hour >= 20.5;
    const isGolden = (hour >= 6 && hour < 8.5) || (hour >= 17.5 && hour < 20.5);
    const rainy = weather === 'Rain' || weather === 'Cloudy';

    let skyColor = '#7cc2f5';
    let fogColor = '#a7cde8';
    let sunIntensity = 2.1;
    let sunColor = '#fff7e6';
    let hemiIntensity = 0.9;

    if (isNight) {
      skyColor = '#0c162b';
      fogColor = '#101d36';
      sunIntensity = 0.35;
      sunColor = '#93c5fd';
      hemiIntensity = 0.38;
    } else if (isGolden || weather === 'GoldenHour') {
      skyColor = '#f59e62';
      fogColor = '#e2a77f';
      sunIntensity = 1.65;
      sunColor = '#ffd08a';
      hemiIntensity = 0.7;
    } else if (rainy) {
      skyColor = '#5b6c82';
      fogColor = '#667588';
      sunIntensity = 0.85;
      sunColor = '#cbd5e1';
      hemiIntensity = 0.65;
    }

    (this.built.skyBackdrop.material as THREE.MeshBasicMaterial).color.set(skyColor);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(fogColor);
      this.scene.fog.density = rainy ? 0.018 : isNight ? 0.015 : 0.01;
    }
    this.sunLight.intensity = sunIntensity;
    this.sunLight.color.set(sunColor);
    this.hemiLight.intensity = hemiIntensity;

    const sunAngle = ((hour - 6) / 12) * Math.PI;
    this.sunLight.position.set(
      Math.cos(sunAngle) * 44,
      Math.max(8, Math.sin(sunAngle) * 48),
      22,
    );

    // Streetlamps & glowing windows at dusk/night
    const lampOn = isNight || isGolden || rainy;
    for (const light of this.built.streetLampLights) {
      light.intensity = isNight ? 2.4 : isGolden ? 1.1 : rainy ? 0.6 : 0;
    }
    for (const mat of this.built.windowMats) {
      mat.emissiveIntensity = isNight ? 0.85 : isGolden ? 0.4 : 0.08;
    }
    for (const b of this.built.lampBulbMats) {
      b.color.set(lampOn ? '#fde68a' : '#94a3b8');
    }

    // Weather particles
    const showPrecip = weather === 'Rain' || weather === 'Snow';
    this.built.weatherParticles.visible = showPrecip;
    if (showPrecip) {
      const pMat = this.built.weatherParticles.material as THREE.PointsMaterial;
      pMat.color.set(weather === 'Snow' ? '#ffffff' : '#bfdbfe');
      pMat.size = weather === 'Snow' ? 0.24 : 0.14;
    }
  }

  private animate = () => {
    if (this.destroyed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    // Movement
    let moveSpeed = 0;
    const running = this.keys.has('shift') || this.state.isDriving;
    if (!this.paused) {
      const keyForward = (this.keys.has('w') || this.keys.has('arrowup') ? 1 : 0) - (this.keys.has('s') || this.keys.has('arrowdown') ? 1 : 0);
      const keyStrafe = (this.keys.has('d') || this.keys.has('arrowright') ? 1 : 0) - (this.keys.has('a') || this.keys.has('arrowleft') ? 1 : 0);
      const forward = keyForward !== 0 ? keyForward : this.virtualForward;
      const strafe = keyStrafe !== 0 ? keyStrafe : this.virtualStrafe;
      const speed = this.state.isDriving ? 14.0 : this.keys.has('shift') ? 8.2 : 4.8;
      if ((forward !== 0 || strafe !== 0) && !this.state.isSitting) {
        const dir = new THREE.Vector3(strafe, 0, -forward).normalize();
        dir.applyEuler(new THREE.Euler(0, this.yaw, 0));
        const nextX = THREE.MathUtils.clamp(this.camera.position.x + dir.x * speed * dt, -46, 46);
        const nextZ = THREE.MathUtils.clamp(this.camera.position.z + dir.z * speed * dt, -46, 46);
        const hitsBox = (x: number, z: number) =>
          this.built.colliders.some((c) => x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ);
        if (!hitsBox(nextX, this.camera.position.z)) this.camera.position.x = nextX;
        if (!hitsBox(this.camera.position.x, nextZ)) this.camera.position.z = nextZ;
        moveSpeed = speed;

        if (this.state.isDriving) {
          this.built.carGroup.position.set(this.camera.position.x, 0, this.camera.position.z);
          this.built.carGroup.rotation.y = this.yaw + Math.PI / 2;
        }

        this.stepTimer -= dt;
        if (!this.state.isDriving && this.stepTimer <= 0) {
          audioEngine.playFootstep(this.keys.has('shift'));
          this.stepTimer = this.keys.has('shift') ? 0.34 : 0.48;
        }
      }
    }

    // Smooth eye height (sitting / standing / walking head-bob)
    const targetHeight = this.state.isSitting ? 1.12 : this.state.isDriving ? 1.85 : 1.72;
    const bob = moveSpeed > 0.2 && !this.state.isDriving ? Math.sin(this.elapsed * (running ? 11 : 7)) * 0.045 : 0;
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetHeight + bob, dt * 8);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    const targetFov = this.state.isDriving ? 75 : moveSpeed > 6 ? 72 : 68;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 6);
      this.camera.updateProjectionMatrix();
    }

    // Hands animation
    this.hands.update(dt, this.elapsed, moveSpeed, running, this.phoneOpen, this.state.isDriving);

    // Doors animation
    for (const d of this.built.doors) {
      const target = d.isOpen ? d.openYaw : d.closedYaw;
      d.mesh.rotation.y = THREE.MathUtils.lerp(d.mesh.rotation.y, target, dt * 7);
    }

    // Fountain shimmer & tree sway
    this.built.fountainRing.position.y = 0.56 + Math.sin(this.elapsed * 3) * 0.025;
    const swayAmp = this.state.clock.weather === 'Windy' ? 0.045 : 0.012;
    for (let i = 0; i < this.built.trees.length; i++) {
      this.built.trees[i].rotation.z = Math.sin(this.elapsed * 1.4 + i) * swayAmp;
    }

    // Kickable soccer ball physics
    if (this.ballVel.lengthSq() > 0.01) {
      this.built.soccerBall.position.addScaledVector(this.ballVel, dt);
      this.ballVel.y -= 9.5 * dt;
      if (this.built.soccerBall.position.y < 0.34) {
        this.built.soccerBall.position.y = 0.34;
        this.ballVel.y *= -0.45;
        this.ballVel.x *= 0.85;
        this.ballVel.z *= 0.85;
      }
      this.built.soccerBall.rotation.x += this.ballVel.z * dt * 2;
      this.built.soccerBall.rotation.z -= this.ballVel.x * dt * 2;
    }

    // Precip particles
    if (this.built.weatherParticles.visible) {
      const posAttr = this.built.weatherParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
      const fallSpeed = this.state.clock.weather === 'Snow' ? 2.4 : 18.0;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - fallSpeed * dt;
        if (y < 0) y = 26;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    // Update NPCs
    for (const [npcId, visual] of this.npcVisuals.entries()) {
      const rt = this.state.npcStates[npcId];
      if (!rt) continue;
      updateNpcVisual(visual, rt.targetPosition, this.camera.position, rt.mood, dt, this.elapsed);
    }

    // Dynamic lighting
    this.updateLighting(this.state.clock.hour, this.state.clock.weather);

    // Detect player location change
    let nearest = this.scenario.locations[0];
    let nearestDist = Infinity;
    for (const loc of this.scenario.locations) {
      const d = Math.hypot(this.camera.position.x - loc.position.x, this.camera.position.z - loc.position.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = loc;
      }
    }
    if (nearest.id !== this.lastLocationId) {
      this.lastLocationId = nearest.id;
      this.callbacks.onLocationChange(nearest.id);
    }

    // Raycast crosshair interaction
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
            id: ud.interactKind === 'door' ? `door_${ud.doorIndex}` : ud.npcId ?? ud.interactKind,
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
    this.renderer.dispose();
  }
}
