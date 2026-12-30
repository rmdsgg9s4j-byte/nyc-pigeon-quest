import * as THREE from 'three';
import { SoundEngine } from './audio';
import {
  createJellycatEnemyRig,
  createJellycatNpcRig,
  JellycatEnemyRig,
  JellycatNpcRig,
  updateJellycatEnemyMotion,
} from './jellycatCast';
import {
  createJellycatAfterimage,
  createJellycatPigeonRig,
  equipJellycatGear,
  JellycatPigeonRig,
  PigeonExpression,
  updateJellycatPigeon,
} from './jellycatPigeon';
import {
  HostSnapshotPacket,
  NetCoopManager,
  NetEnemyState,
  NetEvent,
  NetPlayerState,
  NetRole,
} from './netCoop';
import { InputManager, PlayerControl } from './input';
import {
  ChestRig,
  createChestModel,
  createCoinPickupMesh,
  createCrystalPickupMesh,
  createHeartPickupMesh,
  glossyMat,
  isBossType,
  toonMat,
} from './models3d';
import {
  CONSUMABLE_ORDER,
  CONSUMABLES,
  expForNextLevel,
  getPlayerMaxHp,
  getPlayerMaxMp,
  getUpgradeCost,
  getWeaponDamage,
  HAT_ORDER,
  HATS,
} from './progression';
import {
  createFreshSave,
  deleteSlot,
  formatPlayTime,
  getActiveSlot,
  listAllSlots,
  loadSlot,
  saveSlot,
  setActiveSlot,
} from './save';
import { STATION_ORDER, STATIONS } from './stations';
import {
  BadgeId,
  ConsumableId,
  DialogState,
  EnemyType,
  HatId,
  RectObstacle,
  SaveData,
  StationDef,
  StationId,
  WeaponId,
} from './types';
import { BADGE_ORDER, BADGES, STICKER_IDS, WEAPON_ORDER, WEAPONS } from './weapons';
import {
  AnimatedWorldItem,
  buildStationWorld,
  CoopPadVisual,
  LaserRuntime,
  MovingCarRuntime,
  SteamVentRuntime,
  SwitchVisual,
  TokenVisual,
} from './world3d';

interface PlayerHD {
  id: 1 | 2;
  name: string;
  active: boolean;
  x: number;
  z: number;
  facing: number;
  facingRight: boolean;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  weaponId: WeaponId;
  hatId: HatId;
  attackTimer: number;
  attackDuration: number;
  attackCooldown: number;
  chargeTime: number;
  // Weapon-specific states!
  comboStep: number;
  comboResetTimer: number;
  bagelEmpowered: boolean;
  orbitBagelTimer: number;
  orbitBagelMeshes: THREE.Mesh[];
  hotdogFrenzy: number; // 0..6 stacks
  hotdogFrenzyTimer: number;
  whirlwindTimer: number;
  whirlwindTick: number;
  brushCastCount: number;
  flameSprayTick: number;
  wasSprayingFlame: boolean;
  // Movement & Tactical
  dashTimer: number;
  dashCooldown: number;
  dashVx: number;
  dashVz: number;
  afterimageTick: number;
  footstepTick: number;
  perfectDodgeWindow: number;
  counterBuffTimer: number;
  invulnTimer: number;
  downedTimer: number;
  reviveProgress: number;
  buffTimer: number;
  kbX: number;
  kbZ: number;
  posY: number;
  velY: number;
  tumbleTimer: number;
  tumbleAngle: number;
  tumbleSpin: number;
  bouncesLeft: number;
  tumbleDustTick: number;
  slowTimer: number;
  movingFlag: boolean;
  walkTime: number;
  hurtExprTimer: number;
  happyExprTimer: number;
  thrownHideTimer: number;
  rig: JellycatPigeonRig;
  rescueRing: THREE.Mesh;
}

interface EnemyHD {
  id: number;
  type: EnemyType;
  name: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  stunTimer: number;
  slowTimer: number;
  burnStacks: number;
  burnTimer: number;
  burnTick: number;
  speed: number;
  damage: number;
  radius: number;
  expValue: number;
  coinValue: number;
  aiTimer: number;
  state: 'chase' | 'windup' | 'dash' | 'shoot' | 'spinball' | 'dive' | 'jump';
  dashVx: number;
  dashVz: number;
  hitFlash: number;
  kbX: number;
  kbZ: number;
  posY: number;
  velY: number;
  tumbleTimer: number;
  tumbleAngle: number;
  tumbleSpin: number;
  bouncesLeft: number;
  tumbleDustTick: number;
  animTime: number;
  isBoss: boolean;
  elite: boolean;
  phase2Triggered: boolean;
  phase3Triggered: boolean;
  resistHintCooldown: number;
  rig: JellycatEnemyRig;
  telegraphRing?: THREE.Mesh;
}

interface GroundZone {
  kind: 'steam' | 'glyph' | 'mustard' | 'frosting';
  ownerId: number;
  weaponId?: WeaponId;
  x: number;
  z: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  damage: number;
  mesh: THREE.Group;
}

