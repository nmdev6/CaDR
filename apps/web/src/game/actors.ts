import * as THREE from "three";
import type { CharacterConfig } from "./types";

export interface NPCConfig {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  height: number;
  hairStyle: number;
  eyeColor?: string;
  jacket?: boolean;
  backpack?: boolean;
}

const SKINS = ["#e8b88a", "#c98d5e", "#8d5a3b", "#f0c8a0", "#6b4226"];
const HAIRS = ["#3a2a1a", "#111111", "#7a4a1f", "#c9a227", "#8a8a8a", "#d94f2b"];
const SHIRTS = ["#3b82f6", "#ef4444", "#22c55e", "#eab308", "#8b5cf6", "#ec4899", "#f5f5f4", "#0ea5e9"];
const PANTS = ["#1f2937", "#3b5bdb", "#6b7280", "#111827", "#7c3aed"];
const EYES = ["#3a5a8a", "#4a7a3a", "#6b4a2a", "#2a2a2a", "#5a7a9a"];

export function randomNPC(): NPCConfig {
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  return {
    skin: pick(SKINS),
    hair: pick(HAIRS),
    shirt: pick(SHIRTS),
    pants: pick(PANTS),
    height: 0.9 + Math.random() * 0.22,
    hairStyle: Math.floor(Math.random() * 5),
    eyeColor: pick(EYES),
    jacket: Math.random() < 0.3,
    backpack: Math.random() < 0.35,
  };
}

export interface CharacterParts {
  group: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  head: THREE.Group;
  eyes: THREE.Mesh[];
}

