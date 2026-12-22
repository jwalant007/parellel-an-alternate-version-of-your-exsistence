import * as THREE from 'three';

export class FirstPersonHands {
  public readonly group = new THREE.Group();
  private leftArm: THREE.Group;
  private rightArm: THREE.Group;
  private phoneMesh: THREE.Mesh;
  private skinMat: THREE.MeshStandardMaterial;
  private sleeveMat: THREE.MeshStandardMaterial;
  private interactTimer = 0;

  constructor(skinColor = '#d9a482', sleeveColor = '#1e3a5f') {
    this.skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72 });
    this.sleeveMat = new THREE.MeshStandardMaterial({ color: sleeveColor, roughness: 0.85 });

    this.leftArm = this.buildArm(-1);
    this.rightArm = this.buildArm(1);

    // Subtle phone prop in right hand when smartphone overlay is open
    const phoneGeo = new THREE.BoxGeometry(0.08, 0.15, 0.012);
    const phoneMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      emissive: '#38bdf8',
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.6,
    });
    this.phoneMesh = new THREE.Mesh(phoneGeo, phoneMat);
    this.phoneMesh.position.set(-0.02, 0.04, -0.06);
    this.phoneMesh.rotation.set(-0.3, 0.2, 0);
    this.phoneMesh.visible = false;
    this.rightArm.add(this.phoneMesh);

    this.group.add(this.leftArm, this.rightArm);
  }

  private buildArm(side: -1 | 1): THREE.Group {
    const arm = new THREE.Group();
    arm.position.set(side * 0.29, -0.27, -0.38);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.28, 10), this.sleeveMat);
    sleeve.rotation.x = Math.PI / 2.2;
    sleeve.position.set(0, -0.03, 0.08);
    arm.add(sleeve);

    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.12, 10), this.skinMat);
    wrist.rotation.x = Math.PI / 2.15;
    wrist.position.set(0, 0.01, -0.08);
    arm.add(wrist);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.038, 0.092), this.skinMat);
    hand.position.set(0, 0.02, -0.155);
    arm.add(hand);

    return arm;
  }

  setAppearance(skinColor: string, sleeveColor: string) {
    this.skinMat.color.set(skinColor);
    this.sleeveMat.color.set(sleeveColor);
  }

  triggerInteract() {
    this.interactTimer = 0.42;
  }

  update(
    dt: number,
    elapsed: number,
    moveSpeed: number,
    running: boolean,
    phoneOpen: boolean,
    driving: boolean,
  ) {
    this.interactTimer = Math.max(0, this.interactTimer - dt);
    const swayFreq = running ? 11 : 7;
    const bobAmp = Math.min(1, moveSpeed / 5) * (running ? 0.032 : 0.018);
    const breathe = Math.sin(elapsed * 2.1) * 0.005;

    // Left arm
    const lTargetY = driving ? -0.21 : -0.28 + Math.sin(elapsed * swayFreq) * bobAmp + breathe;
    const lTargetZ = driving ? -0.34 : -0.38 + Math.cos(elapsed * swayFreq) * bobAmp * 0.7;
    this.leftArm.position.y = THREE.MathUtils.lerp(this.leftArm.position.y, lTargetY, dt * 10);
    this.leftArm.position.z = THREE.MathUtils.lerp(this.leftArm.position.z, lTargetZ, dt * 10);
    this.leftArm.rotation.x = THREE.MathUtils.lerp(
      this.leftArm.rotation.x,
      driving ? 0.35 : Math.sin(elapsed * swayFreq) * bobAmp * 2.6,
      dt * 10,
    );

    // Right arm (raises smoothly when holding phone or interacting)
    this.phoneMesh.visible = phoneOpen;
    const reachOffset = this.interactTimer > 0 ? Math.sin((this.interactTimer / 0.42) * Math.PI) * 0.14 : 0;
    const rTargetY = phoneOpen
      ? -0.17 + breathe
      : driving
        ? -0.21
        : -0.28 - Math.sin(elapsed * swayFreq) * bobAmp + breathe + reachOffset * 0.4;
    const rTargetZ = phoneOpen
      ? -0.29
      : driving
        ? -0.34
        : -0.38 - Math.cos(elapsed * swayFreq) * bobAmp * 0.7 - reachOffset;
    const rTargetX = phoneOpen ? 0.18 : 0.29;

    this.rightArm.position.x = THREE.MathUtils.lerp(this.rightArm.position.x, rTargetX, dt * 10);
    this.rightArm.position.y = THREE.MathUtils.lerp(this.rightArm.position.y, rTargetY, dt * 10);
    this.rightArm.position.z = THREE.MathUtils.lerp(this.rightArm.position.z, rTargetZ, dt * 10);
    this.rightArm.rotation.x = THREE.MathUtils.lerp(
      this.rightArm.rotation.x,
      phoneOpen ? 0.55 : driving ? 0.35 : reachOffset * 2.5 - Math.sin(elapsed * swayFreq) * bobAmp * 2.6,
      dt * 10,
    );
  }
}
