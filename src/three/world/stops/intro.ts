import type * as THREE from 'three';
import { wobble } from '../motion';
import { Model, type PaperMaterials } from '../paper';
import { Stop, type Clock } from '../stop';
import { bird, stone, tuft } from './nature';

/** A signpost: the walk goes that way. */
export class Intro extends Stop {
  override readonly lively = 15;
  override readonly notices = [{ at: 5.4, seconds: 1.7, x: 0.25, y: 2.2 }];
  private boards: THREE.Group[] = [];
  private birds;

  constructor(materials: PaperMaterials) {
    super(materials);
    const post = new Model()
      .box(0.055, 1.5, 0.055, 'sand', { at: [0, 0.75, 0] })
      .cut([[-0.05, 0], [0.05, 0], [0, 0.06]], 'orange', { at: [0, 1.5, 0] }, 0.07)
      .build(materials);
    const forward = new Model()
      .cut([[-0.1, -0.105], [0.42, -0.105], [0.55, 0], [0.42, 0.105], [-0.1, 0.105]], 'orange', { at: [0, 0, 0.045] }, 0.028)
      .build(materials);
    forward.position.y = 1.28;
    const back = new Model()
      .cut([[0.1, -0.09], [-0.36, -0.09], [-0.48, 0], [-0.36, 0.09], [0.1, 0.09]], 'paper', { at: [0, 0, 0.045] }, 0.028)
      .build(materials);
    back.position.y = 1.0;
    post.add(forward, back);
    this.boards = [forward, back];
    this.stand(post, [-0.95, -0.35], 0.12, 'sign');
    this.stand(tuft(1.2, 1), [-0.72, -0.2]);
    this.stand(tuft(1.5, 2), [-1.45, -0.7]);
    this.stand(stone(1.2, 1), [0.82, -0.6]);
    this.stand(tuft(1.4, 3), [0.98, -0.5]);
    this.stand(tuft(1, 4), [1.7, -1.1]);

    this.birds = [0, 1].map((i) => {
      const b = bird(materials);
      b.group.scale.setScalar(1.15 - i * 0.25);
      this.group.add(b.group);
      return b;
    });
  }

  override move({ t, since }: Clock) {
    const [forward, back] = this.boards;
    // It nudges the way ahead; touched, the boards spin round the post
    const nudge = wobble((t - 1.8) / 2.2, 3) * 0.16;
    const spin = Math.min(1, since('sign') / 1.9);
    const turn = since('sign') < 2 ? (1 - Math.pow(1 - spin, 3)) * Math.PI * 2 : 0;
    forward.rotation.y = nudge + turn;
    back.rotation.y = -nudge * 0.6 - turn;
    flyBy(this.birds, t - 1.5, 13);
  }
}

/** Two birds cross the sky once. */
export function flyBy(birds: ReturnType<typeof bird>[], t: number, length: number, height = 1.75) {
  birds.forEach(({ group, beat }, i) => {
    const way = (t - i * 0.5) / length;
    group.visible = way > 0 && way < 1;
    if (!group.visible) return;
    group.position.set(-2.3 + way * 7.5, height + Math.sin(way * 5 + i) * 0.12 + i * 0.13, -1.6 - i * 0.5);
    group.rotation.set(0, 0.25, 0.08);
    // They flap a few times, then glide
    const cycle = (t * 1.1 + i * 0.4) % 2;
    beat(cycle < 1.2 ? cycle * 14 : 1.2 * 14 + (cycle - 1.2) * 0.6);
  });
}
