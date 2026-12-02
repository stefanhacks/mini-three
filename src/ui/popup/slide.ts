import type { Ticker } from "pixi.js";
import { clamp } from "../../math";
import { SLIDE_MS, tweenAt } from "../motion";

/**
 * The mobile detail pane's slide: its x offset, 0 when open and `away` when out of sight. `apply` shows each offset.
 * A ticker listener runs only while it moves.
 */
export const createSlide = (ticker: Ticker, away: number, apply: (x: number) => void) => {
  let x = away;
  let tween: { from: number; to: number; elapsed: number } | null = null;
  const step = (t: Ticker) => {
    if (!tween) {
      return;
    }
    tween.elapsed += t.deltaMS;
    x = tweenAt(tween.from, tween.to, tween.elapsed, SLIDE_MS);
    if (tween.elapsed >= SLIDE_MS) {
      x = tween.to;
      stop();
    }
    apply(x);
  };
  const stop = () => {
    tween = null;
    ticker.remove(step);
  };
  return {
    x: () => x,
    to: (open: boolean, animate: boolean) => {
      const to = open ? 0 : away;
      if (!animate) {
        stop();
        x = to;
        apply(x);
        return;
      }
      if ((tween ? tween.to : x) === to) {
        return;
      }
      if (!tween) {
        ticker.add(step);
      }
      // A reversal mid-way starts from where the pane is, so it never jumps.
      tween = { from: x, to, elapsed: 0 };
    },
    /** Holds the pane at `offset` while a finger drags it; the next `to` animates from there. */
    drag: (offset: number) => {
      stop();
      x = clamp(offset, 0, away);
      apply(x);
    },
    stop,
  };
};
