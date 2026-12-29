export interface Settings {
  sens: number;
  invertY: boolean;
  camDist: number;
  fov: number;
  quality: "low" | "medium" | "high";
  brightness: number;
  volMaster: number;
  volMusic: number;
  volSfx: number;
}

export const DEFAULT_SETTINGS: Settings = {
  sens: 1,
  invertY: false,
  camDist: 7,
  fov: 60,
  quality: "high",
  brightness: 1,
  volMaster: 1,
  volMusic: 0.8,
  volSfx: 1,
};

const KEY = "campusride.settings";

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as object) };
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(KEY, JSON.stringify(s));
}
