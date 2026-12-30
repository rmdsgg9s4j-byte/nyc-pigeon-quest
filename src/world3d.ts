import * as THREE from 'three';
import { getToonGradient, glossyMat, toonMat } from './models3d';
import {
  getBrickTexture,
  getCobbleTexture,
  getGrassTexture,
  getMarbleTexture,
  getSidewalkTexture,
  getSignTexture,
  getWaterTexture,
  getWoodPierTexture,
} from './textures3d';
import { RectObstacle, StationDef } from './types';

export interface AnimatedWorldItem {
  obj: THREE.Object3D;
  kind: 'spin' | 'bob' | 'cloud' | 'water' | 'flame';
  baseY: number;
  speed: number;
  phase: number;
}

export interface CoopPadVisual {
  x: number;
  z: number;
  ring: THREE.Mesh;
  core: THREE.Mesh;
}

export interface SwitchVisual {
  id: string;
  x: number;
  z: number;
  label: string;
  emoji: string;
  activated: boolean;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
}

export interface TokenVisual {
  id: string;
  x: number;
  z: number;
  collected: boolean;
  mesh: THREE.Group;
}

export interface MovingCarRuntime {
  mesh: THREE.Group;
  x: number;
  z: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: 1 | -1;
}

export interface LaserRuntime {
  x: number;
  z: number;
  length: number;
  axis: 'x' | 'z';
  period: number;
  phase: number;
  beam: THREE.Mesh;
  active: boolean;
}

export interface SteamVentRuntime {
  x: number;
  z: number;
  period: number;
  phase: number;
  warnRing: THREE.Mesh;
  plume: THREE.Mesh;
  erupting: boolean;
}

export interface BuiltStationWorld {
  group: THREE.Group;
  obstacles: RectObstacle[];
  animated: AnimatedWorldItem[];
  coopPads: CoopPadVisual[];
  switches: SwitchVisual[];
  tokens: TokenVisual[];
  bossGateMesh: THREE.Group;
  movingCars: MovingCarRuntime[];
  lasers: LaserRuntime[];
  steamVents: SteamVentRuntime[];
  dust: THREE.Points;
}

function createAtmosphericDust(width: number, depth: number, color = 0xfef08a): THREE.Points {
  const count = 110;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * width;
    positions[i * 3 + 1] = 0.6 + Math.random() * 7.5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * depth;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size: 0.22,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

function texturedMat(tex: THREE.Texture, color = 0xffffff): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    map: tex,
    roughness: 0.82,
    metalness: 0.05,
  });
}

function createStylizedTree(x: number, z: number, scale = 1, blossom = false): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.8, 8), toonMat(0x78350f));
  trunk.position.y = 0.9;
  trunk.castShadow = true;
  g.add(trunk);

  const cols = blossom ? [0xf472b6, 0xf9a8d4, 0xfbcfe8] : [0x16a34a, 0x22c55e, 0x4ade80];
  const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.22, 12, 10), toonMat(cols[0]));
  c1.position.set(0, 2.3, 0);
  c1.castShadow = true;
  g.add(c1);
  const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), toonMat(cols[1]));
  c2.position.set(-0.52, 2.8, 0.22);
  g.add(c2);
  const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.88, 12, 10), toonMat(cols[2]));
  c3.position.set(0.52, 2.85, -0.18);
  g.add(c3);
  return g;
}

function createNYCWaterTower(x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const legMat = toonMat(0x334155);
  for (const [lx, lz] of [
    [-0.65, -0.65],
    [0.65, -0.65],
    [-0.65, 0.65],
    [0.65, 0.65],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 6), legMat);
    leg.position.set(lx, 0.9, lz);
    g.add(leg);
  }
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.1, 2.1, 14), toonMat(0x92400e));
  barrel.position.y = 2.65;
  g.add(barrel);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.1, 14), toonMat(0x78350f));
  roof.position.y = 4.2;
  g.add(roof);
  return g;
}

function createFireEscape(x: number, z: number, h: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const iron = toonMat(0x1e293b);
  for (let y = 2.6; y < h - 1.2; y += 2.6) {
    const balc = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.85), iron);
    balc.position.set(0, y, 0.45);
    g.add(balc);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 0.08), iron);
    rail.position.set(0, y + 0.35, 0.85);
    g.add(rail);
    const stair = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.8, 0.3), iron);
    stair.position.set(0, y + 1.3, 0.52);
    stair.rotation.z = y % 5.2 < 2.6 ? 0.58 : -0.58;
    g.add(stair);
  }
  return g;
}

function createYellowCab(x: number, z: number, dir: 1 | -1): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = dir === 1 ? 0 : Math.PI;

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.82, 1.55), toonMat(0xfacc15));
  body.position.y = 0.56;
  body.castShadow = true;
  g.add(body);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.16, 1.58), toonMat(0x1e293b));
  stripe.position.y = 0.52;
  g.add(stripe);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.65, 1.35), glossyMat(0x38bdf8, 130));
  cabin.position.set(-0.08, 1.24, 0);
  cabin.castShadow = true;
  g.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.4), toonMat(0xfacc15));
  roof.position.set(-0.08, 1.58, 0);
  g.add(roof);

  const lightSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.26, 0.38),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
  );
  lightSign.position.set(-0.08, 1.76, 0);
  g.add(lightSign);

  for (const hz of [-0.46, 0.46]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    hl.position.set(1.52, 0.58, hz);
    g.add(hl);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
  wheelGeo.rotateX(Math.PI / 2);
  const wheelMat = toonMat(0x1e293b);
  for (const wx of [-0.95, 0.95]) {
    for (const wz of [-0.76, 0.76]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.32, wz);
      g.add(w);
    }
  }
  return g;
}

