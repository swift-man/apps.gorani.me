export function filmProgress(top: number, height: number, screenHeight: number, header: number, pinned: boolean) {
  const available = Math.max(1, screenHeight - header);
  const start = pinned ? header : header + available * 0.8;
  const distance = pinned ? height - available : height + available * 0.6;
  return Math.max(0, Math.min(1, (start - top) / Math.max(1, distance)));
}

const edgeTolerance = 0.001; // seconds

function fullTimeline(player: HTMLVideoElement) {
  const { duration, seekable } = player;
  if (!Number.isFinite(duration) || seekable.length !== 1) return null;
  const start = Math.max(0, seekable.start(0));
  const end = duration - edgeTolerance;
  if (start > edgeTolerance || end <= start || seekable.end(0) < end) return null;
  return { start, end };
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
    let manual = false;
    let seekTimer: number | undefined;

    function clearSeekTimer() {
      window.clearTimeout(seekTimer);
      seekTimer = undefined;
    }
    function watchSeek() {
      if (!scene.hasAttribute('data-active') || seekTimer !== undefined) return;
      seekTimer = window.setTimeout(() => {
        seekTimer = undefined;
        if (!player.seeking) return queue();
        manual = true;
        sync();
      }, 5000);
    }

    function paint() {
      frame = 0;
      if (!scene.hasAttribute('data-active')) return;
      // Finish the current decode before seeking to the newest scroll position.
      if (player.seeking) return watchSeek();
      const timeline = fullTimeline(player);
      // Re-check activation: a lost range releases the pin instead of queuing another frame.
      if (!timeline) return sync();
      const { top, height } = scene.getBoundingClientRect();
      const style = getComputedStyle(shell);
      const pinned = style.position === 'sticky';
      const header = parseFloat(getComputedStyle(scene).getPropertyValue('--header-height')) || 0;
      const viewport = pinned ? shell.getBoundingClientRect().height + header : window.innerHeight;
      const fraction = filmProgress(top, height, viewport, header, pinned);
      const { start, end } = timeline;
      const time = Math.max(start, fraction * end);
      if (time === target) return;
      target = time;
      if (player.currentTime < start || Math.abs(player.currentTime - time) > edgeTolerance) {
        player.currentTime = time;
        if (player.seeking) watchSeek();
      }
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function sync(event?: Event) {
      // Keep native controls until the browser can actually seek. Never interrupt manual playback.
      const wasActive = scene.hasAttribute('data-active');
      if (!wasActive && (!player.paused || player.played.length > 0)) manual = true;
      const active = motion.matches && !manual && !player.error && fullTimeline(player) !== null;
      if (wasActive === active) {
        if (active) {
          // A previously clamped seek may now be reachable without another scroll.
          if (event?.type === 'progress' && Math.abs(player.currentTime - target) > 0.01) target = -1;
          queue();
        }
        return;
      }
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
        clearSeekTimer();
        window.removeEventListener('scroll', queue);
        window.removeEventListener('resize', queue);
      }
    }
    player.addEventListener('play', () => {
      if (scene.hasAttribute('data-active')) player.pause();
      else manual = true;
    });
    for (const event of ['loadedmetadata', 'durationchange', 'progress', 'canplay', 'loadeddata', 'emptied'])
      player.addEventListener(event, sync);
    player.addEventListener('seeking', watchSeek);
    player.addEventListener('seeked', () => {
      clearSeekTimer();
      queue();
    });
    player.addEventListener('error', sync);
    motion.addEventListener('change', sync);
    sync();
  }
}
