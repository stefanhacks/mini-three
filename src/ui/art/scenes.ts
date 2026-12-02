import type { BackgroundVariant } from "../../app/backgroundNames";
import { clamp } from "../../math";
import { type DrawContext, createRandom } from "./draw";
import {
  BOTTOM, H, LEFT, RIGHT, TOP, W, band, charm, crystal, doll, dune, fillBelow, forestLayer, glow, leaf, motes, palm,
  pine, puff, rays, ridge, ridgeAt, sky, softFill, spire, stars, tent, totem, tusk, vignette, ziggurat,
} from "./scenery";

// The popup covers the middle of the screen, so each scene keeps its focal points (moon, sun, glows) near the
// edges and corners, where they show around the window.

const moonlitForest = (ctx: DrawContext): void => {
  const random = createRandom(11);
  const moon = { x: W * 0.84, y: H * 0.17 };
  sky(ctx, [[0, 0x0a1834], [0.4, 0x22476e], [0.66, 0x6189ab], [0.8, 0x2c4a66], [1, 0x0b1626]]);
  stars(ctx, random, 260, H * 0.5);
  glow(ctx, moon.x, moon.y, 300, 0xb4d4ee, 0.55);
  ctx.g.circle(moon.x, moon.y, 38).fill(0xf6f2dc);
  ctx.g.circle(moon.x - 11, moon.y - 7, 8).circle(moon.x + 13, moon.y + 9, 5).fill({ color: 0xcfcab2, alpha: 0.6 });
  fillBelow(ctx, ridge(random, H * 0.62, 90, 0.4), 0x3a5f80);
  band(ctx, H * 0.62, 100, 0xa9c8de, 0.4);
  forestLayer(ctx, random, H * 0.7, 40, 80, 22, 0x264463);
  band(ctx, H * 0.74, 80, 0x8fb2cc, 0.35);
  forestLayer(ctx, random, H * 0.82, 90, 160, 36, 0x15293f);
  band(ctx, H * 0.86, 70, 0x7ea3bf, 0.22);
  forestLayer(ctx, random, H * 1.02, 220, 380, 80, 0x08121e);
  vignette(ctx, 0.55);
};

const duskCoast = (ctx: DrawContext): void => {
  const random = createRandom(23);
  const horizon = H * 0.62;
  const sun = { x: W * 0.15, y: horizon - 8 };
  sky(ctx, [[0, 0x2a1640], [0.25, 0x6a2f5e], [0.48, 0xc9583f], [0.62, 0xf7b366], [0.63, 0x6a3a58], [1, 0x1a0f24]]);
  glow(ctx, sun.x, sun.y, 380, 0xffb070, 0.7);
  ctx.g.circle(sun.x, sun.y, 30).fill(0xffe6b5);
  for (let i = 0; i < 12; i++) {
    const y = H * (0.08 + random() * 0.4);
    ctx.g.ellipse(LEFT + random() * (RIGHT - LEFT), y, 90 + random() * 160, 6 + random() * 10)
      .fill({ color: y < H * 0.28 ? 0x8a3a6a : 0xf08a5a, alpha: 0.45 + random() * 0.3 });
  }
  // Sea below the horizon, with the sun's reflection broken into ripples.
  ctx.g.rect(LEFT, horizon, RIGHT - LEFT, BOTTOM - horizon).fill(ctx.linear([[0, 0x7a4060], [1, 0x1a0f24]]));
  for (let i = 0; i < 80; i++) {
    const y = horizon + 3 + random() ** 1.6 * (H - horizon);
    const spread = 30 + (y - horizon) * 0.8;
    ctx.g.ellipse(sun.x + (random() - 0.5) * spread, y, 10 + random() * 40, 1.5)
      .fill({ color: 0xffc98a, alpha: 0.6 * (1 - (y - horizon) / (H - horizon)) + 0.1 });
  }
  // The peninsula: a long headland running out to sea from the right.
  const far = ridge(random, horizon, 150, 0.2);
  const headland: number[] = [];
  for (let i = 0; i < far.length; i += 2) {
    const x = far[i];
    const t = clamp((x - W * 0.5) / (W * 0.4), 0, 1);
    headland.push(x, horizon - (horizon - far[i + 1]) * t);
  }
  fillBelow(ctx, headland, 0x3a1d3e);
  band(ctx, horizon + 3, 24, 0xf7b366, 0.3);
  const towerX = W * 0.9;
  const towerBase = headland[Math.round((towerX - LEFT) / 6) * 2 + 1] + 4;
  ctx.g.poly([towerX - 10, towerBase, towerX + 10, towerBase, towerX + 6, towerBase - 70, towerX - 6, towerBase - 70])
    .fill(0x220f28);
  glow(ctx, towerX, towerBase - 74, 50, 0xffd27a, 0.9);
  vignette(ctx, 0.5);
};

