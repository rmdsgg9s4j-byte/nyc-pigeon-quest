export type StationId =
  | 'bleecker'
  | 'central_park'
  | 'chinatown'
  | 'met_museum'
  | 'brooklyn_bridge'
  | 'times_square'
  | 'soho_bakery'
  | 'grand_central'
  | 'empire_state'
  | 'battery_park';

export type WeaponId =
  | 'baguette'
  | 'bagel'
  | 'hotdog'
  | 'dumpling'
  | 'paintbrush'
  | 'torch';

export type BadgeId =
  | 'pizza'
  | 'pretzel'
  | 'dumpling'
  | 'met'
  | 'bridge'
  | 'taxi'
  | 'cupcake'
  | 'clock'
  | 'empire'
  | 'nyc_key';

export type HatId =
  | 'none'
  | 'nyc_cap'
  | 'hero_crown'
  | 'mage_hat'
  | 'pizza_beret'
  | 'broadway_shades'
  | 'liberty_crown';

export type ConsumableId = 'hotdog_snack' | 'golden_pizza' | 'bond_feather';

export type EnemyType =
  | 'pizza_rat'
  | 'seagull'
  | 'squirrel'
  | 'raccoon'
  | 'dumpling_imp'
  | 'mummy'
  | 'brooklyn_slime'
  | 'mascot'
  | 'honk_gremlin'
  | 'bagel_crab'
  | 'subway_bat'
  | 'hotdog_hound'
  | 'pastry_puff'
  | 'clockwork_gear'
  | 'cloud_jelly'
  | 'boss_mozzarella'
  | 'boss_trashpanda'
  | 'boss_wok'
  | 'boss_pharaoh'
  | 'boss_king_slime'
  | 'boss_cabbot'
  | 'boss_cupcake'
  | 'boss_clock_owl'
  | 'boss_sky_bear'
  | 'king_rat';

export type NpcKind =
  | 'npc_chef'
  | 'npc_duck'
  | 'npc_panda'
  | 'npc_curator'
  | 'npc_skater'
  | 'npc_busker'
  | 'npc_baker'
  | 'npc_conductor'
  | 'npc_pilot'
  | 'npc_mayor';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  enName: string;
  emoji: string;
  baseDamage: number;
  cooldown: number;
  mpCost: number;
  skillName: string;
  skillDesc: string;
  description: string;
  kind: 'melee_arc' | 'boomerang' | 'melee_spin' | 'dumpling_bomb' | 'magic_stars' | 'fireball';
  color: number;
  cssColor: string;
}

export interface BadgeDef {
  id: BadgeId;
  name: string;
  enName: string;
  emoji: string;
  stationId: StationId;
  color: string;
}

export interface HatDef {
  id: HatId;
  name: string;
  emoji: string;
  price: number;
  bonusText: string;
  speedBonus?: number;
  atkBonus?: number;
  mpRegenBonus?: number;
  hpBonus?: number;
  critBonus?: number;
}

export interface ConsumableDef {
  id: ConsumableId;
  name: string;
  emoji: string;
  price: number;
  description: string;
}

export interface RectObstacle {
  x: number;
  z: number;
  hw: number;
  hd: number;
  isWall?: boolean;
  label?: string;
}

export interface QuestSwitchDef {
  id: string;
  x: number;
  z: number;
  label: string;
  emoji: string;
}

export interface HiddenTokenDef {
  id: string;
  x: number;
  z: number;
}

export interface MovingCarDef {
  z: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: 1 | -1;
}

export interface LaserHazardDef {
  x: number;
  z: number;
  length: number;
  axis: 'x' | 'z';
  period: number;
  phase: number;
}

export interface SteamVentDef {
  x: number;
  z: number;
  period: number;
  phase: number;
}

export interface BossGateDef {
  x: number;
  z: number;
  hw: number;
  hd: number;
  triggerX: number;
  triggerZ: number;
  zoneMinX?: number;
  zoneMaxX?: number;
  zoneMinZ?: number;
  zoneMaxZ?: number;
}

export interface StationNPC {
  id: string;
  name: string;
  kind: NpcKind;
  x: number;
  z: number;
  dialogIntro: string[];
  dialogProgress: string[];
  dialogComplete: string[];
  dialogLocked?: string[];
}

export interface EnemySpawn {
  type: EnemyType;
  x: number;
  z: number;
  elite?: boolean;
  shield?: number;
}

export interface StationTheme {
  skyTop: number;
  skyBottom: number;
  fogColor: number;
  sunColor: number;
  sunIntensity: number;
  ambientSky: number;
  ambientGround: number;
  groundColor: number;
  accentColor: number;
  dustColor: number;
}

export interface StationDef {
  id: StationId;
  name: string;
  zhName: string;
  lineCode: string;
  lineColor: string;
  mtaClass: string;
  badgeId: BadgeId;
  weaknessWeapon: WeaponId;
  weaknessHint: string;
  subtitle: string;
  questObjectiveName: string;
  recommendedLv: number;
  worldHalfW: number;
  worldHalfD: number;
  spawnP1: { x: number; z: number };
  spawnP2: { x: number; z: number };
  subwayPos: { x: number; z: number };
  coopPads: [{ x: number; z: number }, { x: number; z: number }];
  npc: StationNPC;
  chest?: { id: string; x: number; z: number; weaponId: WeaponId };
  questSwitches: QuestSwitchDef[];
  hiddenTokens: HiddenTokenDef[];
  bossGate: BossGateDef;
  patrolEnemies: EnemySpawn[];
  bossSquad: EnemySpawn[];
  walls: RectObstacle[];
  movingCars?: MovingCarDef[];
  lasers?: LaserHazardDef[];
  steamVents?: SteamVentDef[];
  minStickersRequired?: number;
  theme: StationTheme;
}

export interface DialogState {
  active: boolean;
  speaker: string;
  lines: string[];
  index: number;
  charCount: number;
  onComplete?: () => void;
}

export interface SaveData {
  version: number;
  slotIndex: number;
  savedAt: string;
  playSeconds: number;
  currentStationId: StationId;
  hardMode: boolean;
  endlessFloor: number;
  bestEndlessFloor: number;
  level: number;
  exp: number;
  coins: number;
  crystals: number;
  weaponP1: WeaponId;
  weaponP2: WeaponId;
  hatP1: HatId;
  hatP2: HatId;
  unlockedWeapons: WeaponId[];
  weaponLevels: Record<WeaponId, number>;
  ownedHats: HatId[];
  consumables: Record<ConsumableId, number>;
  activatedSwitches: string[];
  foundTokens: string[];
  clearedStations: StationId[];
  visitedStations: StationId[];
  openedChests: string[];
  earnedBadges: BadgeId[];
  totalDefeated: number;
  perfectDodges: number;
  guardBreaks: number;
  coopCombosUsed: number;
  coopRevivesDone: number;
}
