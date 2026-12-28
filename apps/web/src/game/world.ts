import * as THREE from "three";
import { textures } from "./textures";

export const WORLD_SIZE = 260;

const MANSION = { x: -40, z: -55, w: 46, d: 18, h: 16 };

export interface Collider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
export const colliders: Collider[] = [];
export const col = (cx: number, cz: number, w: number, d: number) => {
  colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 });
};

export function buildWorld(scene: THREE.Scene): { mansion: THREE.Group; interior: THREE.Group } {
  const mansion = buildMansion(scene);
  const interior = buildInterior(scene);
  interior.visible = false;
  scene.background = new THREE.Color(0x9ec8e8);
  scene.fog = new THREE.Fog(0xaecbe0, 100, 300);

  scene.add(new THREE.HemisphereLight(0xfff8ec, 0x6a7a5a, 1.15));
  const sun = new THREE.DirectionalLight(0xffe8c4, 2.2);
  sun.position.set(80, 110, 60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -130;
  sun.shadow.camera.right = 130;
  sun.shadow.camera.top = 130;
  sun.shadow.camera.bottom = -130;
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
    new THREE.MeshStandardMaterial({ map: textures.lawn(), roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 500),
    new THREE.MeshStandardMaterial({ color: 0x1e6fa8, roughness: 0.35, metalness: 0.1 }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.6, WORLD_SIZE / 2 + 220);
  scene.add(sea);

  const roadMat = new THREE.MeshStandardMaterial({ map: textures.asphalt(), roughness: 0.9 });
  const walkMat = new THREE.MeshStandardMaterial({ map: textures.sidewalk(), roughness: 1 });
  const addRoad = (x: number, z: number, w: number, d: number) => {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(x, 0.02, z);
    road.receiveShadow = true;
    scene.add(road);
  };
  addRoad(0, 10, 14, WORLD_SIZE);
  addRoad(0, 10, WORLD_SIZE, 14);
  addRoad(60, 40, 10, 100);
  addRoad(-80, 60, 10, 80);

  const gravelMat = new THREE.MeshStandardMaterial({ map: textures.gravel(), roughness: 1 });
  const path = (x: number, z: number, w: number, d: number, ry = 0) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), gravelMat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = ry;
    p.position.set(x, 0.015, z);
    p.receiveShadow = true;
    scene.add(p);
  };
  path(-40, -30, 8, 30);
  path(-40, -20, 40, 7);
  path(-15, -35, 7, 45, 0.5);
  path(-65, -35, 7, 45, -0.5);
  path(-40, -75, 50, 7);

  buildGardens(scene);

  const drive = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 18),
    new THREE.MeshStandardMaterial({ map: textures.asphalt(), roughness: 0.9 }),
  );
  drive.rotation.x = -Math.PI / 2;
  drive.position.set(MANSION.x, 0.018, MANSION.z + MANSION.d / 2 + 13);
  drive.receiveShadow = true;
  scene.add(drive);

  const lineMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f0 });
  for (let i = 0; i <= 10; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 7), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(MANSION.x - 27 + i * 6, 0.03, MANSION.z + MANSION.d / 2 + 16.5);
    scene.add(line);
  }
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(58, 0.25), lineMat);
  lane.rotation.x = -Math.PI / 2;
  lane.position.set(MANSION.x, 0.03, MANSION.z + MANSION.d / 2 + 10);
  scene.add(lane);

  const pTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 90px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", 64, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const pSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 2.4, 0.15),
    new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.7 }),
  );
  pSign.position.set(MANSION.x - 30, 2.6, MANSION.z + MANSION.d / 2 + 8);
  pSign.castShadow = true;
  scene.add(pSign);
  col(MANSION.x - 30, MANSION.z + MANSION.d / 2 + 8, 0.4, 0.4);

  buildParkingCars(scene);
  buildExtraBuildings(scene, textures);

  const signTex = (() => {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 160;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#dfe8d8";
    ctx.fillRect(0, 0, 1024, 160);
    ctx.fillStyle = "#3a4a3a";
    ctx.font = "bold 110px Georgia";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("BELROSE", 512, 84);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(16, 2.5, 0.6),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8 }),
  );
  sign.position.set(MANSION.x, 1.25, MANSION.z + MANSION.d / 2 + 9);
  sign.castShadow = true;
  scene.add(sign);
  col(MANSION.x, MANSION.z + MANSION.d / 2 + 9, 16, 0.8);

  const topMat = new THREE.MeshStandardMaterial({ color: 0x2f7a35, roughness: 1 });
  for (const tx of [MANSION.x - 16, MANSION.x + 8]) {
    const top = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), topMat);
    top.position.set(tx, 1.6, MANSION.z + MANSION.d / 2 + 6.5);
    top.castShadow = true;
    scene.add(top);
  }

  addRoad(0, WORLD_SIZE / 2 - 8, WORLD_SIZE, 10);
  const railMat = new THREE.MeshStandardMaterial({ color: 0xb8b8c0, metalness: 0.7, roughness: 0.4 });
  for (let x = -WORLD_SIZE / 2 + 4; x < WORLD_SIZE / 2; x += 6) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1, 0.15), railMat);
    post.position.set(x, 0.5, WORLD_SIZE / 2 - 3.2);
    scene.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(WORLD_SIZE, 0.18, 0.18), railMat);
  rail.position.set(0, 0.95, WORLD_SIZE / 2 - 3.2);
  scene.add(rail);

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 1 });
  for (let i = 0; i < 10; i++) {
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + Math.random() * 3, 0), rockMat);
    rock.position.set(-60 + i * 14 + Math.random() * 6, -0.5 + Math.random(), WORLD_SIZE / 2 + 8 + Math.random() * 20);
    rock.rotation.set(Math.random(), Math.random(), Math.random());
    scene.add(rock);
  }

  const parking = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 26),
    new THREE.MeshStandardMaterial({ map: textures.asphalt(), roughness: 0.9 }),
  );
  parking.rotation.x = -Math.PI / 2;
  parking.position.set(20, 0.02, -6);
  parking.receiveShadow = true;
  scene.add(parking);

  const lampMat = new THREE.MeshStandardMaterial({ color: 0x22242a });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffe9a0, emissiveIntensity: 0.9 });
  for (const [x, z] of [[-9, -40], [9, -20], [-9, 40], [9, 60], [50, 10], [-60, 10], [-40, -48], [-40, -12], [-16, -35], [28, -38], [62, 42], [-80, 62], [0, WORLD_SIZE / 2 - 14], [40, WORLD_SIZE / 2 - 14]] as const) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 6.5), lampMat);
    pole.position.set(x, 3.25, z);
    pole.castShadow = true;
    scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.35), bulbMat);
    bulb.position.set(x, 6.6, z);
    scene.add(bulb);
  }
  return { mansion, interior };
}

