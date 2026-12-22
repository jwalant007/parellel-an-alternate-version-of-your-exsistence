import * as THREE from 'three';
import { MoodType, NpcDefinition } from '../types/game';

export interface NpcVisual {
  id: string;
  def: NpcDefinition;
  root: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  mouth: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  moodHalo: THREE.Mesh;
  blinkTimer: number;
}

function makeNameSprite(name: string, role: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(10, 15, 28, 0.72)';
    ctx.beginPath();
    ctx.roundRect(12, 10, 232, 52, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, 128, 34);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 13px Inter, sans-serif';
    ctx.fillText(role.slice(0, 28), 128, 52);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.5, 0.42, 1);
  sprite.position.set(0, 2.28, 0);
  return sprite;
}

export function createNpcVisual(def: NpcDefinition): NpcVisual {
  const root = new THREE.Group();
  const s = def.appearance.heightScale || 1;
  root.scale.set(s, s, s);
  root.userData = { interactKind: 'npc', npcId: def.id, label: `Talk to ${def.name}`, hint: def.role };

  const skinMat = new THREE.MeshStandardMaterial({ color: def.appearance.skinTone, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: def.appearance.hairColor, roughness: 0.85 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: def.appearance.shirtColor, roughness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: def.appearance.pantsColor, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: def.appearance.shoeColor, roughness: 0.7 });

  // Ground soft ring indicating mood
  const haloMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
  });
  const moodHalo = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.56, 28), haloMat);
  moodHalo.rotation.x = -Math.PI / 2;
  moodHalo.position.y = 0.03;
  root.add(moodHalo);

  // Legs
  const legGeo = new THREE.CapsuleGeometry(0.11, 0.52, 6, 10);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.13, 0.42, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.13, 0.42, 0);
  rightLeg.castShadow = true;
  root.add(leftLeg, rightLeg);

  // Shoes
  const shoeGeo = new THREE.BoxGeometry(0.16, 0.09, 0.26);
  const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
  lShoe.position.set(0, -0.36, 0.05);
  leftLeg.add(lShoe);
  const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rShoe.position.set(0, -0.36, 0.05);
  rightLeg.add(rShoe);

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.42, 8, 14), shirtMat);
  torso.scale.set(1.05, 1, 0.72);
  torso.position.set(0, 1.08, 0);
  torso.castShadow = true;
  root.add(torso);

  // Optional scarf
  if (def.appearance.accentAccessory === 'scarf') {
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.05, 8, 18),
      new THREE.MeshStandardMaterial({ color: '#c2976b', roughness: 0.9 }),
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 1.4, 0);
    root.add(scarf);
  }

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.072, 0.44, 6, 10);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.31, 1.12, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.31, 1.12, 0);
  rightArm.castShadow = true;
  root.add(leftArm, rightArm);

  // Hands
  const handGeo = new THREE.SphereGeometry(0.068, 8, 8);
  const lHand = new THREE.Mesh(handGeo, skinMat);
  lHand.position.y = -0.28;
  leftArm.add(lHand);
  const rHand = new THREE.Mesh(handGeo, skinMat);
  rHand.position.y = -0.28;
  rightArm.add(rHand);

  if (def.appearance.accentAccessory === 'clipboard') {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.28, 0.03),
      new THREE.MeshStandardMaterial({ color: '#78350f' }),
    );
    board.position.set(0, -0.22, 0.14);
    board.rotation.x = -0.35;
    rightArm.add(board);
  }

  // Head group with expressive eyes, brows & mouth
  const head = new THREE.Group();
  head.position.set(0, 1.66, 0);
  root.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skinMat);
  skull.scale.set(0.95, 1.05, 0.96);
  skull.castShadow = true;
  head.add(skull);

  // Hair variations
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.y = 0.025;
  head.add(hairCap);
  if (def.appearance.hairStyle === 'long' || def.appearance.hairStyle === 'bob' || def.appearance.hairStyle === 'wavy') {
    const backHair = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, def.appearance.hairStyle === 'long' ? 0.34 : 0.2, 0.14),
      hairMat,
    );
    backHair.position.set(0, -0.08, -0.15);
    head.add(backHair);
  } else if (def.appearance.hairStyle === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), hairMat);
    bun.position.set(0, 0.13, -0.2);
    head.add(bun);
  }

  if (def.appearance.accentAccessory === 'cap') {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.22, 0.08, 14),
      new THREE.MeshStandardMaterial({ color: '#0f172a' }),
    );
    cap.position.set(0, 0.16, 0);
    head.add(cap);
    const brim = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.025, 0.18),
      new THREE.MeshStandardMaterial({ color: '#0f172a' }),
    );
    brim.position.set(0, 0.13, 0.2);
    head.add(brim);
  }

  // Facial features
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
  leftEye.position.set(-0.068, 0.015, 0.19);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
  rightEye.position.set(0.068, 0.015, 0.19);
  head.add(leftEye, rightEye);

  const browMat = new THREE.MeshBasicMaterial({ color: def.appearance.hairColor });
  const leftBrow = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.014, 0.014), browMat);
  leftBrow.position.set(-0.068, 0.062, 0.195);
  const rightBrow = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.014, 0.014), browMat);
  rightBrow.position.set(0.068, 0.062, 0.195);
  head.add(leftBrow, rightBrow);

  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.018, 0.016),
    new THREE.MeshBasicMaterial({ color: '#7f1d1d' }),
  );
  mouth.position.set(0, -0.068, 0.192);
  head.add(mouth);

  if (def.appearance.accentAccessory === 'glasses') {
    const rimMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.2 });
    const lRim = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 6, 16), rimMat);
    lRim.position.set(-0.068, 0.015, 0.2);
    const rRim = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 6, 16), rimMat);
    rRim.position.set(0.068, 0.015, 0.2);
    head.add(lRim, rRim);
  }

  root.add(makeNameSprite(def.name, def.role));

  return {
    id: def.id,
    def,
    root,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    leftEye,
    rightEye,
    mouth,
    leftBrow,
    rightBrow,
    moodHalo,
    blinkTimer: 1.5 + Math.random() * 2.5,
  };
}