const crystalCavern = (ctx: DrawContext): void => {
  const random = createRandom(37);
  sky(ctx, [[0, 0x080a12], [0.5, 0x15202e], [1, 0x090b12]]);
  glow(ctx, W * 0.1, H * 0.62, 420, 0x2fd1c5, 0.6);
  glow(ctx, W * 0.9, H * 0.4, 380, 0x8a4dff, 0.55);
  glow(ctx, W * 0.55, H * 1.0, 300, 0x5fd8ff, 0.35);
  // Back wall layers, hanging from the ceiling and rising from the floor.
  const ceiling = (baseY: number, amp: number, color: number, spikes: number, spikeLen: number) => {
    const points = ridge(random, baseY, -amp, 0.3);
    ctx.g.poly([...points, RIGHT, TOP, LEFT, TOP]).fill(color);
    for (let i = 0; i < spikes; i++) {
      const x = LEFT + random() * (RIGHT - LEFT);
      const len = spikeLen * (0.4 + random());
      const top = baseY - 20;
      ctx.g.poly([x - len * 0.12, top, x + len * 0.12, top, x, top + len]).fill(color);
    }
  };
  const floor = (baseY: number, amp: number, color: number, spikes: number, spikeLen: number) => {
    fillBelow(ctx, ridge(random, baseY, amp, 0.3), color);
    for (let i = 0; i < spikes; i++) {
      const x = LEFT + random() * (RIGHT - LEFT);
      const len = spikeLen * (0.4 + random());
      ctx.g.poly([x - len * 0.15, baseY + 20, x + len * 0.15, baseY + 20, x, baseY + 20 - len]).fill(color);
    }
  };
  ceiling(H * 0.14, 50, 0x1a2636, 14, 120);
  floor(H * 0.8, 60, 0x172231, 10, 110);
  band(ctx, H * 0.72, 120, 0x2fd1c5, 0.15);
  ceiling(H * 0.05, 40, 0x0a0e16, 10, 170);
  const clusters: [number, number, number][] = [[W * 0.1, H * 0.86, 0x37e0d2], [W * 0.9, H * 0.82, 0xa070ff],
    [W * 0.55, H * 0.97, 0x5fd8ff]];
  clusters.forEach(([cx, cy, color]) => {
    glow(ctx, cx, cy - 40, 150, color, 0.6);
    for (let i = 0; i < 8; i++) {
      crystal(ctx, cx + (random() - 0.5) * 90, cy, 50 + random() * 80, (random() - 0.5) * 0.9, color);
    }
  });
  floor(H * 0.96, 24, 0x05070b, 12, 120);
  for (let i = 0; i < 120; i++) {
    ctx.g.circle(LEFT + random() * (RIGHT - LEFT), TOP + random() * (BOTTOM - TOP), 1 + random() * 2)
      .fill({ color: random() > 0.5 ? 0x8ff5ec : 0xc8a8ff, alpha: 0.3 + random() * 0.6 });
  }
  vignette(ctx, 0.6);
};