function buildMansion(scene: THREE.Scene): THREE.Group {
  const { x, z, w, d, h } = MANSION;
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ map: textures.limestone(), roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.roofTile(), roughness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ map: textures.glass(), metalness: 0.5, roughness: 0.12 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf2ede0, roughness: 0.7 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x3d5a45, roughness: 0.9 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.7 });

  const addBox = (bw: number, bh: number, bd: number, px: number, py: number, pz: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    m.position.set(px, py, pz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };

  addBox(w, h, d, 0, h / 2, 0, stone);
  addBox(16, h - 4, d + 2, -w / 2 - 8, (h - 4) / 2, 0, stone);
  addBox(16, h - 4, d + 2, w / 2 + 8, (h - 4) / 2, 0, stone);

  const roofH = 5;
  const roofL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, w + 34, 3, 1), roofMat);
  roofL.rotation.z = Math.PI / 2;
  roofL.rotation.y = Math.PI / 2;
  roofL.scale.set(1, roofH, 1);
  roofL.position.set(0, h + roofH / 2 - 0.1, 0);
  roofL.castShadow = true;
  g.add(roofL);

  const win = (px: number, py: number, pz: number, ry = 0, balcony = false) => {
    const winG = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.6), glassMat);
    winG.add(glass);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.0, 0.12), frameMat);
    frame.position.z = -0.05;
    winG.add(frame);
    const shL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 0.08), shutterMat);
    shL.position.set(-1.15, 0, 0.04);
    winG.add(shL);
    const shR = shL.clone();
    shR.position.x = 1.15;
    winG.add(shR);
    if (balcony) {
      const railMat = new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.5, metalness: 0.6 });
      const floor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.9), stone);
      floor.position.set(0, -1.62, 0.45);
      winG.add(floor);
      for (let i = 0; i < 9; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), railMat);
        bar.position.set(-0.95 + i * 0.24, -1.15, 0.85);
        winG.add(bar);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.08), railMat);
      top.position.set(0, -0.78, 0.85);
      winG.add(top);
    }
    winG.position.set(px, py, pz);
    winG.rotation.y = ry;
    g.add(winG);
  };

  const cols = Math.floor(w / 5);
  for (let f = 0; f < 3; f++) {
    const py = 3 + f * 4.6;
    for (let c = 0; c < cols; c++) {
      const px = -w / 2 + 3 + c * ((w - 6) / (cols - 1));
      win(px, py, d / 2 + 0.06, 0, f === 1);
      if (f < 2) win(px, py, -d / 2 - 0.06, Math.PI);
    }
  }
  for (const wx of [-w / 2 - 8, w / 2 + 8]) {
    for (let f = 0; f < 2; f++) win(wx, 3 + f * 4.6, (d + 2) / 2 + 0.06, 0, f === 1);
  }

  for (const [qx, qz] of [[-w / 2 - 8, 0], [w / 2 + 8, 0]] as const) {
    for (let f = 0; f < 4; f++) {
      addBox(2.2, 1.4, d + 2.4, qx + (f % 2 ? 0.4 : -0.4), 0.7 + f * 1.4, qz, stone);
    }
  }

  for (const cx of [-w / 4, 0, w / 4]) {
    addBox(2, 2.6, 2, cx, h + roofH + 0.6, -d / 4, stone);
  }

  const porticoX = -w / 4;
  const porticoZ = d / 2 + 4;
  for (let i = 0; i < 5; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 9, 14), stone);
    col.position.set(porticoX - 8 + i * 4, 4.5, porticoZ);
    col.castShadow = true;
    g.add(col);
  }
  const pediment = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 21, 3, 1), stone);
  pediment.rotation.z = Math.PI / 2;
  pediment.scale.set(1, 2.6, 1);
  pediment.position.set(porticoX, 9.6, porticoZ);
  g.add(pediment);
  addBox(22, 0.8, 9, porticoX, 9.2, porticoZ, stone);

  addBox(5, 6, 1, porticoX, 3, d / 2 + 0.1, doorMat);
  addBox(2, 4, 1.2, porticoX - 4, 2, d / 2 + 0.1, doorMat);
  addBox(2, 4, 1.2, porticoX + 4, 2, d / 2 + 0.1, doorMat);

  for (let s = 0; s < 6; s++) {
    addBox(14 - s * 1.4, 0.5, 1.4, porticoX, 0.25 + s * 0.5, porticoZ + 4 + s * 1.1, stone);
  }
  for (const side of [-1, 1]) {
    for (let s = 0; s < 6; s++) {
      addBox(0.5, 0.5 + s * 0.5, 1.4, porticoX + side * (7.2 - s * 0.7), 0.25 + s * 0.5, porticoZ + 4 + s * 1.1, stone);
    }
    addBox(0.4, 0.9, 8.5, porticoX + side * 7.2, 1.15, porticoZ + 7.5, stone);
  }
  const planterMat = new THREE.MeshStandardMaterial({ map: textures.limestone(), roughness: 0.9 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xe05a7a, roughness: 1 });
  for (const side of [-1, 1]) {
    addBox(1.6, 0.9, 1.6, porticoX + side * 9.5, 0.45, porticoZ + 8.5, planterMat);
    for (let i = 0; i < 3; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 5), flowerMat);
      fl.position.set(porticoX + side * 9.5 + (i - 1) * 0.45, 1.15, porticoZ + 8.5);
      g.add(fl);
    }
  }

  addBox(9, 1.6, 3, porticoX, h - 2.2, d / 2 + 1.2, stone);
  for (let i = 0; i < 5; i++) {
    const bal = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1, 0.25), frameMat);
    bal.position.set(porticoX - 3.6 + i * 1.8, h - 1.1, d / 2 + 2.4);
    g.add(bal);
  }
  addBox(9, 0.2, 0.3, porticoX, h - 0.55, d / 2 + 2.4, frameMat);

  for (let i = 0; i < 12; i++) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.1, 0.3), stone);
    post.position.set(-w / 2 - 16 + i * ((w + 32) / 11), h + 0.55, d / 2 + 0.3);
    g.add(post);
  }
  addBox(w + 34, 0.25, 0.4, 0, h + 1.1, d / 2 + 0.3, stone);

  const bannerMat = new THREE.MeshStandardMaterial({ map: textures.banner(), side: THREE.DoubleSide, roughness: 0.9 });
  for (const bx of [porticoX - 12, porticoX + 12]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.4), bannerMat);
    b.position.set(bx, h - 3.4, d / 2 + 0.35);
    g.add(b);
  }

  const lanternMat = new THREE.MeshStandardMaterial({ color: 0x2a2a30, emissive: 0xffdf9a, emissiveIntensity: 0.8 });
  for (const lx of [porticoX - 8, porticoX + 8]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.35), lanternMat);
    l.position.set(lx, 5.5, d / 2 + 0.5);
    g.add(l);
  }

  g.position.set(x, 0, z);
  scene.add(g);
  col(x, z, w + 34, d + 2);
  col(x + porticoX, z + porticoZ, 22, 12);
  return g;
}

