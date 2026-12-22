/**
 * Geometry of the world map: where a place sits, and the curved routes from Dhaka.
 * The dotted land in src/assets/images/world-dots.svg was drawn once with the same projection,
 * from Natural Earth land data (public domain, https://www.naturalearthdata.com).
 */
export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 452;

const WEST = -169; // the map runs from here once around the world
const NORTH = 78;
const UNITS_PER_RADIAN = MAP_WIDTH / (2 * Math.PI);

interface Place {
  latitude: number;
  longitude: number;
}
export interface Point {
  x: number;
  y: number;
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
/** Miller projection: familiar shapes, without the oversized north of Mercator. */
const miller = (latitude: number) => 1.25 * Math.asinh(Math.tan(0.8 * toRadians(latitude)));
const round = (value: number) => Math.round(value * 10) / 10;

export function project({ latitude, longitude }: Place): Point {
  const east = (longitude - WEST + 360) % 360;
  return {
    x: round(toRadians(east) * UNITS_PER_RADIAN),
    y: round((miller(NORTH) - miller(latitude)) * UNITS_PER_RADIAN),
  };
}

export const DHAKA: Place = { latitude: 23.81, longitude: 90.41 };

/** Capitals, used only to place each country's point. */
const CAPITALS: Record<string, Place> = {
  Belgium: { latitude: 50.85, longitude: 4.35 },
  Canada: { latitude: 45.42, longitude: -75.7 },
  China: { latitude: 39.9, longitude: 116.41 },
  France: { latitude: 48.86, longitude: 2.35 },
  Greece: { latitude: 37.98, longitude: 23.73 },
  Hungary: { latitude: 47.5, longitude: 19.04 },
  India: { latitude: 28.61, longitude: 77.21 },
  Japan: { latitude: 35.68, longitude: 139.69 },
  Korea: { latitude: 37.57, longitude: 126.98 },
  Malaysia: { latitude: 3.14, longitude: 101.69 },
  Netherlands: { latitude: 52.37, longitude: 4.9 },
  Singapore: { latitude: 1.35, longitude: 103.82 },
  Spain: { latitude: 40.42, longitude: -3.7 },
  Taiwan: { latitude: 25.03, longitude: 121.57 },
  Turkey: { latitude: 39.93, longitude: 32.86 },
  USA: { latitude: 38.91, longitude: -77.04 },
};

/** The point of a country and the curve that leads to it from Dhaka. */
export function routeTo(country: string) {
  const capital = CAPITALS[country];
  if (!capital) throw new Error(`Add the capital of ${country} to src/lib/world-map.ts`);
  const start = project(DHAKA);
  const end = project(capital);
  const lift = Math.hypot(end.x - start.x, end.y - start.y) * 0.32;
  const bendX = round((start.x + end.x) / 2);
  const bendY = round(Math.max(8, (start.y + end.y) / 2 - lift));
  return { country, end, path: `M${start.x} ${start.y}Q${bendX} ${bendY} ${end.x} ${end.y}` };
}
