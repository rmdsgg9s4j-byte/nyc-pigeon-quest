import Peer, { DataConnection } from 'peerjs';
import { PlayerControl } from './input';
import { BadgeId, EnemyType, HatId, StationId, WeaponId } from './types';

export type NetRole = 'offline' | 'host' | 'guest';

export interface NetPlayerState {
  id: 1 | 2;
  active: boolean;
  x: number;
  y: number;
  z: number;
  facing: number;
  facingRight: boolean;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  weaponId: WeaponId;
  weaponLv: number;
  hatId: HatId;
  moving: boolean;
  attackTimer: number;
  attackDuration: number;
  comboStep: number;
  chargeTime: number;
  dashTimer: number;
  whirlwindTimer: number;
  wasSprayingFlame: boolean;
  downedTimer: number;
  hurtExprTimer: number;
  happyExprTimer: number;
  thrownHideTimer: number;
  tumbleTimer: number;
  tumbleAngle: number;
  bagelEmpowered: boolean;
  counterBuffTimer: number;
  invulnTimer: number;
}

export interface NetEnemyState {
  id: number;
  type: EnemyType;
  name: string;
  elite: boolean;
  isBoss: boolean;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  shield: number;
  stunTimer: number;
  slowTimer: number;
  burnStacks: number;
  state: string;
  facingRight: boolean;
  hitFlash: number;
  tumbleTimer: number;
  tumbleAngle: number;
}

export interface NetProjState {
  id: number;
  owner: 'player' | 'enemy';
  kind: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  empowered?: boolean;
}

export interface NetEvent {
  kind: 'popup' | 'burst' | 'sound' | 'toast';
  x?: number;
  y?: number;
  z?: number;
  text?: string;
  color?: string | number;
  count?: number;
  sound?: string;
}

export interface HostSnapshotPacket {
  type: 'snapshot';
  stationId: StationId;
  endlessMode: boolean;
  endlessFloor: number;
  bossGateUnlocked: boolean;
  bossEncounterStarted: boolean;
  activatedSwitches: string[];
  foundTokens: string[];
  chestOpened: boolean;
  bonusChest: { x: number; z: number; opened: boolean } | null;
  level: number;
  exp: number;
  coins: number;
  crystals: number;
  bondGauge: number;
  earnedBadges: BadgeId[];
  unlockedWeapons: WeaponId[];
  weaponLevels: Record<WeaponId, number>;
  snackCount: number;
  players: [NetPlayerState, NetPlayerState];
  enemies: NetEnemyState[];
  projectiles: NetProjState[];
  carsX: number[];
  hazardRings: { x: number; z: number; radius: number; ratio: number }[];
  groundZones: { kind: 'steam' | 'glyph' | 'mustard' | 'frosting'; x: number; z: number; radius: number }[];
  events: NetEvent[];
}

export interface GuestInputPacket {
  type: 'input';
  ctrl: PlayerControl;
}

type WirePacket = HostSnapshotPacket | GuestInputPacket | { type: 'ping' } | { type: 'pong' };

const PEER_PREFIX = 'nyc-pigeon-plush-v2-';

export class NetCoopManager {
  public role: NetRole = 'offline';
  public roomCode = '';
  public connected = false;
  public statusText = '尚未連線（可在本機單人／雙人，或建立房間遠端雙人同樂）';

  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private latestGuestInput: PlayerControl = this.emptyControl();
  private latchedEdges: Partial<Record<keyof PlayerControl, boolean>> = {};
  private onStatusChange?: (status: string, connected: boolean, role: NetRole, code: string) => void;
  private onSnapshot?: (snap: HostSnapshotPacket) => void;
  private onGuestJoined?: () => void;
  private onDisconnected?: () => void;

  constructor(callbacks: {
    onStatusChange?: (status: string, connected: boolean, role: NetRole, code: string) => void;
    onSnapshot?: (snap: HostSnapshotPacket) => void;
    onGuestJoined?: () => void;
    onDisconnected?: () => void;
  }) {
    this.onStatusChange = callbacks.onStatusChange;
    this.onSnapshot = callbacks.onSnapshot;
    this.onGuestJoined = callbacks.onGuestJoined;
    this.onDisconnected = callbacks.onDisconnected;
  }

  private emptyControl(): PlayerControl {
    return {
      dx: 0,
      dz: 0,
      attackPressed: false,
      attackHeld: false,
      attackReleased: false,
      dashPressed: false,
      skillPressed: false,
      interactPressed: false,
      cycleWeaponPressed: false,
      snackPressed: false,
      highFivePressed: false,
      coopUltPressed: false,
    };
  }

  private emitStatus(msg: string): void {
    this.statusText = msg;
    this.onStatusChange?.(msg, this.connected, this.role, this.roomCode);
  }

