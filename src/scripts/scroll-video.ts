export function filmProgress(top: number, height: number, screenHeight: number, header: number, pinned: boolean) {
  const available = Math.max(1, screenHeight - header);
  const start = pinned ? header : header + available * 0.8;
  const distance = pinned ? height - available : height + available * 0.6;
  return Math.max(0, Math.min(1, (start - top) / Math.max(1, distance)));
}

export function setupScrollVideos() {
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  for (const scene of document.querySelectorAll<HTMLElement>('[data-scrub]')) {
    const video = scene.querySelector('video');
    if (!video?.parentElement) continue;
    const player = video;
    const shell = video.parentElement;
    let frame = 0;
    let target = -1;

    function paint() {
      frame = 0;
      if (!scene.hasAttribute('data-active') || !Number.isFinite(player.duration) || player.duration <= 0) return;
      const { top, height } = scene.getBoundingClientRect();
      const style = getComputedStyle(shell);
      const pinned = style.position === 'sticky';
      const header = parseFloat(getComputedStyle(scene).getPropertyValue('--header-height')) || 0;
      const viewport = pinned ? shell.getBoundingClientRect().height + header : window.innerHeight;
      const fraction = filmProgress(top, height, viewport, header, pinned);
      const time = fraction * Math.max(0, player.duration - 0.001);
      // Finish the current decode before seeking to the newest scroll position.
      if (player.seeking || time === target) return;
      target = time;
      if (Math.abs(player.currentTime - time) > 0.001) player.currentTime = time;
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function sync() {
      const active = motion.matches && !player.error;
      scene.toggleAttribute('data-active', active);
      player.pause();
      player.controls = !active;
      target = -1;
      if (active) {
        player.muted = true;
        window.addEventListener('scroll', queue, { passive: true });
        window.addEventListener('resize', queue);
        queue();
      } else {
        window.removeEventListener('scroll', queue);
        window.removeEventListener('resize', queue);
      }
    }
    player.addEventListener('loadedmetadata', queue);
    player.addEventListener('durationchange', queue);
    player.addEventListener('seeked', queue);
    player.addEventListener('error', sync);
    motion.addEventListener('change', sync);
    sync();
  }
}
