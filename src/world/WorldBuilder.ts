import * as THREE from 'three';
import { ScenarioDefinition } from '../types/game';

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
  weatherParticles: THREE.Points;
  skyBackdrop: THREE.Mesh;
  groundMat: THREE.MeshStandardMaterial;
}

function makeSignSprite(text: string, accent = '#38bdf8'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 80;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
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

  // Large sky gradient dome
  const skyGeo = new THREE.SphereGeometry(140, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({ color: '#7cc2f5', side: THREE.BackSide, depthWrite: false });
  const skyBackdrop = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyBackdrop);

  // Ground plane
  const groundMat = new THREE.MeshStandardMaterial({ color: themePalette.ground, roughness: 0.96 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Paved road network (cross-avenue)
  const roadMat = new THREE.MeshStandardMaterial({ color: '#2b323d', roughness: 0.9 });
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

  // Dashed lane lines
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

  // Helper for glowing windows
  const makeWindowMat = () => {
    const m = new THREE.MeshStandardMaterial({
      color: '#bfe3ff',
      emissive: '#fbbf24',
      emissiveIntensity: 0.08,
      roughness: 0.2,
      metalness: 0.4,
    });
    windowMats.push(m);
    return m;
  };

  // Helper for interactive props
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

  // Helper to add a hinged animated door
  const addDoor = (parent: THREE.Group, x: number, z: number, color = '#78350f', label = 'Open / Close Door') => {
    const pivot = new THREE.Group();
    pivot.position.set(x - 0.65, 0, z);
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 2.45, 0.14),
      new THREE.MeshStandardMaterial({ color, roughness: 0.7 }),
    );
    leaf.position.set(0.65, 1.225, 0);
    leaf.castShadow = true;
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.8, roughness: 0.2 }),
    );
    knob.position.set(1.12, 1.15, 0.1);
    leaf.add(knob);
    pivot.add(leaf);
    parent.add(pivot);
    const doorRec = { mesh: pivot, closedYaw: 0, openYaw: -Math.PI * 0.56, isOpen: false };
    doors.push(doorRec);
    registerInteractable(leaf, 'door', label, 'Click or press E', { doorIndex: doors.length - 1 });
  };

  // Build streetlamps along Main Street
  const lampPositions = [
    [-16, -4.6], [16, -4.6], [-16, 4.6], [16, 4.6], [-4.6, 16], [4.6, 16], [-4.6, -14], [4.6, -14],
  ];
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.4 });
  for (const [lx, lz] of lampPositions) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 8), poleMat);
    pole.position.y = 2.6;
    pole.castShadow = true;
    lamp.add(pole);
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#fef3c7' });
    lampBulbMats.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bulbMat);
    bulb.position.y = 5.3;
    lamp.add(bulb);
    const pt = new THREE.PointLight('#ffd27d', 0, 16);
    pt.position.set(lx, 5.1, lz);
    scene.add(pt);
    streetLampLights.push(pt);
    scene.add(lamp);
  }

  // 1. HOME (Interactive bedroom/routine exterior porch hub)
  const homeLoc = scenario.locations.find((l) => l.id === 'home')!;
  const home = new THREE.Group();
  home.position.set(homeLoc.position.x, 0, homeLoc.position.z);
  const homeFloor = new THREE.Mesh(
    new THREE.BoxGeometry(11, 0.25, 9),
    new THREE.MeshStandardMaterial({ color: '#8b6f4e', roughness: 0.88 }),
  );
  homeFloor.position.y = 0.125;
  homeFloor.receiveShadow = true;
  home.add(homeFloor);

  const wallMatH = new THREE.MeshStandardMaterial({ color: themePalette.wallA, roughness: 0.85 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11, 3.8, 0.35), wallMatH);
  backWall.position.set(0, 2.0, -4.3);
  backWall.castShadow = true;
  home.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 9), wallMatH);
  leftWall.position.set(-5.3, 2.0, 0);
  leftWall.castShadow = true;
  home.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 9), wallMatH);
  rightWall.position.set(5.3, 2.0, 0);
  rightWall.castShadow = true;
  home.add(rightWall);

  // Open roof canopy so sunlight enters naturally
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.4, 10.2),
    new THREE.MeshStandardMaterial({ color: themePalette.roof, roughness: 0.82 }),
  );
  roof.position.set(0, 4.05, 0);
  roof.castShadow = true;
  home.add(roof);

  // Glowing front windows
  const winMatH = makeWindowMat();
  const hWin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 0.12), winMatH);
  hWin.position.set(-2.2, 2.2, -4.1);
  home.add(hWin);

  addDoor(home, 0, 4.2, '#78350f', 'Front Door');

  // Bed (Sleep to next day!)
  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.65, 3.0),
    new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.8 }),
  );
  bed.position.set(-3.4, 0.58, -2.0);
  bed.castShadow = true;
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.2, 0.6),
    new THREE.MeshStandardMaterial({ color: '#f8fafc' }),
  );
  pillow.position.set(0, 0.4, -1.0);
  bed.add(pillow);
  home.add(bed);
  registerInteractable(bed, 'bed', 'Sleep Until Morning', 'Advances to next day & saves');

  // Wardrobe
  const wardrobe = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 2.4, 0.8),
    new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.72 }),
  );
  wardrobe.position.set(3.8, 1.45, -3.5);
  wardrobe.castShadow = true;
  home.add(wardrobe);
  registerInteractable(wardrobe, 'wardrobe', 'Open Wardrobe', 'Change outfits for weather & mood');

  // Fridge / Breakfast
  const fridge = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.1, 1.0),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.35, roughness: 0.3 }),
  );
  fridge.position.set(3.9, 1.3, 1.4);
  fridge.castShadow = true;
  home.add(fridge);
  registerInteractable(fridge, 'fridge', 'Eat Breakfast', 'Restore hunger & energy');

  // Shower
  const shower = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.2, 1.4),
    new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.65, roughness: 0.2 }),
  );
  shower.position.set(-3.9, 1.35, 2.6);
  home.add(shower);
  registerInteractable(shower, 'shower', 'Take a Shower', 'Hygiene 100%, Confidence +1');

  // Sink / Brush Teeth
  const sink = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.95, 0.7),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 }),
  );
  sink.position.set(-2.2, 0.72, 3.4);
  home.add(sink);
  registerInteractable(sink, 'sink', 'Brush Teeth', 'Morning routine bonus');

  // Study Laptop Desk
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.82, 1.0),
    new THREE.MeshStandardMaterial({ color: '#713f12', roughness: 0.7 }),
  );
  desk.position.set(0.4, 0.66, -3.2);
  const laptop = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.4, 0.05),
    new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.55 }),
  );
  laptop.position.set(0, 0.62, -0.15);
  desk.add(laptop);
  home.add(desk);
  registerInteractable(desk, 'computer', 'Use Laptop', 'Build career skills (+$25)');

  const homeSign = makeSignSprite(homeLoc.name, scenario.accentColor);
  homeSign.position.set(0, 5.4, 0);
  home.add(homeSign);
  scene.add(home);

  // 2. MAIN LANDMARK (School / Academy / College / Workplace)
  const mainLoc = scenario.locations.find((l) => ['school', 'academy', 'college', 'workplace'].includes(l.id)) ?? scenario.locations[1];
  const mainBldg = new THREE.Group();
  mainBldg.position.set(mainLoc.position.x, 0, mainLoc.position.z);
  const bBody = new THREE.Mesh(
    new THREE.BoxGeometry(22, 8.2, 11),
    new THREE.MeshStandardMaterial({ color: themePalette.wallB, roughness: 0.84 }),
  );
  bBody.position.y = 4.1;
  bBody.castShadow = true;
  bBody.receiveShadow = true;
  mainBldg.add(bBody);

  const bRoof = new THREE.Mesh(
    new THREE.BoxGeometry(23.2, 0.8, 12.2),
    new THREE.MeshStandardMaterial({ color: themePalette.roof, roughness: 0.8 }),
  );
  bRoof.position.y = 8.45;
  mainBldg.add(bRoof);

  // Accent frieze band
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(22.2, 0.55, 11.2),
    new THREE.MeshStandardMaterial({ color: themePalette.accent, roughness: 0.5 }),
  );
  band.position.y = 7.6;
  mainBldg.add(band);

  // Window grid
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
    new THREE.MeshStandardMaterial({ color: themePalette.accent, roughness: 0.55 }),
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

  const mainSign = makeSignSprite(mainLoc.name, themePalette.accent);
  mainSign.position.set(0, 10.1, 2);
  mainBldg.add(mainSign);
  scene.add(mainBldg);

  // 3. CAFE
  const cafeLoc = scenario.locations.find((l) => l.id === 'cafe')!;
  const cafe = new THREE.Group();
  cafe.position.set(cafeLoc.position.x, 0, cafeLoc.position.z);
  const cBody = new THREE.Mesh(
    new THREE.BoxGeometry(10, 4.6, 8),
    new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.85 }),
  );
  cBody.position.y = 2.3;
  cBody.castShadow = true;
  cafe.add(cBody);
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 0.35, 3.0),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.7 }),
  );
  awning.position.set(0, 3.1, 5.2);
  awning.rotation.x = 0.22;
  cafe.add(awning);
  const cafeWin = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.1, 0.16), makeWindowMat());
  cafeWin.position.set(0, 1.6, 4.05);
  cafe.add(cafeWin);

  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.0, 1.2),
    new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 }),
  );
  counter.position.set(0, 0.5, 5.6);
  cafe.add(counter);
  registerInteractable(counter, 'cafe', 'Order Coffee & Relax', '$6 • Energy +22, Stress -10');

  // Cozy outdoor café patio tables & umbrellas
  const patioMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
  const umbrellaMat = new THREE.MeshStandardMaterial({ color: scenario.accentColor, roughness: 0.65 });
  for (const ox of [-3.4, 3.4]) {
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 12), patioMat);
    table.position.set(ox, 0.78, 6.9);
    cafe.add(table);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.78, 8), poleMat);
    leg.position.set(ox, 0.39, 6.9);
    cafe.add(leg);
    const poleU = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6), poleMat);
    poleU.position.set(ox, 1.2, 6.9);
    cafe.add(poleU);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.55, 8), umbrellaMat);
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
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 }),
  );
  sBody.position.y = 2.4;
  sBody.castShadow = true;
  shop.add(sBody);
  const sWin = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.4, 0.16), makeWindowMat());
  sWin.position.set(0, 1.7, 4.06);
  shop.add(sWin);
  const shopStand = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.1, 1.0),
    new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.45 }),
  );
  shopStand.position.set(0, 0.55, 5.5);
  shop.add(shopStand);
  registerInteractable(shopStand, 'shop', 'Browse Clothing Boutique', 'Buy outfits & accessories');
  addBoxCollider(shopLoc.position.x, shopLoc.position.z, 10, 8);
  const shopSign = makeSignSprite(shopLoc.name, '#ec4899');
  shopSign.position.set(0, 6.0, 0);
  shop.add(shopSign);
  scene.add(shop);

  // 5. PARK (Fountain, bench, trees)
  const parkLoc = scenario.locations.find((l) => l.id === 'park')!;
  const park = new THREE.Group();
  park.position.set(parkLoc.position.x, 0, parkLoc.position.z);
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 3.1, 0.55, 24),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.8 }),
  );
  basin.position.y = 0.28;
  park.add(basin);
  const fountainRing = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.3, 0.15, 24),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.25, roughness: 0.15, metalness: 0.4 }),
  );
  fountainRing.position.y = 0.56;
  park.add(fountainRing);

  // Park Bench (Sit/stand interaction)
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.55, 0.8),
    new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 }),
  );
  bench.position.set(-4.5, 0.28, 2.2);
  bench.castShadow = true;
  park.add(bench);
  registerInteractable(bench, 'seat', 'Sit on Park Bench', 'Pause and take in the view');
  // Warm park lanterns framing the fountain walkway
  for (const [lx, lz] of [[-3.8, -3.8], [3.8, -3.8], [3.8, 3.8]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 8), poleMat);
    post.position.set(lx, 1.1, lz);
    park.add(post);
    const lanternMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
    lampBulbMats.push(lanternMat);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), lanternMat);
    globe.position.set(lx, 2.28, lz);
    park.add(globe);
  }
  // Colliders for main landmark building and park fountain
  addBoxCollider(mainLoc.position.x, mainLoc.position.z, 22, 11);
  addBoxCollider(parkLoc.position.x, parkLoc.position.z, 5.4, 5.4, 0.4);
  // Colliders for Home back/left/right walls (doorway stays open!)
  addBoxCollider(homeLoc.position.x, homeLoc.position.z - 4.3, 11, 0.5, 0.4);
  addBoxCollider(homeLoc.position.x - 5.3, homeLoc.position.z, 0.5, 9, 0.4);
  addBoxCollider(homeLoc.position.x + 5.3, homeLoc.position.z, 0.5, 9, 0.4);

  const parkSign = makeSignSprite(parkLoc.name, '#22c55e');
  parkSign.position.set(0, 4.6, 0);
  park.add(parkSign);
  scene.add(park);

  // 6. SPORTS PITCH / FIELD
  const pitchLoc = scenario.locations.find((l) => l.id === 'pitch')!;
  const pitch = new THREE.Group();
  pitch.position.set(pitchLoc.position.x, 0, pitchLoc.position.z);
  const turf = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 15),
    new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.92 }),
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

  const goalMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', metalness: 0.5, roughness: 0.3 });
  for (const gx of [-11.5, 11.5]) {
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 5.2), goalMat);
    crossbar.position.set(gx, 2.3, 0);
    pitch.add(crossbar);
    for (const gz of [-2.5, 2.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.3, 0.2), goalMat);
      post.position.set(gx, 1.15, gz);
      pitch.add(post);
    }
  }

  // Interactive soccer ball / workout marker
  const soccerBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 14),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 }),
  );
  soccerBall.position.set(pitchLoc.position.x, 0.34, pitchLoc.position.z);
  soccerBall.castShadow = true;
  scene.add(soccerBall);
  registerInteractable(soccerBall, 'ball', 'Train / Exercise', 'Fitness +5, Stress -18');

  const pitchSign = makeSignSprite(pitchLoc.name, '#22c55e');
  pitchSign.position.set(0, 4.4, -7.2);
  pitch.add(pitchSign);
  scene.add(pitch);

  // 7. INTERACTIVE PARKED CAR (Driving toggle!)
  const carGroup = new THREE.Group();
  carGroup.position.set(-12, 0, 5.2);
  const carBody = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.1, 2.0),
    new THREE.MeshStandardMaterial({ color: scenario.accentColor, metalness: 0.6, roughness: 0.28 }),
  );
  carBody.position.y = 0.85;
  carBody.castShadow = true;
  carGroup.add(carBody);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.82, 1.75),
    new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.4, roughness: 0.2 }),
  );
  cabin.position.set(-0.2, 1.65, 0);
  carGroup.add(cabin);
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16);
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 });
  for (const [wx, wz] of [[-1.3, 1.0], [1.3, 1.0], [-1.3, -1.0], [1.3, -1.0]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.38, wz);
    carGroup.add(w);
  }
  registerInteractable(carBody, 'car', 'Drive / Exit Car', 'Explore faster around town');
  scene.add(carGroup);

  // Zebra crosswalk stripes at the central intersection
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

  // Sidewalks framing Main Street
  const walkMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.92 });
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

  // Stylized trees across the district
  const treeCoords: Array<[number, number, number]> = [
    [13, 13, 1.05], [27, 13, 1.2], [28, 28, 0.95], [14, 28, 1.15],
    [-14, 12, 1.0], [-34, 16, 1.2], [-34, -8, 1.1], [15, -18, 1.1],
    [-15, -24, 1.0], [34, -12, 1.15], [33, 8, 1.0], [-33, 28, 1.25],
    [18, 6, 0.9], [-8, -28, 1.15], [8, -28, 1.05], [-26, 28, 1.05],
  ];
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.95 });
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
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.5, 8), trunkMat);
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

  // Weather particle system (rain / snow)
  const count = 900;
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
    weatherParticles,
    skyBackdrop,
    groundMat,
  };
}
