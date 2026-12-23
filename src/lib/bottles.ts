/** The rendered pictures of the bottles, in the two formats and the sizes the site uses. */
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import clustersFilm from '../assets/bottles/clusters.mp4';
import type { BottleLook, NumberedIngredient } from './products';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/bottles/*.webp', {
  eager: true,
});

/** The colour of the plastic top on each bottle. */
const CLOSURES = {
  amber: 'silver',
  gold: 'black',
  green: 'silver',
  blue: 'white',
  coral: 'silver',
  pellets: 'orange',
  powder: 'orange',
} as const satisfies Record<BottleLook, string>;

/** AVIF is about half the size; WebP is for browsers that cannot show it. */
export interface PictureFiles {
  avif: string;
  webp: string;
  width: number;
  height: number;
}

async function picture(name: string, width?: number): Promise<PictureFiles> {
  const source = files[`../assets/bottles/${name}.webp`]?.default;
  if (!source) throw new Error(`There is no picture src/assets/bottles/${name}.webp`);
  const size = width ?? source.width;
  const make = (format: 'avif' | 'webp', quality: number) =>
    getImage({ src: source, format, quality, width: size });
  const [avif, webp] = await Promise.all([make('avif', 62), make('webp', 80)]);
  const height = Math.round((size * source.height) / source.width);
  return { avif: avif.src, webp: webp.src, width: size, height };
}

/** The whole closed bottle: small for rows and lists. */
export const closedBottle = (look: BottleLook) => picture(`${look}-closed`, 350);

/** The parts of a bottle that can open: glass with contents, closure, and the closure while it turns. */
async function openBottle(look: BottleLook) {
  const closure = `closure-${CLOSURES[look]}`;
  const [glass, top, lift] = await Promise.all([
    picture(`${look}-open`),
    picture(closure),
    picture(`${closure}-lift`),
  ]);
  return { glass, top, lift };
}

/** The liquid at six slopes, or nothing for pellets and powder. */
const liquid = async (look: BottleLook) =>
  look === 'pellets' || look === 'powder' ? undefined : picture(`${look}-liquid`);

/** The colour of the light a bottle throws on the table, and of the clusters that rise from it. */
const GLOW: Record<BottleLook, string> = {
  amber: '#c9813f',
  gold: '#dcae2c',
  green: '#7dab80',
  blue: '#5f9fcf',
  coral: '#e2695c',
  pellets: '#e8772f',
  powder: '#e8772f',
};

/** Everything src/scripts/bottles needs to draw a product's bottle and open it. */
export const bottleData = async (product: NumberedIngredient) => ({
  name: product.name,
  note: product.monograph?.replaceAll('/', ' / ') ?? '',
  colour: GLOW[product.bottle],
  closed: await closedBottle(product.bottle),
  ...(await openBottle(product.bottle)),
  liquid: await liquid(product.bottle),
});

/** The film of clusters that rise from an open bottle. */
export { clustersFilm };
