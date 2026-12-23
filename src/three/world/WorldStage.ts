import * as THREE from 'three';
import { CAMERA_FOV, CAMERA_Y, CAMERA_Z, VIEW_METRES } from '../avatar/frame';
import { daylight, newDaylight } from '../daylight';
import { HILL_COLOUR, HILLS_AT, Land } from './land';
import { clamp01, easeInOut, settle } from './motion';
import { freeGeometry, PaperMaterials } from './paper';
import type { Prop, Stop } from './stop';

/** In stops: props start to unfold this far away, and stand this close. */
const FOLDED = 0.66;
const STANDING = 0.2;
/** He counts as arrived this close, and the stop resets once this far away. */
const ARRIVED = 0.5;
const GONE = 0.98;
/** How far things move against each other as the pointer crosses the window. */
const LEAN = 0.035;

const GLOW = new THREE.Color().setRGB(0.93, 0.76, 0.6);

/** A prop under the pointer, and its middle in metres from his feet. */
export interface Pick {
  stop: number;
  name: string;
  x: number;
  y: number;
}

interface StopState {
  stop: Stop;
  t: number;
  touched: Map<string, number>;
}

/**
 * The world he walks through. It shares his camera and scale, slides with the
 * timeline, and draws only when something in it has changed.
 */
