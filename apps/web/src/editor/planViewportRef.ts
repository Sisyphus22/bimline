import type { Viewport } from '@hestia/render';

/** Last plan viewport shown (centre, zoom, size): lets commands place things in the middle of what you see. */
let last: Viewport | null = null;
export const setLastPlanViewport = (v: Viewport | null): void => { if (v) last = { ...v }; };
export const lastPlanViewport = (): Viewport | null => last;
