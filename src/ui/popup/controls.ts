import { Container, Rectangle } from "pixi.js";
import { type ArtKit, PALETTE } from "../art";
import { iconSprite, piece, tappable } from "../widgets";

/** The lock's square tap target. */
const LOCK_HIT = 28;

/**
 * Collapse All (−), or Expand All (+) once every section of the tab is collapsed: a chip in the section headers' art.
 * Dimmed and inert while disabled.
 */
export const createCollapseAll = (kit: ArtKit, width: number, height: number, onPress: () => void) => {
  let enabled = true;
  const view = new Container();
  const hover = piece(kit, "headerHover", width, height);
  hover.visible = false;
  const icon = iconSprite(kit.icons.minus, width / 2, height / 2, PALETTE.text.header);
  view.addChild(piece(kit, "header", width, height), hover, icon);
  tappable(view, () => {
    if (enabled) {
      onPress();
    }
  });
  view.on("pointerover", () => {
    hover.visible = enabled;
  });
  view.on("pointerout", () => {
    hover.visible = false;
  });
  return {
    view,
    /** Shows + once every section is collapsed, and dims and disables the chip unless `isEnabled`. */
    render: (allCollapsed: boolean, isEnabled: boolean) => {
      icon.texture = allCollapsed ? kit.icons.plus : kit.icons.minus;
      enabled = isEnabled;
      view.alpha = enabled ? 1 : 0.4;
      view.cursor = enabled ? "pointer" : "default";
      if (!enabled) {
        hover.visible = false;
      }
    },
  };
};

/** The owner's padlock, centred at `(x, y)`: closed while logged out, open while logged in. */
export const createLock = (kit: ArtKit, x: number, y: number, onPress: () => void) => {
  const view = iconSprite(kit.icons.lock, x, y, PALETTE.gold.light);
  view.hitArea = new Rectangle(-LOCK_HIT / 2, -LOCK_HIT / 2, LOCK_HIT, LOCK_HIT);
  tappable(view, onPress);
  return {
    view,
    render: (shown: boolean, open: boolean) => {
      view.visible = shown;
      view.texture = open ? kit.icons.unlock : kit.icons.lock;
    },
  };
};
