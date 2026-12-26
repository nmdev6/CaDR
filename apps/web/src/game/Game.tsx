import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildWorld, WORLD_SIZE } from "./world";
import { buildCar, buildCharacter, buildNPC } from "./actors";
import { loadCharacter } from "./types";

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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    buildWorld(scene);
    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.1, 500);

    const player = buildCharacter(cfg);
    player.position.set(-6, 0, 8);
    scene.add(player);

    const car = buildCar(cfg.car);
    car.position.set(18, 0, -5);
    car.rotation.y = Math.PI / 2;
    scene.add(car);

    const npc = buildNPC();
    npc.group.position.set(-10, 0, -14);
    scene.add(npc.group);

    const keys = new Set<string>();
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
        } else if (player.position.distanceTo(npc.group.position) < 3) {
          setDialogue(npc.line);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const state = { inCar: false, speed: 0, camYaw: Math.PI / 2 };
    const clock = new THREE.Clock();

    const clampWorld = (v: THREE.Vector3) => {
      const lim = WORLD_SIZE / 2 - 2;
      v.x = Math.max(-lim, Math.min(lim, v.x));
      v.z = Math.max(-lim, Math.min(lim, v.z));
    };

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (state.inCar) {
        const fwd = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
        const steer = (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) - (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0);
        state.speed += fwd * 22 * dt;
        state.speed *= Math.max(0, 1 - 1.6 * dt);
        if (keys.has("Space")) state.speed *= Math.max(0, 1 - 4 * dt);
        car.rotation.y -= steer * 1.8 * dt * Math.sign(state.speed || 1) * Math.min(1, Math.abs(state.speed) / 6);
        car.position.x += Math.sin(car.rotation.y) * state.speed * dt;
        car.position.z += Math.cos(car.rotation.y) * state.speed * dt;
        clampWorld(car.position);
        camera.position.set(
          car.position.x - Math.sin(car.rotation.y) * 9,
          5.5,
          car.position.z - Math.cos(car.rotation.y) * 9,
        );
        camera.lookAt(car.position.x, 1, car.position.z);
        setInCar(true);
      } else {
        const move = new THREE.Vector3();
        if (keys.has("KeyW") || keys.has("ArrowUp")) move.z -= 1;
        if (keys.has("KeyS") || keys.has("ArrowDown")) move.z += 1;
        if (keys.has("KeyA") || keys.has("ArrowLeft")) move.x -= 1;
        if (keys.has("KeyD") || keys.has("ArrowRight")) move.x += 1;
        if (move.lengthSq() > 0) {
          move.normalize();
          const sprint = keys.has("ShiftLeft") ? 9 : 5;
          player.position.x += move.x * sprint * dt;
          player.position.z += move.z * sprint * dt;
          player.rotation.y = Math.atan2(move.x, move.z);
          clampWorld(player.position);
        }
        camera.position.set(player.position.x, 6, player.position.z + 9);
        camera.lookAt(player.position.x, 1.2, player.position.z);
        setInCar(false);
      }

      if (dialogue) npc.group.lookAt(player.position.x, 0, player.position.z);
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
      window.removeEventListener("resize", onResize);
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
        <div>WASD/ pijltjes: bewegen {inCar ? "(rijden)" : ""} · Shift: sprint</div>
        <div>E: {inCar ? "uit auto stappen" : "auto instappen / praten"}</div>
        <div>Spatie: handrem</div>
      </div>
      <a
        href="/create"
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
