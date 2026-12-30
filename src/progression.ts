import { ConsumableDef, ConsumableId, HatDef, HatId, WeaponId } from './types';

export const HATS: Record<HatId, HatDef> = {
  none: {
    id: 'none',
    name: '無頭飾（原味萌鴿）',
    emoji: '🐦',
    price: 0,
    bonusText: '最自然可愛的紐約鴿子',
  },
  nyc_cap: {
    id: 'nyc_cap',
    name: '紐約藍色球帽',
    emoji: '🧢',
    price: 90,
    bonusText: '移動速度 +18%',
    speedBonus: 0.18,
  },
  pizza_beret: {
    id: 'pizza_beret',
    name: '起司披薩貝雷帽',
    emoji: '🍕',
    price: 120,
    bonusText: '最大生命 +3 ♥',
    hpBonus: 3,
  },
  mage_hat: {
    id: 'mage_hat',
    name: '軟綿魔法師尖帽',
    emoji: '🎩',
    price: 150,
    bonusText: 'MP 回復速度 +50%',
    mpRegenBonus: 0.5,
  },
  broadway_shades: {
    id: 'broadway_shades',
    name: '百老匯巨星墨鏡',
    emoji: '🕶️',
    price: 190,
    bonusText: '爆擊率 +25%（會心一擊！）',
    critBonus: 0.25,
  },
  hero_crown: {
    id: 'hero_crown',
    name: '閃亮絨毛皇冠',
    emoji: '👑',
    price: 260,
    bonusText: '攻擊力 +25%、最大生命 +2 ♥',
    atkBonus: 0.25,
    hpBonus: 2,
  },
  liberty_crown: {
    id: 'liberty_crown',
    name: '自由女神翡翠冠',
    emoji: '🗽',
    price: 380,
    bonusText: '全屬性大幅提升（攻+25%/速+15%/血+3/MP+40%）',
    atkBonus: 0.25,
    speedBonus: 0.15,
    hpBonus: 3,
    mpRegenBonus: 0.4,
    critBonus: 0.15,
  },
};

export const HAT_ORDER: HatId[] = [
  'none',
  'nyc_cap',
  'pizza_beret',
  'mage_hat',
  'broadway_shades',
  'hero_crown',
  'liberty_crown',
];

export const CONSUMABLES: Record<ConsumableId, ConsumableDef> = {
  hotdog_snack: {
    id: 'hotdog_snack',
    name: '紐約熱狗補給',
    emoji: '🌭',
    price: 35,
    description: '回復自己 60% HP 與 40% MP（戰鬥中按 R 使用）',
  },
  golden_pizza: {
    id: 'golden_pizza',
    name: '全隊黃金大披薩',
    emoji: '🍕',
    price: 75,
    description: '1P 與 2P 同時回滿 100% HP 與 60% MP！',
  },
  bond_feather: {
    id: 'bond_feather',
    name: '黃金羈絆羽毛',
    emoji: '🪶',
    price: 90,
    description: '立刻復活倒地夥伴，並讓雙人羈絆能量 +50%！',
  },
};

export const CONSUMABLE_ORDER: ConsumableId[] = [
  'hotdog_snack',
  'golden_pizza',
  'bond_feather',
];

export function expForNextLevel(level: number): number {
  return Math.floor(45 * Math.pow(level, 1.38));
}

export function getUpgradeCost(currentUpgradeLv: number): { coins: number; crystals: number } {
  // Levels 1 -> 5
  return {
    coins: 50 + currentUpgradeLv * 55,
    crystals: currentUpgradeLv,
  };
}

export function getWeaponDamage(
  baseDamage: number,
  upgradeLv: number,
  playerLevel: number,
  hatAtkBonus = 0
): number {
  const raw = (baseDamage + (upgradeLv - 1) * 1.35 + (playerLevel - 1) * 0.35) * (1 + hatAtkBonus);
  return Math.max(1, Math.round(raw));
}

export function getPlayerMaxHp(level: number, hatHpBonus = 0): number {
  return 6 + Math.floor((level - 1) * 0.7) + hatHpBonus;
}

export function getPlayerMaxMp(level: number): number {
  return 30 + (level - 1) * 5;
}

export function createDefaultWeaponLevels(): Record<WeaponId, number> {
  return {
    baguette: 1,
    bagel: 1,
    hotdog: 1,
    dumpling: 1,
    paintbrush: 1,
    torch: 1,
  };
}
