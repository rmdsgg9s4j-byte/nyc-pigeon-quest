import * as THREE from 'three';
import { addCelOutlines } from './textures3d';
import { EnemyType, HatId, NpcKind, WeaponId } from './types';

let cachedGradientMap: THREE.DataTexture | null = null;

export function getToonGradient(): THREE.DataTexture {
  if (cachedGradientMap) return cachedGradientMap;
  const colors = new Uint8Array([
    132, 134, 150, 255,
    188, 190, 204, 255,
    232, 234, 242, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  cachedGradientMap = tex;
  return tex;
}

export function toonMat(
  color: number,
  emissive = 0x000000,
  emissiveIntensity = 0
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradient(),
    emissive,
    emissiveIntensity,
  });
}

export function glossyMat(color: number, shininess = 100): THREE.MeshPhongMaterial {
  return new THREE.MeshPhongMaterial({
    color,
    shininess,
    specular: 0xffffff,
  });
}

export function addBlobShadow(parent: THREE.Object3D, radius = 0.55): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 18);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.03;
  m.userData.noOutline = true;
  parent.add(m);
  return m;
}

function addCuteEyes(
  head: THREE.Object3D,
  spacing: number,
  y: number,
  z: number,
  eyeSize = 0.09,
  angry = false,
  glowColor?: number
): void {
  const eyeMat = glowColor
    ? new THREE.MeshBasicMaterial({ color: glowColor })
    : glossyMat(0x111827, 130);
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMat = toonMat(0x1e293b);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeSize, 12, 10), eyeMat);
    eye.position.set(side * spacing, y, z);
    eye.userData.noOutline = true;
    head.add(eye);

    if (!glowColor) {
      const shine = new THREE.Mesh(new THREE.SphereGeometry(eyeSize * 0.4, 8, 8), whiteMat);
      shine.position.set(side * spacing + side * eyeSize * 0.22, y + eyeSize * 0.32, z + eyeSize * 0.72);
      shine.userData.noOutline = true;
      head.add(shine);
    }

    if (angry) {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(eyeSize * 2.2, eyeSize * 0.5, eyeSize * 0.6), browMat);
      brow.position.set(side * spacing, y + eyeSize * 1.15, z + eyeSize * 0.35);
      brow.rotation.z = -side * 0.35;
      brow.userData.noOutline = true;
      head.add(brow);
    }
  }
}

export interface PigeonRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  footL: THREE.Mesh;
  footR: THREE.Mesh;
  scarfTail: THREE.Mesh;
  weaponSlot: THREE.Group;
  hatSlot: THREE.Group;
}

