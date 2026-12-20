// Read geometry together, then write one progress property per visible scene.
export function progress(top: number, height: number, viewport: number, hero: boolean, header = 71) {
  const distance = hero ? viewport * 0.46 : Math.max(height - viewport * 0.35, viewport * 0.55, 1);
  return Math.min(1, Math.max(0, (hero ? header - top : viewport * 0.85 - top) / distance));
}

export function journeyProgress(top: number, viewport: number, header = 71) {
  return Math.min(1, Math.max(0, (header - top) / (viewport * 0.85)));
}

// AppScene also emits these as CSS custom properties on the artwork.
export const timing = {
  fadeRate: 4,
  playStart: 0.21,
  playRate: 1.38,
  motionStart: 0.19,
  motionRate: 1.88,
  keySpan: 0.74,
  endStart: 0.73,
  endRate: 4,
};

export function galleryIndex(time: number, count: number) {
  if (time * timing.fadeRate < 0.5) return -1;
  const play = Math.min(1, Math.max(0, (time - timing.playStart) * timing.playRate));
  return Math.round(play * (count - 1));
}

export function typedWord(time: number, keys: string[]) {
  const progress = Math.min(1, Math.max(0, (time - timing.motionStart) * timing.motionRate));
  return keys.filter((_, i) => progress >= ((i + 1) / keys.length) * timing.keySpan).join('');
}

export function bookAnswerVisible(percent: number) {
  return (percent / 100 - timing.endStart) * timing.endRate >= 1;
}

export function productProgress(top: number, height: number, stageHeight: number, header: number) {
  return Math.max(0, Math.min(1, (header - top) / Math.max(1, height - stageHeight)));
}

export function flowingProgress(top: number, height: number, viewport: number, header: number) {
  return Math.min(1, Math.max(0, (viewport - height * 0.3 - top) / Math.max(1, viewport - header)));
}

export function setupScenes() {
  const scenes = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
  if (!scenes.length) return;
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const products = scenes.map((scene) => scene.querySelector<HTMLElement>('[data-product]'));
  let scrolled = false;
  let measure = true;
  const pinned = products.map(() => false);
  function update(scene: HTMLElement, index: number, value: string) {
    const stage = products[index];
    const manual = stage?.style.getPropertyValue('--preview');
    if (scene.style.getPropertyValue('--progress') === value && !(manual && scrolled)) return;
    if (value) scene.style.setProperty('--progress', value);
    else scene.style.removeProperty('--progress');
    if (manual && !scrolled && value) return;
    const input = stage?.querySelector<HTMLInputElement>('[data-scene-range]');
    if (stage && input) {
      stage.style.removeProperty('--preview');
      input.valueAsNumber = Math.round(Number(value || 1) * 100);
      input.dispatchEvent(new Event('scene-progress'));
    }
  }
  let frame = 0;
  function paint() {
    frame = 0;
    const viewport = window.innerHeight;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height'));
    const values = scenes.map((scene, index) => {
      const { top, height } = scene.getBoundingClientRect();
      const stage = products[index];
      if (stage) {
        if (measure) pinned[index] = getComputedStyle(stage).position === 'sticky';
        if (pinned[index]) return productProgress(top, height, stage.getBoundingClientRect().height, header).toFixed(4);
        return flowingProgress(top, height, viewport, header).toFixed(4);
      }
      if (scene.dataset.scene === 'reveal')
        return progress(top, Math.min(height, viewport), viewport, false).toFixed(4);
      if (scene.dataset.scene === 'journey') return journeyProgress(top, viewport, header).toFixed(4);
      return progress(top, height, viewport, scene.dataset.scene === 'hero', header).toFixed(4);
    });
    scenes.forEach((scene, index) => update(scene, index, values[index]));
    scrolled = measure = false;
  }
  function queue(event: Event) {
    if (event.type === 'scroll') scrolled = true;
    else measure = true;
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function sync() {
    measure = true;
    if (motion.matches) {
      paint();
      window.addEventListener('scroll', queue, { passive: true });
      window.addEventListener('resize', queue);
    } else {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      cancelAnimationFrame(frame);
      frame = 0;
      scrolled = false;
      // Start reduced motion on the final frame. Manual input remains available.
      scenes.forEach((scene, index) => update(scene, index, ''));
    }
  }
  document.documentElement.dataset.scripting = 'ready';
  sync();
  motion.addEventListener('change', sync);
}