function createSubwayEntrance(x: number, z: number, animated: AnimatedWorldItem[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const pit = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 3.0), toonMat(0x1e293b));
  pit.position.y = 0.08;
  g.add(pit);

  const railMat = toonMat(0x00933c);
  for (const sx of [-1.4, 1.4]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 3.0), railMat);
    rail.position.set(sx, 0.52, 0);
    rail.castShadow = true;
    g.add(rail);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.3, 8), toonMat(0x065f46));
    post.position.set(sx, 1.15, 1.4);
    g.add(post);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshBasicMaterial({ color: 0x86efac }));
    globe.position.set(sx, 2.45, 1.4);
    g.add(globe);
  }

  const signTex = getSignTexture('MTA SUBWAY', '搭紐約地鐵 (M)', '#0f172a', '#4ade80', '#ffffff');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.78, 0.18), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, 2.48, 1.4);
  g.add(sign);

  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.36), glossyMat(0x4ade80, 140));
  beacon.position.set(0, 3.45, 0);
  g.add(beacon);
  animated.push({ obj: beacon, kind: 'bob', baseY: 3.45, speed: 3.2, phase: 0 });
  return g;
}

function createStreetLamp(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 4.0, 8), toonMat(0x1e293b));
  pole.position.y = 2.0;
  pole.castShadow = true;
  g.add(pole);

  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  globe.position.y = 4.15;
  g.add(globe);

  const poolGeo = new THREE.CircleGeometry(2.0, 16);
  poolGeo.rotateX(-Math.PI / 2);
  const pool = new THREE.Mesh(
    poolGeo,
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.18, depthWrite: false })
  );
  pool.position.y = 0.04;
  g.add(pool);
  return g;
}

function createTexturedBuilding(
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  brickHex: string,
  windowColor = 0xfef08a,
  signInfo?: { title: string; sub: string; bg: string; border: string; text: string },
  opts?: { fireEscape?: boolean; waterTower?: boolean; awningColor?: number }
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const brickTex = getBrickTexture(brickHex, Math.max(2, Math.round(w / 2)), Math.max(2, Math.round(h / 2)));
  const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), texturedMat(brickTex));
  main.position.y = h / 2;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.48, d + 0.45), toonMat(0x334155));
  cornice.position.y = h + 0.24;
  g.add(cornice);

  const winMat = new THREE.MeshBasicMaterial({ color: windowColor });
  const cols = Math.max(2, Math.floor(w / 1.8));
  const rows = Math.max(2, Math.floor((h - 1.5) / 1.8));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = -w / 2 + ((c + 0.5) * w) / cols;
      const wy = 2.0 + r * 1.75;
      if (wy > h - 0.8) continue;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.16), winMat);
      win.position.set(wx, wy, d / 2 + 0.06);
      g.add(win);
    }
  }

  if (opts?.fireEscape) {
    g.add(createFireEscape(w * 0.22, d / 2, h));
  }
  if (opts?.waterTower) {
    g.add(createNYCWaterTower(-w * 0.22, h + 0.45, 0));
  }
  if (opts?.awningColor) {
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.45, 1.8), toonMat(opts.awningColor));
    awning.position.set(0, 2.5, d / 2 + 0.8);
    awning.rotation.x = 0.22;
    g.add(awning);
  }

  if (signInfo) {
    const tex = getSignTexture(signInfo.title, signInfo.sub, signInfo.bg, signInfo.border, signInfo.text);
    const board = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 1.9, 0.24), new THREE.MeshBasicMaterial({ map: tex }));
    board.position.set(0, Math.min(h - 1.4, 5.2), d / 2 + 0.22);
    g.add(board);
  }
  return g;
}

// ============================================================
// ICONIC 3D NYC LANDMARKS BUILDERS!
// ============================================================
function createGothicBridgeTower(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stoneMat = texturedMat(getCobbleTexture(2, 6), 0xe7e5e4);
  const trimMat = toonMat(0x78716c);

  // Twin side piers + central arch bridge spanning z=-16..16!
  for (const pz of [-13.5, -5.0, 5.0, 13.5]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.8, 16.5, 2.8), stoneMat);
    pier.position.set(0, 8.25, pz);
    pier.castShadow = true;
    g.add(pier);
  }
  // Upper Gothic bridge lintel crown connecting across the roadway & boardwalk!
  const topCrown = new THREE.Mesh(new THREE.BoxGeometry(3.3, 3.6, 30.5), stoneMat);
  topCrown.position.set(0, 16.8, 0);
  g.add(topCrown);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.9, 31.4), trimMat);
  cap.position.set(0, 19.0, 0);
  g.add(cap);

  // Pointed Gothic arch decorative headers over the walkway!
  for (const az of [-9.2, 0, 9.2]) {
    const arch = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.2, 4), trimMat);
    arch.rotation.y = Math.PI / 4;
    arch.position.set(0, 14.5, az);
    g.add(arch);
  }
  return g;
}

function createSuspensionCables(towerX1: number, towerX2: number): THREE.Group {
  const g = new THREE.Group();
  const cableMat = toonMat(0x475569);
  for (const sideZ of [-14.5, -5.2, 5.2, 14.5]) {
    // Diagonal fan cables radiating down from both bridge towers!
    for (const tx of [towerX1, towerX2]) {
      for (const span of [-13, -8.5, -4.5, 4.5, 8.5, 13]) {
        const dx = span;
        const dy = -16.8;
        const len = Math.hypot(dx, dy);
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 6), cableMat);
        cable.position.set(tx + dx / 2, 17.5 + dy / 2, sideZ);
        cable.rotation.z = Math.atan2(dx, -dy);
        g.add(cable);
      }
    }
  }
  return g;
}

