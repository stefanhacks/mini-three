/** `value` kept within `min` and `max`. When `min` is above `max`, `max` wins. */
export const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);