export class WorldStage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.5, 60);

  private readonly materials = new PaperMaterials();
  private readonly land = new Land();
  /** Slides with the timeline. */
  private readonly track = new THREE.Group();
  /** Mirrors the world for right-to-left pages and leans it with the pointer. */
  private readonly root = new THREE.Group();
  private readonly ground: THREE.Mesh[] = [];
  private readonly states: StopState[];
  private readonly key = new THREE.DirectionalLight();
  private readonly ambient = new THREE.AmbientLight();
  private readonly day = newDaylight();

  private chapter = 5;
  private built = 0;
  private lean = new THREE.Vector2();
  private leanTo = new THREE.Vector2();
  private open = 0;
  private position = -1;
  private stale = true;
  private readonly raycaster = new THREE.Raycaster();

  constructor(
    canvas: HTMLCanvasElement,
    stops: (new (materials: PaperMaterials) => Stop)[],
    private readonly direction: 1 | -1,
    shadows: boolean,
    /** Something worth a look happens: where, in metres from his feet, and for how long. */
    private readonly onNotice: (x: number, y: number, seconds: number) => void = () => {}
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.camera.position.set(0, CAMERA_Y, CAMERA_Z);

    this.root.matrixAutoUpdate = false;
    this.root.add(this.track);
    this.scene.add(this.root);
    this.track.add(this.land.group);
    this.states = stops.map((Kind) => ({ stop: new Kind(this.materials), t: 0, touched: new Map() }));
    this.states.forEach(({ stop }) => this.track.add(stop.group));
    this.addLight(shadows);
    this.addGround(shadows);
  }

  private addLight(shadows: boolean) {
    // With this strength, a colour of 1 on a surface facing the light is its own colour
    this.ambient.intensity = Math.PI;
    this.key.intensity = Math.PI;
    this.key.target.position.set(0, 0, 0);
    if (shadows) {
      const { shadow } = this.key;
      this.key.castShadow = true;
      shadow.mapSize.set(2048, 2048);
      shadow.radius = 3.5;
      shadow.bias = -0.0006;
      shadow.normalBias = 0.01;
    }
    this.scene.add(this.key, this.key.target, this.ambient);
  }

  private addGround(shadows: boolean) {
    // The page tints the ground in front of the timeline; this carries on behind it
    // and turns into the hills' colour far away, so there is no edge between them
    const behind = () => new THREE.PlaneGeometry(1, -HILLS_AT).translate(0, HILLS_AT / -2, 0);
    const haze = behind();
    const hill = new THREE.Color(HILL_COLOUR).toArray();
    haze.setAttribute('color', new THREE.Float32BufferAttribute([...hill, 1, ...hill, 1, ...hill, 0, ...hill, 0], 4));
    // Unseen, but hides whatever is below ground, like the sun before it rises
    const cover = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 2 - HILLS_AT).translate(0, (HILLS_AT + 2) / -2, -0.005),
      new THREE.MeshBasicMaterial({ colorWrite: false })
    );
    cover.renderOrder = -1;
    this.ground.push(
      cover,
      new THREE.Mesh(behind(), new THREE.MeshBasicMaterial({ color: '#5E3E26', opacity: 0.045, transparent: true, depthWrite: false })),
      new THREE.Mesh(haze, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
    );
    if (shadows) {
      const shade = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 6).translate(0, 1.2, 0),
        new THREE.ShadowMaterial({ color: '#4A2C14', opacity: 0.2, depthWrite: false })
      );
      shade.receiveShadow = true;
      shade.position.y = 0.001;
      this.ground.push(shade);
    }
    for (const mesh of this.ground) {
      mesh.rotation.x = -Math.PI / 2;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
    }
  }

  /**
   * @param width  Canvas width in CSS pixels
   * @param height Canvas height in CSS pixels; always VIEW_METRES tall
   * @param feetX  Where he stands, in CSS pixels from the left
   */
  resize(width: number, height: number, feetX: number, pixelRatio: number) {
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.materials.resize(width, height, height / VIEW_METRES);

    // The camera looks straight at him, wherever he is on the page
    const full = 2 * Math.max(feetX, width - feetX);
    this.camera.aspect = full / height;
    this.camera.setViewOffset(full, height, full / 2 - feetX, 0, width, height);
    this.camera.updateProjectionMatrix();

    const metre = height / VIEW_METRES;
    this.chapter = width / metre;
    const behind = (this.direction === 1 ? feetX : width - feetX) / metre;
    const ahead = this.chapter - behind;
    this.states.forEach(({ stop }, i) => (stop.group.position.x = i * this.chapter));
    this.ground.forEach((mesh) => (mesh.scale.x = this.chapter * 6));

    const { camera } = this.key.shadow;
    camera.left = -behind - 1;
    camera.right = ahead + 1;
    if (this.direction === -1) [camera.left, camera.right] = [-camera.right, -camera.left];
    camera.top = 2.6;
    camera.bottom = -1.6;
    camera.near = 0.5;
    camera.far = 12;
    camera.updateProjectionMatrix();

    if (Math.abs(this.chapter - this.built) > 0.05) {
      this.built = this.chapter;
      this.land.rebuild((z) => {
        const spread = (CAMERA_Z - z) / CAMERA_Z;
        return { from: -behind * spread - 1, to: (this.states.length - 1) * this.chapter + ahead * spread + 1 };
      });
    }
    this.stale = true;
  }

  /** Moves the sun along with the story. */
  private setDaylight(t: number) {
    const { from, warm, behind } = daylight(t, this.day);
    this.key.position.set(from.x * this.direction, from.y, from.z).setLength(5.8);
    // Shaded card keeps this share of its colour; the key light brings the rest
    const shade = this.ambient.color.setRGB(0.66 + warm * 0.03, 0.55 - warm * 0.03, 0.43 - warm * 0.05);
    const front = Math.max(0.42, this.key.position.z / 5.8);
    this.key.color.setRGB((1 - shade.r) / front, (0.985 - warm * 0.035 - shade.g) / front, (0.965 - warm * 0.11 - shade.b) / front);
    // With the sun behind, faces towards the visitor glow instead
    shade.lerp(GLOW, behind * 0.9);
  }

  /** The pointer, -1 … 1 across the window, or null once it leaves. */
  point(at: { x: number; y: number } | null) {
    this.leanTo.set(at ? at.x : 0, at ? at.y : 0);
  }

  /** Advances the world. Returns whether it needs drawing. */
  update(dt: number, position: number): boolean {
    let changed = this.stale || Math.abs(position - this.position) > 1e-5;
    this.stale = false;
    this.position = position;

    if (this.open < 1) {
      this.open = Math.min(1, this.open + dt / 1.5);
      changed = true;
    }
    if (this.lean.distanceTo(this.leanTo) > 0.002) {
      this.lean.lerp(this.leanTo, 1 - Math.exp(-4 * dt));
      changed = true;
    }

    this.states.forEach((state, i) => {
      const away = Math.abs(position - i);
      const near = away < GONE;
      state.stop.group.visible = near;
      if (!near) {
        state.t = 0;
        state.touched.clear();
        return;
      }
      const before = state.t;
      if (away < ARRIVED || before > 0) state.t += dt;
      for (const { at, x, y, seconds } of state.stop.notices) {
        if (before <= at && state.t > at) this.onNotice(x, y, seconds);
      }
      state.touched.forEach((since, name) => state.touched.set(name, since + dt));
      const moving =
        (state.t > 0 && before <= state.stop.lively) ||
        [...state.touched.values()].some((since) => since - dt <= state.stop.reaction);
      if (moving) changed = true;
      if (changed) {
        state.stop.move?.({ t: state.t, since: (name) => state.touched.get(name) ?? Infinity });
        state.stop.props.forEach((prop) => this.fold(prop, away, i === Math.round(position)));
      }
    });

    if (!changed) return false;
    this.track.position.x = -position * this.chapter;
    this.setDaylight(position / (this.states.length - 1));
    // Everything on the timeline stays put; nearer and further things slide past it
    this.root.matrix.set(
      this.direction, 0, -this.lean.x * LEAN, 0,
      0, 1, this.lean.y * LEAN * 0.4, 0,
      0, 0, 1, 0,
      0, 0, 0, 1
    );
    this.root.matrixWorldNeedsUpdate = true;
    return true;
  }

  /** Props lie flat on the ground until he comes near, then stand up on their hinge. */
  private fold({ hinge, order }: Prop, away: number, current: boolean) {
    const late = Math.min(order, 6) * 0.03;
    const near = clamp01((FOLDED - late - away) / (FOLDED - STANDING - 0.2));
    const opening = current ? clamp01(this.open * 1.7 - order * 0.1) : 1;
    const up = settle(easeInOut(Math.min(near, opening)));
    hinge.visible = up > 0.02;
    hinge.rotation.x = -(1 - up) * Math.PI * 0.49;
    hinge.scale.z = Math.max(0.02, Math.min(1, up));
  }

  /** The named prop under a point of the canvas (-1 … 1, y up), if any. */
  pick(x: number, y: number): Pick | null {
    const index = Math.round(this.position);
    const state = this.states[index];
    if (!state || Math.abs(this.position - index) > 0.3) return null;
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.camera);
    let best: (Pick & { distance: number }) | null = null;
    for (const { hinge, name } of state.stop.props) {
      if (!name) continue;
      const box = new THREE.Box3().setFromObject(hinge);
      const hit = this.raycaster.ray.intersectBox(box, new THREE.Vector3());
      if (!hit) continue;
      const distance = hit.distanceTo(this.raycaster.ray.origin);
      if (best && best.distance <= distance) continue;
      const middle = box.getCenter(new THREE.Vector3());
      best = { stop: index, name, x: middle.x * this.direction, y: middle.y, distance };
    }
    return best;
  }

  touch({ stop, name, x, y }: Pick) {
    this.states[stop].touched.set(name, 0);
    this.onNotice(x, y, 1.8);
  }

  /** Skip the unfolding, for stills. */
  settleNow(seconds = 30) {
    this.open = 1;
    this.states.forEach((s) => (s.t = seconds));
    this.stale = true;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  compile() {
    return this.renderer.compileAsync(this.scene, this.camera);
  }

  /** Draws again even if nothing moved, as after the browser took the canvas away. */
  redraw() {
    this.stale = true;
  }

  /** Slow device: no more shadow map. */
  simplify() {
    if (!this.renderer.shadowMap.enabled) return false;
    this.renderer.shadowMap.enabled = false;
    this.key.castShadow = false;
    this.materials.face.needsUpdate = true;
    this.ground[3].visible = false;
    this.stale = true;
    return true;
  }

  dispose() {
    this.land.dispose();
    this.states.forEach(({ stop }) => freeGeometry(stop.group));
    this.ground.forEach((mesh) => {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    });
    this.key.dispose();
    this.materials.dispose();
    this.renderer.dispose();
  }
}
