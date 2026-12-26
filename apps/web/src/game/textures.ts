import * as THREE from "three";

function canvasTex(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const noise = (ctx: CanvasRenderingContext2D, s: number, base: string, spots: string[], n: number, r: number) => {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = spots[i % spots.length];
    ctx.globalAlpha = 0.25 + Math.random() * 0.4;
    ctx.beginPath();
    ctx.arc(Math.random() * s, Math.random() * s, r * (0.5 + Math.random()), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

export const textures = {
  grass: () => {
    const t = canvasTex(256, (ctx, s) => noise(ctx, s, "#4e8f3a", ["#5da244", "#3f7a30", "#6ab04e"], 900, 3));
    t.repeat.set(40, 40);
    return t;
  },
  asphalt: () => {
    const t = canvasTex(256, (ctx, s) => {
      noise(ctx, s, "#35353b", ["#2c2c31", "#404047"], 700, 2);
      ctx.strokeStyle = "rgba(245,245,240,0.9)";
      ctx.lineWidth = 4;
      ctx.setLineDash([18, 14]);
      ctx.beginPath();
      ctx.moveTo(s / 2, 0);
      ctx.lineTo(s / 2, s);
      ctx.stroke();
    });
    t.repeat.set(1, 8);
    return t;
  },
  sidewalk: () => {
    const t = canvasTex(256, (ctx, s) => {
      noise(ctx, s, "#9a9a94", ["#8b8b85", "#a8a8a2"], 500, 3);
      ctx.strokeStyle = "rgba(70,70,66,0.5)";
      ctx.lineWidth = 2;
      for (let i = 0; i <= 4; i++) {
        ctx.beginPath(); ctx.moveTo((s / 4) * i, 0); ctx.lineTo((s / 4) * i, s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, (s / 4) * i); ctx.lineTo(s, (s / 4) * i); ctx.stroke();
      }
    });
    t.repeat.set(20, 4);
    return t;
  },
  brick: () => {
    const t = canvasTex(256, (ctx, s) => {
      ctx.fillStyle = "#9a5b45";
      ctx.fillRect(0, 0, s, s);
      const bh = 16, bw = 64;
      for (let y = 0, row = 0; y < s; y += bh, row++) {
        for (let x = -bw; x < s + bw; x += bw) {
          const off = row % 2 ? bw / 2 : 0;
          ctx.fillStyle = `hsl(${14 + Math.random() * 8}, ${38 + Math.random() * 14}%, ${38 + Math.random() * 12}%)`;
          ctx.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
        }
      }
    });
    t.repeat.set(3, 2);
    return t;
  },
  concrete: () => {
    const t = canvasTex(256, (ctx, s) => noise(ctx, s, "#b8b8b2", ["#a9a9a3", "#c4c4be"], 600, 4));
    t.repeat.set(4, 4);
    return t;
  },
  glass: () => {
    const t = canvasTex(128, (ctx, s) => {
      const g = ctx.createLinearGradient(0, 0, s, s);
      g.addColorStop(0, "#9fc3e8");
      g.addColorStop(0.5, "#6d94c4");
      g.addColorStop(1, "#b8d4ee");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = "rgba(240,248,255,0.7)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(10, s - 10); ctx.lineTo(s - 30, 10); ctx.stroke();
    });
    return t;
  },
};