function createDetailedStatueOfLiberty(): THREE.Group {
  const liberty = new THREE.Group();
  liberty.position.set(0, -0.5, -31.5);
  liberty.scale.setScalar(1.65);

  // Iconic Star-Fort Pedestal
  const starBase = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 2.2, 10), texturedMat(getMarbleTexture(3, 2), 0xd6d3d1));
  starBase.position.y = 1.1;
  liberty.add(starBase);
  const ped = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.6, 4.4), texturedMat(getMarbleTexture(2, 2), 0xe7e5e4));
  ped.position.y = 4.4;
  liberty.add(ped);

  // Verdigris Copper Draped Robe
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.05, 6.4, 16), toonMat(0x2dd4bf));
  robe.position.y = 9.8;
  liberty.add(robe);
  const sash = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.28, 8, 18), toonMat(0x14b8a6));
  sash.position.set(0, 10.6, 0.15);
  sash.rotation.set(0.65, 0, 0.3);
  liberty.add(sash);

  // Left arm holding stone July IV tablet
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.32), toonMat(0x5eead4));
  tablet.position.set(-1.55, 11.4, 0.65);
  tablet.rotation.z = 0.2;
  liberty.add(tablet);

  // Head + Iconic 7-Spiked Liberty Crown!
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), toonMat(0x5eead4));
  head.position.y = 13.7;
  liberty.add(head);
  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.14, 8, 18), toonMat(0x14b8a6));
  crownBand.rotation.x = Math.PI / 2;
  crownBand.position.y = 14.2;
  liberty.add(crownBand);
  for (let i = -3; i <= 3; i++) {
    const ang = i * 0.34;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.05, 6), toonMat(0x5eead4));
    spike.position.set(Math.sin(ang) * 1.15, 14.6 + Math.cos(ang) * 0.55, 0.2);
    spike.rotation.z = -ang;
    liberty.add(spike);
  }

  // Raised Torch Arm + Golden Rim + Roaring Flame!
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 4.1, 10), toonMat(0x2dd4bf));
  arm.position.set(1.65, 14.5, 0.25);
  arm.rotation.z = -0.18;
  liberty.add(arm);
  const torchDish = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.45, 0.55, 12), glossyMat(0xf59e0b, 150));
  torchDish.position.set(2.02, 16.7, 0.25);
  liberty.add(torchDish);

  return liberty;
}

