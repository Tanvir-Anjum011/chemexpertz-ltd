/** Small groups of 4 to 12 spheres that rise from the open vial and drift away. */
import { lighten, rgba, type Palette } from './colour';
import type { VialShape } from './geometry';
import { createRandom, ease, rotate } from './maths';
import { drawSphere, type Spheres, type SphereTone } from './spheres';

interface Ball {
  x: number;
  y: number;
  z: number;
  radius: number;
  tone: SphereTone;
  parent: number;
}
interface Cluster {
  balls: Ball[];
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  size: number;
  turnX: number;
  turnY: number;
  spin: number;
  age: number;
  life: number;
}

const MAX_CLUSTERS = 36;
const SPAWN_EVERY = 0.3;
const TONES: SphereTone[] = ['cream', 'cream', 'accent', 'accentDark', 'soft'];

const random = createRandom(29);
const randomTone = () => TONES[Math.floor(random() * TONES.length)]!;

function createBalls(): Ball[] {
  const count = 4 + Math.floor(random() * 9);
  const balls: Ball[] = [{ x: 0, y: 0, z: 0, radius: 1, tone: randomTone(), parent: -1 }];
  while (balls.length < count) {
    const parent = Math.floor(random() * balls.length);
    const base = balls[parent]!;
    const around = random() * Math.PI * 2;
    const down = Math.acos(2 * random() - 1);
    const radius = 0.42 + random() * 0.7;
    const reach = (base.radius + radius) * 0.82;
    balls.push({
      x: base.x + Math.sin(down) * Math.cos(around) * reach,
      y: base.y + Math.sin(down) * Math.sin(around) * reach,
      z: base.z + Math.cos(down) * reach,
      radius,
      tone: randomTone(),
      parent,
    });
  }
  return balls;
}

export class Clusters {
  #clusters: Cluster[] = [];
  #sinceSpawn = 0;

  clear() {
    this.#clusters = [];
    this.#sinceSpawn = 0;
  }

  update(seconds: number, vial: VialShape, vialIsOpen: boolean) {
    this.#sinceSpawn = vialIsOpen ? this.#sinceSpawn + seconds : 0;
    while (this.#sinceSpawn > SPAWN_EVERY) {
      this.#sinceSpawn -= SPAWN_EVERY;
      if (this.#clusters.length < MAX_CLUSTERS) this.#spawn(vial);
    }
    for (const cluster of this.#clusters) {
      cluster.age += seconds;
      cluster.velocityX -= seconds * (5 + cluster.age * 3) * vial.scale;
      cluster.velocityY += seconds * 3 * vial.scale;
      cluster.x += cluster.velocityX * seconds;
      cluster.y += cluster.velocityY * seconds;
      cluster.turnY += cluster.spin * seconds;
      cluster.turnX += cluster.spin * 0.6 * seconds;
      cluster.size *= 1 + seconds * 0.05;
    }
    this.#clusters = this.#clusters.filter(
      (cluster) => cluster.age <= cluster.life && cluster.y >= -80 && cluster.x >= -120,
    );
  }

  draw(context: CanvasRenderingContext2D, spheres: Spheres, palette: Palette) {
    for (const cluster of this.#clusters) this.#drawOne(context, cluster, spheres, palette);
  }

  #spawn(vial: VialShape) {
    this.#clusters.push({
      balls: createBalls(),
      x: vial.centreX + (random() - 0.5) * vial.neckWidth * 0.6,
      y: vial.neckTop - vial.height * 0.02,
      velocityX: ((random() - 0.5) * 16 - 6) * vial.scale,
      velocityY: -(40 + random() * 36) * vial.scale,
      size: (4.5 + random() * 5) * vial.scale,
      turnY: random() * Math.PI * 2,
      turnX: random() * Math.PI * 2,
      spin: (random() - 0.5) * 1.3,
      age: 0,
      life: 6 + random() * 3,
    });
  }

  #drawOne(
    context: CanvasRenderingContext2D,
    cluster: Cluster,
    spheres: Spheres,
    palette: Palette,
  ) {
    const fadeIn = ease(cluster.age / 0.7);
    const fadeOut = 1 - ease((cluster.age - cluster.life + 1.6) / 1.6);
    const alpha = fadeIn * fadeOut * ease((cluster.y + 40) / 180);
    if (alpha < 0.02) return;

    const points = cluster.balls.map((ball) => {
      const turned = rotate(ball, cluster.turnY, cluster.turnX);
      const near = 8 / (8 - turned.z);
      return {
        x: cluster.x + turned.x * cluster.size * near,
        y: cluster.y + turned.y * cluster.size * near,
        z: turned.z,
        radius: ball.radius * cluster.size * near,
        tone: ball.tone,
        parent: ball.parent,
      };
    });

    context.lineCap = 'round';
    context.strokeStyle = rgba(lighten(palette.accent, 0.55), alpha * 0.8);
    for (const point of points) {
      const parent = points[point.parent];
      if (!parent) continue;
      context.lineWidth = Math.min(point.radius, parent.radius) * 0.55;
      context.beginPath();
      context.moveTo(parent.x, parent.y);
      context.lineTo(point.x, point.y);
      context.stroke();
    }
    for (const point of points.toSorted((a, b) => a.z - b.z)) {
      const depth = 0.82 + 0.18 * Math.max(-1, Math.min(1, point.z / 2));
      drawSphere(context, spheres[point.tone], point.x, point.y, point.radius, alpha * depth);
    }
  }
}
