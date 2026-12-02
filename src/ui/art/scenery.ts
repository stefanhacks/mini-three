import type { FillGradient } from "pixi.js";
import { type DrawContext, rgba } from "./draw";

// Drawing helpers the background scenes are built from, in scene coordinates.

/** Size the scenes are drawn at. They are blurred, so a modest size upscales to any screen without looking soft. */
export const BACKGROUND_WIDTH = 1024;
export const BACKGROUND_HEIGHT = 640;
/** Scenes are drawn this far past every edge, so the blur has real pixels to pull in instead of transparency. */
const BLEED = 48;

export const W = BACKGROUND_WIDTH;
export const H = BACKGROUND_HEIGHT;
export const LEFT = -BLEED;
export const RIGHT = W + BLEED;
export const TOP = -BLEED;
export const BOTTOM = H + BLEED;

export type Random = () => number;

export const sky = (ctx: DrawContext, stops: [number, number][]): void => {
  ctx.g.rect(LEFT, TOP, RIGHT - LEFT, BOTTOM - TOP).fill(ctx.linear(stops));
};

export const glow = (ctx: DrawContext, x: number, y: number, r: number, color: number, alpha: number): void => {
  ctx.g.circle(x, y, r).fill(ctx.radial([[0, rgba(color, alpha)], [0.4, rgba(color, alpha * 0.45)],
    [1, rgba(color, 0)]]));
};

export const band = (ctx: DrawContext, y: number, height: number, color: number, alpha: number): void => {
  ctx.g.rect(LEFT, y - height / 2, RIGHT - LEFT, height).fill(ctx.linear([[0, rgba(color, 0)],
    [0.5, rgba(color, alpha)], [1, rgba(color, 0)]]));
};

/**
 * Darkens toward the edges with stacked dark sheets, each with a smaller elliptical hole. (A radial
 * `FillGradient` can't do this: Pixi paints its last stop under the whole gradient texture first.)
 */
export const vignette = (ctx: DrawContext, strength: number): void => {
  const steps = 12;
  // Holes must stay inside the sheet, or Pixi drops them.
  const maxX = (RIGHT - LEFT) / 2 - 1;
  const maxY = (BOTTOM - TOP) / 2 - 1;
  for (let i = 0; i < steps; i++) {
    const t = 1 - i / steps;
    ctx.g.rect(LEFT, TOP, RIGHT - LEFT, BOTTOM - TOP).fill({ color: 0x000000, alpha: strength / steps })
      .ellipse(W / 2, H / 2, W * 0.4 + (maxX - W * 0.4) * t, H * 0.4 + (maxY - H * 0.4) * t).cut();
  }
};

/**
 * Points along a skyline: a sum of sines with random phases, plus `jag` of ridged noise for sharp peaks.
 */
export const ridge = (random: Random, baseY: number, amp: number, jag = 0, step = 6): number[] => {
  const waves = [0.004, 0.009, 0.021, 0.05].map((freq, i) => ({
    freq,
    phase: random() * Math.PI * 2,
    weight: 1 / (i + 1),
  }));
  const total = waves.reduce((sum, w) => sum + w.weight, 0);
  const points: number[] = [];
  for (let x = LEFT; x <= RIGHT; x += step) {
    const smooth = waves.reduce((sum, w) => sum + Math.sin(x * w.freq + w.phase) * w.weight, 0) / total;
    const sharp = 1 - Math.abs(Math.sin(x * 0.011 + waves[0].phase));
    points.push(x, baseY - amp * ((smooth + 1) / 2 * (1 - jag) + sharp * jag));
  }
  return points;
};

export const fillBelow = (ctx: DrawContext, points: number[], color: number, alpha = 1): void => {
  ctx.g.poly([...points, RIGHT, BOTTOM, LEFT, BOTTOM]).fill({ color, alpha });
};

export const pine = (ctx: DrawContext, x: number, baseY: number, height: number, color: number): void => {
  const tiers = 4;
  const width = height * 0.42;
  for (let i = 0; i < tiers; i++) {
    const tierTop = baseY - height + (height * 0.8 * i) / tiers;
    const tierWidth = width * (0.45 + (0.55 * (i + 1)) / tiers);
    const tierBottom = tierTop + height * 0.38;
    ctx.g.poly([x, tierTop, x + tierWidth / 2, tierBottom, x - tierWidth / 2, tierBottom]);
  }
  ctx.g.rect(x - height * 0.03, baseY - height * 0.25, height * 0.06, height * 0.25).fill(color);
};

