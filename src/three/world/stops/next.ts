import * as THREE from 'three';
import { COLOURS, type PaperMaterials } from '../paper';
import { easeOut, span } from '../motion';
import { Stop, type Clock } from '../stop';
import { flyBy } from './intro';
import { bird, stone, tuft } from './nature';

const SUN_AT = -10;

/** Morning: the sun comes up from behind the hills. */
export class Next extends Stop {
  override readonly lively = 16;
  private sun: THREE.Mesh;
  private birds;

  constructor(materials: PaperMaterials) {
    super(materials);
    this.sun = new THREE.Mesh(new THREE.CircleGeometry(2.15, 96), new THREE.MeshBasicMaterial({ color: COLOURS.orange }));
    this.sun.position.z = SUN_AT;
    this.group.add(this.sun);
    this.birds = [0, 1].map(() => bird(materials));
    this.birds.forEach((b) => this.group.add(b.group));
    this.stand(tuft(1.4, 11), [-1.0, -0.4]);
    this.stand(tuft(1, 12), [-0.7, -0.8]);
    this.stand(stone(1.3, 4), [-1.35, -0.7]);
    this.stand(tuft(1.3, 13), [0.9, -0.5]);
    this.stand(stone(0.9, 5), [1.15, -0.5]);
    this.stand(tuft(1.6, 14), [1.6, -0.9]);
  }

  override move({ t }: Clock) {
    this.sun.position.y = -1.6 + easeOut(span(t, 0, 2.6)) * 3.75;
    flyBy(this.birds, t - 1.6, 14, 2.02);
  }
}
