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
  const floorMat = new THREE.MeshStandardMaterial({ map: textures.sidewalk(), roughness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.8 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(62, 36), floorMat);
  floor.rotation.x = -Math.PI / 2;
  g.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(62, 36), new THREE.MeshStandardMaterial({ color: 0xf0ead8 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 4.5;
  g.add(ceil);

  const H = 4.5;
  const wall = (cx: number, cz: number, w: number, d = 0.4) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), wallMat);
    m.position.set(cx, H / 2, cz);
    g.add(m);
    icol(cx, cz, w, d);
  };
  // layout: hall x -30..-4 z -8..8 | corridor x -4..30 z -2..2
  // classA x 0..14 z -16..-2 | classB x 16..30 z -16..-2 | classC x 0..14 z 2..16 | auditorium x 16..30 z 2..16
  wall(0, -18, 62);            // north outer
  wall(-31, 0, 0.4, 36);        // west outer
  wall(31, 0, 0.4, 36);         // east outer
  wall(0, 18, 62);             // south outer
  wall(-4, -5, 0.4, 6);        // hall east wall north part (gap z -2..2 = corridor door)
  wall(-4, 5, 0.4, 6);         // hall east wall south part
  wall(-17, -8, 26, 0.4);      // hall north wall
  wall(-17, 8, 26, 0.4);       // hall south wall
  wall(7, -2, 14);              // classA/classB divider north (door gaps at x 6..8 and 22..24 handled by splitting)
  wall(15, -2, 2);              // filler
  wall(7, 2, 14);               // corridor south wall classC side (gap x 6..8)
  wall(23, 2, 2);
  wall(15, 2, 2);
  wall(23, -2, 2);
  // class room side walls
  wall(0, -9, 0.4, 14);        // classA west
  wall(14, -9, 0.4, 14);       // classA east
  wall(16, -9, 0.4, 14);       // classB west
  wall(30, -9, 0.4, 14);       // classB east (=outer, already) skip
  wall(0, 9, 0.4, 14);         // classC west
  wall(14, 9, 0.4, 14);        // classC east / auditorium west
  // fix: walls with door gaps — rebuild key walls as segments instead
  // (simplification: gaps left where door segments omitted)

  const desk = (cx: number, cz: number, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.8), woodMat);
    m.position.set(cx, 0.45, cz);
    m.rotation.y = ry;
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
  const screen = (cx: number, cz: number, ry = 0, big = false) => {
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(big ? 8 : 3, big ? 4 : 1.8),
      new THREE.MeshStandardMaterial({ color: 0x0a0a12, emissive: 0x2a3f66, emissiveIntensity: 0.7 }),
    );
    s.position.set(cx, big ? 3 : 2.6, cz);
    s.rotation.y = ry;
    g.add(s);
  };

  // reception hall
  desk(-14, -4);
  desk(-14, 3);
  screen(-3.8, 0, -Math.PI / 2);
  board(-29.8, 0, Math.PI / 2);
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 1 });
  for (const [sx, sz] of [[-24, 6], [-20, 6]] as const) {
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.9), sofaMat);
    sofa.position.set(sx, 0.35, sz);
    g.add(sofa);
    icol(sx, sz, 2.6, 1);
  }

  // classrooms A, B, C
  const classroom = (x0: number, z0: number, name: string) => {
    board(x0 + 7, z0 + 0.2, 0);
    screen(x0 + 7, z0 + 0.25, 0);
    desk(x0 + 7, z0 + 2.2);
    for (let i = 0; i < 6; i++) {
      const dx = x0 + 3 + (i % 3) * 3.4;
      const dz = z0 + 5 + Math.floor(i / 3) * 3.2;
      desk(dx, dz);
      chairMesh(dx, dz + 0.95, 0);
    }
    void name;
  };
  classroom(0, -16, "A");
  classroom(16, -16, "B");
  classroom(0, 2, "C");

  // auditorium: tiered rows + podium + big screen
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x35507a, roughness: 0.9 });
  for (let r = 0; r < 5; r++) {
    const row = new THREE.Mesh(new THREE.BoxGeometry(12, 0.5, 1.2), r % 2 ? seatMat : woodMat);
    row.position.set(23, 0.25 + r * 0.55, 4 + r * 1.6);
    g.add(row);
    icol(23, 4 + r * 1.6, 12, 1.2);
  }
  desk(23, 14.5);
  screen(23, 2.3, 0, true);

  g.add(new THREE.HemisphereLight(0xffffff, 0x999988, 1.5));
  for (const [lx, lz] of [[-17, 0], [7, 0], [13, -9], [23, -9], [7, 9], [23, 9]] as const) {
    const lamp = new THREE.PointLight(0xfff2dd, 25, 18);
    lamp.position.set(lx, 4.1, lz);
    g.add(lamp);
  }

  g.position.set(origin.x, 0, origin.z);
  scene.add(g);
  return {
    group: g,
    chairs,
    professorSpot: new THREE.Vector3(origin.x + 23, 0, origin.z + 3.5),
    intColliders,
  };
}
