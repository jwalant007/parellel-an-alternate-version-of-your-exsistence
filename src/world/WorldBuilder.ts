import * as THREE from 'three';
import { ScenarioDefinition } from '../types/game';
import {
  createAsphaltTextures,
  createBrickTextures,
  createConcreteTextures,
  createGrassTextures,
  createStuccoWallTextures,
  createTurfTextures,
  createWoodPlankTextures,
} from './ProceduralTextures';
import { RigidBodyItem } from './PhysicsEngine';

export interface WorldCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface BuiltWorld {
  interactables: THREE.Object3D[];
  colliders: WorldCollider[];
  doors: Array<{ mesh: THREE.Object3D; closedYaw: number; openYaw: number; isOpen: boolean }>;
  windowMats: THREE.MeshStandardMaterial[];
  streetLampLights: THREE.PointLight[];
  lampBulbMats: THREE.MeshBasicMaterial[];
  carGroup: THREE.Group;
  soccerBall: THREE.Mesh;
  fountainRing: THREE.Mesh;
  trees: THREE.Group[];
  curtains: THREE.Mesh[];
  puddles: THREE.Mesh[];
  roadMat: THREE.MeshStandardMaterial;
  weatherParticles: THREE.Points;
  leafParticles: THREE.Points;
  skyBackdrop: THREE.Mesh;
  groundMat: THREE.MeshStandardMaterial;
  homeBounds: WorldCollider;
  initialPhysicsBodies: RigidBodyItem[];
}

function makeSignSprite(text: string, accent = '#38bdf8'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 80;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.beginPath();
    ctx.roundRect(10, 10, 364, 60, 14);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 24px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text.slice(0, 24), 192, 48);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(5.4, 1.15, 1);
  return sprite;
}

