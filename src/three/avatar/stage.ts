import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CAMERA_FOV, CAMERA_Y, CAMERA_Z, FLOOR_AT, VIEW_METRES } from './frame';
import { daylight, newDaylight } from '../daylight';
import { AvatarRig } from './rig';
import type { Gesture } from './gestures';
import { createLaptop } from './props';
import { clamp, SIDES } from './skeleton';


export interface StageInput {
  /** Pixels the ground moved since the last frame, positive when he walks forward. */
  travelPx: number;
  gesture: Gesture;
  /** Pointer offset from his head in pixels, or null when there is none. */
  pointer: { x: number; y: number } | null;
  /** Something beside him worth a look, in metres from his feet. */
  notice?: { x: number; y: number } | null;
  /** The chapter card is under him rather than at his side. */
  cardBelow?: boolean;
}

export interface StageOptions {
  canvas: HTMLCanvasElement;
  model: THREE.Object3D;
  /** -1 mirrors him for right-to-left pages. */
  direction: 1 | -1;
  /** Drops the shadow map and caps resolution on small devices. */
  light?: boolean;
}

/** Everything needed to draw him: renderer, lights, floor, props and the rig. */
export class AvatarStage {
  readonly rig: AvatarRig;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 30);
  readonly renderer: THREE.WebGLRenderer;

  private body = new THREE.Group();
  private pivot = new THREE.Group();
  private laptop = createLaptop();
  private contacts: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private pixelsPerMetre = 300;
  private disposables: { dispose(): void }[] = [];
  private readonly direction: 1 | -1;
  private readonly day = newDaylight();
  private sun!: Record<'key' | 'fill' | 'rim', THREE.DirectionalLight>;

  constructor({ canvas, model, direction, light = false }: StageOptions) {
    this.direction = direction;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = !light;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    // The projection keeps verticals straight: the camera looks level, at waist height
    this.camera.position.set(0, CAMERA_Y, CAMERA_Z);

    this.buildLights(light);
    this.buildFloor(light);
    this.dress(model, light);

    this.rig = new AvatarRig(model);
    this.body.add(model);
    this.pivot.add(this.body, this.laptop.group);
    this.pivot.scale.x = direction;
    this.scene.add(this.pivot);
  }

  private buildLights(light: boolean) {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.03);
    this.scene.environment = env.texture;
    this.scene.environmentIntensity = 0.6;
    room.dispose();
    pmrem.dispose();
    this.disposables.push(env);

    const side = this.direction;
    // Key: a warm window, high on the side he faces
    const key = new THREE.DirectionalLight('#FFF0DE', 2.05);
    key.target.position.set(0, 0.9, 0);
    if (!light) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -1.25;
      key.shadow.camera.right = 1.25;
      key.shadow.camera.top = 1.35;
      key.shadow.camera.bottom = -1.35;
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 8;
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.012;
      key.shadow.radius = 5;
    }
    // Fill: cooler and soft from the other side, so the dark suit keeps its folds
    const fill = new THREE.DirectionalLight('#E6ECF5', 0.6);
    fill.position.set(-3 * side, 1.6, 2.4);
    // Rim: the page's orange catching his edge
    const rim = new THREE.DirectionalLight('#FF8A4A', 2.6);
    rim.position.set(-2.4 * side, 2.6, -2.8);
    const rim2 = new THREE.DirectionalLight('#FFE3CF', 1.1);
    this.sun = { key, fill, rim };
    this.setDaylight(0);
    rim2.position.set(2.8 * side, 2.2, -2.2);
    this.scene.add(key, key.target, fill, rim, rim2);
  }

  /** Moves the light along with the story; `t` runs 0 … 1 along the walk. */
  setDaylight(t: number) {
    const { from, warm, behind } = daylight(t, this.day);
    const { key, fill, rim } = this.sun;
    key.position.set(from.x * this.direction, from.y, from.z).setLength(5.6).add(key.target.position);
    key.color.setRGB(1, 0.89 - warm * 0.08, 0.76 - warm * 0.2);
    key.intensity = 2.05 + behind * 0.9;
    // At sunrise the sky in front of him has to light his face
    fill.intensity = 0.6 + behind * 1.7;
    fill.position.set((-3 + behind * 4.2) * this.direction, 1.6 + behind, 2.4 + behind);
    rim.intensity = 2.6 + behind * 2;
  }

  private buildFloor(light: boolean) {
    if (!light) {
      const geometry = new THREE.PlaneGeometry(4, 2.4);
      const material = new THREE.ShadowMaterial({ color: '#2A1608', opacity: 0.26, transparent: true });
      // Fade with distance from the ground line, so it reads as a soft pool, not a cut-out
      material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vFloor;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloor = (modelMatrix * vec4(position, 1.0)).xyz;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vFloor;')
          .replace(
            '#include <tonemapping_fragment>',
            'gl_FragColor.a *= exp(-3.2 * dot(vFloor.xz * vec2(0.85, 1.7), vFloor.xz * vec2(0.85, 1.7)));\n#include <tonemapping_fragment>'
          );
      };
      const floor = new THREE.Mesh(geometry, material);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      this.scene.add(floor);
      this.disposables.push(geometry, material);
    }
    // A tight, dark patch under each shoe grounds him; it fades as the foot lifts
    const texture = createContactTexture();
    const geometry = new THREE.PlaneGeometry(0.21, 0.4);
    this.disposables.push(texture, geometry);
    for (const side of SIDES) {
      const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
      const patch = new THREE.Mesh(geometry, material);
      patch.name = side;
      patch.rotation.order = 'YXZ';
      patch.renderOrder = -1;
      this.contacts.push(patch);
      this.pivot.add(patch);
      this.disposables.push(material);
    }
  }

  /** Adjust the exported materials; the file ships with dull defaults and invisible corneas. */
  private dress(model: THREE.Object3D, light: boolean) {
    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    model.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      const name = mesh.name;
      const eye = /Cornea|Eyeball|Teeth|lashes/i.test(name);
      mesh.castShadow = !light && !eye;
      mesh.receiveShadow = !light && !eye;

      const source = mesh.material as THREE.MeshStandardMaterial;
      for (const map of [source.map, source.normalMap, source.roughnessMap]) {
        if (map) map.anisotropy = anisotropy;
      }

      if (/Cornea/i.test(name)) {
        // Adds only what the wet surface of an eye reflects
        const cornea = new THREE.MeshPhysicalMaterial({
          color: '#000000',
          roughness: 0.05,
          metalness: 0,
          specularIntensity: 0.35,
          envMapIntensity: 0.5,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        mesh.material = cornea;
        this.disposables.push(cornea);
        return;
      }
      source.metalness = 0;
      if (/outfit/i.test(name)) {
        source.envMapIntensity = 1;
      } else if (/Head|Body/i.test(name)) {
        source.envMapIntensity = 0.85;
        source.roughness = 0.9;
        softenSkin(source);
      } else if (/lashes/i.test(name)) {
        // Solid lash strips read as eyeliner; let some light through
        source.color.set('#1A1210');
        source.transparent = true;
        source.opacity = 0.55;
        source.depthWrite = false;
      } else if (/Eyeball/i.test(name)) {
        source.roughness = 0.6;
      }
    });
  }

  /** Height of his eyes from the top of the canvas, as a share of its height. */
  static readonly EYES_AT = FLOOR_AT - 1.68 / VIEW_METRES;

  resize(width: number, height: number, pixelRatio: number) {
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.pixelsPerMetre = height / VIEW_METRES;
  }

  update(dt: number, input: StageInput) {
    const rig = this.rig;
    rig.update(dt, {
      travel: input.travelPx / this.pixelsPerMetre,
      gesture: input.gesture,
      pointer: input.pointer && {
        yaw: Math.atan((input.pointer.x * this.direction) / (this.pixelsPerMetre * 2.4)),
        pitch: Math.atan(input.pointer.y / (this.pixelsPerMetre * 3.2)),
      },
      // Things beside him stand a little behind; he turns as if they were level with him
      notice: input.notice
        ? { yaw: Math.atan2(input.notice.x, 0.55), pitch: Math.atan2(1.6 - input.notice.y, Math.hypot(input.notice.x, 1)) }
        : null,
      cardBelow: input.cardBelow ?? false,
    });
    this.body.rotation.y = rig.locomotion.heading;

    for (const patch of this.contacts) {
      const foot = rig.locomotion.footprint(patch.name as 'Left' | 'Right');
      patch.position.set(foot.x + Math.sin(foot.yaw) * 0.045, 0.003, foot.z + Math.cos(foot.yaw) * 0.045);
      patch.rotation.set(-Math.PI / 2, foot.yaw, 0);
      const lift = foot.height + Math.max(0, foot.roll) * 0.05;
      patch.material.opacity = 0.62 * clamp(1 - lift * 7, 0, 1);
      patch.scale.setScalar(1 + lift * 1.5);
    }

    this.laptop.update(rig, this.body, dt);
  }

  /** Run a gesture up to a moment without drawing it. */
  prepare(gesture: Gesture, seconds: number, cardBelow = false) {
    for (let t = 0; t < seconds; t += 1 / 60) {
      this.update(1 / 60, { travelPx: 0, gesture, pointer: null, cardBelow });
    }
  }

  /** Compile shaders off the main thread where the browser can, so his arrival doesn't stutter. */
  compile() {
    return this.renderer.compileAsync(this.scene, this.camera);
  }

  /** Last resort on slow devices: give up the shadow map. */
  simplify() {
    if (!this.renderer.shadowMap.enabled) return;
    this.renderer.shadowMap.enabled = false;
    this.scene.traverse((child) => {
      child.castShadow = false;
      child.receiveShadow = false;
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) (mesh.material as THREE.Material).needsUpdate = true;
    });
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposables.forEach((d) => d.dispose());
    this.laptop.dispose();
    this.scene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      const material = mesh.material as THREE.MeshStandardMaterial;
      for (const map of [material.map, material.normalMap, material.roughnessMap]) map?.dispose();
      material.dispose();
    });
    this.renderer.dispose();
  }
}

/**
 * Light scatters under skin, so the edge of a shadow on a face is warm, not
 * grey. This tints the shaded side of the diffuse term slightly red.
 */
function softenSkin(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float lit = clamp(dot(reflectedLight.directDiffuse, vec3(0.333)) / max(dot(diffuseColor.rgb, vec3(0.333)), 0.001), 0.0, 1.0);
      float edge = smoothstep(0.0, 0.35, lit) * (1.0 - smoothstep(0.35, 0.95, lit));
      outgoingLight += diffuseColor.rgb * vec3(0.13, 0.035, 0.018) * edge;
      #include <opaque_fragment>`
    );
  };
}

function createContactTexture() {
  const width = 64;
  const height = 128;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (x / (width - 1)) * 2 - 1;
      const dy = (y / (height - 1)) * 2 - 1;
      const d = Math.min(1, Math.hypot(dx, dy));
      const i = (y * width + x) * 4;
      data[i] = 24;
      data[i + 1] = 14;
      data[i + 2] = 8;
      data[i + 3] = Math.round(255 * Math.pow(1 - d, 1.6));
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
