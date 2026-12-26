import * as THREE from "three";

export const WORLD_SIZE = 220;

export function buildWorld(scene: THREE.Scene): void {
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x87ceeb, 80, 220);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x445544, 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(60, 90, 40);
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
    new THREE.MeshStandardMaterial({ color: 0x5da244 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ color: 0x333338 });
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f0 });
  const addRoad = (x: number, z: number, w: number, d: number) => {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(x, 0.02, z);
    road.receiveShadow = true;
    scene.add(road);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(w === 12 ? 0.4 : w, d === 12 ? 0.4 : d), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.03, z);
    scene.add(line);
  };
  addRoad(0, 0, 12, WORLD_SIZE);
  addRoad(0, 0, WORLD_SIZE, 12);
  addRoad(0, -60, 8, 60);
  addRoad(50, 20, 8, 90);

  const box = (w: number, h: number, d: number, color: number, x: number, z: number) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color }),
    );
    m.position.set(x, h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };

  box(30, 18, 20, 0xb8a88a, -30, -30).name = "university";
  box(8, 6, 8, 0x9a8a7a, -30, -18);
  box(14, 8, 10, 0xc9c2b0, 25, -35);
  box(10, 6, 8, 0xa89888, -45, 25);
  box(12, 5, 12, 0xb0a898, 35, 45);

  const parking = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 24),
    new THREE.MeshStandardMaterial({ color: 0x3c3c42 }),
  );
  parking.rotation.x = -Math.PI / 2;
  parking.position.set(18, 0.02, -5);
  scene.add(parking);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2a });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7a2f });
  for (let i = 0; i < 24; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 90 + 10;
    const z = (Math.sin(i * 78.233) * 12578.1459 % 1) * 90 + 10;
    if (Math.abs(x) < 14 || Math.abs(z) < 14) continue;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2.4), trunkMat);
    trunk.position.set(x, 1.2, z);
    scene.add(trunk);
    const leaves = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 6), leafMat);
    leaves.position.set(x, 3.6, z);
    leaves.castShadow = true;
    scene.add(leaves);
  }

  const lampMat = new THREE.MeshStandardMaterial({ color: 0x222228, emissive: 0xfff2b0, emissiveIntensity: 0.6 });
  for (const [x, z] of [[-8, -40], [8, -20], [-8, 20], [8, 40], [40, 0], [-40, 0]] as const) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 6), lampMat);
    pole.position.set(x, 3, z);
    scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.4), lampMat);
    bulb.position.set(x, 6.1, z);
    scene.add(bulb);
  }
}
