import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildWorld, colliders, WORLD_SIZE } from "./world";
import { buildCar, buildHumanoid, randomNPC, type CharacterParts, type NPCConfig } from "./actors";
import { loadCharacter } from "./types";
import { loadSettings, saveSettings, type Settings } from "./settings";
import { CreatePage } from "./CreatePage";

interface Walker {
  parts: CharacterParts;
  target: THREE.Vector3;
  speed: number;
  idle: number;
  home: THREE.Vector3;
  isProfessor?: boolean;
  insideNPC?: boolean;
}

const NPC_SPOTS: [number, number][] = [
  [-24, -16], [-20, -80], [30, -30], [10, 30], [-34, -20], [-40, -26],
  [28, -40], [38, -36], [-50, 28], [38, 48], [20, -6], [-10, 20],
  [50, 40], [-90, -60], [70, -10], [20, 70], [-30, 80], [60, 70],
  [-70, 50], [0, -70], [10, -80], [-20, -90], [40, 10], [-50, 10],
  [-60, 90], [80, 30], [90, -20], [-100, 10], [15, 90], [-45, 55],
  [-100, 40], [45, -60], [-15, 60], [65, 55], [0, -95], [-60, -85],
  [12, -55], [18, -55], [24, -55], [30, -55], [36, -55], [42, -55], [48, -55], [54, -55],
];

const LECTURES = [
  { start: 10 * 60, end: 11 * 60, name: "Programmeren" },
  { start: 13 * 60 + 30, end: 14 * 60 + 30, name: "Wiskunde" },
  { start: 15 * 60, end: 16 * 60, name: "Economie" },
];


function SettingsRow({ label, min, max, step, value, onChange }: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  return (
    <label className="mb-3 block text-sm">
      <span className="mb-1 flex justify-between"><span>{label}</span><span className="font-mono text-amber-300">{value}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-amber-400" />
    </label>
  );
}

