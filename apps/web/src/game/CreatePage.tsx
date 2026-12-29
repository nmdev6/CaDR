import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildCar, buildHumanoid } from "@/game/actors";
import { DEFAULT_CHARACTER, loadCharacter, saveCharacter, type CharacterConfig } from "@/game/types";

const FIELDS: { key: keyof CharacterConfig; label: string; type: "color" | "range" | "select" | "check"; min?: number; max?: number; step?: number; options?: string[] }[] = [
  { key: "skin", label: "Huidskleur", type: "color" },
  { key: "eyeColor", label: "Oogkleur", type: "color" },
  { key: "hair", label: "Haarkleur", type: "color" },
  { key: "hairStyle", label: "Kapsel", type: "select", options: ["Kort", "Krullend", "Buzz", "Lang", "Ponytail/bol"] },
  { key: "shirt", label: "T-shirt", type: "color" },
  { key: "jacket", label: "Jasje", type: "check" },
  { key: "backpack", label: "Rugzak", type: "check" },
  { key: "car", label: "Autokleur", type: "color" },
  { key: "height", label: "Lengte", type: "range", min: 0.85, max: 1.2, step: 0.01 },
];

export function CreatePage() {
  const [cfg, setCfg] = useState<CharacterConfig>(() => loadCharacter());
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.2));
    const key = new THREE.DirectionalLight(0xffffff, 2);
    key.position.set(3, 5, 4);
    scene.add(key);
    const camera = new THREE.PerspectiveCamera(45, mount.clientWidth / mount.clientHeight, 0.1, 100);
    camera.position.set(0, 1.8, 4.2);
    camera.lookAt(0, 1, 0);

    const char = buildHumanoid(cfg).group;
    char.position.set(-0.8, 0, 0);
    scene.add(char);
    const car = buildCar(cfg.car);
    car.position.set(1.4, 0, 0.4);
    scene.add(car);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      char.rotation.y += 0.01;
      car.rotation.y += 0.005;
      renderer.render(scene, camera);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [cfg]);

  const set = (key: keyof CharacterConfig, value: string | number) =>
    setCfg((c) => ({ ...c, [key]: value }));

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">Character Creator</h1>
      <div className="flex flex-wrap gap-6">
        <div ref={mountRef} className="h-72 w-full max-w-sm rounded-lg" />
        <div className="flex flex-1 flex-col gap-3">
          {FIELDS.map((f) => (
            <label key={f.key} className="flex items-center gap-3 text-sm">
              <span className="w-24">{f.label}</span>
              {f.type === "select" ? (
                <select
                  value={cfg[f.key] as number}
                  onChange={(e) => set(f.key, Number(e.target.value))}
                  className="flex-1 rounded border px-2 py-1"
                >
                  {f.options!.map((o, i) => <option key={o} value={i}>{o}</option>)}
                </select>
              ) : f.type === "check" ? (
                <input
                  type="checkbox"
                  checked={cfg[f.key] as boolean}
                  onChange={(e) => set(f.key, e.target.checked)}
                />
              ) : (
                <input
                  type={f.type}
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  value={cfg[f.key] as string | number}
                  onChange={(e) => set(f.key, f.type === "range" ? Number(e.target.value) : e.target.value)}
                  className="flex-1"
                />
              )}
            </label>
          ))}
        </div>
      </div>
      <div className="flex gap-3">
        <button
          className="rounded bg-blue-600 px-4 py-2 text-white"
          onClick={() => {
            saveCharacter(cfg);
            window.location.href = "./";
          }}
        >
          Opslaan &amp; spelen
        </button>
        <button
          className="rounded bg-gray-200 px-4 py-2"
          onClick={() => setCfg(DEFAULT_CHARACTER)}
        >
          Standaard
        </button>
      </div>
    </main>
  );
}