const mistyPeaks = (ctx: DrawContext): void => {
  const random = createRandom(53);
  sky(ctx, [[0, 0x2a3a60], [0.25, 0x6a80a8], [0.45, 0xe6c3a8], [0.6, 0xb7bfd0], [1, 0x2a3346]]);
  glow(ctx, W * 0.86, H * 0.36, 320, 0xffd9b8, 0.7);
  const layers: [number, number, number, number][] = [
    [H * 0.52, 150, 0x7d8eaa, 0xd8dee8],
    [H * 0.64, 120, 0x56678a, 0xc3ccda],
    [H * 0.78, 90, 0x36435e, 0],
    [H * 0.94, 60, 0x18202f, 0],
  ];
  layers.forEach(([baseY, amp, rock, snow], i) => {
    const points = ridge(random, baseY, amp, 0.65, 5);
    if (snow) {
      fillBelow(ctx, points, snow);
      fillBelow(ctx, points.map((v, j) => (j % 2 === 1 ? v + 14 + i * 6 : v)), rock);
    } else {
      fillBelow(ctx, points, rock);
    }
    band(ctx, baseY + 10, 110, 0xd5dce8, 0.35 - i * 0.07);
  });
  vignette(ctx, 0.5);
};

const jungleForest = (ctx: DrawContext): void => {
  const random = createRandom(67);
  const sun = { x: W * 0.1, y: H * 0.12 };
  sky(ctx, [[0, 0x2a3a16], [0.3, 0x8a9a3a], [0.5, 0xf0dc78], [0.66, 0x9a8a3e], [1, 0x1a1408]]);
  glow(ctx, sun.x, sun.y, 380, 0xfff0a0, 0.65);
  rays(ctx, sun.x, sun.y, 0.25, 1.25, 9, 1100, 0xfff3b0, 0.16);
  const far = ridge(random, H * 0.56, 120, 0.15);
  fillBelow(ctx, far, 0x6a7e38);
  ziggurat(ctx, W * 0.7, ridgeAt(far, W * 0.7) + 20, 220, 5, 26, 0x7a6a42, 0xa8965e, 0x4a4026);
  band(ctx, H * 0.58, 110, 0xe8dc8c, 0.4);
  const mid = ridge(random, H * 0.72, 40, 0.1);
  fillBelow(ctx, mid, 0x3c5a22);
  for (let x = LEFT; x < RIGHT; x += 60 + random() * 80) {
    palm(ctx, random, x, ridgeAt(mid, x) + 6, 70 + random() * 60, 0x3c5a22);
  }
  band(ctx, H * 0.76, 90, 0xc8cc78, 0.3);
  const near = ridge(random, H * 0.88, 30, 0);
  fillBelow(ctx, near, 0x2e2412);
  // Tall palms only near the edges, so the middle stays open behind the popup.
  [W * 0.02, W * 0.1, W * 0.9, W * 0.98].forEach((x) => {
    palm(ctx, random, x, ridgeAt(near, x) + 10, 220 + random() * 100, 0x1a1a0c);
  });
  // Canopy along the top, with vines hanging from it.
  ctx.g.poly([...ridge(random, H * 0.06, -50, 0.2), RIGHT, TOP, LEFT, TOP]).fill(0x0e1808);
  for (let i = 0; i < 26; i++) {
    const x = LEFT + random() * (RIGHT - LEFT);
    const len = 60 + random() * 260;
    const sway = (random() - 0.5) * 60;
    ctx.g.moveTo(x, TOP).quadraticCurveTo(x + sway, TOP + len * 0.6, x + sway * 0.3, TOP + len)
      .stroke({ width: 1.5 + random() * 2, color: 0x1a2a0e });
    leaf(ctx, x + sway * 0.3, TOP + len, 14 + random() * 10, Math.PI / 2 + (random() - 0.5), 0x2a4214);
  }
  // Big leaves in the bottom corners.
  for (let i = 0; i < 30; i++) {
    const left = i % 2 === 0;
    const x = left ? LEFT + random() * 180 : RIGHT - random() * 180;
    const angle = left ? -0.3 - random() * 1.1 : -Math.PI + 0.3 + random() * 1.1;
    leaf(ctx, x, BOTTOM - random() * 80, 120 + random() * 120, angle, random() > 0.5 ? 0x0c1606 : 0x2a3010, 0.2);
  }
  motes(ctx, random, 70, TOP, H * 0.7, [0xfff2a0, 0xe0e890], 1.8);
  vignette(ctx, 0.5);
};

