import * as THREE from 'three';
import { addBlobShadow, glossyMat, isBossType } from './models3d';
import { EnemyType, NpcKind } from './types';

export interface JellycatEnemyRig {
  root: THREE.Group;
  body: THREE.Group;
  torsoMesh: THREE.Mesh;
  torsoMat: THREE.MeshStandardMaterial;
  legL: THREE.Group;
  legR: THREE.Group;
  shieldMesh: THREE.Mesh;
  stunHalo: THREE.Mesh;
  burnFlame: THREE.Mesh;
}

export interface JellycatNpcRig {
  root: THREE.Group;
  body: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
}

const plushTexCache = new Map<string, THREE.CanvasTexture>();

function makeTex(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const cached = plushTexCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  plushTexCache.set(key, tex);
  return tex;
}

function drawFuzz(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count = 180
): void {
  for (let i = 0; i < count; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const r = Math.sqrt((i + 0.5) / count);
    const x = cx + Math.cos(a) * rx * r;
    const y = cy + Math.sin(a) * ry * r;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(59,47,47,0.12)';
    ctx.lineWidth = 2.4 + (i % 3) * 0.8;
    ctx.lineCap = 'round';
    const ang = a + ((i % 5) - 2) * 0.22;
    const len = 5 + (i % 4) * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
}

function drawJellycatFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spread: number,
  angry = false,
  eyeColor = '#18181b'
): void {
  const outline = '#3b2f2f';

  // Soft uneven peachy plush blush
  ctx.fillStyle = 'rgba(251, 146, 172, 0.52)';
  ctx.beginPath();
  ctx.ellipse(cx - spread - 14, cy + 20, 17, 11, -0.1, 0, Math.PI * 2);
  ctx.ellipse(cx + spread + 14, cy + 18, 15, 10, 0.12, 0, Math.PI * 2);
  ctx.fill();

  // SNOBOLL × JELLYCAT UGLY-CUTE ASYMMETRIC GOOGLY / HEAVY-LIDDED EYES (大小眼＋呆萌神情)!
  const eyes = [
    { ex: cx - spread, ey: cy - 2, r: 19, px: -3, py: 2, pr: 9.5, droopy: false },
    { ex: cx + spread, ey: cy + 2, r: 15.5, px: 3, py: 1, pr: 7.5, droopy: true },
  ];

  for (let i = 0; i < eyes.length; i++) {
    const e = eyes[i];
    const side = i === 0 ? -1 : 1;
    // White felt eyeball backing
    ctx.fillStyle = '#fffdf8';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(e.ex, e.ey, e.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wandering off-center glossy pupil!
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(e.ex + e.px, e.ey + e.py, e.pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(e.ex + e.px - 3, e.ey + e.py - 3.5, 3.3, 0, Math.PI * 2);
    ctx.fill();

    // Heavy droopy sleepy felt eyelid on one eye for authentic ugly-cute deadpan look!
    if (e.droopy && !angry) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
      ctx.beginPath();
      ctx.arc(e.ex, e.ey, e.r + 0.5, Math.PI * 1.02, Math.PI * 1.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (angry) {
      // Hilarious chunky lopsided angry felt eyebrows!
      ctx.strokeStyle = outline;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(e.ex - side * 18, e.ey - 22);
      ctx.lineTo(e.ex + side * 14, e.ey - 11);
      ctx.stroke();
    }
  }

  // Ugly-cute crooked stitched grin + tiny snaggletooth OR silly pink felt blep tongue!
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (angry) {
    // Goofy crooked wavy mouth with 1-2 tiny uneven white buck teeth (醜萌小虎牙)!
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 24);
    ctx.quadraticCurveTo(cx - 6, cy + 16, cx + 4, cy + 25);
    ctx.quadraticCurveTo(cx + 16, cy + 31, cx + 25, cy + 20);
    ctx.stroke();
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 22);
    ctx.lineTo(cx - 7, cy + 34);
    ctx.lineTo(cx - 1, cy + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 11, cy + 24);
    ctx.lineTo(cx + 16, cy + 33);
    ctx.lineTo(cx + 20, cy + 23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Friendly derpy smile + tiny off-center pink felt blep tongue!
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(cx + 10, cy + 29, 7.5, 9, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 20);
    ctx.quadraticCurveTo(cx, cy + 31, cx + 20, cy + 19);
    ctx.stroke();
  }
}

function getCorduroyLeg(color: string, darkColor: string): THREE.CanvasTexture {
  return makeTex(`jc_leg_${color}`, 96, 128, (ctx) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = '#3b2f2f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(32, 8, 28, 76, 14);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 3.5;
    for (let y = 20; y <= 72; y += 11) {
      ctx.beginPath();
      ctx.moveTo(35, y);
      ctx.lineTo(57, y);
      ctx.stroke();
    }

    ctx.fillStyle = color;
    ctx.strokeStyle = '#3b2f2f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(54, 96, 30, 17, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

function drawPlushEnemyTexture(type: EnemyType): THREE.CanvasTexture {
  return makeTex(`jc_enemy_${type}`, 384, 384, (ctx) => {
    const outline = '#3b2f2f';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawRoundPlush = (
      main: string,
      dark: string,
      belly: string,
      cy = 205,
      rx = 112,
      ry = 118
    ) => {
      const grad = ctx.createRadialGradient(165, cy - 55, 20, 192, cy, Math.max(rx, ry) + 30);
      grad.addColorStop(0, belly);
      grad.addColorStop(0.55, main);
      grad.addColorStop(1, dark);
      ctx.fillStyle = grad;
      // Lumpy, slightly scruffy Snoboll plush silhouette with cheek & head fur tufts!
      ctx.beginPath();
      const segs = 28;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const tuft = i % 4 === 1 ? 1.07 : i % 4 === 3 ? 0.97 : 1.0;
        const pear = Math.sin(a) > 0 ? 1.06 : 0.96;
        const px = 192 + Math.cos(a) * rx * tuft * pear;
        const py = cy + Math.sin(a) * ry * tuft;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      drawFuzz(ctx, 192, cy, rx * 1.08, ry * 1.08, 220);
      ctx.fillStyle = belly;
      ctx.globalAlpha = 0.76;
      ctx.beginPath();
      ctx.ellipse(192, cy + 38, rx * 0.68, ry * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      // Subtle stitched plush seam
      ctx.strokeStyle = 'rgba(59,47,47,0.22)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(192, cy + 4);
      ctx.lineTo(192, cy + ry);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 8;
      ctx.lineJoin = 'round';
      ctx.stroke();
    };

    if (type === 'pizza_rat' || type === 'boss_mozzarella' || type === 'king_rat') {
      // Big round velvety plush mouse ears!
      for (const sx of [-1, 1]) {
        ctx.fillStyle = type === 'king_rat' ? '#8c7a74' : '#a3938d';
        ctx.beginPath();
        ctx.arc(192 + sx * 86, 118, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.arc(192 + sx * 86, 118, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      // Royal velvet cape for King Rat
      if (type === 'king_rat') {
        ctx.fillStyle = '#9333ea';
        ctx.beginPath();
        ctx.moveTo(76, 175);
        ctx.quadraticCurveTo(36, 300, 72, 344);
        ctx.lineTo(312, 344);
        ctx.quadraticCurveTo(348, 300, 308, 175);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      drawRoundPlush(
        type === 'boss_mozzarella' ? '#64748b' : '#a3938d',
        type === 'boss_mozzarella' ? '#334155' : '#7c6b65',
        '#e7e0dc',
        215,
        106,
        112
      );
      // Cute pink plush nose!
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.ellipse(192, 198, 16, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawJellycatFace(ctx, 192, 182, 46, true);

      if (type === 'pizza_rat') {
        // Amuseables Plush Pizza Slice hat!
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(192, 34);
        ctx.lineTo(262, 114);
        ctx.lineTo(122, 114);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.roundRect(114, 104, 156, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(178, 84, 11, 0, Math.PI * 2);
        ctx.arc(212, 92, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (type === 'boss_mozzarella') {
        // Cute Mafia Plush Fedora Hat + Red Bowtie!
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(192, 102, 86, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(136, 48, 112, 54, 18);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(140, 82, 104, 14);
      } else {
        // Giant Velvet & Gold Felt Crown!
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(124, 112);
        ctx.lineTo(116, 44);
        ctx.lineTo(158, 76);
        ctx.lineTo(192, 28);
        ctx.lineTo(226, 76);
        ctx.lineTo(268, 44);
        ctx.lineTo(260, 112);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(192, 84, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'brooklyn_slime' || type === 'boss_king_slime') {
      // Adorable Jellycat Amuseables Blue Cloud/Drop Plushie with Brooklyn Cap!
      const grad = ctx.createRadialGradient(162, 165, 22, 192, 220, 140);
      grad.addColorStop(0, '#bae6fd');
      grad.addColorStop(0.55, '#60a5fa');
      grad.addColorStop(1, '#2563eb');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(192, 86);
      ctx.bezierCurveTo(260, 130, 310, 200, 304, 266);
      ctx.bezierCurveTo(298, 326, 250, 344, 192, 344);
      ctx.bezierCurveTo(134, 344, 86, 326, 80, 266);
      ctx.bezierCurveTo(74, 200, 124, 130, 192, 86);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      drawFuzz(ctx, 192, 230, 120, 120, 170);
      ctx.restore();
      ctx.stroke();
      drawJellycatFace(ctx, 192, 224, 48, false);

      // Backwards Coral Plush Baseball Cap or Golden Crown!
      if (type === 'boss_king_slime') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(126, 118);
        ctx.lineTo(120, 52);
        ctx.lineTo(160, 82);
        ctx.lineTo(192, 34);
        ctx.lineTo(224, 82);
        ctx.lineTo(264, 52);
        ctx.lineTo(258, 118);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(192, 118, 48, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(102, 108, 72, 18, 9);
        ctx.fill();
        ctx.stroke();
      }
    } else if (type === 'raccoon' || type === 'boss_trashpanda') {
      // Fluffy Jellycat Bashful Raccoon!
      for (const sx of [-1, 1]) {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.ellipse(192 + sx * 76, 116, 30, 38, sx * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      drawRoundPlush('#94a3b8', '#64748b', '#e2e8f0', 214, 112, 116);
      // Soft dark felt bandit mask!
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(106, 152, 172, 54, 27);
      ctx.fill();
      drawJellycatFace(ctx, 192, 178, 46, true, '#0f172a');
      // White eye rings so bead eyes pop on dark mask
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(192 + side * 46, 178, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(192 + side * 46, 178, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(192 + side * 46 - 3, 174, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Cute silver felt trash-can lid beret!
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(192, 98, 76, 20, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (type === 'dumpling_imp' || type === 'boss_wok') {
      // LITERAL JELLYCAT AMUSEABLES STEAMING DUMPLING PLUSHIE!!
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(74, 224, 236, 110, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d97706';
      ctx.fillRect(82, 266, 220, 18);
      // Giant chubby creamy baozi dumpling peeking out!
      drawRoundPlush('#fef9c3', '#fde68a', '#ffffff', 176, 108, 86);
      drawJellycatFace(ctx, 192, 180, 44, type === 'boss_wok');
      // Cute dumpling pinch top
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(170, 96);
      ctx.lineTo(192, 118);
      ctx.lineTo(214, 96);
      ctx.stroke();
    } else if (type === 'mummy' || type === 'boss_pharaoh') {
      // Cozy cream knitted-bandage Plush Mummy!
      drawRoundPlush('#fef3c7', '#e7d5b5', '#fffbeb', 210, 102, 122);
      // Bandage wrap lines
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 6;
      for (const y of [136, 226, 264, 300]) {
        ctx.beginPath();
        ctx.moveTo(100, y);
        ctx.quadraticCurveTo(192, y + 14, 284, y - 6);
        ctx.stroke();
      }
      // Dark eye peekaboo slot
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(114, 154, 156, 48, 24);
      ctx.fill();
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(192 + side * 40, 178, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      if (type === 'boss_pharaoh') {
        // Blue & Gold Plush Pharaoh Headband
        ctx.fillStyle = '#2563eb';
        ctx.beginPath();
        ctx.roundRect(102, 72, 180, 44, 18);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(112, 86, 160, 14);
      }
    } else if (type === 'honk_gremlin' || type === 'boss_cabbot') {
      // JELLYCAT AMUSEABLES NYC YELLOW TAXI CAB PLUSHIE!!
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(60, 154, 264, 164, 48);
      ctx.fill();
      ctx.save();
      ctx.clip();
      drawFuzz(ctx, 192, 236, 130, 80, 140);
      ctx.restore();
      ctx.stroke();
      // Cozy plush sky-blue windshield
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.roundRect(96, 108, 192, 76, 30);
      ctx.fill();
      ctx.stroke();
      // Glowing roof TAXI plush tag
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.roundRect(148, 72, 88, 40, 14);
      ctx.fill();
      ctx.stroke();
      // Checkered felt stripe
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#1e293b' : '#ffffff';
        ctx.fillRect(92 + i * 33, 272, 33, 20);
      }
      drawJellycatFace(ctx, 192, 224, 52, type === 'boss_cabbot');
    } else if (type === 'boss_cupcake') {
      // SOHO BOSS: GIANT JELLYCAT AMUSEABLES PINK FROSTING CUPCAKE KING!!
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.moveTo(96, 210);
      ctx.lineTo(118, 338);
      ctx.lineTo(266, 338);
      ctx.lineTo(288, 210);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Fluffy pink & cream frosting swirls!
      drawRoundPlush('#fbcfe8', '#f472b6', '#fff1f2', 176, 118, 74);
      drawRoundPlush('#fff1f2', '#fbcfe8', '#ffffff', 124, 82, 48);
      // Giant red plush cherry on top!
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(192, 68, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawJellycatFace(ctx, 192, 258, 44, true);
    } else if (type === 'boss_clock_owl') {
      // GRAND CENTRAL BOSS: JELLYCAT GOLDEN CLOCKWORK PLUSH OWL!!
      drawRoundPlush('#fde68a', '#d97706', '#fffbeb', 210, 116, 124);
      // Clock face tummy!
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(192, 246, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(192, 246);
      ctx.lineTo(192, 206);
      ctx.moveTo(192, 246);
      ctx.lineTo(222, 256);
      ctx.stroke();
      drawJellycatFace(ctx, 192, 152, 46, true);
    } else if (type === 'boss_sky_bear') {
      // EMPIRE STATE BOSS: JELLYCAT BARTHOLOMEW CLOUD PLUSH BEAR!!
      for (const sx of [-1, 1]) {
        ctx.fillStyle = '#c08457';
        ctx.beginPath();
        ctx.arc(192 + sx * 82, 110, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      drawRoundPlush('#c08457', '#8b5a2b', '#f5deb3', 212, 118, 122);
      // Cute cream snout
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.ellipse(192, 196, 38, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3b2f2f';
      ctx.beginPath();
      ctx.ellipse(192, 188, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      drawJellycatFace(ctx, 192, 166, 46, true);
      // Pilot goggles on forehead!
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(160, 114, 22, 0, Math.PI * 2);
      ctx.arc(224, 114, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (type === 'squirrel') {
      // Fluffy caramel Jellycat squirrel with giant curled tail
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.ellipse(278, 192, 54, 96, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawRoundPlush('#fb923c', '#c2410c', '#fed7aa', 212, 98, 110);
      drawJellycatFace(ctx, 186, 182, 40, true);
    } else if (type === 'bagel_crab') {
      // 🦀 UGLY-CUTE SESAME BAGEL HERMIT CRAB!
      // Giant crab pincers poking out the sides!
      for (const sx of [-1, 1]) {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(192 + sx * 124, 218, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fffdf8';
        ctx.beginPath();
        ctx.moveTo(192 + sx * 124, 218);
        ctx.lineTo(192 + sx * 155, 194);
        ctx.lineTo(192 + sx * 155, 240);
        ctx.closePath();
        ctx.fill();
      }
      // Golden sesame bagel shell on its back!
      drawRoundPlush('#eab308', '#b45309', '#fef08a', 176, 114, 96);
      // Sesame seeds
      ctx.fillStyle = '#fffbeb';
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(192 + Math.cos(a) * 74, 166 + Math.sin(a) * 52, 8, 4.5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      // Chubby coral crab tummy peeking underneath!
      drawRoundPlush('#fb7185', '#e11d48', '#fecdd3', 252, 92, 68);
      drawJellycatFace(ctx, 192, 242, 42, true);
    } else if (type === 'subway_bat') {
      // 🦇 UGLY-CUTE FLUFFY SUBWAY BAT WITH HUGE CROOKED EARS & WINGS!
      for (const sx of [-1, 1]) {
        ctx.fillStyle = '#4c1d95';
        ctx.beginPath();
        ctx.moveTo(192 + sx * 55, 185);
        ctx.quadraticCurveTo(192 + sx * 165, 115, 192 + sx * 162, 245);
        ctx.quadraticCurveTo(192 + sx * 118, 222, 192 + sx * 66, 250);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Big crooked velvet ears
        ctx.fillStyle = '#7c3aed';
        ctx.beginPath();
        ctx.moveTo(192 + sx * 38, 128);
        ctx.lineTo(192 + sx * 76, 44);
        ctx.lineTo(192 + sx * 92, 146);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.moveTo(192 + sx * 50, 122);
        ctx.lineTo(192 + sx * 74, 68);
        ctx.lineTo(192 + sx * 80, 134);
        ctx.closePath();
        ctx.fill();
      }
      drawRoundPlush('#7c3aed', '#4c1d95', '#ddd6fe', 214, 92, 102);
      drawJellycatFace(ctx, 192, 194, 42, true);
    } else if (type === 'hotdog_hound') {
      // 🌭 UGLY-CUTE HOTDOG BUN DACHSHUND!
      // Floppy long plush hound ears!
      for (const sx of [-1, 1]) {
        ctx.fillStyle = '#9a3412';
        ctx.beginPath();
        ctx.ellipse(192 + sx * 102, 200, 32, 74, sx * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Toasty hotdog bun body!
      drawRoundPlush('#f59e0b', '#b45309', '#fef3c7', 214, 114, 108);
      // Red sausage inner stripe + wavy yellow mustard!
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(140, 108, 104, 212, 52);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(192, 126);
      ctx.lineTo(176, 152);
      ctx.lineTo(208, 178);
      ctx.stroke();
      ctx.strokeStyle = '#3b2f2f';
      ctx.lineWidth = 8;
      drawJellycatFace(ctx, 192, 216, 42, true);
    } else if (type === 'pastry_puff') {
      // 🧁 UGLY-CUTE STRAWBERRY CREAM PUFF BOMB!
      drawRoundPlush('#fed7aa', '#ea580c', '#fff7ed', 226, 110, 96);
      // Oozing strawberry cream cap!
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.moveTo(86, 192);
      ctx.bezierCurveTo(86, 98, 298, 98, 298, 192);
      ctx.quadraticCurveTo(268, 224, 240, 196);
      ctx.quadraticCurveTo(212, 232, 184, 196);
      ctx.quadraticCurveTo(152, 228, 124, 196);
      ctx.quadraticCurveTo(104, 220, 86, 192);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Little strawberry stem on top
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(192, 104, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawJellycatFace(ctx, 192, 238, 44, true);
    } else if (type === 'clockwork_gear') {
      // ⚙️ UGLY-CUTE BRASS WIND-UP CLOCKWORK GEAR!
      ctx.fillStyle = '#f59e0b';
      const teeth = 10;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? 136 : 104;
        const px = 192 + Math.cos(a) * r;
        const py = 204 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawRoundPlush('#fde68a', '#d97706', '#fffbeb', 204, 92, 92);
      drawJellycatFace(ctx, 192, 198, 38, true);
    } else if (type === 'cloud_jelly') {
      // ☁️ UGLY-CUTE STORMY LIGHTNING CLOUD JELLYFISH!
      // Dangling neon yellow lightning tentacles!
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 10;
      for (const lx of [126, 168, 216, 258]) {
        ctx.beginPath();
        ctx.moveTo(lx, 256);
        ctx.lineTo(lx - 10, 294);
        ctx.lineTo(lx + 10, 326);
        ctx.lineTo(lx - 4, 356);
        ctx.stroke();
      }
      ctx.strokeStyle = '#3b2f2f';
      ctx.lineWidth = 8;
      // Fluffy stormy lavender-grey plush cloud puffs!
      drawRoundPlush('#c4b5fd', '#7c3aed', '#f5f3ff', 194, 118, 92);
      drawJellycatFace(ctx, 192, 192, 46, true);
    } else if (type === 'seagull') {
      drawRoundPlush('#ffffff', '#cbd5e1', '#ffffff', 206, 102, 110);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(192, 196, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawJellycatFace(ctx, 192, 174, 42, true);
    } else {
      // Mascot: Amuseables Plush Hotdog!
      drawRoundPlush('#f59e0b', '#b45309', '#ef4444', 206, 98, 124);
      drawJellycatFace(ctx, 192, 186, 40, true);
    }
  });
}

function drawPlushNpcTexture(kind: NpcKind): THREE.CanvasTexture {
  return makeTex(`jc_npc_${kind}`, 384, 384, (ctx) => {
    ctx.strokeStyle = '#3b2f2f';
    ctx.lineWidth = 8;
    const bodyCol =
      kind === 'npc_duck'
        ? '#86efac'
        : kind === 'npc_panda'
        ? '#ffffff'
        : kind === 'npc_baker'
        ? '#fbcfe8'
        : kind === 'npc_pilot'
        ? '#fde68a'
        : '#e2e8f0';
    const darkCol =
      kind === 'npc_duck'
        ? '#16a34a'
        : kind === 'npc_baker'
        ? '#f472b6'
        : kind === 'npc_pilot'
        ? '#d97706'
        : '#94a3b8';

    // Panda ears if panda
    if (kind === 'npc_panda') {
      for (const sx of [-1, 1]) {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(192 + sx * 76, 112, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    const grad = ctx.createRadialGradient(168, 145, 22, 192, 212, 140);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.6, bodyCol);
    grad.addColorStop(1, darkCol);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(192, 216, 108, 118, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.clip();
    drawFuzz(ctx, 192, 216, 108, 118, 160);
    ctx.restore();
    ctx.stroke();

    drawJellycatFace(ctx, 192, 186, 46, false);

    // Cute tiny beak for bird NPCs
    if (kind !== 'npc_panda') {
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.ellipse(192, 196, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Distinct cute plush hats!
    if (kind === 'npc_chef' || kind === 'npc_baker') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(192, 76, 46, 0, Math.PI * 2);
      ctx.arc(154, 92, 30, 0, Math.PI * 2);
      ctx.arc(230, 92, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'npc_mayor' || kind === 'npc_conductor') {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(192, 108, 80, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(142, 42, 100, 64, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(146, 86, 92, 14);
    } else {
      // Cozy pastel knit beret!
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.ellipse(192, 98, 68, 28, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });
}

function makePlane(tex: THREE.CanvasTexture, w: number, h: number, castShadow = true) {
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.4,
    transparent: true,
    roughness: 0.8,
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

export function createJellycatEnemyRig(type: EnemyType, elite = false): JellycatEnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.rotation.x = -0.22;
  root.add(body);

  const isBoss = isBossType(type);
  const scale = isBoss ? 1.85 : elite ? 1.25 : 1.0;
  addBlobShadow(root, 0.72 * scale);

  // Dangling corduroy plush legs!
  const legTex = getCorduroyLeg(
    type === 'pizza_rat' || type === 'king_rat' ? '#f9a8d4' : '#fb923c',
    type === 'pizza_rat' || type === 'king_rat' ? '#ec4899' : '#ea580c'
  );
  const legL = new THREE.Group();
  legL.position.set(-0.28 * scale, 0.56 * scale, -0.04);
  const lMesh = makePlane(legTex, 0.52 * scale, 0.65 * scale, true).mesh;
  lMesh.position.set(0.04, -0.28 * scale, 0);
  legL.add(lMesh);
  body.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.28 * scale, 0.56 * scale, 0.04);
  const rMesh = makePlane(legTex, 0.52 * scale, 0.65 * scale, true).mesh;
  rMesh.position.set(0.04, -0.28 * scale, 0);
  legR.add(rMesh);
  body.add(legR);

  // Chubby Jellycat Plush Body
  const { mesh: torsoMesh, mat: torsoMat } = makePlane(
    drawPlushEnemyTexture(type),
    2.1 * scale,
    2.1 * scale,
    true
  );
  torsoMesh.position.y = 1.32 * scale;
  body.add(torsoMesh);

  if (elite && !isBoss) {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55 * scale, 0.07, 8, 18), glossyMat(0xfde047, 140));
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 2.35 * scale;
    body.add(halo);
  }

  const shieldRadius = isBoss ? 1.85 : 1.05 * scale;
  const shieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(shieldRadius, 1),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, depthWrite: false })
  );
  shieldMesh.add(
    new THREE.Mesh(
      new THREE.IcosahedronGeometry(shieldRadius * 1.02, 1),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, wireframe: true, transparent: true, opacity: 0.65 })
    )
  );
  shieldMesh.position.y = 1.25 * scale;
  shieldMesh.visible = false;
  body.add(shieldMesh);

  const stunHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.6 * scale, 0.08, 8, 18),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  stunHalo.rotation.x = Math.PI / 2;
  stunHalo.position.y = 2.4 * scale;
  stunHalo.visible = false;
  body.add(stunHalo);

  const burnFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.55 * scale, 1.3 * scale, 8),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.62, depthWrite: false })
  );
  burnFlame.position.y = 1.3 * scale;
  burnFlame.visible = false;
  body.add(burnFlame);

  return { root, body, torsoMesh, torsoMat, legL, legR, shieldMesh, stunHalo, burnFlame };
}

export function updateJellycatEnemyMotion(
  rig: JellycatEnemyRig,
  t: number,
  moving: boolean,
  facingRight: boolean,
  stunned: boolean,
  windingUp: boolean,
  isSlime: boolean
): void {
  rig.body.scale.x = facingRight ? 1 : -1;
  if (stunned) {
    rig.torsoMesh.rotation.z = Math.sin(t * 20) * 0.2;
    rig.legL.rotation.z = 0.4;
    rig.legR.rotation.z = -0.4;
    return;
  }
  if (windingUp) {
    const p = Math.sin(t * 24) * 0.08;
    rig.torsoMesh.scale.set(1.18 - p, 0.84 + p, 1);
    rig.torsoMesh.rotation.z = 0;
    return;
  }
  if (moving) {
    const swing = Math.sin(t * 13);
    rig.legL.rotation.z = swing * 0.7;
    rig.legR.rotation.z = -swing * 0.7;
    if (isSlime) {
      rig.torsoMesh.scale.set(1 - Math.abs(swing) * 0.14, 1 + Math.abs(swing) * 0.18, 1);
    } else {
      rig.torsoMesh.scale.set(1 - Math.abs(swing) * 0.05, 1 + Math.abs(swing) * 0.06, 1);
    }
    rig.torsoMesh.rotation.z = swing * 0.09;
  } else {
    const b = Math.sin(t * 3.6);
    rig.legL.rotation.z = b * 0.08;
    rig.legR.rotation.z = -b * 0.08;
    rig.torsoMesh.scale.set(1 + b * 0.04, 1 - b * 0.03, 1);
    rig.torsoMesh.rotation.z = 0;
  }
}

export function createJellycatNpcRig(kind: NpcKind): JellycatNpcRig {
  const root = new THREE.Group();
  addBlobShadow(root, 0.76);
  const body = new THREE.Group();
  body.rotation.x = -0.22;
  root.add(body);

  const legTex = getCorduroyLeg('#fb923c', '#ea580c');
  const legL = new THREE.Group();
  legL.position.set(-0.24, 0.62, -0.04);
  const lMesh = makePlane(legTex, 0.56, 0.7, true).mesh;
  lMesh.position.set(0.05, -0.3, 0);
  legL.add(lMesh);
  body.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.24, 0.62, 0.04);
  const rMesh = makePlane(legTex, 0.56, 0.7, true).mesh;
  rMesh.position.set(0.05, -0.3, 0);
  legR.add(rMesh);
  body.add(legR);

  const torso = makePlane(drawPlushNpcTexture(kind), 2.25, 2.25, true).mesh;
  torso.position.y = 1.4;
  body.add(torso);

  return { root, body, legL, legR };
}