export function createPigeonModel(isP2: boolean): PigeonRig {
  const root = new THREE.Group();
  addBlobShadow(root, 0.58);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const bodyColor = isP2 ? 0xe2e8f0 : 0x94a3b8;
  const bellyColor = isP2 ? 0xffffff : 0xe2e8f0;
  const wingColor = isP2 ? 0x94a3b8 : 0x64748b;
  const scarfColor = isP2 ? 0x38bdf8 : 0xef4444;

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), toonMat(bodyColor));
  body.scale.set(1.0, 1.08, 1.12);
  body.position.set(0, 0.56, 0);
  body.castShadow = true;
  bodyPivot.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), toonMat(bellyColor));
  belly.position.set(0, 0.5, 0.2);
  belly.userData.noOutline = true;
  bodyPivot.add(belly);

  const neckGreen = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 16), toonMat(0x34d399));
  neckGreen.rotation.x = Math.PI / 2;
  neckGreen.position.set(0, 0.94, 0.03);
  neckGreen.userData.noOutline = true;
  bodyPivot.add(neckGreen);

  const neckPurple = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.055, 8, 16), toonMat(0xa855f7));
  neckPurple.rotation.x = Math.PI / 2;
  neckPurple.position.set(0, 0.88, 0.02);
  neckPurple.userData.noOutline = true;
  bodyPivot.add(neckPurple);

  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.085, 10, 18), toonMat(scarfColor));
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 0.81, 0.02);
  scarfRing.castShadow = true;
  bodyPivot.add(scarfRing);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.44), toonMat(scarfColor));
  scarfTail.position.set(0.14, 0.78, -0.34);
  scarfTail.rotation.x = -0.35;
  scarfTail.rotation.y = 0.2;
  bodyPivot.add(scarfTail);

  const head = new THREE.Group();
  head.position.set(0, 1.15, 0.08);
  bodyPivot.add(head);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 16), toonMat(bellyColor));
  headSphere.castShadow = true;
  head.add(headSphere);

  const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 8), toonMat(bodyColor));
  tuft.position.set(0, 0.34, -0.02);
  tuft.rotation.x = -0.35;
  head.add(tuft);

  addCuteEyes(head, 0.14, 0.04, 0.27, 0.075, false);

  const blushMat = toonMat(0xfda4af);
  for (const s of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), blushMat);
    blush.scale.set(1.2, 0.7, 0.6);
    blush.position.set(s * 0.21, -0.05, 0.24);
    blush.userData.noOutline = true;
    head.add(blush);
  }

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 10), toonMat(0xfb923c));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.03, 0.38);
  head.add(beak);

  // Wearable 3D Hat Slot right on top of the pigeon's head!
  const hatSlot = new THREE.Group();
  hatSlot.position.set(0, 0.28, 0);
  head.add(hatSlot);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.34), toonMat(wingColor));
  tail.position.set(0, 0.45, -0.5);
  tail.rotation.x = 0.28;
  bodyPivot.add(tail);

  const wingGeo = new THREE.SphereGeometry(0.24, 12, 10);
  wingGeo.scale(0.45, 1.0, 1.35);

  const wingL = new THREE.Group();
  wingL.position.set(-0.42, 0.62, -0.02);
  const wLMesh = new THREE.Mesh(wingGeo, toonMat(wingColor));
  wLMesh.position.set(-0.08, -0.04, 0);
  wLMesh.castShadow = true;
  wingL.add(wLMesh);
  bodyPivot.add(wingL);

  const wingR = new THREE.Group();
  wingR.position.set(0.42, 0.62, -0.02);
  const wRMesh = new THREE.Mesh(wingGeo, toonMat(wingColor));
  wRMesh.position.set(0.08, -0.04, 0);
  wRMesh.castShadow = true;
  wingR.add(wRMesh);
  bodyPivot.add(wingR);

  const footGeo = new THREE.BoxGeometry(0.16, 0.1, 0.24);
  const footMat = toonMat(0xf97316);
  const footL = new THREE.Mesh(footGeo, footMat);
  footL.position.set(-0.16, 0.09, 0.06);
  bodyPivot.add(footL);

  const footR = new THREE.Mesh(footGeo, footMat);
  footR.position.set(0.16, 0.09, 0.06);
  bodyPivot.add(footR);

  // Add crisp Dragon Quest XI anime cel-outline!
  addCelOutlines(bodyPivot, 1.075, 0x0f172a);

  const weaponSlot = new THREE.Group();
  weaponSlot.position.set(0.46, 0.62, 0.24);
  bodyPivot.add(weaponSlot);

  return { root, bodyPivot, wingL, wingR, footL, footR, scarfTail, weaponSlot, hatSlot };
}

