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
    intColliders.push({ minX: origin.x + cx - w / 2, maxX: origin.x + cx + w / 2, minZ: origin.z + cz - d / 2, maxZ: origin.z + cz + d / 2 });

  const wallMat = new THREE.MeshStandardMaterial({ map: textures.limestone(), roughness: 0.9 });
  const floorMat = new THREE.MeshStandardMaterial({ map: textures.sidewalk(), roughness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.8 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), floorMat);
  floor.rotation.x = -Math.PI / 2;
  g.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), new THREE.MeshStandardMaterial({ color: 0xf0ead8 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 4.5;
  g.add(ceil);

  const wall = (cx: number, cz: number, w: number, d = 0.4, h = 4.5) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(cx, h / 2, cz);
    g.add(m);
    icol(cx, cz, w, d);
  };
  // hall x -10..8, z -8..8 ; corridor x 8..18 z -2..2 ; classroom1 x 18..32 z -8..2 ; lounge x 18..32 z 4..12
  wall(-1, -8, 20);            // north wall hall+classroom
  wall(-10, 0, 0.4, 16);       // west wall hall
  wall(8, -5, 0.4, 6);         // hall east lower
  wall(8, 5, 0.4, 6);          // hall east upper
  wall(18, -3, 0.4, 2);        // corridor/classroom divider lower (gap at z -2..2? door at z=0)
  wall(18, 3, 0.4, 2);         // divider upper
  wall(25, 3, 14);             // wall between classroom1 and lounge (x 18..32)
  wall(18, 8, 14, 0.4);        // lounge north
  wall(32, 2, 0.4, 20);        // east outer
  wall(-10, 8, 12);            // hall south west part
  wall(2, 8, 12);              // hall south east part (door gap x -1..1)
  wall(25, 12, 14);            // lounge south

  const desk = (cx: number, cz: number, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.8), woodMat);
    m.position.set(cx, 0.45, cz);
    m.rotation.y = ry;
    m.castShadow = true;
    g.add(m);
    icol(cx, cz, 1.8, 1);
  };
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
  };

  // reception hall
  desk(-4, -4);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.8), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x223355, emissiveIntensity: 0.6 }));
  screen.position.set(0, 2.6, -7.8);
  g.add(screen);

  // classroom 1: 6 desks + chairs, whiteboard, teacher desk
  const board = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.6), new THREE.MeshStandardMaterial({ color: 0xf8f8f2, roughness: 0.4 }));
  board.position.set(25, 2.2, -7.8);
  g.add(board);
  desk(25, -6.4);
  const chairs: { pos: THREE.Vector3; rotY: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const dx = 21 + (i % 3) * 3;
    const dz = -4 + Math.floor(i / 3) * 3;
    desk(dx, dz);
    chairMesh(dx, dz + 0.9, Math.PI);
    chairs.push({ pos: new THREE.Vector3(origin.x + dx, 0, origin.z + dz + 0.9), rotY: Math.PI });
  }

  // lounge: sofas
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 1 });
  for (const [sx, sz, ry] of [[20, 10, 0], [24, 10, 0], [28, 10, Math.PI]] as const) {
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 0.9), sofaMat);
    sofa.position.set(sx, 0.35, sz);
    sofa.rotation.y = ry;
    g.add(sofa);
    icol(sx, sz, 2.4, 1);
  }

  g.add(new THREE.HemisphereLight(0xffffff, 0x999988, 1.5));
  for (const [lx, lz] of [[-1, 0], [25, -3], [25, 8]] as const) {
    const lamp = new THREE.PointLight(0xfff2dd, 25, 18);
    lamp.position.set(lx, 4.1, lz);
    g.add(lamp);
  }

  g.position.set(origin.x, 0, origin.z);
  scene.add(g);
  return {
    group: g,
    chairs,
    professorSpot: new THREE.Vector3(origin.x + 25, 0, origin.z - 5.5),
    intColliders,
  };
}