export function Game() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [dialogue, setDialogue] = useState<string | null>(null);
  const [inCar, setInCar] = useState(false);
  const [hud, setHud] = useState({ time: "08:00", lecture: "" });
  const [showTable, setShowTable] = useState(false);
  const [nearDoor, setNearDoor] = useState(false);
  const [nearExit, setNearExit] = useState(false);
  const [gameState, setGameState] = useState<"playing" | "paused" | "settings" | "controls" | "character" | "mainmenu">("playing");
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const gameStateRef = useRef(gameState);
  const settingsRef = useRef(settings);
  gameStateRef.current = gameState;
  settingsRef.current = settings;
  const update = (patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const cfg = loadCharacter();
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);
    const el = renderer.domElement;

    const scene = new THREE.Scene();
    const { mansion, interior, exterior } = buildWorld(scene);
    const camera = new THREE.PerspectiveCamera(settingsRef.current.fov, mount.clientWidth / mount.clientHeight, 0.1, 600);
    const applyQuality = (q: Settings["quality"]) => {
      renderer.setPixelRatio(q === "low" ? 1 : q === "medium" ? 1.25 : Math.min(window.devicePixelRatio, 1.75));
      renderer.shadowMap.enabled = q !== "low";
    };
    applyQuality(settingsRef.current.quality);
    renderer.toneMappingExposure = settingsRef.current.brightness;

    const playerParts = buildHumanoid(cfg);
    const player = playerParts.group;
    player.position.set(-6, 0, 8);
    scene.add(player);

    const car = buildCar(cfg.car);
    car.position.set(-49, 0, -25);
    car.rotation.y = Math.PI / 2;
    scene.add(car);

    const jarne = buildHumanoid(randomNPC());
    jarne.group.position.set(-10, 0, -14);
    scene.add(jarne.group);

    const profCfg: NPCConfig = { skin: "#e8b88a", hair: "#9a9a9a", shirt: "#2f3542", pants: "#1f2937", height: 1.05, hairStyle: 1 };
    // Deliberately place a sizeable student population inside the actual building.
    // Coordinates are world-space and correspond to the lobby, main corridor and rooms.
    const indoorStarts: [number, number][] = [
      [-59, -55], [-54, -55], [-49, -55], [-44, -55], [-35, -55], [-29, -55],
      [-23, -55], [-17, -55], [-11, -55], [-5, -55], [1, -55], [5, -55],
      [-32, -66], [-27, -66], [-22, -66], [-17, -66], [-32, -62], [-27, -62],
      [-22, -62], [-17, -62], [-32, -48], [-27, -48], [-22, -48], [-17, -48],
    ];
    const firstIndoorIndex = 20;
    const walkers: Walker[] = NPC_SPOTS.map(([x, z], i) => {
      const isProf = i === firstIndoorIndex;
      const insideNPC = i >= firstIndoorIndex;
      const spawn = insideNPC ? indoorStarts[i - firstIndoorIndex]! : [x, z] as [number, number];
      const parts = buildHumanoid(isProf ? profCfg : randomNPC());
      parts.group.position.set(spawn[0], 0, spawn[1]);
      scene.add(parts.group);
      return { parts, target: new THREE.Vector3(spawn[0], 0, spawn[1]), speed: isProf ? 1 : 1.2 + Math.random() * 1.4, idle: Math.random() * 3, home: new THREE.Vector3(spawn[0], 0, spawn[1]), isProfessor: isProf, insideNPC };
    });
    const professors = walkers.filter((w) => w.isProfessor);
    const students = walkers.filter((w) => !w.isProfessor && w.insideNPC);

    const keys = new Set<string>();
    const state = { inCar: false, speed: 0, inside: false, sitting: false, floor: 0 };
    const enterBuilding = () => {
      state.inside = true;
      state.floor = 0;
      mansion.visible = false;
      exterior.visible = false;
      interior.group.visible = true;
      player.position.set(-40, 0, -47.2);
      player.visible = true;
    };
    const exitBuilding = () => {
      state.inside = false;
      state.floor = 0;
      mansion.visible = true;
      exterior.visible = true;
      interior.group.visible = false;
      player.position.set(-40, 0, -43.5);
      player.visible = true;
    };
    const DOOR_IN = new THREE.Vector3(-40, 0, -47.5);
    const STAIR = { minX: -48, maxX: -32, minZ: -38.5, maxZ: -28.8, top: 2.5 };

    const cam = { yaw: Math.PI, pitch: 0.35, dist: settingsRef.current.camDist };
    let dragging = false;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        if (gameStateRef.current === "playing") setGameState("paused");
        else if (gameStateRef.current === "paused") setGameState("playing");
        else setGameState("paused");
        return;
      }
      if (gameStateRef.current !== "playing") return;
      if (e.repeat) return;
      keys.add(e.code);
      if (e.code === "KeyT") setShowTable((v) => !v);
      if (e.code === "KeyE") {
        if (state.sitting) {
          state.sitting = false;
          player.position.y = 0;
          playerParts.legL.rotation.x = 0;
          playerParts.legR.rotation.x = 0;
        } else if (state.inCar) {
          state.inCar = false;
          player.visible = true;
          player.position.copy(car.position).add(new THREE.Vector3(2.5, 0, 0));
          player.rotation.y = car.rotation.y;
        } else if (!state.inside && Math.abs(player.position.x + 40) < 4 && player.position.z > -48 && player.position.z < -44) {
          enterBuilding();
        } else if (player.position.distanceTo(car.position) < 4) {
          state.inCar = true;
          player.visible = false;
        } else if (state.inside && interior.chairs.some((c) => player.position.distanceTo(c.pos) < 1.6)) {
          const ch = interior.chairs.find((c) => player.position.distanceTo(c.pos) < 1.6)!;
          state.sitting = true;
          player.position.set(ch.pos.x, 0.45, ch.pos.z);
          player.rotation.y = ch.rotY;
          playerParts.legL.rotation.x = -1.5;
          playerParts.legR.rotation.x = -1.5;
        } else if (player.position.distanceTo(jarne.group.position) < 3) {
          setDialogue("Welkom op de campus van Belrose! Pak de auto en rij een rondje — met E stap je in en uit. In het hoofdgebouw kun je met E naar binnen, en op een stoel zitten!");
        } else if (state.inside) {
          if (player.position.distanceTo(DOOR_IN) < 2.5) exitBuilding();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onWheel = (e: WheelEvent) => {
      cam.dist = Math.max(0, Math.min(16, cam.dist + e.deltaY * 0.008));
    };
    const onPointerDown = (e: PointerEvent) => {
      if (document.pointerLockElement !== el) el.requestPointerLock();
      dragging = true;
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      const active = document.pointerLockElement === el || dragging;
      if (!active) return;
      const st = settingsRef.current;
      cam.yaw -= e.movementX * 0.0045 * st.sens;
      const dy = st.invertY ? -e.movementY : e.movementY;
      cam.pitch = Math.max(-0.2, Math.min(1.25, cam.pitch + dy * 0.0035 * st.sens));
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointermove", onPointerMove);
    const onLockChange = () => {
      if (document.pointerLockElement !== el && gameStateRef.current === "playing") setGameState("paused");
    };
    document.addEventListener("pointerlockchange", onLockChange);

    const clock = new THREE.Clock();
    const clampWorld = (v: THREE.Vector3) => {
      const lim = WORLD_SIZE / 2 - 2;
      v.x = Math.max(-lim, Math.min(lim, v.x));
      v.z = Math.max(-lim, Math.min(lim, v.z));
    };
    const resolveCollision = (pos: THREE.Vector3, r: number, list: typeof colliders) => {
      for (const c of list) {
        const nx = Math.max(c.minX, Math.min(c.maxX, pos.x));
        const nz = Math.max(c.minZ, Math.min(c.maxZ, pos.z));
        const dx = pos.x - nx;
        const dz = pos.z - nz;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          if (d2 > 1e-6) {
            const d = Math.sqrt(d2);
            pos.x = nx + (dx / d) * r;
            pos.z = nz + (dz / d) * r;
          } else {
            pos.x = c.minX - r;
          }
        }
      }
    };
    const camHitsCollider = (p: THREE.Vector3, list: typeof colliders) =>
      list.some((c) => p.x > c.minX - 0.3 && p.x < c.maxX + 0.3 && p.z > c.minZ - 0.3 && p.z < c.maxZ + 0.3 && p.y < 6);
    const placeCamera = (target: THREE.Vector3, headY: number, list: typeof colliders) => {
      const cp = Math.cos(cam.pitch);
      const dir = new THREE.Vector3(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp);
      let d = cam.dist;
      const desired = new THREE.Vector3(target.x, target.y + headY, target.z).addScaledVector(dir, -d);
      while (d > 0.4 && camHitsCollider(desired, list)) {
        d -= 0.4;
        desired.copy(new THREE.Vector3(target.x, target.y + headY, target.z)).addScaledVector(dir, -d);
      }
      camera.position.copy(desired);
      camera.lookAt(target.x, target.y + headY, target.z);
    };
    const newTarget = (w: Walker) => {
      w.target.set((Math.random() - 0.5) * (WORLD_SIZE - 20), 0, (Math.random() - 0.5) * (WORLD_SIZE - 20));
    };

    let raf = 0;
    let walkPhase = 0;
    const startMin = 8 * 60;
    let gameTime = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (gameStateRef.current !== "playing") {
        renderer.render(scene, camera);
        return;
      }
      const dt = Math.min(clock.getDelta(), 0.05);
      gameTime += dt;
      const t = gameTime;
      const gameMin = startMin + Math.floor(t * 1); // 1 real sec = 1 game min
      const hh = Math.floor(gameMin / 60) % 24;
      const mm = gameMin % 60;
      const activeLecture = LECTURES.find((l) => gameMin >= l.start && gameMin < l.end);
      setHud({
        time: `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`,
        lecture: activeLecture ? `📚 Nu: ${activeLecture.name}` : "",
      });

      if (state.inside) {
        const f = new THREE.Vector3(Math.sin(cam.yaw), 0, Math.cos(cam.yaw));
        const r = new THREE.Vector3(f.z, 0, -f.x);
        const move = new THREE.Vector3();
        if (!state.sitting) {
          if (keys.has("KeyW") || keys.has("ArrowUp")) move.add(f);
          if (keys.has("KeyS") || keys.has("ArrowDown")) move.sub(f);
          if (keys.has("KeyA") || keys.has("ArrowLeft")) move.sub(r);
          if (keys.has("KeyD") || keys.has("ArrowRight")) move.add(r);
        }
        if (move.lengthSq() > 0) {
          move.normalize();
          player.position.x += move.x * 4 * dt;
          player.position.z += move.z * 4 * dt;
          player.rotation.y = Math.atan2(move.x, move.z);
          player.position.x = Math.max(-84, Math.min(20, player.position.x));
          player.position.z = Math.max(-74, Math.min(-36, player.position.z));
          resolveCollision(player.position, 0.5, state.floor > 0 ? interior.upperColliders : interior.intColliders);
          walkPhase += dt * 9;
        }
        // interior staircase: local x -24..-18, z -6..6 -> world x -64..-58, z -61..-49
        const onStairs = player.position.x > -64 && player.position.x < -58 && player.position.z > -61 && player.position.z < -49;
        if (onStairs) {
          player.position.y = Math.min(4.5, Math.max(0, ((player.position.z + 61) / 12) * 4.5));
          state.floor = player.position.y >= 2.25 ? 4.5 : 0;
        } else {
          player.position.y = state.floor;
        }
        (interior.group.userData.upper as THREE.Group).visible = state.floor > 0;
        setNearExit(player.position.distanceTo(DOOR_IN) < 2.5);
        setNearDoor(false);
        placeCamera(player.position, state.sitting ? 1.1 : 1.4, state.floor > 0 ? interior.upperColliders : interior.intColliders);
        player.visible = cam.dist > 0.4;
        if (!state.sitting) {
          const sw = Math.sin(walkPhase) * 0.55;
          playerParts.legL.rotation.x = sw;
          playerParts.legR.rotation.x = -sw;
          playerParts.armL.rotation.x = -sw * 0.7;
          playerParts.armR.rotation.x = sw * 0.7;
        }
      } else if (state.inCar) {
        const fwd = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
        const steer = (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) - (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0);
        state.speed += fwd * 22 * dt;
        state.speed *= Math.max(0, 1 - 1.6 * dt);
        if (keys.has("Space")) state.speed *= Math.max(0, 1 - 4 * dt);
        car.rotation.y -= steer * 1.8 * dt * Math.sign(state.speed || 1) * Math.min(1, Math.abs(state.speed) / 6);
        car.position.x += Math.sin(car.rotation.y) * state.speed * dt;
        car.position.z += Math.cos(car.rotation.y) * state.speed * dt;
        clampWorld(car.position);
        resolveCollision(car.position, 2.2, colliders);
        placeCamera(car.position, 1.2, colliders);
        setInCar(true);
        walkPhase = 0;
      } else {
        const f = new THREE.Vector3(Math.sin(cam.yaw), 0, Math.cos(cam.yaw));
        const r = new THREE.Vector3(f.z, 0, -f.x);
        const move = new THREE.Vector3();
        if (keys.has("KeyW") || keys.has("ArrowUp")) move.add(f);
        if (keys.has("KeyS") || keys.has("ArrowDown")) move.sub(f);
        if (keys.has("KeyA") || keys.has("ArrowLeft")) move.sub(r);
        if (keys.has("KeyD") || keys.has("ArrowRight")) move.add(r);
        const moving = move.lengthSq() > 0;
        if (moving) {
          move.normalize();
          const sprint = keys.has("ShiftLeft") ? 9 : 5;
          player.position.x += move.x * sprint * dt;
          player.position.z += move.z * sprint * dt;
          player.rotation.y = Math.atan2(move.x, move.z);
          clampWorld(player.position);
          resolveCollision(player.position, 0.6, colliders);
          walkPhase += dt * (sprint > 6 ? 14 : 9);
        }
        const px = player.position.x;
        const pz = player.position.z;
        setNearDoor(Math.abs(px + 40) < 4 && pz > -48 && pz < -44);
        setNearExit(false);
        if (px > -54 && px < -26 && pz > -47.6 && pz < -37.6) {
          player.position.y = STAIR.top; // on the entrance platform
        } else if (px > STAIR.minX && px < STAIR.maxX && pz > STAIR.minZ && pz < STAIR.maxZ) {
          player.position.y = Math.min(STAIR.top, Math.max(0, ((STAIR.maxZ - pz) / (STAIR.maxZ - STAIR.minZ)) * STAIR.top));
        } else {
          player.position.y = 0;
        }
        placeCamera(player.position, 1.5, colliders);
        player.visible = cam.dist > 0.4;
        setInCar(false);
        const sw = moving ? Math.sin(walkPhase) * 0.55 : 0;
        playerParts.legL.rotation.x = sw;
        playerParts.legR.rotation.x = -sw;
        playerParts.armL.rotation.x = -sw * 0.7;
        playerParts.armR.rotation.x = sw * 0.7;
        playerParts.head.rotation.y = Math.sin(t * 0.7) * 0.15;
      }

      // lecture system: professor to front, students to chairs
      if (activeLecture && state.inside !== undefined) {
        const prof = professors[0];
        if (prof) {
          prof.target.copy(interior.professorSpot);
          prof.idle = 0;
        }
        interior.chairs.forEach((ch, i) => {
          const st = students[i % students.length];
          if (st && activeLecture) {
            st.target.copy(ch.pos);
            st.idle = 0;
          }
        });
      }

      for (const w of walkers) {
        const g = w.parts.group;
        if (w.insideNPC) {
          g.visible = state.inside;
          if (!state.inside) continue;
          if (w.idle <= 0 && w.target.distanceTo(g.position) < 1.5) {
            const indoorDestinations = [
              [-59, -55], [-52, -55], [-44, -55], [-36, -55], [-28, -55], [-20, -55], [-12, -55], [-4, -55],
              [-31, -66], [-21, -66], [-1, -66], [-31, -61], [-21, -61], [-1, -61],
              [-31, -49], [-21, -49], [-1, -49], [-10, -49],
            ];
            const destination = indoorDestinations[Math.floor(Math.random() * indoorDestinations.length)]!;
            w.target.set(destination[0], 0, destination[1]);
            w.idle = 1 + Math.random() * 3;
          }
          if (w.idle > 0) { w.idle -= dt; continue; }
          const dir = new THREE.Vector3().subVectors(w.target, g.position);
          dir.y = 0;
          dir.normalize();
          g.position.addScaledVector(dir, w.speed * dt);
          g.position.x = Math.max(-65, Math.min(8, g.position.x));
          g.position.z = Math.max(-73, Math.min(-45, g.position.z));
          resolveCollision(g.position, 0.5, interior.intColliders);
          g.rotation.y = Math.atan2(dir.x, dir.z);
          const ph = (t * 6 + g.position.x) % (Math.PI * 2);
          const sw = Math.sin(ph) * 0.5;
          w.parts.legL.rotation.x = sw;
          w.parts.legR.rotation.x = -sw;
          continue;
        }
        if (w.idle > 0) {
          w.idle -= dt;
          w.parts.legL.rotation.x *= 0.8;
          w.parts.legR.rotation.x *= 0.8;
          w.parts.armL.rotation.x *= 0.8;
          w.parts.armR.rotation.x *= 0.8;
          if (g.position.distanceTo(player.position) < 6) g.lookAt(player.position.x, 0, player.position.z);
          continue;
        }
        const dir = new THREE.Vector3().subVectors(w.target, g.position);
        dir.y = 0;
        if (dir.length() < 1.5) {
          if (!activeLecture) newTarget(w);
          else w.idle = 5;
          continue;
        }
        dir.normalize();
        g.position.addScaledVector(dir, w.speed * dt);
        if (!state.inside || g.position.x > -50) {
          clampWorld(g.position);
          resolveCollision(g.position, 0.5, colliders);
        } else {
          g.position.x = Math.max(-84, Math.min(4, g.position.x));
          g.position.z = Math.max(-74, Math.min(-36, g.position.z));
          resolveCollision(g.position, 0.5, interior.intColliders);
        }
        g.rotation.y = Math.atan2(dir.x, dir.z);
        const ph = (t * 6 + g.position.x) % (Math.PI * 2);
        const sw = Math.sin(ph) * 0.5;
        w.parts.legL.rotation.x = sw;
        w.parts.legR.rotation.x = -sw;
        w.parts.armL.rotation.x = -sw * 0.6;
        w.parts.armR.rotation.x = sw * 0.6;
      }

      camera.fov = settingsRef.current.fov;
      camera.updateProjectionMatrix();
      renderer.toneMappingExposure = settingsRef.current.brightness;
      const q = settingsRef.current.quality;
      renderer.setPixelRatio(q === "low" ? 1 : q === "medium" ? 1.25 : Math.min(window.devicePixelRatio, 1.75));
      renderer.shadowMap.enabled = q !== "low";
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerlockchange", onLockChange);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialogue]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black">
      <div ref={mountRef} className="h-full w-full" />
      <div className="absolute left-3 top-3 rounded bg-black/60 p-3 text-sm text-white">
        <div className="font-semibold">Campus Ride — Belrose</div>
        <div>WASD: bewegen · Shift: sprint · Spatie: handrem</div>
        <div>E: auto / praten / deur / <b>zitten</b> · T: rooster</div>
        <div>Klik: muis vastpakken (Esc = los) · Sleep: draaien · Scroll: zoom</div>
      </div>
      {nearExit && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-lg bg-amber-400 px-4 py-2 font-semibold text-black shadow-lg">
          Druk E om Belrose University te verlaten
        </div>
      )}
      {nearDoor && !inCar && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-lg bg-amber-400 px-4 py-2 font-semibold text-black shadow-lg">
          Druk E om Belrose University binnen te gaan
        </div>
      )}
      <div className="absolute right-3 top-3 rounded bg-black/60 px-3 py-2 text-right text-sm text-white">
        <div className="font-mono text-lg">{hud.time}</div>
        <div className="text-amber-300">{hud.lecture}</div>
      </div>
      {showTable && (
        <div className="absolute left-1/2 top-16 w-72 -translate-x-1/2 rounded-lg bg-white/95 p-4 text-black shadow-lg">
          <div className="mb-2 font-semibold">📅 Rooster — Belrose University</div>
          {LECTURES.map((l) => (
            <div key={l.name} className="flex justify-between text-sm">
              <span>{String(Math.floor(l.start / 60)).padStart(2, "0")}:{String(l.start % 60).padStart(2, "0")}–{String(Math.floor(l.end / 60)).padStart(2, "0")}:{String(l.end % 60).padStart(2, "0")}</span>
              <span>{l.name}</span>
            </div>
          ))}
          <button className="mt-2 rounded bg-black px-3 py-1 text-xs text-white" onClick={() => setShowTable(false)}>Sluiten (T)</button>
        </div>
      )}
      <a
        href="create"
        className="absolute bottom-3 right-3 rounded bg-white/80 px-3 py-1 text-sm font-medium text-black"
      >
        Character bewerken
      </a>

      {gameState !== "playing" && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          {gameState === "paused" && (
            <div className="w-80 rounded-2xl border border-white/10 bg-slate-900/95 p-6 text-white shadow-2xl">
              <h1 className="mb-1 text-center text-2xl font-bold tracking-wide">CAMPUS RIDE</h1>
              <p className="mb-5 text-center text-xs uppercase tracking-widest text-amber-300">Belrose University — Gepauzeerd</p>
              {(["playing|▶ Verder spelen", "settings|⚙ Instellingen", "controls|🎮 Besturing", "character|🧍 Character", "mainmenu|🏠 Hoofdmenu"] as const).map((item) => {
                const [st, label] = item.split("|") as [typeof gameState, string];
                return (
                  <button key={st} onClick={() => setGameState(st)}
                    className="mb-2 w-full rounded-lg bg-white/10 px-4 py-2.5 text-left font-medium transition hover:bg-amber-400 hover:text-black">
                    {label}
                  </button>
                );
              })}
            </div>
          )}
          {gameState === "settings" && (
            <div className="w-96 rounded-2xl border border-white/10 bg-slate-900/95 p-6 text-white shadow-2xl">
              <h2 className="mb-4 text-xl font-bold">Instellingen</h2>
              <SettingsRow label="Muisgevoeligheid" min={0.3} max={3} step={0.1} value={settings.sens} onChange={(v) => update({ sens: v })} />
              <label className="mb-3 flex items-center justify-between text-sm"><span>Y-omgekeerd</span>
                <input type="checkbox" checked={settings.invertY} onChange={(e) => update({ invertY: e.target.checked })} /></label>
              <SettingsRow label="Camera-afstand" min={0} max={16} step={0.5} value={settings.camDist} onChange={(v) => update({ camDist: v })} />
              <SettingsRow label="Field of view" min={50} max={100} step={1} value={settings.fov} onChange={(v) => update({ fov: v })} />
              <SettingsRow label="Helderheid" min={0.6} max={1.4} step={0.05} value={settings.brightness} onChange={(v) => update({ brightness: v })} />
              <label className="mb-3 flex items-center justify-between text-sm"><span>Kwaliteit</span>
                <select value={settings.quality} onChange={(e) => update({ quality: e.target.value as Settings["quality"] })} className="rounded bg-white/10 px-2 py-1">
                  <option value="low">Laag</option><option value="medium">Medium</option><option value="high">Hoog</option>
                </select></label>
              <SettingsRow label="Master volume" min={0} max={1} step={0.05} value={settings.volMaster} onChange={(v) => update({ volMaster: v })} />
              <SettingsRow label="Muziek" min={0} max={1} step={0.05} value={settings.volMusic} onChange={(v) => update({ volMusic: v })} />
              <SettingsRow label="Geluidseffecten" min={0} max={1} step={0.05} value={settings.volSfx} onChange={(v) => update({ volSfx: v })} />
              <button onClick={() => setGameState("paused")} className="mt-2 w-full rounded-lg bg-white/10 px-4 py-2 font-medium hover:bg-amber-400 hover:text-black">← Terug</button>
            </div>
          )}
          {gameState === "controls" && (
            <div className="w-96 rounded-2xl border border-white/10 bg-slate-900/95 p-6 text-white shadow-2xl">
              <h2 className="mb-4 text-xl font-bold">Besturing</h2>
              {[["W A S D", "Bewegen"], ["SHIFT", "Sprint"], ["SPACE", "Handrem"], ["E", "Interactie / auto / deur / zitten"], ["T", "Universitair rooster"], ["ESC", "Pauzemenu"], ["Muis", "Camera draaien"], ["Scroll", "Camera zoom (1e ↔ 3e persoon)"], ["Klik", "Muis vastpakken (pointer lock)"]]
                .map(([k, d]) => (
                  <div key={k} className="mb-2 flex justify-between rounded bg-white/5 px-3 py-1.5 text-sm">
                    <span className="font-mono font-semibold text-amber-300">{k}</span><span>{d}</span>
                  </div>
                ))}
              <button onClick={() => setGameState("paused")} className="mt-2 w-full rounded-lg bg-white/10 px-4 py-2 font-medium hover:bg-amber-400 hover:text-black">← Terug</button>
            </div>
          )}
          {gameState === "character" && (
            <div className="max-h-full overflow-auto rounded-2xl border border-white/10 bg-slate-900/95 p-6 shadow-2xl">
              <CreatePage />
              <button onClick={() => setGameState("paused")} className="mt-2 w-full rounded-lg bg-white/10 px-4 py-2 font-medium text-white hover:bg-amber-400 hover:text-black">← Terug</button>
            </div>
          )}
          {gameState === "mainmenu" && (
            <div className="w-96 rounded-2xl border border-white/10 bg-slate-900/95 p-8 text-center text-white shadow-2xl">
              <h1 className="mb-1 text-3xl font-bold">CAMPUS RIDE</h1>
              <p className="mb-6 text-xs uppercase tracking-widest text-amber-300">Belrose University</p>
              <p className="mb-4 text-sm text-white/70">Weet je zeker dat je naar het hoofdmenu wilt? Niet-opgeslagen voortgang gaat verloren.</p>
              <button onClick={() => setGameState("playing")} className="mb-2 w-full rounded-lg bg-amber-400 px-4 py-2.5 font-semibold text-black hover:bg-amber-300">▶ Verder spelen</button>
              <button onClick={() => setGameState("settings")} className="mb-2 w-full rounded-lg bg-white/10 px-4 py-2.5 font-medium hover:bg-white/20">⚙ Instellingen</button>
              <button onClick={() => setGameState("controls")} className="mb-2 w-full rounded-lg bg-white/10 px-4 py-2.5 font-medium hover:bg-white/20">🎮 Besturing</button>
              <button onClick={() => setGameState("paused")} className="w-full rounded-lg bg-white/5 px-4 py-2 text-sm text-white/60 hover:bg-white/10">Annuleren</button>
            </div>
          )}
        </div>
      )}
      {dialogue && (
        <div className="absolute bottom-6 left-1/2 w-full max-w-md -translate-x-1/2 rounded-lg bg-white/95 p-4 text-black shadow-lg">
          <div className="mb-1 text-xs font-semibold uppercase text-gray-500">Jarne (student)</div>
          <p className="text-sm">{dialogue}</p>
          <button
            className="mt-2 rounded bg-black px-3 py-1 text-xs text-white"
            onClick={() => setDialogue(null)}
          >
            Sluiten
          </button>
        </div>
      )}
    </div>
  );
}