// ============================================================
// WEARABLE 3D HATS (Shop Cosmetics + Stats!)
// ============================================================
export function createHatMesh(hatId: HatId): THREE.Group {
  const g = new THREE.Group();
  switch (hatId) {
    case 'none':
      break;
    case 'nyc_cap': {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        toonMat(0x1d4ed8)
      );
      g.add(dome);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.28), toonMat(0x1e3a8a));
      brim.position.set(0, 0.02, 0.28);
      g.add(brim);
      const logo = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), toonMat(0xffffff));
      logo.position.set(0, 0.14, 0.29);
      g.add(logo);
      break;
    }
    case 'pizza_beret': {
      const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.14, 14), toonMat(0xfacc15));
      beret.position.y = 0.08;
      g.add(beret);
      const crust = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 8, 16), toonMat(0xd97706));
      crust.rotation.x = Math.PI / 2;
      crust.position.y = 0.08;
      g.add(crust);
      const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8), toonMat(0xef4444));
      pep.position.set(0.08, 0.17, 0.05);
      g.add(pep);
      break;
    }
    case 'mage_hat': {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 16), toonMat(0x4c1d95));
      brim.position.y = 0.04;
      g.add(brim);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 14), toonMat(0x6d28d9));
      cone.position.y = 0.36;
      cone.rotation.z = -0.14;
      g.add(cone);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), glossyMat(0xfde047, 130));
      star.position.set(0, 0.24, 0.24);
      g.add(star);
      break;
    }
    case 'broadway_shades': {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.1), glossyMat(0x0f172a, 140));
      bar.position.set(0, -0.22, 0.33);
      g.add(bar);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.12), glossyMat(0xfde047, 130));
      rim.position.set(0, -0.13, 0.33);
      g.add(rim);
      break;
    }
    case 'hero_crown': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.22, 12), glossyMat(0xfde047, 140));
      base.position.y = 0.14;
      g.add(base);
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        const s = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 6), glossyMat(0xfacc15, 130));
        s.position.set(Math.cos(a) * 0.22, 0.31, Math.sin(a) * 0.22);
        g.add(s);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), glossyMat(0xef4444, 140));
      gem.position.set(0, 0.16, 0.28);
      g.add(gem);
      break;
    }
    case 'liberty_crown': {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 8, 16), toonMat(0x2dd4bf));
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.08;
      g.add(band);
      for (let r = -2; r <= 2; r++) {
        const a = r * 0.42;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.32, 6), toonMat(0x5eead4, 0x34d399, 0.35));
        spike.position.set(Math.sin(a) * 0.28, 0.24, 0.15);
        spike.rotation.z = -a;
        g.add(spike);
      }
      break;
    }
  }
  return g;
}

// ============================================================
// 3D WEAPON MESHES (with Golden Upgrade Aura at +5!)
// ============================================================
export function createWeaponMesh(weaponId: WeaponId, upgradeLv = 1): THREE.Group {
  const g = new THREE.Group();
  const maxGlow = upgradeLv >= 5 ? 0.55 : upgradeLv >= 3 ? 0.2 : 0;

  switch (weaponId) {
    case 'baguette': {
      const loaf = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.11, 0.72, 6, 10),
        toonMat(0xd97706, 0xfde047, maxGlow)
      );
      loaf.rotation.x = Math.PI / 4;
      loaf.position.set(0, 0.22, 0.2);
      g.add(loaf);
      const slashMat = toonMat(0xfef3c7);
      for (const offset of [-0.18, 0, 0.18]) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.06), slashMat);
        s.position.set(0, 0.25 + offset * 0.7, 0.23 + offset * 0.7);
        s.rotation.z = 0.4;
        g.add(s);
      }
      break;
    }
    case 'bagel': {
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.1, 10, 18),
        toonMat(0xeab308, 0xfde047, maxGlow)
      );
      torus.rotation.x = Math.PI / 2;
      torus.position.set(0, 0.08, 0.15);
      g.add(torus);
      break;
    }
    case 'hotdog': {
      const bun = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.45, 6, 10), toonMat(0xf59e0b));
      bun.rotation.x = Math.PI / 3;
      bun.position.set(0, 0.16, 0.18);
      g.add(bun);
      const dog = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.07, 0.52, 6, 10),
        toonMat(0xef4444, 0xf97316, maxGlow)
      );
      dog.rotation.x = Math.PI / 3;
      dog.position.set(0, 0.21, 0.21);
      g.add(dog);
      const mustard = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.42), toonMat(0xfacc15));
      mustard.rotation.x = Math.PI / 3;
      mustard.position.set(0, 0.26, 0.22);
      g.add(mustard);
      break;
    }
    case 'dumpling': {
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.16, 12), toonMat(0xd97706));
      basket.position.set(0, 0.12, 0.18);
      g.add(basket);
      const bun = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 12, 10),
        toonMat(0xfef3c7, 0xfde047, maxGlow)
      );
      bun.scale.set(1, 0.85, 1);
      bun.position.set(0, 0.24, 0.18);
      g.add(bun);
      break;
    }
    case 'paintbrush': {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.85, 8), toonMat(0x92400e));
      handle.rotation.x = Math.PI / 4;
      handle.position.set(0, 0.22, 0.2);
      g.add(handle);
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 0.28, 10),
        toonMat(0xc084fc, 0xa855f7, 0.35 + maxGlow)
      );
      tip.rotation.x = Math.PI / 4;
      tip.position.set(0, 0.56, 0.54);
      g.add(tip);
      break;
    }
    case 'torch': {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.055, 0.72, 10), toonMat(0x2dd4bf));
      shaft.rotation.x = Math.PI / 5;
      shaft.position.set(0, 0.22, 0.18);
      g.add(shaft);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.1, 0.14, 10), toonMat(0x5eead4));
      cup.position.set(0, 0.54, 0.38);
      g.add(cup);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.15, 0.34, 10),
        toonMat(0xfde047, 0x34d399, 0.65)
      );
      flame.position.set(0, 0.76, 0.38);
      g.add(flame);
      break;
    }
  }
  return g;
}

