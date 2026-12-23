import * as THREE from 'three';
import type { Model, PaperMaterials } from './paper';

/** Seconds that pass at a stop, and since each thing there was last touched. */
export interface Clock {
  /** Since he arrived. */
  t: number;
  /** Since the named prop was touched; Infinity if it wasn't. */
  since(name: string): number;
}

/** Something that stands on the ground and folds away when he is elsewhere. */
export interface Prop {
  hinge: THREE.Group;
  /** Later ones unfold later. */
  order: number;
  name?: string;
}

/** Everything at one stop on the timeline. x = 0 is where he stands, the ground is y = 0. */
export abstract class Stop {
  readonly group = new THREE.Group();
  readonly props: Prop[] = [];

  constructor(protected materials: PaperMaterials) {}

  /** How long after arriving something still moves by itself. */
  readonly lively: number = 0;
  /** How long a touched prop keeps moving. */
  readonly reaction: number = 2;

  /** Moments he turns to look at, in metres from his feet. */
  readonly notices: readonly { at: number; seconds: number; x: number; y: number }[] = [];

  /** Poses the moving parts for a moment in time. */
  move?(clock: Clock): void;

  /** Stands a model on the ground. Named props react to the pointer. */
  protected stand(content: Model | THREE.Object3D, [x, z]: [number, number], turn = 0, name?: string) {
    const hinge = new THREE.Group();
    hinge.position.set(x, 0, z);
    const body = content instanceof THREE.Object3D ? content : content.build(this.materials);
    body.rotation.y = turn;
    hinge.add(body);
    this.group.add(hinge);
    this.props.push({ hinge, order: this.props.length, name });
    return body;
  }
}