  public createRoom(): void {
    this.disconnect();
    const digits = Math.floor(1000 + Math.random() * 9000);
    this.roomCode = `NYC-${digits}`;
    this.role = 'host';
    this.connected = false;
    this.emitStatus(`⏳ 正在建立遠端房間 ${this.roomCode}...`);

    const peerId = `${PEER_PREFIX}${digits}`;
    const peer = new Peer(peerId, {
      debug: 0,
    });
    this.peer = peer;

    peer.on('open', () => {
      this.emitStatus(`🟢 房間已建立！把房號【${this.roomCode}】傳給朋友加入（Mac / Windows 皆可）`);
    });

    peer.on('connection', (conn) => {
      if (this.conn && this.conn.open) {
        conn.close();
        return;
      }
      this.conn = conn;
      conn.on('open', () => {
        this.connected = true;
        this.emitStatus(`🎉 遠端夥伴 (2P) 已加入房間 ${this.roomCode}！一起冒險吧！`);
        this.onGuestJoined?.();
      });
      conn.on('data', (raw) => {
        const pkt = raw as WirePacket;
        if (pkt && pkt.type === 'input') {
          this.mergeGuestInput(pkt.ctrl);
        }
      });
      conn.on('close', () => {
        this.connected = false;
        this.conn = null;
        this.latestGuestInput = this.emptyControl();
        this.emitStatus(`🟡 夥伴已離線，房間 ${this.roomCode} 等待重新加入中...`);
        this.onDisconnected?.();
      });
      conn.on('error', () => {
        this.connected = false;
        this.emitStatus(`⚠️ 連線中斷，等待重新連線...`);
      });
    });

    peer.on('error', (err) => {
      this.emitStatus(`⚠️ 連線錯誤：${err.type === 'unavailable-id' ? '房號重疊，請再按一次建立房間' : err.message}`);
    });
  }

  public joinRoom(rawCode: string): void {
    const digits = rawCode.replace(/[^0-9]/g, '').slice(0, 4);
    if (digits.length < 4) {
      this.emitStatus('⚠️ 請輸入完整的 4 位數字房號（例如 NYC-4829 或 4829）');
      return;
    }
    this.disconnect();
    this.roomCode = `NYC-${digits}`;
    this.role = 'guest';
    this.connected = false;
    this.emitStatus(`⏳ 正在連線到房間 ${this.roomCode}...`);

    const peer = new Peer({ debug: 0 });
    this.peer = peer;

    peer.on('open', () => {
      const conn = peer.connect(`${PEER_PREFIX}${digits}`, { reliable: false });
      this.conn = conn;
      conn.on('open', () => {
        this.connected = true;
        this.emitStatus(`🎉 已加入房間 ${this.roomCode}！你現在用 WASD + Space + Shift 操作小藍 (2P)！`);
      });
      conn.on('data', (raw) => {
        const pkt = raw as WirePacket;
        if (pkt && pkt.type === 'snapshot') {
          this.onSnapshot?.(pkt);
        }
      });
      conn.on('close', () => {
        this.connected = false;
        this.conn = null;
        this.role = 'offline';
        this.emitStatus('🔴 房主已關閉房間或斷開連線');
        this.onDisconnected?.();
      });
      conn.on('error', () => {
        this.connected = false;
        this.emitStatus('⚠️ 無法連上房主，請確認房號是否正確');
      });
    });

    peer.on('error', (err) => {
      this.connected = false;
      this.role = 'offline';
      this.emitStatus(`⚠️ 連線失敗：${err.type === 'peer-unavailable' ? '找不到該房間，請確認房主已開啟房間' : err.message}`);
    });
  }

  public disconnect(): void {
    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // ignore
      }
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
    this.role = 'offline';
    this.roomCode = '';
    this.connected = false;
    this.latestGuestInput = this.emptyControl();
    this.latchedEdges = {};
    this.emitStatus('尚未連線（可隨時建立或加入遠端雙人房間）');
  }

  private mergeGuestInput(ctrl: PlayerControl): void {
    this.latestGuestInput.dx = ctrl.dx;
    this.latestGuestInput.dz = ctrl.dz;
    this.latestGuestInput.attackHeld = ctrl.attackHeld;
    const edgeKeys: Array<keyof PlayerControl> = [
      'attackPressed',
      'attackReleased',
      'dashPressed',
      'skillPressed',
      'interactPressed',
      'cycleWeaponPressed',
      'snackPressed',
      'highFivePressed',
      'coopUltPressed',
    ];
    for (const k of edgeKeys) {
      if (ctrl[k]) this.latchedEdges[k] = true;
    }
  }

  public consumeGuestInput(): PlayerControl {
    const out: PlayerControl = {
      ...this.latestGuestInput,
      attackPressed: Boolean(this.latchedEdges.attackPressed),
      attackReleased: Boolean(this.latchedEdges.attackReleased),
      dashPressed: Boolean(this.latchedEdges.dashPressed),
      skillPressed: Boolean(this.latchedEdges.skillPressed),
      interactPressed: Boolean(this.latchedEdges.interactPressed),
      cycleWeaponPressed: Boolean(this.latchedEdges.cycleWeaponPressed),
      snackPressed: Boolean(this.latchedEdges.snackPressed),
      highFivePressed: Boolean(this.latchedEdges.highFivePressed),
      coopUltPressed: Boolean(this.latchedEdges.coopUltPressed),
    };
    this.latchedEdges = {};
    return out;
  }

  public sendGuestInput(ctrl: PlayerControl): void {
    if (this.role !== 'guest' || !this.connected || !this.conn?.open) return;
    this.conn.send({ type: 'input', ctrl } as GuestInputPacket);
  }

  public sendHostSnapshot(snap: HostSnapshotPacket): void {
    if (this.role !== 'host' || !this.connected || !this.conn?.open) return;
    this.conn.send(snap);
  }
}