export function updateNpcVisual(
  visual: NpcVisual,
  targetPos: { x: number; z: number },
  playerPos: THREE.Vector3,
  mood: MoodType,
  dt: number,
  elapsed: number,
) {
  const dx = targetPos.x - visual.root.position.x;
  const dz = targetPos.z - visual.root.position.z;
  const dist = Math.hypot(dx, dz);

  if (dist > 0.25) {
    const speed = Math.min(2.8, dist * 2.2);
    visual.root.position.x += (dx / dist) * speed * dt;
    visual.root.position.z += (dz / dist) * speed * dt;
    const walkYaw = Math.atan2(dx, dz);
    visual.root.rotation.y = THREE.MathUtils.lerp(visual.root.rotation.y, walkYaw, dt * 6);
    const swing = Math.sin(elapsed * 7.5 + visual.id.charCodeAt(0)) * 0.42;
    visual.leftLeg.rotation.x = swing;
    visual.rightLeg.rotation.x = -swing;
    visual.leftArm.rotation.x = -swing * 0.65;
    visual.rightArm.rotation.x = swing * 0.65;
  } else {
    visual.leftLeg.rotation.x = THREE.MathUtils.lerp(visual.leftLeg.rotation.x, 0, dt * 8);
    visual.rightLeg.rotation.x = THREE.MathUtils.lerp(visual.rightLeg.rotation.x, 0, dt * 8);
    const gesture = Math.sin(elapsed * 1.9 + visual.id.charCodeAt(0)) * 0.1;
    visual.leftArm.rotation.x = gesture;
    visual.rightArm.rotation.x = -gesture * 0.8;

    // Face player when close
    const pdx = playerPos.x - visual.root.position.x;
    const pdz = playerPos.z - visual.root.position.z;
    if (Math.hypot(pdx, pdz) < 7.5) {
      const targetYaw = Math.atan2(pdx, pdz);
      const diff = Math.atan2(Math.sin(targetYaw - visual.root.rotation.y), Math.cos(targetYaw - visual.root.rotation.y));
      visual.root.rotation.y += diff * Math.min(1, dt * 4);
    }
  }

  // Subtle head breath & nod
  visual.head.position.y = 1.66 + Math.sin(elapsed * 2.2 + visual.id.length) * 0.012;

  // Natural blinking
  visual.blinkTimer -= dt;
  const blinking = visual.blinkTimer < 0.12 && visual.blinkTimer > 0;
  const eyeScaleY = blinking ? 0.15 : mood === 'happy' || mood === 'excited' ? 0.85 : 1;
  visual.leftEye.scale.y = eyeScaleY;
  visual.rightEye.scale.y = eyeScaleY;
  if (visual.blinkTimer <= 0) visual.blinkTimer = 2.6 + Math.random() * 2.8;

  // Mood-driven facial expressions & ground halo
  const haloMat = visual.moodHalo.material as THREE.MeshBasicMaterial;
  switch (mood) {
    case 'happy':
    case 'excited':
      visual.mouth.scale.set(1.3, 1.35, 1);
      visual.leftBrow.rotation.z = 0.08;
      visual.rightBrow.rotation.z = -0.08;
      haloMat.color.set('#22c55e');
      break;
    case 'shy':
    case 'warm':
      visual.mouth.scale.set(1.15, 1.1, 1);
      visual.leftBrow.rotation.z = 0.12;
      visual.rightBrow.rotation.z = -0.12;
      haloMat.color.set('#ec4899');
      break;
    case 'sad':
    case 'jealous':
    case 'annoyed':
      visual.mouth.scale.set(0.8, 0.75, 1);
      visual.leftBrow.rotation.z = -0.22;
      visual.rightBrow.rotation.z = 0.22;
      haloMat.color.set('#ef4444');
      break;
    case 'thoughtful':
      visual.mouth.scale.set(0.9, 0.9, 1);
      visual.leftBrow.rotation.z = -0.08;
      visual.rightBrow.rotation.z = 0.18;
      haloMat.color.set('#a78bfa');
      break;
    default:
      visual.mouth.scale.set(1, 1, 1);
      visual.leftBrow.rotation.z = 0;
      visual.rightBrow.rotation.z = 0;
      haloMat.color.set('#38bdf8');
  }
}