export const forestLayer = (
  ctx: DrawContext, random: Random, baseY: number, minH: number, maxH: number, gap: number, color: number,
): void => {
  fillBelow(ctx, ridge(random, baseY, 18), color);
  for (let x = LEFT; x < RIGHT; x += gap * (0.5 + random())) {
    pine(ctx, x, baseY + 10, minH + random() * (maxH - minH), color);
  }
};

export const stars = (ctx: DrawContext, random: Random, count: number, maxY: number): void => {
  for (let i = 0; i < count; i++) {
    const r = 0.6 + random() ** 3 * 1.6;
    ctx.g.circle(LEFT + random() * (RIGHT - LEFT), TOP + random() * (maxY - TOP), r)
      .fill({ color: 0xf4f1ff, alpha: 0.4 + random() * 0.6 });
  }
};

export const crystal = (ctx: DrawContext, x: number, y: number, h: number, angle: number, color: number): void => {
  const w = h * 0.22;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const pt = (px: number, py: number) => [x + px * cos - py * sin, y + px * sin + py * cos];
  ctx.g.poly([...pt(-w / 2, 0), ...pt(-w / 2, -h * 0.75), ...pt(0, -h), ...pt(w / 2, -h * 0.75), ...pt(w / 2, 0)])
    .fill(color);
  ctx.g.poly([...pt(0, 0), ...pt(0, -h), ...pt(w / 2, -h * 0.75), ...pt(w / 2, 0)])
    .fill({ color: 0xffffff, alpha: 0.3 });
};

/** Maps points from a frame at `(x, y)` turned by `angle` into scene space. */
export const rotator = (x: number, y: number, angle: number) => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return (px: number, py: number): [number, number] => [x + px * cos - py * sin, y + px * sin + py * cos];
};

/** Height of a `ridge` drawn with the default step at `x`. */
export const ridgeAt = (points: number[], x: number): number =>
  points[Math.min(points.length / 2 - 1, Math.max(0, Math.round((x - LEFT) / 6))) * 2 + 1];

/** Small specks scattered over a horizontal strip: embers, pollen, sand. */
export const motes = (
  ctx: DrawContext, random: Random, count: number, top: number, bottom: number, colors: number[], maxR: number,
): void => {
  for (let i = 0; i < count; i++) {
    ctx.g.circle(LEFT + random() * (RIGHT - LEFT), top + random() * (bottom - top), 0.6 + random() ** 2 * maxR)
      .fill({ color: colors[Math.floor(random() * colors.length)], alpha: 0.3 + random() * 0.6 });
  }
};

/** Thin light shafts fanning out from `(x, y)` between the angles `from` and `to`. */
export const rays = (
  ctx: DrawContext, x: number, y: number, from: number, to: number, count: number, length: number, color: number,
  alpha: number,
): void => {
  const spread = 0.025;
  for (let i = 0; i < count; i++) {
    const a = from + ((to - from) * (i + 0.5)) / count;
    ctx.g.poly([x, y, x + Math.cos(a - spread) * length, y + Math.sin(a - spread) * length,
      x + Math.cos(a + spread) * length, y + Math.sin(a + spread) * length]).fill({ color, alpha });
  }
};

/** A pointed leaf from its stem at `(x, y)`, sagging by `droop` (a fraction of its length) toward the tip. */
export const leaf = (
  ctx: DrawContext, x: number, y: number, length: number, angle: number, color: number, droop = 0,
): void => {
  const pt = rotator(x, y, angle);
  const upper: number[] = [];
  const lower: number[] = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const half = length * 0.16 * Math.sin(Math.PI * t);
    const sag = droop * length * t * t;
    const [ux, uy] = pt(t * length, -half);
    const [lx, ly] = pt(t * length, half);
    upper.push(ux, uy + sag);
    lower.unshift(lx, ly + sag);
  }
  ctx.g.poly([...upper, ...lower]).fill(color);
};

export const palm = (
  ctx: DrawContext, random: Random, x: number, baseY: number, height: number, color: number,
): void => {
  const lean = (random() - 0.5) * height * 0.4;
  const top = { x: x + lean, y: baseY - height };
  ctx.g.moveTo(x, baseY).quadraticCurveTo(x + lean * 0.2, baseY - height * 0.5, top.x, top.y)
    .stroke({ width: Math.max(2, height * 0.05), color });
  for (let i = 0; i < 7; i++) {
    const angle = -Math.PI + 0.2 + (i / 6) * (Math.PI - 0.4) + (random() - 0.5) * 0.2;
    leaf(ctx, top.x, top.y, height * (0.45 + random() * 0.2), angle, color, 0.35);
  }
};