export function buildHumanoid(cfg: CharacterConfig | NPCConfig): CharacterParts {
  const g = new THREE.Group();
  const h = cfg.height;
  const isPlayer = "car" in cfg;
  const jacket = "jacket" in cfg ? !!cfg.jacket : false;
  const backpack = "backpack" in cfg ? !!cfg.backpack : false;
  const hairStyle = cfg.hairStyle ?? Math.floor(Math.random() * 5);

  const skin = new THREE.MeshStandardMaterial({ color: cfg.skin, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: cfg.shirt, roughness: 0.9 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.95 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: "pants" in cfg ? cfg.pants : 0x2b2b33, roughness: 0.95 });
  const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 1 });

  // torso with shoulders
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.58 * h, 6, 12), jacket && !isPlayer ? jacketMat : shirtMat);
  torso.position.y = 1.02 * h;
  torso.castShadow = true;
  g.add(torso);
  if (jacket) {
    const jk = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.5 * h, 6, 12), jacketMat);
    jk.position.y = 1.04 * h;
    g.add(jk);
  }
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.3 * h, 12, 8), jacket && !isPlayer ? jacketMat : shirtMat);
  shoulders.scale.set(1.25, 0.55, 0.8);
  shoulders.position.y = 1.32 * h;
  g.add(shoulders);

  // head group
  const headG = new THREE.Group();
  headG.position.y = 1.62 * h;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.205 * h, 20, 16), skin);
  skull.castShadow = true;
  headG.add(skull);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.17 * h, 14, 10), skin);
  jaw.position.set(0, -0.12 * h, 0.06 * h);
  jaw.scale.set(1, 0.9, 0.9);
  headG.add(jaw);
  const eyes: THREE.Mesh[] = [];
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const irisMat = new THREE.MeshStandardMaterial({ color: ("eyeColor" in cfg && cfg.eyeColor) || 0x3a5a8a, roughness: 0.2 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05 * h, 10, 8), eyeWhite);
    eye.position.set(side * 0.085 * h, 0.03 * h, 0.2 * h);
    headG.add(eye);
    eyes.push(eye);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.024 * h, 8, 6), irisMat);
    iris.position.set(side * 0.085 * h, 0.03 * h, 0.245 * h);
    headG.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011 * h, 6, 5), new THREE.MeshStandardMaterial({ color: 0x0a0a12 }));
    pupil.position.set(side * 0.085 * h, 0.03 * h, 0.266 * h);
    headG.add(pupil);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.13 * h, 0.028 * h, 0.03 * h), hairMat);
    brow.position.set(side * 0.085 * h, 0.115 * h, 0.225 * h);
    headG.add(brow);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05 * h, 8, 6), skin);
    ear.position.set(side * 0.23 * h, -0.01 * h, 0);
    ear.scale.set(0.5, 1, 0.8);
    headG.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.035 * h, 0.1 * h, 8), skin);
  nose.position.set(0, -0.03 * h, 0.26 * h);
  nose.rotation.x = Math.PI / 2;
  headG.add(nose);
  const lips = new THREE.Mesh(new THREE.BoxGeometry(0.13 * h, 0.035 * h, 0.025 * h), new THREE.MeshStandardMaterial({ color: 0xa05252, roughness: 0.5 }));
  lips.position.set(0, -0.11 * h, 0.235 * h);
  headG.add(lips);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * h, 0.1 * h, 0.16 * h), skin);
  neck.position.y = -0.3 * h;
  headG.add(neck);
  // hairstyles: 0 short, 1 curly, 2 buzz, 3 long, 4 ponytail/bun
  const hairGeo = [
    new THREE.SphereGeometry(0.245 * h, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2.2),
    new THREE.SphereGeometry(0.26 * h, 12, 10),
    new THREE.SphereGeometry(0.235 * h, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.6),
    new THREE.CapsuleGeometry(0.24 * h, 0.35 * h, 4, 10),
    new THREE.SphereGeometry(0.24 * h, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2.4),
  ][hairStyle % 5];
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.y = hairStyle === 3 ? 0.02 * h : 0.06 * h;
  if (hairStyle === 3) hair.position.z = -0.05 * h;
  if (hairStyle === 4) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.09 * h, 8, 6), hairMat);
    bun.position.set(0, 0.22 * h, -0.18 * h);
    headG.add(bun);
  }
  headG.add(hair);
  // glasses for some NPCs
  if (!isPlayer && Math.random() < 0.15) {
    const glMat = new THREE.MeshStandardMaterial({ color: 0x222228, metalness: 0.8, roughness: 0.2, transparent: true, opacity: 0.6 });
    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(new THREE.TorusGeometry(0.055 * h, 0.012 * h, 6, 14), glMat);
      lens.position.set(side * 0.085 * h, 0.03 * h, 0.26 * h);
      headG.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06 * h, 0.015 * h, 0.02 * h), glMat);
    bridge.position.set(0, 0.03 * h, 0.26 * h);
    headG.add(bridge);
  }
  g.add(headG);

  // limbs as groups (pivot at hip/shoulder) so walk animation works
  const skirt = !isPlayer && Math.random() < 0.2;
  const shorts = !isPlayer && !skirt && Math.random() < 0.2;
  const mkLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.14, 0.78 * h, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.3 * h, 4, 8), (shorts || skirt) ? skin : pantsMat);
    thigh.position.y = -0.18 * h;
    thigh.castShadow = true;
    leg.add(thigh);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.3 * h, 4, 8), shorts ? skin : pantsMat);
    shin.position.y = -0.52 * h;
    leg.add(shin);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.32), new THREE.MeshStandardMaterial({ color: isPlayer ? 0x222228 : 0x3a3a42, roughness: 0.5 }));
    shoe.position.set(0, -0.72 * h, 0.06);
    leg.add(shoe);
    g.add(leg);
    return leg;
  };
  const mkArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.38, 1.3 * h, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.26 * h, 4, 8), jacket && !isPlayer ? jacketMat : shirtMat);
    upper.position.y = -0.16 * h;
    upper.castShadow = true;
    arm.add(upper);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24 * h, 4, 8), skin);
    fore.position.y = -0.44 * h;
    arm.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), skin);
    hand.position.y = -0.6 * h;
    hand.scale.set(0.9, 1.15, 1);
    arm.add(hand);
    g.add(arm);
    return arm;
  };
  const legL = mkLeg(-1);
  const legR = mkLeg(1);
  const armL = mkArm(-1);
  const armR = mkArm(1);

  if (skirt) {
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.35, 12, 1, true), pantsMat);
    sk.position.y = 0.62 * h;
    g.add(sk);
  }
  // backpack
  if (backpack && !isPlayer) {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.55, 0.2), new THREE.MeshStandardMaterial({ color: 0x7a3a2a, roughness: 1 }));
    bp.position.set(0, 1.15 * h, -0.36);
    g.add(bp);
  }

  return { group: g, legL, legR, armL, armR, head: headG, eyes };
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
