import { IdleClockController } from './custom-cursor-clock';
import { LiquidCursor } from './liquid-cursor';

const pointerQuery = '(min-width: 961px) and (hover: hover) and (pointer: fine)';
const nativeTargets = '[data-native-cursor], dialog:modal, iframe';
const selectors = {
  zoom: '[data-cursor-zoom]',
  hover: 'a[href], button, [role="button"], summary, [data-cursor-hover]',
  text: 'p, li, blockquote, input, textarea, select, [contenteditable]:not([contenteditable="false"]), pre, code',
};

type CursorState = 'default' | 'hover' | 'text' | 'zoom';

export function installCursor(surface = document.documentElement) {
  const pointer = matchMedia(pointerQuery);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const { signal } = listeners;
  const cursor = document.createElement('div');
  cursor.className = 'daybook-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.dataset.cursorState = 'hidden';

  const core = document.createElement('div');
  core.className = 'daybook-cursor__core';
  const viewfinder = document.createElement('div');
  viewfinder.className = 'daybook-cursor__viewfinder';
  for (let index = 0; index < 4; index++) {
    const corner = document.createElement('div');
    corner.className = 'daybook-cursor__corner';
    viewfinder.append(corner);
  }
  const liquid = new LiquidCursor();
  cursor.append(core, viewfinder, liquid.element);
  document.body.append(cursor);

  let enabled = true;
  let clockEnabled = false;
  let loading = false;
  let liquidPlaying = false;
  let clock: IdleClockController | undefined;
  let clockFollowing = false;
  let position: { x: number; y: number; time: number } | undefined;
  let frame = 0;

  function isAvailable() {
    return enabled && pointer.matches && !motion.matches && !document.hidden && !signal.aborted;
  }

  function hide() {
    surface.classList.remove('has-custom-cursor');
    cursor.dataset.cursorState = 'hidden';
    cursor.classList.remove('is-active');
    position = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
    liquid.reset();
    liquidPlaying = false;
    clock?.destroy();
    clock = undefined;
    clockFollowing = false;
  }

  function syncAvailability() {
    if (!isAvailable()) hide();
  }

  function syncLiquid() {
    const show = loading && position !== undefined;
    if (liquidPlaying === show) return;
    liquidPlaying = show;
    if (show) {
      clock?.destroy();
      clock = undefined;
      clockFollowing = false;
      liquid.start();
    } else {
      liquid.stop();
    }
  }

  function getState(target: Element): CursorState {
    if (target.closest(selectors.zoom)) return 'zoom';
    if (target.closest(selectors.hover)) return 'hover';
    if (target.closest(selectors.text)) return 'text';
    return 'default';
  }

  function move(event: PointerEvent) {
    const target = event.target;
    if (!isAvailable() || event.pointerType === 'touch' || !(target instanceof Element) || target.closest(nativeTargets)) {
      if (position) hide();
      return;
    }

    const previous = position;
    position = { x: event.clientX, y: event.clientY, time: performance.now() };
    const state = getState(target);
    cursor.dataset.cursorState = state;
    if (clockFollowing && clock && previous) {
      const distance = Math.hypot(position.x - previous.x, position.y - previous.y);
      const elapsed = Math.max(position.time - previous.time, 16);
      if (state !== 'default') {
        clock.stop();
        clockFollowing = false;
      } else if (distance / elapsed > 3) {
        clock.snap();
        clockFollowing = false;
      } else {
        clock.updateTarget(position.x, position.y);
      }
    }

    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      if (!position) return;
      cursor.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
      surface.classList.add('has-custom-cursor');
    });
    syncLiquid();
  }

  surface.addEventListener('pointermove', move, { passive: true, signal });
  surface.addEventListener('pointerleave', hide, { signal });
  surface.addEventListener('pointercancel', hide, { signal });
  surface.addEventListener('pointerdown', event => {
    if (event.button === 0 && event.pointerType !== 'touch' && position) cursor.classList.add('is-active');
  }, { passive: true, signal });
  window.addEventListener('pointerup', () => cursor.classList.remove('is-active'), { passive: true, signal });
  surface.addEventListener('click', event => {
    if (!event.detail || !clockEnabled || loading || !position ||
        !(event.target instanceof Element) || getState(event.target) !== 'default') return;
    if (clockFollowing) {
      clock?.stop();
      clockFollowing = false;
    } else {
      clock ??= new IdleClockController();
      clock.start(position.x, position.y);
      clockFollowing = true;
    }
  }, { passive: true, signal });
  window.addEventListener('blur', hide, { signal });
  document.addEventListener('visibilitychange', syncAvailability, { signal });
  pointer.addEventListener('change', syncAvailability, { signal });
  motion.addEventListener('change', syncAvailability, { signal });

  return {
    setEnabled(value: boolean) {
      enabled = value;
      syncAvailability();
    },
    setClockEnabled(value: boolean) {
      clockEnabled = value;
      if (!value) {
        clock?.stop();
        clockFollowing = false;
      }
    },
    setLoading(value: boolean) {
      loading = value;
      syncLiquid();
    },
    destroy() {
      listeners.abort();
      hide();
      cursor.remove();
    },
  };
}