/** A stepped temple, lit from the right. */
export const ziggurat = (
  ctx: DrawContext, x: number, baseY: number, width: number, tiers: number, tierH: number, color: number,
  lit: number, dark: number,
): void => {
  for (let i = 0; i < tiers; i++) {
    const w = width * (1 - i / (tiers + 1));
    const y = baseY - tierH * (i + 1);
    ctx.g.rect(x - w / 2, y, w, tierH).fill(color);
    ctx.g.rect(x + w / 2 - w * 0.2, y, w * 0.2, tierH).rect(x - w / 2, y, w, 2).fill(lit);
  }
  const stairTop = baseY - tierH * tiers;
  ctx.g.poly([x - width * 0.08, baseY, x + width * 0.08, baseY, x + width * 0.04, stairTop, x - width * 0.04, stairTop])
    .fill(dark);
  for (let y = stairTop + 4; y < baseY; y += 5) {
    ctx.g.rect(x - width * 0.06, y, width * 0.12, 1).fill({ color: lit, alpha: 0.5 });
  }
  const shrineW = width * 0.18;
  ctx.g.rect(x - shrineW / 2, stairTop - tierH * 1.4, shrineW, tierH * 1.4).fill(color);
  ctx.g.rect(x - shrineW * 0.15, stairTop - tierH * 0.9, shrineW * 0.3, tierH * 0.9).fill(dark);
};

/** Sand over `points`, with a bright crest that is wider where the slope faces the sun on the right. */
export const dune = (ctx: DrawContext, points: number[], crest: number, body: number, depth: number): void => {
  fillBelow(ctx, points, crest);
  fillBelow(ctx, points.map((v, i) => {
    if (i % 2 === 0) {
      return v;
    }
    const rise = ((points[i - 2] ?? v) - (points[i + 2] ?? v)) / 12;
    return v + depth * Math.min(2, Math.max(0.2, 0.4 + rise * 4));
  }), body);
};

export const tent = (ctx: DrawContext, x: number, baseY: number, h: number, color: number, stripe: number): void => {
  const w = h * 0.7;
  ctx.g.moveTo(x - h * 0.1, baseY - h * 1.15).lineTo(x + h * 0.05, baseY - h * 0.8)
    .moveTo(x + h * 0.1, baseY - h * 1.12).lineTo(x - h * 0.04, baseY - h * 0.8)
    .stroke({ width: 2, color: 0x6a4a2a });
  ctx.g.poly([x - w / 2, baseY, x, baseY - h, x + w / 2, baseY]).fill(color);
  const bandAt = (f: number) => [x - (w / 2) * (1 - f), baseY - h * f, x + (w / 2) * (1 - f), baseY - h * f];
  const [ax, ay, bx, by] = bandAt(0.5);
  const [cx, cy, dx, dy] = bandAt(0.58);
  ctx.g.poly([ax, ay, bx, by, dx, dy, cx, cy]).fill(stripe);
  ctx.g.poly([x, baseY - h, x + w / 2, baseY, x + w * 0.1, baseY]).fill({ color: 0x000000, alpha: 0.18 });
  ctx.g.poly([x - w * 0.08, baseY, x, baseY - h * 0.3, x + w * 0.08, baseY]).fill(0x4a3420);
};

/** A curved tusk rising from `baseY`, bending toward `dir`. */
export const tusk = (ctx: DrawContext, x: number, baseY: number, height: number, dir: 1 | -1, color: number): void => {
  const left: number[] = [];
  const right: number[] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = x + dir * height * 0.5 * t * t;
    const cy = baseY - height * t;
    const half = height * 0.08 * (1 - t);
    left.push(cx - half, cy);
    right.unshift(cx + half, cy);
  }
  ctx.g.poly([...left, ...right]).fill(color);
};

/** A radial fill that fades `color` out to the shape's edge. Make one per colour and reuse it: each is a texture. */
export const softFill = (ctx: DrawContext, color: number): FillGradient =>
  ctx.radial([[0, rgba(color, 1)], [0.45, rgba(color, 0.6)], [1, rgba(color, 0)]]);

/** A soft-edged ellipse, for painterly clouds, haze and patches of light. */
export const puff = (
  ctx: DrawContext, fill: FillGradient, x: number, y: number, rx: number, ry: number, alpha: number,
): void => {
  ctx.g.ellipse(x, y, rx, ry).fill({ fill, alpha });
};

