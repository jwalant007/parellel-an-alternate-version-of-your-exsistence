import * as THREE from 'three';
import { MoodType, NpcDefinition } from '../types/game';

export interface NpcVisual {
  id: string;
  def: NpcDefinition;
  root: THREE.Group;
  head: THREE.Group;
  torso: THREE.Mesh;
  hairBack?: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  leftPupil: THREE.Mesh;
  rightPupil: THREE.Mesh;
  leftBlush: THREE.Mesh;
  rightBlush: THREE.Mesh;
  mouth: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  umbrella: THREE.Group;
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
  sprite.position.set(0, 2.34, 0);
  return sprite;
}

export function createNpcVisual(def: NpcDefinition): NpcVisual {
  const root = new THREE.Group();
  const s = def.appearance.heightScale || 1;
  root.scale.set(s, s, s);
  root.userData = { interactKind: 'npc', npcId: def.id, label: `Talk to ${def.name}`, hint: def.role };

  const skinMat = new THREE.MeshStandardMaterial({ color: def.appearance.skinTone, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: def.appearance.hairColor, roughness: 0.8 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: def.appearance.shirtColor, roughness: 0.84 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: def.appearance.pantsColor, roughness: 0.88 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: def.appearance.shoeColor, roughness: 0.58 });

  const haloMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
  });
  const moodHalo = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.54, 32), haloMat);
  moodHalo.rotation.x = -Math.PI / 2;
  moodHalo.position.y = 0.03;
  root.add(moodHalo);

  const legGeo = new THREE.CapsuleGeometry(0.11, 0.52, 6, 12);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.13, 0.42, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.13, 0.42, 0);
  rightLeg.castShadow = true;
  root.add(leftLeg, rightLeg);

  const shoeGeo = new THREE.BoxGeometry(0.16, 0.09, 0.26);
  const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
  lShoe.position.set(0, -0.36, 0.05);
  leftLeg.add(lShoe);
  const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rShoe.position.set(0, -0.36, 0.05);
  rightLeg.add(rShoe);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.42, 10, 16), shirtMat);
  torso.scale.set(1.05, 1, 0.72);
  torso.position.set(0, 1.08, 0);
  torso.castShadow = true;
  root.add(torso);

  if (def.appearance.accentAccessory === 'scarf') {
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.05, 8, 20),
      new THREE.MeshStandardMaterial({ color: '#c2976b', roughness: 0.92 }),
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 1.4, 0);
    root.add(scarf);
  }

  const armGeo = new THREE.CapsuleGeometry(0.072, 0.44, 6, 12);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.31, 1.12, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.31, 1.12, 0);
  rightArm.castShadow = true;
  root.add(leftArm, rightArm);

  const handGeo = new THREE.SphereGeometry(0.068, 10, 10);
  const lHand = new THREE.Mesh(handGeo, skinMat);
  lHand.position.y = -0.28;
  leftArm.add(lHand);
  const rHand = new THREE.Mesh(handGeo, skinMat);
  rHand.position.y = -0.28;
  rightArm.add(rHand);

  if (def.appearance.accentAccessory === 'clipboard') {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.28, 0.03),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 }),
    );
    board.position.set(0, -0.22, 0.14);
    board.rotation.x = -0.35;
    rightArm.add(board);
  }

  // Umbrella prop (opens automatically during Rain / HeavyRain / Thunderstorm)
  const umbrella = new THREE.Group();
  umbrella.position.set(0.24, 1.38, 0.16);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.96, 8),
    new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.3 }),
  );
  shaft.position.y = 0.45;
  umbrella.add(shaft);
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.66, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
    new THREE.MeshStandardMaterial({
      color: def.id.charCodeAt(0) % 2 === 0 ? '#1e3a5f' : '#7f1d3a',
      roughness: 0.42,
      side: THREE.DoubleSide,
    }),
  );
  canopy.position.y = 0.62;
  canopy.castShadow = true;
  umbrella.add(canopy);
  umbrella.visible = false;
  root.add(umbrella);

  const head = new THREE.Group();
  head.position.set(0, 1.66, 0);
  root.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 18), skinMat);
  skull.scale.set(0.95, 1.05, 0.96);
  skull.castShadow = true;
  head.add(skull);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.068, 8), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.018, 0.2);
  head.add(nose);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.y = 0.025;
  head.add(hairCap);
  let hairBack: THREE.Mesh | undefined;
  if (def.appearance.hairStyle === 'long' || def.appearance.hairStyle === 'bob' || def.appearance.hairStyle === 'wavy') {
    hairBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, def.appearance.hairStyle === 'long' ? 0.34 : 0.2, 0.14),
      hairMat,
    );
    hairBack.position.set(0, -0.08, -0.15);
    head.add(hairBack);
  } else if (def.appearance.hairStyle === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), hairMat);
    bun.position.set(0, 0.13, -0.2);
    head.add(bun);
  }

  if (def.appearance.accentAccessory === 'cap') {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.22, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.75 }),
    );
    cap.position.set(0, 0.16, 0);
    head.add(cap);
    const brim = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.025, 0.18),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.75 }),
    );
    brim.position.set(0, 0.13, 0.2);
    head.add(brim);
  }

  const scleraMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.22 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#111827' });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 10), scleraMat);
  leftEye.scale.set(1.15, 0.9, 0.65);
  leftEye.position.set(-0.068, 0.018, 0.182);
  const leftPupil = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), pupilMat);
  leftPupil.position.set(0, 0, 0.024);
  leftEye.add(leftPupil);

  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 10), scleraMat);
  rightEye.scale.set(1.15, 0.9, 0.65);
  rightEye.position.set(0.068, 0.018, 0.182);
  const rightPupil = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), pupilMat);
  rightPupil.position.set(0, 0, 0.024);
  rightEye.add(rightPupil);
  head.add(leftEye, rightEye);

  const blushMat = new THREE.MeshBasicMaterial({ color: '#f472b6', transparent: true, opacity: 0.0 });
  const leftBlush = new THREE.Mesh(new THREE.CircleGeometry(0.036, 12), blushMat);
  leftBlush.position.set(-0.105, -0.028, 0.182);
  const rightBlush = new THREE.Mesh(new THREE.CircleGeometry(0.036, 12), blushMat.clone());
  rightBlush.position.set(0.105, -0.028, 0.182);
  head.add(leftBlush, rightBlush);

  const browMat = new THREE.MeshBasicMaterial({ color: def.appearance.hairColor });
  const leftBrow = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.014), browMat);
  leftBrow.position.set(-0.068, 0.064, 0.195);
  const rightBrow = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.014), browMat);
  rightBrow.position.set(0.068, 0.064, 0.195);
  head.add(leftBrow, rightBrow);

  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.088, 0.018, 0.016),
    new THREE.MeshBasicMaterial({ color: '#7f1d1d' }),
  );
  mouth.position.set(0, -0.072, 0.19);
  head.add(mouth);

  if (def.appearance.accentAccessory === 'glasses') {
    const rimMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.78, roughness: 0.18 });
    const lRim = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 18), rimMat);
    lRim.position.set(-0.068, 0.018, 0.205);
    const rRim = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 18), rimMat);
    rRim.position.set(0.068, 0.018, 0.205);
    head.add(lRim, rRim);
  }

  root.add(makeNameSprite(def.name, def.role));

  return {
    id: def.id,
    def,
    root,
    head,
    torso,
    hairBack,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    leftEye,
    rightEye,
    leftPupil,
    rightPupil,
    leftBlush,
    rightBlush,
    mouth,
    leftBrow,
    rightBrow,
    umbrella,
    moodHalo,
    blinkTimer: 1.5 + Math.random() * 2.5,
  };
}

