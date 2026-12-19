// Read geometry together, then write one progress property per visible scene.
export function progress(top: number, height: number, viewport: number, hero: boolean, header = 71) {
  const distance = hero ? viewport * 0.46 : Math.max(height - viewport * 0.35, viewport * 0.55, 1);
  return Math.min(1, Math.max(0, (hero ? header - top : viewport * 0.85 - top) / distance));
}

export function journeyProgress(top: number, viewport: number, header = 71) {
  return Math.min(1, Math.max(0, (header - top) / (viewport * 0.85)));
}

export function setupScenes() {
  const scenes = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
  if (!scenes.length) return;
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  let frame = 0;
  function paint() {
    frame = 0;
    const viewport = window.innerHeight;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height'));
    const values = scenes.map((scene) => {
      const { top, height } = scene.getBoundingClientRect();
      if (scene.dataset.scene === 'reveal')
        return progress(top, Math.min(height, viewport), viewport, false).toFixed(4);
      if (scene.dataset.scene === 'journey') return journeyProgress(top, viewport, header).toFixed(4);
      return progress(top, height, viewport, scene.dataset.scene === 'hero', header).toFixed(4);
    });
    scenes.forEach((scene, index) => {
      if (scene.style.getPropertyValue('--progress') !== values[index])
        scene.style.setProperty('--progress', values[index]);
    });
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function sync() {
    if (motion.matches) {
      paint();
      window.addEventListener('scroll', queue, { passive: true });
      window.addEventListener('resize', queue);
    } else {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      cancelAnimationFrame(frame);
      frame = 0;
      scenes.forEach((scene) => scene.style.removeProperty('--progress'));
    }
  }
  sync();
  motion.addEventListener('change', sync);
  document.documentElement.dataset.scripting = 'ready';
}
