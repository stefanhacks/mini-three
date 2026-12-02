import { BlurFilter, Container, Rectangle, type Renderer, Sprite, type Texture } from "pixi.js";
import { type BackgroundVariant, DEFAULT_BACKGROUND, nextBackground } from "../../app/backgroundNames";
import { createDrawContext } from "./draw";
import { BACKGROUND_VARIANTS } from "./scenes";
import { H, W } from "./scenery";

const BLUR_STRENGTH = 7;
const BLUR_QUALITY = 4;

/** Draws a scene, blurs it once with `BlurFilter`, and bakes the result into a texture. */
const renderBackground = (renderer: Renderer, variant: BackgroundVariant): Texture => {
  const ctx = createDrawContext();
  BACKGROUND_VARIANTS[variant](ctx);
  const blur = new BlurFilter({ strength: BLUR_STRENGTH, quality: BLUR_QUALITY });
  ctx.g.filters = [blur];
  const root = new Container();
  root.addChild(ctx.g);
  const texture = renderer.generateTexture({
    target: root,
    frame: new Rectangle(0, 0, W, H),
    resolution: 1,
  });
  root.destroy();
  ctx.dispose();
  blur.destroy();
  return texture;
};

export interface Backdrop {
  view: Sprite;
  variant: BackgroundVariant;
  setVariant: (variant: BackgroundVariant) => void;
  /** Switches to the next variant, wrapping around. */
  next: () => BackgroundVariant;
  /** Scales the baked texture to cover the screen. No re-render. */
  resize: (width: number, height: number) => void;
  destroy: () => void;
}

/**
 * A full-screen blurred scene. Each variant is baked the first time it is shown and kept, so cycling back is free.
 */
export const createBackdrop = (renderer: Renderer, initial: BackgroundVariant = DEFAULT_BACKGROUND): Backdrop => {
  const cache = new Map<BackgroundVariant, Texture>();
  const textureFor = (variant: BackgroundVariant): Texture => {
    const cached = cache.get(variant);
    if (cached) {
      return cached;
    }
    const texture = renderBackground(renderer, variant);
    cache.set(variant, texture);
    return texture;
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
    destroy: () => {
      view.destroy();
      cache.forEach((texture) => texture.destroy(true));
      cache.clear();
    },
  };
  return backdrop;
};
