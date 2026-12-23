// Runs in the browser: renders stills of the avatar and his world with the site's own code.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { STILL_SECONDS } from '@/components/story/stills';
import { AvatarStage } from '@/three/avatar/stage';
import { STOPS } from '@/three/world/stops';
import { WorldStage } from '@/three/world/WorldStage';

const gestures = Object.keys(STILL_SECONDS) as (keyof typeof STILL_SECONDS)[];

function snapshot(canvas: HTMLCanvasElement, width: number, height: number) {
  const copy = document.createElement('canvas');
  copy.width = width;
  copy.height = height;
  copy.getContext('2d')!.drawImage(canvas, 0, 0);
  return copy.toDataURL('image/png');
}

async function start() {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.loadAsync('/model.glb');
  const canvas = document.createElement('canvas');
  const stage = new AvatarStage({ canvas, model: scene, direction: 1 });

  Object.assign(window, {
    gestures: [...gestures],
    /** Gestures are listed in the order of the story, so each gets the light of its own stop. */
    renderStill(gesture: keyof typeof STILL_SECONDS, width: number, height: number, daylight?: number) {
      stage.resize(width, height, 1);
      stage.setDaylight(daylight ?? gestures.indexOf(gesture) / (gestures.length - 1));
      stage.prepare(gesture, STILL_SECONDS[gesture]);
      stage.render();
      return snapshot(canvas, width, height);
    },
    /** The scenery of one stop, once everything there has settled. */
    renderWorld(stop: number, width: number, height: number, feetX: number, direction: 1 | -1) {
      const backdrop = document.createElement('canvas');
      const world = new WorldStage(backdrop, Object.values(STOPS), direction, true);
      world.resize(width, height, feetX, 1);
      world.settleNow();
      world.update(0, stop);
      world.render();
      const url = snapshot(backdrop, width, height);
      world.dispose();
      return url;
    },
    ready: true,
  });
}

start();
