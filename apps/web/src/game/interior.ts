import * as THREE from "three";
import { textures } from "./textures";
import type { Collider } from "./world";

export interface Interior {
  group: THREE.Group;
  chairs: { pos: THREE.Vector3; rotY: number }[];
  professorSpot: THREE.Vector3;
  intColliders: Collider[];
}

export function buildInterior(scene: THREE.Scene, origin: { x: number; z: number }): Interior {
  const g = new THREE.Group();
  const intColliders: Collider[] = [];
  const icol = (cx: number, cz: number, w: number, d: number) =>
    intColliders.push({
      minX: origin.x + cx - w / 2,
      maxX: origin.x + cx + w / 2,
      minZ: origin.z + cz - d / 2,
      maxZ: origin.z + cz + d / 2,
    });

  const wallMat = new THREE.MeshStandardMaterial({ map: textures.limestone(), roughness: 0.9 });
  const floorMat = new THREE.MeshStandardMaterial({ map: textures.sidewalk(), roughness: 0.3 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.8 });
  const H = 4.5;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(136, 40), floorMat);
  floor.position.x = 14;
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.04; // avoid z-fighting with the outside ground plane
  g.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(136, 40), new THREE.MeshStandardMaterial({ color: 0xf0ead8 }));
  ceil.position.x = 14;
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  g.add(ceil);

  const wallSeg = (cx: number, cz: number, w: number, d = 0.4) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), wallMat);
    m.position.set(cx, H / 2, cz);
    g.add(m);
    icol(cx, cz, w, d);
  };
  // room builder: 4 walls, 2m door gap on the given side
  const room = (x0: number, z0: number, x1: number, z1: number, doorSide: "N" | "S" | "W" | "E", doorAt = 0.5, skipSide?: "N" | "S" | "W" | "E") => {
    const gapC = doorSide === "N" || doorSide === "S" ? x0 + (x1 - x0) * doorAt : z0 + (z1 - z0) * doorAt;
    const mkH = (z: number, a: number, b: number) => { if (b - a > 0.1) wallSeg((a + b) / 2, z, b - a, 0.4); };
    const mkV = (x: number, a: number, b: number) => { if (b - a > 0.1) wallSeg(x, (a + b) / 2, 0.4, b - a); };
    if (skipSide === "N") {} else if (doorSide === "N") { mkH(z0, x0, gapC - 1); mkH(z0, gapC + 1, x1); } else mkH(z0, x0, x1);
    if (skipSide === "S") {} else if (doorSide === "S") { mkH(z1, x0, gapC - 1); mkH(z1, gapC + 1, x1); } else mkH(z1, x0, x1);
    if (skipSide === "W") {} else if (doorSide === "W") { mkV(x0, z0, gapC - 1); mkV(x0, gapC + 1, z1); } else mkV(x0, z0, z1);
    if (skipSide === "E") {} else if (doorSide === "E") { mkV(x1, z0, gapC - 1); mkV(x1, gapC + 1, z1); } else mkV(x1, z0, z1);
  };

  // layout
  // entrance hall: x -25..0, z -8..8, door south at x 0
  // corridor: x 0..45, z -2..2
  // north: classA 2..16/-18..-2, classB 18..32/-18..-2, lecture1 34..44/-18..-2
  // south: classC 2..16/2..18, lecture2 18..32/2..18, library 34..44/2..18
  wallSeg(-12.5, -8, 25);          // hall north
  wallSeg(-25, 0, 0.4, 16);         // hall west
  wallSeg(-12.5, 8, 26);           // hall south (door to outside handled by zone; keep solid, E teleports)
  wallSeg(-25, -8, 0.4, 0); void 0;
  // corridor walls
  const corridorWall = (z: number, x0: number, x1: number, doors: number[]) => {
    let a = x0;
    for (const d of [...doors].sort((p, q) => p - q)) {
      if (d - 1 > a + 0.1) wallSeg((a + d - 1) / 2, z, d - 1 - a, 0.4);
      a = d + 1;
    }
    if (x1 > a + 0.1) wallSeg((a + x1) / 2, z, x1 - a, 0.4);
  };
  corridorWall(-2, 0, 45, [9, 25, 39]);   // north rooms: 101, 102, AULA 1
  corridorWall(2, 0, 45, [9, 25, 39]);     // south rooms: 103, AULA 2, BIB
  // rooms
  room(2, -18, 16, -2, "S", 0.5, "S");
  room(18, -18, 32, -2, "S", 0.5, "S");
  room(34, -18, 44, -2, "S", 0.5, "S");
  room(2, 2, 16, 18, "N", 0.5, "N");
  room(18, 2, 32, 18, "N", 0.5, "N");
  room(34, 2, 44, 18, "N", 0.5, "N");
  // corridor outer ends
  wallSeg(45, 0, 0.4, 4);
  // hall east wall with gap to corridor
  wallSeg(0, -5, 0.4, 6);
  wallSeg(0, 5, 0.4, 6);

  const desk = (cx: number, cz: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.8), woodMat);
    m.position.set(cx, 0.45, cz);
    m.castShadow = true;
    g.add(m);
    icol(cx, cz, 1.8, 1);
  };
  const chairs: { pos: THREE.Vector3; rotY: number }[] = [];
  const chairMesh = (cx: number, cz: number, ry: number) => {
    const c = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.5), woodMat);
    seat.position.y = 0.45;
    c.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.07), woodMat);
    back.position.set(0, 0.75, -0.23);
    c.add(back);
    c.position.set(cx, 0, cz);
    c.rotation.y = ry;
    g.add(c);
    icol(cx, cz, 0.6, 0.6);
    chairs.push({ pos: new THREE.Vector3(origin.x + cx, 0, origin.z + cz), rotY: ry });
  };
  const board = (cx: number, cz: number, ry = 0) => {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.6), new THREE.MeshStandardMaterial({ color: 0xf8f8f2, roughness: 0.4 }));
    b.position.set(cx, 2.2, cz);
    b.rotation.y = ry;
    g.add(b);
  };
  const screen = (cx: number, cz: number, big = false) => {
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(big ? 7 : 3, big ? 3.5 : 1.8),
      new THREE.MeshStandardMaterial({ color: 0x0a0a12, emissive: 0x2a3f66, emissiveIntensity: 0.7 }),
    );
    s.position.set(cx, big ? 3 : 2.6, cz);
    g.add(s);
  };
  const classroom = (x0: number, z0: number) => {
    const cx = (x0 + x0 + 14) / 2;
    board(cx, z0 + 0.2);
    screen(cx, z0 + 0.25);
    desk(cx, z0 + 2.4);
    for (let i = 0; i < 6; i++) {
      const dx = x0 + 3 + (i % 3) * 3.6;
      const dz = z0 + 5 + Math.floor(i / 3) * 3.2;
      desk(dx, dz);
      chairMesh(dx, dz + 0.95, 0);
    }
  };
  classroom(2, -18);
  classroom(18, -18);
  classroom(2, 2);

  // lecture halls: tiered wooden rows (ref image 1)
  const hall = (x0: number, z0: number) => {
    const cx = x0 + 5;
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2a, roughness: 0.7 });
    const backMat = new THREE.MeshStandardMaterial({ color: 0x4a2f18, roughness: 0.8 });
    for (let r = 0; r < 6; r++) {
      const row = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.45, 1), seatMat);
      row.position.set(cx, 0.25 + r * 0.5, z0 + 4 + r * 1.5);
      g.add(row);
      const back = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.8, 0.2), backMat);
      back.position.set(cx, 0.7 + r * 0.5, z0 + 4.4 + r * 1.5);
      g.add(back);
      icol(cx, z0 + 4 + r * 1.5, 8.5, 1.2);
    }
    desk(cx, z0 + 14.5);
    screen(cx, z0 + 0.25, true);
  };
  hall(34, -18);
  hall(18, 2);

  // library: shelves
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(7, 2.6, 0.6), shelfMat);
    sh.position.set(36.5 + i * 2.2, 1.3, 12);
    g.add(sh);
    icol(36.5 + i * 2.2, 12, 7, 0.8);
  }

  // entrance hall furniture
  desk(-12, -4);
  desk(-12, 3);
  screen(-24.8, 0, );
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 1 });
  for (const [sx, sz] of [[-20, 6], [-16, 6]] as const) {
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.9), sofaMat);
    sofa.position.set(sx, 0.35, sz);
    g.add(sofa);
    icol(sx, sz, 2.6, 1);
  }
  // corridor gallery: columns + benches + posters (ref images 2/3)
  const colMat = new THREE.MeshStandardMaterial({ map: textures.limestone(), roughness: 0.8 });
  for (let i = 0; i < 6; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, H, 10), colMat);
    col.position.set(6 + i * 7, H / 2, i % 2 ? -1.2 : 1.2);
    g.add(col);
    icol(6 + i * 7, i % 2 ? -1.2 : 1.2, 0.9, 0.9);
  }
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.7), benchMat);
    b.position.set(10 + i * 9, 0.25, i % 2 ? 1.6 : -1.6);
    g.add(b);
    icol(10 + i * 9, i % 2 ? 1.6 : -1.6, 2.4, 0.9);
  }
  const posterMat = new THREE.MeshStandardMaterial({ color: 0xc23b3b, roughness: 0.9 });
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), i % 2 ? posterMat : new THREE.MeshStandardMaterial({ color: 0x2a4a7a }));
    p.position.set(4 + i * 8, 2.4, -1.95);
    g.add(p);
  }

  g.add(new THREE.HemisphereLight(0xffffff, 0x999988, 1.6));
  for (const [lx, lz] of [[-12, 0], [10, 0], [24, 0], [38, 0], [9, -10], [25, -10], [39, -10], [9, 10], [25, 10], [39, 10]] as const) {
    const lamp = new THREE.PointLight(0xfff2dd, 25, 16);
    lamp.position.set(lx, H - 0.4, lz);
    g.add(lamp);
  }

  // east wing: corridor to x=60, computer lab + study room
  corridorWall(-2, 45, 76, [53, 69]);
  corridorWall(2, 45, 76, [53, 69]);
  room(46, -18, 60, -2, "S", 0.5, "S");
  room(46, 2, 60, 18, "N", 0.5, "N");
  room(62, -18, 76, -2, "S", 0.5, "S");
  room(62, 2, 76, 18, "N", 0.5, "N");
  wallSeg(76, 0, 0.4, 40);
  // cafeteria (south-east): counter + tables
  desk(66, 15.5); desk(71, 15.5);
  for (let i = 0; i < 3; i++) {
    const tx = 65 + i * 4;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.08, 14), woodMat);
    t.position.set(tx, 0.75, 8);
    g.add(t);
    icol(tx, 8, 2.2, 2.2);
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2;
      chairMesh(tx + Math.cos(a) * 2, 8 + Math.sin(a) * 2, a + Math.PI / 2);
    }
  }
  // computer lab: rows of PCs
  const pcMat = new THREE.MeshStandardMaterial({ color: 0x222228, roughness: 0.5 });
  for (let i = 0; i < 6; i++) {
    const pc = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.7), pcMat);
    pc.position.set(49 + (i % 3) * 3.5, 0.4, -14 + Math.floor(i / 3) * 4);
    g.add(pc);
    icol(49 + (i % 3) * 3.5, -14 + Math.floor(i / 3) * 4, 1.4, 0.9);
  }
  screen(53, -17.8);
  // study room: round table + chairs
  const table = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.08, 16), woodMat);
  table.position.set(53, 0.75, 10);
  g.add(table);
  icol(53, 10, 2.4, 2.4);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    chairMesh(53 + Math.cos(a) * 2.2, 10 + Math.sin(a) * 2.2, a + Math.PI / 2);
  }
  // classroom number signs + lockers
  const signTex = (txt: string, bg: string) => {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 128;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#fff"; ctx.font = "bold 56px Georgia"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(txt, 128, 66);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const roomSign = (txt: string, cx: number, cz: number, ry: number, bg: string) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshStandardMaterial({ map: signTex(txt, bg) }));
    m.position.set(cx, 2.6, cz);
    m.rotation.y = ry;
    g.add(m);
  };
  roomSign("101", 9, -1.95, 0, "#1d4ed8");
  roomSign("102", 25, -1.95, 0, "#1d4ed8");
  roomSign("AULA 1", 39, -1.95, 0, "#7a1d1d");
  roomSign("103", 9, 2.05, Math.PI, "#1d4ed8");
  roomSign("AULA 2", 25, 2.05, Math.PI, "#7a1d1d");
  roomSign("BIB", 39, 2.05, Math.PI, "#1d5a2a");
  roomSign("CAFETERIA", 69, 2.05, Math.PI, "#8a5a00");
  roomSign("104", 69, -1.95, 0, "#1d4ed8");
  const lockerMat = new THREE.MeshStandardMaterial({ color: 0x3a6a9a, roughness: 0.6, metalness: 0.3 });
  for (let i = 0; i < 6; i++) {
    const lk = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2, 0.5), lockerMat);
    lk.position.set(4 + i * 0.8, 1, 1.75);
    g.add(lk);
    icol(4 + i * 0.8, 1.75, 0.8, 0.6);
  }

  // ===== UPPER FLOOR (y = 4.5) with staircase in the hall =====
  const upper = new THREE.Group();
  const ufloor = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), floorMat);
  ufloor.rotation.x = -Math.PI / 2;
  ufloor.position.y = 0.04;
  upper.add(ufloor);
  const uceil = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshStandardMaterial({ color: 0xf0ead8 }));
  uceil.rotation.x = Math.PI / 2;
  uceil.position.y = H;
  upper.add(uceil);
  const uwall = (cx: number, cz: number, w: number, d = 0.4) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), wallMat);
    m.position.set(cx, H / 2, cz);
    upper.add(m);
  };
  uwall(0, -20, 90); uwall(0, 20, 90); uwall(-45, 0, 0.4, 40); uwall(45, 0, 0.4, 40);
  uwall(0, 0, 90, 0.4); // inner walkway wall (rooms north side only)
  room(2, -18, 16, -4, "S", 0.5, "S");
  room(18, -18, 32, -4, "S", 0.5, "S");
  room(34, -18, 44, -4, "S", 0.5, "S");
  for (const [lx, lz] of [[10, 8], [25, 8], [40, 8], [10, -8], [25, -8], [40, -8]] as const) {
    const lamp = new THREE.PointLight(0xfff2dd, 20, 14);
    lamp.position.set(lx, H - 0.4, lz);
    upper.add(lamp);
  }
  upper.add(new THREE.HemisphereLight(0xffffff, 0x999988, 1.3));
  roomSign("201", 9, -3.95, 0, "#1d4ed8");
  roomSign("202", 25, -3.95, 0, "#1d4ed8");
  roomSign("KANTOR", 39, -3.95, 0, "#7a1d1d");
  // staircase in hall: local x -24..-18, z -6..6, ramp 0 -> 4.5
  for (let st = 0; st < 9; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(6, 0.5, 1.4), wallMat);
    step.position.set(-21, (st + 1) * 0.25, -6 + (st + 0.5) * 1.33);
    g.add(step);
  }
  upper.position.y = H;
  upper.visible = false;
  g.add(upper);
  g.userData.upper = upper;

  g.position.set(origin.x, 0, origin.z);
  scene.add(g);
  return {
    group: g,
    chairs,
    professorSpot: new THREE.Vector3(origin.x + 39, 0, origin.z - 14),
    intColliders,
  };
}
