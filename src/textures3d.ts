import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeTex(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const fullKey = `${key}_${repeatX}_${repeatY}`;
  const existing = textureCache.get(fullKey);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  textureCache.set(fullKey, tex);
  return tex;
}

export function getSidewalkTexture(rx = 8, ry = 6): THREE.CanvasTexture {
  return makeTex(
    'sidewalk',
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#d8dee9';
      ctx.fillRect(0, 0, w, h);
      // Warm flagstone blocks
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          const shade = ((x + y) % 2 === 0) ? '#e5e9f0' : '#d2dae6';
          ctx.fillStyle = shade;
          ctx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
          // Subtle grain speckles
          ctx.fillStyle = 'rgba(100,116,139,0.14)';
          for (let i = 0; i < 12; i++) {
            const sx = x * 64 + 6 + ((i * 19 + x * 7) % 52);
            const sy = y * 64 + 6 + ((i * 31 + y * 11) % 52);
            ctx.fillRect(sx, sy, 3, 2);
          }
        }
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 64, 0);
        ctx.lineTo(i * 64, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * 64);
        ctx.lineTo(w, i * 64);
        ctx.stroke();
      }
    },
    rx,
    ry
  );
}

export function getGrassTexture(rx = 7, ry = 5): THREE.CanvasTexture {
  return makeTex(
    'grass',
    256,
    256,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#4ade80');
      grad.addColorStop(0.5, '#34d399');
      grad.addColorStop(1, '#22c55e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Painterly Dragon Quest XI grass tufts & sunny clovers
      for (let i = 0; i < 95; i++) {
        const x = (i * 53) % w;
        const y = (i * 97) % h;
        ctx.fillStyle = i % 3 === 0 ? '#86efac' : '#16a34a';
        ctx.fillRect(x, y, 4, 10);
        ctx.fillRect(x + 4, y + 3, 3, 7);
      }
      // Tiny sunlit wildflower dots
      const cols = ['#fef08a', '#ffffff', '#fbcfe8'];
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.arc((i * 71 + 17) % w, (i * 43 + 29) % h, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    rx,
    ry
  );
}

export function getCobbleTexture(rx = 7, ry = 5, tint = '#d6d3d1'): THREE.CanvasTexture {
  return makeTex(
    `cobble_${tint}`,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#78716c';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 8; row++) {
        const offset = (row % 2) * 16;
        for (let col = -1; col < 9; col++) {
          ctx.fillStyle = (row + col) % 3 === 0 ? tint : (row + col) % 2 === 0 ? '#e7e5e4' : '#c7c2be';
          ctx.beginPath();
          ctx.roundRect(col * 32 + offset + 2, row * 32 + 2, 28, 28, 6);
          ctx.fill();
        }
      }
    },
    rx,
    ry
  );
}

export function getMarbleTexture(rx = 6, ry = 5): THREE.CanvasTexture {
  return makeTex(
    'marble',
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < 2; y++) {
        for (let x = 0; x < 2; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#f8fafc' : '#e2e8f0';
          ctx.fillRect(x * 128, y * 128, 128, 128);
          ctx.strokeStyle = 'rgba(148,163,184,0.35)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x * 128 + 10, y * 128 + 20);
          ctx.bezierCurveTo(x * 128 + 50, y * 128 + 55, x * 128 + 80, y * 128 + 30, x * 128 + 120, y * 128 + 105);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 252, 252);
    },
    rx,
    ry
  );
}

export function getWoodPierTexture(rx = 6, ry = 5): THREE.CanvasTexture {
  return makeTex(
    'pier_wood',
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < 8; y++) {
        ctx.fillStyle = y % 2 === 0 ? '#a16207' : '#92400e';
        ctx.fillRect(0, y * 32 + 2, w, 28);
        ctx.fillStyle = 'rgba(69,26,3,0.3)';
        ctx.fillRect(0, y * 32 + 12, w, 2);
        ctx.fillRect(0, y * 32 + 22, w, 1);
        // Iron rivets
        ctx.fillStyle = '#451a03';
        ctx.fillRect(16, y * 32 + 14, 5, 5);
        ctx.fillRect(234, y * 32 + 14, 5, 5);
      }
    },
    rx,
    ry
  );
}

export function getBrickTexture(baseHex: string, rx = 3, ry = 3): THREE.CanvasTexture {
  return makeTex(
    `brick_${baseHex}`,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#d6d3d1'; // mortar
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) {
        const off = (r % 2) * 32;
        for (let c = -1; c < 5; c++) {
          ctx.fillStyle = baseHex;
          ctx.fillRect(c * 64 + off + 3, r * 32 + 3, 58, 26);
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
          ctx.fillRect(c * 64 + off + 3, r * 32 + 3, 58, 12);
        }
      }
    },
    rx,
    ry
  );
}

export function getWaterTexture(rx = 6, ry = 6): THREE.CanvasTexture {
  return makeTex(
    'water_ripples',
    256,
    256,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0284c7');
      grad.addColorStop(0.5, '#0ea5e9');
      grad.addColorStop(1, '#0369a1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.5)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 12; i++) {
        const y = i * 22 + 8;
        ctx.beginPath();
        ctx.moveTo((i * 35) % 90, y);
        ctx.quadraticCurveTo(((i * 35) % 90) + 40, y - 10, ((i * 35) % 90) + 80, y);
        ctx.stroke();
      }
    },
    rx,
    ry
  );
}

export function getSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  borderColor: string,
  textColor: string
): THREE.CanvasTexture {
  return makeTex(
    `sign_${title}_${subtitle}_${bgColor}`,
    512,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = textColor;
      ctx.font = 'bold 58px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, w / 2, h * 0.42);
      ctx.fillStyle = borderColor;
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText(subtitle, w / 2, h * 0.76);
    },
    1,
    1
  );
}

/**
 * Adds a Dragon Quest XI / Anime cel-shading dark outline shell to meshes inside a group!
 * Very lightweight on Intel Mac because we only apply it to key meshes (pigeons & bosses).
 */
export function addCelOutlines(group: THREE.Object3D, thickness = 1.07, color = 0x111827): void {
  const outlineMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
  });
  const toAdd: Array<{ parent: THREE.Object3D; mesh: THREE.Mesh }> = [];
  group.traverse((child) => {
    if (child instanceof THREE.Mesh && !child.userData.noOutline) {
      const m = new THREE.Mesh(child.geometry, outlineMat);
      m.position.copy(child.position);
      m.rotation.copy(child.rotation);
      m.scale.copy(child.scale).multiplyScalar(thickness);
      m.userData.noOutline = true;
      if (child.parent) {
        toAdd.push({ parent: child.parent, mesh: m });
      }
    }
  });
  for (const item of toAdd) {
    item.parent.add(item.mesh);
  }
}
