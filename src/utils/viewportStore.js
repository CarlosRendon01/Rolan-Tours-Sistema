/** One resize/orientation subscription for all responsive hooks. Stable snapshots avoid empty renders. */
export function createViewportStore(target, schedule = (callback) => requestAnimationFrame(callback), cancel = (id) => cancelAnimationFrame(id)) {
  const subscribers = new Set();
  let snapshot = target ? { ancho:target.innerWidth, alto:target.innerHeight, pixelRatio:target.devicePixelRatio || 1 } : { ancho:1280, alto:800, pixelRatio:1 };
  let frame = null;
  const update = () => {
    frame = null;
    if (!target) return;
    const next = { ancho:target.innerWidth, alto:target.innerHeight, pixelRatio:target.devicePixelRatio || 1 };
    if (Object.keys(next).every((key) => next[key] === snapshot[key])) return;
    snapshot = next;
    subscribers.forEach((notify) => notify());
  };
  const resize = () => { if (frame === null) frame = schedule(update); };
  return {
    getSnapshot:() => snapshot,
    subscribe(notify) {
      if (!subscribers.size && target) { update(); target.addEventListener('resize', resize, {passive:true}); target.addEventListener('orientationchange', resize, {passive:true}); }
      subscribers.add(notify);
      return () => {
        subscribers.delete(notify);
        if (!subscribers.size && target) { target.removeEventListener('resize', resize); target.removeEventListener('orientationchange', resize); if (frame !== null) { cancel(frame); frame = null; } }
      };
    },
  };
}
export const viewportStore = createViewportStore(typeof window === 'undefined' ? null : window);