function buildGardens(scene: THREE.Scene): void {
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 1 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x2c6e33, roughness: 1 });
  const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x3f9142, side: THREE.DoubleSide, roughness: 1 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2f7a35, roughness: 1 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x3a8a3a, roughness: 1 });

  const pine = (x: number, z: number, s: number) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.4 * s, 3 * s), trunkMat);
    trunk.position.set(x, 1.5 * s, z);
    trunk.castShadow = true;
    scene.add(trunk);
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry((3.2 - i * 0.8) * s, 2.6 * s, 9), pineMat);
      cone.position.set(x, (3.4 + i * 1.9) * s, z);
      cone.castShadow = true;
      scene.add(cone);
    }
    col(x, z, 0.9 * s, 0.9 * s);
  };
  const palm = (x: number, z: number, s: number) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.3 * s, 7 * s, 8), trunkMat);
    trunk.position.set(x, 3.5 * s, z);
    trunk.rotation.z = (Math.random() - 0.5) * 0.15;
    trunk.castShadow = true;
    scene.add(trunk);
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(1.2 * s, 4.2 * s), palmLeafMat);
      leaf.geometry.translate(0, 2.1 * s, 0);
      leaf.position.set(x, 7 * s, z);
      leaf.rotation.y = (i / 7) * Math.PI * 2;
      leaf.rotation.x = -0.5;
      leaf.castShadow = true;
      scene.add(leaf);
    }
    col(x, z, 0.7 * s, 0.7 * s);
  };

  for (const [x, z, s] of [[-85, -55, 1.4], [-95, -40, 1.1], [-75, -75, 1.6], [-100, -65, 1.3], [10, -80, 1.5], [-20, -90, 1.2], [30, -75, 1.0]] as const) pine(x, z, s);
  for (const [x, z, s] of [[-55, -30, 1.0], [-30, -28, 0.9], [-52, -38, 1.1], [15, -60, 0.8]] as const) palm(x, z, s);

  for (const [x, z, w, d] of [[-60, -30, 12, 2], [-25, -30, 10, 2], [-40, -68, 14, 2], [-40, -42, 2, 10]] as const) {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), hedgeMat);
    hedge.position.set(x, 0.55, z);
    hedge.castShadow = true;
    scene.add(hedge);
    col(x, z, w, d);
  }

  const flowerCols = [0xe05a7a, 0xf0c040, 0x9a6ae0, 0xf0f0f0, 0xe07a3a];
  for (let i = 0; i < 30; i++) {
    const x = -70 + Math.random() * 60;
    const z = -45 + Math.random() * 35;
    if (Math.abs(x - -40) < 26 && Math.abs(z - -30) < 12) continue;
    const f = new THREE.Mesh(
      new THREE.SphereGeometry(0.25 + Math.random() * 0.2, 6, 5),
      new THREE.MeshStandardMaterial({ color: flowerCols[i % flowerCols.length], roughness: 1 }),
    );
    f.position.set(x, 0.25, z);
    scene.add(f);
  }

  for (let i = 0; i < 16; i++) {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.9 + Math.random() * 0.6, 8, 6), bushMat);
    const x = -80 + Math.random() * 100;
    const z = -80 + Math.random() * 80;
    bush.position.set(x, 0.6, z);
    bush.scale.y = 0.75;
    bush.castShadow = true;
    scene.add(bush);
  }

  const chairCols = [0xe05a3a, 0x3a7ae0, 0xf0c040, 0x3ae08a, 0xe03a8a];
  const terrace = (cx: number, cz: number, n: number, rot: number) => {
    const pave = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 10),
      new THREE.MeshStandardMaterial({ map: textures.sidewalk(), roughness: 1 }),
    );
    pave.rotation.x = -Math.PI / 2;
    pave.position.set(cx, 0.012, cz);
    pave.receiveShadow = true;
    scene.add(pave);
    for (let i = 0; i < n; i++) {
      const chair = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.6), new THREE.MeshStandardMaterial({ color: chairCols[i % chairCols.length] }));
      seat.position.y = 0.45;
      chair.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.08), seat.material);
      back.position.set(0, 0.85, -0.26);
      chair.add(back);
      for (const [lx, lz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] as const) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.45, 0.07), trunkMat);
        leg.position.set(lx, 0.22, lz);
        chair.add(leg);
      }
      const a = (i / n) * Math.PI * 2;
      chair.position.set(cx + Math.cos(a) * 3.2, 0, cz + Math.sin(a) * 2.2);
      chair.rotation.y = rot + a + Math.PI / 2;
      scene.add(chair);
      col(chair.position.x, chair.position.z, 0.7, 0.7);
    }
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.07, 14), trunkMat);
    table.position.set(cx, 0.75, cz);
    table.castShadow = true;
    scene.add(table);
    col(cx, cz, 1.4, 1.4);
  };
  terrace(-28, -24, 5, 0);
  terrace(-52, -24, 5, Math.PI);

  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x2e3238, metalness: 0.6, roughness: 0.5 });
  const fence = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.floor(len / 3);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), fenceMat);
      post.position.set(x1 + (x2 - x1) * t, 0.55, z1 + (z2 - z1) * t);
      scene.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.08), fenceMat);
    rail.position.set((x1 + x2) / 2, 1.05, (z1 + z2) / 2);
    rail.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    scene.add(rail);
  };
  fence(-46, -44, -46, -14);
  fence(-34, -44, -34, -14);
  fence(-70, -30, -12, -30);
  fence(MANSION.x - 30, -26, MANSION.x + 30, -26);

  const benchMat = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 1 });
  for (const [x, z, ry] of [[-24, -22, 0], [-56, -26, Math.PI / 2], [30, -40, Math.PI]] as const) {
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
    col(x, z, 2.4, 1);
  }
}