const redVolcano = (ctx: DrawContext): void => {
  const random = createRandom(79);
  const crater = { x: W * 0.84, y: H * 0.3 };
  sky(ctx, [[0, 0x070303], [0.3, 0x240806], [0.55, 0x701a0a], [0.7, 0x3a0e08], [1, 0x080303]]);
  for (let i = 0; i < 18; i++) {
    const t = i / 18;
    ctx.g.ellipse(crater.x - t * W * 0.35 + (random() - 0.5) * 40, crater.y - 20 - t * H * 0.3, 50 + t * 120,
      25 + t * 40).fill({ color: 0x1a0c0a, alpha: 0.5 });
  }
  glow(ctx, crater.x, crater.y, 260, 0xff5a1a, 0.6);
  fillBelow(ctx, ridge(random, H * 0.58, 160, 0.7), 0x1e0a08);
  ctx.g.poly([crater.x - 260, H * 0.7, crater.x - 40, crater.y, crater.x + 40, crater.y, crater.x + 260, H * 0.7])
    .fill(0x2a0e0a);
  ctx.g.ellipse(crater.x, crater.y, 40, 6).fill(0xffa040);
  for (let i = 0; i < 4; i++) {
    const x = crater.x + (random() - 0.5) * 60;
    ctx.g.moveTo(x, crater.y).quadraticCurveTo(x + (random() - 0.5) * 120, crater.y + 80,
      x + (random() - 0.5) * 220, H * 0.66).stroke({ width: 2 + random() * 3, color: 0xff6a1a, alpha: 0.85 });
  }
  band(ctx, H * 0.62, 90, 0xff4a10, 0.25);
  // A cliff on the left, with lava pouring off it.
  ctx.g.poly([LEFT, TOP, W * 0.18, TOP, W * 0.2, H * 0.3, W * 0.16, H * 0.5, W * 0.18, H * 0.8, LEFT, BOTTOM])
    .fill(0x120605);
  [W * 0.05, W * 0.13].forEach((x, i) => {
    const top = H * (0.2 + i * 0.12);
    glow(ctx, x, H * 0.6, 180, 0xff5010, 0.5);
    ctx.g.rect(x - 10 + i * 3, top, 20 - i * 6, H * 0.85 - top)
      .fill(ctx.linear([[0, 0xffe080], [0.3, 0xff8a20], [1, 0xd8300a]]));
  });
  // Basalt columns, their tops catching the glow.
  for (let x = LEFT; x < RIGHT; x += 14 + random() * 18) {
    const h = 30 + random() * 90;
    const w = 14 + random() * 16;
    ctx.g.rect(x, H * 0.78 - h, w, h + 100).fill(0x150706);
    ctx.g.rect(x, H * 0.78 - h, w, 3).fill({ color: 0xff5a1a, alpha: 0.5 });
  }
  ctx.g.poly([...ridge(random, H * 0.84, 8, 0), RIGHT, BOTTOM, LEFT, BOTTOM])
    .fill(ctx.linear([[0, 0xffd060], [0.15, 0xff7a1a], [1, 0x8a1806]]));
  for (let i = 0; i < 60; i++) {
    ctx.g.ellipse(LEFT + random() * (RIGHT - LEFT), H * (0.86 + random() * 0.12), 8 + random() * 30, 1.5)
      .fill({ color: 0xffe8a0, alpha: 0.5 });
  }
  glow(ctx, W * 0.5, H * 0.95, 420, 0xff6a20, 0.45);
  fillBelow(ctx, ridge(random, H * 0.97, 70, 0.15, 4), 0x050202);
  motes(ctx, random, 160, TOP, BOTTOM, [0xffb040, 0xff6a1a, 0xffe08a], 2);
  vignette(ctx, 0.6);
};