export function buildStationWorld(
  station: StationDef,
  activatedSwitchIds: string[],
  foundTokenIds: string[]
): BuiltStationWorld {
  const group = new THREE.Group();
  const obstacles: RectObstacle[] = [];
  const animated: AnimatedWorldItem[] = [];
  const coopPads: CoopPadVisual[] = [];
  const switches: SwitchVisual[] = [];
  const tokens: TokenVisual[] = [];
  const movingCars: MovingCarRuntime[] = [];
  const lasers: LaserRuntime[] = [];
  const steamVents: SteamVentRuntime[] = [];

  const W = station.worldHalfW * 2;
  const D = station.worldHalfD * 2;

  // Ground Texture tailored to each NYC Landmark
  let groundTex: THREE.CanvasTexture;
  if (station.id === 'central_park') groundTex = getGrassTexture(14, 10);
  else if (station.id === 'met_museum' || station.id === 'grand_central' || station.id === 'empire_state') {
    groundTex = getMarbleTexture(12, 9);
  } else if (station.id === 'battery_park' || station.id === 'brooklyn_bridge') {
    groundTex = getWoodPierTexture(14, 9);
  } else if (station.id === 'chinatown' || station.id === 'soho_bakery') {
    groundTex = getCobbleTexture(14, 10);
  } else {
    groundTex = getSidewalkTexture(15, 11);
  }

  const groundTint =
    station.id === 'times_square'
      ? 0x64748b
      : station.id === 'soho_bakery'
      ? 0xfff1f2
      : station.id === 'grand_central'
      ? 0xfef9c3
      : station.id === 'empire_state'
      ? 0xffedd5
      : 0xffffff;
  const topMat = texturedMat(groundTex, groundTint);
  const sideMat = toonMat(0x334155);
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(W + 4, 2.5, D + 4),
    [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
  );
  slab.position.set(0, -1.25, 0);
  slab.receiveShadow = true;
  group.add(slab);

  // Avenue Asphalt Lanes precisely matching each station's movingCars!
  if (station.movingCars && station.movingCars.length > 0) {
    for (const cDef of station.movingCars) {
      const roadW = cDef.maxX - cDef.minX + 4;
      const roadCx = (cDef.maxX + cDef.minX) / 2;
      const road = new THREE.Mesh(new THREE.BoxGeometry(roadW, 0.08, 3.8), toonMat(0x1e293b));
      road.position.set(roadCx, 0.04, cDef.z);
      road.receiveShadow = true;
      group.add(road);

      for (let x = cDef.minX; x <= cDef.maxX; x += 3.5) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.24), toonMat(0xfacc15));
        dash.position.set(x, 0.055, cDef.z);
        group.add(dash);
      }

      const startX = cDef.dir === 1 ? cDef.minX + 6 : cDef.maxX - 6;
      const mesh = createYellowCab(startX, cDef.z, cDef.dir);
      group.add(mesh);
      movingCars.push({ ...cDef, x: startX, mesh });
    }
  }

  // Interior Walls styled to match each NYC landmark (hedge, marble colonnade, pagoda stalls, cast-iron, etc.)
  const wallTex =
    station.id === 'central_park'
      ? getWaterTexture(3, 3)
      : station.id === 'met_museum' || station.id === 'grand_central' || station.id === 'empire_state'
      ? getMarbleTexture(3, 2)
      : getBrickTexture(
          station.id === 'chinatown' ? '#991b1b' : station.id === 'soho_bakery' ? '#f472b6' : '#b45309',
          3,
          2
        );

  const wallMat =
    station.id === 'central_park'
      ? new THREE.MeshPhongMaterial({ map: wallTex, color: 0x38bdf8, shininess: 140 })
      : station.id === 'soho_bakery'
      ? toonMat(0xf9a8d4)
      : station.id === 'grand_central'
      ? toonMat(0xfde68a)
      : station.id === 'empire_state'
      ? toonMat(0xfdba74)
      : station.id === 'brooklyn_bridge'
      ? texturedMat(getCobbleTexture(2, 2), 0xd6d3d1)
      : new THREE.MeshToonMaterial({ map: wallTex, gradientMap: getToonGradient() });

  for (const w of station.walls) {
    // In Central Park, the East Island lake border is shimmering water + stone shore instead of a tall wall!
    const isParkLakeWall = station.id === 'central_park' && w.x > 5;
    const h = isParkLakeWall ? 0.45 : station.id === 'central_park' ? 1.4 : 2.9;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w.hw * 2, h, w.hd * 2), wallMat);
    mesh.position.set(w.x, h / 2, w.z);
    mesh.castShadow = !isParkLakeWall;
    mesh.receiveShadow = true;
    group.add(mesh);

    if (!isParkLakeWall) {
      const capColor =
        station.id === 'chinatown'
          ? 0xdc2626
          : station.id === 'soho_bakery'
          ? 0xfdf2f8
          : station.id === 'grand_central'
          ? 0xb45309
          : 0x334155;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w.hw * 2 + 0.28, 0.32, w.hd * 2 + 0.28), toonMat(capColor));
      cap.position.set(w.x, h + 0.14, w.z);
      group.add(cap);
    }
    obstacles.push(w);
  }

  // Glowing Locked Boss Gate — supports BOTH vertical (hw < hd) AND horizontal (hw > hd) orientation!
  const bg = station.bossGate;
  const isHorizontalGate = bg.hw > bg.hd;
  const bossGateMesh = new THREE.Group();
  bossGateMesh.position.set(bg.x, 0, bg.z);
  const span = isHorizontalGate ? bg.hw : bg.hd;
  for (const side of [-span, span]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 4.2, 10), toonMat(0x1e293b));
    pillar.position.set(isHorizontalGate ? side : 0, 2.1, isHorizontalGate ? 0 : side);
    bossGateMesh.add(pillar);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    orb.position.set(isHorizontalGate ? side : 0, 4.35, isHorizontalGate ? 0 : side);
    bossGateMesh.add(orb);
  }
  const barrier = new THREE.Mesh(
    new THREE.BoxGeometry(isHorizontalGate ? bg.hw * 2 : 0.35, 3.6, isHorizontalGate ? 0.35 : bg.hd * 2),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.45 })
  );
  barrier.position.y = 1.8;
  bossGateMesh.add(barrier);
  group.add(bossGateMesh);

  // 3 Quest Switches / Relics!
  for (const sw of station.questSwitches) {
    const activated = activatedSwitchIds.includes(sw.id);
    const swGroup = new THREE.Group();
    swGroup.position.set(sw.x, 0, sw.z);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 0.7, 12), toonMat(0x334155));
    ped.position.y = 0.35;
    ped.castShadow = true;
    swGroup.add(ped);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.58),
      glossyMat(activated ? 0x4ade80 : 0xfde047, 140)
    );
    crystal.position.y = 1.55;
    swGroup.add(crystal);
    animated.push({ obj: crystal, kind: 'bob', baseY: 1.55, speed: 3.4, phase: sw.x });

    const ringGeo = new THREE.RingGeometry(0.95, 1.25, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: activated ? 0x4ade80 : 0xfde047,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    ring.position.y = 0.06;
    swGroup.add(ring);

    group.add(swGroup);
    switches.push({ ...sw, activated, crystal, ring });
  }

  // 3 Hidden NYC Subway Tokens!
  for (const tk of station.hiddenTokens) {
    const collected = foundTokenIds.includes(tk.id);
    const g = new THREE.Group();
    g.position.set(tk.x, 0, tk.z);
    g.visible = !collected;
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 16), glossyMat(0xfde047, 150));
    coin.rotation.x = Math.PI / 2;
    coin.position.y = 0.95;
    g.add(coin);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 18), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    ring.position.y = 0.95;
    g.add(ring);
    animated.push({ obj: coin, kind: 'spin', baseY: 0.95, speed: 3.0, phase: tk.x });
    group.add(g);
    tokens.push({ ...tk, collected, mesh: g });
  }

  // Sweeping Red Security Lasers!
  if (station.lasers) {
    for (const l of station.lasers) {
      const g = new THREE.Group();
      const beamGeo = new THREE.CylinderGeometry(0.11, 0.11, l.length, 8);
      if (l.axis === 'x') beamGeo.rotateZ(Math.PI / 2);
      else beamGeo.rotateX(Math.PI / 2);

      const beam = new THREE.Mesh(
        beamGeo,
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.85 })
      );
      beam.position.set(l.x, 0.95, l.z);
      g.add(beam);

      for (const side of [-1, 1]) {
        const em = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 0.55), toonMat(0x1e293b));
        em.position.set(
          l.x + (l.axis === 'x' ? side * (l.length / 2) : 0),
          0.65,
          l.z + (l.axis === 'z' ? side * (l.length / 2) : 0)
        );
        g.add(em);
      }
      group.add(g);
      lasers.push({ ...l, beam, active: true });
    }
  }

  // Steam Geyser Vents!
  if (station.steamVents) {
    for (const v of station.steamVents) {
      const g = new THREE.Group();
      g.position.set(v.x, 0, v.z);
      const grate = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.1, 0.12, 14), toonMat(0x334155));
      grate.position.y = 0.06;
      g.add(grate);

      const warnGeo = new THREE.RingGeometry(1.1, 1.65, 22);
      warnGeo.rotateX(-Math.PI / 2);
      const warnRing = new THREE.Mesh(
        warnGeo,
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
      );
      warnRing.position.y = 0.09;
      warnRing.visible = false;
      g.add(warnRing);

      const plume = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.25, 3.6, 12),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.72 })
      );
      plume.position.y = 1.85;
      plume.visible = false;
      g.add(plume);

      group.add(g);
      steamVents.push({ ...v, warnRing, plume, erupting: false });
    }
  }

  // Co-op Dual Pads
  for (const padPos of station.coopPads) {
    const g = new THREE.Group();
    g.position.set(padPos.x, 0.06, padPos.z);
    const ringGeo = new THREE.RingGeometry(0.85, 1.18, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    const coreGeo = new THREE.CircleGeometry(0.82, 24);
    coreGeo.rotateX(-Math.PI / 2);
    const core = new THREE.Mesh(
      coreGeo,
      new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.35 })
    );
    core.position.y = -0.01;
    g.add(ring, core);
    group.add(g);
    coopPads.push({ x: padPos.x, z: padPos.z, ring, core });
  }

  // Subway Entrance
  group.add(createSubwayEntrance(station.subwayPos.x, station.subwayPos.z, animated));

  // Perimeter Streetlamps
  for (const lx of [-24, -8, 8, 24]) {
    group.add(createStreetLamp(lx, -19.5));
    group.add(createStreetLamp(lx, 19.5));
  }

  // =========================================================================
  // 10 UNMISTAKABLY ICONIC 3D NEW YORK CITY LANDMARKS!!
  // =========================================================================
  if (station.id === 'bleecker') {
    // Classic West Village Brownstones with Black Fire Escapes & Rooftop NYC Water Towers!
    group.add(createTexturedBuilding(-20, -25.5, 12, 10.5, 5, '#b91c1c', 0xfef08a, undefined, { fireEscape: true, waterTower: true }));
    group.add(
      createTexturedBuilding(
        -4,
        -25.5,
        14,
        12.0,
        5,
        '#991b1b',
        0xfde68a,
        {
          title: "JOE'S PIZZA 🍕",
          sub: 'BLEECKER ST. NYC',
          bg: '#14532d',
          border: '#facc15',
          text: '#ffffff',
        },
        { fireEscape: true, awningColor: 0xdc2626 }
      )
    );
    group.add(createTexturedBuilding(12, -25.5, 13, 10.5, 5, '#c2410c', 0xfef9c3, undefined, { fireEscape: true, waterTower: true }));
    group.add(createTexturedBuilding(24, -25.5, 10, 9.5, 5, '#7c2d12', 0xfef08a, undefined, { awningColor: 0x16a34a }));

    // Cute Checkered Outdoor Pizza Patio Umbrella Tables along the SW courtyard!
    for (const [tx, tz] of [
      [-17, 12],
      [-23, 6],
      [-11, 18],
    ]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.7, 8), toonMat(0x78350f));
      pole.position.set(tx, 1.35, tz);
      group.add(pole);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.9, 8), toonMat(0xef4444));
      umb.position.set(tx, 2.9, tz);
      group.add(umb);
    }
  } else if (station.id === 'central_park') {
    // Blooming Pink Cherry Blossom Trees & Green Park Trees lining the horizon!
    for (let x = -27; x <= 27; x += 5.4) {
      group.add(createStylizedTree(x, -24.5, 1.4, Math.abs(x) % 10.8 < 5.4));
    }
    // Iconic Bethesda Fountain right on the center-west stone plinth (x=-10, z=0)!
    const fountain = new THREE.Group();
    fountain.position.set(-10, 1.4, 0);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.1, 0.65, 18), toonMat(0xe2e8f0));
    basin.position.y = 0.32;
    fountain.add(basin);
    const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.15, 18), glossyMat(0x38bdf8, 160));
    waterDisc.position.y = 0.62;
    fountain.add(waterDisc);
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 2.2, 12), toonMat(0xcbd5e1));
    tier.position.y = 1.6;
    fountain.add(tier);
    const angel = new THREE.Mesh(new THREE.OctahedronGeometry(0.65), glossyMat(0xfde047, 150));
    angel.position.y = 3.1;
    fountain.add(angel);
    animated.push({ obj: angel, kind: 'bob', baseY: 3.1, speed: 2.8, phase: 0 });
    group.add(fountain);

    // Arched Wooden & Cast-Iron Bow Bridge spanning into the East Island Boss Sanctuary (x=10.5, z=0)!
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 6.8), texturedMat(getWoodPierTexture(2, 2)));
    bridgeDeck.position.set(10.5, 0.15, 0);
    group.add(bridgeDeck);
    for (const rz of [-3.3, 3.3]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 0.22), toonMat(0x78350f));
      rail.position.set(10.5, 0.7, rz);
      group.add(rail);
    }
  } else if (station.id === 'chinatown') {
    // Grand Red & Gold Chinatown Pagoda Archway (牌樓) towering over the plaza!
    const arch = new THREE.Group();
    arch.position.set(-14, 0, 12);
    for (const px of [-4.5, 4.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 6.2, 12), toonMat(0xdc2626));
      col.position.set(px, 3.1, 0);
      arch.add(col);
    }
    const roof1 = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.9, 1.8), toonMat(0xb91c1c));
    roof1.position.y = 6.2;
    arch.add(roof1);
    const roof2 = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.75, 1.4), toonMat(0xfacc15));
    roof2.position.y = 7.1;
    arch.add(roof2);
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.2, 0.25),
      new THREE.MeshBasicMaterial({ map: getSignTexture('唐人街・紐約', 'CHINATOWN NYC', '#7f1d1d', '#fde047', '#fde047') })
    );
    plaque.position.set(0, 5.4, 0.95);
    arch.add(plaque);
    group.add(arch);

    // North Tea House Buildings
    group.add(
      createTexturedBuilding(-14, -25.5, 15, 10.0, 5, '#991b1b', 0xfde047, {
        title: '金龍茶樓・小籠包',
        sub: 'CANAL ST. CHINATOWN',
        bg: '#7f1d1d',
        border: '#facc15',
        text: '#fde047',
      })
    );
    group.add(createTexturedBuilding(14, -25.5, 15, 10.0, 5, '#b45309', 0xfef08a));

    // Criss-crossing rows of glowing red lanterns overhead!
    for (let i = -5; i <= 5; i++) {
      for (const lz of [-12, 0, 10]) {
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), toonMat(0xef4444, 0xf97316, 0.85));
        lantern.position.set(i * 5, 6.4, lz);
        group.add(lantern);
        animated.push({ obj: lantern, kind: 'bob', baseY: 6.4, speed: 2.2, phase: i + lz });
      }
    }
  } else if (station.id === 'met_museum') {
    // Iconic Fifth Avenue Met Museum Facade + Red Vertical "THE MET" Banners!
    const facade = new THREE.Mesh(new THREE.BoxGeometry(58, 12, 5), texturedMat(getMarbleTexture(8, 3)));
    facade.position.set(0, 6, -25.5);
    group.add(facade);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(13, 2.6, 0.3),
      new THREE.MeshBasicMaterial({
        map: getSignTexture('THE MET MUSEUM', 'FIFTH AVENUE • NYC', '#991b1b', '#fde047', '#ffffff'),
      })
    );
    board.position.set(0, 8.8, -22.8);
    group.add(board);
    for (let cx = -24; cx <= 24; cx += 6) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 10.5, 12), toonMat(0xf8fafc));
      col.position.set(cx, 5.25, -22.6);
      group.add(col);
      if (Math.abs(cx) === 12 || Math.abs(cx) === 24) {
        const banner = new THREE.Mesh(new THREE.BoxGeometry(2.1, 6.5, 0.16), toonMat(0xdc2626));
        banner.position.set(cx - 3, 5.5, -22.5);
        group.add(banner);
      }
    }
    // Iconic Golden Egyptian Obelisks flanking the Pharaoh Chamber entrance!
    for (const ox of [-10, 10]) {
      const obBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.6), toonMat(0xd97706));
      obBase.position.set(ox, 0.5, -4.2);
      group.add(obBase);
      const obShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, 5.2, 4), glossyMat(0xf59e0b, 140));
      obShaft.rotation.y = Math.PI / 4;
      obShaft.position.set(ox, 3.5, -4.2);
      group.add(obShaft);
      const obTip = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 4), glossyMat(0xfde047, 160));
      obTip.rotation.y = Math.PI / 4;
      obTip.position.set(ox, 6.55, -4.2);
      group.add(obTip);
    }
  } else if (station.id === 'brooklyn_bridge') {
    // Sparkling East River stretching beneath the ENTIRE Suspension Bridge!
    const river = new THREE.Mesh(
      new THREE.BoxGeometry(130, 0.2, 105),
      new THREE.MeshPhongMaterial({ map: getWaterTexture(18, 14), shininess: 145 })
    );
    river.position.set(0, -1.6, 0);
    group.add(river);

    // TWO MASSIVE ICONIC GOTHIC BRIDGE TOWERS + FANNING DIAGONAL SUSPENSION CABLES!!
    group.add(createGothicBridgeTower(-12, 0));
    group.add(createGothicBridgeTower(12.5, 0));
    group.add(createSuspensionCables(-12, 12.5));

    // Distant Sunset Manhattan Skyline silhouette across the East River!
    for (const [bx, bh, bw] of [
      [-26, 16, 6],
      [-18, 22, 6.5],
      [-8, 18, 6],
      [2, 26, 7],
      [14, 20, 6.5],
      [25, 17, 6],
    ]) {
      group.add(createTexturedBuilding(bx, -36, bw, bh, 5, '#4c1d95', 0xfde047));
    }
  } else if (station.id === 'times_square') {
    // Iconic Glowing Red TKTS Glass Staircase right at the North Plaza!
    const tkts = new THREE.Group();
    tkts.position.set(0, 0, -20.5);
    for (let step = 0; step < 7; step++) {
      const stair = new THREE.Mesh(
        new THREE.BoxGeometry(11 - step * 0.4, 0.55, 1.0),
        toonMat(0xef4444, 0xf43f5e, 0.75)
      );
      stair.position.set(0, 0.28 + step * 0.55, 3.0 - step * 0.72);
      tkts.add(stair);
    }
    group.add(tkts);

    // Towering Neon Broadway Jumbotron Billboards + One Times Square Crystal Ball Drop Tower!
    group.add(
      createTexturedBuilding(-20, -25.5, 12, 16, 5, '#1e1b4b', 0x38bdf8, {
        title: 'BROADWAY ★',
        sub: 'TONIGHT LIVE!',
        bg: '#be185d',
        border: '#fde047',
        text: '#ffffff',
      })
    );
    group.add(
      createTexturedBuilding(-4, -25.5, 14, 19, 5, '#312e81', 0xfde047, {
        title: 'TIMES SQUARE',
        sub: 'NEW YORK CITY',
        bg: '#0284c7',
        border: '#facc15',
        text: '#ffffff',
      })
    );
    group.add(
      createTexturedBuilding(14, -25.5, 14, 17, 5, '#1e293b', 0xf472b6, {
        title: 'PLUSH SHOW!',
        sub: '★ NOW PLAYING ★',
        bg: '#7e22ce',
        border: '#38bdf8',
        text: '#fde047',
      })
    );
    // Spinning New Year's Eve Crystal Ball atop One Times Square!
    const ballPole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 6.5, 8), toonMat(0xe2e8f0));
    ballPole.position.set(-4, 22, -24.5);
    group.add(ballPole);
    const crystalBall = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.75, 1),
      glossyMat(0xfef08a, 180)
    );
    crystalBall.position.set(-4, 24.5, -24.5);
    animated.push({ obj: crystalBall, kind: 'spin', baseY: 24.5, speed: 2.2, phase: 0 });
    group.add(crystalBall);
  } else if (station.id === 'soho_bakery') {
    // Pastel Cast-Iron SoHo Boutique Facades + Striped Awnings!
    group.add(createTexturedBuilding(-20, -25.5, 12, 10.0, 5, '#f472b6', 0xfffbeb, undefined, { fireEscape: true, awningColor: 0xfbcfe8 }));
    group.add(
      createTexturedBuilding(
        -4,
        -25.5,
        14,
        11.5,
        5,
        '#ec4899',
        0xfef3c7,
        {
          title: 'SOHO BAKERY 🧁',
          sub: 'PLUSH PATISSERIE',
          bg: '#fdf2f8',
          border: '#ec4899',
          text: '#9d174d',
        },
        { awningColor: 0xf9a8d4 }
      )
    );
    group.add(createTexturedBuilding(13, -25.5, 13, 10.5, 5, '#6ee7b7', 0xfffbeb, undefined, { fireEscape: true, awningColor: 0xfef08a }));
    group.add(createTexturedBuilding(24, -25.5, 10, 9.2, 5, '#fbcfe8', 0xfffbeb));

    // Giant spinning 3D plush cupcake sculpture on the bakery roof!
    const giantCupcake = new THREE.Group();
    giantCupcake.position.set(-4, 12.1, -24.5);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.5, 2.2, 16), toonMat(0xf472b6));
    cup.position.y = 1.1;
    giantCupcake.add(cup);
    const cream = new THREE.Mesh(new THREE.SphereGeometry(2.3, 16, 12), toonMat(0xfff1f2));
    cream.scale.set(1, 0.72, 1);
    cream.position.y = 2.6;
    giantCupcake.add(cream);
    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), glossyMat(0xef4444, 150));
    cherry.position.y = 4.3;
    giantCupcake.add(cherry);
    animated.push({ obj: giantCupcake, kind: 'spin', baseY: 12.1, speed: 1.2, phase: 0 });
    group.add(giantCupcake);
  } else if (station.id === 'grand_central') {
    // Grand Turquoise Zodiac Starry Ceiling Frieze & Sunlit Arched Cathedral Windows!
    const facade = new THREE.Mesh(new THREE.BoxGeometry(58, 13.5, 5), texturedMat(getMarbleTexture(8, 3), 0xfef3c7));
    facade.position.set(0, 6.75, -25.5);
    group.add(facade);
    const starDome = new THREE.Mesh(new THREE.BoxGeometry(54, 4.6, 0.4), toonMat(0x0e7490));
    starDome.position.set(0, 11.2, -22.8);
    group.add(starDome);
    // Glowing arched cathedral windows pouring golden light shafts!
    for (const wx of [-18, -6, 6, 18]) {
      const archWin = new THREE.Mesh(new THREE.BoxGeometry(4.2, 6.8, 0.3), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
      archWin.position.set(wx, 5.2, -22.8);
      group.add(archWin);
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(3.2, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.14, depthWrite: false })
      );
      beam.position.set(wx, 3.8, -16.5);
      beam.rotation.x = 0.52;
      group.add(beam);
    }
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(14, 2.5, 0.35),
      new THREE.MeshBasicMaterial({
        map: getSignTexture('GRAND CENTRAL 🕰️', 'TRACKS 1–42 • NYC', '#134e4a', '#fde047', '#fef9c3'),
      })
    );
    board.position.set(0, 11.0, -22.5);
    group.add(board);

    // FAMOUS 4-FACED GOLDEN OPAL CLOCK ATOP THE CENTRAL BRASS INFORMATION BOOTH (RIGHT IN THE MIDDLE OF THE MAP: x=-3, z=0)!!
    const clockGroup = new THREE.Group();
    clockGroup.position.set(-3, 2.9, 0);
    const brassRing = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 0.6, 8), glossyMat(0xb45309, 140));
    brassRing.position.y = 0.3;
    clockGroup.add(brassRing);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 4.2, 12), glossyMat(0xf59e0b, 150));
    spire.position.y = 2.6;
    clockGroup.add(spire);
    const clockOrb = new THREE.Mesh(new THREE.SphereGeometry(1.25, 16, 14), glossyMat(0xfde047, 170));
    clockOrb.position.y = 5.1;
    clockGroup.add(clockOrb);
    // 4 Glowing Opal Clock Faces!
    for (let f = 0; f < 4; f++) {
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.85, 18), new THREE.MeshBasicMaterial({ color: 0xfffbeb }));
      const a = (f * Math.PI) / 2;
      face.position.set(Math.sin(a) * 1.24, 5.1, Math.cos(a) * 1.24);
      face.rotation.y = a;
      clockGroup.add(face);
    }
    animated.push({ obj: clockOrb, kind: 'bob', baseY: 5.1, speed: 2.0, phase: 0 });
    group.add(clockGroup);
  } else if (station.id === 'empire_state') {
    // Fluffy Cotton-Wool 3D Clouds + Miniature Manhattan Skyscrapers FAR BELOW the 102F Deck!
    const cloudMat = toonMat(0xfffbeb);
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const cx = Math.cos(ang) * 40;
      const cz = Math.sin(ang) * 30;
      const puff = new THREE.Group();
      puff.position.set(cx, -2.5 + (i % 3) * 0.9, cz);
      for (const [ox, oy, r] of [
        [-2.3, 0, 2.7],
        [0, 1.0, 3.5],
        [2.3, 0.2, 2.6],
      ] as [number, number, number][]) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
        s.position.set(ox, oy, 0);
        puff.add(s);
      }
      animated.push({ obj: puff, kind: 'bob', baseY: puff.position.y, speed: 1.2 + (i % 3) * 0.3, phase: i });
      group.add(puff);
    }

    // Miniature Manhattan Skyline peeking up through the clouds far below!
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.25;
      const bx = Math.cos(ang) * 46;
      const bz = Math.sin(ang) * 36;
      const bh = 8 + (i % 4) * 3.5;
      const miniSky = new THREE.Mesh(new THREE.BoxGeometry(4.2, bh, 4.2), toonMat(0x94a3b8));
      miniSky.position.set(bx, -13 + bh / 2, bz);
      group.add(miniSky);
    }

    // Classic Coin-Operated NYC Sightseeing Binoculars along the South Observation Balcony!
    for (const bx of [-16, -8, 8, 16]) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.5, 8), toonMat(0x475569));
      stand.position.set(bx, 0.75, 20.6);
      group.add(stand);
      const bino = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.28, 0.55), glossyMat(0xcbd5e1, 160));
      bino.position.set(bx, 1.55, 20.6);
      group.add(bino);
    }

    // Towering Art Deco Empire State Mast Spire directly behind the North Sky Deck!
    const tower = new THREE.Group();
    tower.position.set(0, 0, -27.5);
    const base = new THREE.Mesh(new THREE.BoxGeometry(12, 9.5, 6), texturedMat(getMarbleTexture(3, 3), 0xfef3c7));
    base.position.y = 4.75;
    tower.add(base);
    const mid = new THREE.Mesh(new THREE.BoxGeometry(7.6, 8.8, 5.0), toonMat(0xfde68a));
    mid.position.y = 12.8;
    tower.add(mid);
    const topTier = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.8, 4.8, 12), glossyMat(0xf59e0b, 150));
    topTier.position.y = 19.0;
    tower.add(topTier);
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.48, 8.2, 10), glossyMat(0xfef08a, 170));
    needle.position.y = 25.0;
    tower.add(needle);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    beacon.position.y = 29.2;
    tower.add(beacon);
    animated.push({ obj: beacon, kind: 'flame', baseY: 29.2, speed: 5.0, phase: 0 });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(13, 2.5, 0.35),
      new THREE.MeshBasicMaterial({
        map: getSignTexture('EMPIRE STATE 🏙️', '102F OBSERVATORY • NYC', '#7c2d12', '#fde047', '#fffbeb'),
      })
    );
    board.position.set(0, 6.4, 3.2);
    tower.add(board);
    group.add(tower);
  } else if (station.id === 'battery_park') {
    // Sparkling New York Harbor Ocean surrounding the Pier!
    const ocean = new THREE.Mesh(
      new THREE.BoxGeometry(140, 0.2, 110),
      new THREE.MeshPhongMaterial({ map: getWaterTexture(18, 14), shininess: 145 })
    );
    ocean.position.set(0, -1.1, 0);
    group.add(ocean);

    // Bobbing White Harbor Sailboats!
    for (const [sx, sz] of [
      [-36, -14],
      [37, -12],
      [-38, 10],
      [39, 8],
    ]) {
      const boat = new THREE.Group();
      boat.position.set(sx, -0.5, sz);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 1.4), toonMat(0xef4444));
      boat.add(hull);
      const sail = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.8, 3), toonMat(0xffffff));
      sail.position.y = 2.3;
      boat.add(sail);
      animated.push({ obj: boat, kind: 'bob', baseY: -0.5, speed: 2.0, phase: sx });
      group.add(boat);
    }

    // MASSIVE, DETAILED 3D STATUE OF LIBERTY facing the Final Boss Altar!
    const liberty = createDetailedStatueOfLiberty();
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.8, 10), toonMat(0xfde047, 0xf97316, 0.95));
    flame.position.set(2.02, 17.8, 0.25);
    liberty.add(flame);
    animated.push({ obj: flame, kind: 'flame', baseY: 17.8, speed: 7, phase: 0 });
    group.add(liberty);
  }

  // Sunlit Floating Soft Dust Motes across the entire plush district!
  const dust = createAtmosphericDust(W, D, station.theme.dustColor);
  group.add(dust);

  return {
    group,
    obstacles,
    animated,
    coopPads,
    switches,
    tokens,
    bossGateMesh,
    movingCars,
    lasers,
    steamVents,
    dust,
  };
}
