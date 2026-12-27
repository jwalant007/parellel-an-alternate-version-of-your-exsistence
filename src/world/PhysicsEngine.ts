import * as THREE from 'three';

export type PhysicsMaterialKind = 'rubber' | 'wood' | 'ceramic' | 'paper' | 'glass';

export interface RigidBodyItem {
  id: string;
  label: string;
  mesh: THREE.Object3D;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  radius: number;
  halfHeight: number;
  mass: number;       // kg
  restitution: number; // bounciness 0..1
  friction: number;    // ground damping
  material: PhysicsMaterialKind;
  grabable: boolean;
  breakable?: boolean;
  broken?: boolean;
  sleeping?: boolean;
  floorYOffset?: number;
}

export interface PhysicsShard {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  life: number;
}

export interface WorldBoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface PhysicsCallbacks {
  onImpact?: (material: PhysicsMaterialKind, speed: number) => void;
  onShatter?: (label: string, position: THREE.Vector3) => void;
}

export class PhysicsWorld {
  public bodies: RigidBodyItem[] = [];
  public shards: PhysicsShard[] = [];
  public heldBodyId: string | null = null;
  private gravity = 14.5;
  private scene: THREE.Scene;
  private callbacks: PhysicsCallbacks;

  constructor(scene: THREE.Scene, callbacks: PhysicsCallbacks = {}) {
    this.scene = scene;
    this.callbacks = callbacks;
  }

  addBody(body: RigidBodyItem) {
    this.bodies.push(body);
  }

  getBody(id: string): RigidBodyItem | undefined {
    return this.bodies.find((b) => b.id === id);
  }

  grab(id: string): boolean {
    const b = this.getBody(id);
    if (!b || !b.grabable || b.broken) return false;
    this.heldBodyId = id;
    b.sleeping = false;
    b.vel.set(0, 0, 0);
    return true;
  }

