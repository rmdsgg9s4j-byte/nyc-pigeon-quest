import * as THREE from 'three';
import { addBlobShadow, createHatMesh } from './models3d';
import { HatId, WeaponId } from './types';

export type PigeonExpression = 'idle' | 'attack' | 'hurt' | 'happy';

export interface JellycatMotionState {
  time: number;
  moving: boolean;
  speedRatio: number;
  facingRight: boolean;
  weaponId: WeaponId;
  attackProgress: number; // 0 = idle, 0..1 = active swing/throw
  comboStep: number;
  charging: boolean;
  dashing: boolean;
  whirlwinding: boolean;
  sprayingFlame: boolean;
  weaponThrownOut: boolean; // Hides held bagel/dumpling while thrown!
  expression: PigeonExpression;
  counterGlow: boolean;
  bagelEmpowered: boolean;
}

export interface JellycatPigeonRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoGroup: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  weaponPivot: THREE.Group;
  weaponMesh: THREE.Mesh;
  hatSlot: THREE.Group;
  faceMeshes: Record<PigeonExpression, THREE.Mesh>;
  chargeRing: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
  currentWeapon: WeaponId;
  currentWeaponLv: number;
}

const partTexCache = new Map<string, THREE.CanvasTexture>();

function makePlushTex(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const existing = partTexCache.get(key);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  partTexCache.set(key, tex);
  return tex;
}