export function updateNpcVisual(
  visual: NpcVisual,
  targetPos: { x: number; z: number },
  playerPos: THREE.Vector3,
  mood: MoodType,
  weather: string,
  dt: number,
  elapsed: number,
) {
  const dx = targetPos.x - visual.root.position.x;
  const dz = targetPos.z - visual.root.position.z;
  const dist = Math.hypot(dx, dz);

  const isWet = weather === 'Rain' || weather === 'HeavyRain' || weather === 'Thunderstorm';
  visual.umbrella.visible = isWet;

  if (dist > 0.25) {
    const speed = Math.min(2.8, dist * 2.2);
    visual.root.position.x += (dx / dist) * speed * dt;
    visual.root.position.z += (dz / dist) * speed * dt;
    const walkYaw = Math.atan2(dx, dz);
    const diff = Math.atan2(Math.sin(walkYaw - visual.root.rotation.y), Math.cos(walkYaw - visual.root.rotation.y));
    visual.root.rotation.y += diff * Math.min(1, dt * 6);
    const swing = Math.sin(elapsed * 7.5 + visual.id.charCodeAt(0)) * 0.42;
    visual.leftLeg.rotation.x = swing;
    visual.rightLeg.rotation.x = -swing;
    visual.leftArm.rotation.x = -swing * 0.65;
    visual.rightArm.rotation.x = isWet ? -0.45 : swing * 0.65;
    visual.torso.rotation.z = Math.sin(elapsed * 7.5 + visual.id.charCodeAt(0)) * 0.04;
  } else {
    visual.leftLeg.rotation.x = THREE.MathUtils.lerp(visual.leftLeg.rotation.x, 0, dt * 8);
    visual.rightLeg.rotation.x = THREE.MathUtils.lerp(visual.rightLeg.rotation.x, 0, dt * 8);
    visual.torso.rotation.z = THREE.MathUtils.lerp(visual.torso.rotation.z, 0, dt * 6);
    const gesture = Math.sin(elapsed * 1.9 + visual.id.charCodeAt(0)) * 0.08;
    visual.leftArm.rotation.x = gesture;
    visual.rightArm.rotation.x = isWet ? -0.55 : -gesture * 0.8;

    const pdx = playerPos.x - visual.root.position.x;
    const pdz = playerPos.z - visual.root.position.z;
    if (Math.hypot(pdx, pdz) < 8.5) {
      const targetYaw = Math.atan2(pdx, pdz);
      const diff = Math.atan2(Math.sin(targetYaw - visual.root.rotation.y), Math.cos(targetYaw - visual.root.rotation.y));
      visual.root.rotation.y += diff * Math.min(1, dt * 4);

      const localAngle = THREE.MathUtils.clamp(diff, -0.35, 0.35);
      visual.leftPupil.position.x = THREE.MathUtils.lerp(visual.leftPupil.position.x, localAngle * 0.032, dt * 10);
      visual.rightPupil.position.x = THREE.MathUtils.lerp(visual.rightPupil.position.x, localAngle * 0.032, dt * 10);
    } else {
      visual.leftPupil.position.x = THREE.MathUtils.lerp(visual.leftPupil.position.x, 0, dt * 4);
      visual.rightPupil.position.x = THREE.MathUtils.lerp(visual.rightPupil.position.x, 0, dt * 4);
    }
  }

  visual.head.position.y = 1.66 + Math.sin(elapsed * 2.2 + visual.id.length) * 0.012;
  visual.torso.scale.y = 1 + Math.sin(elapsed * 2.2 + visual.id.length) * 0.012;
  if (visual.hairBack) {
    const windMul = weather === 'Windy' || weather === 'Thunderstorm' ? 0.14 : 0.03;
    visual.hairBack.rotation.z = Math.sin(elapsed * 3.1 + visual.id.length) * windMul;
  }

  visual.blinkTimer -= dt;
  const blinking = visual.blinkTimer < 0.12 && visual.blinkTimer > 0;
  const targetEyeY = blinking ? 0.1 : mood === 'happy' || mood === 'excited' ? 0.78 : 0.9;
  visual.leftEye.scale.y = THREE.MathUtils.lerp(visual.leftEye.scale.y, targetEyeY, dt * 18);
  visual.rightEye.scale.y = THREE.MathUtils.lerp(visual.rightEye.scale.y, targetEyeY, dt * 18);
  if (visual.blinkTimer <= 0) visual.blinkTimer = 2.6 + Math.random() * 2.8;

  const haloMat = visual.moodHalo.material as THREE.MeshBasicMaterial;
  const lBlush = visual.leftBlush.material as THREE.MeshBasicMaterial;
  const rBlush = visual.rightBlush.material as THREE.MeshBasicMaterial;
  let mSX = 1, mSY = 1, bL = 0, bR = 0, blushTarget = 0;

  switch (mood) {
    case 'happy':
    case 'excited':
      mSX = 1.32; mSY = 1.4; bL = 0.09; bR = -0.09; haloMat.color.set('#22c55e');
      break;
    case 'shy':
    case 'warm':
      mSX = 1.15; mSY = 1.12; bL = 0.12; bR = -0.12; blushTarget = mood === 'shy' ? 0.55 : 0.25; haloMat.color.set('#ec4899');
      break;
    case 'sad':
    case 'jealous':
    case 'annoyed':
      mSX = 0.8; mSY = 0.72; bL = -0.22; bR = 0.22; haloMat.color.set('#ef4444');
      break;
    case 'thoughtful':
      mSX = 0.92; mSY = 0.9; bL = -0.08; bR = 0.18; haloMat.color.set('#a78bfa');
      break;
    default:
      haloMat.color.set('#38bdf8');
  }

  visual.mouth.scale.x = THREE.MathUtils.lerp(visual.mouth.scale.x, mSX, dt * 7);
  visual.mouth.scale.y = THREE.MathUtils.lerp(visual.mouth.scale.y, mSY, dt * 7);
  visual.leftBrow.rotation.z = THREE.MathUtils.lerp(visual.leftBrow.rotation.z, bL, dt * 7);
  visual.rightBrow.rotation.z = THREE.MathUtils.lerp(visual.rightBrow.rotation.z, bR, dt * 7);
  lBlush.opacity = THREE.MathUtils.lerp(lBlush.opacity, blushTarget, dt * 6);
  rBlush.opacity = THREE.MathUtils.lerp(rBlush.opacity, blushTarget, dt * 6);
}