/** A tapering rock pillar with its right side in shade. */
export const spire = (
  ctx: DrawContext, x: number, baseY: number, w: number, h: number, color: number, shade: number,
) => {
  const top = baseY - h;
  ctx.g.poly([x - w / 2, baseY, x - w * 0.36, top + h * 0.15, x - w * 0.15, top, x + w * 0.2, top + h * 0.05,
    x + w * 0.4, top + h * 0.2, x + w / 2, baseY]).fill(color);
  ctx.g.poly([x + w * 0.05, top + h * 0.03, x + w * 0.2, top + h * 0.05, x + w * 0.4, top + h * 0.2, x + w / 2, baseY,
    x + w * 0.12, baseY]).fill(shade);
};

/** A carved pole of painted bands, topped with a face block and two wings. */
export const totem = (
  ctx: DrawContext, x: number, baseY: number, h: number, wood: number, paint: number, accent: number,
): void => {
  const w = h * 0.12;
  const top = baseY - h;
  ctx.g.rect(x - w / 2, top, w, h).fill(wood);
  ctx.g.rect(x + w * 0.15, top, w * 0.35, h).fill({ color: 0x000000, alpha: 0.22 });
  for (let i = 0; i < 3; i++) {
    ctx.g.rect(x - w / 2 - 2, baseY - h * (0.3 + i * 0.18), w + 4, 4).fill(accent);
  }
  leaf(ctx, x - w * 0.8, top + w * 0.2, w * 1.3, -2.7, accent);
  leaf(ctx, x + w * 0.8, top + w * 0.2, w * 1.3, -0.45, accent);
  ctx.g.rect(x - w * 0.9, top - w * 0.2, w * 1.8, w * 1.3).fill(paint);
  ctx.g.rect(x - w * 0.55, top + w * 0.15, w * 0.35, w * 0.22).rect(x + w * 0.2, top + w * 0.15, w * 0.35, w * 0.22)
    .fill(0x1a1008);
  ctx.g.rect(x - w * 0.6, top + w * 0.65, w * 1.2, w * 0.22).fill(0xf2e8dc);
};

/** A spear from `(x1, y1)` to a hooked blade at `(x2, y2)`. */
export const spear = (ctx: DrawContext, x1: number, y1: number, x2: number, y2: number): void => {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.g.moveTo(x1, y1).lineTo(x2, y2).stroke({ width: 5, color: 0x5a3a26 });
  leaf(ctx, x2, y2, 64, angle, 0xc8ccd4);
  const pt = rotator(x2, y2, angle);
  const [hx, hy] = pt(22, 0);
  leaf(ctx, hx, hy, 26, angle + 2.5, 0x9aa0aa);
  for (let i = 0; i < 3; i++) {
    const [bx, by] = pt(-6 - i * 6, 0);
    ctx.g.circle(bx, by, 4).fill(0x2a1a10);
  }
};

/** The four corners of a `w` by `h` box at `(x, y)` in a rotated frame, for `poly`. */
export const box = (pt: ReturnType<typeof rotator>, x: number, y: number, w: number, h: number): number[] =>
  [...pt(x, y), ...pt(x + w, y), ...pt(x + w, y + h), ...pt(x, y + h)];

/**
 * A painted diamond shield turned by `angle`: gold rim, `base` colour, a pale centre stripe, and optionally green
 * eyes.
 */
export const shield = (
  ctx: DrawContext, x: number, y: number, w: number, h: number, angle: number, base: number, stripe: number,
  eyes = false,
): void => {
  const pt = rotator(x, y, angle);
  const diamond = (s: number, sw = s) => [...pt(0, -h * s), ...pt(w * sw, 0), ...pt(0, h * s), ...pt(-w * sw, 0)];
  ctx.g.poly(diamond(1)).fill(0xd8a850);
  ctx.g.poly(diamond(0.86)).fill(base);
  ctx.g.poly(diamond(0.86, 0.22)).fill(stripe);
  if (eyes) {
    ctx.g.poly([...pt(-w * 0.5, -h * 0.2), ...pt(-w * 0.22, -h * 0.12), ...pt(-w * 0.44, -h * 0.07)])
      .poly([...pt(w * 0.5, -h * 0.2), ...pt(w * 0.22, -h * 0.12), ...pt(w * 0.44, -h * 0.07)]).fill(0x30c890);
  }
};

/** A small glowing vial on a string from `(x, y)`, swung by `angle` around that point. */
export const bottle = (ctx: DrawContext, x: number, y: number, angle: number, color: number): void => {
  const pt = rotator(x, y, angle);
  const [cx, cy] = pt(0, 52);
  ctx.g.moveTo(x, y).lineTo(...pt(0, 40)).stroke({ width: 1.5, color: 0x8a7a68 });
  glow(ctx, cx, cy, 44, color, 0.5);
  ctx.g.poly(box(pt, -7, 44, 14, 18)).fill(color);
  ctx.g.poly(box(pt, -3, 40, 6, 5)).fill(0xd8d0c0);
  ctx.g.poly(box(pt, -5, 46, 3, 12)).fill({ color: 0xffffff, alpha: 0.4 });
};

