import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface BlenderAssetEntry {
  id: string;
  glbPath: string;
  loaded: boolean;
}

const loader = new GLTFLoader();

/**
 * Attempts to load a Blender-exported .glb model from public/models/.
 * Gracefully returns null if not yet exported, preserving procedural fallback meshes.
 */
export async function tryLoadBlenderModel(glbPath: string): Promise<THREE.Group | null> {
  try {
    const res = await fetch(glbPath, { method: 'HEAD' });
    if (!res.ok) return null;
    const gltf = await loader.loadAsync(glbPath);
    gltf.scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    return gltf.scene;
  } catch {
    return null;
  }
}

export const BLENDER_MODEL_PATHS: Record<string, string> = {
  football: '/models/football_match.glb',
  vase_1: '/models/glass_vase.glb',
  book_1: '/models/hardcover_book.glb',
  chair_1: '/models/cafe_chair.glb',
};
