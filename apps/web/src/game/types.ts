export interface CharacterConfig {
  skin: string;
  hair: string;
  shirt: string;
  car: string;
  height: number;
  eyeColor: string;
  hairStyle: number;
  jacket: boolean;
  backpack: boolean;
}

export const DEFAULT_CHARACTER: CharacterConfig = {
  skin: "#e8b88a",
  hair: "#3a2a1a",
  shirt: "#3b82f6",
  car: "#ef4444",
  height: 1.0,
};

const KEY = "campusride.character";

export function loadCharacter(): CharacterConfig {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT_CHARACTER, ...(JSON.parse(raw) as object) };
  } catch {
    // fall through to default
  }
  return DEFAULT_CHARACTER;
}

export function saveCharacter(cfg: CharacterConfig): void {
  localStorage.setItem(KEY, JSON.stringify(cfg));
}
