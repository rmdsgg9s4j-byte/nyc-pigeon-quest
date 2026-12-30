import { createDefaultWeaponLevels } from './progression';
import { SaveData } from './types';

const SAVE_PREFIX = 'nyc_pigeon_hd2d_slot_';
const ACTIVE_SLOT_KEY = 'nyc_pigeon_hd2d_active_slot';
export const SAVE_SLOT_COUNT = 3;

export function createFreshSave(slotIndex: number): SaveData {
  return {
    version: 3,
    slotIndex,
    savedAt: new Date().toISOString(),
    playSeconds: 0,
    currentStationId: 'bleecker',
    hardMode: false,
    endlessFloor: 0,
    bestEndlessFloor: 0,
    level: 1,
    exp: 0,
    coins: 50,
    crystals: 1,
    weaponP1: 'baguette',
    weaponP2: 'baguette',
    hatP1: 'none',
    hatP2: 'none',
    unlockedWeapons: ['baguette'],
    weaponLevels: createDefaultWeaponLevels(),
    ownedHats: ['none'],
    consumables: {
      hotdog_snack: 3,
      golden_pizza: 1,
      bond_feather: 1,
    },
    activatedSwitches: [],
    foundTokens: [],
    clearedStations: [],
    visitedStations: [],
    openedChests: [],
    earnedBadges: [],
    totalDefeated: 0,
    perfectDodges: 0,
    guardBreaks: 0,
    coopCombosUsed: 0,
    coopRevivesDone: 0,
  };
}

export function getActiveSlot(): number {
  const raw = localStorage.getItem(ACTIVE_SLOT_KEY);
  const n = raw ? parseInt(raw, 10) : 0;
  return n >= 0 && n < SAVE_SLOT_COUNT ? n : 0;
}

export function setActiveSlot(slotIndex: number): void {
  localStorage.setItem(ACTIVE_SLOT_KEY, String(slotIndex));
}

export function loadSlot(slotIndex: number): SaveData | null {
  try {
    const raw = localStorage.getItem(`${SAVE_PREFIX}${slotIndex}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const fresh = createFreshSave(slotIndex);
    return {
      ...fresh,
      ...parsed,
      weaponLevels: { ...fresh.weaponLevels, ...(parsed.weaponLevels ?? {}) },
      consumables: { ...fresh.consumables, ...(parsed.consumables ?? {}) },
      slotIndex,
    };
  } catch {
    return null;
  }
}

export function saveSlot(slotIndex: number, data: SaveData): void {
  const payload: SaveData = {
    ...data,
    slotIndex,
    savedAt: new Date().toISOString(),
  };
  localStorage.setItem(`${SAVE_PREFIX}${slotIndex}`, JSON.stringify(payload));
  setActiveSlot(slotIndex);
}

export function deleteSlot(slotIndex: number): void {
  localStorage.removeItem(`${SAVE_PREFIX}${slotIndex}`);
}

export function listAllSlots(): Array<SaveData | null> {
  const list: Array<SaveData | null> = [];
  for (let i = 0; i < SAVE_SLOT_COUNT; i++) {
    list.push(loadSlot(i));
  }
  return list;
}

export function formatPlayTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}小時 ${String(mins).padStart(2, '0')}分`;
  return `${mins}分 ${String(secs).padStart(2, '0')}秒`;
}
