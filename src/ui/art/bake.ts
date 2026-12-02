import { type Container, type Renderer, RenderTexture, type RenderTextureOptions, type Texture } from "pixi.js";

const TRANSPARENT: [number, number, number, number] = [0, 0, 0, 0];

/** Art drawn once into a texture, and how to draw it again. */
export interface Baked {
  texture: Texture;
  /** Draws the art again into the same texture, so every sprite using it shows it again. */
  redraw: () => void;
}

/**
 * Renders what `draw` builds into a new texture. Render textures live only on the GPU: when the WebGL context is
 * lost (a phone reclaims it from an app left in the background), they come back empty and need `redraw`.
 */
export const bake = (
  renderer: Renderer,
  options: RenderTextureOptions,
  draw: () => { view: Container; dispose: () => void },
): Baked => {
  const texture = RenderTexture.create(options);
  const redraw = () => {
    const { view, dispose } = draw();
    renderer.render({ container: view, target: texture, clearColor: TRANSPARENT });
    dispose();
  };
  redraw();
  return { texture, redraw };
};
