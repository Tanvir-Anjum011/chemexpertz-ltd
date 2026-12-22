/** The small plus buttons on the drawing, and the notes they open. */
import { find, findAll } from '../dom';
import { moleculePlace, type Box, type VialShape } from './geometry';

const NOTE_WIDTH = 200;
const NOTE_GAP = 26;

export function startHotspots(hero: HTMLElement) {
  const spots = findAll('.hotspot', hero).map((element) => ({
    element,
    button: find('.hotspot-button', element),
  }));

  const closeAll = (except?: Element) => {
    for (const { button } of spots) {
      if (button !== except) button.setAttribute('aria-expanded', 'false');
    }
  };
  for (const { button } of spots) {
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      closeAll(button);
      button.setAttribute('aria-expanded', String(open));
    });
  }
  document.addEventListener('click', (event) => {
    if (!(event.target as Element).closest('.hotspot')) closeAll();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeAll();
  });

  /** Opens the note beside its button, on whichever side has room. */
  function placeNote(element: HTMLElement, x: number, sceneWidth: number) {
    let left = NOTE_GAP;
    let top = -24;
    if (x + NOTE_GAP + NOTE_WIDTH > sceneWidth) {
      if (x - NOTE_GAP - NOTE_WIDTH >= 0) {
        left = -NOTE_GAP - NOTE_WIDTH;
      } else {
        left = Math.max(-x, Math.min(sceneWidth - x - NOTE_WIDTH, -NOTE_WIDTH / 2));
        top = NOTE_GAP;
      }
    }
    element.style.setProperty('--tl', `${left}px`);
    element.style.setProperty('--tt', `${top}px`);
  }

  return {
    place(scene: Box, vial: VialShape) {
      const molecule = moleculePlace(scene, 0, 0);
      const places: Record<string, [x: number, y: number]> = {
        cap: [vial.centreX + vial.bodyWidth * 0.36, vial.neckTop - vial.height * 0.07],
        label: [vial.centreX + vial.bodyWidth * 0.5, vial.bodyTop + vial.bodyHeight * 0.32],
        molecule: [molecule.x - molecule.size * 2.8, molecule.y - molecule.size * 2.6],
      };
      for (const { element } of spots) {
        const place = places[element.dataset.place ?? ''];
        if (!place) continue;
        const x = place[0] - scene.x;
        element.style.left = `${x}px`;
        element.style.top = `${place[1] - scene.y}px`;
        placeNote(element, x, scene.width);
      }
    },
  };
}