interface BeamEffect {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface GhostTrail {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface HazardRing {
  x: number;
  z: number;
  radius: number;
  timer: number;
  maxTimer: number;
  damage: number;
  mesh: THREE.Mesh;
}

interface Projectile3D {
  id: number;
  owner: 'player' | 'enemy';
  ownerId: number;
  weaponId?: WeaponId;
  kind:
    | 'bagel'
    | 'dumpling_mortar'
    | 'paint_orb'
    | 'flame_jet'
    | 'star'
    | 'trash'
    | 'cheese'
    | 'honk'
    | 'pizza_boomer'
    | 'acorn'
    | 'enemy_mortar'
    | 'frosting_bomb'
    | 'confetti';
  x: number;
  z: number;
  vx: number;
  vz: number;
  startX?: number;
  startZ?: number;
  targetX?: number;
  targetZ?: number;
  bouncesLeft?: number;
  empowered?: boolean;
  radius: number;
  damage: number;
  shieldDmg: number;
  life: number;
  maxLife: number;
  returning: boolean;
  hitIds: Set<number>;
  mesh: THREE.Object3D;
}

interface Slash3D {
  ownerId: number;
  weaponId: WeaponId;
  kind: 'arc' | 'spin' | 'slam';
  canParry: boolean;
  x: number;
  z: number;
  facing: number;
  radius: number;
  damage: number;
  shieldDmg: number;
  life: number;
  maxLife: number;
  hitIds: Set<number>;
  mesh: THREE.Object3D;
}

interface Pickup3D {
  kind: 'heart' | 'coin' | 'crystal';
  value: number;
  x: number;
  z: number;
  bobPhase: number;
  life: number;
  mesh: THREE.Group;
}

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface FloatPopup {
  x: number;
  y: number;
  z: number;
  el: HTMLDivElement;
  life: number;
  maxLife: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

export class PigeonQuest3DGame {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private worldRoot = new THREE.Group();
  private entityRoot = new THREE.Group();
  private fxRoot = new THREE.Group();

  private input: InputManager;
  private sound: SoundEngine;

  // Save & Progression
  private save: SaveData;
  private activeSlot: number;
  private started = false;
  private coopActive = false;
  private highQuality = true;
  private activeModal: 'none' | 'map' | 'shop' | 'save' | 'net' = 'none';
  private shopTab: 'forge' | 'hats' | 'snacks' = 'forge';
  private endlessMode = false;

  // Remote Online 2P Co-op (PeerJS WebRTC P2P)
  private net!: NetCoopManager;
  private netSyncTimer = 0;
  private netEventsQueue: NetEvent[] = [];
  private guestProjMeshes = new Map<number, THREE.Object3D>();
  private guestHazardMeshes: THREE.Mesh[] = [];
  private guestZoneMeshes: THREE.Group[] = [];
  private pad1HintShown = false;

  // Exploration & Boss Runtime
  private bossGateUnlocked = false;
  private bossEncounterStarted = false;
  private bossDefeatedInVisit = false;

  // Co-op & Tactical
  private bondGauge = 35;
  private highFiveCooldown = 0;
  private slowMoTimer = 0;
  private hitstopTimer = 0;
  private bondLine: THREE.Line;
  private pad1SoloTimer = 0;
  private coopChestSpawned = false;
  private bonusChestRig: ChestRig | null = null;
  private bonusChestPos: { x: number; z: number; opened: boolean } | null = null;

  // World Runtime
  private obstacles: RectObstacle[] = [];
  private animatedWorld: AnimatedWorldItem[] = [];
  private coopPads: CoopPadVisual[] = [];
  private switches: SwitchVisual[] = [];
  private tokens: TokenVisual[] = [];
  private bossGateMesh: THREE.Group | null = null;
  private movingCars: MovingCarRuntime[] = [];
  private lasers: LaserRuntime[] = [];
  private steamVents: SteamVentRuntime[] = [];
  private dustPoints: THREE.Points | null = null;
  private hazardRings: HazardRing[] = [];
  private groundZones: GroundZone[] = [];
  private beams: BeamEffect[] = [];
  private ghosts: GhostTrail[] = [];

  private players: PlayerHD[] = [];
  private enemies: EnemyHD[] = [];
  private projectiles: Projectile3D[] = [];
  private slashes: Slash3D[] = [];
  private pickups: Pickup3D[] = [];
  private particles: Particle3D[] = [];
  private popups: FloatPopup[] = [];
  private npcRig: JellycatNpcRig | null = null;
  private chestRig: ChestRig | null = null;
  private chestData: { id: string; x: number; z: number; weaponId: WeaponId; opened: boolean } | null = null;
  private nextId = 1;

  // FX / Dialog / Transition
  private worldTime = 0;
  private lastFrameTime = 0;
  private shakeTimer = 0;
  private shakeAmp = 0;
  private dialogBlipAccum = 0;
  private autoSaveTimer = 0;
  private dialog: DialogState = { active: false, speaker: '', lines: [], index: 0, charCount: 0 };
  private transition = {
    active: false,
    timer: 0,
    duration: 0.85,
    target: 'bleecker' as StationId,
    endless: false,
    swapped: false,
  };

  private particleGeo = new THREE.SphereGeometry(0.14, 6, 6);
  private minimapCanvas: HTMLCanvasElement;
  private minimapCtx: CanvasRenderingContext2D;

  // DOM References
  private titleOverlay: HTMLElement;
  private subwayOverlay: HTMLElement;
  private shopOverlay: HTMLElement;
  private saveOverlay: HTMLElement;
  private netOverlay: HTMLElement;
  private netStatusBox: HTMLElement;
  private netRoomCodeEl: HTMLElement;
  private btnNet: HTMLButtonElement;
  private btnNetCopy: HTMLButtonElement;
  private btnNetDisconnect: HTMLButtonElement;
  private inputNetCode: HTMLInputElement;
  private victoryOverlay: HTMLElement;
  private subwayTransitionEl: HTMLElement;
  private subwayTransitionText: HTMLElement;
  private stationsGridEl: HTMLElement;
  private badgeSlotsEl: HTMLElement;
  private shopContentEl: HTMLElement;
  private saveSlotsEl: HTMLElement;
  private weaponBarEl: HTMLElement;
  private toastEl: HTMLElement;
  private slowMoOverlayEl: HTMLElement;
  private btnCoop: HTMLButtonElement;
  private btnQuality: HTMLButtonElement;
  private btnSound: HTMLButtonElement;
  private btnHardMode: HTMLButtonElement;
  private btnContinueEl: HTMLButtonElement;
  private hudStationBullet: HTMLElement;
  private hudStationName: HTMLElement;
  private hudQuestState: HTMLElement;
  private hudLevelText: HTMLElement;
  private hudExpFill: HTMLElement;
  private hudCoins: HTMLElement;
  private hudCrystals: HTMLElement;
  private hudTokensCount: HTMLElement;
  private hudP1Hearts: HTMLElement;
  private hudP1MpFill: HTMLElement;
  private hudP2Wrap: HTMLElement;
  private hudP2Hearts: HTMLElement;
  private hudP2MpFill: HTMLElement;
  private hudBondWrap: HTMLElement;
  private hudBondFill: HTMLElement;
  private hudBondLabel: HTMLElement;
  private hudBadges: HTMLElement;
  private hudSnackCount: HTMLElement;
  private bossBarWrap: HTMLElement;
  private bossNameEl: HTMLElement;
  private bossHpFill: HTMLElement;
  private bossShieldEl: HTMLElement;
  private dialogBoxEl: HTMLElement;
  private dialogSpeakerEl: HTMLElement;
  private dialogTextEl: HTMLElement;
  private interactBubbleEl: HTMLElement;
  private popupLayerEl: HTMLElement;
  private victorySummaryEl: HTMLElement;
  private victoryBadgesEl: HTMLElement;

  constructor(container: HTMLElement) {
    this.container = container;
    this.input = new InputManager();
    this.sound = new SoundEngine();

    this.activeSlot = getActiveSlot();
    this.save = loadSlot(this.activeSlot) ?? createFreshSave(this.activeSlot);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(container.clientWidth || 960, container.clientHeight || 600);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = 'webgl-canvas';
    container.prepend(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x93c5fd);
    this.scene.fog = new THREE.Fog(0xdbeafe, 28, 72);

    const aspect = (container.clientWidth || 960) / (container.clientHeight || 600);
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.5, 130);
    this.camera.position.set(-20, 15.5, 2);

    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0xfde68a, 1.0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff7ed, 1.5);
    this.sunLight.position.set(16, 28, 16);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 85;
    const d = 24;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0012;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.scene.add(this.worldRoot);
    this.scene.add(this.entityRoot);
    this.scene.add(this.fxRoot);

    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.8, 0),
      new THREE.Vector3(1, 0.8, 0),
    ]);
    this.bondLine = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xfde047 }));
    this.bondLine.visible = false;
    this.fxRoot.add(this.bondLine);

    this.minimapCanvas = document.getElementById('minimap-canvas') as HTMLCanvasElement;
    this.minimapCtx = this.minimapCanvas.getContext('2d')!;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.subwayOverlay = document.getElementById('subway-overlay')!;
    this.shopOverlay = document.getElementById('shop-overlay')!;
    this.saveOverlay = document.getElementById('save-overlay')!;
    this.netOverlay = document.getElementById('net-overlay')!;
    this.netStatusBox = document.getElementById('net-status-box')!;
    this.netRoomCodeEl = document.getElementById('net-room-code')!;
    this.btnNet = document.getElementById('btn-net') as HTMLButtonElement;
    this.btnNetCopy = document.getElementById('btn-net-copy') as HTMLButtonElement;
    this.btnNetDisconnect = document.getElementById('btn-net-disconnect') as HTMLButtonElement;
    this.inputNetCode = document.getElementById('input-net-code') as HTMLInputElement;
    this.victoryOverlay = document.getElementById('victory-overlay')!;
    this.subwayTransitionEl = document.getElementById('subway-transition')!;
    this.subwayTransitionText = document.getElementById('subway-transition-text')!;
    this.stationsGridEl = document.getElementById('subway-stations-grid')!;
    this.badgeSlotsEl = document.getElementById('badge-slots')!;
    this.shopContentEl = document.getElementById('shop-content')!;
    this.saveSlotsEl = document.getElementById('save-slots')!;
    this.weaponBarEl = document.getElementById('weapon-bar')!;
    this.toastEl = document.getElementById('save-toast')!;
    this.slowMoOverlayEl = document.getElementById('slowmo-overlay')!;
    this.btnCoop = document.getElementById('btn-coop') as HTMLButtonElement;
    this.btnQuality = document.getElementById('btn-quality') as HTMLButtonElement;
    this.btnSound = document.getElementById('btn-sound') as HTMLButtonElement;
    this.btnHardMode = document.getElementById('btn-hard-mode') as HTMLButtonElement;
    this.btnContinueEl = document.getElementById('btn-continue-save') as HTMLButtonElement;
    this.hudStationBullet = document.getElementById('hud-station-bullet')!;
    this.hudStationName = document.getElementById('hud-station-name')!;
    this.hudQuestState = document.getElementById('hud-quest-state')!;
    this.hudLevelText = document.getElementById('hud-level')!;
    this.hudExpFill = document.getElementById('hud-exp-fill')!;
    this.hudCoins = document.getElementById('hud-coins')!;
    this.hudCrystals = document.getElementById('hud-crystals')!;
    this.hudTokensCount = document.getElementById('hud-tokens')!;
    this.hudP1Hearts = document.getElementById('hud-p1-hearts')!;
    this.hudP1MpFill = document.getElementById('hud-p1-mp-fill')!;
    this.hudP2Wrap = document.getElementById('hud-p2-wrap')!;
    this.hudP2Hearts = document.getElementById('hud-p2-hearts')!;
    this.hudP2MpFill = document.getElementById('hud-p2-mp-fill')!;
    this.hudBondWrap = document.getElementById('hud-bond-wrap')!;
    this.hudBondFill = document.getElementById('hud-bond-fill')!;
    this.hudBondLabel = document.getElementById('hud-bond-label')!;
    this.hudBadges = document.getElementById('hud-badges')!;
    this.hudSnackCount = document.getElementById('hud-snack-count')!;
    this.bossBarWrap = document.getElementById('boss-bar-wrap')!;
    this.bossNameEl = document.getElementById('boss-name')!;
    this.bossHpFill = document.getElementById('boss-hp-fill')!;
    this.bossShieldEl = document.getElementById('boss-shield')!;
    this.dialogBoxEl = document.getElementById('dq-dialog')!;
    this.dialogSpeakerEl = document.getElementById('dq-dialog-speaker')!;
    this.dialogTextEl = document.getElementById('dq-dialog-text')!;
    this.interactBubbleEl = document.getElementById('interact-bubble')!;
    this.popupLayerEl = document.getElementById('popup-layer')!;
    this.victorySummaryEl = document.getElementById('victory-summary')!;
    this.victoryBadgesEl = document.getElementById('victory-badges')!;

    this.net = new NetCoopManager({
      onStatusChange: (status, connected, role, code) => this.handleNetStatus(status, connected, role, code),
      onSnapshot: (snap) => this.applyHostSnapshot(snap),
      onGuestJoined: () => {
        if (!this.started) {
          this.startGame(true, false);
        } else {
          this.setCoop(true);
        }
        this.openModal('none');
        this.showToast('🌐 遠端夥伴 (2P) 已連線加入！');
      },
      onDisconnected: () => {
        this.clearGuestVisualCaches();
        this.showToast('🔌 遠端連線已中斷');
      },
    });

    this.bindEvents();
    this.bindTouchControls();
    this.refreshTitleContinueButton();
    this.initPlayersFromSave();
    this.loadStation(this.save.currentStationId, false, false);
    this.syncHud();
    this.renderWeaponBar();

    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    this.lastFrameTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  private lastStageW = 0;
  private lastStageH = 0;

  private onResize = (): void => {
    const w = this.container.clientWidth || 960;
    const h = this.container.clientHeight || 600;
    this.lastStageW = w;
    this.lastStageH = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindTouchControls(): void {
    const joy = document.getElementById('touch-joystick');
    const thumb = document.getElementById('touch-stick-thumb');
    if (joy && thumb) {
      let activePtr: number | null = null;
      const updateStick = (clientX: number, clientY: number) => {
        const rect = joy.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.36;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const len = Math.hypot(dx, dy);
        if (len > maxR) {
          dx = (dx / len) * maxR;
          dy = (dy / len) * maxR;
        }
        thumb.style.transform = `translate(${dx}px, ${dy}px)`;
        this.input.setVirtualStick(dx / maxR, dy / maxR);
      };
      const resetStick = () => {
        activePtr = null;
        thumb.style.transform = 'translate(0px, 0px)';
        this.input.setVirtualStick(0, 0);
      };
      joy.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        activePtr = e.pointerId;
        joy.setPointerCapture(e.pointerId);
        updateStick(e.clientX, e.clientY);
      });
      joy.addEventListener('pointermove', (e) => {
        if (activePtr !== e.pointerId) return;
        e.preventDefault();
        updateStick(e.clientX, e.clientY);
      });
      joy.addEventListener('pointerup', (e) => {
        if (activePtr === e.pointerId) resetStick();
      });
      joy.addEventListener('pointercancel', (e) => {
        if (activePtr === e.pointerId) resetStick();
      });
    }

    const atkBtn = document.getElementById('tbtn-attack');
    if (atkBtn) {
      atkBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.input.setVirtualAttack(true);
      });
      const releaseAtk = () => this.input.setVirtualAttack(false);
      atkBtn.addEventListener('pointerup', releaseAtk);
      atkBtn.addEventListener('pointercancel', releaseAtk);
      atkBtn.addEventListener('pointerleave', releaseAtk);
    }

    const bindTap = (id: string, action: 'dash' | 'skill' | 'interact' | 'snack') => {
      const btn = document.getElementById(id);
      btn?.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.input.triggerVirtualAction(action);
      });
    };
    bindTap('tbtn-dash', 'dash');
    bindTap('tbtn-skill', 'skill');
    bindTap('tbtn-interact', 'interact');
    bindTap('tbtn-snack', 'snack');
  }

  private refreshTitleContinueButton(): void {
    const existing = loadSlot(this.activeSlot);
    if (existing && (existing.playSeconds > 5 || existing.totalDefeated > 0 || existing.earnedBadges.length > 0)) {
      this.btnContinueEl.classList.remove('hidden');
      this.btnContinueEl.textContent = `▶ 繼續冒險（存檔 ${this.activeSlot + 1}・Lv.${existing.level}・${existing.earnedBadges.length}/10 貼紙）`;
    } else {
      this.btnContinueEl.classList.add('hidden');
    }
  }

  private bindEvents(): void {
    this.btnContinueEl.addEventListener('click', () => {
      const loaded = loadSlot(this.activeSlot);
      if (loaded) this.save = loaded;
      this.initPlayersFromSave();
      this.loadStation(this.save.currentStationId, false, false);
      this.startGame(false, false);
    });

    document.getElementById('btn-start-1p')?.addEventListener('click', () => {
      this.save = createFreshSave(this.activeSlot);
      this.initPlayersFromSave();
      this.loadStation('bleecker', false, false);
      this.startGame(false, true);
    });

    document.getElementById('btn-start-2p')?.addEventListener('click', () => {
      this.save = createFreshSave(this.activeSlot);
      this.initPlayersFromSave();
      this.loadStation('bleecker', false, false);
      this.startGame(true, true);
    });

    document.getElementById('btn-open-save-title')?.addEventListener('click', () => this.openModal('save'));
    document.getElementById('btn-open-net-title')?.addEventListener('click', () => this.openModal('net'));
    document.getElementById('btn-net')?.addEventListener('click', () => this.toggleModal('net'));
    document.getElementById('btn-map')?.addEventListener('click', () => { if (this.started && this.net.role !== 'guest') this.toggleModal('map'); });
    document.getElementById('btn-shop')?.addEventListener('click', () => { if (this.started && this.net.role !== 'guest') this.toggleModal('shop'); });
    document.getElementById('btn-save')?.addEventListener('click', () => { if (this.started && this.net.role !== 'guest') this.toggleModal('save'); });

    document.getElementById('btn-close-map')?.addEventListener('click', () => this.openModal('none'));
    document.getElementById('btn-close-shop')?.addEventListener('click', () => this.openModal('none'));
    document.getElementById('btn-close-save')?.addEventListener('click', () => this.openModal('none'));
    document.getElementById('btn-close-net')?.addEventListener('click', () => this.openModal('none'));

    document.getElementById('btn-net-host')?.addEventListener('click', () => {
      if (!this.started) this.startGame(true, false);
      this.net.createRoom();
    });
    document.getElementById('btn-net-join')?.addEventListener('click', () => {
      this.net.joinRoom(this.inputNetCode.value.trim());
    });
    this.inputNetCode.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.net.joinRoom(this.inputNetCode.value.trim());
    });
    this.btnNetCopy.addEventListener('click', () => {
      if (!this.net.roomCode) return;
      navigator.clipboard?.writeText(this.net.roomCode).catch(() => undefined);
      this.showToast(`📋 已複製房號 ${this.net.roomCode}！傳給朋友加入吧！`);
    });
    this.btnNetDisconnect.addEventListener('click', () => {
      this.net.disconnect();
    });

    document.querySelectorAll<HTMLButtonElement>('.shop-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.shopTab = btn.dataset.tab as 'forge' | 'hats' | 'snacks';
        document.querySelectorAll('.shop-tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderShopModal();
      });
    });

    document.getElementById('btn-export-save')?.addEventListener('click', () => this.exportSaveJson());
    const importInput = document.getElementById('input-import-save') as HTMLInputElement | null;
    document.getElementById('btn-import-save')?.addEventListener('click', () => importInput?.click());
    importInput?.addEventListener('change', () => {
      const file = importInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as SaveData;
          if (typeof parsed.level !== 'number' || !parsed.currentStationId) throw new Error('Bad save');
          this.save = { ...createFreshSave(this.activeSlot), ...parsed, slotIndex: this.activeSlot };
          saveSlot(this.activeSlot, this.save);
          this.initPlayersFromSave();
          this.loadStation(this.save.currentStationId, false, false);
          this.renderSaveModal();
          this.syncHud();
          this.renderWeaponBar();
          this.showToast('📥 存檔匯入成功！');
        } catch {
          this.showToast('⚠️ 存檔檔案格式錯誤');
        }
      };
      reader.readAsText(file);
      importInput.value = '';
    });

    this.btnHardMode.addEventListener('click', () => {
      this.save.hardMode = !this.save.hardMode;
      this.btnHardMode.textContent = this.save.hardMode ? '🔥 困難模式：開 (2x 獎勵)' : '🔥 困難模式：關';
      this.performAutoSave(false);
      this.renderSubwayModal();
    });

    document.getElementById('btn-endless')?.addEventListener('click', () => this.startTravel(this.save.currentStationId, true));
    this.btnCoop.addEventListener('click', () => this.setCoop(!this.coopActive));
    this.btnQuality.addEventListener('click', () => this.toggleQuality());
    this.btnSound.addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      this.btnSound.textContent = muted ? '🔇 音效：關' : '🔊 音效：開';
    });
    document.getElementById('btn-keep-playing')?.addEventListener('click', () => this.victoryOverlay.classList.add('hidden'));
    document.getElementById('btn-restart')?.addEventListener('click', () => {
      this.victoryOverlay.classList.add('hidden');
      this.openModal('map');
    });
    this.dialogBoxEl.addEventListener('click', () => this.advanceDialog());
  }

  private toggleQuality(): void {
    this.highQuality = !this.highQuality;
    this.renderer.shadowMap.enabled = this.highQuality;
    this.renderer.setPixelRatio(this.highQuality ? Math.min(window.devicePixelRatio || 1, 1.5) : 1.0);
    this.btnQuality.textContent = this.highQuality ? '✨ 畫質：高' : '⚡ 畫質：Intel省電';
    this.showToast(this.highQuality ? '✨ 軟綿絨毛高畫質模式' : '⚡ Intel Mac 省電流暢模式');
  }

  private initPlayersFromSave(): void {
    for (const p of this.players) {
      this.entityRoot.remove(p.rig.root);
      this.fxRoot.remove(p.rescueRing);
      for (const m of p.orbitBagelMeshes) this.fxRoot.remove(m);
    }
    this.players = [];

    const st = STATIONS[this.save.currentStationId];
    for (const id of [1, 2] as const) {
      const rig = createJellycatPigeonRig(id === 2);
      const sp = id === 1 ? st.spawnP1 : st.spawnP2;
      rig.root.position.set(sp.x, 0, sp.z);
      rig.root.visible = id === 1 || this.coopActive;
      this.entityRoot.add(rig.root);

      const ringGeo = new THREE.RingGeometry(1.0, 1.38, 24);
      ringGeo.rotateX(-Math.PI / 2);
      const rescueRing = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      rescueRing.visible = false;
      this.fxRoot.add(rescueRing);

      const hatId = id === 1 ? this.save.hatP1 : this.save.hatP2;
      const maxHp = getPlayerMaxHp(this.save.level, HATS[hatId].hpBonus ?? 0);
      const maxMp = getPlayerMaxMp(this.save.level);

      const p: PlayerHD = {
        id,
        name: id === 1 ? '咕咕 (1P)' : '小藍 (2P)',
        active: id === 1 || this.coopActive,
        x: sp.x,
        z: sp.z,
        facing: 0,
        facingRight: true,
        hp: maxHp,
        maxHp,
        mp: maxMp,
        maxMp,
        weaponId: id === 1 ? this.save.weaponP1 : this.save.weaponP2,
        hatId,
        attackTimer: 0,
        attackDuration: 0.24,
        attackCooldown: 0,
        chargeTime: 0,
        comboStep: 0,
        comboResetTimer: 0,
        bagelEmpowered: false,
        orbitBagelTimer: 0,
        orbitBagelMeshes: [],
        hotdogFrenzy: 0,
        hotdogFrenzyTimer: 0,
        whirlwindTimer: 0,
        whirlwindTick: 0,
        brushCastCount: 0,
        flameSprayTick: 0,
        wasSprayingFlame: false,
        dashTimer: 0,
        dashCooldown: 0,
        dashVx: 0,
        dashVz: 0,
        afterimageTick: 0,
        footstepTick: 0,
        perfectDodgeWindow: 0,
        counterBuffTimer: 0,
        invulnTimer: 0,
        downedTimer: 0,
        reviveProgress: 0,
        buffTimer: 0,
        kbX: 0,
        kbZ: 0,
        posY: 0,
        velY: 0,
        tumbleTimer: 0,
        tumbleAngle: 0,
        tumbleSpin: 0,
        bouncesLeft: 0,
        tumbleDustTick: 0,
        slowTimer: 0,
        movingFlag: false,
        walkTime: 0,
        hurtExprTimer: 0,
        happyExprTimer: 0,
        thrownHideTimer: 0,
        rig,
        rescueRing,
      };
      this.refreshPlayerVisuals(p);
      this.players.push(p);
    }
  }

  private refreshPlayerVisuals(p: PlayerHD): void {
    equipJellycatGear(p.rig, p.weaponId, this.save.weaponLevels[p.weaponId] ?? 1, p.hatId);
    const prevMax = p.maxHp;
    p.maxHp = getPlayerMaxHp(this.save.level, HATS[p.hatId].hpBonus ?? 0);
    p.maxMp = getPlayerMaxMp(this.save.level);
    if (p.maxHp > prevMax) p.hp = Math.min(p.maxHp, p.hp + (p.maxHp - prevMax));
    else p.hp = Math.min(p.maxHp, p.hp);
  }

  private startGame(coop: boolean, showIntro: boolean): void {
    this.started = true;
    this.setCoop(coop);
    this.titleOverlay.classList.add('hidden');
    this.openModal('none');
    this.sound.startBgm();
    this.sound.playSubwayChime();
    this.performAutoSave(false);
    if (showIntro) this.triggerStationIntro(this.save.currentStationId);
  }

  private setCoop(enabled: boolean): void {
    this.coopActive = enabled;
    this.btnCoop.textContent = enabled ? '👥 本機雙人：開' : '👥 本機雙人：關';
    const p1 = this.players[0];
    const p2 = this.players[1];
    if (p2) {
      p2.active = enabled;
      p2.rig.root.visible = enabled;
      if (enabled && p1) {
        p2.x = clamp(p1.x + 2.0, -28, 28);
        p2.z = p1.z;
        p2.hp = p2.maxHp;
        p2.mp = p2.maxMp;
        p2.downedTimer = 0;
        p2.rescueRing.visible = false;
        this.spawnBurst(p2.x, 1.0, p2.z, 0x38bdf8, 12);
        this.spawnPopup(p2.x, 2.3, p2.z, '小藍 2P 加入！雙人繞背破盾！', '#7dd3fc');
      }
    }
    this.syncHud();
  }

  private getStickerCount(): number {
    return STICKER_IDS.filter((id) => this.save.earnedBadges.includes(id)).length;
  }

  private canFightFinalStation(): boolean {
    return this.getStickerCount() >= (STATIONS.battery_park.minStickersRequired ?? 4);
  }

  private showToast(msg: string): void {
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    window.clearTimeout((this.toastEl as unknown as { _t?: number })._t);
    (this.toastEl as unknown as { _t?: number })._t = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 2400);
  }

  private performAutoSave(notify = true): void {
    if (this.players[0]) {
      this.save.weaponP1 = this.players[0].weaponId;
      this.save.hatP1 = this.players[0].hatId;
    }
    if (this.players[1]) {
      this.save.weaponP2 = this.players[1].weaponId;
      this.save.hatP2 = this.players[1].hatId;
    }
    saveSlot(this.activeSlot, this.save);
    if (notify) this.showToast(`💾 已自動存檔（欄位 ${this.activeSlot + 1}）`);
  }

  private exportSaveJson(): void {
    this.performAutoSave(false);
    const blob = new Blob([JSON.stringify(this.save, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nyc-pigeon-plush-slot${this.activeSlot + 1}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast('📤 已匯出存檔檔案 (.json)');
  }

  // ============================================================
  // STATION LOADING
  // ============================================================
  private clearRuntimeEntities(): void {
    for (const e of this.enemies) {
      this.entityRoot.remove(e.rig.root);
      if (e.telegraphRing) this.fxRoot.remove(e.telegraphRing);
    }
    for (const pr of this.projectiles) this.fxRoot.remove(pr.mesh);
    for (const s of this.slashes) this.fxRoot.remove(s.mesh);
    for (const pk of this.pickups) this.entityRoot.remove(pk.mesh);
    for (const pt of this.particles) this.fxRoot.remove(pt.mesh);
    for (const hr of this.hazardRings) this.fxRoot.remove(hr.mesh);
    for (const gz of this.groundZones) this.fxRoot.remove(gz.mesh);
    for (const bm of this.beams) this.fxRoot.remove(bm.mesh);
    for (const gh of this.ghosts) this.fxRoot.remove(gh.mesh);
    for (const pop of this.popups) pop.el.remove();
    if (this.npcRig) this.entityRoot.remove(this.npcRig.root);
    if (this.chestRig) this.entityRoot.remove(this.chestRig.root);
    if (this.bonusChestRig) this.entityRoot.remove(this.bonusChestRig.root);

    this.enemies = [];
    this.projectiles = [];
    this.slashes = [];
    this.pickups = [];
    this.particles = [];
    this.hazardRings = [];
    this.groundZones = [];
    this.beams = [];
    this.ghosts = [];
    this.popups = [];
    this.npcRig = null;
    this.chestRig = null;
    this.chestData = null;
    this.bonusChestRig = null;
    this.bonusChestPos = null;
    this.coopChestSpawned = false;
    this.pad1SoloTimer = 0;
    this.pad1HintShown = false;
  }

  private loadStation(stationId: StationId, endless: boolean, showIntro: boolean): void {
    this.save.currentStationId = stationId;
    this.endlessMode = endless;
    if (endless && this.save.endlessFloor < 1) this.save.endlessFloor = 1;

    const st = STATIONS[stationId];
    this.clearRuntimeEntities();
    this.worldRoot.clear();

    this.scene.background = new THREE.Color(st.theme.skyBottom);
    this.scene.fog = new THREE.Fog(st.theme.fogColor, 30, 76);
    this.sunLight.color.setHex(st.theme.sunColor);
    this.sunLight.intensity = st.theme.sunIntensity;
    this.hemiLight.color.setHex(st.theme.ambientSky);
    this.hemiLight.groundColor.setHex(st.theme.ambientGround);

    const built = buildStationWorld(st, this.save.activatedSwitches, this.save.foundTokens);
    this.worldRoot.add(built.group);
    this.obstacles = built.obstacles;
    this.animatedWorld = built.animated;
    this.coopPads = built.coopPads;
    this.switches = built.switches;
    this.tokens = built.tokens;
    this.bossGateMesh = built.bossGateMesh;
    this.movingCars = built.movingCars;
    this.lasers = built.lasers;
    this.steamVents = built.steamVents;
    this.dustPoints = built.dust;

    const allSwDone = st.questSwitches.every((sw) => this.save.activatedSwitches.includes(sw.id));
    this.bossGateUnlocked = endless || allSwDone;
    this.bossEncounterStarted = false;
    this.bossDefeatedInVisit = false;
    if (this.bossGateMesh) this.bossGateMesh.visible = !this.bossGateUnlocked;

    for (const p of this.players) {
      const sp = p.id === 1 ? st.spawnP1 : st.spawnP2;
      p.x = sp.x;
      p.z = sp.z;
      p.facing = 0;
      p.hp = p.maxHp;
      p.mp = p.maxMp;
      p.chargeTime = 0;
      p.whirlwindTimer = 0;
      p.downedTimer = 0;
      p.reviveProgress = 0;
      p.rescueRing.visible = false;
      p.invulnTimer = 0.6;
      p.kbX = 0;
      p.kbZ = 0;
      p.posY = 0;
      p.velY = 0;
      p.tumbleTimer = 0;
      p.tumbleAngle = 0;
      p.tumbleSpin = 0;
      p.bouncesLeft = 0;
      p.slowTimer = 0;
      p.rig.bodyPivot.position.y = 0;
      p.rig.bodyPivot.rotation.z = 0;
      p.rig.root.position.set(p.x, 0, p.z);
    }

    this.npcRig = createJellycatNpcRig(st.npc.kind);
    this.npcRig.root.position.set(st.npc.x, 0, st.npc.z);
    this.entityRoot.add(this.npcRig.root);

    if (st.chest && !endless) {
      const opened = this.save.openedChests.includes(st.chest.id);
      this.chestData = { ...st.chest, opened };
      this.chestRig = createChestModel(false);
      this.chestRig.root.position.set(st.chest.x, 0, st.chest.z);
      if (opened) {
        this.chestRig.lidPivot.rotation.x = -Math.PI * 0.62;
        this.chestRig.glow.visible = false;
      }
      this.entityRoot.add(this.chestRig.root);
    }

    if (endless) {
      this.spawnEndlessFloor(this.save.endlessFloor);
    } else if (st.minStickersRequired && !this.canFightFinalStation()) {
      // Locked final fortress
    } else {
      for (const sp of st.patrolEnemies) {
        this.spawnEnemy(sp.type, sp.x, sp.z, Boolean(sp.elite), sp.shield ?? 0, st.recommendedLv);
      }
    }

    this.syncHud();
    this.renderSubwayModal();

    if (showIntro && !endless) this.triggerStationIntro(stationId);
  }

  private spawnEndlessFloor(floor: number): void {
    const pool: EnemyType[] = [
      'pizza_rat',
      'raccoon',
      'dumpling_imp',
      'mummy',
      'brooklyn_slime',
      'honk_gremlin',
      'bagel_crab',
      'subway_bat',
      'hotdog_hound',
      'pastry_puff',
      'clockwork_gear',
      'cloud_jelly',
    ];
    const bosses: EnemyType[] = [
      'boss_mozzarella',
      'boss_trashpanda',
      'boss_wok',
      'boss_pharaoh',
      'boss_king_slime',
      'boss_cabbot',
      'boss_cupcake',
      'boss_clock_owl',
      'boss_sky_bear',
      'king_rat',
    ];
    const scaleLv = 5 + floor * 2;
    if (floor % 2 === 0) {
      const bt = bosses[(Math.floor(floor / 2) - 1) % bosses.length];
      this.spawnEnemy(bt, -10, -8, false, 4 + Math.floor(floor / 2), scaleLv);
      this.spawnEnemy(pool[floor % pool.length], -16, -6, true, 3, scaleLv);
    } else {
      for (let i = 0; i < Math.min(8, 4 + floor); i++) {
        const ang = (i / 6) * Math.PI * 2;
        this.spawnEnemy(
          pool[(floor + i) % pool.length],
          -14 + Math.cos(ang) * 7,
          -9 + Math.sin(ang) * 5,
          i === 0,
          i < 2 ? 3 : 0,
          scaleLv
        );
      }
    }
  }

  private triggerStationIntro(stationId: StationId): void {
    const st = STATIONS[stationId];
    if (st.minStickersRequired && !this.canFightFinalStation()) {
      this.openDialog(st.npc.name, st.npc.dialogLocked ?? st.npc.dialogIntro);
      return;
    }
    if (!this.save.visitedStations.includes(stationId)) {
      this.save.visitedStations.push(stationId);
      this.openDialog(st.npc.name, st.npc.dialogIntro);
      this.performAutoSave(false);
    }
  }

  private spawnEnemy(
    type: EnemyType,
    x: number,
    z: number,
    elite = false,
    shield = 0,
    stationLv = 1
  ): void {
    const isBoss = isBossType(type);
    const hardMult = this.save.hardMode ? 1.85 : 1.0;
    const coopMult = this.coopActive ? 1.35 : 1.0;
    const lvMult = 1 + (stationLv - 1) * 0.16;
    const eliteMult = elite && !isBoss ? 1.8 : 1.0;

    const baseStats: Record<
      EnemyType,
      { name: string; hp: number; speed: number; radius: number; exp: number; coins: number }
    > = {
      pizza_rat: { name: '搶披薩大老鼠', hp: 10, speed: 3.3, radius: 0.72, exp: 14, coins: 10 },
      seagull: { name: '街頭壞海鷗', hp: 9, speed: 4.1, radius: 0.7, exp: 15, coins: 11 },
      squirrel: { name: '暴躁松鼠', hp: 11, speed: 4.4, radius: 0.65, exp: 16, coins: 12 },
      raccoon: { name: '鐵盾浣熊', hp: 15, speed: 3.0, radius: 0.78, exp: 22, coins: 15 },
      dumpling_imp: { name: '偷包子小妖', hp: 16, speed: 3.6, radius: 0.74, exp: 24, coins: 16 },
      mummy: { name: '木乃伊護衛', hp: 20, speed: 3.0, radius: 0.76, exp: 28, coins: 18 },
      brooklyn_slime: { name: '布魯克林史萊姆', hp: 18, speed: 3.8, radius: 0.75, exp: 30, coins: 20 },
      mascot: { name: '山寨布偶騙子', hp: 22, speed: 3.2, radius: 0.8, exp: 32, coins: 22 },
      honk_gremlin: { name: '喇叭小惡霸', hp: 18, speed: 3.4, radius: 0.74, exp: 30, coins: 20 },
      bagel_crab: { name: '貝果寄居蟹', hp: 20, speed: 3.7, radius: 0.76, exp: 26, coins: 18 },
      subway_bat: { name: '地鐵大耳蝠', hp: 15, speed: 4.5, radius: 0.72, exp: 24, coins: 17 },
      hotdog_hound: { name: '暴衝熱狗臘腸犬', hp: 22, speed: 3.8, radius: 0.78, exp: 28, coins: 19 },
      pastry_puff: { name: '草莓泡芙炸彈怪', hp: 19, speed: 3.5, radius: 0.76, exp: 30, coins: 21 },
      clockwork_gear: { name: '彈珠發條齒輪怪', hp: 24, speed: 3.9, radius: 0.76, exp: 34, coins: 24 },
      cloud_jelly: { name: '雲端閃電水母', hp: 22, speed: 3.3, radius: 0.76, exp: 36, coins: 26 },
      boss_mozzarella: { name: '披薩教父・莫札瑞拉鼠', hp: 66, speed: 3.4, radius: 1.35, exp: 130, coins: 90 },
      boss_trashpanda: { name: '橡果大將軍・巨無霸浣熊', hp: 82, speed: 3.3, radius: 1.4, exp: 160, coins: 115 },
      boss_wok: { name: '功夫蒸籠王・鐵鍋大妖', hp: 95, speed: 3.5, radius: 1.38, exp: 190, coins: 135 },
      boss_pharaoh: { name: '黃金法老王木乃伊', hp: 112, speed: 3.2, radius: 1.4, exp: 220, coins: 160 },
      boss_king_slime: { name: '布魯克林王者史萊姆', hp: 128, speed: 3.6, radius: 1.5, exp: 260, coins: 190 },
      boss_cabbot: { name: '百老匯巨星機甲小黃', hp: 145, speed: 3.5, radius: 1.45, exp: 300, coins: 220 },
      boss_cupcake: { name: '蘇活奶油杯子蛋糕王', hp: 162, speed: 3.5, radius: 1.48, exp: 340, coins: 250 },
      boss_clock_owl: { name: '發條大鐘貓頭鷹', hp: 180, speed: 3.8, radius: 1.48, exp: 390, coins: 280 },
      boss_sky_bear: { name: '帝國雲端毛絨大熊', hp: 205, speed: 3.6, radius: 1.55, exp: 440, coins: 320 },
      king_rat: { name: '下水道起司大帝', hp: 240, speed: 3.8, radius: 1.6, exp: 580, coins: 420 },
    };

    const s = baseStats[type];
    const finalHp = Math.round(s.hp * lvMult * eliteMult * hardMult * coopMult);
    const rig = createJellycatEnemyRig(type, elite);
    rig.root.position.set(x, 0, z);
    rig.shieldMesh.visible = shield > 0;
    this.entityRoot.add(rig.root);

    let telegraphRing: THREE.Mesh | undefined;
    if (isBoss || elite) {
      const r = isBoss ? 1.7 : 1.0;
      const geo = new THREE.RingGeometry(r, r + 0.45, 24);
      geo.rotateX(-Math.PI / 2);
      telegraphRing = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
      );
      telegraphRing.position.set(x, 0.08, z);
      telegraphRing.visible = false;
      this.fxRoot.add(telegraphRing);
    }

    this.enemies.push({
      id: this.nextId++,
      type,
      name: elite && !isBoss ? `★菁英 ${s.name}` : s.name,
      x,
      z,
      vx: 0,
      vz: 0,
      facing: 0,
      hp: finalHp,
      maxHp: finalHp,
      shield,
      maxShield: shield,
      stunTimer: 0,
      slowTimer: 0,
      burnStacks: 0,
      burnTimer: 0,
      burnTick: 0,
      speed: s.speed * (this.save.hardMode ? 1.15 : 1.0),
      damage: this.save.hardMode ? 2 : 1,
      radius: s.radius * (elite && !isBoss ? 1.18 : 1.0),
      expValue: Math.round(s.exp * (elite ? 1.8 : 1) * (this.save.hardMode ? 1.8 : 1)),
      coinValue: Math.round(s.coins * (elite ? 2.0 : 1) * (this.save.hardMode ? 2.0 : 1)),
      aiTimer: 1.0 + Math.random() * 1.0,
      state: 'chase',
      dashVx: 0,
      dashVz: 0,
      hitFlash: 0,
      kbX: 0,
      kbZ: 0,
      posY: 0,
      velY: 0,
      tumbleTimer: 0,
      tumbleAngle: 0,
      tumbleSpin: 0,
      bouncesLeft: 0,
      tumbleDustTick: 0,
      animTime: Math.random() * 10,
      isBoss,
      elite,
      phase2Triggered: false,
      phase3Triggered: false,
      resistHintCooldown: 0,
      rig,
      telegraphRing,
    });
  }

  // ============================================================
  // MODALS
  // ============================================================
  private toggleModal(target: 'map' | 'shop' | 'save' | 'net'): void {
    this.openModal(this.activeModal === target ? 'none' : target);
  }

  private openModal(target: 'none' | 'map' | 'shop' | 'save' | 'net'): void {
    if (this.transition.active) return;
    this.activeModal = target;
    this.subwayOverlay.classList.toggle('hidden', target !== 'map');
    this.shopOverlay.classList.toggle('hidden', target !== 'shop');
    this.saveOverlay.classList.toggle('hidden', target !== 'save');
    this.netOverlay.classList.toggle('hidden', target !== 'net');
    if (target === 'map') this.renderSubwayModal();
    if (target === 'shop') this.renderShopModal();
    if (target === 'save') this.renderSaveModal();
  }

  private handleNetStatus(status: string, connected: boolean, role: NetRole, code: string): void {
    this.netStatusBox.textContent = status;
    this.netRoomCodeEl.textContent = role === 'host' && code ? code : '----';
    this.btnNetCopy.disabled = !(role === 'host' && Boolean(code));
    this.btnNetDisconnect.classList.toggle('hidden', role === 'offline');
    if (role === 'host' && connected) {
      this.btnNet.textContent = `🌐 房主連線中 (${code})`;
    } else if (role === 'guest' && connected) {
      this.btnNet.textContent = `🌐 遠端2P (${code})`;
    } else if (role === 'host') {
      this.btnNet.textContent = `🌐 等人中 (${code})`;
    } else {
      this.btnNet.textContent = '🌐 遠端連線';
    }
  }

  private clearGuestVisualCaches(): void {
    for (const m of this.guestProjMeshes.values()) this.fxRoot.remove(m);
    this.guestProjMeshes.clear();
    for (const m of this.guestHazardMeshes) this.fxRoot.remove(m);
    this.guestHazardMeshes = [];
    for (const g of this.guestZoneMeshes) this.fxRoot.remove(g);
    this.guestZoneMeshes = [];
  }

  private broadcastHostSnapshot(): void {
    if (this.net.role !== 'host' || !this.net.connected) return;
    const toNetPlayer = (p: PlayerHD): NetPlayerState => ({
      id: p.id,
      active: p.active,
      x: Number(p.x.toFixed(2)),
      y: Number(p.posY.toFixed(2)),
      z: Number(p.z.toFixed(2)),
      facing: Number(p.facing.toFixed(2)),
      facingRight: p.facingRight,
      hp: p.hp,
      maxHp: p.maxHp,
      mp: Math.round(p.mp),
      maxMp: p.maxMp,
      weaponId: p.weaponId,
      weaponLv: this.save.weaponLevels[p.weaponId] ?? 1,
      hatId: p.hatId,
      moving: p.movingFlag,
      attackTimer: Number(p.attackTimer.toFixed(2)),
      attackDuration: p.attackDuration,
      comboStep: p.comboStep,
      chargeTime: Number(p.chargeTime.toFixed(2)),
      dashTimer: Number(p.dashTimer.toFixed(2)),
      whirlwindTimer: Number(p.whirlwindTimer.toFixed(2)),
      wasSprayingFlame: p.wasSprayingFlame,
      downedTimer: Number(p.downedTimer.toFixed(2)),
      hurtExprTimer: Number(p.hurtExprTimer.toFixed(2)),
      happyExprTimer: Number(p.happyExprTimer.toFixed(2)),
      thrownHideTimer: Number(p.thrownHideTimer.toFixed(2)),
      tumbleTimer: Number(p.tumbleTimer.toFixed(2)),
      tumbleAngle: Number(p.tumbleAngle.toFixed(2)),
      bagelEmpowered: p.bagelEmpowered,
      counterBuffTimer: Number(p.counterBuffTimer.toFixed(2)),
      invulnTimer: Number(p.invulnTimer.toFixed(2)),
    });

    const snap: HostSnapshotPacket = {
      type: 'snapshot',
      stationId: this.save.currentStationId,
      endlessMode: this.endlessMode,
      endlessFloor: this.save.endlessFloor,
      bossGateUnlocked: this.bossGateUnlocked,
      bossEncounterStarted: this.bossEncounterStarted,
      activatedSwitches: this.save.activatedSwitches,
      foundTokens: this.save.foundTokens,
      chestOpened: Boolean(this.chestData?.opened),
      bonusChest: this.bonusChestPos ? { ...this.bonusChestPos } : null,
      level: this.save.level,
      exp: this.save.exp,
      coins: this.save.coins,
      crystals: this.save.crystals,
      bondGauge: Math.round(this.bondGauge),
      earnedBadges: this.save.earnedBadges,
      unlockedWeapons: this.save.unlockedWeapons,
      weaponLevels: this.save.weaponLevels,
      snackCount: this.save.consumables.hotdog_snack ?? 0,
      players: [toNetPlayer(this.players[0]), toNetPlayer(this.players[1])],
      enemies: this.enemies.map((e): NetEnemyState => ({
        id: e.id,
        type: e.type,
        name: e.name,
        elite: e.elite,
        isBoss: e.isBoss,
        x: Number(e.x.toFixed(2)),
        y: Number(e.posY.toFixed(2)),
        z: Number(e.z.toFixed(2)),
        hp: e.hp,
        maxHp: e.maxHp,
        shield: e.shield,
        stunTimer: Number(e.stunTimer.toFixed(2)),
        slowTimer: Number(e.slowTimer.toFixed(2)),
        burnStacks: e.burnStacks,
        state: e.state,
        facingRight: e.rig.body.scale.x >= 0,
        hitFlash: Number(e.hitFlash.toFixed(2)),
        tumbleTimer: Number(e.tumbleTimer.toFixed(2)),
        tumbleAngle: Number(e.tumbleAngle.toFixed(2)),
      })),
      projectiles: this.projectiles.map((pr) => ({
        id: pr.id,
        owner: pr.owner,
        kind: pr.kind,
        x: Number(pr.x.toFixed(2)),
        y: Number(pr.mesh.position.y.toFixed(2)),
        z: Number(pr.z.toFixed(2)),
        radius: pr.radius,
        empowered: pr.empowered,
      })),
      carsX: this.movingCars.map((c) => Number(c.x.toFixed(2))),
      hazardRings: this.hazardRings.map((h) => ({
        x: Number(h.x.toFixed(2)),
        z: Number(h.z.toFixed(2)),
        radius: h.radius,
        ratio: Number((1 - h.timer / h.maxTimer).toFixed(2)),
      })),
      groundZones: this.groundZones.map((gz) => ({
        kind: gz.kind,
        x: Number(gz.x.toFixed(2)),
        z: Number(gz.z.toFixed(2)),
        radius: gz.radius,
      })),
      events: this.netEventsQueue.splice(0, 20),
    };
    this.net.sendHostSnapshot(snap);
  }

  private applyHostSnapshot(snap: HostSnapshotPacket): void {
    if (!this.started) {
      this.started = true;
      this.coopActive = true;
      this.titleOverlay.classList.add('hidden');
      this.openModal('none');
      this.sound.startBgm();
    }

    // Load station if Host moved to another NYC station!
    if (this.save.currentStationId !== snap.stationId || this.endlessMode !== snap.endlessMode) {
      this.save.activatedSwitches = [...snap.activatedSwitches];
      this.save.foundTokens = [...snap.foundTokens];
      this.clearGuestVisualCaches();
      this.loadStation(snap.stationId, snap.endlessMode, false);
      // Clear local enemies so Host snapshot owns enemies cleanly
      for (const e of this.enemies) {
        this.entityRoot.remove(e.rig.root);
        if (e.telegraphRing) this.fxRoot.remove(e.telegraphRing);
      }
      this.enemies = [];
    }

    this.save.level = snap.level;
    this.save.exp = snap.exp;
    this.save.coins = snap.coins;
    this.save.crystals = snap.crystals;
    this.save.earnedBadges = snap.earnedBadges;
    this.save.unlockedWeapons = snap.unlockedWeapons;
    this.save.weaponLevels = snap.weaponLevels;
    this.save.consumables.hotdog_snack = snap.snackCount;
    this.save.endlessFloor = snap.endlessFloor;
    this.save.activatedSwitches = snap.activatedSwitches;
    this.save.foundTokens = snap.foundTokens;
    this.bondGauge = snap.bondGauge;
    this.bossGateUnlocked = snap.bossGateUnlocked;
    this.bossEncounterStarted = snap.bossEncounterStarted;
    if (this.bossGateMesh) this.bossGateMesh.visible = !snap.bossGateUnlocked;

    // Sync switches & tokens
    for (const sw of this.switches) {
      sw.activated = snap.activatedSwitches.includes(sw.id);
      (sw.crystal.material as THREE.MeshPhongMaterial).color.setHex(sw.activated ? 0x4ade80 : 0xfde047);
      (sw.ring.material as THREE.MeshBasicMaterial).color.setHex(sw.activated ? 0x4ade80 : 0xfde047);
    }
    for (const tk of this.tokens) {
      tk.collected = snap.foundTokens.includes(tk.id);
      tk.mesh.visible = !tk.collected;
    }
    if (this.chestData && this.chestRig && snap.chestOpened && !this.chestData.opened) {
      this.chestData.opened = true;
      this.chestRig.lidPivot.rotation.x = -Math.PI * 0.62;
      this.chestRig.glow.visible = false;
    }

    // Sync Moving Cars
    for (let i = 0; i < this.movingCars.length && i < snap.carsX.length; i++) {
      this.movingCars[i].x = snap.carsX[i];
      this.movingCars[i].mesh.position.x = snap.carsX[i];
    }

    // Sync Players
    this.coopActive = true;
    for (let i = 0; i < 2; i++) {
      const p = this.players[i];
      const np = snap.players[i];
      if (!p || !np) continue;
      p.active = np.active;
      p.x = np.x;
      p.posY = np.y;
      p.z = np.z;
      p.facing = np.facing;
      p.facingRight = np.facingRight;
      p.hp = np.hp;
      p.maxHp = np.maxHp;
      p.mp = np.mp;
      p.maxMp = np.maxMp;
      p.movingFlag = np.moving;
      p.attackTimer = np.attackTimer;
      p.attackDuration = np.attackDuration;
      p.comboStep = np.comboStep;
      p.chargeTime = np.chargeTime;
      p.dashTimer = np.dashTimer;
      p.whirlwindTimer = np.whirlwindTimer;
      p.wasSprayingFlame = np.wasSprayingFlame;
      p.downedTimer = np.downedTimer;
      p.hurtExprTimer = np.hurtExprTimer;
      p.happyExprTimer = np.happyExprTimer;
      p.thrownHideTimer = np.thrownHideTimer;
      p.tumbleTimer = np.tumbleTimer;
      p.tumbleAngle = np.tumbleAngle;
      p.bagelEmpowered = np.bagelEmpowered;
      p.counterBuffTimer = np.counterBuffTimer;
      p.invulnTimer = np.invulnTimer;

      if (p.weaponId !== np.weaponId || p.hatId !== np.hatId || p.rig.currentWeaponLv !== np.weaponLv) {
        p.weaponId = np.weaponId;
        p.hatId = np.hatId;
        equipJellycatGear(p.rig, np.weaponId, np.weaponLv, np.hatId);
      }
      p.rig.root.position.set(p.x, 0, p.z);
      p.rig.root.visible = p.active && !(p.invulnTimer > 0 && Math.floor(this.worldTime * 20) % 2 === 0);
      p.rig.bodyPivot.position.y = p.posY;
      p.rig.bodyPivot.rotation.z = p.tumbleTimer > 0 ? p.tumbleAngle : p.downedTimer > 0 ? Math.PI / 2 : 0;
    }

    // Sync Enemies by ID!
    const seenIds = new Set<number>();
    for (const ne of snap.enemies) {
      seenIds.add(ne.id);
      let e = this.enemies.find((x) => x.id === ne.id);
      if (!e) {
        const rig = createJellycatEnemyRig(ne.type, ne.elite);
        rig.root.position.set(ne.x, 0, ne.z);
        this.entityRoot.add(rig.root);
        e = {
          id: ne.id,
          type: ne.type,
          name: ne.name,
          x: ne.x,
          z: ne.z,
          vx: 0,
          vz: 0,
          facing: 0,
          hp: ne.hp,
          maxHp: ne.maxHp,
          shield: ne.shield,
          maxShield: ne.shield,
          stunTimer: ne.stunTimer,
          slowTimer: ne.slowTimer,
          burnStacks: ne.burnStacks,
          burnTimer: ne.burnStacks > 0 ? 1 : 0,
          burnTick: 0,
          speed: 0,
          damage: 1,
          radius: ne.isBoss ? 1.45 : 0.75,
          expValue: 0,
          coinValue: 0,
          aiTimer: 0,
          state: ne.state as EnemyHD['state'],
          dashVx: 0,
          dashVz: 0,
          hitFlash: ne.hitFlash,
          kbX: 0,
          kbZ: 0,
          posY: ne.y,
          velY: 0,
          tumbleTimer: ne.tumbleTimer,
          tumbleAngle: ne.tumbleAngle,
          tumbleSpin: 0,
          bouncesLeft: 0,
          tumbleDustTick: 0,
          animTime: 0,
          isBoss: ne.isBoss,
          elite: ne.elite,
          phase2Triggered: false,
          phase3Triggered: false,
          resistHintCooldown: 0,
          rig,
        };
        this.enemies.push(e);
      }
      e.x = ne.x;
      e.posY = ne.y;
      e.z = ne.z;
      e.hp = ne.hp;
      e.maxHp = ne.maxHp;
      e.shield = ne.shield;
      e.stunTimer = ne.stunTimer;
      e.slowTimer = ne.slowTimer;
      e.burnStacks = ne.burnStacks;
      e.state = ne.state as EnemyHD['state'];
      e.hitFlash = ne.hitFlash;
      e.tumbleTimer = ne.tumbleTimer;
      e.tumbleAngle = ne.tumbleAngle;
      e.rig.root.position.set(ne.x, 0, ne.z);
      e.rig.body.position.y = ne.y;
      e.rig.body.rotation.z = ne.tumbleTimer > 0 ? ne.tumbleAngle : 0;
      e.rig.shieldMesh.visible = ne.shield > 0;
      e.rig.stunHalo.visible = ne.stunTimer > 0;
      e.rig.burnFlame.visible = ne.burnStacks > 0;
      e.rig.torsoMat.emissive.setHex(ne.hitFlash > 0 ? 0xffffff : ne.slowTimer > 0 ? 0x38bdf8 : 0x000000);
      e.rig.torsoMat.emissiveIntensity = ne.hitFlash > 0 ? 0.65 : ne.slowTimer > 0 ? 0.25 : 0;
      updateJellycatEnemyMotion(
        e.rig,
        this.worldTime + e.id,
        ne.state !== 'windup',
        ne.facingRight,
        ne.stunTimer > 0,
        ne.state === 'windup',
        ne.type.includes('slime') || ne.type === 'boss_cupcake'
      );
    }
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (!seenIds.has(this.enemies[i].id)) {
        this.entityRoot.remove(this.enemies[i].rig.root);
        this.enemies.splice(i, 1);
      }
    }

    // Sync Projectiles visually
    const seenProj = new Set<number>();
    for (const np of snap.projectiles) {
      seenProj.add(np.id);
      let m = this.guestProjMeshes.get(np.id);
      if (!m) {
        const col =
          np.owner === 'enemy'
            ? np.kind === 'frosting_bomb'
              ? 0xf472b6
              : np.kind === 'pizza_boomer'
              ? 0xfacc15
              : 0xfb7185
            : np.kind === 'flame_jet'
            ? 0x34d399
            : np.kind === 'paint_orb' || np.kind === 'star'
            ? 0xc084fc
            : 0xfde047;
        m = new THREE.Mesh(
          np.kind === 'bagel' ? new THREE.TorusGeometry(0.45, 0.16, 8, 16) : new THREE.SphereGeometry(Math.max(0.32, np.radius * 0.55), 8, 8),
          toonMat(col, col, 0.4)
        );
        if (np.kind === 'bagel') m.rotation.x = Math.PI / 2;
        this.fxRoot.add(m);
        this.guestProjMeshes.set(np.id, m);
      }
      m.position.set(np.x, np.y, np.z);
      m.rotation.y += 0.35;
    }
    for (const [id, m] of this.guestProjMeshes.entries()) {
      if (!seenProj.has(id)) {
        this.fxRoot.remove(m);
        this.guestProjMeshes.delete(id);
      }
    }

    // Sync Hazard Rings
    for (const m of this.guestHazardMeshes) this.fxRoot.remove(m);
    this.guestHazardMeshes = [];
    for (const hr of snap.hazardRings) {
      const geo = new THREE.RingGeometry(0.2, hr.radius, 20);
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      m.position.set(hr.x, 0.08, hr.z);
      m.scale.setScalar(0.4 + hr.ratio * 0.65);
      this.fxRoot.add(m);
      this.guestHazardMeshes.push(m);
    }

    // Sync Ground Zones
    for (const g of this.guestZoneMeshes) this.fxRoot.remove(g);
    this.guestZoneMeshes = [];
    for (const gz of snap.groundZones) {
      const g = new THREE.Group();
      g.position.set(gz.x, 0.08, gz.z);
      const col =
        gz.kind === 'mustard' ? 0xfacc15 : gz.kind === 'frosting' ? 0xf472b6 : gz.kind === 'glyph' ? 0xc084fc : 0xfef3c7;
      const fillGeo = new THREE.CircleGeometry(gz.radius, 20);
      fillGeo.rotateX(-Math.PI / 2);
      const fill = new THREE.Mesh(
        fillGeo,
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false })
      );
      g.add(fill);
      this.fxRoot.add(g);
      this.guestZoneMeshes.push(g);
    }

    // Replay transient Host FX Events!
    for (const ev of snap.events) {
      if (ev.kind === 'popup' && ev.text) {
        this.spawnPopup(ev.x ?? 0, ev.y ?? 2.2, ev.z ?? 0, ev.text, String(ev.color ?? '#fde047'), true);
      } else if (ev.kind === 'burst') {
        this.spawnBurst(ev.x ?? 0, ev.y ?? 1.0, ev.z ?? 0, Number(ev.color ?? 0xfde047), ev.count ?? 10, true);
      } else if (ev.kind === 'sound') {
        if (ev.sound === 'hit') this.sound.playHit();
        else if (ev.sound === 'hurt') this.sound.playPlayerHurt();
        else if (ev.sound === 'chest') this.sound.playChestFanfare();
        else if (ev.sound === 'badge') this.sound.playBadgeFanfare();
      }
    }

    this.syncHud();
    this.renderWeaponBar();
  }

  private startTravel(stationId: StationId, endless = false): void {
    this.openModal('none');
    const target = STATIONS[stationId];
    this.sound.playSubwayChime();
    this.subwayTransitionText.textContent = endless
      ? `🚇 進入無盡地鐵深淵・第 ${Math.max(1, this.save.endlessFloor || 1)} 層`
      : `🚇 搭乘 ${target.lineCode} 線前往：${target.zhName}`;
    this.subwayTransitionEl.classList.remove('hidden');
    this.transition = {
      active: true,
      timer: 0,
      duration: 0.85,
      target: stationId,
      endless,
      swapped: false,
    };
  }

  private renderSubwayModal(): void {
    this.btnHardMode.textContent = this.save.hardMode ? '🔥 困難模式：開 (2x 獎勵)' : '🔥 困難模式：關';
    this.stationsGridEl.innerHTML = '';
    const stickerCount = this.getStickerCount();

    for (const stId of STATION_ORDER) {
      const st = STATIONS[stId];
      const badge = BADGES[st.badgeId];
      const swDone = st.questSwitches.filter((sw) => this.save.activatedSwitches.includes(sw.id)).length;
      const tokDone = st.hiddenTokens.filter((tk) => this.save.foundTokens.includes(tk.id)).length;
      const cleared = this.save.clearedStations.includes(stId);
      const isCurrent = stId === this.save.currentStationId && !this.endlessMode;
      const isLockedBoss = Boolean(st.minStickersRequired && !this.canFightFinalStation());

      const btn = document.createElement('button');
      btn.className = `station-card${isCurrent ? ' current' : ''}`;

      let statusHtml = `<span class="station-status">機關 ${swDone}/3｜代幣 ${tokDone}/3</span>`;
      if (cleared) statusHtml = `<span class="station-status done">✓ 已制霸 ${badge.emoji}｜代幣 ${tokDone}/3</span>`;
      else if (isLockedBoss) statusHtml = `<span class="station-status">🔒 貼紙 ${stickerCount}/${st.minStickersRequired}</span>`;

      btn.innerHTML = `
        <div class="station-card-top">
          <div class="station-card-left">
            <span class="mta-bullet ${st.mtaClass}">${st.lineCode}</span>
            <div>
              <div class="station-name">${st.zhName} <small style="color:#b45309">Lv.${st.recommendedLv}</small></div>
              <div class="station-en">弱點武器：${st.weaknessHint}</div>
            </div>
          </div>
          ${statusHtml}
        </div>
        <div class="station-sub">${st.subtitle}</div>
      `;
      btn.addEventListener('click', () => this.startTravel(stId, false));
      this.stationsGridEl.appendChild(btn);
    }

    this.badgeSlotsEl.innerHTML = BADGE_ORDER.map((bId) => {
      const b = BADGES[bId];
      const earned = this.save.earnedBadges.includes(bId);
      return `<div class="badge-pill ${earned ? 'earned' : 'locked'}"><span>${b.emoji}</span><span>${b.name}</span></div>`;
    }).join('');
  }

  private renderShopModal(): void {
    const headerStats = `
      <div class="shop-wallet">
        <span>🪙 貝果金幣：<b>${this.save.coins}</b></span>
        <span>💎 強化水晶：<b>${this.save.crystals}</b></span>
        <span>⭐ 隊伍等級：<b>Lv.${this.save.level}</b></span>
      </div>
    `;

    if (this.shopTab === 'forge') {
      const itemsHtml = WEAPON_ORDER.map((wId) => {
        const w = WEAPONS[wId];
        const unlocked = this.save.unlockedWeapons.includes(wId);
        const lv = this.save.weaponLevels[wId] ?? 1;
        const cost = getUpgradeCost(lv);
        const dmgNow = getWeaponDamage(w.baseDamage, lv, this.save.level);
        const dmgNext = getWeaponDamage(w.baseDamage, lv + 1, this.save.level);
        const canAfford = unlocked && lv < 5 && this.save.coins >= cost.coins && this.save.crystals >= cost.crystals;
        return `
          <div class="shop-card">
            <div class="shop-card-head">
              <span class="shop-emoji">${unlocked ? w.emoji : '🔒'}</span>
              <div>
                <div class="shop-title">${unlocked ? w.name : '未解鎖武器（探索各站東北寶箱）'} ${unlocked ? `<span class="lv-tag">+${lv}</span>` : ''}</div>
                <div class="shop-desc">${unlocked ? `傷害 ${dmgNow}${lv < 5 ? ` → ${dmgNext}` : ' (MAX!)'}｜${w.description}` : '在各站探索尋找黃金寶箱！'}</div>
              </div>
            </div>
            <div class="shop-actions">
              ${
                !unlocked
                  ? '<button class="dq-btn dq-btn-sm" disabled>尚未取得</button>'
                  : lv >= 5
                  ? '<button class="dq-btn dq-btn-sm" disabled>✨ 已達最高 +5</button>'
                  : `<button class="dq-btn dq-btn-sm btn-upgrade-w" data-wid="${wId}" ${canAfford ? '' : 'disabled'}>🔨 強化 (🪙${cost.coins} 💎${cost.crystals})</button>`
              }
            </div>
          </div>
        `;
      }).join('');
      this.shopContentEl.innerHTML = headerStats + `<div class="shop-grid">${itemsHtml}</div>`;
      this.shopContentEl.querySelectorAll<HTMLButtonElement>('.btn-upgrade-w').forEach((btn) => {
        btn.addEventListener('click', () => {
          const wId = btn.dataset.wid as WeaponId;
          const lv = this.save.weaponLevels[wId] ?? 1;
          const cost = getUpgradeCost(lv);
          if (lv >= 5 || this.save.coins < cost.coins || this.save.crystals < cost.crystals) return;
          this.save.coins -= cost.coins;
          this.save.crystals -= cost.crystals;
          this.save.weaponLevels[wId] = lv + 1;
          for (const p of this.players) this.refreshPlayerVisuals(p);
          this.sound.playChestFanfare();
          this.performAutoSave(true);
          this.renderShopModal();
          this.renderWeaponBar();
          this.syncHud();
        });
      });
    } else if (this.shopTab === 'hats') {
      const itemsHtml = HAT_ORDER.map((hId) => {
        const h = HATS[hId];
        const owned = this.save.ownedHats.includes(hId);
        const eq1 = this.save.hatP1 === hId;
        const eq2 = this.save.hatP2 === hId;
        const canBuy = !owned && this.save.coins >= h.price;
        return `
          <div class="shop-card">
            <div class="shop-card-head">
              <span class="shop-emoji">${h.emoji}</span>
              <div>
                <div class="shop-title">${h.name}</div>
                <div class="shop-desc">${h.bonusText}</div>
              </div>
            </div>
            <div class="shop-actions">
              ${
                !owned
                  ? `<button class="dq-btn dq-btn-sm btn-buy-hat" data-hid="${hId}" ${canBuy ? '' : 'disabled'}>購買 🪙${h.price}</button>`
                  : `
                    <button class="dq-btn dq-btn-sm btn-eq-hat" data-hid="${hId}" data-pid="1">${eq1 ? '✓ 1P 配戴中' : '給 1P 戴'}</button>
                    <button class="dq-btn dq-btn-sm btn-eq-hat" data-hid="${hId}" data-pid="2">${eq2 ? '✓ 2P 配戴中' : '給 2P 戴'}</button>
                  `
              }
            </div>
          </div>
        `;
      }).join('');
      this.shopContentEl.innerHTML = headerStats + `<div class="shop-grid">${itemsHtml}</div>`;
      this.shopContentEl.querySelectorAll<HTMLButtonElement>('.btn-buy-hat').forEach((btn) => {
        btn.addEventListener('click', () => {
          const hId = btn.dataset.hid as HatId;
          const h = HATS[hId];
          if (this.save.coins < h.price) return;
          this.save.coins -= h.price;
          this.save.ownedHats.push(hId);
          this.save.hatP1 = hId;
          if (this.players[0]) {
            this.players[0].hatId = hId;
            this.refreshPlayerVisuals(this.players[0]);
          }
          this.sound.playChestFanfare();
          this.performAutoSave(true);
          this.renderShopModal();
          this.syncHud();
        });
      });
      this.shopContentEl.querySelectorAll<HTMLButtonElement>('.btn-eq-hat').forEach((btn) => {
        btn.addEventListener('click', () => {
          const hId = btn.dataset.hid as HatId;
          const pid = Number(btn.dataset.pid) as 1 | 2;
          if (pid === 1) this.save.hatP1 = hId;
          else this.save.hatP2 = hId;
          const pl = this.players[pid - 1];
          if (pl) {
            pl.hatId = hId;
            this.refreshPlayerVisuals(pl);
          }
          this.sound.playPickup();
          this.performAutoSave(false);
          this.renderShopModal();
          this.syncHud();
        });
      });
    } else {
      const itemsHtml = CONSUMABLE_ORDER.map((cId) => {
        const c = CONSUMABLES[cId];
        const qty = this.save.consumables[cId] ?? 0;
        const canBuy = this.save.coins >= c.price;
        return `
          <div class="shop-card">
            <div class="shop-card-head">
              <span class="shop-emoji">${c.emoji}</span>
              <div>
                <div class="shop-title">${c.name} <span class="lv-tag">持有 ${qty}</span></div>
                <div class="shop-desc">${c.description}</div>
              </div>
            </div>
            <div class="shop-actions">
              <button class="dq-btn dq-btn-sm btn-buy-snack" data-cid="${cId}" ${canBuy ? '' : 'disabled'}>購買 🪙${c.price}</button>
              ${qty > 0 ? `<button class="dq-btn dq-btn-sm btn-use-snack" data-cid="${cId}">立刻使用</button>` : ''}
            </div>
          </div>
        `;
      }).join('');
      this.shopContentEl.innerHTML = headerStats + `<div class="shop-grid">${itemsHtml}</div>`;
      this.shopContentEl.querySelectorAll<HTMLButtonElement>('.btn-buy-snack').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cId = btn.dataset.cid as ConsumableId;
          if (this.save.coins < CONSUMABLES[cId].price) return;
          this.save.coins -= CONSUMABLES[cId].price;
          this.save.consumables[cId] = (this.save.consumables[cId] ?? 0) + 1;
          this.sound.playPickup();
          this.performAutoSave(false);
          this.renderShopModal();
          this.syncHud();
        });
      });
      this.shopContentEl.querySelectorAll<HTMLButtonElement>('.btn-use-snack').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.useConsumable(btn.dataset.cid as ConsumableId, this.players[0]);
          this.renderShopModal();
        });
      });
    }
  }

  private renderSaveModal(): void {
    const slots = listAllSlots();
    this.saveSlotsEl.innerHTML = slots
      .map((slot, idx) => {
        const isCurrent = idx === this.activeSlot;
        if (!slot) {
          return `
            <div class="save-slot-card${isCurrent ? ' active' : ''}">
              <div>
                <div class="save-slot-title">📖 絨毛日記 ${idx + 1} ${isCurrent ? '<span class="lv-tag">目前使用中</span>' : ''}</div>
                <div class="save-slot-meta">（空白存檔欄位）</div>
              </div>
              <div class="save-slot-actions">
                ${this.started ? `<button class="dq-btn dq-btn-sm btn-save-slot" data-slot="${idx}">💾 存入此欄</button>` : ''}
              </div>
            </div>
          `;
        }
        const st = STATIONS[slot.currentStationId];
        const dateStr = new Date(slot.savedAt).toLocaleString('zh-TW', {
          month: 'numeric',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
        return `
          <div class="save-slot-card${isCurrent ? ' active' : ''}">
            <div>
              <div class="save-slot-title">📖 絨毛日記 ${idx + 1} — Lv.${slot.level} ${isCurrent ? '<span class="lv-tag">使用中</span>' : ''}</div>
              <div class="save-slot-meta">
                📍 ${st.zhName} ｜ 🎒 ${slot.earnedBadges.length}/10 貼紙 ｜ ✦ ${slot.foundTokens.length}/30 代幣 ｜ ⏱️ ${formatPlayTime(slot.playSeconds)}
              </div>
              <div class="save-slot-date">上次存檔：${dateStr}</div>
            </div>
            <div class="save-slot-actions">
              ${this.started ? `<button class="dq-btn dq-btn-sm btn-save-slot" data-slot="${idx}">💾 覆蓋存檔</button>` : ''}
              <button class="dq-btn dq-btn-sm dq-btn-primary btn-load-slot" data-slot="${idx}">▶ 讀取</button>
              <button class="dq-btn dq-btn-sm btn-del-slot" data-slot="${idx}">🗑️</button>
            </div>
          </div>
        `;
      })
      .join('');

    this.saveSlotsEl.querySelectorAll<HTMLButtonElement>('.btn-save-slot').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeSlot = Number(btn.dataset.slot);
        setActiveSlot(this.activeSlot);
        this.performAutoSave(true);
        this.renderSaveModal();
      });
    });

    this.saveSlotsEl.querySelectorAll<HTMLButtonElement>('.btn-load-slot').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.slot);
        const loaded = loadSlot(idx);
        if (!loaded) return;
        this.activeSlot = idx;
        setActiveSlot(idx);
        this.save = loaded;
        this.initPlayersFromSave();
        this.loadStation(this.save.currentStationId, false, false);
        this.started = true;
        this.titleOverlay.classList.add('hidden');
        this.openModal('none');
        this.sound.startBgm();
        this.sound.playSubwayChime();
        this.renderWeaponBar();
        this.syncHud();
        this.showToast(`📖 已讀取絨毛日記 ${idx + 1}！`);
      });
    });

    this.saveSlotsEl.querySelectorAll<HTMLButtonElement>('.btn-del-slot').forEach((btn) => {
      btn.addEventListener('click', () => {
        deleteSlot(Number(btn.dataset.slot));
        this.renderSaveModal();
        this.refreshTitleContinueButton();
      });
    });
  }

  private renderWeaponBar(): void {
    this.weaponBarEl.innerHTML = '';
    const p1 = this.players[0];
    WEAPON_ORDER.forEach((wId, idx) => {
      const w = WEAPONS[wId];
      const unlocked = this.save.unlockedWeapons.includes(wId);
      const lv = this.save.weaponLevels[wId] ?? 1;
      const active = p1 && p1.weaponId === wId;
      const btn = document.createElement('button');
      btn.className = `weapon-slot${active ? ' active' : ''}${unlocked ? '' : ' locked'}`;
      btn.title = unlocked ? w.description : '探索各站東北寶箱解鎖！';
      btn.innerHTML = `<span>${idx + 1}.</span><span>${unlocked ? w.emoji : '🔒'}</span><span>${unlocked ? `${w.name}${lv > 1 ? `+${lv}` : ''}` : '???'}</span>`;
      if (unlocked) {
        btn.addEventListener('click', () => {
          if (p1) {
            p1.weaponId = wId;
            this.save.weaponP1 = wId;
            this.refreshPlayerVisuals(p1);
            this.renderWeaponBar();
            this.spawnPopup(p1.x, 2.5, p1.z, `${w.emoji} ${w.name}`, '#fde047');
          }
        });
      }
      this.weaponBarEl.appendChild(btn);
    });
  }

  private getEnemyWeakWeapons(e: EnemyHD): { ids: WeaponId[]; label: string } {
    if (e.type === 'king_rat') {
      const ratio = e.hp / Math.max(1, e.maxHp);
      if (ratio > 0.66) return { ids: ['baguette', 'hotdog'], label: '🥖法棍 / 🌭熱狗（一階弱近戰）' };
      if (ratio > 0.33) return { ids: ['bagel', 'dumpling'], label: '🥯貝果 / 🥟小籠包（二階弱投擲）' };
      return { ids: ['paintbrush', 'torch'], label: '🎨畫筆 / 🔥火炬（三階弱魔導）' };
    }
    const st = STATIONS[this.save.currentStationId];
    const wId = st.weaknessWeapon;
    return { ids: [wId], label: `${WEAPONS[wId].emoji} ${WEAPONS[wId].name}` };
  }

  private syncHud(): void {
    const st = STATIONS[this.save.currentStationId];
    this.hudStationBullet.className = `mta-bullet ${st.mtaClass}`;
    this.hudStationBullet.textContent = st.lineCode;
    this.hudStationName.textContent = this.endlessMode
      ? `無盡深淵・第 ${this.save.endlessFloor} 層`
      : `${st.zhName} ｜ 弱點 ${WEAPONS[st.weaknessWeapon].emoji}`;

    const swDone = this.switches.filter((s) => s.activated).length;
    if (this.endlessMode) {
      this.hudQuestState.textContent = `深淵敵人剩餘：${this.enemies.length}`;
      this.hudQuestState.className = 'hud-quest';
    } else if (st.minStickersRequired && !this.canFightFinalStation()) {
      this.hudQuestState.textContent = `🔒 需 ${st.minStickersRequired} 枚貼紙（目前 ${this.getStickerCount()}）`;
      this.hudQuestState.className = 'hud-quest lock';
    } else if (this.save.clearedStations.includes(st.id)) {
      this.hudQuestState.textContent = `✓ 本站已制霸！`;
      this.hudQuestState.className = 'hud-quest done';
    } else if (!this.bossGateUnlocked) {
      this.hudQuestState.textContent = `⭐ ${st.questObjectiveName} (${swDone}/3)`;
      this.hudQuestState.className = 'hud-quest lock';
    } else if (!this.bossEncounterStarted) {
      this.hudQuestState.textContent = `🔓 大門已開！前往東南方巢穴挑戰大魔王！`;
      this.hudQuestState.className = 'hud-quest done';
    } else {
      this.hudQuestState.textContent = `⚔️ 站點大魔王決戰中！`;
      this.hudQuestState.className = 'hud-quest';
    }

    const nextExp = expForNextLevel(this.save.level);
    this.hudLevelText.textContent = `Lv.${this.save.level}`;
    this.hudExpFill.style.width = `${clamp((this.save.exp / nextExp) * 100, 0, 100)}%`;
    this.hudCoins.textContent = `${this.save.coins}`;
    this.hudCrystals.textContent = `${this.save.crystals}`;
    this.hudTokensCount.textContent = `${this.save.foundTokens.length}/30`;
    this.hudSnackCount.textContent = `${this.save.consumables.hotdog_snack ?? 0}`;

    const p1 = this.players[0];
    if (p1) {
      this.hudP1Hearts.textContent = '♥'.repeat(Math.min(12, p1.hp)) + '♡'.repeat(Math.max(0, Math.min(12, p1.maxHp) - p1.hp));
      this.hudP1MpFill.style.width = `${clamp((p1.mp / p1.maxMp) * 100, 0, 100)}%`;
    }
    const p2 = this.players[1];
    if (p2 && p2.active) {
      this.hudP2Wrap.classList.remove('hidden');
      this.hudP2Hearts.textContent = '♥'.repeat(Math.min(12, p2.hp)) + '♡'.repeat(Math.max(0, Math.min(12, p2.maxHp) - p2.hp));
      this.hudP2MpFill.style.width = `${clamp((p2.mp / p2.maxMp) * 100, 0, 100)}%`;
      this.hudBondWrap.classList.remove('hidden');
      this.hudBondFill.style.width = `${clamp(this.bondGauge, 0, 100)}%`;
      this.hudBondLabel.textContent =
        this.bondGauge >= 100 ? '⚡ 羈絆 MAX！按 C 合體大絕！' : `⚡ 雙人羈絆 ${Math.floor(this.bondGauge)}%`;
    } else {
      this.hudP2Wrap.classList.add('hidden');
      this.hudBondWrap.classList.add('hidden');
    }

    this.hudBadges.innerHTML = BADGE_ORDER.map((bId) => {
      const earned = this.save.earnedBadges.includes(bId);
      return `<span class="mini-badge${earned ? ' earned' : ''}" title="${BADGES[bId].name}">${BADGES[bId].emoji}</span>`;
    }).join('');

    const boss = this.enemies.find((e) => e.isBoss);
    if (boss) {
      const weak = this.getEnemyWeakWeapons(boss);
      this.bossBarWrap.classList.remove('hidden');
      this.bossNameEl.textContent = `👑 BOSS：${boss.name} (${boss.hp}/${boss.maxHp}) ｜ ⚡弱點：${weak.label}`;
      this.bossHpFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
      this.bossShieldEl.textContent =
        boss.stunTimer > 0
          ? '💫 破防暈眩中！全力輸出 2x 傷害！'
          : boss.shield > 0
          ? `🛡️ 結晶護盾：${'◆'.repeat(boss.shield)}（切換弱點武器或長按 Space 蓄力破盾！）`
          : '🔥 護盾已碎裂！';
    } else {
      this.bossBarWrap.classList.add('hidden');
    }
  }

  private openDialog(speaker: string, lines: string[], onComplete?: () => void): void {
    this.dialog = { active: true, speaker, lines, index: 0, charCount: 0, onComplete };
    this.dialogSpeakerEl.textContent = speaker;
    this.dialogTextEl.textContent = '';
    this.dialogBoxEl.classList.remove('hidden');
  }

  private advanceDialog(): void {
    if (!this.dialog.active) return;
    const line = this.dialog.lines[this.dialog.index] ?? '';
    if (this.dialog.charCount < line.length) {
      this.dialog.charCount = line.length;
      this.dialogTextEl.textContent = line;
      return;
    }
    this.dialog.index++;
    this.dialog.charCount = 0;
    if (this.dialog.index >= this.dialog.lines.length) {
      const cb = this.dialog.onComplete;
      this.dialog.active = false;
      this.dialog.onComplete = undefined;
      this.dialogBoxEl.classList.add('hidden');
      if (cb) cb();
    } else {
      this.sound.playDialogBlip();
    }
  }

  // ============================================================
  // MAIN LOOP
  // ============================================================
  private loop = (now: number): void => {
    const rawDt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;

    // Keep WebGL canvas aspect ratio crisp whenever mobile Safari address bar / orientation changes
    const cw = this.container.clientWidth;
    const ch = this.container.clientHeight;
    if (cw > 0 && ch > 0 && (cw !== this.lastStageW || ch !== this.lastStageH)) {
      this.onResize();
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      this.renderer.render(this.scene, this.camera);
      this.input.endFrame();
      requestAnimationFrame(this.loop);
      return;
    }

    let simDt = rawDt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      simDt = rawDt * 0.3;
      this.slowMoOverlayEl.classList.remove('hidden');
    } else {
      this.slowMoOverlayEl.classList.add('hidden');
    }

    this.update(simDt, rawDt);
    this.renderer.render(this.scene, this.camera);
    this.renderMinimap();
    this.input.endFrame();

    requestAnimationFrame(this.loop);
  };

  private update(dt: number, rawDt: number): void {
    this.worldTime += dt;
    this.animateWorldProps(dt);

    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);

    if (!this.started) {
      this.camera.position.set(-18 + Math.sin(this.worldTime * 0.25) * 4, 15.5, 1.5);
      this.camera.lookAt(-18, 1.0, -14);
      // Animate idle Jellycat breathing even on the title screen!
      for (const p of this.players) {
        if (p.active) {
          updateJellycatPigeon(p.rig, {
            time: this.worldTime + p.id,
            moving: false,
            speedRatio: 0,
            facingRight: p.facingRight,
            weaponId: p.weaponId,
            attackProgress: 0,
            comboStep: 0,
            charging: false,
            dashing: false,
            whirlwinding: false,
            sprayingFlame: false,
            weaponThrownOut: false,
            expression: 'idle',
            counterGlow: false,
            bagelEmpowered: false,
          });
        }
      }
      return;
    }

    this.save.playSeconds += rawDt;
    this.autoSaveTimer += rawDt;
    if (this.autoSaveTimer >= 45) {
      this.autoSaveTimer = 0;
      this.performAutoSave(false);
    }

    if (this.transition.active) {
      this.transition.timer += rawDt;
      if (!this.transition.swapped && this.transition.timer >= this.transition.duration * 0.5) {
        this.transition.swapped = true;
        this.loadStation(this.transition.target, this.transition.endless, false);
      }
      if (this.transition.timer >= this.transition.duration) {
        this.transition.active = false;
        this.subwayTransitionEl.classList.add('hidden');
        if (!this.transition.endless) this.triggerStationIntro(this.save.currentStationId);
      }
      return;
    }

    // REMOTE GUEST MODE: Send comfortable WASD+Space controls to Host & smoothly animate local 3D world!
    if (this.net.role === 'guest' && this.net.connected) {
      if (this.input.wasPressed('Escape') && this.activeModal !== 'none') {
        this.openModal('none');
      }
      if (this.activeModal === 'none') {
        const guestCtrl: PlayerControl = this.input.getPlayerInput(1, false);
        this.netSyncTimer += rawDt;
        const hasEdge =
          guestCtrl.attackPressed ||
          guestCtrl.attackReleased ||
          guestCtrl.dashPressed ||
          guestCtrl.skillPressed ||
          guestCtrl.interactPressed ||
          guestCtrl.cycleWeaponPressed ||
          guestCtrl.snackPressed ||
          guestCtrl.highFivePressed ||
          guestCtrl.coopUltPressed;
        if (hasEdge || this.netSyncTimer >= 0.033) {
          this.netSyncTimer = 0;
          this.net.sendGuestInput(guestCtrl);
        }
      }
      for (const p of this.players) {
        if (!p.active) continue;
        const attackProg = p.attackTimer > 0 ? 1 - p.attackTimer / Math.max(0.05, p.attackDuration) : 0;
        let expr: PigeonExpression = 'idle';
        if (p.hurtExprTimer > 0 || p.downedTimer > 0 || p.tumbleTimer > 0) expr = 'hurt';
        else if (p.happyExprTimer > 0) expr = 'happy';
        else if (p.attackTimer > 0 || p.chargeTime >= 0.25 || p.whirlwindTimer > 0 || p.wasSprayingFlame) expr = 'attack';
        updateJellycatPigeon(p.rig, {
          time: this.worldTime + p.id * 1.7,
          moving: p.movingFlag,
          speedRatio: p.movingFlag ? 1 : 0,
          facingRight: p.facingRight,
          weaponId: p.weaponId,
          attackProgress: attackProg,
          comboStep: p.comboStep,
          charging: p.chargeTime >= 0.22 && p.weaponId !== 'torch',
          dashing: p.dashTimer > 0,
          whirlwinding: p.whirlwindTimer > 0,
          sprayingFlame: p.wasSprayingFlame,
          weaponThrownOut: p.thrownHideTimer > 0,
          expression: expr,
          counterGlow: p.counterBuffTimer > 0,
          bagelEmpowered: p.bagelEmpowered && p.weaponId === 'bagel',
        });
      }
      this.updateParticles(rawDt);
      this.updatePopups(rawDt);
      this.updateCamera(rawDt);
      return;
    }

    if (this.input.wasPressed('Escape') && this.activeModal !== 'none') {
      this.openModal('none');
      return;
    }
    if (!this.dialog.active) {
      if (this.input.wasPressed('KeyM')) { this.toggleModal('map'); return; }
      if (this.input.wasPressed('KeyB')) { this.toggleModal('shop'); return; }
    }
    if (this.activeModal !== 'none') return;

    if (this.dialog.active) {
      const line = this.dialog.lines[this.dialog.index] ?? '';
      if (this.dialog.charCount < line.length) {
        const prev = Math.floor(this.dialog.charCount);
        this.dialog.charCount = Math.min(line.length, this.dialog.charCount + rawDt * 52);
        this.dialogTextEl.textContent = line.slice(0, Math.floor(this.dialog.charCount));
        if (Math.floor(this.dialog.charCount) > prev) {
          this.dialogBlipAccum++;
          if (this.dialogBlipAccum % 3 === 0) this.sound.playDialogBlip();
        }
      }
      if (this.input.wasPressed('Space') || this.input.wasPressed('KeyE') || this.input.wasPressed('Enter')) {
        this.advanceDialog();
      }
      this.updateCamera(rawDt);
      return;
    }

    const p1 = this.players[0];
    for (let i = 0; i < WEAPON_ORDER.length; i++) {
      if (this.input.wasPressed(`Digit${i + 1}`)) {
        const wId = WEAPON_ORDER[i];
        if (this.save.unlockedWeapons.includes(wId)) {
          p1.weaponId = wId;
          this.save.weaponP1 = wId;
          this.refreshPlayerVisuals(p1);
          this.renderWeaponBar();
          this.spawnPopup(p1.x, 2.5, p1.z, `${WEAPONS[wId].emoji} ${WEAPONS[wId].name}`, '#fde047');
        }
      }
    }

    this.updatePlayers(rawDt);
    this.updateExplorationAndHazards(dt);
    this.updateCoopSynergy(dt);
    this.updateSlashes(dt);
    this.updateProjectiles(dt);
    this.updateGroundZones(dt);
    this.updateBeamsAndGhosts(rawDt);
    this.updateEnemies(dt);
    this.updateHazardRings(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updatePopups(rawDt);
    this.updateInteractBubble();
    this.updateCamera(rawDt);

    if (this.net.role === 'host' && this.net.connected) {
      this.netSyncTimer += rawDt;
      if (this.netSyncTimer >= 0.05) {
        this.netSyncTimer = 0;
        this.broadcastHostSnapshot();
      }
    }
  }

  private animateWorldProps(dt: number): void {
    for (const item of this.animatedWorld) {
      if (item.kind === 'spin') item.obj.rotation.y += dt * item.speed;
      else if (item.kind === 'bob') {
        item.obj.position.y = item.baseY + Math.sin(this.worldTime * item.speed + item.phase) * 0.25;
        item.obj.rotation.y += dt * 1.4;
      } else if (item.kind === 'water') {
        item.obj.position.y = item.baseY + Math.sin(this.worldTime * item.speed) * 0.04;
      } else if (item.kind === 'flame') {
        const s = 0.92 + Math.sin(this.worldTime * item.speed) * 0.14;
        item.obj.scale.set(s, 1 + (1 - s), s);
      }
    }
    if (this.dustPoints) {
      this.dustPoints.rotation.y += dt * 0.015;
      this.dustPoints.position.y = Math.sin(this.worldTime * 0.8) * 0.3;
    }
    if (this.npcRig) {
      const b = Math.sin(this.worldTime * 3.4);
      this.npcRig.body.position.y = b * 0.05;
      this.npcRig.body.scale.set(1 + b * 0.03, 1 - b * 0.025, 1);
      this.npcRig.legL.rotation.z = Math.sin(this.worldTime * 2.2) * 0.1;
      this.npcRig.legR.rotation.z = -Math.sin(this.worldTime * 2.2) * 0.1;
    }
  }

  private updateCamera(dt: number): void {
    let cx = 0;
    let cz = 0;
    let count = 0;
    for (const p of this.players) {
      if (!p.active) continue;
      cx += p.x;
      cz += p.z;
      count++;
    }
    if (count > 0) { cx /= count; cz /= count; }

    let extraDist = 0;
    if (this.coopActive && this.players[0] && this.players[1]) {
      const dist = Math.hypot(this.players[0].x - this.players[1].x, this.players[0].z - this.players[1].z);
      extraDist = clamp((dist - 7) * 0.45, 0, 6.5);
    }

    const st = STATIONS[this.save.currentStationId];
    const targetX = clamp(cx, -st.worldHalfW + 8, st.worldHalfW - 8);
    const targetZ = clamp(cz, -st.worldHalfD + 5, st.worldHalfD - 4);

    let sx = 0;
    let sy = 0;
    if (this.shakeTimer > 0) {
      sx = (Math.random() - 0.5) * this.shakeAmp;
      sy = (Math.random() - 0.5) * this.shakeAmp;
    }

    const desired = new THREE.Vector3(targetX + sx, 14.5 + extraDist * 0.75 + sy, targetZ + 15.2 + extraDist);
    this.camera.position.lerp(desired, Math.min(1, dt * 6.5));
    this.camera.lookAt(targetX, 0.8, targetZ - 1.2);
    this.sunLight.position.set(targetX + 16, 28, targetZ + 16);
    this.sunLight.target.position.set(targetX, 0, targetZ);
  }

  // ============================================================
  // EXPLORATION & HAZARDS
  // ============================================================
  private updateExplorationAndHazards(dt: number): void {
    const st = STATIONS[this.save.currentStationId];

    for (const tk of this.tokens) {
      if (tk.collected) continue;
      for (const p of this.players) {
        if (!p.active || p.downedTimer > 0) continue;
        if (Math.hypot(p.x - tk.x, p.z - tk.z) < 1.6) {
          tk.collected = true;
          tk.mesh.visible = false;
          if (!this.save.foundTokens.includes(tk.id)) this.save.foundTokens.push(tk.id);
          this.save.coins += 65;
          this.save.crystals += 1;
          this.grantExp(50);
          this.sound.playChestFanfare();
          this.spawnBurst(tk.x, 1.0, tk.z, 0xfde047, 22);
          this.spawnPopup(tk.x, 2.5, tk.z, `✦ 找到隱藏紐約代幣！(${this.save.foundTokens.length}/30)`, '#fde047');
          this.performAutoSave(true);
          this.syncHud();
          break;
        }
      }
    }

    if (!this.endlessMode) {
      for (const sw of this.switches) {
        if (sw.activated) continue;
        for (const p of this.players) {
          if (!p.active || p.downedTimer > 0) continue;
          if (Math.hypot(p.x - sw.x, p.z - sw.z) < 1.9) {
            this.activateSwitch(sw);
            break;
          }
        }
      }
    }

    if (
      !this.endlessMode &&
      this.bossGateUnlocked &&
      !this.bossEncounterStarted &&
      !this.bossDefeatedInVisit &&
      !(st.minStickersRequired && !this.canFightFinalStation())
    ) {
      const bg = st.bossGate;
      const minX = bg.zoneMinX ?? 7;
      const maxX = bg.zoneMaxX ?? 30;
      const minZ = bg.zoneMinZ ?? 7;
      const maxZ = bg.zoneMaxZ ?? 22;
      const entered = this.players.some(
        (p) => p.active && p.downedTimer <= 0 && p.x >= minX && p.x <= maxX && p.z >= minZ && p.z <= maxZ
      );
      if (entered) {
        this.bossEncounterStarted = true;
        this.sound.playVictoryFanfare();
        this.triggerShake(0.3, 0.4);
        for (const sp of st.bossSquad) {
          this.spawnEnemy(sp.type, sp.x, sp.z, Boolean(sp.elite), sp.shield ?? 4, st.recommendedLv);
        }
        const bossName = this.enemies.find((e) => e.isBoss)?.name ?? '站點大魔王';
        this.spawnPopup(bg.triggerX, 3.6, bg.triggerZ, `👑 ${bossName} 現身！！`, '#fb7185');
        this.syncHud();
      }
    }

    for (const car of this.movingCars) {
      car.x += car.dir * car.speed * dt;
      if (car.dir === 1 && car.x > car.maxX) car.x = car.minX;
      if (car.dir === -1 && car.x < car.minX) car.x = car.maxX;
      car.mesh.position.set(car.x, 0, car.z);

      for (const p of this.players) {
        if (!p.active || p.downedTimer > 0) continue;
        if (Math.abs(p.x - car.x) < 1.9 && Math.abs(p.z - car.z) < 1.2) {
          if (p.perfectDodgeWindow > 0) this.triggerPerfectDodge(p);
          else if (p.invulnTimer <= 0) {
            // HUGE CAR LAUNCH + MULTI-BOUNCE GROUND ROLL PHYSICS!!
            this.damagePlayer(p, 2, car.dir * 24, p.z > car.z ? 10 : -10, 12.2, 1.25, 2);
            this.spawnPopup(p.x, 2.7, p.z, '🚕 砰！被紐約小黃撞飛翻滾！！', '#facc15');
          }
        }
      }
      for (const e of [...this.enemies]) {
        if (e.isBoss) continue;
        if (Math.abs(e.x - car.x) < 1.95 && Math.abs(e.z - car.z) < 1.25 && e.hitFlash <= 0) {
          e.velY = 10.8;
          e.tumbleTimer = 0.95;
          e.tumbleSpin = (car.dir >= 0 ? -1 : 1) * 16;
          e.bouncesLeft = 2;
          this.damageEnemy(e, 14, car.dir * 22, 8, 3, false);
          this.spawnPopup(e.x, 2.6, e.z, '🚕 敵人被小黃撞飛翻滾！！', '#fde047');
        }
      }
    }

    for (const l of this.lasers) {
      const cycle = (this.worldTime + l.phase) % l.period;
      l.active = cycle < l.period * 0.58;
      l.beam.visible = l.active;
      if (!l.active) continue;
      for (const p of this.players) {
        if (!p.active || p.downedTimer > 0) continue;
        const hit =
          l.axis === 'x'
            ? Math.abs(p.z - l.z) < 0.72 && Math.abs(p.x - l.x) < l.length / 2
            : Math.abs(p.x - l.x) < 0.72 && Math.abs(p.z - l.z) < l.length / 2;
        if (hit) {
          if (p.perfectDodgeWindow > 0) this.triggerPerfectDodge(p);
          else if (p.invulnTimer <= 0) {
            this.damagePlayer(p, 2, 0, p.z > l.z ? 12 : -12, 8.2, 0.65, 1);
            this.spawnPopup(p.x, 2.4, p.z, '🚨 被雷射彈飛！（按 Shift 衝刺穿過）', '#fb7185');
          }
        }
      }
    }

    for (const v of this.steamVents) {
      const cycle = (this.worldTime + v.phase) % v.period;
      v.warnRing.visible = cycle >= v.period * 0.45 && cycle < v.period * 0.72;
      v.erupting = cycle >= v.period * 0.72;
      v.plume.visible = v.erupting;
      if (v.erupting) {
        for (const p of this.players) {
          if (!p.active || p.downedTimer > 0) continue;
          if (Math.hypot(p.x - v.x, p.z - v.z) < 1.5) {
            if (p.perfectDodgeWindow > 0) this.triggerPerfectDodge(p);
            else if (p.invulnTimer <= 0) {
              this.damagePlayer(p, 1, (p.x - v.x) * 8, (p.z - v.z) * 8, 9.6, 0.78, 2);
            }
          }
        }
      }
    }
  }

  private activateSwitch(sw: SwitchVisual): void {
    sw.activated = true;
    if (!this.save.activatedSwitches.includes(sw.id)) this.save.activatedSwitches.push(sw.id);
    (sw.crystal.material as THREE.MeshPhongMaterial).color.setHex(0x4ade80);
    (sw.ring.material as THREE.MeshBasicMaterial).color.setHex(0x4ade80);
    this.sound.playChestFanfare();
    this.spawnBurst(sw.x, 1.5, sw.z, 0x4ade80, 22);
    this.grantExp(35);
    this.save.coins += 30;
    const done = this.switches.filter((s) => s.activated).length;
    this.spawnPopup(sw.x, 2.6, sw.z, `${sw.emoji} ${sw.label} 已啟動！(${done}/3)`, '#86efac');

    if (done >= this.switches.length && !this.bossGateUnlocked) {
      this.bossGateUnlocked = true;
      if (this.bossGateMesh) this.bossGateMesh.visible = false;
      this.sound.playBadgeFanfare();
      this.triggerShake(0.35, 0.4);
      this.openDialog('🔓 Boss 巢穴大門開啟！', [
        '3 個解謎機關全數啟動！東南方 Boss 巢穴的紅色結界已經碎裂！',
        '看著右下角小地圖往東南方走，就能迎戰本站的 3D 大魔王！',
      ]);
    }
    this.performAutoSave(true);
    this.syncHud();
  }

  private triggerPerfectDodge(p: PlayerHD): void {
    p.perfectDodgeWindow = 0;
    p.counterBuffTimer = 2.8;
    p.invulnTimer = 1.0;
    p.mp = Math.min(p.maxMp, p.mp + 15);
    this.bondGauge = Math.min(100, this.bondGauge + 18);
    this.slowMoTimer = 0.65;
    this.save.perfectDodges++;
    this.sound.playBadgeFanfare();
    this.spawnBurst(p.x, 1.0, p.z, 0xfde047, 22);
    this.spawnPopup(p.x, 2.7, p.z, '⚡ 精準閃避！！反擊 2.5 倍暴擊！', '#fde047');
    this.syncHud();
  }

  // ============================================================
  // CO-OP INTERACTION
  // ============================================================
  private updateCoopSynergy(dt: number): void {
    if (this.highFiveCooldown > 0) this.highFiveCooldown = Math.max(0, this.highFiveCooldown - dt);
    const p1 = this.players[0];
    const p2 = this.players[1];

    if (!this.coopChestSpawned && this.coopPads.length === 2) {
      const padA = this.coopPads[0];
      const padB = this.coopPads[1];
      const activePlayers = this.players.filter((p) => p.active && p.downedTimer <= 0);
      const onA = activePlayers.some((p) => Math.hypot(p.x - padA.x, p.z - padA.z) < 1.35);
      const onB = activePlayers.some((p) => Math.hypot(p.x - padB.x, p.z - padB.z) < 1.35);
      if (!this.coopActive) {
        if (onA) {
          if (!this.pad1HintShown) {
            this.pad1HintShown = true;
            this.spawnPopup(padA.x, 2.5, padA.z, '🎯 協力踏板 1/2！9 秒內踩另一個黃圈召喚隱藏寶箱！', '#fde047');
          }
          this.pad1SoloTimer = 9.0;
        }
        if (this.pad1SoloTimer > 0) {
          this.pad1SoloTimer = Math.max(0, this.pad1SoloTimer - dt);
          if (this.pad1SoloTimer <= 0) this.pad1HintShown = false;
        }
      }
      const litA = onA || (!this.coopActive && this.pad1SoloTimer > 0);
      const litB = onB;
      (padA.core.material as THREE.MeshBasicMaterial).color.setHex(litA ? 0x4ade80 : 0x3b82f6);
      (padB.core.material as THREE.MeshBasicMaterial).color.setHex(litB ? 0x4ade80 : 0x3b82f6);
      if (litA && litB) {
        this.coopChestSpawned = true;
        const cx = (padA.x + padB.x) / 2;
        const cz = (padA.z + padB.z) / 2;
        this.bonusChestRig = createChestModel(true);
        this.bonusChestRig.root.position.set(cx, 0, cz);
        this.entityRoot.add(this.bonusChestRig.root);
        this.bonusChestPos = { x: cx, z: cz, opened: false };
        this.sound.playChestFanfare();
        this.spawnBurst(cx, 1.3, cz, 0x38bdf8, 24);
        this.spawnPopup(cx, 2.5, cz, '🎯 協力踏板解開！隱藏黃金寶箱降臨！', '#fde047');
      }
    }

    if (this.coopActive && p1 && p2) {
      for (const [downed, rescuer] of [[p1, p2], [p2, p1]] as Array<[PlayerHD, PlayerHD]>) {
        if (downed.downedTimer > 0 && rescuer.downedTimer <= 0) {
          downed.rescueRing.visible = true;
          downed.rescueRing.position.set(downed.x, 0.08, downed.z);
          downed.rescueRing.rotation.z += dt * 3;
          if (Math.hypot(rescuer.x - downed.x, rescuer.z - downed.z) < 2.0) {
            downed.reviveProgress += dt;
            if (downed.reviveProgress >= 1.35) {
              downed.downedTimer = 0;
              downed.reviveProgress = 0;
              downed.hp = Math.ceil(downed.maxHp * 0.7);
              downed.invulnTimer = 2.0;
              downed.rig.bodyPivot.rotation.z = 0;
              downed.rescueRing.visible = false;
              this.bondGauge = Math.min(100, this.bondGauge + 25);
              this.save.coopRevivesDone++;
              this.sound.playBadgeFanfare();
              this.spawnPopup(downed.x, 2.4, downed.z, '💛 夥伴救援成功！羈絆 +25%', '#86efac');
              this.syncHud();
            }
          }
        } else downed.rescueRing.visible = false;
      }
      if (this.bondGauge >= 100 && p1.downedTimer <= 0 && p2.downedTimer <= 0) {
        this.bondLine.visible = true;
        const posAttr = this.bondLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        posAttr.setXYZ(0, p1.x, 0.9, p1.z);
        posAttr.setXYZ(1, p2.x, 0.9, p2.z);
        posAttr.needsUpdate = true;
      } else this.bondLine.visible = false;
    } else this.bondLine.visible = false;
  }

  private triggerCoopHighFive(): void {
    if (!this.coopActive || this.highFiveCooldown > 0) return;
    const p1 = this.players[0];
    const p2 = this.players[1];
    if (p1.downedTimer > 0 || p2.downedTimer > 0) return;
    if (Math.hypot(p1.x - p2.x, p1.z - p2.z) > 3.6) {
      this.spawnPopup(p1.x, 2.2, p1.z, '靠近隊友再按 V 擊掌！', '#cbd5e1');
      return;
    }
    this.highFiveCooldown = 6.0;
    const each = Math.ceil((p1.hp + p2.hp + 2) / 2);
    p1.hp = Math.min(p1.maxHp, each);
    p2.hp = Math.min(p2.maxHp, each);
    p1.buffTimer = 8.0;
    p2.buffTimer = 8.0;
    p1.happyExprTimer = 1.6;
    p2.happyExprTimer = 1.6;
    this.bondGauge = Math.min(100, this.bondGauge + 22);
    const mx = (p1.x + p2.x) / 2;
    const mz = (p1.z + p2.z) / 2;
    this.sound.playBadgeFanfare();
    this.spawnBurst(mx, 1.3, mz, 0xfde047, 20);
    this.spawnPopup(mx, 2.6, mz, '🙌 咕咕擊掌！血量共享＋攻速UP！', '#fde047');
    this.syncHud();
  }

  private triggerCoopBondUltimate(): void {
    if (!this.coopActive || this.bondGauge < 100) return;
    const p1 = this.players[0];
    const p2 = this.players[1];
    if (p1.downedTimer > 0 || p2.downedTimer > 0) return;
    this.bondGauge = 0;
    this.save.coopCombosUsed++;
    p1.invulnTimer = 2.0;
    p2.invulnTimer = 2.0;
    const mx = (p1.x + p2.x) / 2;
    const mz = (p1.z + p2.z) / 2;
    this.sound.playVictoryFanfare();
    this.triggerShake(0.45, 0.55);
    this.spawnBurst(mx, 1.4, mz, 0xfde047, 45);
    this.spawnPopup(mx, 3.0, mz, '⚡ 雙人合體大絕：紐約雙鴿風暴！！', '#fde047');

    const geo = new THREE.TorusGeometry(7.0, 0.38, 10, 32);
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9 }));
    mesh.position.set(mx, 0.9, mz);
    this.fxRoot.add(mesh);

    this.slashes.push({
      ownerId: 1,
      weaponId: p1.weaponId,
      kind: 'spin',
      canParry: true,
      x: mx,
      z: mz,
      facing: 0,
      radius: 18,
      damage: 26 + this.save.level * 4,
      shieldDmg: 6,
      life: 0.5,
      maxLife: 0.5,
      hitIds: new Set(),
      mesh,
    });
    this.syncHud();
  }

  private useConsumable(cId: ConsumableId, user: PlayerHD): void {
    const qty = this.save.consumables[cId] ?? 0;
    if (qty <= 0) {
      this.spawnPopup(user.x, 2.2, user.z, '道具用完了！按 B 去商店買', '#fda4af');
      return;
    }
    this.save.consumables[cId] = qty - 1;
    this.sound.playPickup();
    if (cId === 'hotdog_snack') {
      user.hp = Math.min(user.maxHp, user.hp + Math.ceil(user.maxHp * 0.6));
      user.mp = Math.min(user.maxMp, user.mp + Math.ceil(user.maxMp * 0.4));
      this.spawnPopup(user.x, 2.3, user.z, '🌭 吃熱狗！HP/MP 大回復！', '#86efac');
    } else if (cId === 'golden_pizza') {
      for (const p of this.players) {
        if (!p.active) continue;
        p.hp = p.maxHp;
        p.mp = Math.min(p.maxMp, p.mp + Math.ceil(p.maxMp * 0.6));
      }
      this.spawnPopup(user.x, 2.4, user.z, '🍕 全隊黃金大披薩！HP 全滿！', '#fde047');
    } else if (cId === 'bond_feather') {
      for (const p of this.players) {
        if (p.active && p.downedTimer > 0) {
          p.downedTimer = 0;
          p.hp = p.maxHp;
          p.rig.bodyPivot.rotation.z = 0;
          p.rescueRing.visible = false;
        }
      }
      this.bondGauge = Math.min(100, this.bondGauge + 50);
      this.spawnPopup(user.x, 2.4, user.z, '🪶 羈絆羽毛！復活＋羈絆+50%！', '#7dd3fc');
    }
    this.syncHud();
  }

  // ============================================================
  // PLAYERS UPDATE — LIVE DEFORMABLE MOTION + 6 DISTINCT WEAPON PLAYSTYLES!
  // ============================================================
  private updatePlayers(dt: number): void {
    const st = STATIONS[this.save.currentStationId];

    for (const p of this.players) {
      if (!p.active) continue;

      if (p.attackTimer > 0) p.attackTimer = Math.max(0, p.attackTimer - dt);
      if (p.attackCooldown > 0) p.attackCooldown = Math.max(0, p.attackCooldown - dt);
      if (p.comboResetTimer > 0) {
        p.comboResetTimer -= dt;
        if (p.comboResetTimer <= 0) p.comboStep = 0;
      }
      if (p.hotdogFrenzyTimer > 0) {
        p.hotdogFrenzyTimer -= dt;
        if (p.hotdogFrenzyTimer <= 0) p.hotdogFrenzy = 0;
      }
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.perfectDodgeWindow > 0) p.perfectDodgeWindow = Math.max(0, p.perfectDodgeWindow - dt);
      if (p.counterBuffTimer > 0) p.counterBuffTimer = Math.max(0, p.counterBuffTimer - dt);
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.buffTimer > 0) p.buffTimer = Math.max(0, p.buffTimer - dt);
      if (p.hurtExprTimer > 0) p.hurtExprTimer = Math.max(0, p.hurtExprTimer - dt);
      if (p.happyExprTimer > 0) p.happyExprTimer = Math.max(0, p.happyExprTimer - dt);
      if (p.thrownHideTimer > 0) p.thrownHideTimer = Math.max(0, p.thrownHideTimer - dt);
      if (p.slowTimer > 0) p.slowTimer = Math.max(0, p.slowTimer - dt);

      // VERTICAL LAUNCH + MULTI-BOUNCE GROUND TUMBLE / ROLL PHYSICS!!
      if (p.posY > 0 || p.velY !== 0) {
        p.velY -= 32 * dt;
        p.posY += p.velY * dt;
        if (p.posY <= 0) {
          p.posY = 0;
          if (p.bouncesLeft > 0 && Math.abs(p.velY) > 3.0) {
            p.velY = Math.abs(p.velY) * 0.46;
            p.bouncesLeft--;
            this.spawnBurst(p.x, 0.25, p.z, 0xe2e8f0, 7);
            this.triggerShake(0.08, 0.18);
          } else {
            p.velY = 0;
            p.bouncesLeft = 0;
          }
        }
      }
      if (p.tumbleTimer > 0) {
        p.tumbleTimer = Math.max(0, p.tumbleTimer - dt);
        p.tumbleAngle += p.tumbleSpin * dt;
        p.tumbleSpin *= Math.pow(0.32, dt);
        if (p.posY < 0.35) {
          p.tumbleDustTick -= dt;
          if (p.tumbleDustTick <= 0) {
            p.tumbleDustTick = 0.08;
            this.spawnBurst(p.x, 0.2, p.z, 0xe2e8f0, 3);
          }
        }
        if (p.tumbleTimer <= 0) {
          p.tumbleAngle = 0;
          p.tumbleSpin = 0;
        }
      }

      const mpRegen = 3.8 * (1 + (HATS[p.hatId].mpRegenBonus ?? 0));
      if (p.mp < p.maxMp) p.mp = Math.min(p.maxMp, p.mp + mpRegen * dt);

      if (p.downedTimer > 0) {
        p.downedTimer -= dt;
        p.rig.bodyPivot.rotation.z = Math.PI / 2;
        if (p.downedTimer <= 0) {
          p.hp = Math.ceil(p.maxHp * 0.5);
          p.invulnTimer = 1.6;
          p.rig.bodyPivot.rotation.z = 0;
          p.rescueRing.visible = false;
          this.syncHud();
        }
        continue;
      }

      // Orbiting Bagel Satellites (Bagel MP Skill!)
      if (p.orbitBagelTimer > 0) {
        p.orbitBagelTimer -= dt;
        const count = p.orbitBagelMeshes.length;
        for (let i = 0; i < count; i++) {
          const ang = this.worldTime * 5.2 + (i * Math.PI * 2) / count;
          const bx = p.x + Math.cos(ang) * 2.5;
          const bz = p.z + Math.sin(ang) * 2.5;
          const m = p.orbitBagelMeshes[i];
          m.position.set(bx, 0.95, bz);
          m.rotation.z += dt * 10;

          // Destroy incoming enemy bullets!
          for (let j = this.projectiles.length - 1; j >= 0; j--) {
            const pr = this.projectiles[j];
            if (pr.owner === 'enemy' && Math.hypot(pr.x - bx, pr.z - bz) < 1.1) {
              this.spawnBurst(pr.x, 0.9, pr.z, 0xfde047, 5);
              this.fxRoot.remove(pr.mesh);
              this.projectiles.splice(j, 1);
            }
          }
          // Slice nearby enemies!
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x - bx, e.z - bz) < e.radius + 0.75 && e.hitFlash <= 0) {
              const { dmg } = this.calcPlayerDamage(p, 0.85);
              this.damageEnemy(e, dmg, (e.x - p.x) * 4, (e.z - p.z) * 4, 1, false, 'bagel');
            }
          }
        }
        if (p.orbitBagelTimer <= 0) {
          for (const m of p.orbitBagelMeshes) this.fxRoot.remove(m);
          p.orbitBagelMeshes = [];
        }
      }

      // Movable Hotdog Whirlwind Spin!
      if (p.whirlwindTimer > 0) {
        p.whirlwindTimer -= dt;
        p.whirlwindTick -= dt;
        if (p.whirlwindTick <= 0) {
          p.whirlwindTick = 0.16;
          this.sound.playSpin();
          const { dmg } = this.calcPlayerDamage(p, 0.95);
          this.spawnBurst(p.x, 0.85, p.z, 0xfacc15, 6);
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x - p.x, e.z - p.z) < e.radius + 2.8) {
              this.damageEnemy(e, dmg, (p.x - e.x) * 2.5, (p.z - e.z) * 2.5, 1.2, false, 'hotdog');
            }
          }
        }
      }

      const ctrl =
        p.id === 2 && this.net.role === 'host' && this.net.connected
          ? this.net.consumeGuestInput()
          : this.input.getPlayerInput(p.id, this.coopActive);
      const stunnedByTumble = p.tumbleTimer > 0.22;
      if (!stunnedByTumble) {
        if (ctrl.snackPressed) this.useConsumable('hotdog_snack', p);
        if (ctrl.highFivePressed) this.triggerCoopHighFive();
        if (ctrl.coopUltPressed) this.triggerCoopBondUltimate();
      }

      if (ctrl.cycleWeaponPressed) {
        const list = WEAPON_ORDER.filter((w) => this.save.unlockedWeapons.includes(w));
        if (list.length > 1) {
          const next = list[(list.indexOf(p.weaponId) + 1) % list.length];
          p.weaponId = next;
          if (p.id === 1) { this.save.weaponP1 = next; this.renderWeaponBar(); }
          else this.save.weaponP2 = next;
          this.refreshPlayerVisuals(p);
          this.spawnPopup(p.x, 2.5, p.z, `${WEAPONS[next].emoji} ${WEAPONS[next].name}`, '#fde047');
        }
      }

      let mx = stunnedByTumble ? 0 : ctrl.dx;
      let mz = stunnedByTumble ? 0 : ctrl.dz;
      const moving = Math.abs(mx) > 0.01 || Math.abs(mz) > 0.01;
      p.movingFlag = moving;
      if (moving) {
        const len = Math.hypot(mx, mz);
        mx /= len;
        mz /= len;
        p.facing = lerpAngle(p.facing, Math.atan2(mx, mz), Math.min(1, dt * 16));
        if (mx > 0.15) p.facingRight = true;
        else if (mx < -0.15) p.facingRight = false;
      }

      const speedMult =
        (1 + (HATS[p.hatId].speedBonus ?? 0)) *
        (p.buffTimer > 0 ? 1.25 : 1.0) *
        (p.slowTimer > 0 ? 0.52 : 1.0) *
        (p.whirlwindTimer > 0 ? 1.15 : p.chargeTime > 0.18 && p.weaponId !== 'torch' ? 0.55 : 1.0);
      const baseSpeed = 7.4 * speedMult;

      // Dash + Afterimage Ghost Trail!
      if (!stunnedByTumble && ctrl.dashPressed && p.dashCooldown <= 0) {
        p.dashTimer = 0.22;
        p.dashCooldown = 0.65;
        p.invulnTimer = Math.max(p.invulnTimer, 0.28);
        p.perfectDodgeWindow = 0.22;
        const dirX = moving ? mx : Math.sin(p.facing);
        const dirZ = moving ? mz : Math.cos(p.facing);
        p.dashVx = dirX * 17.5;
        p.dashVz = dirZ * 17.5;
        this.sound.playSwing();
        this.spawnBurst(p.x, 0.7, p.z, 0xffffff, 8);

        const nearThreat =
          this.projectiles.some((pr) => pr.owner === 'enemy' && Math.hypot(pr.x - p.x, pr.z - p.z) < 2.3) ||
          this.enemies.some((e) => (e.state === 'dash' || e.state === 'windup') && Math.hypot(e.x - p.x, e.z - p.z) < e.radius + 2.4);
        if (nearThreat) this.triggerPerfectDodge(p);
      }

      let stepX = 0;
      let stepZ = 0;
      if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        stepX = p.dashVx * dt;
        stepZ = p.dashVz * dt;
        p.afterimageTick -= dt;
        if (p.afterimageTick <= 0) {
          p.afterimageTick = 0.045;
          const ghost = createJellycatAfterimage(p.id === 2, p.facingRight);
          ghost.position.set(p.x, 1.38, p.z);
          this.fxRoot.add(ghost);
          this.ghosts.push({ mesh: ghost, life: 0.24, maxLife: 0.24 });
        }
      } else {
        stepX = (mx * baseSpeed + p.kbX) * dt;
        stepZ = (mz * baseSpeed + p.kbZ) * dt;
      }
      const friction = p.tumbleTimer > 0 ? 0.045 : 0.001;
      p.kbX *= Math.pow(friction, dt);
      p.kbZ *= Math.pow(friction, dt);

      this.moveEntity3D(p, stepX, stepZ, 0.6, st, false);

      // Footstep dust puffs when running!
      if (moving && p.dashTimer <= 0 && p.tumbleTimer <= 0) {
        p.footstepTick -= dt;
        if (p.footstepTick <= 0) {
          p.footstepTick = 0.22;
          this.spawnBurst(p.x, 0.15, p.z, 0xe2e8f0, 2);
        }
      }

      // ARTICULATED JELLYCAT PLUSH PIGEON ANIMATION + REAL HELD WEAPON POSES + TUMBLE ROLL!!
      p.rig.root.position.set(p.x, 0, p.z);
      p.rig.root.visible = !(p.invulnTimer > 0 && Math.floor(this.worldTime * 20) % 2 === 0);

      const attackProg = p.attackTimer > 0 ? 1 - p.attackTimer / p.attackDuration : 0;
      const bagelInFlight =
        p.weaponId === 'bagel' &&
        this.projectiles.some((pr) => pr.owner === 'player' && pr.ownerId === p.id && pr.kind === 'bagel');

      let expr: PigeonExpression = 'idle';
      if (p.hurtExprTimer > 0 || p.downedTimer > 0 || p.tumbleTimer > 0) expr = 'hurt';
      else if (p.happyExprTimer > 0) expr = 'happy';
      else if (p.attackTimer > 0 || p.chargeTime >= 0.25 || p.whirlwindTimer > 0 || p.wasSprayingFlame) expr = 'attack';

      updateJellycatPigeon(p.rig, {
        time: this.worldTime + p.id * 1.7,
        moving,
        speedRatio: moving ? speedMult : 0,
        facingRight: p.facingRight,
        weaponId: p.weaponId,
        attackProgress: attackProg,
        comboStep: p.comboStep,
        charging: p.chargeTime >= 0.22 && p.weaponId !== 'torch',
        dashing: p.dashTimer > 0,
        whirlwinding: p.whirlwindTimer > 0,
        sprayingFlame: p.wasSprayingFlame,
        weaponThrownOut: bagelInFlight || p.thrownHideTimer > 0,
        expression: expr,
        counterGlow: p.counterBuffTimer > 0,
        bagelEmpowered: p.bagelEmpowered && p.weaponId === 'bagel',
      });

      // Apply airborne launch & ground tumble somersault AFTER rig update!
      p.rig.bodyPivot.position.y = p.posY;
      p.rig.bodyPivot.rotation.z = p.tumbleTimer > 0 ? p.tumbleAngle : 0;

      if (stunnedByTumble) {
        p.rig.chargeRing.visible = false;
        continue;
      }

      // ============================================================
      // WEAPON-SPECIFIC HOLD / TAP / RELEASE CONTROLS!
      // ============================================================
      if (p.weaponId === 'torch') {
        p.rig.chargeRing.visible = false;
        if (ctrl.skillPressed) {
          this.performMpSkill(p);
        } else if (ctrl.attackHeld) {
          p.wasSprayingFlame = true;
          p.flameSprayTick -= dt;
          if (p.flameSprayTick <= 0) {
            p.flameSprayTick = 0.095;
            this.fireTorchFlameStream(p);
          }
        } else if (p.wasSprayingFlame || ctrl.attackReleased) {
          p.wasSprayingFlame = false;
          this.detonateBurningEnemies(p);
        }
      } else {
        if (ctrl.attackHeld) {
          p.chargeTime += dt;
          if (p.chargeTime >= 0.32) {
            p.rig.chargeRing.visible = true;
            p.rig.chargeRing.scale.setScalar(1.0 + Math.sin(this.worldTime * 22) * 0.14);
          }
        } else {
          p.rig.chargeRing.visible = false;
        }

        if (ctrl.skillPressed) {
          p.chargeTime = 0;
          p.rig.chargeRing.visible = false;
          this.performMpSkill(p);
        } else if (ctrl.attackReleased && p.chargeTime >= 0.36 && p.attackCooldown <= 0) {
          p.chargeTime = 0;
          p.rig.chargeRing.visible = false;
          this.performChargedWeaponAction(p);
        } else if (ctrl.attackPressed && p.attackCooldown <= 0 && p.whirlwindTimer <= 0) {
          this.performWeaponPrimaryAttack(p);
        }
        if (!ctrl.attackHeld) p.chargeTime = 0;
      }

      if (ctrl.interactPressed) this.tryInteract(p, st);
    }

    if (Math.floor(this.worldTime * 10) % 2 === 0) {
      if (this.players[0]) this.hudP1MpFill.style.width = `${clamp((this.players[0].mp / this.players[0].maxMp) * 100, 0, 100)}%`;
      if (this.players[1] && this.players[1].active) {
        this.hudP2MpFill.style.width = `${clamp((this.players[1].mp / this.players[1].maxMp) * 100, 0, 100)}%`;
      }
    }
  }

  private calcPlayerDamage(p: PlayerHD, mult = 1.0): { dmg: number; crit: boolean } {
    const w = WEAPONS[p.weaponId];
    const upg = this.save.weaponLevels[p.weaponId] ?? 1;
    const hatAtk = (HATS[p.hatId].atkBonus ?? 0) + (p.buffTimer > 0 ? 0.3 : 0);
    const counterMult = p.counterBuffTimer > 0 ? 2.5 : 1.0;
    let dmg = Math.round(getWeaponDamage(w.baseDamage, upg, this.save.level, hatAtk) * mult * counterMult);
    const crit = p.counterBuffTimer > 0 || Math.random() < 0.1 + (HATS[p.hatId].critBonus ?? 0);
    if (crit && p.counterBuffTimer <= 0) dmg = Math.round(dmg * 1.65);
    return { dmg, crit };
  }

  // ============================================================
  // 6 RADICALLY DIFFERENT PRIMARY ATTACKS!
  // ============================================================
  private performWeaponPrimaryAttack(p: PlayerHD): void {
    const w = WEAPONS[p.weaponId];
    const dirX = Math.sin(p.facing);
    const dirZ = Math.cos(p.facing);
    const baseShield = p.counterBuffTimer > 0 ? 3 : 0.4;

    if (p.weaponId === 'baguette') {
      // 🥖 3-HIT MELEE COMBO + HOME RUN BULLET PARRY!
      const step = p.comboStep;
      p.comboStep = (p.comboStep + 1) % 3;
      p.comboResetTimer = 0.85;
      p.attackDuration = step === 2 ? 0.32 : 0.22;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = step === 2 ? 0.34 : 0.21;

      if (step === 2) {
        // 3rd Hit: Leaping Ground Slam!
        this.sound.playChestFanfare();
        this.triggerShake(0.14, 0.26);
        p.kbX = dirX * 5.5;
        p.kbZ = dirZ * 5.5;
        const { dmg } = this.calcPlayerDamage(p, 1.85);
        const geo = new THREE.TorusGeometry(2.6, 0.25, 8, 22);
        geo.rotateX(Math.PI / 2);
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.9 }));
        mesh.position.set(p.x + dirX * 1.4, 0.45, p.z + dirZ * 1.4);
        this.fxRoot.add(mesh);
        this.spawnBurst(p.x + dirX * 1.4, 0.5, p.z + dirZ * 1.4, 0xfde047, 14);
        this.slashes.push({
          ownerId: p.id,
          weaponId: 'baguette',
          kind: 'slam',
          canParry: true,
          x: p.x + dirX * 1.4,
          z: p.z + dirZ * 1.4,
          facing: p.facing,
          radius: 2.9,
          damage: dmg,
          shieldDmg: 2, // 3rd combo hit breaks shields!
          life: 0.24,
          maxLife: 0.24,
          hitIds: new Set(),
          mesh,
        });
      } else {
        this.sound.playSwing();
        const { dmg } = this.calcPlayerDamage(p, step === 1 ? 1.15 : 1.0);
        const geo = new THREE.RingGeometry(0.75, 2.2, 16, 1, -Math.PI * 0.48, Math.PI * 0.96);
        geo.rotateX(-Math.PI / 2);
        const mesh = new THREE.Mesh(
          geo,
          new THREE.MeshBasicMaterial({ color: step === 0 ? 0xfde047 : 0xfb923c, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
        );
        mesh.position.set(p.x + dirX * 0.9, 0.85, p.z + dirZ * 0.9);
        mesh.rotation.y = p.facing - Math.PI / 2;
        this.fxRoot.add(mesh);
        this.slashes.push({
          ownerId: p.id,
          weaponId: 'baguette',
          kind: 'arc',
          canParry: true, // Reflects enemy bullets!
          x: p.x + dirX * 1.35,
          z: p.z + dirZ * 1.35,
          facing: p.facing,
          radius: 2.15,
          damage: dmg,
          shieldDmg: baseShield,
          life: 0.19,
          maxLife: 0.19,
          hitIds: new Set(),
          mesh,
        });
      }
    } else if (p.weaponId === 'bagel') {
      // 🥯 PIERCING BOOMERANG + CATCH-TO-EMPOWER!
      p.attackDuration = 0.24;
      p.attackTimer = 0.24;
      p.attackCooldown = w.cooldown;
      const empowered = p.bagelEmpowered;
      p.bagelEmpowered = false;
      this.sound.playBoomerang();
      const { dmg } = this.calcPlayerDamage(p, empowered ? 2.1 : 1.05);
      const scale = empowered ? 1.85 : 1.0;
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.42 * scale, 0.15 * scale, 10, 18),
        toonMat(empowered ? 0xfde047 : 0xeab308, empowered ? 0xf59e0b : 0x000000, empowered ? 0.65 : 0)
      );
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(p.x + dirX * 0.9, 0.9, p.z + dirZ * 0.9);
      this.fxRoot.add(mesh);
      if (empowered) this.spawnPopup(p.x, 2.4, p.z, '🥯 黃金巨無霸貝果！！', '#fde047');

      this.projectiles.push({
        id: this.nextId++,
        owner: 'player',
        ownerId: p.id,
        weaponId: 'bagel',
        kind: 'bagel',
        empowered,
        x: p.x + dirX * 0.9,
        z: p.z + dirZ * 0.9,
        vx: dirX * (empowered ? 17.5 : 15.5),
        vz: dirZ * (empowered ? 17.5 : 15.5),
        radius: empowered ? 1.25 : 0.72,
        damage: dmg,
        shieldDmg: empowered ? 2.5 : baseShield,
        life: 1.05,
        maxLife: 1.05,
        returning: false,
        hitIds: new Set(),
        mesh,
      });
    } else if (p.weaponId === 'hotdog') {
      // 🌭 DASH-FLURRY + FRENZY SPEED STACKS!
      const frenzySpeed = 1 + p.hotdogFrenzy * 0.1;
      p.attackDuration = 0.18 / frenzySpeed;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = w.cooldown / frenzySpeed;
      // Forward dash lunge!
      p.kbX = dirX * 8.5;
      p.kbZ = dirZ * 8.5;
      this.sound.playSpin();
      const { dmg } = this.calcPlayerDamage(p, 0.95 + p.hotdogFrenzy * 0.08);

      const geo = new THREE.TorusGeometry(2.1, 0.16, 8, 20);
      geo.rotateX(Math.PI / 2);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.85 }));
      mesh.position.set(p.x + dirX * 0.7, 0.85, p.z + dirZ * 0.7);
      this.fxRoot.add(mesh);
      this.slashes.push({
        ownerId: p.id,
        weaponId: 'hotdog',
        kind: 'spin',
        canParry: false,
        x: p.x + dirX * 0.8,
        z: p.z + dirZ * 0.8,
        facing: p.facing,
        radius: 2.35,
        damage: dmg,
        shieldDmg: baseShield,
        life: 0.16,
        maxLife: 0.16,
        hitIds: new Set(),
        mesh,
      });
    } else if (p.weaponId === 'dumpling') {
      // 🥟 PARABOLIC WALL-HOPPING MORTAR + BOILING STEAM ZONE!
      p.attackDuration = 0.28;
      p.attackTimer = 0.28;
      p.attackCooldown = w.cooldown;
      this.sound.playBoomerang();
      const { dmg } = this.calcPlayerDamage(p, 1.25);
      const dist = 8.5;
      const st = STATIONS[this.save.currentStationId];
      const tx = clamp(p.x + dirX * dist, -st.worldHalfW + 1, st.worldHalfW - 1);
      const tz = clamp(p.z + dirZ * dist, -st.worldHalfD + 1, st.worldHalfD - 1);
      this.launchDumplingMortar(p, tx, tz, dmg, 1.5, false);
    } else if (p.weaponId === 'paintbrush') {
      // 🎨 WALL-BOUNCING RAINBOW PAINT ORB + AUTO-ZAP MAGIC GLYPH EVERY 3RD CAST!
      p.attackDuration = 0.24;
      p.attackTimer = 0.24;
      p.attackCooldown = w.cooldown;
      p.brushCastCount++;
      this.sound.playFireball();
      const { dmg } = this.calcPlayerDamage(p, 1.05);
      const colors = [0xc084fc, 0x38bdf8, 0xfde047, 0xf472b6];
      const col = colors[p.brushCastCount % colors.length];
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), glossyMat(col, 150));
      mesh.position.set(p.x + dirX * 0.9, 0.95, p.z + dirZ * 0.9);
      this.fxRoot.add(mesh);

      this.projectiles.push({
        id: this.nextId++,
        owner: 'player',
        ownerId: p.id,
        weaponId: 'paintbrush',
        kind: 'paint_orb',
        bouncesLeft: 3, // Bounces off NYC brick walls!!
        x: p.x + dirX * 0.9,
        z: p.z + dirZ * 0.9,
        vx: dirX * 15.5,
        vz: dirZ * 15.5,
        radius: 0.65,
        damage: dmg,
        shieldDmg: baseShield,
        life: 1.55,
        maxLife: 1.55,
        returning: false,
        hitIds: new Set(),
        mesh,
      });

      if (p.brushCastCount % 3 === 0) {
        this.spawnGroundZone('glyph', p.id, 'paintbrush', p.x + dirX * 1.5, p.z + dirZ * 1.5, 3.4, 5.5, dmg);
        this.spawnPopup(p.x, 2.5, p.z, '🎨 繪出自動雷擊魔法陣！', '#c084fc');
      }
    }
  }

  private launchDumplingMortar(
    p: PlayerHD,
    tx: number,
    tz: number,
    dmg: number,
    shieldDmg: number,
    giant: boolean
  ): void {
    p.thrownHideTimer = 0.34;
    const scale = giant ? 1.85 : 1.0;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.42 * scale, 12, 10),
      toonMat(0xfef3c7, 0xfde047, giant ? 0.6 : 0.25)
    );
    mesh.scale.set(1.15, 0.85, 1.15);
    mesh.position.set(p.x, 1.2, p.z);
    this.fxRoot.add(mesh);
    this.projectiles.push({
      id: this.nextId++,
      owner: 'player',
      ownerId: p.id,
      weaponId: 'dumpling',
      kind: 'dumpling_mortar',
      empowered: giant,
      startX: p.x,
      startZ: p.z,
      targetX: tx,
      targetZ: tz,
      x: p.x,
      z: p.z,
      vx: 0,
      vz: 0,
      radius: giant ? 3.8 : 2.5,
      damage: dmg,
      shieldDmg,
      life: 0.62,
      maxLife: 0.62,
      returning: false,
      hitIds: new Set(),
      mesh,
    });
  }

  private spawnGroundZone(
    kind: 'steam' | 'glyph' | 'mustard' | 'frosting',
    ownerId: number,
    weaponId: WeaponId | undefined,
    x: number,
    z: number,
    radius: number,
    duration: number,
    damage: number
  ): void {
    const g = new THREE.Group();
    g.position.set(x, 0.08, z);

    const ringCol =
      kind === 'steam' ? 0xfef3c7 : kind === 'glyph' ? 0xc084fc : kind === 'mustard' ? 0xfacc15 : 0xf472b6;
    const fillCol =
      kind === 'steam' ? 0xfde68a : kind === 'glyph' ? 0x818cf8 : kind === 'mustard' ? 0xfde047 : 0xf9a8d4;

    const ringGeo = new THREE.RingGeometry(radius - 0.25, radius, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: ringCol,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    g.add(ring);

    const fillGeo = new THREE.CircleGeometry(radius - 0.2, 24);
    fillGeo.rotateX(-Math.PI / 2);
    const fill = new THREE.Mesh(
      fillGeo,
      new THREE.MeshBasicMaterial({
        color: fillCol,
        transparent: true,
        opacity: kind === 'mustard' || kind === 'frosting' ? 0.42 : 0.28,
        depthWrite: false,
      })
    );
    g.add(fill);

    this.fxRoot.add(g);
    this.groundZones.push({
      kind,
      ownerId,
      weaponId,
      x,
      z,
      radius,
      life: duration,
      maxLife: duration,
      tickTimer: 0.15,
      damage,
      mesh: g,
    });
  }

  // ============================================================
  // 6 DISTINCT CHARGED HOLD ACTIONS!
  // ============================================================
  private performChargedWeaponAction(p: PlayerHD): void {
    const dirX = Math.sin(p.facing);
    const dirZ = Math.cos(p.facing);
    p.attackDuration = 0.3;
    p.attackTimer = 0.3;
    p.attackCooldown = 0.4;

    if (p.weaponId === 'baguette') {
      // 💥 Home Run Mega Guard-Break Swing!
      this.sound.playChestFanfare();
      this.triggerShake(0.18, 0.35);
      const { dmg } = this.calcPlayerDamage(p, 2.5);
      const geo = new THREE.TorusGeometry(3.0, 0.3, 8, 24);
      geo.rotateX(Math.PI / 2);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92 }));
      mesh.position.set(p.x + dirX * 1.6, 0.9, p.z + dirZ * 1.6);
      this.fxRoot.add(mesh);
      this.spawnPopup(p.x, 2.6, p.z, '⚾ 全壘打蓄力破盾斬！！', '#fde047');
      this.slashes.push({
        ownerId: p.id,
        weaponId: 'baguette',
        kind: 'slam',
        canParry: true,
        x: p.x + dirX * 1.6,
        z: p.z + dirZ * 1.6,
        facing: p.facing,
        radius: 3.4,
        damage: dmg,
        shieldDmg: 4,
        life: 0.25,
        maxLife: 0.25,
        hitIds: new Set(),
        mesh,
      });
    } else if (p.weaponId === 'bagel') {
      // 🥯 Twin X-Cross Giant Boomerangs!
      this.sound.playChestFanfare();
      const { dmg } = this.calcPlayerDamage(p, 1.8);
      this.spawnPopup(p.x, 2.6, p.z, '🥯 雙重交叉迴力貝果！！', '#fde047');
      for (const off of [-0.32, 0.32]) {
        const a = p.facing + off;
        const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.2, 10, 18), toonMat(0xfde047, 0xf59e0b, 0.5));
        mesh.rotation.x = Math.PI / 2;
        mesh.position.set(p.x, 0.9, p.z);
        this.fxRoot.add(mesh);
        this.projectiles.push({
          id: this.nextId++,
          owner: 'player',
          ownerId: p.id,
          weaponId: 'bagel',
          kind: 'bagel',
          empowered: true,
          x: p.x,
          z: p.z,
          vx: Math.sin(a) * 16.5,
          vz: Math.cos(a) * 16.5,
          radius: 1.05,
          damage: dmg,
          shieldDmg: 3,
          life: 1.1,
          maxLife: 1.1,
          returning: false,
          hitIds: new Set(),
          mesh,
        });
      }
    } else if (p.weaponId === 'hotdog') {
      // 🌭 MOVABLE 360° WHIRLWIND SPIN!
      p.whirlwindTimer = 1.25;
      p.whirlwindTick = 0;
      p.invulnTimer = Math.max(p.invulnTimer, 0.4);
      this.sound.playChestFanfare();
      this.spawnPopup(p.x, 2.6, p.z, '🌭 移動旋風陀螺連斬！！', '#fb7185');
    } else if (p.weaponId === 'dumpling') {
      // 🥟 Giant Crab-Roe Mega Mortar!
      this.sound.playChestFanfare();
      const { dmg } = this.calcPlayerDamage(p, 2.4);
      const st = STATIONS[this.save.currentStationId];
      const tx = clamp(p.x + dirX * 9.5, -st.worldHalfW + 1, st.worldHalfW - 1);
      const tz = clamp(p.z + dirZ * 9.5, -st.worldHalfD + 1, st.worldHalfD - 1);
      this.launchDumplingMortar(p, tx, tz, dmg, 4, true);
      this.spawnPopup(p.x, 2.6, p.z, '🥟 巨無霸蟹粉湯包空投！！', '#fef3c7');
    } else if (p.weaponId === 'paintbrush') {
      // 🎨 INSTANT PIERCING RAINBOW RAILGUN LASER BEAM!
      this.sound.playVictoryFanfare();
      this.triggerShake(0.22, 0.38);
      const beamLen = 19;
      const geo = new THREE.CylinderGeometry(0.45, 0.45, beamLen, 12);
      geo.rotateX(Math.PI / 2);
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.92 })
      );
      mesh.position.set(p.x + dirX * (beamLen / 2), 1.0, p.z + dirZ * (beamLen / 2));
      mesh.rotation.y = p.facing;
      this.fxRoot.add(mesh);
      this.beams.push({ mesh, life: 0.34, maxLife: 0.34 });
      this.spawnPopup(p.x, 2.7, p.z, '🌈 彩虹魔導貫穿光束！！', '#e879f9');

      const { dmg } = this.calcPlayerDamage(p, 2.4);
      for (const e of [...this.enemies]) {
        // Point-to-segment distance check along beam!
        const ex = e.x - p.x;
        const ez = e.z - p.z;
        const proj = ex * dirX + ez * dirZ;
        if (proj >= 0 && proj <= beamLen) {
          const perp = Math.abs(ex * dirZ - ez * dirX);
          if (perp <= e.radius + 1.15) {
            this.damageEnemy(e, dmg, dirX * 8, dirZ * 8, 4, false, 'paintbrush');
          }
        }
      }
    }
  }

  // 🔥 LIBERTY TORCH: Continuous Flamethrower Stream + Ignite Detonation!
  private fireTorchFlameStream(p: PlayerHD): void {
    this.sound.playFireball();
    p.attackDuration = 0.14;
    p.attackTimer = 0.14;
    const { dmg } = this.calcPlayerDamage(p, 0.65);
    const spread = (Math.random() - 0.5) * 0.32;
    const a = p.facing + spread;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 8, 8),
      toonMat(0x34d399, 0xfde047, 0.85)
    );
    mesh.position.set(p.x + Math.sin(a) * 0.9, 0.9, p.z + Math.cos(a) * 0.9);
    this.fxRoot.add(mesh);

    this.projectiles.push({
      id: this.nextId++,
      owner: 'player',
      ownerId: p.id,
      weaponId: 'torch',
      kind: 'flame_jet',
      x: p.x + Math.sin(a) * 0.9,
      z: p.z + Math.cos(a) * 0.9,
      vx: Math.sin(a) * 14.5,
      vz: Math.cos(a) * 14.5,
      radius: 0.85,
      damage: dmg,
      shieldDmg: 0.5,
      life: 0.45,
      maxLife: 0.45,
      returning: false,
      hitIds: new Set(),
      mesh,
    });
  }

  private detonateBurningEnemies(p: PlayerHD): void {
    let detonated = 0;
    for (const e of [...this.enemies]) {
      if (e.burnStacks >= 2) {
        detonated++;
        const stacks = e.burnStacks;
        e.burnStacks = 0;
        e.burnTimer = 0;
        e.rig.burnFlame.visible = false;
        const { dmg } = this.calcPlayerDamage(p, 1.3 * stacks);
        this.spawnBurst(e.x, 1.2, e.z, 0x34d399, 24);
        this.spawnPopup(e.x, 3.0, e.z, `💥 爆炎引爆 ×${stacks}！`, '#34d399');
        this.damageEnemy(e, dmg, 0, 0, stacks, false, 'torch');
      }
    }
    if (detonated > 0) {
      this.sound.playChestFanfare();
      this.triggerShake(0.2, 0.35);
    }
  }

  // ============================================================
  // 6 DISTINCT MP SPECIAL SKILLS (F / L)!
  // ============================================================
  private performMpSkill(p: PlayerHD): void {
    const w = WEAPONS[p.weaponId];
    if (p.mp < w.mpCost) {
      this.spawnPopup(p.x, 2.2, p.z, `MP 不足（需 ${w.mpCost}）`, '#93c5fd');
      return;
    }
    p.mp -= w.mpCost;
    p.attackDuration = 0.3;
    p.attackTimer = 0.3;
    p.attackCooldown = 0.35;
    this.sound.playChestFanfare();
    this.spawnPopup(p.x, 2.6, p.z, `✨ ${w.skillName}！`, '#fde047');

    if (p.weaponId === 'baguette') {
      const { dmg } = this.calcPlayerDamage(p, 2.6);
      const geo = new THREE.TorusGeometry(4.4, 0.34, 8, 28);
      geo.rotateX(Math.PI / 2);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.92 }));
      mesh.position.set(p.x, 0.85, p.z);
      this.fxRoot.add(mesh);
      this.slashes.push({
        ownerId: p.id,
        weaponId: 'baguette',
        kind: 'slam',
        canParry: true,
        x: p.x,
        z: p.z,
        facing: p.facing,
        radius: 4.9,
        damage: dmg,
        shieldDmg: 4,
        life: 0.36,
        maxLife: 0.36,
        hitIds: new Set(),
        mesh,
      });
    } else if (p.weaponId === 'bagel') {
      // 4 Orbiting Bagel Satellites for 6 seconds!
      for (const old of p.orbitBagelMeshes) this.fxRoot.remove(old);
      p.orbitBagelMeshes = [];
      p.orbitBagelTimer = 6.5;
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.16, 10, 18), toonMat(0xfde047, 0xf59e0b, 0.5));
        m.rotation.x = Math.PI / 2;
        this.fxRoot.add(m);
        p.orbitBagelMeshes.push(m);
      }
    } else if (p.weaponId === 'hotdog') {
      // ⚡ Lightning 5-Slash Blink Dash across nearby enemies!
      const targets = [...this.enemies]
        .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))
        .slice(0, 5);
      const { dmg } = this.calcPlayerDamage(p, 2.1);
      p.invulnTimer = 0.8;
      for (const t of targets) {
        const ghost = createJellycatAfterimage(p.id === 2, p.facingRight);
        ghost.position.set(t.x, 1.38, t.z);
        this.fxRoot.add(ghost);
        this.ghosts.push({ mesh: ghost, life: 0.4, maxLife: 0.4 });
        this.spawnBurst(t.x, 1.1, t.z, 0xfacc15, 12);
        this.damageEnemy(t, dmg, 0, 0, 2, true, 'hotdog');
      }
      if (targets.length > 0) {
        const last = targets[targets.length - 1];
        p.x = last.x;
        p.z = last.z;
      }
    } else if (p.weaponId === 'dumpling') {
      // 6-Dumpling Carpet Bomb!
      const { dmg } = this.calcPlayerDamage(p, 2.0);
      const st = STATIONS[this.save.currentStationId];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const tx = clamp(p.x + Math.cos(a) * 6.5, -st.worldHalfW + 1, st.worldHalfW - 1);
        const tz = clamp(p.z + Math.sin(a) * 6.5, -st.worldHalfD + 1, st.worldHalfD - 1);
        this.launchDumplingMortar(p, tx, tz, dmg, 2, i % 2 === 0);
      }
    } else if (p.weaponId === 'paintbrush') {
      // Homing Starlight Meteors + Team MP Refill!
      const { dmg } = this.calcPlayerDamage(p, 1.85);
      const cols = [0xc084fc, 0x38bdf8, 0xfde047, 0xf472b6];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.38), glossyMat(cols[i % cols.length], 150));
        mesh.position.set(p.x, 1.0, p.z);
        this.fxRoot.add(mesh);
        this.projectiles.push({
          id: this.nextId++,
          owner: 'player',
          ownerId: p.id,
          weaponId: 'paintbrush',
          kind: 'star',
          x: p.x,
          z: p.z,
          vx: Math.sin(a) * 13,
          vz: Math.cos(a) * 13,
          radius: 0.68,
          damage: dmg,
          shieldDmg: 2,
          life: 1.35,
          maxLife: 1.35,
          returning: false,
          hitIds: new Set(),
          mesh,
        });
      }
      for (const ally of this.players) {
        if (ally.active && ally.id !== p.id) {
          ally.mp = Math.min(ally.maxMp, ally.mp + 20);
          this.spawnPopup(ally.x, 2.4, ally.z, '💙 隊友贈送 +20 MP！', '#38bdf8');
        }
      }
    } else {
      // 🔥 Liberty Torch: 3 Emerald Fire Pillars beneath strongest enemies + Force Detonate!
      const targets = [...this.enemies].sort((a, b) => b.hp - a.hp).slice(0, 3);
      const { dmg } = this.calcPlayerDamage(p, 2.6);
      for (const t of targets) {
        t.burnStacks = Math.min(5, t.burnStacks + 3);
        t.burnTimer = 4.5;
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(1.5, 1.8, 6.5, 14),
          new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.8 })
        );
        pillar.position.set(t.x, 3.25, t.z);
        this.fxRoot.add(pillar);
        this.beams.push({ mesh: pillar, life: 0.45, maxLife: 0.45 });
        this.damageEnemy(t, dmg, 0, 0, 3, false, 'torch');
      }
      this.detonateBurningEnemies(p);
    }
    this.syncHud();
  }

  private tryInteract(p: PlayerHD, st: StationDef): void {
    if (Math.hypot(p.x - st.subwayPos.x, p.z - st.subwayPos.z) < 2.8) {
      this.openModal('map');
      return;
    }
    if (this.bonusChestPos && !this.bonusChestPos.opened && Math.hypot(p.x - this.bonusChestPos.x, p.z - this.bonusChestPos.z) < 2.5) {
      this.bonusChestPos.opened = true;
      if (this.bonusChestRig) {
        this.bonusChestRig.lidPivot.rotation.x = -Math.PI * 0.62;
        this.bonusChestRig.glow.visible = false;
      }
      this.save.coins += 100;
      this.save.crystals += 2;
      this.save.consumables.golden_pizza = (this.save.consumables.golden_pizza ?? 0) + 1;
      this.bondGauge = Math.min(100, this.bondGauge + 35);
      this.sound.playBadgeFanfare();
      this.spawnPopup(this.bonusChestPos.x, 2.5, this.bonusChestPos.z, '🎁 獲得 🪙100 + 💎2 + 🍕大披薩！', '#fde047');
      this.performAutoSave(true);
      this.syncHud();
      return;
    }
    if (this.chestData && !this.chestData.opened && Math.hypot(p.x - this.chestData.x, p.z - this.chestData.z) < 2.5) {
      this.openWeaponChest();
      return;
    }
    if (Math.hypot(p.x - st.npc.x, p.z - st.npc.z) < 2.8) {
      this.sound.playDialogBlip();
      if (this.save.clearedStations.includes(st.id)) this.openDialog(st.npc.name, st.npc.dialogComplete);
      else if (st.minStickersRequired && !this.canFightFinalStation()) this.openDialog(st.npc.name, st.npc.dialogLocked ?? st.npc.dialogIntro);
      else this.openDialog(st.npc.name, st.npc.dialogProgress);
    }
  }

  private openWeaponChest(): void {
    if (!this.chestData || !this.chestRig) return;
    this.chestData.opened = true;
    this.save.openedChests.push(this.chestData.id);
    this.chestRig.lidPivot.rotation.x = -Math.PI * 0.62;
    this.chestRig.glow.visible = false;

    const wId = this.chestData.weaponId;
    if (!this.save.unlockedWeapons.includes(wId)) this.save.unlockedWeapons.push(wId);
    for (const pl of this.players) {
      if (pl.active) {
        pl.weaponId = wId;
        this.refreshPlayerVisuals(pl);
      }
    }
    this.renderWeaponBar();
    this.sound.playChestFanfare();
    this.spawnBurst(this.chestData.x, 1.2, this.chestData.z, 0xfde047, 24);
    const w = WEAPONS[wId];
    this.performAutoSave(true);
    this.openDialog('✨ 黃金寶箱開啟！', [
      `獲得了全新玩法武器【${w.emoji} ${w.name}】！`,
      w.description,
    ]);
  }

  private moveEntity3D(
    ent: { x: number; z: number },
    dx: number,
    dz: number,
    radius: number,
    st: StationDef,
    ignoreGate = false
  ): void {
    const nx = clamp(ent.x + dx, -st.worldHalfW + radius, st.worldHalfW - radius);
    if (!this.hitsObstacle(nx, ent.z, radius, st, ignoreGate)) ent.x = nx;
    const nz = clamp(ent.z + dz, -st.worldHalfD + radius, st.worldHalfD - radius);
    if (!this.hitsObstacle(ent.x, nz, radius, st, ignoreGate)) ent.z = nz;
  }

  private hitsObstacle(x: number, z: number, r: number, st: StationDef, ignoreGate = false): boolean {
    for (const o of this.obstacles) {
      if (Math.abs(x - o.x) < o.hw + r && Math.abs(z - o.z) < o.hd + r) return true;
    }
    if (!ignoreGate && !this.bossGateUnlocked) {
      const bg = st.bossGate;
      if (Math.abs(x - bg.x) < bg.hw + r && Math.abs(z - bg.z) < bg.hd + r) return true;
    }
    return false;
  }

  // ============================================================
  // SLASHES (WITH BASEBALL PARRY!), PROJECTILES, GROUND ZONES, BEAMS
  // ============================================================
  private updateSlashes(dt: number): void {
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life -= dt;
      const owner = this.players.find((pl) => pl.id === s.ownerId);

      // ⚾ BAGUETTE HOME RUN BULLET PARRY!!
      if (s.canParry) {
        for (const pr of this.projectiles) {
          if (pr.owner === 'enemy' && Math.hypot(pr.x - s.x, pr.z - s.z) <= s.radius + pr.radius + 0.6) {
            pr.owner = 'player';
            pr.ownerId = s.ownerId;
            pr.vx = -pr.vx * 1.9;
            pr.vz = -pr.vz * 1.9;
            pr.damage = Math.max(12, s.damage * 2.5);
            pr.shieldDmg = 4; // Instant Guard Break on reflected hit!
            pr.life = 1.6;
            pr.hitIds.clear();
            this.hitstopTimer = 0.045;
            this.sound.playChestFanfare();
            this.spawnBurst(pr.x, 1.0, pr.z, 0xfde047, 16);
            this.spawnPopup(pr.x, 2.5, pr.z, '⚾ 全壘打彈反！！', '#fde047');
          }
        }
      }

      for (const e of [...this.enemies]) {
        if (s.hitIds.has(e.id)) continue;
        if (Math.hypot(e.x - s.x, e.z - s.z) <= s.radius + e.radius) {
          s.hitIds.add(e.id);
          if (owner && owner.weaponId === 'hotdog') {
            owner.hotdogFrenzy = Math.min(6, owner.hotdogFrenzy + 1);
            owner.hotdogFrenzyTimer = 3.5;
          }
          const ang = Math.atan2(e.x - s.x, e.z - s.z);
          const back = owner ? this.isAttackFromBehind(owner.x, owner.z, e) : false;
          this.damageEnemy(e, s.damage, Math.sin(ang) * 9, Math.cos(ang) * 9, s.shieldDmg, back, s.weaponId);
        }
      }
      if (s.life <= 0) {
        this.fxRoot.remove(s.mesh);
        this.slashes.splice(i, 1);
      }
    }
  }

  private isAttackFromBehind(atkX: number, atkZ: number, e: EnemyHD): boolean {
    const toAtkX = atkX - e.x;
    const toAtkZ = atkZ - e.z;
    const len = Math.max(0.01, Math.hypot(toAtkX, toAtkZ));
    return (toAtkX / len) * Math.sin(e.facing) + (toAtkZ / len) * Math.cos(e.facing) < -0.25;
  }

  private updateProjectiles(dt: number): void {
    const st = STATIONS[this.save.currentStationId];
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.mesh.rotation.y += dt * 12;

      // 🥟 PARABOLIC DUMPLING MORTAR (flies OVER walls and creates Boiling Steam Zone!)
      if (pr.kind === 'dumpling_mortar') {
        const prog = clamp(1 - pr.life / pr.maxLife, 0, 1);
        pr.x = (pr.startX ?? pr.x) + ((pr.targetX ?? pr.x) - (pr.startX ?? pr.x)) * prog;
        pr.z = (pr.startZ ?? pr.z) + ((pr.targetZ ?? pr.z) - (pr.startZ ?? pr.z)) * prog;
        const arcY = 0.8 + Math.sin(prog * Math.PI) * 6.8;
        pr.mesh.position.set(pr.x, arcY, pr.z);
        if (pr.life <= 0) {
          this.sound.playHit();
          this.triggerShake(0.14, 0.25);
          this.spawnBurst(pr.x, 0.9, pr.z, 0xfef3c7, 22);
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x - pr.x, e.z - pr.z) <= pr.radius + e.radius) {
              this.damageEnemy(e, pr.damage, (e.x - pr.x) * 4, (e.z - pr.z) * 4, pr.shieldDmg, false, 'dumpling');
            }
          }
          // Leave persistent 4.5s Boiling Steam Cloud!
          this.spawnGroundZone('steam', pr.ownerId, 'dumpling', pr.x, pr.z, pr.empowered ? 4.2 : 3.0, 4.5, Math.max(2, Math.round(pr.damage * 0.45)));
          this.fxRoot.remove(pr.mesh);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      // 🥟 ENEMY PARABOLIC MORTARS (Dumpling Imp Soup Bomb & Pastry Puff Frosting Bomb!)
      if (pr.kind === 'enemy_mortar' || pr.kind === 'frosting_bomb') {
        const prog = clamp(1 - pr.life / pr.maxLife, 0, 1);
        pr.x = (pr.startX ?? pr.x) + ((pr.targetX ?? pr.x) - (pr.startX ?? pr.x)) * prog;
        pr.z = (pr.startZ ?? pr.z) + ((pr.targetZ ?? pr.z) - (pr.startZ ?? pr.z)) * prog;
        pr.mesh.position.set(pr.x, 0.8 + Math.sin(prog * Math.PI) * 5.6, pr.z);
        if (pr.life <= 0) {
          this.sound.playHit();
          const isFrost = pr.kind === 'frosting_bomb';
          this.spawnBurst(pr.x, 0.7, pr.z, isFrost ? 0xf472b6 : 0xfef3c7, 14);
          for (const p of this.players) {
            if (!p.active || p.downedTimer > 0) continue;
            if (Math.hypot(p.x - pr.x, p.z - pr.z) <= pr.radius + 0.65) {
              if (p.perfectDodgeWindow > 0) this.triggerPerfectDodge(p);
              else if (p.invulnTimer <= 0) {
                this.damagePlayer(p, pr.damage, (p.x - pr.x) * 6, (p.z - pr.z) * 6, 7.2, 0.55, 1);
              }
            }
          }
          if (isFrost) {
            this.spawnGroundZone('frosting', 0, undefined, pr.x, pr.z, 2.7, 5.0, 1);
          }
          this.fxRoot.remove(pr.mesh);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      // 🍕 ENEMY PIZZA BOOMERANG (Curves back to Pizza Rat!)
      if (pr.kind === 'pizza_boomer' && !pr.returning && pr.life < pr.maxLife * 0.5) {
        pr.returning = true;
        pr.vx = -pr.vx;
        pr.vz = -pr.vz;
      }

      if (pr.kind === 'bagel') {
        const owner = this.players.find((pl) => pl.id === pr.ownerId);
        if (!pr.returning && pr.life < pr.maxLife * 0.55) {
          pr.returning = true;
          pr.hitIds.clear();
        }
        if (pr.returning && owner) {
          const dx = owner.x - pr.x;
          const dz = owner.z - pr.z;
          const d = Math.hypot(dx, dz);
          if (d < 1.35) {
            // 🥯 PERFECT CATCH! Reset cooldown + Empower NEXT Bagel!
            owner.attackCooldown = 0;
            owner.bagelEmpowered = true;
            this.sound.playPickup();
            this.spawnBurst(owner.x, 1.0, owner.z, 0xfde047, 10);
            this.spawnPopup(owner.x, 2.5, owner.z, '🥯 完美接鏢！下發強化！', '#fde047');
            this.fxRoot.remove(pr.mesh);
            this.projectiles.splice(i, 1);
            continue;
          }
          pr.vx = (dx / d) * 17.5;
          pr.vz = (dz / d) * 17.5;
        }
      } else if (pr.kind === 'star' && this.enemies.length > 0) {
        let nearest = this.enemies[0];
        let bestD = Infinity;
        for (const e of this.enemies) {
          const d = Math.hypot(e.x - pr.x, e.z - pr.z);
          if (d < bestD) { bestD = d; nearest = e; }
        }
        if (bestD < 15) {
          pr.vx += ((nearest.x - pr.x) / Math.max(0.1, bestD)) * dt * 34;
          pr.vz += ((nearest.z - pr.z) / Math.max(0.1, bestD)) * dt * 34;
          const spd = Math.hypot(pr.vx, pr.vz);
          if (spd > 16.5) { pr.vx = (pr.vx / spd) * 16.5; pr.vz = (pr.vz / spd) * 16.5; }
        }
      }

      const nextX = pr.x + pr.vx * dt;
      const nextZ = pr.z + pr.vz * dt;

      // 🎨 PAINT ORB WALL BOUNCING!
      if (pr.kind === 'paint_orb' && (pr.bouncesLeft ?? 0) > 0) {
        const hitX = Math.abs(nextX) > st.worldHalfW - 0.5 || this.hitsObstacle(nextX, pr.z, 0.3, st, true);
        const hitZ = Math.abs(nextZ) > st.worldHalfD - 0.5 || this.hitsObstacle(pr.x, nextZ, 0.3, st, true);
        if (hitX) { pr.vx = -pr.vx; pr.bouncesLeft = (pr.bouncesLeft ?? 1) - 1; pr.hitIds.clear(); this.spawnBurst(pr.x, 0.9, pr.z, 0xc084fc, 5); }
        if (hitZ) { pr.vz = -pr.vz; pr.bouncesLeft = (pr.bouncesLeft ?? 1) - 1; pr.hitIds.clear(); this.spawnBurst(pr.x, 0.9, pr.z, 0x38bdf8, 5); }
        pr.x += pr.vx * dt;
        pr.z += pr.vz * dt;
      } else {
        pr.x = nextX;
        pr.z = nextZ;
        const out =
          Math.abs(pr.x) > st.worldHalfW + 1 ||
          Math.abs(pr.z) > st.worldHalfD + 1 ||
          (!pr.returning && this.hitsObstacle(pr.x, pr.z, 0.25, st, true));
        if (out) {
          if (pr.kind === 'bagel') { pr.returning = true; pr.hitIds.clear(); }
          else { this.fxRoot.remove(pr.mesh); this.projectiles.splice(i, 1); continue; }
        }
      }

      pr.mesh.position.set(pr.x, pr.mesh.position.y, pr.z);

      if (pr.owner === 'player') {
        let consumed = false;
        for (const e of [...this.enemies]) {
          if (pr.hitIds.has(e.id)) continue;
          if (Math.hypot(e.x - pr.x, e.z - pr.z) <= pr.radius + e.radius) {
            pr.hitIds.add(e.id);
            const ang = Math.atan2(pr.vx, pr.vz);
            const back = this.isAttackFromBehind(pr.x - pr.vx * 0.1, pr.z - pr.vz * 0.1, e);
            if (pr.kind === 'flame_jet') {
              // Stack Emerald Burning!
              e.burnStacks = Math.min(5, e.burnStacks + 1);
              e.burnTimer = 4.5;
              e.rig.burnFlame.visible = true;
            }
            this.damageEnemy(e, pr.damage, Math.sin(ang) * 5, Math.cos(ang) * 5, pr.shieldDmg, back, pr.weaponId);
            if (pr.kind === 'paint_orb' && (pr.bouncesLeft ?? 0) > 0) {
              // Ricochet off enemy!
              pr.vx = -pr.vx + (Math.random() - 0.5) * 6;
              pr.vz = -pr.vz + (Math.random() - 0.5) * 6;
              pr.bouncesLeft = (pr.bouncesLeft ?? 1) - 1;
            } else if (pr.kind === 'star' || pr.kind === 'flame_jet' || pr.kind === 'paint_orb') {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          this.fxRoot.remove(pr.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
      } else {
        let consumed = false;
        for (const p of this.players) {
          if (!p.active || p.downedTimer > 0) continue;
          if (Math.hypot(p.x - pr.x, p.z - pr.z) <= pr.radius + 0.65) {
            if (p.perfectDodgeWindow > 0) {
              this.triggerPerfectDodge(p);
              consumed = true;
              break;
            } else if (p.invulnTimer <= 0) {
              const ang = Math.atan2(pr.vx, pr.vz);
              this.damagePlayer(p, pr.damage, Math.sin(ang) * 8.5, Math.cos(ang) * 8.5);
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          this.fxRoot.remove(pr.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (pr.life <= 0) {
        this.fxRoot.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateGroundZones(dt: number): void {
    for (let i = this.groundZones.length - 1; i >= 0; i--) {
      const gz = this.groundZones[i];
      gz.life -= dt;
      gz.tickTimer -= dt;
      gz.mesh.rotation.y += dt * (gz.kind === 'glyph' ? 1.8 : 0.6);

      if (gz.tickTimer <= 0) {
        gz.tickTimer = 0.55;
        if (gz.kind === 'steam') {
          this.spawnBurst(gz.x + (Math.random() - 0.5) * gz.radius, 0.5, gz.z + (Math.random() - 0.5) * gz.radius, 0xfef3c7, 3);
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x - gz.x, e.z - gz.z) <= gz.radius + e.radius) {
              e.slowTimer = 1.2; // 45% slow!
              this.damageEnemy(e, gz.damage, 0, 0, 0.4, false, gz.weaponId);
            }
          }
        } else if (gz.kind === 'mustard' || gz.kind === 'frosting') {
          // Enemy slow puddles!
          for (const p of this.players) {
            if (!p.active || p.downedTimer > 0) continue;
            if (Math.hypot(p.x - gz.x, p.z - gz.z) <= gz.radius) {
              p.slowTimer = 0.85;
              if (gz.kind === 'mustard' && p.invulnTimer <= 0) {
                this.damagePlayer(p, 1, 0, 0, 4.2, 0.25, 0);
              }
            }
          }
        } else {
          // 🎨 Magic Paint Glyph: Zaps nearest enemy + heals ally MP!
          for (const p of this.players) {
            if (p.active && Math.hypot(p.x - gz.x, p.z - gz.z) <= gz.radius) {
              p.mp = Math.min(p.maxMp, p.mp + 3);
            }
          }
          const target = this.enemies.find((e) => Math.hypot(e.x - gz.x, e.z - gz.z) <= gz.radius + 3.5);
          if (target) {
            this.spawnBurst(target.x, 1.2, target.z, 0xc084fc, 6);
            this.damageEnemy(target, gz.damage, 0, 0, 0.5, false, gz.weaponId);
          }
        }
      }

      if (gz.life <= 0) {
        this.fxRoot.remove(gz.mesh);
        this.groundZones.splice(i, 1);
      }
    }
  }

  private updateBeamsAndGhosts(dt: number): void {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      const alpha = clamp(b.life / b.maxLife, 0, 1);
      (b.mesh.material as THREE.MeshBasicMaterial).opacity = alpha;
      b.mesh.scale.set(alpha, 1, alpha);
      if (b.life <= 0) {
        this.fxRoot.remove(b.mesh);
        this.beams.splice(i, 1);
      }
    }
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const gh = this.ghosts[i];
      gh.life -= dt;
      (gh.mesh.material as THREE.MeshBasicMaterial).opacity = clamp((gh.life / gh.maxLife) * 0.55, 0, 0.55);
      if (gh.life <= 0) {
        this.fxRoot.remove(gh.mesh);
        this.ghosts.splice(i, 1);
      }
    }
  }

  // ============================================================
  // ENEMIES UPDATE (WITH LIVE DEFORMABLE MOTION + BURN DOT + SLOW!)
  // ============================================================
  private getNearestActivePlayer(x: number, z: number): { p: PlayerHD; dist: number } | null {
    let best: PlayerHD | null = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (!p.active || p.downedTimer > 0) continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best ? { p: best, dist: bestD } : null;
  }

  private updateEnemies(dt: number): void {
    const st = STATIONS[this.save.currentStationId];
    for (const e of [...this.enemies]) {
      e.animTime += dt * 6;
      e.rig.shieldMesh.visible = e.shield > 0;
      if (e.shield > 0) e.rig.shieldMesh.rotation.y += dt * 1.6;
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (e.resistHintCooldown > 0) e.resistHintCooldown = Math.max(0, e.resistHintCooldown - dt);

      // Emerald Burning DoT!
      if (e.burnTimer > 0 && e.burnStacks > 0) {
        e.burnTimer -= dt;
        e.burnTick -= dt;
        e.rig.burnFlame.visible = true;
        e.rig.burnFlame.rotation.y += dt * 8;
        if (e.burnTick <= 0) {
          e.burnTick = 0.65;
          this.damageEnemy(e, e.burnStacks * 2, 0, 0, 0.3, false, 'torch');
          if (e.hp <= 0) continue;
        }
        if (e.burnTimer <= 0) {
          e.burnStacks = 0;
          e.rig.burnFlame.visible = false;
        }
      } else {
        e.rig.burnFlame.visible = false;
      }

      const isSlime = e.type.includes('slime') || e.type === 'boss_cupcake' || e.type === 'pastry_puff';
      const isFlying =
        e.type === 'seagull' ||
        e.type === 'honk_gremlin' ||
        e.type === 'boss_clock_owl' ||
        e.type === 'subway_bat' ||
        e.type === 'cloud_jelly';

      // ENEMY AIRBORNE LAUNCH + GROUND BOUNCE ROLL PHYSICS!
      if (e.posY > 0 || e.velY !== 0) {
        e.velY -= 30 * dt;
        e.posY += e.velY * dt;
        if (e.posY <= 0) {
          e.posY = 0;
          if (e.state === 'jump') {
            // Brooklyn Slime Super Jump Slam impact shockwave!!
            e.state = 'chase';
            e.aiTimer = 1.8;
            this.spawnBurst(e.x, 0.4, e.z, 0x38bdf8, 16);
            for (const p of this.players) {
              if (!p.active || p.downedTimer > 0) continue;
              if (Math.hypot(p.x - e.x, p.z - e.z) < 2.8) {
                if (p.perfectDodgeWindow > 0) this.triggerPerfectDodge(p);
                else if (p.invulnTimer <= 0) {
                  this.damagePlayer(p, e.damage, (p.x - e.x) * 8, (p.z - e.z) * 8, 8.2, 0.6, 1);
                }
              }
            }
          } else if (e.bouncesLeft > 0 && Math.abs(e.velY) > 2.8) {
            e.velY = Math.abs(e.velY) * 0.45;
            e.bouncesLeft--;
            this.spawnBurst(e.x, 0.25, e.z, 0xe2e8f0, 6);
          } else {
            e.velY = 0;
            e.bouncesLeft = 0;
          }
        }
      }
      if (e.tumbleTimer > 0) {
        e.tumbleTimer = Math.max(0, e.tumbleTimer - dt);
        e.tumbleAngle += e.tumbleSpin * dt;
        e.tumbleSpin *= Math.pow(0.3, dt);
        if (e.posY < 0.35) {
          e.tumbleDustTick -= dt;
          if (e.tumbleDustTick <= 0) {
            e.tumbleDustTick = 0.1;
            this.spawnBurst(e.x, 0.2, e.z, 0xe2e8f0, 2);
          }
        }
        if (e.tumbleTimer <= 0) {
          e.tumbleAngle = 0;
          e.tumbleSpin = 0;
        }
      }

      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        e.rig.stunHalo.visible = true;
        e.rig.stunHalo.rotation.z += dt * 6;
        if (e.telegraphRing) e.telegraphRing.visible = false;
        e.rig.body.position.y = e.posY;
        e.rig.body.rotation.z = e.tumbleTimer > 0 ? e.tumbleAngle : 0;
        updateJellycatEnemyMotion(e.rig, this.worldTime + e.id, false, e.rig.body.scale.x >= 0, true, false, isSlime);
        continue;
      } else {
        e.rig.stunHalo.visible = false;
      }

      if (e.hitFlash > 0) {
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.rig.torsoMat.emissive.setHex(0xffffff);
        e.rig.torsoMat.emissiveIntensity = 0.65;
      } else {
        e.rig.torsoMat.emissive.setHex(e.slowTimer > 0 ? 0x38bdf8 : 0x000000);
        e.rig.torsoMat.emissiveIntensity = e.slowTimer > 0 ? 0.25 : 0;
      }

      const found = this.getNearestActivePlayer(e.x, e.z);
      let mvX = 0;
      let mvZ = 0;
      let isMoving = false;
      let facingRight = e.rig.body.scale.x >= 0;

      if (e.tumbleTimer <= 0.1 && found && (e.isBoss || found.dist < 18)) {
        const target = found.p;
        const dx = target.x - e.x;
        const dz = target.z - e.z;
        const dist = Math.max(0.1, found.dist);
        e.facing = lerpAngle(e.facing, Math.atan2(dx, dz), Math.min(1, dt * 10));
        if (Math.abs(dx) > 0.2) facingRight = dx > 0;

        const effSpeed = e.speed * (e.slowTimer > 0 ? 0.55 : 1.0);
        isMoving = true;

        if (e.isBoss) {
          this.updateBossAI(e, target, dt, effSpeed);
          mvX = e.vx;
          mvZ = e.vz;
        } else if (e.type === 'hotdog_hound') {
          // 🌭 HOTDOG HOUND: Telegraphed High-Speed Bull Charge leaving Spicy Mustard Puddles!
          e.aiTimer -= dt;
          if (e.state === 'windup') {
            isMoving = false;
            if (e.aiTimer <= 0) {
              e.state = 'dash';
              e.aiTimer = 0.72;
              this.sound.playSpin();
              this.spawnPopup(e.x, 2.3, e.z, '🌭 芥末暴衝！', '#facc15');
            }
          } else if (e.state === 'dash') {
            mvX = e.dashVx;
            mvZ = e.dashVz;
            if (Math.floor(this.worldTime * 12) % 3 === 0 && this.groundZones.length < 14) {
              this.spawnGroundZone('mustard', 0, undefined, e.x, e.z, 1.45, 3.8, 1);
            }
            if (e.aiTimer <= 0) {
              e.state = 'chase';
              e.aiTimer = 1.9;
            }
          } else {
            mvX = (dx / dist) * effSpeed;
            mvZ = (dz / dist) * effSpeed;
            if (e.aiTimer <= 0 && dist < 11) {
              e.state = 'windup';
              e.aiTimer = 0.55;
              e.dashVx = (dx / dist) * 13.5;
              e.dashVz = (dz / dist) * 13.5;
            }
          }
        } else if (e.type === 'clockwork_gear') {
          // ⚙️ CLOCKWORK GEAR: High-speed Wall-Bouncing Spinning Pinball!!
          e.aiTimer -= dt;
          if (e.state === 'windup') {
            isMoving = false;
            if (e.aiTimer <= 0) {
              e.state = 'spinball';
              e.aiTimer = 2.0;
              this.sound.playSpin();
            }
          } else if (e.state === 'spinball') {
            mvX = e.dashVx;
            mvZ = e.dashVz;
            // Bounce off walls like a pinball!
            const nx = e.x + mvX * dt;
            const nz = e.z + mvZ * dt;
            if (Math.abs(nx) > st.worldHalfW - 1 || this.hitsObstacle(nx, e.z, e.radius, st, false)) {
              e.dashVx = -e.dashVx;
              this.spawnBurst(e.x, 0.9, e.z, 0xfde047, 5);
            }
            if (Math.abs(nz) > st.worldHalfD - 1 || this.hitsObstacle(e.x, nz, e.radius, st, false)) {
              e.dashVz = -e.dashVz;
              this.spawnBurst(e.x, 0.9, e.z, 0xfde047, 5);
            }
            e.rig.body.rotation.z += dt * 16;
            if (e.aiTimer <= 0) {
              e.state = 'chase';
              e.aiTimer = 1.6;
            }
          } else {
            mvX = (dx / dist) * effSpeed;
            mvZ = (dz / dist) * effSpeed;
            if (e.aiTimer <= 0 && dist < 13) {
              e.state = 'windup';
              e.aiTimer = 0.5;
              e.dashVx = (dx / dist) * 12.2;
              e.dashVz = (dz / dist) * 12.2;
            }
          }
        } else if (e.type === 'cloud_jelly') {
          // ☁️ CLOUD JELLYFISH: Teleports with lightning poof + calls down 2 delayed thunder rings!
          e.aiTimer -= dt;
          mvX = (-dz / dist) * effSpeed * 0.7;
          mvZ = (dx / dist) * effSpeed * 0.7;
          if (e.aiTimer <= 0) {
            e.aiTimer = 2.6;
            this.spawnBurst(e.x, 1.2, e.z, 0xc084fc, 12);
            const ang = Math.random() * Math.PI * 2;
            const tx = clamp(target.x + Math.cos(ang) * 6.5, -st.worldHalfW + 2, st.worldHalfW - 2);
            const tz = clamp(target.z + Math.sin(ang) * 6.5, -st.worldHalfD + 2, st.worldHalfD - 2);
            if (!this.hitsObstacle(tx, tz, e.radius, st, false)) {
              e.x = tx;
              e.z = tz;
            }
            this.spawnBurst(e.x, 1.2, e.z, 0xfde047, 12);
            this.spawnPopup(e.x, 2.5, e.z, '⚡ 瞬移落雷！', '#fde047');
            for (let k = 0; k < 2; k++) {
              const rx = clamp(target.x + (k === 0 ? 0 : (Math.random() - 0.5) * 5), -st.worldHalfW + 2, st.worldHalfW - 2);
              const rz = clamp(target.z + (k === 0 ? 0 : (Math.random() - 0.5) * 5), -st.worldHalfD + 2, st.worldHalfD - 2);
              const geo = new THREE.RingGeometry(0.2, 2.1, 20);
              geo.rotateX(-Math.PI / 2);
              const m = new THREE.Mesh(
                geo,
                new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
              );
              m.position.set(rx, 0.08, rz);
              this.fxRoot.add(m);
              this.hazardRings.push({ x: rx, z: rz, radius: 2.1, timer: 1.05, maxTimer: 1.05, damage: e.damage, mesh: m });
            }
          }
        } else if (e.type === 'pastry_puff' || e.type === 'dumpling_imp') {
          // 🧁 PASTRY PUFF / 🥟 DUMPLING IMP: Lobs parabolic frosting/soup mortar bombs!
          if (dist > 8.5) { mvX = (dx / dist) * effSpeed; mvZ = (dz / dist) * effSpeed; }
          else if (dist < 4.5) { mvX = -(dx / dist) * effSpeed * 0.7; mvZ = -(dz / dist) * effSpeed * 0.7; }
          else { mvX = (-dz / dist) * effSpeed * 0.55; mvZ = (dx / dist) * effSpeed * 0.55; }
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && dist < 13) {
            e.aiTimer = 2.3;
            const isFrost = e.type === 'pastry_puff';
            const mesh = new THREE.Mesh(
              new THREE.SphereGeometry(0.45, 10, 8),
              toonMat(isFrost ? 0xf472b6 : 0xfef3c7, isFrost ? 0xfbcfe8 : 0xfde047, 0.45)
            );
            mesh.position.set(e.x, 1.1, e.z);
            this.fxRoot.add(mesh);
            this.projectiles.push({
              id: this.nextId++,
              owner: 'enemy',
              ownerId: e.id,
              kind: isFrost ? 'frosting_bomb' : 'enemy_mortar',
              startX: e.x,
              startZ: e.z,
              targetX: target.x,
              targetZ: target.z,
              x: e.x,
              z: e.z,
              vx: 0,
              vz: 0,
              radius: 2.1,
              damage: e.damage,
              shieldDmg: 0,
              life: 0.78,
              maxLife: 0.78,
              returning: false,
              hitIds: new Set(),
              mesh,
            });
          }
        } else if (e.type === 'subway_bat' || e.type === 'seagull') {
          // 🦇 SUBWAY BAT / 🕊️ SEAGULL: High-altitude hover then fast Dive-Bomb swoop!
          e.aiTimer -= dt;
          if (e.state === 'windup') {
            e.posY = Math.min(2.4, e.posY + dt * 4);
            if (e.aiTimer <= 0) {
              e.state = 'dive';
              e.aiTimer = 0.55;
              e.dashVx = (dx / dist) * 14.0;
              e.dashVz = (dz / dist) * 14.0;
              this.sound.playSwing();
            }
          } else if (e.state === 'dive') {
            e.posY = Math.max(0.2, e.posY - dt * 5);
            mvX = e.dashVx;
            mvZ = e.dashVz;
            if (e.aiTimer <= 0) {
              e.state = 'chase';
              e.aiTimer = 1.8;
            }
          } else {
            mvX = (dx / dist) * effSpeed * 0.75 + (-dz / dist) * effSpeed * 0.55;
            mvZ = (dz / dist) * effSpeed * 0.75 + (dx / dist) * effSpeed * 0.55;
            if (e.aiTimer <= 0 && dist < 11) {
              e.state = 'windup';
              e.aiTimer = 0.52;
            }
          }
        } else if (e.type === 'bagel_crab') {
          // 🦀 BAGEL CRAB: Side-scuttling tank that snaps out with a sudden horizontal claw lunge!
          e.aiTimer -= dt;
          if (e.state === 'dash') {
            mvX = e.dashVx;
            mvZ = e.dashVz;
            if (e.aiTimer <= 0) { e.state = 'chase'; e.aiTimer = 1.7; }
          } else {
            mvX = (-dz / dist) * effSpeed * 0.8 + (dx / dist) * effSpeed * 0.55;
            mvZ = (dx / dist) * effSpeed * 0.8 + (dz / dist) * effSpeed * 0.55;
            if (e.aiTimer <= 0 && dist < 8.5) {
              e.state = 'dash';
              e.aiTimer = 0.38;
              e.dashVx = (dx / dist) * 13.0;
              e.dashVz = (dz / dist) * 13.0;
              this.sound.playSwing();
            }
          }
        } else if (e.type === 'brooklyn_slime') {
          // 💧 BROOKLYN SLIME: High-arc Super Jump Slam with shockwave splash!
          e.aiTimer -= dt;
          if (e.state === 'jump') {
            mvX = e.dashVx;
            mvZ = e.dashVz;
          } else {
            mvX = (dx / dist) * effSpeed * 0.75;
            mvZ = (dz / dist) * effSpeed * 0.75;
            if (e.aiTimer <= 0 && dist < 10) {
              e.state = 'jump';
              e.velY = 11.5;
              e.dashVx = (dx / dist) * 8.2;
              e.dashVz = (dz / dist) * 8.2;
              this.sound.playBoomerang();
            }
          }
        } else if (e.type === 'pizza_rat') {
          // 🍕 PIZZA RAT: Throws curving pepperoni pizza boomerangs!
          mvX = (dx / dist) * effSpeed * 0.85;
          mvZ = (dz / dist) * effSpeed * 0.85;
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && dist < 12) {
            e.aiTimer = 2.2;
            const a = Math.atan2(dx, dz);
            const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.7, 3), toonMat(0xfacc15, 0xef4444, 0.4));
            mesh.rotation.x = Math.PI / 2;
            mesh.position.set(e.x, 0.9, e.z);
            this.fxRoot.add(mesh);
            this.projectiles.push({
              id: this.nextId++,
              owner: 'enemy',
              ownerId: e.id,
              kind: 'pizza_boomer',
              x: e.x,
              z: e.z,
              vx: Math.sin(a) * 10.5,
              vz: Math.cos(a) * 10.5,
              radius: 0.55,
              damage: e.damage,
              shieldDmg: 0,
              life: 1.5,
              maxLife: 1.5,
              returning: false,
              hitIds: new Set(),
              mesh,
            });
          }
        } else if (e.type === 'squirrel' || e.type === 'mascot') {
          // 🐿️ SQUIRREL / 🎭 MASCOT: Skittish 3-way Acorn / Confetti Shotgun spread!
          if (dist < 5.5) { mvX = -(dx / dist) * effSpeed; mvZ = -(dz / dist) * effSpeed; }
          else { mvX = (-dz / dist) * effSpeed * 0.75; mvZ = (dx / dist) * effSpeed * 0.75; }
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && dist < 13) {
            e.aiTimer = 2.0;
            const base = Math.atan2(dx, dz);
            for (const off of [-0.28, 0, 0.28]) {
              const a = base + off;
              const col = e.type === 'squirrel' ? 0xb45309 : 0xf472b6;
              const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), toonMat(col, 0xfde047, 0.35));
              mesh.position.set(e.x, 0.9, e.z);
              this.fxRoot.add(mesh);
              this.projectiles.push({
                id: this.nextId++,
                owner: 'enemy',
                ownerId: e.id,
                kind: e.type === 'squirrel' ? 'acorn' : 'confetti',
                x: e.x,
                z: e.z,
                vx: Math.sin(a) * 9.8,
                vz: Math.cos(a) * 9.8,
                radius: 0.42,
                damage: e.damage,
                shieldDmg: 0,
                life: 1.6,
                maxLife: 1.6,
                returning: false,
                hitIds: new Set(),
                mesh,
              });
            }
          }
        } else if (e.type === 'mummy') {
          // 🩹 MUMMY: Summons golden curse ring beneath the player!
          mvX = (dx / dist) * effSpeed * 0.7;
          mvZ = (dz / dist) * effSpeed * 0.7;
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && dist < 13) {
            e.aiTimer = 2.5;
            const geo = new THREE.RingGeometry(0.2, 2.0, 20);
            geo.rotateX(-Math.PI / 2);
            const m = new THREE.Mesh(
              geo,
              new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
            );
            m.position.set(target.x, 0.08, target.z);
            this.fxRoot.add(m);
            this.hazardRings.push({ x: target.x, z: target.z, radius: 2.0, timer: 1.05, maxTimer: 1.05, damage: e.damage, mesh: m });
          }
        } else if (e.type === 'raccoon' || e.type === 'honk_gremlin' || e.elite) {
          if (dist > 7.0) { mvX = (dx / dist) * effSpeed; mvZ = (dz / dist) * effSpeed; }
          else if (dist < 3.4) { mvX = -(dx / dist) * effSpeed * 0.65; mvZ = -(dz / dist) * effSpeed * 0.65; }
          else { mvX = (-dz / dist) * effSpeed * 0.6; mvZ = (dx / dist) * effSpeed * 0.6; }

          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && dist < 14) {
            e.aiTimer = e.elite ? 1.7 : 2.1;
            const spread = e.elite ? [-0.26, 0, 0.26] : [0];
            const base = Math.atan2(dx, dz);
            for (const off of spread) {
              const a = base + off;
              const mesh = new THREE.Mesh(
                new THREE.TorusGeometry(0.35, 0.1, 8, 14),
                toonMat(e.elite ? 0xfb7185 : 0xfacc15, 0xfde047, 0.45)
              );
              mesh.rotation.x = Math.PI / 2;
              mesh.position.set(e.x, 0.9, e.z);
              this.fxRoot.add(mesh);
              this.projectiles.push({
                id: this.nextId++,
                owner: 'enemy',
                ownerId: e.id,
                kind: 'honk',
                x: e.x,
                z: e.z,
                vx: Math.sin(a) * 9.0,
                vz: Math.cos(a) * 9.0,
                radius: 0.48,
                damage: e.damage,
                shieldDmg: 0,
                life: 1.9,
                maxLife: 1.9,
                returning: false,
                hitIds: new Set(),
                mesh,
              });
            }
          }
        } else {
          mvX = (dx / dist) * effSpeed;
          mvZ = (dz / dist) * effSpeed;
        }
      }

      const stepX = (mvX + e.kbX) * dt;
      const stepZ = (mvZ + e.kbZ) * dt;
      const eFriction = e.tumbleTimer > 0 ? 0.05 : 0.001;
      e.kbX *= Math.pow(eFriction, dt);
      e.kbZ *= Math.pow(eFriction, dt);

      this.moveEntity3D(e, stepX, stepZ, e.radius, st, false);
      e.rig.root.position.set(e.x, 0, e.z);

      // BOUNCY JELLYCAT × SNOBOLL PLUSH MOTION ON EVERY MONSTER & BOSS!!
      updateJellycatEnemyMotion(
        e.rig,
        this.worldTime + e.id * 1.3,
        isMoving && e.state !== 'windup',
        facingRight,
        false,
        e.state === 'windup',
        isSlime
      );

      const hopH = isSlime
        ? Math.abs(Math.sin(e.animTime * 1.25)) * 0.55
        : isFlying
        ? 0.45 + Math.sin(e.animTime) * 0.22
        : isMoving
        ? Math.abs(Math.sin(e.animTime * 1.5)) * 0.16
        : 0;
      e.rig.body.position.y = e.posY > 0.01 ? e.posY : hopH;
      if (e.state !== 'spinball') {
        e.rig.body.rotation.z = e.tumbleTimer > 0 ? e.tumbleAngle : 0;
      }

      if (e.telegraphRing) {
        e.telegraphRing.position.set(e.x, 0.08, e.z);
        e.telegraphRing.visible = e.state === 'windup';
        e.telegraphRing.scale.setScalar(1 + Math.sin(this.worldTime * 20) * 0.16);
      }

      for (const p of this.players) {
        if (!p.active || p.downedTimer > 0) continue;
        if (Math.hypot(p.x - e.x, p.z - e.z) < e.radius + 0.65) {
          if (p.perfectDodgeWindow > 0) this.triggerPerfectDodge(p);
          else if (p.invulnTimer <= 0) {
            const ang = Math.atan2(p.x - e.x, p.z - e.z);
            const isHeavyDash = e.state === 'dash' || e.state === 'spinball' || e.state === 'dive' || e.isBoss;
            this.damagePlayer(
              p,
              e.damage,
              Math.sin(ang) * (isHeavyDash ? 16.5 : 10.5),
              Math.cos(ang) * (isHeavyDash ? 16.5 : 10.5),
              isHeavyDash ? 9.6 : 6.0,
              isHeavyDash ? 0.85 : 0.38,
              isHeavyDash ? 2 : 1
            );
          }
        }
      }
    }
  }

  private updateBossAI(boss: EnemyHD, target: PlayerHD, dt: number, effSpeed: number): void {
    // Final Boss Emperor Rat 3-Phase Weakness Switch (66% & 33%)!
    if (boss.type === 'king_rat') {
      if (!boss.phase2Triggered && boss.hp <= boss.maxHp * 0.66) {
        boss.phase2Triggered = true;
        boss.shield = Math.max(5, boss.maxShield);
        this.triggerShake(0.35, 0.45);
        this.sound.playVictoryFanfare();
        this.spawnBurst(boss.x, 1.8, boss.z, 0x38bdf8, 30);
        this.spawnPopup(boss.x, 3.9, boss.z, '🔄 二階段！弱點切換為【🥯貝果 / 🥟小籠包】！', '#fde047');
        this.spawnBossHazardRings(target, 3);
        this.syncHud();
      } else if (!boss.phase3Triggered && boss.hp <= boss.maxHp * 0.33) {
        boss.phase3Triggered = true;
        boss.shield = Math.max(6, boss.maxShield);
        this.triggerShake(0.4, 0.5);
        this.sound.playVictoryFanfare();
        this.spawnBurst(boss.x, 2.0, boss.z, 0x34d399, 36);
        this.spawnPopup(boss.x, 4.1, boss.z, '🔥 最終三階段！弱點切換為【🎨畫筆 / 🔥火炬】！', '#34d399');
        this.spawnBossHazardRings(target, 4);
        this.syncHud();
      }
    } else if (!boss.phase2Triggered && boss.hp <= boss.maxHp * 0.55) {
      boss.phase2Triggered = true;
      boss.shield = Math.max(4, boss.maxShield);
      this.triggerShake(0.35, 0.45);
      this.sound.playVictoryFanfare();
      this.spawnBurst(boss.x, 1.8, boss.z, 0x38bdf8, 30);
      this.spawnPopup(boss.x, 3.8, boss.z, '🔥 BOSS 狂暴二階段！再生護盾＋天降紅圈！', '#fb7185');
      this.spawnBossHazardRings(target, 3);
      this.syncHud();
    }

    boss.aiTimer -= dt;
    const dx = target.x - boss.x;
    const dz = target.z - boss.z;
    const dist = Math.max(0.1, Math.hypot(dx, dz));

    if (boss.state === 'chase') {
      boss.vx = (dx / dist) * effSpeed;
      boss.vz = (dz / dist) * effSpeed;
      if (boss.aiTimer <= 0) {
        const r = Math.random();
        if (r < 0.42) {
          boss.state = 'windup';
          boss.aiTimer = 0.65;
          boss.vx = 0;
          boss.vz = 0;
          boss.dashVx = (dx / dist) * 14.5;
          boss.dashVz = (dz / dist) * 14.5;
          this.spawnPopup(boss.x, 3.5, boss.z, '⚠️ 魔王紅圈衝刺！(抓時機按 Shift 精準閃避!)', '#fb7185');
        } else if (boss.phase2Triggered && r < 0.72) {
          boss.state = 'shoot';
          boss.aiTimer = 0.6;
          boss.vx = 0;
          boss.vz = 0;
          this.spawnBossHazardRings(target, 4);
          this.spawnPopup(boss.x, 3.5, boss.z, '☄️ 魔王紅圈天降爆擊！', '#fde047');
        } else {
          boss.state = 'shoot';
          boss.aiTimer = 0.5;
          boss.vx = 0;
          boss.vz = 0;
          const base = Math.atan2(dx, dz);
          const count = boss.phase2Triggered ? 10 : 7;
          for (let k = 0; k < count; k++) {
            const a = base + (k * Math.PI * 2) / count;
            const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.6, 3), toonMat(0xfde047, 0xf97316, 0.5));
            mesh.rotation.x = Math.PI / 2;
            mesh.position.set(boss.x, 0.95, boss.z);
            this.fxRoot.add(mesh);
            this.projectiles.push({
              id: this.nextId++,
              owner: 'enemy',
              ownerId: boss.id,
              kind: 'cheese',
              x: boss.x,
              z: boss.z,
              vx: Math.sin(a) * 9.2,
              vz: Math.cos(a) * 9.2,
              radius: 0.5,
              damage: boss.damage,
              shieldDmg: 0,
              life: 2.3,
              maxLife: 2.3,
              returning: false,
              hitIds: new Set(),
              mesh,
            });
          }
          this.sound.playSwing();
        }
      }
    } else if (boss.state === 'windup') {
      boss.vx = 0;
      boss.vz = 0;
      if (boss.aiTimer <= 0) {
        boss.state = 'dash';
        boss.aiTimer = 0.52;
        boss.vx = boss.dashVx;
        boss.vz = boss.dashVz;
        this.sound.playSpin();
      }
    } else {
      if (boss.aiTimer <= 0) {
        boss.state = 'chase';
        boss.aiTimer = boss.phase2Triggered ? 1.15 : 1.55;
      }
    }
  }

  private spawnBossHazardRings(target: PlayerHD, count: number): void {
    const st = STATIONS[this.save.currentStationId];
    const bg = st.bossGate;
    const minX = (bg.zoneMinX ?? -st.worldHalfW + 2) + 1.5;
    const maxX = (bg.zoneMaxX ?? st.worldHalfW - 2) - 1.5;
    const minZ = (bg.zoneMinZ ?? -st.worldHalfD + 2) + 1.5;
    const maxZ = (bg.zoneMaxZ ?? st.worldHalfD - 2) - 1.5;
    for (let i = 0; i < count; i++) {
      const rx = clamp(target.x + (i === 0 ? 0 : (Math.random() - 0.5) * 11), minX, maxX);
      const rz = clamp(target.z + (i === 0 ? 0 : (Math.random() - 0.5) * 9), minZ, maxZ);
      const geo = new THREE.RingGeometry(0.2, 2.3, 24);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      mesh.position.set(rx, 0.08, rz);
      this.fxRoot.add(mesh);
      this.hazardRings.push({ x: rx, z: rz, radius: 2.3, timer: 1.15, maxTimer: 1.15, damage: 2, mesh });
    }
  }

  private updateHazardRings(dt: number): void {
    for (let i = this.hazardRings.length - 1; i >= 0; i--) {
      const h = this.hazardRings[i];
      h.timer -= dt;
      h.mesh.scale.setScalar(0.4 + (1 - h.timer / h.maxTimer) * 0.65);
      if (h.timer <= 0) {
        this.sound.playHit();
        this.spawnBurst(h.x, 1.0, h.z, 0xf97316, 16);
        for (const p of this.players) {
          if (!p.active || p.downedTimer > 0) continue;
          if (Math.hypot(p.x - h.x, p.z - h.z) < h.radius) {
            if (p.perfectDodgeWindow > 0) this.triggerPerfectDodge(p);
            else if (p.invulnTimer <= 0) {
              this.damagePlayer(p, h.damage, (p.x - h.x) * 7, (p.z - h.z) * 7, 9.2, 0.78, 2);
            }
          }
        }
        this.fxRoot.remove(h.mesh);
        this.hazardRings.splice(i, 1);
      }
    }
  }

  private damageEnemy(
    e: EnemyHD,
    amount: number,
    kbX: number,
    kbZ: number,
    shieldDmg: number,
    isBackstab: boolean,
    weaponId?: WeaponId
  ): void {
    let finalDmg = amount;
    let weakHit = false;
    let resisted = false;

    if (weaponId && !this.endlessMode) {
      const weak = this.getEnemyWeakWeapons(e);
      if (weak.ids.includes(weaponId)) {
        weakHit = true;
        finalDmg = Math.round(finalDmg * 2.15);
        shieldDmg = Math.max(shieldDmg * 2, 1.5);
      } else if (e.isBoss || e.elite || e.maxShield > 0) {
        resisted = true;
        finalDmg = Math.max(1, Math.round(finalDmg * 0.55));
        if (e.resistHintCooldown <= 0) {
          e.resistHintCooldown = 2.6;
          this.spawnPopup(e.x, e.isBoss ? 3.8 : 2.6, e.z, `🛡️ 抗性減傷！(弱點：${weak.label})`, '#93c5fd');
        }
      }
    }

    if (e.shield > 0) {
      const effectiveShieldDmg = Math.max(1, Math.round(shieldDmg * (isBackstab ? 2 : 1)));
      if (shieldDmg >= 1 || isBackstab || weakHit) {
        e.shield = Math.max(0, e.shield - effectiveShieldDmg);
        this.spawnBurst(e.x, 1.2, e.z, 0x38bdf8, 10);
        if (isBackstab) this.spawnPopup(e.x, 2.7, e.z, '🗡️ 繞背破盾！', '#38bdf8');
        if (e.shield <= 0) {
          e.stunTimer = 3.0;
          this.save.guardBreaks++;
          this.hitstopTimer = 0.055;
          this.sound.playChestFanfare();
          this.triggerShake(0.2, 0.35);
          this.spawnBurst(e.x, 1.4, e.z, 0x38bdf8, 26);
          this.spawnPopup(e.x, 3.0, e.z, '💎 破防暈眩！！傷害 2 倍！', '#7dd3fc');
        }
      } else {
        finalDmg = Math.max(1, Math.round(finalDmg * 0.35));
        if (e.resistHintCooldown <= 0) {
          e.resistHintCooldown = 2.2;
          this.spawnPopup(e.x, 2.2, e.z, '🛡️ 格擋！換弱點武器或長按Space破盾', '#93c5fd');
        }
      }
    } else if (e.stunTimer > 0) {
      finalDmg = Math.round(finalDmg * 2.0);
    }

    e.hp -= finalDmg;
    e.hitFlash = 0.14;
    e.kbX = e.isBoss ? kbX * 0.18 : kbX;
    e.kbZ = e.isBoss ? kbZ * 0.18 : kbZ;
    if (!e.isBoss && shieldDmg >= 2 && e.tumbleTimer <= 0) {
      e.velY = 8.4;
      e.tumbleTimer = 0.62;
      e.tumbleSpin = (kbX >= 0 ? -1 : 1) * 14;
      e.bouncesLeft = 1;
    }

    if (this.coopActive) this.bondGauge = Math.min(100, this.bondGauge + (e.isBoss ? 2.8 : 4.5));

    this.sound.playHit();
    this.triggerShake(0.08, e.isBoss ? 0.3 : 0.15);
    this.spawnBurst(e.x, 1.0, e.z, weakHit ? 0xfde047 : 0xfef08a, weakHit ? 10 : 6);
    const dmgLabel = weakHit ? `⚡弱點 -${finalDmg}` : resisted ? `-${finalDmg} (抗)` : `-${finalDmg}`;
    const dmgColor = weakHit ? '#fde047' : resisted ? '#94a3b8' : e.stunTimer > 0 ? '#38bdf8' : '#fef08a';
    this.spawnPopup(e.x, e.isBoss ? 3.2 : 2.0, e.z, dmgLabel, dmgColor);

    if (e.hp <= 0) this.defeatEnemy(e);
    else if (e.isBoss) this.syncHud();
  }

  private grantExp(amount: number): void {
    this.save.exp += amount;
    let leveled = false;
    while (this.save.exp >= expForNextLevel(this.save.level) && this.save.level < 30) {
      this.save.exp -= expForNextLevel(this.save.level);
      this.save.level++;
      leveled = true;
    }
    if (leveled) {
      for (const p of this.players) {
        this.refreshPlayerVisuals(p);
        p.hp = p.maxHp;
        p.mp = p.maxMp;
      }
      this.sound.playBadgeFanfare();
      const p1 = this.players[0];
      this.spawnBurst(p1.x, 1.4, p1.z, 0xfde047, 28);
      this.spawnPopup(p1.x, 2.8, p1.z, `⭐ LEVEL UP！升至 Lv.${this.save.level}！`, '#fde047');
      this.performAutoSave(true);
    }
  }

  private defeatEnemy(e: EnemyHD): void {
    const idx = this.enemies.indexOf(e);
    if (idx !== -1) this.enemies.splice(idx, 1);
    this.entityRoot.remove(e.rig.root);
    if (e.telegraphRing) this.fxRoot.remove(e.telegraphRing);

    this.save.totalDefeated++;
    this.grantExp(e.expValue);
    this.sound.playEnemyDefeat();
    this.spawnBurst(e.x, 1.2, e.z, e.isBoss ? 0xfde047 : 0xf472b6, e.isBoss ? 38 : 14);

    const coinMesh = createCoinPickupMesh();
    coinMesh.position.set(e.x + 0.4, 0, e.z);
    this.entityRoot.add(coinMesh);
    this.pickups.push({ kind: 'coin', value: e.coinValue, x: e.x + 0.4, z: e.z, bobPhase: 0, life: 22, mesh: coinMesh });

    if (e.isBoss || e.elite || Math.random() < 0.25) {
      const gemMesh = createCrystalPickupMesh();
      gemMesh.position.set(e.x - 0.4, 0, e.z + 0.2);
      this.entityRoot.add(gemMesh);
      this.pickups.push({ kind: 'crystal', value: e.isBoss ? 3 : 1, x: e.x - 0.4, z: e.z + 0.2, bobPhase: 1.5, life: 24, mesh: gemMesh });
    }
    if (Math.random() < 0.4) {
      const hMesh = createHeartPickupMesh();
      hMesh.position.set(e.x, 0, e.z - 0.4);
      this.entityRoot.add(hMesh);
      this.pickups.push({ kind: 'heart', value: 2, x: e.x, z: e.z - 0.4, bobPhase: 3, life: 20, mesh: hMesh });
    }

    this.syncHud();

    if (this.endlessMode && this.enemies.length === 0) {
      const floor = this.save.endlessFloor;
      this.save.bestEndlessFloor = Math.max(this.save.bestEndlessFloor, floor);
      this.save.coins += 75 + floor * 25;
      this.save.crystals += 2;
      this.grantExp(85 + floor * 30);
      this.save.endlessFloor = floor + 1;
      this.sound.playBadgeFanfare();
      this.performAutoSave(true);
      this.openDialog(
        `🚇 無盡深淵・第 ${floor} 層突破！`,
        [`獲得大量金幣與強化水晶，準備進入第 ${floor + 1} 層！`],
        () => this.startTravel(STATION_ORDER[floor % STATION_ORDER.length], true)
      );
      return;
    }

    if (e.isBoss && !this.endlessMode) {
      this.bossDefeatedInVisit = true;
      const st = STATIONS[this.save.currentStationId];
      if (!this.save.clearedStations.includes(st.id)) this.save.clearedStations.push(st.id);
      const badge = BADGES[st.badgeId];
      if (!this.save.earnedBadges.includes(st.badgeId)) this.save.earnedBadges.push(st.badgeId);
      this.save.coins += this.save.hardMode ? 240 : 120;
      this.save.crystals += this.save.hardMode ? 4 : 2;
      this.performAutoSave(true);
      this.syncHud();
      this.renderSubwayModal();

      if (st.badgeId === 'nyc_key') {
        this.sound.playVictoryFanfare();
        this.openDialog(
          '🔑 紐約傳說誕生！',
          ['下水道起司大帝被徹底打敗！紐約鴿子市長頒發了【🔑 New York City Key】給你！'],
          () => this.showVictoryOverlay()
        );
      } else {
        this.sound.playBadgeFanfare();
        const cnt = this.getStickerCount();
        this.openDialog(`${badge.emoji} 站點大魔王制霸！`, [
          `恭喜擊敗【${e.name}】，獲得【${badge.emoji} ${badge.name}】！（紐約貼紙 ${cnt}/9）`,
          cnt >= 6
            ? '🗽 已集滿 6 枚貼紙！可以按 M 搭 1 號紅線去自由碼頭挑戰最終大魔王，或繼續探索全部 30 枚隱藏代幣！'
            : '按 M 搭紐約地鐵探索其他絨毛街區，也別忘了按 B 去商店鍛造武器＋買 3D 絨毛帽！',
        ]);
      }
    }
  }

  private showVictoryOverlay(): void {
    const cnt = this.getStickerCount();
    this.victorySummaryEl.innerHTML = `
      隊伍等級：<strong>Lv.${this.save.level}</strong> ｜ 貼紙：<strong>${cnt}/9</strong> ｜ 隱藏代幣：<strong>${this.save.foundTokens.length}/30</strong><br/>
      ⚡ 精準閃避：<strong>${this.save.perfectDodges}</strong> 次 ｜ 💥 破防暈眩：<strong>${this.save.guardBreaks}</strong> 次<br/>
      累計遊玩：<strong>${formatPlayTime(this.save.playSeconds)}</strong> ｜ 擊敗怪物：<strong>${this.save.totalDefeated}</strong>
    `;
    this.victoryBadgesEl.innerHTML = BADGE_ORDER.map((id) => {
      const b = BADGES[id];
      const earned = this.save.earnedBadges.includes(id);
      return `<div class="badge-pill ${earned ? 'earned' : 'locked'}"><span>${b.emoji}</span> <b>${b.name}</b></div>`;
    }).join('');
    this.victoryOverlay.classList.remove('hidden');
  }

  private damagePlayer(
    p: PlayerHD,
    amount: number,
    kbX: number,
    kbZ: number,
    launchVy = 5.8,
    tumbleSec = 0.36,
    bounces = 1
  ): void {
    p.hp = Math.max(0, p.hp - amount);
    p.invulnTimer = Math.max(0.95, tumbleSec + 0.35);
    p.hurtExprTimer = Math.max(0.65, tumbleSec + 0.25);
    p.kbX = kbX;
    p.kbZ = kbZ;
    p.velY = Math.max(p.velY, launchVy);
    p.tumbleTimer = Math.max(p.tumbleTimer, tumbleSec);
    p.bouncesLeft = Math.max(p.bouncesLeft, bounces);
    p.tumbleSpin = (kbX >= 0 ? -1 : 1) * (launchVy >= 10 ? 17 : 11);
    this.sound.playPlayerHurt();
    if (this.net.role === 'host' && this.net.connected) {
      this.netEventsQueue.push({ kind: 'sound', sound: 'hurt' });
    }
    this.triggerShake(launchVy >= 10 ? 0.28 : 0.15, launchVy >= 10 ? 0.45 : 0.3);
    this.spawnBurst(p.x, 1.0, p.z, 0xfb7185, launchVy >= 10 ? 15 : 9);
    this.spawnPopup(p.x, 2.2, p.z, `-${amount} ♥`, '#fb7185');

    if (p.hp <= 0) {
      if (this.coopActive) {
        const other = this.players.find((pl) => pl.id !== p.id && pl.active && pl.downedTimer <= 0);
        if (other) {
          p.downedTimer = 12.0;
          p.reviveProgress = 0;
          this.spawnPopup(p.x, 2.5, p.z, '💫 倒地！夥伴快跑進黃金圈救援！', '#fda4af');
          this.syncHud();
          return;
        }
      }
      const st = STATIONS[this.save.currentStationId];
      for (const pl of this.players) {
        if (!pl.active) continue;
        pl.hp = pl.maxHp;
        pl.mp = pl.maxMp;
        pl.downedTimer = 0;
        pl.invulnTimer = 1.6;
        pl.rig.bodyPivot.rotation.z = 0;
        const sp = pl.id === 1 ? st.spawnP1 : st.spawnP2;
        pl.x = sp.x;
        pl.z = sp.z;
      }
      this.spawnPopup(p.x, 2.4, p.z, '回到地鐵口休整滿血！（所有機關與經驗值保留）', '#86efac');
    }
    this.syncHud();
  }

  private updatePickups(dt: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.bobPhase += dt * 4.5;
      pk.life -= dt;
      pk.mesh.position.y = Math.sin(pk.bobPhase) * 0.16;
      pk.mesh.rotation.y += dt * 2.8;
      if (pk.life <= 0) { this.entityRoot.remove(pk.mesh); this.pickups.splice(i, 1); continue; }
      for (const p of this.players) {
        if (!p.active || p.downedTimer > 0) continue;
        if (Math.hypot(p.x - pk.x, p.z - pk.z) < 1.5) {
          this.sound.playPickup();
          if (pk.kind === 'heart') { p.hp = Math.min(p.maxHp, p.hp + pk.value); this.spawnPopup(p.x, 2.2, p.z, `+${pk.value} ♥`, '#4ade80'); }
          else if (pk.kind === 'coin') { this.save.coins += pk.value; this.spawnPopup(p.x, 2.2, p.z, `+${pk.value} 🪙`, '#fde047'); }
          else { this.save.crystals += pk.value; this.spawnPopup(p.x, 2.3, p.z, `+${pk.value} 💎 強化水晶`, '#38bdf8'); }
          this.entityRoot.remove(pk.mesh);
          this.pickups.splice(i, 1);
          this.syncHud();
          break;
        }
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.vy -= 14 * dt;
      pt.mesh.scale.setScalar(clamp(pt.life / pt.maxLife, 0.05, 1));
      if (pt.life <= 0) { this.fxRoot.remove(pt.mesh); this.particles.splice(i, 1); }
    }
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count: number, fromNet = false): void {
    if (!fromNet && this.net.role === 'host' && this.net.connected && this.netEventsQueue.length < 24) {
      this.netEventsQueue.push({ kind: 'burst', x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), z: Number(z.toFixed(1)), color, count });
    }
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x, y, z);
      this.fxRoot.add(m);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 5.2;
      this.particles.push({ mesh: m, vx: Math.cos(a) * spd, vy: 3.0 + Math.random() * 4.5, vz: Math.sin(a) * spd, life: 0.35 + Math.random() * 0.25, maxLife: 0.6 });
    }
  }

  private projectToScreen(x: number, y: number, z: number): { sx: number; sy: number } {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { sx: (v.x * 0.5 + 0.5) * this.container.clientWidth, sy: (-v.y * 0.5 + 0.5) * this.container.clientHeight };
  }

  private spawnPopup(x: number, y: number, z: number, text: string, color: string, fromNet = false): void {
    if (!fromNet && this.net.role === 'host' && this.net.connected && this.netEventsQueue.length < 24) {
      this.netEventsQueue.push({ kind: 'popup', x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), z: Number(z.toFixed(1)), text, color });
    }
    const el = document.createElement('div');
    el.className = 'float-popup';
    el.textContent = text;
    el.style.color = color;
    this.popupLayerEl.appendChild(el);
    this.popups.push({ x, y, z, el, life: 1.15, maxLife: 1.15 });
  }

  private updatePopups(dt: number): void {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y += dt * 1.4;
      const pos = this.projectToScreen(p.x, p.y, p.z);
      p.el.style.transform = `translate(-50%, -50%) translate(${pos.sx}px, ${pos.sy}px)`;
      p.el.style.opacity = `${clamp(p.life / p.maxLife, 0, 1)}`;
      if (p.life <= 0) { p.el.remove(); this.popups.splice(i, 1); }
    }
  }

  private updateInteractBubble(): void {
    const p = this.players[0];
    if (!p || !p.active || p.downedTimer > 0) { this.interactBubbleEl.classList.add('hidden'); return; }
    const st = STATIONS[this.save.currentStationId];
    let text = '';
    let tx = 0;
    let ty = 2.6;
    let tz = 0;

    if (Math.hypot(p.x - st.subwayPos.x, p.z - st.subwayPos.z) < 2.8) { text = '🚇 按 E 打開紐約地鐵圖'; tx = st.subwayPos.x; ty = 3.8; tz = st.subwayPos.z; }
    else if (this.bonusChestPos && !this.bonusChestPos.opened && Math.hypot(p.x - this.bonusChestPos.x, p.z - this.bonusChestPos.z) < 2.5) { text = '🎁 按 E 打開協力黃金寶箱'; tx = this.bonusChestPos.x; tz = this.bonusChestPos.z; }
    else if (this.chestData && !this.chestData.opened && Math.hypot(p.x - this.chestData.x, p.z - this.chestData.z) < 2.5) { text = '✨ 按 E 打開武器寶箱'; tx = this.chestData.x; tz = this.chestData.z; }
    else if (Math.hypot(p.x - st.npc.x, p.z - st.npc.z) < 2.8) { text = `💬 按 E 與 ${st.npc.name} 對話`; tx = st.npc.x; tz = st.npc.z; }
    else if (!this.bossGateUnlocked && Math.hypot(p.x - st.bossGate.x, p.z - st.bossGate.z) < 3.5) {
      const done = this.switches.filter((s) => s.activated).length;
      text = `🔒 需啟動 3 個解謎機關 (${done}/3)`; tx = st.bossGate.x; ty = 3.2; tz = st.bossGate.z;
    }

    if (!text) { this.interactBubbleEl.classList.add('hidden'); return; }
    const pos = this.projectToScreen(tx, ty, tz);
    this.interactBubbleEl.textContent = text;
    this.interactBubbleEl.style.transform = `translate(-50%, -100%) translate(${pos.sx}px, ${pos.sy}px)`;
    this.interactBubbleEl.classList.remove('hidden');
  }

  private renderMinimap(): void {
    const ctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const st = STATIONS[this.save.currentStationId];
    const toX = (wx: number) => ((wx + st.worldHalfW) / (st.worldHalfW * 2)) * w;
    const toY = (wz: number) => ((wz + st.worldHalfD) / (st.worldHalfD * 2)) * h;

    ctx.fillStyle = 'rgba(255, 250, 240, 0.94)';
    ctx.fillRect(0, 0, w, h);

    if (st.movingCars && st.movingCars.length > 0) {
      ctx.fillStyle = '#cbd5e1';
      for (const c of st.movingCars) {
        ctx.fillRect(toX(c.minX), toY(c.z - 1.9), toX(c.maxX) - toX(c.minX), Math.max(4, toY(c.z + 1.9) - toY(c.z - 1.9)));
      }
    }

    const bg = st.bossGate;
    const zMinX = bg.zoneMinX ?? 6;
    const zMaxX = bg.zoneMaxX ?? 30;
    const zMinZ = bg.zoneMinZ ?? 6;
    const zMaxZ = bg.zoneMaxZ ?? 22;
    ctx.fillStyle = this.bossGateUnlocked ? 'rgba(74, 222, 128, 0.16)' : 'rgba(239, 68, 68, 0.18)';
    ctx.fillRect(toX(zMinX), toY(zMinZ), toX(zMaxX) - toX(zMinX), toY(zMaxZ) - toY(zMinZ));

    ctx.fillStyle = '#94a3b8';
    for (const o of this.obstacles) {
      ctx.fillRect(toX(o.x - o.hw), toY(o.z - o.hd), Math.max(2, ((o.hw * 2) / (st.worldHalfW * 2)) * w), Math.max(2, ((o.hd * 2) / (st.worldHalfD * 2)) * h));
    }

    if (!this.bossGateUnlocked) {
      ctx.fillStyle = '#ef4444';
      const gw = Math.max(3, ((bg.hw * 2) / (st.worldHalfW * 2)) * w);
      const gh = Math.max(3, ((bg.hd * 2) / (st.worldHalfD * 2)) * h);
      ctx.fillRect(toX(bg.x - bg.hw), toY(bg.z - bg.hd), gw, gh);
    }

    // Yellow Co-op Pads on minimap so players can spot them easily!
    if (!this.coopChestSpawned) {
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 1.5;
      for (const pad of this.coopPads) {
        ctx.beginPath();
        ctx.arc(toX(pad.x), toY(pad.z), 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.fillStyle = '#4ade80';
    ctx.fillRect(toX(st.subwayPos.x) - 4, toY(st.subwayPos.z) - 4, 8, 8);

    for (const sw of this.switches) {
      ctx.fillStyle = sw.activated ? '#4ade80' : '#fde047';
      ctx.beginPath();
      ctx.arc(toX(sw.x), toY(sw.z), sw.activated ? 3 : 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.chestData && !this.chestData.opened) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(toX(this.chestData.x) - 3, toY(this.chestData.z) - 3, 6, 6);
    }

    for (const e of this.enemies) {
      ctx.fillStyle = e.isBoss ? '#f43f5e' : '#fb7185';
      ctx.beginPath();
      ctx.arc(toX(e.x), toY(e.z), e.isBoss ? 5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const p of this.players) {
      if (!p.active) continue;
      ctx.fillStyle = p.id === 1 ? '#ffffff' : '#38bdf8';
      ctx.strokeStyle = p.id === 1 ? '#ef4444' : '#0284c7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(toX(p.x), toY(p.z), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private triggerShake(duration: number, amp: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeAmp = Math.max(this.shakeAmp, amp);
  }
}