export function buildWorld(scene: THREE.Scene, scenario: ScenarioDefinition): BuiltWorld {
  const interactables: THREE.Object3D[] = [];
  const colliders: WorldCollider[] = [];
  const doors: BuiltWorld['doors'] = [];
  const windowMats: THREE.MeshStandardMaterial[] = [];
  const streetLampLights: THREE.PointLight[] = [];
  const lampBulbMats: THREE.MeshBasicMaterial[] = [];
  const trees: THREE.Group[] = [];
  const curtains: THREE.Mesh[] = [];
  const puddles: THREE.Mesh[] = [];
  const initialPhysicsBodies: RigidBodyItem[] = [];

  const addBoxCollider = (cx: number, cz: number, width: number, depth: number, pad = 0.65) => {
    colliders.push({
      minX: cx - width / 2 - pad,
      maxX: cx + width / 2 + pad,
      minZ: cz - depth / 2 - pad,
      maxZ: cz + depth / 2 + pad,
    });
  };

  const themePalette =
    scenario.worldTheme === 'spain-academy'
      ? { ground: '#6f8f48', wallA: '#f5efe2', wallB: '#e6d5b8', roof: '#b45309', accent: '#ef4444' }
      : scenario.worldTheme === 'university-quad'
        ? { ground: '#467442', wallA: '#cbd5e1', wallB: '#94a3b8', roof: '#334155', accent: '#38bdf8' }
        : scenario.worldTheme === 'custom-city'
          ? { ground: '#4b6b4c', wallA: '#e2e8f0', wallB: '#cbd5e1', roof: '#1e293b', accent: scenario.accentColor }
          : { ground: '#4f7a44', wallA: '#ede4d5', wallB: '#cbd5e1', roof: '#475569', accent: '#f59e0b' };

  // Procedural PBR Texture Sets (high visual depth, 0 external downloads!)
  const grassTex = createGrassTextures(themePalette.ground, 22);
  const asphaltTex = createAsphaltTextures(12, 1);
  const concreteTex = createConcreteTextures(16, 1);
  const woodTex = createWoodPlankTextures(3, 3);
  const stuccoA = createStuccoWallTextures(themePalette.wallA, 2, 1);
  const stuccoB = createStuccoWallTextures(themePalette.wallB, 4, 2);
  const brickTex = createBrickTextures('#9a3412', 4, 2);
  const turfTex = createTurfTextures(5, 3);

  // Sky gradient dome
  const skyGeo = new THREE.SphereGeometry(180, 28, 18);
  const skyMat = new THREE.MeshBasicMaterial({ color: '#7cc2f5', side: THREE.BackSide, depthWrite: false });
  const skyBackdrop = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyBackdrop);

  // Textured Ground plane
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex.map,
    bumpMap: grassTex.bumpMap,
    bumpScale: 0.08,
    roughness: 0.94,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Textured Asphalt road network
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex.map,
    bumpMap: asphaltTex.bumpMap,
    bumpScale: 0.05,
    roughness: 0.88,
    metalness: 0.06,
  });
  const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(110, 7.5), roadMat);
  roadEW.rotation.x = -Math.PI / 2;
  roadEW.position.set(0, 0.02, 0);
  roadEW.receiveShadow = true;
  scene.add(roadEW);

  const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 110), roadMat);
  roadNS.rotation.x = -Math.PI / 2;
  roadNS.position.set(0, 0.021, 0);
  roadNS.receiveShadow = true;
  scene.add(roadNS);

  // Sidewalks with concrete PBR texture
  const walkMat = new THREE.MeshStandardMaterial({
    map: concreteTex.map,
    bumpMap: concreteTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.9,
  });
  for (const offset of [-4.8, 4.8]) {
    const swEW = new THREE.Mesh(new THREE.PlaneGeometry(110, 2.1), walkMat);
    swEW.rotation.x = -Math.PI / 2;
    swEW.position.set(0, 0.015, offset);
    swEW.receiveShadow = true;
    scene.add(swEW);
    const swNS = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 110), walkMat);
    swNS.rotation.x = -Math.PI / 2;
    swNS.position.set(offset, 0.015, 0);
    swNS.receiveShadow = true;
    scene.add(swNS);
  }

  // Reflective rain puddles (appear dynamically during Rain / HeavyRain / Thunderstorm!)
  const puddleMat = new THREE.MeshStandardMaterial({
    color: '#64748b',
    roughness: 0.06,
    metalness: 0.92,
    transparent: true,
    opacity: 0.0,
  });
  const puddleSpots: Array<[number, number, number]> = [
    [-8, 1.4, 2.1], [6, -1.5, 1.8], [14, 1.2, 2.4], [-18, -1.3, 1.9],
    [1.4, 11, 2.0], [-1.5, -10, 1.7], [16, 16, 2.2], [-15, 14, 1.8],
  ];
  for (const [px, pz, rad] of puddleSpots) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(rad, 20), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(px, 0.036, pz);
    p.scale.set(1.3, 0.85, 1);
    scene.add(p);
    puddles.push(p);
  }

  // Dashed lane lines & Zebra crosswalks
  const dashMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0' });
  for (let i = -48; i <= 48; i += 6) {
    if (Math.abs(i) < 5) continue;
    const d1 = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.22), dashMat);
    d1.rotation.x = -Math.PI / 2;
    d1.position.set(i, 0.03, 0);
    scene.add(d1);
    const d2 = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 2.8), dashMat);
    d2.rotation.x = -Math.PI / 2;
    d2.position.set(0, 0.03, i);
    scene.add(d2);
  }
  for (let s = -2.6; s <= 2.6; s += 1.05) {
    const cwN = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.2), dashMat);
    cwN.rotation.x = -Math.PI / 2;
    cwN.position.set(s, 0.032, -5.2);
    scene.add(cwN);
    const cwS = cwN.clone();
    cwS.position.set(s, 0.032, 5.2);
    scene.add(cwS);
    const cwW = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), dashMat);
    cwW.rotation.x = -Math.PI / 2;
    cwW.position.set(-5.2, 0.032, s);
    scene.add(cwW);
    const cwE = cwW.clone();
    cwE.position.set(5.2, 0.032, s);
    scene.add(cwE);
  }

  const makeWindowMat = () => {
    const m = new THREE.MeshStandardMaterial({
      color: '#bfe3ff',
      emissive: '#fbbf24',
      emissiveIntensity: 0.08,
      roughness: 0.14,
      metalness: 0.65,
    });
    windowMats.push(m);
    return m;
  };

  const registerInteractable = (
    mesh: THREE.Object3D,
    kind: string,
    label: string,
    hint: string,
    extra: Record<string, unknown> = {},
  ) => {
    mesh.userData = { interactKind: kind, label, hint, ...extra };
    interactables.push(mesh);
  };

  const addDoor = (parent: THREE.Group, x: number, z: number, color = '#78350f', label = 'Open / Close Door') => {
    const pivot = new THREE.Group();
    pivot.position.set(x - 0.65, 0, z);
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 2.45, 0.14),
      new THREE.MeshStandardMaterial({ map: woodTex.map, color, roughness: 0.65 }),
    );
    leaf.position.set(0.65, 1.225, 0);
    leaf.castShadow = true;
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.85, roughness: 0.18 }),
    );
    knob.position.set(1.12, 1.15, 0.1);
    leaf.add(knob);
    pivot.add(leaf);
    parent.add(pivot);
    const doorRec = { mesh: pivot, closedYaw: 0, openYaw: -Math.PI * 0.56, isOpen: false };
    doors.push(doorRec);
    registerInteractable(leaf, 'door', label, 'Click or press E', { doorIndex: doors.length - 1 });
  };

  // Streetlamps
  const lampPositions = [
    [-16, -4.6], [16, -4.6], [-16, 4.6], [16, 4.6], [-4.6, 16], [4.6, 16], [-4.6, -14], [4.6, -14],
  ];
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.72, roughness: 0.34 });
  for (const [lx, lz] of lampPositions) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 10), poleMat);
    pole.position.y = 2.6;
    pole.castShadow = true;
    lamp.add(pole);
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#fef3c7' });
    lampBulbMats.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), bulbMat);
    bulb.position.y = 5.3;
    lamp.add(bulb);
    const pt = new THREE.PointLight('#ffd27d', 0, 18);
    pt.position.set(lx, 5.1, lz);
    scene.add(pt);
    streetLampLights.push(pt);
    scene.add(lamp);
  }

  // 1. HOME (Textured wood floor, stucco walls, rug, wall art, swaying curtains & physics objects!)
  const homeLoc = scenario.locations.find((l) => l.id === 'home')!;
  const home = new THREE.Group();
  home.position.set(homeLoc.position.x, 0, homeLoc.position.z);

  const homeFloor = new THREE.Mesh(
    new THREE.BoxGeometry(11, 0.25, 9),
    new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.04, roughness: 0.62 }),
  );
  homeFloor.position.y = 0.125;
  homeFloor.receiveShadow = true;
  home.add(homeFloor);

  // Living room woven rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.03, 2.8),
    new THREE.MeshStandardMaterial({ color: '#6b2c3d', roughness: 0.96 }),
  );
  rug.position.set(0.3, 0.27, 0.5);
  rug.receiveShadow = true;
  home.add(rug);

  const wallMatH = new THREE.MeshStandardMaterial({ map: stuccoA.map, bumpMap: stuccoA.bumpMap, bumpScale: 0.03, roughness: 0.85 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11, 3.8, 0.35), wallMatH);
  backWall.position.set(0, 2.0, -4.3);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  home.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 9), wallMatH);
  leftWall.position.set(-5.3, 2.0, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  home.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 9), wallMatH);
  rightWall.position.set(5.3, 2.0, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  home.add(rightWall);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.4, 10.2),
    new THREE.MeshStandardMaterial({ color: themePalette.roof, roughness: 0.82 }),
  );
  roof.position.set(0, 4.05, 0);
  roof.castShadow = true;
  home.add(roof);

  // Warm interior ceiling pendant light
  const interiorLight = new THREE.PointLight('#ffe4b5', 1.4, 14);
  interiorLight.position.set(0, 3.5, 0);
  home.add(interiorLight);

  // Framed wall art
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.0, 0.08),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 }),
  );
  frame.position.set(1.8, 2.4, -4.08);
  const canvasArt = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.8),
    new THREE.MeshStandardMaterial({ color: scenario.accentColor, roughness: 0.8 }),
  );
  canvasArt.position.z = 0.05;
  frame.add(canvasArt);
  home.add(frame);

  // Window + Animated Swaying Curtains (cloth/wind reaction!)
  const hWin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 0.12), makeWindowMat());
  hWin.position.set(-2.2, 2.2, -4.1);
  home.add(hWin);

  const curtainMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.92, side: THREE.DoubleSide });
  for (const cx of [-3.35, -1.05]) {
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 2.35, 4, 8), curtainMat);
    curtain.position.set(cx, 1.9, -3.95);
    home.add(curtain);
    curtains.push(curtain);
  }

  addDoor(home, 0, 4.2, '#78350f', 'Front Door');

  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.65, 3.0),
    new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.82 }),
  );
  bed.position.set(-3.4, 0.58, -2.0);
  bed.castShadow = true;
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.2, 0.6),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 }),
  );
  pillow.position.set(0, 0.4, -1.0);
  bed.add(pillow);
  home.add(bed);
  registerInteractable(bed, 'bed', 'Sleep Until Morning', 'Advances to next day & saves');

  const wardrobe = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 2.4, 0.8),
    new THREE.MeshStandardMaterial({ map: woodTex.map, color: '#5c4033', roughness: 0.68 }),
  );
  wardrobe.position.set(3.8, 1.45, -3.5);
  wardrobe.castShadow = true;
  home.add(wardrobe);
  registerInteractable(wardrobe, 'wardrobe', 'Open Wardrobe', 'Change outfits for weather & mood');

  const fridge = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.1, 1.0),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.55, roughness: 0.24 }),
  );
  fridge.position.set(3.9, 1.3, 1.4);
  fridge.castShadow = true;
  home.add(fridge);
  registerInteractable(fridge, 'fridge', 'Eat Breakfast', 'Restore hunger & energy');

  const shower = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.2, 1.4),
    new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.58, roughness: 0.14, metalness: 0.2 }),
  );
  shower.position.set(-3.9, 1.35, 2.6);
  home.add(shower);
  registerInteractable(shower, 'shower', 'Take a Shower', 'Hygiene 100%, Confidence +1');

  const sink = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.95, 0.7),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2, metalness: 0.1 }),
  );
  sink.position.set(-2.2, 0.72, 3.4);
  home.add(sink);
  registerInteractable(sink, 'sink', 'Brush Teeth', 'Morning routine bonus');

  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.82, 1.0),
    new THREE.MeshStandardMaterial({ map: woodTex.map, color: '#713f12', roughness: 0.6 }),
  );
  desk.position.set(0.4, 0.66, -3.2);
  const laptop = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.4, 0.05),
    new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.2 }),
  );
  laptop.position.set(0, 0.62, -0.15);
  desk.add(laptop);
  home.add(desk);
  registerInteractable(desk, 'computer', 'Use Laptop', 'Build career skills (+$25)');

  const homeSign = makeSignSprite(homeLoc.name, scenario.accentColor);
  homeSign.position.set(0, 5.4, 0);
  home.add(homeSign);
  scene.add(home);

  const homeBounds: WorldCollider = {
    minX: homeLoc.position.x - 5.4,
    maxX: homeLoc.position.x + 5.4,
    minZ: homeLoc.position.z - 4.4,
    maxZ: homeLoc.position.z + 4.4,
  };

  // Colliders for Home back/left/right walls (open doorway!)
  addBoxCollider(homeLoc.position.x, homeLoc.position.z - 4.3, 11, 0.5, 0.4);
  addBoxCollider(homeLoc.position.x - 5.3, homeLoc.position.z, 0.5, 9, 0.4);
  addBoxCollider(homeLoc.position.x + 5.3, homeLoc.position.z, 0.5, 9, 0.4);

  // 2. MAIN LANDMARK (School / Academy / College / Workplace)
  const mainLoc = scenario.locations.find((l) => ['school', 'academy', 'college', 'workplace'].includes(l.id)) ?? scenario.locations[1];
  const mainBldg = new THREE.Group();
  mainBldg.position.set(mainLoc.position.x, 0, mainLoc.position.z);
  const bBody = new THREE.Mesh(
    new THREE.BoxGeometry(22, 8.2, 11),
    new THREE.MeshStandardMaterial({ map: stuccoB.map, bumpMap: stuccoB.bumpMap, bumpScale: 0.04, roughness: 0.84 }),
  );
  bBody.position.y = 4.1;
  bBody.castShadow = true;
  bBody.receiveShadow = true;
  mainBldg.add(bBody);

  const bRoof = new THREE.Mesh(
    new THREE.BoxGeometry(23.2, 0.8, 12.2),
    new THREE.MeshStandardMaterial({ color: themePalette.roof, roughness: 0.78 }),
  );
  bRoof.position.y = 8.45;
  mainBldg.add(bRoof);

  const band = new THREE.Mesh(
    new THREE.BoxGeometry(22.2, 0.55, 11.2),
    new THREE.MeshStandardMaterial({ color: themePalette.accent, roughness: 0.45, metalness: 0.25 }),
  );
  band.position.y = 7.6;
  mainBldg.add(band);

  const mainWinMat = makeWindowMat();
  for (let wx = -8; wx <= 8; wx += 4) {
    for (const wy of [2.6, 5.5]) {
      if (wx === 0 && wy === 2.6) continue;
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 0.16), mainWinMat);
      win.position.set(wx, wy, 5.56);
      mainBldg.add(win);
    }
  }

  addDoor(mainBldg, 0, 5.6, '#1e293b', `Enter ${mainLoc.name}`);
  const attendDesk = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.1, 1.0),
    new THREE.MeshStandardMaterial({ color: themePalette.accent, roughness: 0.5 }),
  );
  attendDesk.position.set(0, 0.55, 7.6);
  attendDesk.castShadow = true;
  mainBldg.add(attendDesk);
  registerInteractable(
    attendDesk,
    'desk',
    scenario.category === 'sports' ? 'Run Training / Tactics' : 'Attend Class / Session',
    'Advance skills & routine',
  );
  addBoxCollider(mainLoc.position.x, mainLoc.position.z, 22, 11);

  const mainSign = makeSignSprite(mainLoc.name, themePalette.accent);
  mainSign.position.set(0, 10.1, 2);
  mainBldg.add(mainSign);
  scene.add(mainBldg);

  // 3. CAFE (Brick texture + warm patio!)
  const cafeLoc = scenario.locations.find((l) => l.id === 'cafe')!;
  const cafe = new THREE.Group();
  cafe.position.set(cafeLoc.position.x, 0, cafeLoc.position.z);
  const cBody = new THREE.Mesh(
    new THREE.BoxGeometry(10, 4.6, 8),
    new THREE.MeshStandardMaterial({ map: brickTex.map, bumpMap: brickTex.bumpMap, bumpScale: 0.06, roughness: 0.88 }),
  );
  cBody.position.y = 2.3;
  cBody.castShadow = true;
  cafe.add(cBody);
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 0.35, 3.0),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.72 }),
  );
  awning.position.set(0, 3.1, 5.2);
  awning.rotation.x = 0.22;
  cafe.add(awning);
  const cafeWin = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.1, 0.16), makeWindowMat());
  cafeWin.position.set(0, 1.6, 4.05);
  cafe.add(cafeWin);

  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.0, 1.2),
    new THREE.MeshStandardMaterial({ map: woodTex.map, color: '#78350f', roughness: 0.65 }),
  );
  counter.position.set(0, 0.5, 5.6);
  cafe.add(counter);
  registerInteractable(counter, 'cafe', 'Order Coffee & Relax', '$6 • Energy +22, Stress -10');

  const patioMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 });
  const umbrellaMat = new THREE.MeshStandardMaterial({ color: scenario.accentColor, roughness: 0.65 });
  for (const ox of [-3.4, 3.4]) {
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 14), patioMat);
    table.position.set(ox, 0.78, 6.9);
    cafe.add(table);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.78, 8), poleMat);
    leg.position.set(ox, 0.39, 6.9);
    cafe.add(leg);
    const poleU = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 8), poleMat);
    poleU.position.set(ox, 1.2, 6.9);
    cafe.add(poleU);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.55, 10), umbrellaMat);
    canopy.position.set(ox, 2.55, 6.9);
    canopy.castShadow = true;
    cafe.add(canopy);
    for (const cx of [-0.95, 0.95]) {
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), patioMat);
      chair.position.set(ox + cx, 0.23, 6.9);
      cafe.add(chair);
    }
  }
  addBoxCollider(cafeLoc.position.x, cafeLoc.position.z, 10, 8);
  const cafeSign = makeSignSprite(cafeLoc.name, '#f59e0b');
  cafeSign.position.set(0, 5.8, 0);
  cafe.add(cafeSign);
  scene.add(cafe);

  // 4. SHOP / BOUTIQUE
  const shopLoc = scenario.locations.find((l) => l.id === 'shop')!;
  const shop = new THREE.Group();
  shop.position.set(shopLoc.position.x, 0, shopLoc.position.z);
  const sBody = new THREE.Mesh(
    new THREE.BoxGeometry(10, 4.8, 8),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55, metalness: 0.2 }),
  );
  sBody.position.y = 2.4;
  sBody.castShadow = true;
  shop.add(sBody);
  const sWin = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.4, 0.16), makeWindowMat());
  sWin.position.set(0, 1.7, 4.06);
  shop.add(sWin);
  const shopStand = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.1, 1.0),
    new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.4 }),
  );
  shopStand.position.set(0, 0.55, 5.5);
  shop.add(shopStand);
  registerInteractable(shopStand, 'shop', 'Browse Clothing Boutique', 'Buy outfits & accessories');
  addBoxCollider(shopLoc.position.x, shopLoc.position.z, 10, 8);
  const shopSign = makeSignSprite(shopLoc.name, '#ec4899');
  shopSign.position.set(0, 6.0, 0);
  shop.add(shopSign);
  scene.add(shop);

  // 5. PARK (Fountain + Reflective Water + Bench + Lanterns)
  const parkLoc = scenario.locations.find((l) => l.id === 'park')!;
  const park = new THREE.Group();
  park.position.set(parkLoc.position.x, 0, parkLoc.position.z);
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 3.1, 0.55, 28),
    new THREE.MeshStandardMaterial({ map: concreteTex.map, roughness: 0.72 }),
  );
  basin.position.y = 0.28;
  park.add(basin);
  const fountainRing = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.3, 0.15, 28),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.22, roughness: 0.08, metalness: 0.75 }),
  );
  fountainRing.position.y = 0.56;
  park.add(fountainRing);

  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.55, 0.8),
    new THREE.MeshStandardMaterial({ map: woodTex.map, color: '#78350f', roughness: 0.75 }),
  );
  bench.position.set(-4.5, 0.28, 2.2);
  bench.castShadow = true;
  park.add(bench);
  registerInteractable(bench, 'seat', 'Sit on Park Bench', 'Pause and take in the view');

  for (const [lx, lz] of [[-3.8, -3.8], [3.8, -3.8], [3.8, 3.8]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 8), poleMat);
    post.position.set(lx, 1.1, lz);
    park.add(post);
    const lanternMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
    lampBulbMats.push(lanternMat);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), lanternMat);
    globe.position.set(lx, 2.28, lz);
    park.add(globe);
  }
  addBoxCollider(parkLoc.position.x, parkLoc.position.z, 5.4, 5.4, 0.4);
  const parkSign = makeSignSprite(parkLoc.name, '#22c55e');
  parkSign.position.set(0, 4.6, 0);
  park.add(parkSign);
  scene.add(park);

  // 6. SPORTS PITCH (Mowed stripe turf texture!)
  const pitchLoc = scenario.locations.find((l) => l.id === 'pitch')!;
  const pitch = new THREE.Group();
  pitch.position.set(pitchLoc.position.x, 0, pitchLoc.position.z);
  const turf = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 15),
    new THREE.MeshStandardMaterial({ map: turfTex.map, bumpMap: turfTex.bumpMap, bumpScale: 0.05, roughness: 0.9 }),
  );
  turf.rotation.x = -Math.PI / 2;
  turf.position.y = 0.04;
  turf.receiveShadow = true;
  pitch.add(turf);

  const lineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const midLine = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 14.6), lineMat);
  midLine.rotation.x = -Math.PI / 2;
  midLine.position.y = 0.05;
  pitch.add(midLine);

  const goalMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', metalness: 0.65, roughness: 0.25 });
  for (const gx of [-11.5, 11.5]) {
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 5.2), goalMat);
    crossbar.position.set(gx, 2.3, 0);
    pitch.add(crossbar);
    for (const gz of [-2.5, 2.5]) {
      const post = new THREE.BoxGeometry(0.2, 2.3, 0.2);
      const pm = new THREE.Mesh(post, goalMat);
      pm.position.set(gx, 1.15, gz);
      pitch.add(pm);
    }
  }

  // Interactive Physics Football (kick, pick up, carry, throw!)
  const soccerBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 20, 16),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.42 }),
  );
  soccerBall.position.set(pitchLoc.position.x, 0.36, pitchLoc.position.z);
  soccerBall.castShadow = true;
  scene.add(soccerBall);
  registerInteractable(soccerBall, 'ball', 'Kick / Grab Football', 'Realistic bounce & physics', { bodyId: 'football' });
  initialPhysicsBodies.push({
    id: 'football',
    label: 'Football',
    mesh: soccerBall,
    vel: new THREE.Vector3(),
    angVel: new THREE.Vector3(),
    radius: 0.32,
    halfHeight: 0.32,
    mass: 0.45,
    restitution: 0.68,
    friction: 1.8,
    material: 'rubber',
    grabable: true,
    floorYOffset: 0.04,
  });

  // INTERACTIVE PHYSICS COURTYARD ITEMS (near Main Street / Home entrance for instant discovery!)
  const physOrigin = { x: homeLoc.position.x + 8.5, z: homeLoc.position.z - 2.0 };
  const addPhysProp = (
    id: string,
    label: string,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    radius: number,
    halfHeight: number,
    mass: number,
    restitution: number,
    material: RigidBodyItem['material'],
    breakable = false,
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    registerInteractable(
      mesh,
      'physics_prop',
      `Grab / Throw ${label}`,
      breakable ? 'Fragile! Shatters on hard drop' : `Mass ${mass}kg • Press E to pick up`,
      { bodyId: id },
    );
    initialPhysicsBodies.push({
      id,
      label,
      mesh,
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      radius,
      halfHeight,
      mass,
      restitution,
      friction: 3.4,
      material,
      grabable: true,
      breakable,
    });
  };

  // Hardcover Book
  addPhysProp(
    'book_1',
    'Hardcover Book',
    new THREE.BoxGeometry(0.42, 0.09, 0.56),
    new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.78 }),
    [physOrigin.x, 0.6, physOrigin.z],
    0.26,
    0.05,
    0.9,
    0.22,
    'paper',
  );
  // Ceramic Coffee Mug
  addPhysProp(
    'mug_1',
    'Coffee Mug',
    new THREE.CylinderGeometry(0.11, 0.1, 0.22, 14),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2, metalness: 0.1 }),
    [physOrigin.x + 1.0, 0.6, physOrigin.z + 0.4],
    0.12,
    0.11,
    0.45,
    0.3,
    'ceramic',
  );
  // Fragile Glass Vase (shatters into shards when thrown hard!)
  addPhysProp(
    'vase_1',
    'Glass Vase',
    new THREE.CylinderGeometry(0.11, 0.16, 0.44, 16),
    new THREE.MeshStandardMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.68, roughness: 0.08, metalness: 0.25 }),
    [physOrigin.x + 2.0, 0.6, physOrigin.z - 0.2],
    0.16,
    0.22,
    0.75,
    0.2,
    'glass',
    true,
  );
  // Movable Wooden Chair
  addPhysProp(
    'chair_1',
    'Wooden Chair',
    new THREE.BoxGeometry(0.68, 0.72, 0.68),
    new THREE.MeshStandardMaterial({ map: woodTex.map, color: '#78350f', roughness: 0.72 }),
    [physOrigin.x - 1.2, 0.5, physOrigin.z + 1.1],
    0.38,
    0.36,
    4.2,
    0.14,
    'wood',
  );

  const pitchSign = makeSignSprite(pitchLoc.name, '#22c55e');
  pitchSign.position.set(0, 4.4, -7.2);
  pitch.add(pitchSign);
  scene.add(pitch);

  // 7. INTERACTIVE CAR (with clearcoat metallic paint!)
  const carGroup = new THREE.Group();
  carGroup.position.set(-12, 0, 5.2);
  const carBody = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.1, 2.0),
    new THREE.MeshPhysicalMaterial({
      color: scenario.accentColor,
      metalness: 0.65,
      roughness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    }),
  );
  carBody.position.y = 0.85;
  carBody.castShadow = true;
  carGroup.add(carBody);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.82, 1.75),
    new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.5, roughness: 0.14 }),
  );
  cabin.position.set(-0.2, 1.65, 0);
  carGroup.add(cabin);
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 18);
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.92 });
  for (const [wx, wz] of [[-1.3, 1.0], [1.3, 1.0], [-1.3, -1.0], [1.3, -1.0]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.38, wz);
    carGroup.add(w);
  }
  registerInteractable(carBody, 'car', 'Drive / Exit Car', 'Suspension & tyre friction physics');
  scene.add(carGroup);

  // Trees swaying in wind
  const treeCoords: Array<[number, number, number]> = [
    [13, 13, 1.05], [27, 13, 1.2], [28, 28, 0.95], [14, 28, 1.15],
    [-14, 12, 1.0], [-34, 16, 1.2], [-34, -8, 1.1], [15, -18, 1.1],
    [-15, -24, 1.0], [34, -12, 1.15], [33, 8, 1.0], [-33, 28, 1.25],
    [18, 6, 0.9], [-8, -28, 1.15], [8, -28, 1.05], [-26, 28, 1.05],
  ];
  const trunkMat = new THREE.MeshStandardMaterial({ map: woodTex.map, color: '#6b4423', roughness: 0.95 });
  const leafColor =
    scenario.season === 'Autumn'
      ? '#d97706'
      : scenario.season === 'Winter'
        ? '#475569'
        : scenario.worldTheme === 'spain-academy'
          ? '#65a30d'
          : '#2f6f3e';
  const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.88 });
  for (const [tx, tz, sc] of treeCoords) {
    const tree = new THREE.Group();
    tree.position.set(tx, 0, tz);
    tree.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.5, 10), trunkMat);
    trunk.position.y = 1.25;
    trunk.castShadow = true;
    tree.add(trunk);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 1), leafMat);
    crown.position.y = 3.6;
    crown.castShadow = true;
    tree.add(crown);
    scene.add(tree);
    trees.push(tree);
  }

  // Weather precipitation particles
  const count = 1400;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 90;
    positions[i * 3 + 1] = Math.random() * 28;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({ color: '#dbeafe', size: 0.14, transparent: true, opacity: 0.72 });
  const weatherParticles = new THREE.Points(pGeo, pMat);
  weatherParticles.visible = false;
  scene.add(weatherParticles);

  // Wind-drifting falling leaves
  const leafCount = 90;
  const leafPos = new Float32Array(leafCount * 3);
  for (let i = 0; i < leafCount; i++) {
    leafPos[i * 3] = (Math.random() - 0.5) * 70;
    leafPos[i * 3 + 1] = 1 + Math.random() * 14;
    leafPos[i * 3 + 2] = (Math.random() - 0.5) * 70;
  }
  const lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute('position', new THREE.BufferAttribute(leafPos, 3));
  const lMat = new THREE.PointsMaterial({
    color: scenario.season === 'Autumn' ? '#f59e0b' : '#84cc16',
    size: 0.24,
    transparent: true,
    opacity: 0.85,
  });
  const leafParticles = new THREE.Points(lGeo, lMat);
  scene.add(leafParticles);

  return {
    interactables,
    colliders,
    doors,
    windowMats,
    streetLampLights,
    lampBulbMats,
    carGroup,
    soccerBall,
    fountainRing,
    trees,
    curtains,
    puddles,
    roadMat,
    weatherParticles,
    leafParticles,
    skyBackdrop,
    groundMat,
    homeBounds,
    initialPhysicsBodies,
  };
}
