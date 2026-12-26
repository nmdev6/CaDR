import * as THREE from "three";
import { textures } from "./textures";

export const WORLD_SIZE = 260;

export function buildWorld(scene: THREE.Scene): void {
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x9db8d4, 90, 240);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x556655, 1.1));
  const sun = new THREE.DirectionalLight(0xfff2dd, 2.0);
  sun.position.set(70, 100, 50);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -120;
  sun.shadow.camera.right = 120;
  sun.shadow.camera.top = 120;
  sun.shadow.camera.bottom = -120;
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
    new THREE.MeshStandardMaterial({ map: textures.grass(), roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ map: textures.asphalt(), roughness: 0.9 });
  const walkMat = new THREE.MeshStandardMaterial({ map: textures.sidewalk(), roughness: 1 });
  const addRoad = (x: number, z: number, w: number, d: number) => {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(x, 0.02, z);
    road.receiveShadow = true;
    scene.add(road);
    const sw = 3;
    for (const [sx, sz, sw2, sd2] of [
      [x - w / 2 - sw / 2, z, sw, d],
      [x + w / 2 + sw / 2, z, sw, d],
    ] as const) {
      if (Math.abs(x) > WORLD_SIZE / 2) continue;
      const walk = new THREE.Mesh(new THREE.PlaneGeometry(sw2, sd2), walkMat);
      walk.rotation.x = -Math.PI / 2;
      walk.position.set(sx, 0.015, sz);
      walk.receiveShadow = true;
      scene.add(walk);
    }
    if (d > w) {
      for (const sz of [z - d / 2 - sw / 2, z + d / 2 + sw / 2]) {
        const walk = new THREE.Mesh(new THREE.PlaneGeometry(w, sw), walkMat);
        walk.rotation.x = -Math.PI / 2;
        walk.position.set(x, 0.015, sz);
        scene.add(walk);
      }
    }
  };
  addRoad(0, 0, 14, WORLD_SIZE);
  addRoad(0, 0, WORLD_SIZE, 14);
  addRoad(0, -70, 10, 70);
  addRoad(60, 30, 10, 110);
  addRoad(-70, 50, 10, 90);

  const brickMat = new THREE.MeshStandardMaterial({ map: textures.brick(), roughness: 0.95 });
  const concMat = new THREE.MeshStandardMaterial({ map: textures.concrete(), roughness: 1 });
  const glassMat = new THREE.MeshStandardMaterial({ map: textures.glass(), metalness: 0.4, roughness: 0.15 });

  const building = (
    w: number, h: number, d: number, x: number, z: number,
    wall: THREE.Material = brickMat, windows = true,
  ) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    if (windows) {
      const rows = Math.max(1, Math.floor(h / 4));
      const cols = Math.max(1, Math.floor(w / 4));
      const winGeo = new THREE.PlaneGeometry(1.6, 2.2);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const win = new THREE.Mesh(winGeo, glassMat);
          win.position.set(-w / 2 + 2.4 + c * ((w - 4) / Math.max(1, cols - 1)), 2.5 + r * 3.6, d / 2 + 0.01);
          g.add(win);
        }
      }
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.5, d + 0.6), concMat);
    roof.position.y = h + 0.25;
    g.add(roof);
    g.position.set(x, 0, z);
    scene.add(g);
    return g;
  };

  building(34, 20, 22, -34, -34);                 // university main
  building(10, 8, 10, -34, -20, concMat, false);   // entrance hall
  building(16, 9, 12, 28, -40);                     // library
  building(12, 7, 10, -50, 28, concMat);            // dorm
  building(14, 6, 14, 38, 48, brickMat);            // shop
  building(18, 10, 12, -60, -60, concMat);           // cafeteria
  building(10, 6, 8, 70, -10, brickMat, false);    // garage
  building(12, 8, 10, 20, 70, concMat);             // apartments
  building(12, 8, 10, -30, 80, brickMat);          // apartments

  const parking = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 26),
    new THREE.MeshStandardMaterial({ map: textures.asphalt(), roughness: 0.9 }),
  );
  parking.rotation.x = -Math.PI / 2;
  parking.position.set(20, 0.02, -6);
  parking.receiveShadow = true;
  scene.add(parking);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 1 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7a2f, roughness: 1 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x3a8a3a, roughness: 1 });
  let placed = 0;
  for (let i = 0; i < 60 && placed < 34; i++) {
    const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 110 + 10;
    const z = ((Math.sin(i * 78.233) * 12578.1459) % 1) * 110 + 10;
    if (Math.abs(x) < 16 || Math.abs(z) < 16) continue;
    if (i % 5 === 0) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), bushMat);
      bush.position.set(x, 0.7, z);
      bush.scale.y = 0.7;
      bush.castShadow = true;
      scene.add(bush);
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 2.6), trunkMat);
      trunk.position.set(x, 1.3, z);
      trunk.castShadow = true;
      scene.add(trunk);
      const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1, 1), leafMat);
      leaves.position.set(x, 4, z);
      leaves.castShadow = true;
      scene.add(leaves);
    }
    placed++;
  }

  const benchMat = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 1 });
  for (const [x, z, ry] of [[-24, -16, 0], [-20, -44, Math.PI], [30, -30, Math.PI / 2], [10, 30, 0]] as const) {
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.7), benchMat);
    seat.position.y = 0.5;
    seat.castShadow = true;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 0.1), benchMat);
    back.position.set(0, 0.9, -0.32);
    bench.add(back);
    for (const bx of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.6), benchMat);
      leg.position.set(bx, 0.25, 0);
      bench.add(leg);
    }
    bench.position.set(x, 0, z);
    bench.rotation.y = ry;
    scene.add(bench);
  }

  const lampMat = new THREE.MeshStandardMaterial({ color: 0x22242a });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffe9a0, emissiveIntensity: 0.9 });
  for (const [x, z] of [[-9, -50], [9, -30], [-9, 30], [9, 50], [50, 0], [-50, 0], [30, -70], [-40, 70]] as const) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 6.5), lampMat);
    pole.position.set(x, 3.25, z);
    pole.castShadow = true;
    scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.35), bulbMat);
    bulb.position.set(x, 6.6, z);
    scene.add(bulb);
  }

  const signMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.6 });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 0.15), signMat);
  sign.position.set(-34, 3.2, -22.5);
  sign.castShadow = true;
  scene.add(sign);
  const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2), lampMat);
  signPole.position.set(-34, 1.6, -22.5);
  scene.add(signPole);
}
