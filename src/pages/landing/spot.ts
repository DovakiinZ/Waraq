import type { PointerEvent } from 'react';

// Tells .arc-spot where the pointer is, without re-rendering.
export function trackSpot(e: PointerEvent<HTMLElement>) {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--spot-x', `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty('--spot-y', `${e.clientY - box.top}px`);
}
