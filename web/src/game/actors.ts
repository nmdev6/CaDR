import * as THREE from "three";
import type { CharacterConfig } from "./types";

export interface NPCConfig {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  height: number;
  hairStyle: number;
}

const SKINS = ["#e8b88a", "#c98d5e", "#8d5a3b", "#f0c8a0", "#6b4226"];
const HAIRS = ["#3a2a1a", "#111111", "#7a4a1f", "#c9a227", "#8a8a8a", "#d94f2b"];
const SHIRTS = ["#3b82f6", "#ef4444", "#22c55e", "#eab308", "#8b5cf6", "#ec4899", "#f5f5f4", "#0ea5e9"];
const PANTS = ["#1f2937", "#3b5bdb", "#6b7280", "#111827", "#7c3aed"];

export function randomNPC(): NPCConfig {
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  return {
    skin: pick(SKINS),
    hair: pick(HAIRS),
    shirt: pick(SHIRTS),
    pants: pick(PANTS),
    height: 0.92 + Math.random() * 0.18,
    hairStyle: Math.floor(Math.random() * 3),
  };
}

export interface CharacterParts {
  group: THREE.Group;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  armL: THREE.Mesh;
  armR: THREE.Mesh;
  head: THREE.Group;
}

export function buildHumanoid(cfg: CharacterConfig | NPCConfig): CharacterParts {
  const g = new THREE.Group();
  const h = cfg.height;
  const isPlayer = "car" in cfg;
  const skin = new THREE.MeshStandardMaterial({ color: cfg.skin, roughness: 0.7 });
  const shirt = new THREE.MeshStandardMaterial({ color: cfg.shirt, roughness: 0.9 });
  const pants = new THREE.MeshStandardMaterial({ color: "pants" in cfg ? cfg.pants : 0x2b2b33, roughness: 0.95 });
  const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 1 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.62 * h, 6, 12), shirt);
  torso.position.y = 0.98 * h;
  torso.castShadow = true;
  g.add(torso);

  const headG = new THREE.Group();
  headG.position.y = 1.58 * h;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24 * h, 20, 16), skin);
  head.castShadow = true;
  headG.add(head);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x1a1a2e });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045 * h, 10, 8), eyeMat);
    eye.position.set(side * 0.09 * h, 0.03 * h, 0.2 * h);
    headG.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.02 * h, 8, 6), pupilMat);
    pupil.position.set(side * 0.09 * h, 0.03 * h, 0.245 * h);
    headG.add(pupil);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.12 * h, 0.025 * h, 0.03 * h), hairMat);
    brow.position.set(side * 0.09 * h, 0.11 * h, 0.23 * h);
    headG.add(brow);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05 * h, 8, 6), skin);
    ear.position.set(side * 0.24 * h, 0, 0);
    ear.scale.set(0.5, 1, 0.8);
    headG.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.035 * h, 0.09 * h, 8), skin);
  nose.position.set(0, -0.02 * h, 0.25 * h);
  nose.rotation.x = Math.PI / 2;
  headG.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.12 * h, 0.03 * h, 0.02 * h), new THREE.MeshStandardMaterial({ color: 0x8a4a4a }));
  mouth.position.set(0, -0.1 * h, 0.235 * h);
  headG.add(mouth);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * h, 0.11 * h, 0.18 * h), skin);
  neck.position.y = -0.32 * h;
  headG.add(neck);
  const style = "hairStyle" in cfg ? cfg.hairStyle : 0;
  const hair = new THREE.Mesh(
    style === 2
      ? new THREE.SphereGeometry(0.26 * h, 16, 12)
      : new THREE.SphereGeometry(0.26 * h, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2.1),
    hairMat,
  );
  hair.position.y = 0.05 * h;
  if (style === 1) hair.scale.set(1, 1.25, 1);
  headG.add(hair);
  g.add(headG);

  const limbGeo = new THREE.CapsuleGeometry(0.09, 0.42 * h, 4, 8);
  const legL = new THREE.Mesh(limbGeo, pants);
  legL.position.set(-0.14, 0.32 * h, 0);
  legL.castShadow = true;
  g.add(legL);
  const legR = legL.clone();
  legR.position.x = 0.14;
  g.add(legR);
  const armGeo = new THREE.CapsuleGeometry(0.07, 0.4 * h, 4, 8);
  const armL = new THREE.Mesh(armGeo, shirt);
  armL.position.set(-0.4, 1.18 * h, 0);
  armL.castShadow = true;
  g.add(armL);
  const armR = armL.clone();
  armR.position.x = 0.4;
  g.add(armR);
  for (const arm of [armL, armR]) {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), skin);
    hand.position.y = -0.26 * h;
    arm.add(hand);
  }

  const shoeMat = new THREE.MeshStandardMaterial({ color: isPlayer ? 0x222228 : 0x444444, roughness: 0.6 });
  for (const side of [-1, 1]) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.3), shoeMat);
    shoe.position.set(side * 0.14, 0.045, 0.05);
    g.add(shoe);
  }

  return { group: g, legL, legR, armL, armR, head: headG };
}

export function buildCharacter(cfg: CharacterConfig): THREE.Group {
  return buildHumanoid(cfg).group;
}

export function buildCar(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.7, roughness: 0.25 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 3.6), paint);
  body.position.y = 0.55;
  body.castShadow = true;
  g.add(body);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.5, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x223344, metalness: 0.9, roughness: 0.1 }),
  );
  cabin.position.set(0, 1.05, -0.2);
  cabin.castShadow = true;
  g.add(cabin);
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff6c9, emissive: 0xfff2b0, emissiveIntensity: 1.4 });
  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.05), lightMat);
    hl.position.set(side * 0.55, 0.62, 1.81);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.05), new THREE.MeshStandardMaterial({ color: 0xaa2222, emissive: 0x881111, emissiveIntensity: 0.8 }));
    tl.position.set(side * 0.55, 0.62, -1.81);
    g.add(tl);
  }
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 16);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0xb8b8c0, metalness: 0.9, roughness: 0.2 });
  for (const [x, z] of [[-0.85, 1.2], [0.85, 1.2], [-0.85, -1.2], [0.85, -1.2]] as const) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.35, z);
    w.castShadow = true;
    g.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 10), hubMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, 0.35, z);
    g.add(hub);
  }
  return g;
}

export function buildNPC(): { parts: CharacterParts; name: string; line: string } {
  const parts = buildHumanoid(randomNPC());
  return { parts, name: "Jarne (student)", line: "Welkom op de campus van Belrose! Pak de auto en rij een rondje — met E stap je in en uit!" };
}
