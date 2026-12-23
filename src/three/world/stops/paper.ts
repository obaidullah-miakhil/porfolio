import * as THREE from 'three';
import { clamp01, easeInOut, noise, span } from '../motion';
import { Model, type PaperMaterials } from '../paper';
import { Stop, type Clock } from '../stop';

const FLYING = 5;

/** Hundreds of thousands of claims; the denied ones stand out. */
export class Paper extends Stop {
  override readonly lively = 7;
  override readonly reaction = 3.4;
  private sheets: THREE.Object3D[] = [];
  private tall: THREE.Object3D;

  constructor(materials: PaperMaterials) {
    super(materials);
    this.stand(stack(13, [2, 8], 2), [-1.55, -1.05]);
    this.tall = this.stand(stack(24, [4, 11, 17, 21], 1), [-0.92, -0.5], 0, 'claims');
    this.stand(stack(7, [3], 3), [0.72, -0.4], 0.2, 'claims');
    this.stand(stack(15, [1, 6, 12], 4), [1.32, -1.0], -0.2);
    for (let i = 0; i < FLYING; i++) {
      const sheet = new Model().box(0.3, 0.004, 0.4, i === 1 ? 'orange' : 'paper');
      for (let row = 0; row < 4; row++) sheet.draw([[-0.1, 0.003, -0.12 + row * 0.07], [row === 3 ? 0.02 : 0.1, 0.003, -0.12 + row * 0.07]]);
      const built = sheet.build(materials);
      this.sheets.push(built);
      this.group.add(built);
    }
  }

  override move({ t, since }: Clock) {
    const flick = since('claims');
    this.sheets.forEach((sheet, i) => {
      // Loose claims come floating down; a touch sends them up again
      const again = flick < this.reaction;
      const way = again ? clamp01((flick - i * 0.09) / 2.9) : span(t, 0.6 + i * 0.55, 3.2);
      const from = again ? 1.1 + noise(i, 2) * 0.6 : 2.1;
      const rest = 0.006 + i * 0.002;
      const lift = again ? Math.sin(Math.min(1, way * 2.6) * Math.PI * 0.5) * (1 - way) * from : (1 - way) * from;
      sheet.visible = again || way > 0;
      const sway = Math.sin(way * 9 + i * 2) * (1 - way);
      sheet.position.set(-0.42 + noise(i, 1) * 0.72 + sway * 0.16, rest + lift, -0.75 - noise(i, 4) * 0.7);
      sheet.rotation.set(sway * 0.5, noise(i, 6) * 3 + way, Math.cos(way * 9 + i * 2) * (1 - way) * 0.55);
    });
    this.tall.rotation.z = flick < 1.4 ? Math.sin(easeInOut(clamp01(flick / 1.4)) * Math.PI * 4) * 0.035 * (1 - flick / 1.4) : 0;
  }
}

function stack(sheets: number, denied: number[], seed: number) {
  const model = new Model();
  for (let i = 0; i < sheets; i++) {
    const hot = denied.includes(i);
    model.box(0.4 + noise(i, seed) * 0.03, 0.052, 0.3, hot ? 'orange' : i % 3 ? 'paper' : 'card', {
      at: [(noise(i, seed + 1) - 0.5) * 0.05 + (hot ? 0.035 : 0), 0.028 + i * 0.056, (noise(i, seed + 2) - 0.5) * 0.04],
      turn: [0, (noise(i, seed + 3) - 0.5) * 0.22, 0],
    });
  }
  return model;
}
