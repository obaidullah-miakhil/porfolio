import * as THREE from 'three';
import { noise } from '../motion';
import { blob, Model, polygon, SHEET, type PaperMaterials } from '../paper';

/** A few blades of grass cut from card. */
export function tuft(size = 1, seed = 1) {
  const model = new Model();
  for (let i = 0; i < 5; i++) {
    const lean = (i - 2) * 0.32 + (noise(i, seed) - 0.5) * 0.2;
    const tall = (0.1 + noise(i, seed + 3) * 0.06) * size;
    const wide = 0.011 * size;
    model.cut([[-wide, 0], [wide, 0], [Math.sin(lean) * tall, Math.cos(lean) * tall]], i % 2 ? 'card' : 'sand', {
      at: [(i - 2) * 0.018 * size, 0, (noise(i, seed + 7) - 0.5) * 0.05],
      turn: [0, (noise(i, seed + 5) - 0.5) * 1.2, 0],
    }, 0.004);
  }
  return model;
}

export function stone(size = 1, seed = 1) {
  const geometry = new THREE.IcosahedronGeometry(0.07 * size, 0);
  geometry.scale(1.3, 0.75, 1).rotateY(seed);
  return new Model().add(geometry, 'sand', { at: [0, 0.03 * size, 0], crease: 10 });
}

const CROWN = blob([
  [-0.47, 0.92], [-0.53, 1.12], [-0.36, 1.3], [-0.14, 1.45], [0.06, 1.41], [0.27, 1.42], [0.42, 1.26], [0.54, 1.08], [0.47, 0.9], [0.28, 0.8], [0.08, 0.72], [-0.14, 0.77], [-0.34, 0.8],
]);

/** An orange tree slotted together from three sheets, the way pop-up trees are. */
export function orangeTree(materials: PaperMaterials) {
  const crown = new Model();
  const trunk: [number, number][] = [[-0.055, 0], [0.06, 0], [0.036, 0.4], [0.15, 0.82], [0.1, 0.85], [0.012, 0.56], [-0.08, 0.86], [-0.13, 0.83], [-0.03, 0.42]];
  for (const turn of [0.35, 0.35 + Math.PI / 3, 0.35 + (Math.PI * 2) / 3]) {
    crown.cut(CROWN, turn < 1 ? 'paper' : 'card', { turn: [0, turn, 0] }, 0.02);
    crown.cut(trunk, 'sand', { turn: [0, turn, 0] }, 0.03);
  }
  return crown.build(materials);
}

/** Where fruit hangs on the crown: angle around the trunk, distance out, height. */
export const FRUIT: [number, number, number][] = [
  [0.1, 0.3, 1.2], [1.02, 0.34, 0.98], [1.35, 0.26, 1.32], [2.0, 0.38, 1.1], [2.48, 0.32, 0.92], [-0.6, 0.33, 1.06],
];

export function fruitAt([angle, out, height]: [number, number, number], scale = 1): [number, number, number] {
  return [Math.cos(angle) * out * scale, height * scale, Math.sin(angle) * out * scale];
}

export function orange(materials: PaperMaterials) {
  return new Model()
    .ball(0.052, 'orange')
    .cut(polygon([[0, 0], [0.035, 0.012], [0.05, 0.035], [0.015, 0.026]]), 'card', { at: [0, 0.05, 0] }, 0.004)
    .build(materials);
}

/** A bird folded from one sheet; the wings are separate so they can beat. */
export function bird(materials: PaperMaterials) {
  const group = new THREE.Group();
  const body = new Model().cut([[-0.09, 0.012], [0, -0.016], [0.1, 0.01], [0.03, 0.026]], 'paper').build(materials);
  const wing = () => {
    const g = new THREE.Group();
    g.add(
      new Model()
        .cut([[-0.035, 0], [0.04, 0], [-0.03, 0.15]], 'paper', { turn: [Math.PI / 2, 0, 0] }, SHEET / 2)
        .build(materials, { shadow: false })
    );
    return g;
  };
  const near = wing();
  const far = wing();
  far.scale.z = -1;
  group.add(body, near, far);
  return {
    group,
    beat(phase: number) {
      const angle = Math.sin(phase) * 0.6 + 0.25;
      near.rotation.x = -angle;
      far.rotation.x = angle;
    },
  };
}