// ============================================================
// MONSTERS + 7 UNIQUE STATION BOSSES!
// ============================================================
export interface EnemyRig {
  root: THREE.Group;
  body: THREE.Group;
}

export function isBossType(type: EnemyType): boolean {
  return type.startsWith('boss_') || type === 'king_rat';
}

export function createEnemyModel(type: EnemyType, elite = false): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const isBoss = isBossType(type);
  addBlobShadow(root, isBoss ? 1.25 : elite ? 0.72 : 0.54);

  switch (type) {
    case 'pizza_rat': {
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), toonMat(0x8d7b74));
      torso.scale.set(1, 0.9, 1.2);
      torso.position.set(0, 0.44, 0);
      torso.castShadow = true;
      body.add(torso);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), toonMat(0xf472b6));
        ear.scale.set(1, 1, 0.45);
        ear.position.set(s * 0.32, 0.82, 0.1);
        body.add(ear);
      }
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 10), toonMat(0xbcaaa4));
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, 0.42, 0.56);
      body.add(snout);
      addCuteEyes(body, 0.17, 0.58, 0.42, 0.075, true);
      const slice = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.48, 3), toonMat(0xfacc15));
      slice.rotation.x = Math.PI / 2;
      slice.position.set(0, 0.96, 0.06);
      body.add(slice);
      const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 8), toonMat(0xef4444));
      pep.position.set(0.02, 1.02, 0.05);
      body.add(pep);
      break;
    }
    case 'seagull': {
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), toonMat(0xf8fafc));
      torso.scale.set(0.95, 0.85, 1.25);
      torso.position.set(0, 0.95, 0);
      torso.castShadow = true;
      body.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), toonMat(0xffffff));
      head.position.set(0, 1.22, 0.25);
      body.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 8), toonMat(0xfacc15));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 1.18, 0.58);
      body.add(beak);
      addCuteEyes(body, 0.13, 1.28, 0.45, 0.065, true);
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.34), toonMat(0x94a3b8));
        wing.position.set(s * 0.56, 1.02, 0);
        wing.rotation.z = s * 0.22;
        body.add(wing);
      }
      break;
    }
    case 'squirrel': {
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), toonMat(0xd97706));
      torso.position.set(0, 0.44, 0);
      torso.castShadow = true;
      body.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), toonMat(0xea580c));
      head.position.set(0, 0.85, 0.08);
      body.add(head);
      const tail1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), toonMat(0xfb923c));
      tail1.position.set(0, 0.82, -0.48);
      body.add(tail1);
      addCuteEyes(body, 0.13, 0.9, 0.32, 0.065, true);
      break;
    }
    case 'raccoon': {
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), toonMat(0x94a3b8));
      torso.position.set(0, 0.48, 0);
      torso.castShadow = true;
      body.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), toonMat(0xcbd5e1));
      head.position.set(0, 0.94, 0.06);
      body.add(head);
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.22), toonMat(0x1e293b));
      mask.position.set(0, 0.97, 0.28);
      body.add(mask);
      addCuteEyes(body, 0.14, 0.98, 0.38, 0.065, true);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.08, 14), glossyMat(0x94a3b8, 110));
      lid.position.set(0, 1.28, 0.04);
      lid.rotation.z = 0.12;
      body.add(lid);
      break;
    }
    case 'dumpling_imp': {
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), toonMat(0xf43f5e));
      torso.position.set(0, 0.48, 0);
      torso.castShadow = true;
      body.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 12), toonMat(0xfda4af));
      head.position.set(0, 0.92, 0.04);
      body.add(head);
      addCuteEyes(body, 0.13, 0.96, 0.3, 0.07, true);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.22, 14), toonMat(0xd97706));
      hat.position.set(0, 1.24, 0.04);
      body.add(hat);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), toonMat(0xfef3c7));
      bun.position.set(0, 1.4, 0.04);
      body.add(bun);
      break;
    }
    case 'mummy': {
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.44, 8, 12), toonMat(0xfef3c7));
      torso.position.set(0, 0.56, 0);
      torso.castShadow = true;
      body.add(torso);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.16), toonMat(0x0f172a));
      slit.position.set(0, 0.96, 0.24);
      body.add(slit);
      addCuteEyes(body, 0.12, 0.96, 0.33, 0.06, false, 0xfde047);
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 8, 14), glossyMat(0xfacc15, 110));
      crown.rotation.x = Math.PI / 2;
      crown.position.set(0, 1.15, 0);
      body.add(crown);
      break;
    }
    case 'brooklyn_slime': {
      const slimeMat = glossyMat(0x38bdf8, 140);
      const base = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 14), slimeMat);
      base.scale.set(1.08, 0.85, 1.08);
      base.position.set(0, 0.44, 0);
      base.castShadow = true;
      body.add(base);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 14), slimeMat);
      tip.position.set(0, 0.96, 0);
      body.add(tip);
      const wMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const pMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      for (const s of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), wMat);
        w.position.set(s * 0.18, 0.54, 0.44);
        w.userData.noOutline = true;
        body.add(w);
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), pMat);
        p.position.set(s * 0.18, 0.54, 0.55);
        p.userData.noOutline = true;
        body.add(p);
      }
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toonMat(0xef4444));
      cap.position.set(0, 0.94, 0);
      body.add(cap);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.28), toonMat(0x1e293b));
      brim.position.set(0, 0.94, -0.28);
      body.add(brim);
      break;
    }
    case 'mascot': {
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), toonMat(0x2563eb));
      torso.position.set(0, 0.5, 0);
      torso.castShadow = true;
      body.add(torso);
      const bigHead = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), toonMat(0xef4444));
      bigHead.position.set(0, 1.12, 0);
      bigHead.castShadow = true;
      body.add(bigHead);
      addCuteEyes(body, 0.17, 1.2, 0.44, 0.08, false);
      const bowtie = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.14), toonMat(0xfacc15));
      bowtie.position.set(0, 0.72, 0.38);
      body.add(bowtie);
      break;
    }
    case 'honk_gremlin': {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.7, 0.78), toonMat(0xfacc15));
      cube.position.set(0, 0.48, 0);
      cube.castShadow = true;
      body.add(cube);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.2), toonMat(0xffffff, 0xfde047, 0.4));
      roof.position.set(0, 0.92, 0);
      body.add(roof);
      addCuteEyes(body, 0.16, 0.59, 0.42, 0.07, true);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 10), glossyMat(0xf59e0b, 110));
      horn.rotation.x = -Math.PI / 2;
      horn.position.set(0.42, 0.54, 0.32);
      body.add(horn);
      break;
    }

    // ==================== 7 UNIQUE STATION BOSSES ====================
    case 'boss_mozzarella': {
      // Bleecker St. Boss: Don Mozzarella (Tuxedo Fedora Mafia Rat!)
      const suit = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 14), toonMat(0x1e293b));
      suit.position.set(0, 0.95, 0);
      suit.castShadow = true;
      body.add(suit);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.65, 0.15), toonMat(0xef4444));
      tie.position.set(0, 1.0, 0.88);
      body.add(tie);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 14), toonMat(0x8d7b74));
      head.position.set(0, 1.95, 0.1);
      body.add(head);
      const fedoraBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 16), toonMat(0x0f172a));
      fedoraBrim.position.set(0, 2.48, 0.1);
      body.add(fedoraBrim);
      const fedoraTop = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.46, 14), toonMat(0x0f172a));
      fedoraTop.position.set(0, 2.74, 0.1);
      body.add(fedoraTop);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.12, 14), toonMat(0xfacc15));
      band.position.set(0, 2.58, 0.1);
      body.add(band);
      addCuteEyes(body, 0.24, 2.02, 0.66, 0.11, true, 0xfef08a);
      // Giant Pizza Paddle!
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 1.4), toonMat(0xd97706));
      paddle.position.set(1.05, 1.2, 0.55);
      paddle.rotation.x = -0.35;
      body.add(paddle);
      break;
    }

    case 'boss_trashpanda': {
      // Central Park Boss: General Trashpanda!
      const torso = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 14), toonMat(0x64748b));
      torso.position.set(0, 1.0, 0);
      torso.castShadow = true;
      body.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 14), toonMat(0xcbd5e1));
      head.position.set(0, 2.0, 0.08);
      body.add(head);
      const mask = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.34, 0.35), toonMat(0x0f172a));
      mask.position.set(0, 2.05, 0.5);
      body.add(mask);
      addCuteEyes(body, 0.26, 2.06, 0.72, 0.11, true, 0xfde047);
      // Giant Trash Lid Shield on left arm
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.14, 16), glossyMat(0x94a3b8, 120));
      shield.rotation.z = Math.PI / 2;
      shield.position.set(-1.15, 1.1, 0.35);
      body.add(shield);
      // Helmet!
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), toonMat(0x15803d));
      helm.position.set(0, 2.25, 0.08);
      body.add(helm);
      break;
    }

    case 'boss_wok': {
      // Chinatown Boss: Wok Master Imp!
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 14), toonMat(0xdc2626));
      torso.position.set(0, 0.95, 0);
      torso.castShadow = true;
      body.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 14), toonMat(0xfda4af));
      head.position.set(0, 1.95, 0.06);
      body.add(head);
      addCuteEyes(body, 0.24, 2.02, 0.62, 0.11, true, 0xfde047);
      // 3-Tier Golden Bamboo Steamer Tower Hat!
      for (let t = 0; t < 3; t++) {
        const tier = new THREE.Mesh(new THREE.CylinderGeometry(0.55 - t * 0.08, 0.58 - t * 0.08, 0.3, 14), toonMat(0xd97706));
        tier.position.set(0, 2.55 + t * 0.32, 0.06);
        body.add(tier);
      }
      // Flaming Wok!
      const wok = new THREE.Mesh(new THREE.SphereGeometry(0.65, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glossyMat(0x1e293b, 120));
      wok.position.set(1.05, 1.35, 0.45);
      body.add(wok);
      break;
    }

    case 'boss_pharaoh': {
      // The Met Boss: Pharaoh Mummy King!
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 1.1, 8, 14), toonMat(0xfef3c7));
      torso.position.set(0, 1.2, 0);
      torso.castShadow = true;
      body.add(torso);
      // Blue & Gold Pharaoh Nemes Headdress
      const nemes = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.4, 6), toonMat(0x1d4ed8));
      nemes.position.set(0, 2.25, -0.05);
      body.add(nemes);
      const goldBand = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.14, 8, 16), glossyMat(0xfacc15, 140));
      goldBand.rotation.x = Math.PI / 2;
      goldBand.position.set(0, 2.45, 0.05);
      body.add(goldBand);
      addCuteEyes(body, 0.24, 2.15, 0.68, 0.11, true, 0x38bdf8);
      // Golden Ankh Staff
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 8), glossyMat(0xfacc15, 130));
      staff.position.set(1.08, 1.3, 0.35);
      body.add(staff);
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 14), glossyMat(0xfde047, 140));
      loop.position.set(1.08, 2.65, 0.35);
      body.add(loop);
      break;
    }

    case 'boss_king_slime': {
      // Brooklyn Bridge Boss: KING BROOKLYN SLIME (Ultimate Dragon Quest Homage!!)
      const sMat = glossyMat(0x0ea5e9, 150);
      const base = new THREE.Mesh(new THREE.SphereGeometry(1.28, 20, 18), sMat);
      base.scale.set(1.12, 0.88, 1.12);
      base.position.set(0, 1.05, 0);
      base.castShadow = true;
      body.add(base);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.1, 18), sMat);
      tip.position.set(0, 2.25, 0);
      body.add(tip);
      // Giant glossy DQ King Slime eyes & wide happy mouth!
      const wMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const pMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      for (const s of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), wMat);
        w.position.set(s * 0.42, 1.25, 1.15);
        w.userData.noOutline = true;
        body.add(w);
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), pMat);
        p.position.set(s * 0.42, 1.25, 1.38);
        p.userData.noOutline = true;
        body.add(p);
      }
      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 8, 16, Math.PI), toonMat(0xef4444));
      smile.rotation.z = Math.PI;
      smile.position.set(0, 0.82, 1.25);
      body.add(smile);
      // Golden King Crown + Backwards Brooklyn Cap Brim!
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.52, 0.52, 12), glossyMat(0xfde047, 140));
      crown.position.set(0, 2.65, 0);
      body.add(crown);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.65), toonMat(0xef4444));
      brim.position.set(0, 2.45, -0.62);
      body.add(brim);
      break;
    }

    case 'boss_cabbot': {
      // Times Square Boss: Mega Cab-Bot 9000!
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.6, 1.7), toonMat(0xfacc15));
      chassis.position.set(0, 1.1, 0);
      chassis.castShadow = true;
      body.add(chassis);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.18), glossyMat(0x38bdf8, 140));
      visor.position.set(0, 1.45, 0.84);
      body.add(visor);
      addCuteEyes(body, 0.36, 1.45, 0.95, 0.12, true, 0xef4444);
      const taxiTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.55), toonMat(0xffffff, 0xfde047, 0.7));
      taxiTop.position.set(0, 2.15, 0);
      body.add(taxiTop);
      for (const sx of [-1.25, 1.25]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.6), toonMat(0x1e293b));
        arm.position.set(sx, 1.1, 0.2);
        body.add(arm);
      }
      break;
    }

    case 'king_rat': {
      // Battery Park Final Boss: Emperor Rat of NYC!
      const torso = new THREE.Mesh(new THREE.SphereGeometry(1.05, 18, 16), toonMat(0x64748b));
      torso.position.set(0, 1.05, 0);
      torso.castShadow = true;
      body.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.76, 14, 12), toonMat(0xcbd5e1));
      belly.position.set(0, 0.98, 0.48);
      belly.userData.noOutline = true;
      body.add(belly);
      const cape = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.6, 14, 1, true, Math.PI * 0.55, Math.PI * 0.9), toonMat(0x7e22ce));
      cape.position.set(0, 0.95, -0.2);
      cape.rotation.y = Math.PI;
      body.add(cape);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.72, 18, 16), toonMat(0x64748b));
      head.position.set(0, 2.08, 0.12);
      body.add(head);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), toonMat(0xf472b6));
        ear.scale.set(1, 1, 0.42);
        ear.position.set(s * 0.58, 2.48, 0.08);
        body.add(ear);
      }
      addCuteEyes(body, 0.28, 2.18, 0.76, 0.13, true, 0xfef08a);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.38, 0.38, 12), glossyMat(0xfde047, 140));
      crown.position.set(0, 2.86, 0.1);
      body.add(crown);
      const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.15), glossyMat(0xef4444, 140));
      ruby.position.set(0, 2.88, 0.56);
      body.add(ruby);
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), glossyMat(0xd97706, 100));
      staff.position.set(1.12, 1.3, 0.32);
      body.add(staff);
      const cheeseTop = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.62, 3), toonMat(0xfde047, 0xfacc15, 0.35));
      cheeseTop.position.set(1.12, 2.55, 0.32);
      body.add(cheeseTop);
      break;
    }
  }

  // Scale & Golden Halo for Elite monsters!
  if (elite && !isBoss) {
    body.scale.setScalar(1.28);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.06, 8, 16),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.65;
    halo.userData.noOutline = true;
    body.add(halo);
  }

  // Add cel outlines to bosses & elites for extra DQ XI pop!
  if (isBoss || elite) {
    addCelOutlines(body, 1.055, 0x0f172a);
  }

  return { root, body };
}

