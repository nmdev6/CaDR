import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildWorld, colliders, WORLD_SIZE } from "./world";
import { buildCar, buildHumanoid, randomNPC, type CharacterParts } from "./actors";
import { loadCharacter } from "./types";

interface Walker {
  parts: CharacterParts;
  target: THREE.Vector3;
  speed: number;
  idle: number;
}

const NPC_SPOTS: [number, number][] = [
  [-24, -16], [-20, -80], [30, -30], [10, 30], [-34, -20], [-40, -26],
  [28, -40], [38, -36], [-50, 28], [38, 48], [20, -6], [-10, 20],
  [50, 40], [-90, -60], [70, -10], [20, 70], [-30, 80], [60, 70],
  [-70, 50], [0, -70], [10, -80], [-20, -90], [40, 10], [-50, 10],
];

export function Game() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [dialogue, setDialogue] = useState<string | null>(null);
  const [inCar, setInCar] = useState(false);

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

    const scene = new THREE.Scene();
    const { mansion, interior } = buildWorld(scene);
    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.1, 600);

    const playerParts = buildHumanoid(cfg);
    const player = playerParts.group;
    player.position.set(-6, 0, 8);
    scene.add(player);

    const car = buildCar(cfg.car);
    car.position.set(-46, 0, -34);
    car.rotation.y = Math.PI / 2;
    scene.add(car);

    const jarne = buildHumanoid(randomNPC());
    jarne.group.position.set(-10, 0, -14);
    scene.add(jarne.group);

    const walkers: Walker[] = NPC_SPOTS.map(([x, z]) => {
      const parts = buildHumanoid(randomNPC());
      parts.group.position.set(x, 0, z);
      scene.add(parts.group);
      return { parts, target: new THREE.Vector3(x, 0, z), speed: 1.2 + Math.random() * 1.4, idle: Math.random() * 3 };
    });

    const keys = new Set<string>();
    const state = { inCar: false, speed: 0, inside: false };
    const DOOR_OUT = new THREE.Vector3(-51.5, 0, -45.5);
    const DOOR_IN = new THREE.Vector3(-40, 0, -47.5);

    // --- camera system: drag to rotate, wheel to zoom (FP -> far TP) ---
    const cam = { yaw: Math.PI, pitch: 0.35, dist: 7 };
    let dragging = false;
    const onKeyDown = (e: KeyboardEvent) => {
      keys.add(e.code);
      if (e.code === "KeyE") {
        if (state.inCar) {
          state.inCar = false;
          player.visible = true;
          player.position.copy(car.position).add(new THREE.Vector3(2.5, 0, 0));
          player.rotation.y = car.rotation.y;
        } else if (player.position.distanceTo(car.position) < 4) {
          state.inCar = true;
          player.visible = false;
        } else if (player.position.distanceTo(jarne.group.position) < 3) {
          setDialogue("Welkom op de campus van Belrose! Pak de auto en rij een rondje — met E stap je in en uit!");
        } else if (state.inside) {
          if (player.position.distanceTo(DOOR_IN) < 2.5) {
            state.inside = false;
            mansion.visible = true;
            interior.visible = false;
            player.position.copy(DOOR_OUT);
          }
        } else if (player.position.distanceTo(DOOR_OUT) < 3) {
          state.inside = true;
          mansion.visible = false;
          interior.visible = true;
          player.position.set(-40, 0, -50);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onWheel = (e: WheelEvent) => {
      cam.dist = Math.max(0, Math.min(16, cam.dist + e.deltaY * 0.008));
    };
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      renderer.domElement.releasePointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      cam.yaw -= e.movementX * 0.005;
      cam.pitch = Math.max(-0.15, Math.min(1.25, cam.pitch + e.movementY * 0.004));
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("wheel", onWheel, { passive: false });
    const el = renderer.domElement;
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointermove", onPointerMove);

    const clock = new THREE.Clock();
    const clampWorld = (v: THREE.Vector3) => {
      const lim = WORLD_SIZE / 2 - 2;
      v.x = Math.max(-lim, Math.min(lim, v.x));
      v.z = Math.max(-lim, Math.min(lim, v.z));
    };
    const resolveCollision = (pos: THREE.Vector3, r: number) => {
      for (const c of colliders) {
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
    const camHitsCollider = (p: THREE.Vector3) =>
      colliders.some((c) => p.x > c.minX - 0.3 && p.x < c.maxX + 0.3 && p.z > c.minZ - 0.3 && p.z < c.maxZ + 0.3 && p.y < 6);
    const placeCamera = (target: THREE.Vector3, headY: number) => {
      const cp = Math.cos(cam.pitch);
      const dir = new THREE.Vector3(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp);
      let d = cam.dist;
      const desired = new THREE.Vector3(target.x, target.y + headY, target.z).addScaledVector(dir, -d);
      while (d > 0.4 && camHitsCollider(desired)) {
        d -= 0.4;
        desired.copy(new THREE.Vector3(target.x, target.y + headY, target.z)).addScaledVector(dir, -d);
      }
      camera.position.copy(desired);
      camera.lookAt(target.x, target.y + headY, target.z);
    };
    const newTarget = (w: Walker) => {
      w.target.set(
        (Math.random() - 0.5) * (WORLD_SIZE - 20),
        0,
        (Math.random() - 0.5) * (WORLD_SIZE - 20),
      );
    };

    let raf = 0;
    let walkPhase = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      if (state.inside) {
        const f = new THREE.Vector3(Math.sin(cam.yaw), 0, Math.cos(cam.yaw));
        const r = new THREE.Vector3(f.z, 0, -f.x);
        const move = new THREE.Vector3();
        if (keys.has("KeyW") || keys.has("ArrowUp")) move.add(f);
        if (keys.has("KeyS") || keys.has("ArrowDown")) move.sub(f);
        if (keys.has("KeyA") || keys.has("ArrowLeft")) move.sub(r);
        if (keys.has("KeyD") || keys.has("ArrowRight")) move.add(r);
        if (move.lengthSq() > 0) {
          move.normalize();
          player.position.x += move.x * 4 * dt;
          player.position.z += move.z * 4 * dt;
          player.rotation.y = Math.atan2(move.x, move.z);
          player.position.x = Math.max(-48.5, Math.min(-31.5, player.position.x));
          player.position.z = Math.max(-61.5, Math.min(-48.5, player.position.z));
          walkPhase += dt * 9;
        }
        placeCamera(player.position, 1.4);
        player.visible = cam.dist > 0.4;
        const sw = Math.sin(walkPhase) * 0.55;
        playerParts.legL.rotation.x = sw;
        playerParts.legR.rotation.x = -sw;
        playerParts.armL.rotation.x = -sw * 0.7;
        playerParts.armR.rotation.x = sw * 0.7;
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
        resolveCollision(car.position, 2.2);
        const back = new THREE.Vector3(-Math.sin(car.rotation.y), 0, -Math.cos(car.rotation.y));
        const target = new THREE.Vector3(car.position.x + back.x * 0, 0, car.position.z);
        placeCamera(target, 1.2);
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
          resolveCollision(player.position, 0.6);
          walkPhase += dt * (sprint > 6 ? 14 : 9);
        }
        placeCamera(player.position, 1.5);
        player.visible = cam.dist > 0.4;
        setInCar(false);
        const sw = moving ? Math.sin(walkPhase) * 0.55 : 0;
        playerParts.legL.rotation.x = sw;
        playerParts.legR.rotation.x = -sw;
        playerParts.armL.rotation.x = -sw * 0.7;
        playerParts.armR.rotation.x = sw * 0.7;
        playerParts.head.rotation.y = Math.sin(t * 0.7) * 0.15;
      }

      for (const w of walkers) {
        const g = w.parts.group;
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
          newTarget(w);
          w.idle = 1 + Math.random() * 4;
          continue;
        }
        dir.normalize();
        g.position.addScaledVector(dir, w.speed * dt);
        clampWorld(g.position);
        g.rotation.y = Math.atan2(dir.x, dir.z);
        const ph = (t * 6 + g.position.x) % (Math.PI * 2);
        const sw = Math.sin(ph) * 0.5;
        w.parts.legL.rotation.x = sw;
        w.parts.legR.rotation.x = -sw;
        w.parts.armL.rotation.x = -sw * 0.6;
        w.parts.armR.rotation.x = sw * 0.6;
      }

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
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointermove", onPointerMove);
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
        <div>E: auto / praten / deur</div>
        <div>Muis slepen: camera draaien · Scroll: zoom (1e persoon ↔ ver weg)</div>
      </div>
      <a
        href="create"
        className="absolute right-3 top-3 rounded bg-white/80 px-3 py-1 text-sm font-medium text-black"
      >
        Character bewerken
      </a>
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