// Shaggy Snoboll × Jellycat ugly-cute plush fur strokes & fiber speckles!
function drawPlushFuzz(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count: number,
  lightCol: string,
  darkCol: string
): void {
  for (let i = 0; i < count; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const r = Math.sqrt((i + 0.5) / count);
    const x = cx + Math.cos(a) * rx * r;
    const y = cy + Math.sin(a) * ry * r;
    ctx.strokeStyle = i % 2 === 0 ? lightCol : darkCol;
    ctx.lineWidth = 2.6 + (i % 3) * 0.8;
    ctx.lineCap = 'round';
    const ang = a + ((i % 5) - 2) * 0.25;
    const len = 5 + (i % 4) * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
}

function getJellycatBodyTex(isP2: boolean): THREE.CanvasTexture {
  return makePlushTex(`jc_body_uglycute_${isP2 ? 'p2' : 'p1'}`, 384, 384, (ctx, w, h) => {
    const main = isP2 ? '#d8e6f2' : '#9aa6b5';
    const mainDark = isP2 ? '#adc4d9' : '#748294';
    const tummy = isP2 ? '#fffdf8' : '#e4e8ee';
    const scarf = isP2 ? '#38bdf8' : '#e11d48';
    const scarfDark = isP2 ? '#0284c7' : '#9f1239';
    const outline = '#3b2f2f';

    // Scruffy little tufted tail sticking out the back-left
    ctx.save();
    ctx.fillStyle = mainDark;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(86, 268, 48, 28, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Lumpy, slightly pear-shaped Snoboll ugly-cute beanbag body with shaggy cheek tufts!
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(192, 44);
    ctx.bezierCurveTo(256, 40, 282, 82, 286, 128);
    // Scruffy right cheek fur tuft
    ctx.lineTo(304, 140);
    ctx.lineTo(288, 156);
    ctx.bezierCurveTo(312, 214, 314, 298, 266, 336);
    ctx.bezierCurveTo(234, 354, 150, 354, 118, 336);
    ctx.bezierCurveTo(70, 298, 74, 212, 96, 156);
    // Scruffy left cheek fur tuft
    ctx.lineTo(80, 138);
    ctx.lineTo(98, 126);
    ctx.bezierCurveTo(104, 82, 130, 44, 192, 44);
    ctx.closePath();

    const grad = ctx.createRadialGradient(168, 124, 22, 192, 215, 180);
    grad.addColorStop(0, isP2 ? '#ffffff' : '#bcc7d6');
    grad.addColorStop(0.62, main);
    grad.addColorStop(1, mainDark);
    ctx.fillStyle = grad;
    ctx.fill();

    // Clip plush details inside body
    ctx.save();
    ctx.clip();

    // Shaggy Snoboll plush fur fibers!
    drawPlushFuzz(ctx, 192, 200, 118, 150, 260, 'rgba(255,255,255,0.28)', 'rgba(59,47,47,0.11)');

    // Big saggy lumpy plush beanbag tummy patch
    ctx.fillStyle = tummy;
    ctx.beginPath();
    ctx.ellipse(202, 264, 80, 76, 0.06, 0, Math.PI * 2);
    ctx.fill();
    drawPlushFuzz(ctx, 202, 264, 72, 68, 110, 'rgba(255,255,255,0.4)', 'rgba(120,113,108,0.1)');

    // Muted dusty sage + lavender pigeon neck bands
    ctx.fillStyle = isP2 ? '#bae6fd' : '#86efac';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(194, 168, 94, 21, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isP2 ? '#ddd6fe' : '#c4b5fd';
    ctx.beginPath();
    ctx.ellipse(194, 184, 98, 17, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Visible hand-stitched plush craft seam + cute tummy cross-stitch!
    ctx.strokeStyle = 'rgba(59,47,47,0.25)';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(202, 196);
    ctx.lineTo(202, 342);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Warm cocoa-brown storybook plush outline
    ctx.strokeStyle = outline;
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Messy Snoboll bedhead cowlick tufts sticking wildly off the top of head!
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(164, 48);
    ctx.quadraticCurveTo(156, 10, 184, 38);
    ctx.quadraticCurveTo(194, 4, 206, 38);
    ctx.quadraticCurveTo(228, 12, 224, 48);
    ctx.fill();
    ctx.stroke();

    // Cozy chunky knitted Scarf (slightly crooked for ugly-cute charm!)
    ctx.fillStyle = scarf;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(100, 164, 190, 40, 20);
    ctx.fill();
    ctx.stroke();

    // Scarf knit ribs
    ctx.strokeStyle = scarfDark;
    ctx.lineWidth = 4;
    for (let sx = 120; sx <= 272; sx += 18) {
      ctx.beginPath();
      ctx.moveTo(sx, 169);
      ctx.lineTo(sx - 4, 199);
      ctx.stroke();
    }

    // Dangling scarf tail with little fringe
    ctx.fillStyle = scarf;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(112, 194, 36, 62, 12);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    void w;
    void h;
  });
}

function getJellycatFaceTex(expr: PigeonExpression): THREE.CanvasTexture {
  return makePlushTex(`jc_face_uglycute_${expr}`, 256, 192, (ctx) => {
    const outline = '#3b2f2f';

    // Uneven rosy wool-felt blush patches + tiny cute freckles!
    ctx.fillStyle = 'rgba(251, 146, 172, 0.56)';
    ctx.beginPath();
    ctx.ellipse(62, 114, 24, 15, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(204, 110, 21, 13, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // SIGNATURE SNOBOLL UGLY-CUTE ASYMMETRIC GOOGLY / HEAVY-LIDDED EYES (大小眼＋呆滯可愛感)!!
    if (expr === 'idle') {
      // Left eye: HUGE round googly white-rimmed bead eye looking slightly left-up!
      ctx.fillStyle = '#fffdf8';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(82, 82, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(78, 84, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(74, 79, 4, 0, Math.PI * 2);
      ctx.fill();

      // Right eye: Slightly smaller sleepy heavy-lidded eye looking slightly right!
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.arc(188, 86, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(193, 88, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(190, 84, 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Sleepy droopy plush upper eyelids (instant Snoboll deadpan ugly-cute vibe!)
      ctx.fillStyle = '#9aa6b5';
      ctx.beginPath();
      ctx.arc(188, 86, 20, Math.PI * 1.05, Math.PI * 1.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(61, 66);
      ctx.quadraticCurveTo(82, 60, 102, 68);
      ctx.stroke();
    } else if (expr === 'attack') {
      // Hilarious intense battle face: big uneven googly eyes + thick crooked angry eyebrows!
      for (const [ex, ey, r, pr] of [
        [82, 84, 22, 9],
        [188, 86, 18, 8],
      ] as const) {
        ctx.fillStyle = '#fffdf8';
        ctx.strokeStyle = outline;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(ex, ey, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(ex + 3, ey + 1, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex, ey - 3, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = outline;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(58, 58);
      ctx.lineTo(106, 72);
      ctx.moveTo(212, 60);
      ctx.lineTo(166, 74);
      ctx.stroke();
    } else if (expr === 'hurt') {
      // Dizzy mismatched spiral & X eyes + silly little blep tongue!
      ctx.strokeStyle = outline;
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      // Left big X
      ctx.beginPath();
      ctx.moveTo(66, 68);
      ctx.lineTo(96, 98);
      ctx.moveTo(96, 68);
      ctx.lineTo(66, 98);
      ctx.stroke();
      // Right goofy tiny O
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.arc(188, 86, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(188, 86, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Goofy proud squinty happy arcs (^ ◡ ^)
      ctx.strokeStyle = outline;
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(82, 92, 16, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(188, 94, 13, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }

    // Plump lopsided white nose cere + chunky crooked plush orange beak!
    ctx.fillStyle = '#fffdf8';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(134, 92, 14, 8, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fb923c';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(114, 100);
    ctx.quadraticCurveTo(138, 86, 164, 105);
    ctx.quadraticCurveTo(140, 128, 114, 100);
    ctx.fill();
    ctx.stroke();

    // Silly ugly-cute mouth detail beneath beak: crooked grin / tiny snaggletooth / pink blep tongue!
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (expr === 'hurt' || expr === 'idle') {
      // Cute tiny pink felt blep tongue poking out slightly off-center!
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(146, 128, 9, 11, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Crooked wavy plush stitch mouth
      ctx.beginPath();
      ctx.moveTo(118, 122);
      ctx.quadraticCurveTo(136, 130, 156, 120);
      ctx.stroke();
    } else if (expr === 'attack') {
      // Silly open shout mouth with a tiny crooked white tooth!
      ctx.fillStyle = '#9f1239';
      ctx.beginPath();
      ctx.ellipse(138, 128, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(130, 118, 8, 8);
    } else {
      ctx.beginPath();
      ctx.arc(136, 120, 13, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
    }
  });
}

function getJellycatWingTex(isP2: boolean): THREE.CanvasTexture {
  return makePlushTex(`jc_wing_${isP2 ? 'p2' : 'p1'}`, 160, 160, (ctx) => {
    ctx.fillStyle = isP2 ? '#cbd5e1' : '#718299';
    ctx.strokeStyle = '#2d3748';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(80, 82, 56, 36, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Plush feather stitch lines
    ctx.strokeStyle = isP2 ? '#94a3b8' : '#475569';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 72);
    ctx.lineTo(106, 78);
    ctx.moveTo(58, 90);
    ctx.lineTo(98, 95);
    ctx.stroke();
  });
}

function getCorduroyLegTex(): THREE.CanvasTexture {
  return makePlushTex('jc_corduroy_leg', 128, 160, (ctx) => {
    // Classic Jellycat soft dangling corduroy orange plush leg & big floppy foot!
    ctx.fillStyle = '#fb923c';
    ctx.strokeStyle = '#2d3748';
    ctx.lineWidth = 7;

    // Soft dangling leg cylinder
    ctx.beginPath();
    ctx.roundRect(44, 10, 32, 96, 16);
    ctx.fill();
    ctx.stroke();

    // Corduroy horizontal plush ribs!
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 4;
    for (let y = 26; y <= 92; y += 13) {
      ctx.beginPath();
      ctx.moveTo(48, y);
      ctx.lineTo(72, y);
      ctx.stroke();
    }

    // Big cute floppy plush webbed foot
    ctx.fillStyle = '#fb923c';
    ctx.strokeStyle = '#2d3748';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(74, 120, 42, 22, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

// ============================================================
// BIG, SUPER CLEAR, HAND-PAINTED 2.5D HELD WEAPONS!
// ============================================================
export function getHeldWeaponTex(weaponId: WeaponId, upgradeLv = 1): THREE.CanvasTexture {
  const glowTier = upgradeLv >= 5 ? 'max' : upgradeLv >= 3 ? 'mid' : 'base';
  return makePlushTex(`jc_weapon_${weaponId}_${glowTier}`, 256, 256, (ctx) => {
    if (upgradeLv >= 5) {
      const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 118);
      g.addColorStop(0, 'rgba(253, 224, 71, 0.65)');
      g.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (weaponId === 'baguette') {
      // Giant crusty golden French Baguette Bat held at bottom-left -> top-right!
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(-0.68);
      const grad = ctx.createLinearGradient(0, -34, 0, 34);
      grad.addColorStop(0, '#fcd34d');
      grad.addColorStop(0.5, '#d97706');
      grad.addColorStop(1, '#92400e');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-102, -32, 204, 64, 32);
      ctx.fill();
      ctx.stroke();
      // Classic diagonal bakery score marks
      ctx.fillStyle = '#fef3c7';
      ctx.lineWidth = 5;
      for (const sx of [-52, 0, 52]) {
        ctx.beginPath();
        ctx.ellipse(sx, -4, 18, 9, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    } else if (weaponId === 'bagel') {
      // Chunky Golden Sesame NYC Bagel Boomerang!
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(128, 128, 86, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Highlight ring
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(128, 128, 62, -2.5, -0.5);
      ctx.stroke();
      // Sesame seeds
      ctx.fillStyle = '#fef9c3';
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        ctx.beginPath();
        ctx.ellipse(128 + Math.cos(a) * 60, 128 + Math.sin(a) * 60, 7, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      // Bagel center hole punched out!
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(128, 128, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(128, 128, 30, 0, Math.PI * 2);
      ctx.stroke();
    } else if (weaponId === 'hotdog') {
      // Twin Linked NYC Hotdog Nunchucks with mustard squiggle & gold chain!
      // Chain
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(82, 84);
      ctx.quadraticCurveTo(128, 32, 174, 84);
      ctx.stroke();
      // Two hotdogs
      for (const [hx, rot] of [
        [78, -0.25],
        [178, 0.25],
      ] as const) {
        ctx.save();
        ctx.translate(hx, 148);
        ctx.rotate(rot);
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.roundRect(-28, -68, 56, 136, 26);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.roundRect(-16, -78, 32, 156, 16);
        ctx.fill();
        ctx.stroke();
        // Zigzag yellow mustard
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(0, -56);
        ctx.lineTo(-9, -28);
        ctx.lineTo(9, 0);
        ctx.lineTo(-9, 28);
        ctx.lineTo(0, 56);
        ctx.stroke();
        ctx.restore();
      }
    } else if (weaponId === 'dumpling') {
      // Steaming Bamboo Dumpling Steamer Basket!
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(42, 118, 172, 82, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(50, 144, 156, 16);
      // Giant cute pleated soup dumpling peeking out!
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.ellipse(128, 114, 68, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Dumpling top pinch pleats
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(116, 70);
      ctx.lineTo(128, 86);
      ctx.lineTo(140, 70);
      ctx.stroke();
      // Steam swirls!
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      for (const sx of [92, 128, 164]) {
        ctx.beginPath();
        ctx.moveTo(sx, 56);
        ctx.quadraticCurveTo(sx - 12, 36, sx + 8, 18);
        ctx.stroke();
      }
    } else if (weaponId === 'paintbrush') {
      // Giant Artist Magic Paintbrush dripping rainbow paint!
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(-0.65);
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.roundRect(-108, -14, 130, 28, 12);
      ctx.fill();
      ctx.stroke();
      // Silver ferrule
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(16, -18, 28, 36);
      ctx.strokeRect(16, -18, 28, 36);
      // Rainbow glowing bristles!
      const rGrad = ctx.createLinearGradient(44, -26, 112, 26);
      rGrad.addColorStop(0, '#c084fc');
      rGrad.addColorStop(0.5, '#38bdf8');
      rGrad.addColorStop(1, '#fde047');
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.moveTo(44, -22);
      ctx.quadraticCurveTo(100, -28, 118, 0);
      ctx.quadraticCurveTo(100, 28, 44, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // Iconic Statue of Liberty Mint-Green Torch with Emerald-Gold Flame!
      ctx.save();
      ctx.translate(128, 138);
      ctx.rotate(0.22);
      ctx.fillStyle = '#2dd4bf';
      ctx.beginPath();
      ctx.moveTo(-18, 92);
      ctx.lineTo(-26, -16);
      ctx.lineTo(26, -16);
      ctx.lineTo(18, 92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Torch rim dish
      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.roundRect(-42, -32, 84, 24, 10);
      ctx.fill();
      ctx.stroke();
      // Roaring layered flame!
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.moveTo(-32, -32);
      ctx.quadraticCurveTo(-40, -90, 0, -124);
      ctx.quadraticCurveTo(40, -90, 32, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-18, -34);
      ctx.quadraticCurveTo(-20, -74, 0, -98);
      ctx.quadraticCurveTo(20, -74, 18, -34);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  });
}

function makeSpritePlane(
  tex: THREE.CanvasTexture,
  w: number,
  h: number,
  castShadow = true
): { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial } {
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.4,
    transparent: true,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.castShadow = castShadow;
  if (castShadow) {
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: tex,
      alphaTest: 0.4,
    });
  }
  return { mesh, mat };
}

export function createJellycatPigeonRig(isP2: boolean): JellycatPigeonRig {
  const root = new THREE.Group();
  addBlobShadow(root, 0.78);

  const bodyPivot = new THREE.Group();
  bodyPivot.rotation.x = -0.22; // Tilt toward 3/4 HD-2D camera!
  root.add(bodyPivot);

  // Dangling Corduroy Legs (pivoted at hips!)
  const legTex = getCorduroyLegTex();
  const legL = new THREE.Group();
  legL.position.set(-0.26, 0.66, -0.05);
  const legLMesh = makeSpritePlane(legTex, 0.62, 0.74, true).mesh;
  legLMesh.position.set(0.06, -0.32, 0);
  legL.add(legLMesh);
  bodyPivot.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.24, 0.66, 0.05);
  const legRMesh = makeSpritePlane(legTex, 0.62, 0.74, true).mesh;
  legRMesh.position.set(0.06, -0.32, 0);
  legR.add(legRMesh);
  bodyPivot.add(legR);

  // Torso Group (body + face + back wing + front weapon wing + hat)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.38, 0);
  bodyPivot.add(torsoGroup);

  // Back floppy wing
  const wingTex = getJellycatWingTex(isP2);
  const wingL = new THREE.Group();
  wingL.position.set(-0.56, -0.08, -0.1);
  const wLMesh = makeSpritePlane(wingTex, 0.85, 0.85, false).mesh;
  wLMesh.position.set(-0.14, -0.08, 0);
  wingL.add(wLMesh);
  torsoGroup.add(wingL);

  // Plump Jellycat Plush Body!
  const { mesh: bodyMesh, mat: bodyMat } = makeSpritePlane(getJellycatBodyTex(isP2), 2.15, 2.15, true);
  torsoGroup.add(bodyMesh);

  // Swappable Derpy Jellycat Facial Expressions!
  const expressions: PigeonExpression[] = ['idle', 'attack', 'hurt', 'happy'];
  const faceMeshes = {} as Record<PigeonExpression, THREE.Mesh>;
  for (const expr of expressions) {
    const fm = makeSpritePlane(getJellycatFaceTex(expr), 1.35, 1.0, false).mesh;
    fm.position.set(0.12, 0.36, 0.08);
    fm.visible = expr === 'idle';
    torsoGroup.add(fm);
    faceMeshes[expr] = fm;
  }

  // Wearable 3D Hat Slot right on top of the Jellycat head!
  const hatSlot = new THREE.Group();
  hatSlot.position.set(0.02, 0.92, 0.08);
  hatSlot.scale.setScalar(0.95);
  torsoGroup.add(hatSlot);

  // Front Articulated Wing that ACTUALLY HOLDS & SWINGS/THROWS THE WEAPON!!
  const wingR = new THREE.Group();
  wingR.position.set(0.42, -0.08, 0.14);
  const wRMesh = makeSpritePlane(wingTex, 0.86, 0.86, false).mesh;
  wRMesh.position.set(0.16, -0.06, 0);
  wingR.add(wRMesh);
  torsoGroup.add(wingR);

  // Weapon Pivot attached directly to the front plush wing tip!
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.45, -0.02, 0.08);
  wingR.add(weaponPivot);

  const weaponMesh = makeSpritePlane(getHeldWeaponTex('baguette', 1), 1.48, 1.48, false).mesh;
  weaponMesh.position.set(0.42, 0.25, 0);
  weaponPivot.add(weaponMesh);

  // Charge Ring on ground
  const ringGeo = new THREE.RingGeometry(0.68, 1.0, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const chargeRing = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
  );
  chargeRing.position.y = 0.08;
  chargeRing.visible = false;
  root.add(chargeRing);

  return {
    root,
    bodyPivot,
    torsoGroup,
    legL,
    legR,
    wingL,
    wingR,
    weaponPivot,
    weaponMesh,
    hatSlot,
    faceMeshes,
    chargeRing,
    bodyMat,
    currentWeapon: 'baguette',
    currentWeaponLv: 1,
  };
}

export function equipJellycatGear(
  rig: JellycatPigeonRig,
  weaponId: WeaponId,
  weaponLv: number,
  hatId: HatId
): void {
  rig.currentWeapon = weaponId;
  rig.currentWeaponLv = weaponLv;
  const mat = rig.weaponMesh.material as THREE.MeshStandardMaterial;
  mat.map = getHeldWeaponTex(weaponId, weaponLv);
  mat.needsUpdate = true;

  rig.hatSlot.clear();
  if (hatId !== 'none') {
    rig.hatSlot.add(createHatMesh(hatId));
  }
}

/**
 * Updates the entire articulated Jellycat plush pigeon rig:
 * dangling corduroy legs, goofy bouncy waddle, real face expression swap,
 * and expressive weapon-holding swing / wind-up throw / spin / cast animations!
 */
export function updateJellycatPigeon(rig: JellycatPigeonRig, s: JellycatMotionState): void {
  const t = s.time;

  // Flip cleanly left/right
  rig.bodyPivot.scale.x = s.facingRight ? 1 : -1;

  // Swap Jellycat facial expression!
  for (const key of ['idle', 'attack', 'hurt', 'happy'] as PigeonExpression[]) {
    rig.faceMeshes[key].visible = key === s.expression;
  }

  // 1. Dangling Corduroy Legs & Plump Bouncy Plush Waddle!
  if (s.moving || s.dashing) {
    const freq = s.dashing ? 22 : 14;
    const swing = Math.sin(t * freq);
    rig.legL.rotation.z = swing * 0.72;
    rig.legR.rotation.z = -swing * 0.72;
    const hop = Math.abs(swing) * (s.dashing ? 0.42 : 0.24);
    rig.torsoGroup.position.y = 1.38 + hop;
    rig.torsoGroup.rotation.z = -0.1 * s.speedRatio + swing * 0.08;
    rig.torsoGroup.scale.set(1 - Math.abs(swing) * 0.06, 1 + Math.abs(swing) * 0.07, 1);
    // Back wing flaps happily!
    rig.wingL.rotation.z = 0.25 + swing * 0.55;
  } else {
    // Cozy squishy plush idle breathing & tiny leg dangle!
    const breath = Math.sin(t * 3.8);
    rig.legL.rotation.z = Math.sin(t * 2.2) * 0.08;
    rig.legR.rotation.z = -Math.sin(t * 2.2) * 0.08;
    rig.torsoGroup.position.y = 1.38 + breath * 0.05;
    rig.torsoGroup.rotation.z = Math.sin(t * 1.9) * 0.03;
    rig.torsoGroup.scale.set(1 + breath * 0.035, 1 - breath * 0.03, 1);
    rig.wingL.rotation.z = 0.1 + breath * 0.12;
  }

  // 2. Charging Crouch Squash
  if (s.charging) {
    const pulse = Math.sin(t * 24) * 0.05;
    rig.torsoGroup.scale.set(1.14 - pulse, 0.86 + pulse, 1);
    rig.wingR.rotation.z = 1.25; // Pull weapon WAY back behind head to wind up!!
    rig.weaponPivot.rotation.z = 0.6;
  }

  // 3. Hide held weapon while Bagel/Dumpling is mid-air thrown!
  rig.weaponMesh.visible = !s.weaponThrownOut;

  // 4. Expressive Per-Weapon Held Animations!
  if (s.whirlwinding) {
    rig.torsoGroup.rotation.y += 0.42;
    rig.wingR.rotation.z = 0.15;
    rig.weaponPivot.rotation.z = t * 22;
  } else {
    rig.torsoGroup.rotation.y = 0;

    if (s.sprayingFlame && s.weaponId === 'torch') {
      // Thrust Liberty Torch straight forward with recoil shake!
      rig.wingR.rotation.z = -0.15 + Math.sin(t * 35) * 0.08;
      rig.weaponPivot.rotation.z = -0.45;
      rig.torsoGroup.rotation.z = 0.16; // Leaning back from flamethrower recoil!
    } else if (s.attackProgress > 0) {
      const p = s.attackProgress;
      if (s.weaponId === 'baguette') {
        if (s.comboStep === 2) {
          // Giant overhead leap & slam!
          const jump = Math.sin(p * Math.PI) * 0.75;
          rig.torsoGroup.position.y += jump;
          rig.wingR.rotation.z = p < 0.35 ? 1.55 : 1.55 - ((p - 0.35) / 0.65) * 2.95;
          rig.weaponPivot.rotation.z = p < 0.35 ? 0.5 : -0.8;
        } else {
          // Snappy baseball-bat windup -> full follow-through swing!
          const swing = p < 0.25 ? 1.25 * (p / 0.25) : 1.25 - ((p - 0.25) / 0.75) * 2.7;
          rig.wingR.rotation.z = swing;
          rig.weaponPivot.rotation.z = swing * 0.5;
          rig.torsoGroup.rotation.z = -0.22 * Math.sin(p * Math.PI);
        }
      } else if (s.weaponId === 'bagel' || s.weaponId === 'dumpling') {
        // Real THROWING arm motion: wind back -> whip forward -> follow through!
        const throwAng = p < 0.3 ? 1.4 * (p / 0.3) : 1.4 - ((p - 0.3) / 0.7) * 2.5;
        rig.wingR.rotation.z = throwAng;
        rig.weaponPivot.rotation.z = throwAng * 0.4;
        rig.torsoGroup.rotation.z = -0.24 * Math.sin(p * Math.PI);
      } else if (s.weaponId === 'hotdog') {
        // Rapid spinning nunchuck whip!
        rig.wingR.rotation.z = -0.2 + Math.sin(p * Math.PI * 2) * 0.9;
        rig.weaponPivot.rotation.z = p * Math.PI * 4;
      } else if (s.weaponId === 'paintbrush') {
        // Graceful painter swish!
        rig.wingR.rotation.z = Math.sin(p * Math.PI * 2) * 1.1;
        rig.weaponPivot.rotation.z = Math.cos(p * Math.PI * 2) * 0.7;
      } else {
        rig.wingR.rotation.z = -0.35;
        rig.weaponPivot.rotation.z = -0.35;
      }
    } else if (!s.charging) {
      // Idle gentle weapon sway in wing
      rig.wingR.rotation.z = -0.15 + Math.sin(t * 3.8) * 0.1;
      rig.weaponPivot.rotation.z = Math.sin(t * 3.8) * 0.08;
    }
  }

  // Emissive buff tint
  rig.bodyMat.emissive.setHex(s.counterGlow ? 0xfacc15 : s.bagelEmpowered ? 0xf59e0b : 0x000000);
  rig.bodyMat.emissiveIntensity = s.counterGlow ? 0.32 : s.bagelEmpowered ? 0.2 : 0;
}

export function createJellycatAfterimage(isP2: boolean, facingRight: boolean): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: getJellycatBodyTex(isP2),
    color: isP2 ? 0x38bdf8 : 0xfde047,
    transparent: true,
    opacity: 0.55,
    alphaTest: 0.35,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.15), mat);
  m.position.y = 1.38;
  m.rotation.x = -0.22;
  m.scale.x = facingRight ? 1 : -1;
  return m;
}