// ============================================================
// CUTE 3D NPCs, CHEST & PICKUPS
// ============================================================
export function createNpcModel(kind: NpcKind): THREE.Group {
  const g = new THREE.Group();
  addBlobShadow(g, 0.56);

  const isDuck = kind === 'npc_duck';
  const isPanda = kind === 'npc_panda';
  const bodyColor = isDuck ? 0xb45309 : isPanda ? 0xf8fafc : 0xe2e8f0;
  const headColor = isDuck ? 0x15803d : 0xf8fafc;

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), toonMat(bodyColor));
  torso.scale.set(1, 1.1, 1);
  torso.position.set(0, 0.55, 0);
  torso.castShadow = true;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 14), toonMat(headColor));
  head.position.set(0, 1.15, 0.04);
  head.castShadow = true;
  g.add(head);

  addCuteEyes(g, 0.14, 1.19, 0.34, 0.07, false);

  if (!isPanda) {
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 8), toonMat(isDuck ? 0xfacc15 : 0xfb923c));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.11, 0.43);
    g.add(beak);
  } else {
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), toonMat(0x1e293b));
      ear.position.set(s * 0.28, 1.44, 0.02);
      g.add(ear);
    }
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.42, 14), toonMat(0xef4444));
    vest.position.set(0, 0.58, 0);
    g.add(vest);
  }

  if (kind === 'npc_chef') {
    const toque = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), toonMat(0xffffff));
    toque.position.set(0, 1.66, 0.02);
    g.add(toque);
  } else if (kind === 'npc_curator') {
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.14, 14), toonMat(0x1e3a8a));
    beret.position.set(0.05, 1.48, 0);
    g.add(beret);
  } else if (kind === 'npc_skater') {
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2), toonMat(0xa855f7));
    beanie.position.set(0, 1.24, 0.04);
    g.add(beanie);
  } else if (kind === 'npc_busker') {
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.1), glossyMat(0x0f172a, 120));
    shades.position.set(0, 1.2, 0.36);
    g.add(shades);
  } else if (kind === 'npc_mayor') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 16), toonMat(0x1e293b));
    brim.position.set(0, 1.45, 0.03);
    g.add(brim);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.48, 16), toonMat(0x1e293b));
    hat.position.set(0, 1.7, 0.03);
    g.add(hat);
    const goldBand = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.1, 16), glossyMat(0xfde047, 130));
    goldBand.position.set(0, 1.54, 0.03);
    g.add(goldBand);
  }

  addCelOutlines(g, 1.06, 0x0f172a);
  return g;
}

