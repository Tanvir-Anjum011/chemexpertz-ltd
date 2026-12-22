/** Looping clips: downloaded and played only while they are on screen. */
import { findAll } from './dom';
import { canMove, onMotionChange, prefersReducedMotion, watchVisibility } from './motion';

export function startClips() {
  const clips = findAll<HTMLVideoElement>('.media-frame video');
  const visible = new Set<HTMLVideoElement>();

  const update = (clip: HTMLVideoElement) => {
    if (!visible.has(clip) || !canMove()) {
      clip.pause();
      // Back to the still picture for visitors who prefer no motion.
      if (prefersReducedMotion() && clip.currentTime > 0) clip.load();
      return;
    }
    if (!clip.src && clip.dataset.src) clip.src = clip.dataset.src;
    clip.muted = true;
    // The browser may refuse to autoplay; the still picture then stays, which is fine.
    clip.play().catch(() => undefined);
  };

  for (const clip of clips) {
    watchVisibility(
      clip,
      (isVisible) => {
        if (isVisible) {
          visible.add(clip);
          clip.parentElement?.classList.add('is-visible');
        } else {
          visible.delete(clip);
        }
        update(clip);
      },
      { threshold: 0.15 },
    );
  }
  onMotionChange(() => clips.forEach(update));
}
