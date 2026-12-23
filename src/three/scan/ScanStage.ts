import * as THREE from 'three';
import { cut, LEANED, SLICES, WEIGHTS, type Point } from '@/lib/headscan';
import { easeOut, span } from '../world/motion';
import { freeGeometry, Model, PaperMaterials, polygon } from '../world/paper';

const STEP = 0.058;
const THICK = 0.024;
/** How far the upper part lifts to show the chosen slice. */
const LIFT = 0.62;
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

interface Slice {
  group: THREE.Group;
  mark: THREE.Group;
  y: number;
}

/** A head made of thirty sheets of card. Pick one and the rest lift off it. */
export class ScanStage {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(22, 1, 0.1, 30);
  private readonly materials = new PaperMaterials();
  private readonly head = new THREE.Group();
  private readonly slices: Slice[];
  private readonly key = new THREE.DirectionalLight();

  private chosen = 0;
  private looked = false;
  private yaw = -0.55;
  private yawTo = -0.55;
  private age = 0;
  private frame = 0;
  private last = 0;
  private started = false;

  constructor(
    canvas: HTMLCanvasElement,
    /** No opening, no easing. */
    private readonly still: boolean
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.slices = Array.from({ length: SLICES }, (_, i) => this.buildSlice(i));
    this.scene.add(this.head);

    const ambient = new THREE.AmbientLight(new THREE.Color().setRGB(0.68, 0.57, 0.45), Math.PI);
    this.key.color.setRGB(0.4, 0.5, 0.6);
    this.key.intensity = Math.PI;
    this.key.position.set(2.2, 5, 2.6);
    this.key.castShadow = true;
    const { shadow } = this.key;
    shadow.mapSize.set(1024, 1024);
    shadow.bias = -0.0008;
    shadow.normalBias = 0.01;
    shadow.radius = 4;
    Object.assign(shadow.camera, { left: -1.6, right: 1.6, top: 2, bottom: -2, near: 1, far: 11 });
    this.scene.add(this.key, ambient);

    this.camera.position.set(0, 4.1, 6.4);
    this.camera.lookAt(0, 0.04, 0);
  }

  private buildSlice(i: number): Slice {
    const { skin, skull, brain, ventricles, midline } = cut(i);
    const group = new THREE.Group();
    const top = THICK / 2 + 0.002;
    const onTop = (points: Point[], closed = true) =>
      (closed ? [...points, points[0]] : points).map(([x, y]) => [x, top, -y] as const);
    const model = new Model().cut(skin, 'paper', { turn: FLAT, crease: 0 }, THICK);
    model.draw(onTop(skull)).draw(onTop(brain));
    if (midline.length) model.draw(onTop(midline, false));
    for (const space of ventricles) model.cut(space, 'sand', { turn: FLAT, at: [0, top, 0], crease: 60 }, 0.004);
    group.add(model.build(this.materials));
    // What the model leaned on: a coloured edge, stronger where it looked hardest
    const mark = new THREE.Group();
    if (WEIGHTS[i] > LEANED) {
      const { bleed } = cut(i);
      const marks = new Model().cut(skin.map(([x, y]) => [x * 1.012, y * 1.012] as const), 'orange', { turn: FLAT, crease: 0 }, THICK * 0.7);
      if (bleed) marks.cut(polygon(bleed), 'orange', { turn: FLAT, at: [0, top + 0.003, 0], crease: 60 }, 0.008);
      mark.add(marks.build(this.materials, { shadow: false }));
    }
    group.add(mark);
    this.head.add(group);
    return { group, mark, y: 0 };
  }

  resize(width: number, height: number) {
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.setSize(width, height, false);
    this.materials.resize(width, height, 200);
    this.camera.aspect = width / height;
    // Keep the whole head in view on narrow screens
    this.camera.fov = width / height < 0.95 ? 22 * (0.95 / (width / height)) : 22;
    this.camera.updateProjectionMatrix();
    if (this.started) this.wake();
  }

  choose(slice: number) {
    this.chosen = slice;
    if (this.started) this.wake();
  }

  /** Shows, or hides, which slices the model leaned on. */
  look(on: boolean) {
    this.looked = on;
    if (this.started) this.wake();
  }

  turn(by: number) {
    this.yawTo += by;
    if (this.started) this.wake();
  }

  /** The slices rise off the lowest one, like a paper lantern pulled open. */
  start() {
    if (this.started) return;
    this.started = true;
    this.place(1);
    this.wake();
  }

  private place(follow: number) {
    let moving = false;
    const floor = -((SLICES - 1) / 2) * STEP - LIFT * 0.42;
    this.slices.forEach((slice, i) => {
      const goal = floor + i * STEP + (i > this.chosen ? LIFT : 0);
      const gap = goal - slice.y;
      slice.y = Math.abs(gap) < 0.0005 ? goal : slice.y + gap * follow;
      if (slice.y !== goal) moving = true;
      const landed = this.still ? 1 : easeOut(span(this.age, i * 0.022, 0.7));
      slice.group.visible = landed > 0;
      slice.group.position.y = floor + (slice.y - floor) * landed;
      slice.mark.visible = this.looked;
    });
    this.head.rotation.y = this.yaw;
    return moving;
  }

  private wake() {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.age += dt;
    const ease = this.still ? 1 : 1 - Math.exp(-11 * dt);
    const turning = Math.abs(this.yawTo - this.yaw) > 0.0008;
    this.yaw = turning ? this.yaw + (this.yawTo - this.yaw) * ease : this.yawTo;
    const moving = this.place(ease);
    this.renderer.render(this.scene, this.camera);
    const opening = !this.still && this.age < 1.5;
    this.frame = moving || turning || opening ? requestAnimationFrame(this.tick) : 0;
  };

  dispose() {
    cancelAnimationFrame(this.frame);
    freeGeometry(this.head);
    this.materials.dispose();
    this.key.dispose();
    this.renderer.dispose();
  }
}