const duneProwl = (ctx: DrawContext): void => {
  const random = createRandom(97);
  const sun = { x: W * 0.62, y: H * 0.52 };
  sky(ctx, [[0, 0x8a5a50], [0.3, 0xb87e6a], [0.5, 0xe0a888], [0.62, 0xf4c8a0], [0.7, 0xe0b088], [1, 0xc08a60]]);
  glow(ctx, sun.x, sun.y, 560, 0xffe0b0, 0.7);
  glow(ctx, sun.x, sun.y, 170, 0xfff8e0, 0.9);
  rays(ctx, sun.x, sun.y, -2.8, -0.4, 10, 900, 0xfff0d0, 0.05);
  // Jagged ranges right of the sun: overlapping peaks with uneven slopes, fading into the haze.
  const range = (baseY: number, amp: number, color: number) => {
    const peaks = Array.from({ length: 9 }, () => ({
      x: W * (0.42 + random() * 0.66),
      h: amp * (0.3 + random() * 0.7),
      slope: 0.5 + random() * 0.9,
    }));
    const points: number[] = [];
    for (let x = LEFT; x <= RIGHT; x += 4) {
      const height = Math.max(0, ...peaks.map((p) => p.h - Math.abs(x - p.x) * p.slope));
      points.push(x, baseY - height - random() * 3);
    }
    fillBelow(ctx, points, color);
  };
  fillBelow(ctx, ridge(random, H * 0.63, 40, 0.3, 4), 0xeec0a0);
  range(H * 0.63, 150, 0xe8b498);
  band(ctx, H * 0.6, 100, 0xf8d0b0, 0.5);
  range(H * 0.68, 210, 0xb88070);
  band(ctx, H * 0.67, 70, 0xf4c8a0, 0.45);
  // A long dune rising to the left, with weathered stone spires along it.
  const slopeBase = ridge(random, H * 0.68, 16, 0);
  const slope = slopeBase.map((v, i) => (i % 2 === 0 ? v
    : v - 130 * clamp((W * 0.5 - slopeBase[i - 1]) / (W * 0.55), 0, 1) ** 1.4));
  dune(ctx, slope, 0xecc496, 0xdcac7e, 4);
  ([[0.14, 110, 1], [0.2, 84, -1], [0.25, 64, 1], [0.3, 40, -1]] as const).forEach(([fx, h, dir]) => {
    tusk(ctx, W * fx, ridgeAt(slope, W * fx) + 6, h, dir, 0xb08470);
  });
  band(ctx, H * 0.7, 60, 0xf8d8b0, 0.4);
  dune(ctx, ridge(random, H * 0.8, 26, 0), 0xe6b886, 0xd49e6e, 6);
  // Ripples, and the sun's glare trailing toward the viewer.
  for (let i = 0; i < 70; i++) {
    ctx.g.ellipse(LEFT + random() * (RIGHT - LEFT), H * (0.78 + random() * 0.22), 20 + random() * 60, 1.2)
      .fill({ color: 0xa8704a, alpha: 0.18 });
  }
  for (let i = 0; i < 90; i++) {
    const y = H * (0.74 + random() * 0.26);
    const spread = 60 + (y - H * 0.74) * 1.6;
    ctx.g.ellipse(sun.x + (random() - 0.5) * spread, y, 10 + random() * 40, 1.2)
      .fill({ color: 0xfff4dc, alpha: 0.15 + random() * 0.3 });
  }
  motes(ctx, random, 50, H * 0.3, BOTTOM, [0xfff0d8], 1.2);
  vignette(ctx, 0.35);
};