function buildParkingCars(scene: THREE.Scene): void {
  const colors = ["#3b82f6", "#f5f5f4", "#22c55e", "#eab308", "#111827"];
  const spots: [number, number, number][] = [
    [-58, -34, 0], [-46, -34, 0], [-34, -34, 0], [-22, -34, 0], [-10, -34, 0],
  ];
  for (let i = 0; i < spots.length; i++) {
    const [x, z, ry] = spots[i];
    const car = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: colors[i], metalness: 0.7, roughness: 0.25 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 3.6), paint);
    body.position.y = 0.55;
    body.castShadow = true;
    car.add(body);
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.5, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x223344, metalness: 0.9, roughness: 0.1 }),
    );
    cabin.position.set(0, 1.05, -0.2);
    car.add(cabin);
    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 12);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
    for (const [wx, wz] of [[-0.85, 1.2], [0.85, 1.2], [-0.85, -1.2], [0.85, -1.2]] as const) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.35, wz);
      car.add(w);
    }
    car.position.set(x, 0, z);
    car.rotation.y = ry;
    scene.add(car);
    col(x, z, 4, 2.4);
  }
}

function simpleBuilding(
  scene: THREE.Scene,
  tex: typeof textures,
  x: number, z: number, w: number, h: number, d: number,
  wall: THREE.Material, name: string,
): void {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xf2ede0, roughness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({ map: tex.glass(), metalness: 0.5, roughness: 0.12 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.4, d + 0.5), new THREE.MeshStandardMaterial({ map: tex.roofTile(), roughness: 0.9 }));
  roof.position.y = h + 0.2;
  g.add(roof);
  const cols = Math.max(2, Math.floor(w / 5));
  for (let f = 0; f < Math.max(1, Math.floor(h / 4.6)); f++) {
    for (let c = 0; c < cols; c++) {
      const px = -w / 2 + 2.5 + c * ((w - 5) / (cols - 1));
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.6), glassMat);
      win.position.set(px, 3 + f * 4.6, d / 2 + 0.06);
      g.add(win);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.0, 0.1), stone);
      frame.position.set(px, 3 + f * 4.6, d / 2 + 0.02);
      g.add(frame);
    }
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 0.3), new THREE.MeshStandardMaterial({ color: 0x4a3220 }));
  door.position.set(0, 1.8, d / 2 + 0.1);
  g.add(door);
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 6, 10), stone);
    c.position.set(-w / 4 + i * (w / 6), 3, d / 2 + 2.5);
    c.castShadow = true;
    g.add(c);
  }
  g.position.set(x, 0, z);
  scene.add(g);
  col(x, z, w, d);
  void name;
}

