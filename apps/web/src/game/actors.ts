import * as THREE from "three";
import type { CharacterConfig } from "./types";

export function buildCharacter(cfg: CharacterConfig): THREE.Group {
  const g = new THREE.Group();
  const h = cfg.height;
  const skin = new THREE.MeshStandardMaterial({ color: cfg.skin });
  const shirt = new THREE.MeshStandardMaterial({ color: cfg.shirt });
  const hair = new THREE.MeshStandardMaterial({ color: cfg.hair });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.7 * h, 6, 12), shirt);
  body.position.y = 0.95 * h;
  body.castShadow = true;
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26 * h, 16, 12), skin);
  head.position.y = 1.62 * h;
  head.castShadow = true;
  g.add(head);

  const hairMesh = new THREE.Mesh(new THREE.SphereGeometry(0.28 * h, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2.2), hair);
  hairMesh.position.y = 1.66 * h;
  g.add(hairMesh);

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.5 * h, 4, 8), new THREE.MeshStandardMaterial({ color: 0x2b2b33 }));
  legL.position.set(-0.14, 0.35 * h, 0);
  g.add(legL);
  const legR = legL.clone();
  legR.position.x = 0.14;
  g.add(legR);
  return g;
}

export function buildCar(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.6, roughness: 0.3 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 3.6), paint);
  body.position.y = 0.55;
  body.castShadow = true;
  g.add(body);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.5, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x223344, metalness: 0.8, roughness: 0.2 }),
  );
  cabin.position.set(0, 1.05, -0.2);
  g.add(cabin);
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 14);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  for (const [x, z] of [[-0.85, 1.2], [0.85, 1.2], [-0.85, -1.2], [0.85, -1.2]] as const) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.35, z);
    g.add(w);
  }
  return g;
}

export function buildNPC(): { group: THREE.Group; name: string; line: string } {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xd9a066 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x8b5cf6 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.7, 6, 12), shirt);
  body.position.y = 0.95;
  body.castShadow = true;
  group.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), skin);
  head.position.y = 1.62;
  group.add(head);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2.2),
    new THREE.MeshStandardMaterial({ color: 0x111111 }),
  );
  hair.position.y = 1.66;
  group.add(hair);
  return { group, name: "Jarne (student)", line: "Welkom op de campus van Belrose! Pak de rode auto en rij een rondje — met E stap je in en uit!" };
}