/** A stitched burlap doll on a string from `(x, y)`, swung by `angle`, with a pin through its head. */
export const doll = (ctx: DrawContext, x: number, y: number, size: number, angle: number): void => {
  const burlap = 0x7a5a3a;
  const pt = rotator(x, y, angle);
  const head = size * 1.4;
  const [hx, hy] = pt(0, head);
  ctx.g.moveTo(x, y).lineTo(hx, hy).stroke({ width: 1.5, color: 0x8a7a68 });
  ctx.g.circle(hx, hy, size * 0.35).fill(burlap);
  ctx.g.poly(box(pt, -size * 0.22, head + size * 0.3, size * 0.44, size * 0.6))
    .poly(box(pt, -size * 0.7, head + size * 0.4, size * 1.4, size * 0.14))
    .poly(box(pt, -size * 0.22, head + size * 0.85, size * 0.14, size * 0.4))
    .poly(box(pt, size * 0.08, head + size * 0.85, size * 0.14, size * 0.4)).fill(burlap);
  const cross = (ex: number) => {
    ctx.g.moveTo(...pt(ex - size * 0.07, head - size * 0.1)).lineTo(...pt(ex + size * 0.07, head + size * 0.04))
      .moveTo(...pt(ex + size * 0.07, head - size * 0.1)).lineTo(...pt(ex - size * 0.07, head + size * 0.04));
  };
  cross(-size * 0.13);
  cross(size * 0.13);
  ctx.g.stroke({ width: 1.5, color: 0x1a0a06 });
  const [px, py] = pt(size * 0.5, head - size * 0.6);
  ctx.g.moveTo(hx, hy).lineTo(px, py).stroke({ width: 1.5, color: 0xc8ccd4 });
  ctx.g.circle(px, py, 3).fill(0xa040c0);
};

/**
 * A hanging charm: a rope web behind crossed spears, painted shields and vials, each piece tilted a little at random
 * so nothing sits square. `flip` mirrors it.
 */
export const charm = (ctx: DrawContext, random: Random, x: number, y: number, size: number, flip: 1 | -1): void => {
  const tilt = (max: number) => (random() - 0.5) * 2 * max;
  const spokes = 8;
  const turn = tilt(0.3);
  const at = (k: number, r: number) => {
    const a = (k * Math.PI * 2) / spokes + turn;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  };
  for (let k = 0; k < spokes; k++) {
    const [sx, sy] = at(k, size);
    ctx.g.moveTo(x, y).lineTo(sx, sy);
  }
  [0.45, 0.8].forEach((r) => {
    const [fx, fy] = at(0, size * r);
    ctx.g.moveTo(fx, fy);
    for (let k = 1; k <= spokes; k++) {
      const [px, py] = at(k, size * r);
      ctx.g.lineTo(px, py);
    }
  });
  ctx.g.stroke({ width: 1.5, color: 0x6a5a48, alpha: 0.7 });
  const j = () => tilt(size * 0.1);
  spear(ctx, x - size * 0.9 + j(), y + size * 0.9 + j(), x + size * 0.95 + j(), y - size * 0.85 + j());
  spear(ctx, x + size * 0.9 + j(), y + size * 0.9 + j(), x - size * 0.95 + j(), y - size * 0.85 + j());
  tusk(ctx, x - size * 0.55, y + size * 0.55, size * 0.5, 1, 0xe8dccc);
  tusk(ctx, x + size * 0.55, y + size * 0.55, size * 0.5, -1, 0xe8dccc);
  shield(ctx, x + flip * size * 0.55, y - size * 0.45, size * 0.2, size * 0.32, tilt(0.6), 0x8a4aa8, 0xf2e8dc);
  shield(ctx, x - flip * size * 0.5, y - size * 0.25, size * 0.18, size * 0.28, tilt(0.6), 0xc8302a, 0xf2e8dc);
  shield(ctx, x, y + size * 0.05, size * 0.3, size * 0.52, tilt(0.04), 0xc8302a, 0xf2e8dc, true);
  bottle(ctx, x - flip * size * 0.85, y - size * 0.2 - 40, tilt(0.3), 0x3a5ad8);
  bottle(ctx, x + flip * size * 0.85, y - size * 0.1 - 40, tilt(0.3), 0xa060e0);
  bottle(ctx, x - flip * size * 0.3, y + size * 0.85 - 40, tilt(0.3), 0x40c060);
};