  drop(throwDir?: THREE.Vector3, power = 0): RigidBodyItem | null {
    if (!this.heldBodyId) return null;
    const b = this.getBody(this.heldBodyId);
    this.heldBodyId = null;
    if (!b) return null;
    b.sleeping = false;
    if (throwDir && power > 0) {
      const scaled = power / Math.max(0.55, Math.sqrt(b.mass));
      b.vel.copy(throwDir).multiplyScalar(scaled);
      b.vel.y += 2.2;
      b.angVel.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4);
    }
    return b;
  }

  applyImpulse(id: string, impulse: THREE.Vector3) {
    const b = this.getBody(id);
    if (!b || b.broken) return;
    b.sleeping = false;
    b.vel.addScaledVector(impulse, 1 / Math.max(0.25, b.mass));
    b.angVel.set(impulse.z * 0.9, impulse.y * 0.4, -impulse.x * 0.9);
  }

  private shatter(body: RigidBodyItem) {
    body.broken = true;
    body.mesh.visible = false;
    const pos = body.mesh.position.clone();
    this.callbacks.onShatter?.(body.label, pos);

    const shardGeo = new THREE.TetrahedronGeometry(0.08, 0);
    const shardMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
      metalness: 0.3,
    });
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(shardGeo, shardMat);
      m.position.set(
        pos.x + (Math.random() - 0.5) * 0.25,
        pos.y + Math.random() * 0.2,
        pos.z + (Math.random() - 0.5) * 0.25,
      );
      this.scene.add(m);
      this.shards.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 4.5,
          1.2 + Math.random() * 2.8,
          (Math.random() - 0.5) * 4.5,
        ),
        angVel: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
        life: 6.0,
      });
    }
  }

  step(
    dt: number,
    colliders: WorldBoxCollider[],
    camera: THREE.Camera,
    cameraYaw: number,
    maxBodies = 60,
  ) {
    // Update held object smoothly in front of player camera (like carrying it)
    if (this.heldBodyId) {
      const held = this.getBody(this.heldBodyId);
      if (held) {
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const holdPos = camera.position.clone().addScaledVector(fwd, 1.35);
        holdPos.y = Math.max(held.halfHeight + 0.15, holdPos.y - 0.18);
        held.mesh.position.lerp(holdPos, Math.min(1, dt * 16));
        held.mesh.rotation.y = THREE.MathUtils.lerp(held.mesh.rotation.y, cameraYaw, dt * 10);
      }
    }

    const activeLimit = Math.min(this.bodies.length, maxBodies);
    for (let i = 0; i < activeLimit; i++) {
      const b = this.bodies[i];
      if (b.broken || b.id === this.heldBodyId || b.sleeping) continue;

      // Gravity + aerodynamic drag
      b.vel.y -= this.gravity * dt;
      b.vel.multiplyScalar(Math.max(0, 1 - dt * (b.material === 'rubber' ? 0.24 : 0.18)));

      // Aerodynamic Magnus spin curve force for footballs / spheres (F_magnus = k * (ω × v))
      if (b.material === 'rubber' && b.mesh.position.y > b.halfHeight + 0.08 && b.angVel.lengthSq() > 0.2) {
        const magnus = new THREE.Vector3().crossVectors(b.angVel, b.vel).multiplyScalar(0.055 * dt);
        b.vel.add(magnus);
        b.angVel.multiplyScalar(Math.max(0, 1 - dt * 0.45));
      }

      const nextX = THREE.MathUtils.clamp(b.mesh.position.x + b.vel.x * dt, -46, 46);
      const nextZ = THREE.MathUtils.clamp(b.mesh.position.z + b.vel.z * dt, -46, 46);
      const nextY = b.mesh.position.y + b.vel.y * dt;

      // World box collider bounce
      let collidedHoriz = false;
      for (const c of colliders) {
        if (nextX + b.radius > c.minX && nextX - b.radius < c.maxX && b.mesh.position.z + b.radius > c.minZ && b.mesh.position.z - b.radius < c.maxZ) {
          b.vel.x *= -b.restitution * 0.8;
          collidedHoriz = true;
        }
        if (b.mesh.position.x + b.radius > c.minX && b.mesh.position.x - b.radius < c.maxX && nextZ + b.radius > c.minZ && nextZ - b.radius < c.maxZ) {
          b.vel.z *= -b.restitution * 0.8;
          collidedHoriz = true;
        }
      }
      if (!collidedHoriz) {
        b.mesh.position.x = nextX;
        b.mesh.position.z = nextZ;
      }

      const floorY = b.halfHeight + (b.floorYOffset ?? 0);
      if (nextY <= floorY) {
        const impactSpeed = Math.abs(b.vel.y);
        b.mesh.position.y = floorY;

        if (impactSpeed > 1.2) {
          this.callbacks.onImpact?.(b.material, impactSpeed);
        }

        if (b.breakable && impactSpeed > 5.2) {
          this.shatter(b);
          continue;
        }

        if (impactSpeed > 0.7) {
          b.vel.y = impactSpeed * b.restitution;
        } else {
          b.vel.y = 0;
        }

        // Ground friction
        const damp = Math.max(0, 1 - b.friction * dt);
        b.vel.x *= damp;
        b.vel.z *= damp;
        b.angVel.multiplyScalar(damp);

        if (b.vel.lengthSq() < 0.008 && b.angVel.lengthSq() < 0.02) {
          b.vel.set(0, 0, 0);
          b.angVel.set(0, 0, 0);
          b.sleeping = true;
        }
      } else {
        b.mesh.position.y = nextY;
      }

      // Apply angular spin
      b.mesh.rotation.x += b.angVel.x * dt;
      b.mesh.rotation.y += b.angVel.y * dt;
      b.mesh.rotation.z += b.angVel.z * dt;
    }

    // Object-to-object elastic bump separation
    for (let i = 0; i < activeLimit; i++) {
      const a = this.bodies[i];
      if (a.broken || a.id === this.heldBodyId) continue;
      for (let j = i + 1; j < activeLimit; j++) {
        const b = this.bodies[j];
        if (b.broken || b.id === this.heldBodyId) continue;
        const dx = b.mesh.position.x - a.mesh.position.x;
        const dz = b.mesh.position.z - a.mesh.position.z;
        const dy = b.mesh.position.y - a.mesh.position.y;
        const dist = Math.hypot(dx, dz);
        const minDist = a.radius + b.radius;
        if (dist > 0.001 && dist < minDist && Math.abs(dy) < a.halfHeight + b.halfHeight) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = (minDist - dist) * 0.5;
          a.mesh.position.x -= nx * overlap;
          a.mesh.position.z -= nz * overlap;
          b.mesh.position.x += nx * overlap;
          b.mesh.position.z += nz * overlap;
          a.sleeping = false;
          b.sleeping = false;
          const push = 0.45;
          a.vel.x -= nx * push;
          a.vel.z -= nz * push;
          b.vel.x += nx * push;
          b.vel.z += nz * push;
        }
      }
    }

    // Update glass shatter shards
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.shards.splice(i, 1);
        continue;
      }
      s.vel.y -= this.gravity * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      if (s.mesh.position.y < 0.05) {
        s.mesh.position.y = 0.05;
        s.vel.y *= -0.35;
        s.vel.x *= 0.72;
        s.vel.z *= 0.72;
      }
      s.mesh.rotation.x += s.angVel.x * dt;
      s.mesh.rotation.y += s.angVel.y * dt;
    }
  }
}