export interface ChestRig {
  root: THREE.Group;
  lidPivot: THREE.Group;
  glow: THREE.Mesh;
}

export function createChestModel(isGoldenBonus = false): ChestRig {
  const root = new THREE.Group();
  addBlobShadow(root, 0.72);

  const woodColor = isGoldenBonus ? 0xf59e0b : 0x92400e;
  const trimColor = isGoldenBonus ? 0xfef08a : 0xfacc15;

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.62, 0.8), toonMat(woodColor));
  base.position.set(0, 0.32, 0);
  base.castShadow = true;
  root.add(base);

  for (const x of [-0.42, 0.42]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.84), glossyMat(trimColor, 120));
    band.position.set(x, 0.33, 0);
    root.add(band);
  }

  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.1), glossyMat(0xfde047, 140));
  lock.position.set(0, 0.48, 0.42);
  root.add(lock);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.63, -0.4);
  root.add(lidPivot);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.1, 12, 1, false, 0, Math.PI), toonMat(isGoldenBonus ? 0xfacc15 : 0xb45309));
  lid.rotation.z = Math.PI / 2;
  lid.rotation.y = Math.PI / 2;
  lid.position.set(0, 0, 0.4);
  lidPivot.add(lid);

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 10),
    new THREE.MeshBasicMaterial({ color: isGoldenBonus ? 0x38bdf8 : 0xfde047, transparent: true, opacity: 0.78 })
  );
  glow.position.set(0, 0.84, 0);
  root.add(glow);

  return { root, lidPivot, glow };
}

export function createHeartPickupMesh(): THREE.Group {
  const g = new THREE.Group();
  const mat = glossyMat(0xf43f5e, 130);
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), mat);
  s1.position.set(-0.11, 0.45, 0);
  g.add(s1);
  const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), mat);
  s2.position.set(0.11, 0.45, 0);
  g.add(s2);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.34, 10), mat);
  tip.rotation.x = Math.PI;
  tip.position.set(0, 0.28, 0);
  g.add(tip);
  return g;
}

export function createCoinPickupMesh(): THREE.Group {
  const g = new THREE.Group();
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 14), glossyMat(0xfde047, 140));
  coin.rotation.x = Math.PI / 2;
  coin.position.y = 0.45;
  g.add(coin);
  return g;
}

export function createCrystalPickupMesh(): THREE.Group {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), glossyMat(0x38bdf8, 150));
  gem.position.y = 0.5;
  g.add(gem);
  return g;
}
