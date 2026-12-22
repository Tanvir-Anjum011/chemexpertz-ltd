/** Starts the hero: the canvas scene, its hotspots and the product card. */
import { find } from '../dom';
import { startHotspots } from './hotspots';
import { startScene } from './scene';
import { startSpotlight } from './spotlight';
import type { SceneProduct } from './vial';

const hero = find('.hero');
const sceneFrame = find('.hero-scene', hero);
const products = JSON.parse(hero.dataset.products ?? '[]') as SceneProduct[];

const hotspots = startHotspots(hero);
const spotlight = startSpotlight(hero, products, (index) => scene?.show(index));
const scene = startScene(hero, products, {
  onProgress: spotlight.update,
  onFar: (far) => sceneFrame.classList.toggle('is-far', far),
  onLayout: hotspots.place,
});
