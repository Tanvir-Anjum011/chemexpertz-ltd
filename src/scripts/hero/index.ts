/** Starts the hero: the bottles, and the words that go with them. */
import type { BottleData } from '../bottles/bottle';
import { find } from '../dom';
import { startCaptions, type Caption } from './captions';
import { startScene } from './scene';

const hero = find('.hero');
const { bottles, clusters } = JSON.parse(hero.dataset.scene ?? '{}') as {
  bottles: (BottleData & Caption)[];
  clusters: string;
};

const captions = startCaptions(hero, bottles, {
  choose: (index) => scene?.show(index),
  approach: () => scene?.approach(),
});
const scene = startScene(hero, bottles, clusters, {
  onProgress: captions.progress,
  onCloseUp: captions.closeUp,
  onLayout: captions.layout,
});

// Pointing at a bottle and pressing it brings it to the middle, or moves in on it.
const stage = find('.hero-stage', hero);
stage.addEventListener('pointermove', (event) => {
  const under = scene?.bottleUnder(event.clientX, event.clientY);
  stage.classList.toggle('is-over-bottle', under !== undefined);
});
stage.addEventListener('click', (event) => {
  if ((event.target as Element).closest('button, a')) return;
  const under = scene?.bottleUnder(event.clientX, event.clientY);
  if (under === undefined) return;
  if (under === scene?.current()) scene.approach();
  else scene?.show(under);
});
