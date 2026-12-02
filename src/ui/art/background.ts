import { BlurFilter, Container, type Renderer, Sprite } from "pixi.js";
import { type BackgroundVariant, DEFAULT_BACKGROUND, nextBackground } from "../../app/backgroundNames";
import { type Baked, bake } from "./bake";
import { createDrawContext } from "./draw";
import { BACKGROUND_VARIANTS } from "./scenes";
import { H, W } from "./scenery";

const BLUR_STRENGTH = 7;
const BLUR_QUALITY = 4;

/** Draws a scene, blurs it once with `BlurFilter`, and bakes the result into a texture. */
const renderBackground = (renderer: Renderer, variant: BackgroundVariant): Baked =>
  bake(renderer, { width: W, height: H, resolution: 1 }, () => {
    const ctx = createDrawContext();
    BACKGROUND_VARIANTS[variant](ctx);
    const blur = new BlurFilter({ strength: BLUR_STRENGTH, quality: BLUR_QUALITY });
    ctx.g.filters = [blur];
    const root = new Container();
    root.addChild(ctx.g);
    return {
      view: root,
      dispose: () => {
        root.destroy();
        ctx.dispose();
        blur.destroy();
      },
    };
  });

export interface Backdrop {
  view: Sprite;
  variant: BackgroundVariant;
  setVariant: (variant: BackgroundVariant) => void;
  /** Switches to the next variant, wrapping around. */
  next: () => BackgroundVariant;
  /** Scales the baked texture to cover the screen. No re-render. */
  resize: (width: number, height: number) => void;
  /** Draws every baked variant again, after a lost WebGL context emptied them. */
  redraw: () => void;
  destroy: () => void;
}

/**
 * A full-screen blurred scene. Each variant is baked the first time it is shown and kept, so cycling back is free.
 */
export const createBackdrop = (renderer: Renderer, initial: BackgroundVariant = DEFAULT_BACKGROUND): Backdrop => {
  const cache = new Map<BackgroundVariant, Baked>();
  const textureFor = (variant: BackgroundVariant) => {
    const cached = cache.get(variant);
    if (cached) {
      return cached.texture;
    }
    const baked = renderBackground(renderer, variant);
    cache.set(variant, baked);
    return baked.texture;
  };

  const view = new Sprite({ texture: textureFor(initial), anchor: 0.5 });
  let size = { width: W, height: H };

  const backdrop: Backdrop = {
    view,
    variant: initial,
    setVariant: (variant) => {
      backdrop.variant = variant;
      view.texture = textureFor(variant);
      backdrop.resize(size.width, size.height);
    },
    next: () => {
      backdrop.setVariant(nextBackground(backdrop.variant));
      return backdrop.variant;
    },
    resize: (width, height) => {
      size = { width, height };
      view.scale.set(Math.max(width / W, height / H));
      view.position.set(width / 2, height / 2);
    },
    redraw: () => cache.forEach((baked) => baked.redraw()),
    destroy: () => {
      view.destroy();
      cache.forEach((baked) => baked.texture.destroy(true));
      cache.clear();
    },
  };
  return backdrop;
};