const plainMulgore = (ctx: DrawContext): void => {
  const random = createRandom(101);
  const horizon = H * 0.6;
  sky(ctx, [[0, 0x2a64a8], [0.25, 0x5a90c8], [0.45, 0xa8c4d8], [0.58, 0xdce4e4], [1, 0x7a9a6a]]);
  // Bright billowing cloud on the left, a grey storm mass on the right.
  const white = softFill(ctx, 0xffffff);
  const grey = softFill(ctx, 0x7a8698);
  for (let i = 0; i < 14; i++) {
    puff(ctx, grey, W * (0.68 + random() * 0.4), H * random() * 0.5, 160 + random() * 160, 90 + random() * 80, 0.55);
  }
  for (let i = 0; i < 26; i++) {
    puff(ctx, white, W * (0.08 + random() * 0.7), H * (0.04 + random() * 0.42), 90 + random() * 140,
      40 + random() * 70, 0.6);
  }
  glow(ctx, W * 0.55, H * 0.18, 300, 0xfff8e0, 0.6);
  rays(ctx, W * 0.55, H * 0.18, 1.5, 2.3, 6, 700, 0xfff8e0, 0.06);
  fillBelow(ctx, ridge(random, horizon, 70, 0.5), 0xaab8c6);
  // A tall plateau in the haze, with buildings on top and thinner spires roped to it.
  const mesaX = W * 0.66;
  const mesaTop = H * 0.28;
  [[W * 0.55, H * 0.42, 50], [W * 0.79, H * 0.36, 60]].forEach(([x, top, w]) => {
    spire(ctx, x, horizon + 20, w, horizon + 20 - top, 0xc0c6d0, 0xaab2c0);
    ctx.g.moveTo(mesaX, mesaTop + 10).lineTo(x, top + 6).stroke({ width: 1, color: 0x8a92a0 });
  });
  ctx.g.poly([mesaX - 100, horizon + 20, mesaX - 80, mesaTop, mesaX + 80, mesaTop, mesaX + 100, horizon + 20])
    .fill(0xb4bcc8);
  ctx.g.poly([mesaX + 20, mesaTop, mesaX + 80, mesaTop, mesaX + 100, horizon + 20, mesaX + 30, horizon + 20])
    .fill(0x9ea6b4);
  ctx.g.rect(mesaX - 60, mesaTop - 18, 34, 18).rect(mesaX + 20, mesaTop - 14, 40, 14)
    .rect(mesaX - 8, mesaTop - 60, 14, 60).fill(0x98a0ae);
  ctx.g.poly([mesaX - 64, mesaTop - 18, mesaX - 43, mesaTop - 36, mesaX - 22, mesaTop - 18]).fill(0x98a0ae);
  band(ctx, horizon, 140, 0xe4ecf2, 0.55);
  // The valley floor, with a lake catching the sky.
  fillBelow(ctx, ridge(random, horizon + 18, 12, 0), 0x96b676);
  ctx.g.ellipse(W * 0.62, H * 0.7, 110, 9).fill(0xbcd4e4);
  // Sandstone cliffs on the left, streaked, with grass and pines along the rim.
  const rim: number[] = [];
  for (let x = LEFT; x <= W * 0.22; x += 6) {
    rim.push(x, H * 0.1 + ((x - LEFT) / (W * 0.22 - LEFT)) ** 2 * H * 0.26 + random() * 4);
  }
  ctx.g.poly([...rim, W * 0.27, H * 0.66, LEFT, H * 0.72]).fill(0xb07a5a);
  for (let i = 0; i < 40; i++) {
    const x = LEFT + random() * (W * 0.22 - LEFT);
    const top = ridgeAt(rim, x) + 4;
    ctx.g.rect(x, top, 2 + random() * 6, H * 0.66 - top).fill({ color: random() > 0.5 ? 0xd8a27a : 0x7a4a36,
      alpha: 0.3 });
  }
  // Ledges, some holding grass.
  for (let i = 0; i < 12; i++) {
    const x = LEFT + random() * (W * 0.2 - LEFT);
    const y = ridgeAt(rim, x) + 20 + random() * (H * 0.6 - ridgeAt(rim, x));
    ctx.g.rect(x, y, 30 + random() * 50, 4).fill({ color: 0x6a3a2a, alpha: 0.5 });
    ctx.g.rect(x, y - 4, 20 + random() * 30, 4).fill({ color: 0x6a9a3a, alpha: random() > 0.5 ? 0.8 : 0 });
  }
  const grassLine: number[] = [];
  for (let i = rim.length - 2; i >= 0; i -= 2) {
    grassLine.push(rim[i], rim[i + 1] + 10);
  }
  ctx.g.poly([...rim, ...grassLine]).fill(0x6a9a3a);
  for (let i = 0; i < rim.length; i += 8) {
    pine(ctx, rim[i], rim[i + 1] + 4, 20 + random() * 24, 0x2a4a26);
  }
  spire(ctx, W * 0.27, H * 0.68, 64, 130, 0xa87256, 0x7e5240);
  spire(ctx, W * 0.34, H * 0.68, 50, 90, 0xa87256, 0x7e5240);
  // A green hill rising on the right.
  ctx.g.poly([W * 0.76, H * 0.72, W * 0.9, H * 0.52, RIGHT, H * 0.44, RIGHT, BOTTOM, W * 0.76, BOTTOM]).fill(0x5a8a3a);
  ctx.g.poly([W * 0.92, H * 0.5, RIGHT, H * 0.43, RIGHT, H * 0.56, W * 0.95, H * 0.58]).fill(0x8a6a58);
  const mid = ridge(random, H * 0.76, 30, 0);
  fillBelow(ctx, mid, 0x6a9e3c);
  const sunlit = softFill(ctx, 0xe4ec7a);
  for (let i = 0; i < 5; i++) {
    puff(ctx, sunlit, W * (0.15 + random() * 0.5), H * (0.8 + random() * 0.08), 160 + random() * 80, 30, 0.55);
  }
  ctx.g.moveTo(LEFT, H * 0.96).quadraticCurveTo(W * 0.25, H * 0.84, W * 0.5, H * 0.82)
    .stroke({ width: 26, color: 0xd0a878, alpha: 0.85 });
  ctx.g.moveTo(W * 0.5, H * 0.82).quadraticCurveTo(W * 0.58, H * 0.8, W * 0.66, H * 0.75)
    .stroke({ width: 12, color: 0xd0a878, alpha: 0.7 });
  tent(ctx, W * 0.43, ridgeAt(mid, W * 0.43) + 4, 50, 0xe8dcc0, 0x8a5a3a);
  totem(ctx, W * 0.28, H * 0.9, 190, 0x6a4a2e, 0xc8402a, 0x3a9a8a);
  // Dark grass and a weathered post in the foreground.
  const near = ridge(random, H * 0.97, 30, 0);
  fillBelow(ctx, near, 0x2e4220);
  for (let i = 0; i < 200; i++) {
    const x = LEFT + random() * (RIGHT - LEFT);
    const base = ridgeAt(near, x) + random() * 30;
    const h = 10 + random() * 26;
    ctx.g.poly([x - 2, base, x + (random() - 0.5) * h * 0.6, base - h, x + 2, base])
      .fill(random() > 0.5 ? 0x3a5a26 : 0x22341a);
  }
  ctx.g.poly([W * 0.74, H * 0.8, RIGHT, H * 0.74, RIGHT, H * 0.77, W * 0.74, H * 0.83]).fill(0x4a3426);
  ctx.g.rect(W * 0.88, H * 0.72, 34, BOTTOM - H * 0.72).fill(0x3a2a1e);
  ctx.g.rect(W * 0.88, H * 0.76, 34, 8).fill(0x8a2a1e);
  vignette(ctx, 0.3);
};

