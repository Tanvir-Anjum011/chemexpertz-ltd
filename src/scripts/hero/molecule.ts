/** A slowly turning caffeine molecule, drawn as shaded spheres joined by bonds. */
import { lighten, rgba, type Palette } from './colour';
import { rotate } from './maths';
import { drawSphere, type Spheres, type SphereTone } from './spheres';

type Element = 'C' | 'N' | 'O' | 'H';
interface Atom {
  element: Element;
  x: number;
  y: number;
  z: number;
}

const RADIUS: Record<Element, number> = { C: 0.5, N: 0.48, O: 0.48, H: 0.3 };
const TONE: Record<Element, SphereTone> = { C: 'accentDark', N: 'accent', O: 'cream', H: 'soft' };

const FLAT_ATOMS: [Element, number, number][] = [
  ['N', 0, 1.4],
  ['C', 1.21, 0.7],
  ['N', 1.21, -0.7],
  ['C', 0, -1.4],
  ['C', -1.21, -0.7],
  ['C', -1.21, 0.7],
  ['N', -2.25, -1.64],
  ['C', -1.68, -2.92],
  ['N', -0.29, -2.77],
  ['O', 2.29, 1.33],
  ['O', -2.29, 1.33],
  ['C', 0, 2.85],
  ['C', 2.47, -1.43],
  ['C', -3.67, -1.33],
  ['H', -2.21, -3.83],
];
const BONDS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 0],
  [3, 8],
  [8, 7],
  [7, 6],
  [6, 4],
  [1, 9],
  [5, 10],
  [0, 11],
  [2, 12],
  [6, 13],
  [7, 14],
];
/** The three methyl groups: carbon index and the direction it points away from the ring. */
const METHYLS: [number, number, number][] = [
  [11, 0, 1],
  [12, 0.866, -0.5],
  [13, -0.978, 0.208],
];

function buildMolecule() {
  const atoms: Atom[] = FLAT_ATOMS.map(([element, x, y]) => ({ element, x, y, z: 0 }));
  const bonds = [...BONDS];
  for (const [carbonIndex, dirX, dirY] of METHYLS) {
    const carbon = atoms[carbonIndex]!;
    for (let k = 0; k < 3; k++) {
      const angle = k * 2.094 + 0.5;
      atoms.push({
        element: 'H',
        x: carbon.x + dirX * 0.36 - Math.cos(angle) * 0.95 * dirY,
        y: carbon.y + dirY * 0.36 + Math.cos(angle) * 0.95 * dirX,
        z: Math.sin(angle) * 0.95,
      });
      bonds.push([carbonIndex, atoms.length - 1]);
    }
  }
  const centreX = atoms.reduce((sum, atom) => sum + atom.x, 0) / atoms.length;
  const centreY = atoms.reduce((sum, atom) => sum + atom.y, 0) / atoms.length;
  for (const atom of atoms) {
    atom.x -= centreX;
    atom.y -= centreY;
  }
  return { atoms, bonds };
}

const molecule = buildMolecule();
const TILT = -0.25;

export function drawMolecule(
  context: CanvasRenderingContext2D,
  place: { x: number; y: number; size: number },
  view: { time: number; pointerX: number; pointerY: number; alpha: number },
  spheres: Spheres,
  palette: Palette,
) {
  if (view.alpha < 0.02) return;
  const turnY = view.time * 0.18 + view.pointerX * 0.35;
  const turnX = 0.35 * Math.sin(view.time * 0.13) + view.pointerY * 0.25;
  const points = molecule.atoms.map((atom) => {
    const turned = rotate(atom, turnY, turnX);
    const near = 900 / (900 - turned.z * place.size);
    return {
      element: atom.element,
      x: place.x + (turned.x * Math.cos(TILT) - turned.y * Math.sin(TILT)) * place.size * near,
      y: place.y - (turned.x * Math.sin(TILT) + turned.y * Math.cos(TILT)) * place.size * near,
      z: turned.z,
      near,
    };
  });

  context.lineCap = 'round';
  context.strokeStyle = rgba(lighten(palette.accent, 0.5), 0.55 * view.alpha);
  context.lineWidth = place.size * 0.24;
  for (const [from, to] of molecule.bonds) {
    context.beginPath();
    context.moveTo(points[from]!.x, points[from]!.y);
    context.lineTo(points[to]!.x, points[to]!.y);
    context.stroke();
  }
  points.sort((a, b) => a.z - b.z);
  for (const point of points) {
    const alpha = (0.7 + (0.3 * (point.z + 4)) / 8) * view.alpha;
    const radius = RADIUS[point.element] * place.size * point.near;
    drawSphere(context, spheres[TONE[point.element]], point.x, point.y, radius, alpha);
  }
}
