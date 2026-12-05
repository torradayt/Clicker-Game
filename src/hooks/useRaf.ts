import { useEffect, useMemo, useRef } from 'react';

export interface RafBus {
  subscribe: (fn: () => void) => () => void;
  readonly frame: number;
}

/** Shared requestAnimationFrame clock so many animated elements cost one loop. */
export function useRaf(): RafBus {
  const subs = useRef(new Set<() => void>());
  const frameRef = useRef(0);

  useEffect(() => {
    let running = false;
    let raf = 0;
    const tick = () => {
      frameRef.current++;
      subs.current.forEach((f) => { try { f(); } catch { /* noop */ } });
      if (subs.current.size) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const start = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const api = bus;
    api.__start = start;
    return () => cancelAnimationFrame(raf);
  }, []);

  const bus = useMemo<RafBus & { __start?: () => void }>(() => {
    const obj: RafBus & { __start?: () => void } = {
      frame: 0,
      subscribe(fn: () => void) {
        subs.current.add(fn);
        obj.__start?.();
        return () => { subs.current.delete(fn); };
      },
    };
    return obj;
  }, []);

  return bus;
}