const theVoodoo = (ctx: DrawContext): void => {
  const random = createRandom(113);
  sky(ctx, [[0, 0x050306], [0.5, 0x140810], [0.8, 0x24080c], [1, 0x0a0305]]);
  glow(ctx, W * 0.5, H * 1.05, 460, 0xb8201a, 0.4);
  const far = ridge(random, H * 0.84, 40, 0.2);
  fillBelow(ctx, far, 0x14060a);
  for (let x = LEFT; x < RIGHT; x += 80 + random() * 120) {
    palm(ctx, random, x, ridgeAt(far, x) + 6, 90 + random() * 70, 0x14060a);
  }
  glow(ctx, W * 0.12, H * 0.4, 300, 0x8a1a1a, 0.45);
  glow(ctx, W * 0.88, H * 0.44, 280, 0x8a1a1a, 0.45);
  charm(ctx, random, W * 0.12, H * 0.4, 200, 1);
  charm(ctx, random, W * 0.88, H * 0.44, 180, -1);
  tusk(ctx, W * 0.02, BOTTOM, 170, 1, 0xe8dccc);
  tusk(ctx, W * 0.98, BOTTOM, 170, -1, 0xe8dccc);
  doll(ctx, W * 0.74, H * 0.8 - 42, 30, 0.25);
  motes(ctx, random, 80, H * 0.3, BOTTOM, [0xffd040, 0xffffff, 0xff5a2a], 1.6);
  vignette(ctx, 0.5);
};

export const BACKGROUND_VARIANTS = {
  moonlitForest,
  duskCoast,
  crystalCavern,
  mistyPeaks,
  jungleForest,
  redVolcano,
  duneProwl,
  plainMulgore,
  theVoodoo,
} satisfies Record<BackgroundVariant, (ctx: DrawContext) => void>;
