/** Where things stand in the hero scene. All sizes come from the vial's height. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface VialShape {
  height: number;
  scale: number;
  centreX: number;
  bottom: number;
  bodyWidth: number;
  bodyHeight: number;
  shoulderHeight: number;
  neckWidth: number;
  bodyTop: number;
  shoulderTop: number;
  neckTop: number;
}

const NARROW_SCENE = 560;

export function vialShape(centreX: number, bottom: number, height: number): VialShape {
  const bodyWidth = height * 0.4;
  const bodyHeight = height * 0.6;
  const shoulderHeight = height * 0.1;
  const bodyTop = bottom - bodyHeight;
  const shoulderTop = bodyTop - shoulderHeight;
  return {
    height,
    scale: height / 420,
    centreX,
    bottom,
    bodyWidth,
    bodyHeight,
    shoulderHeight,
    neckWidth: bodyWidth * 0.52,
    bodyTop,
    shoulderTop,
    neckTop: shoulderTop - height * 0.055,
  };
}

/** The large vial in the middle of the scene, gently floating. */
export function mainVial(scene: Box, time: number, pointerX: number, pointerY: number) {
  const narrow = scene.width < NARROW_SCENE;
  const height = Math.min(scene.height * (narrow ? 0.48 : 0.56), scene.width * 0.82);
  return vialShape(
    scene.x + scene.width * 0.6 + pointerX * 6,
    scene.y +
      scene.height * (narrow ? 0.6 : 0.72) +
      Math.sin(time * 0.9) * height * 0.012 +
      pointerY * 4,
    height,
  );
}

/** A small vial in the row; the one in the centre stands a little taller. */
export function rowVial(scene: Box, index: number, centreIndex: number) {
  const narrow = scene.width < NARROW_SCENE;
  const height = Math.min(
    scene.height * (narrow ? 0.3 : 0.32),
    scene.width * (narrow ? 0.46 : 0.2),
  );
  const gap = Math.max(height * 0.78, scene.width * (narrow ? 0.38 : 0.21));
  const focus = Math.max(0, 1 - Math.abs(index - centreIndex));
  return vialShape(
    scene.x + scene.width * 0.5 + (index - centreIndex) * gap,
    scene.y + scene.height * (narrow ? 0.62 : 0.66),
    height * (1 + 0.22 * focus * focus),
  );
}

export function blendVials(from: VialShape, to: VialShape, amount: number) {
  const mix = (a: number, b: number) => a + (b - a) * amount;
  return vialShape(
    mix(from.centreX, to.centreX),
    mix(from.bottom, to.bottom),
    mix(from.height, to.height),
  );
}

export const moleculePlace = (scene: Box, pointerX: number, pointerY: number) => ({
  x: scene.x + scene.width * 0.27 + pointerX * 20,
  y: scene.y + scene.height * 0.27 + pointerY * 14,
  size: Math.min(scene.width, scene.height) * 0.058,
});