function buildExtraBuildings(scene: THREE.Scene, tex: typeof textures): void {
  const lime = new THREE.MeshStandardMaterial({ map: tex.limestone(), roughness: 0.9 });
  const brick = new THREE.MeshStandardMaterial({ map: tex.brick(), roughness: 0.95 });
  const conc = new THREE.MeshStandardMaterial({ map: tex.concrete(), roughness: 1 });
  simpleBuilding(scene, tex, 30, -75, 22, 12, 14, lime, "library");
  simpleBuilding(scene, tex, 48, 25, 26, 8, 12, conc, "cafeteria");
  simpleBuilding(scene, tex, -88, 35, 16, 10, 10, brick, "student services");
  simpleBuilding(scene, tex, 70, -35, 14, 7, 10, brick, "garage");
}

function buildInterior(scene: THREE.Scene): THREE.Group {
  const g = new THREE.Group();
  const { x, z } = MANSION;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ map: textures.sidewalk(), roughness: 0.4 }),
  );
  floor.rotation.x = -Math.PI / 2;
  g.add(floor);
  const wallMat = new THREE.MeshStandardMaterial({ map: textures.limestone(), roughness: 0.9 });
  const mkWall = (w: number, h: number, px: number, pz: number, ry: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), wallMat);
    m.position.set(px, h / 2, pz);
    m.rotation.y = ry;
    g.add(m);
  };
  mkWall(18, 5, 0, -7, 0);
  mkWall(14, 5, -9, 0, Math.PI / 2);
  mkWall(14, 5, 9, 0, Math.PI / 2);
  mkWall(6, 5, -6, 7, 0);
  mkWall(6, 5, 6, 7, 0);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), new THREE.MeshStandardMaterial({ color: 0xf0ead8 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 5;
  g.add(ceil);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(4, 1.1, 1.2), new THREE.MeshStandardMaterial({ color: 0x6b4a2a }));
  desk.position.set(0, 0.55, -5);
  g.add(desk);
  g.add(new THREE.HemisphereLight(0xffffff, 0x888877, 1.4));
  const lamp = new THREE.PointLight(0xfff2dd, 30, 20);
  lamp.position.set(0, 4.4, 0);
  g.add(lamp);
  g.position.set(x, 0, z);
  scene.add(g);
  return g;
}
