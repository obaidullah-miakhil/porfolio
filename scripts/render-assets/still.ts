// Runs in the browser: renders one still of the avatar with the site's own code.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { AvatarStage } from '@/three/avatar/stage';
import type { Gesture } from '@/three/avatar/gestures';

async function start() {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.loadAsync('/model.glb');
  const canvas = document.createElement('canvas');
  const stage = new AvatarStage({ canvas, model: scene, direction: 1 });

  Object.assign(window, {
    renderStill(gesture: Gesture, seconds: number, width: number, height: number) {
      stage.resize(width, height, 1);
      for (let t = 0; t < seconds; t += 1 / 60) {
        stage.update(1 / 60, { travelPx: 0, gesture, pointer: null });
      }
      stage.render();
      const copy = document.createElement('canvas');
      copy.width = width;
      copy.height = height;
      copy.getContext('2d')!.drawImage(canvas, 0, 0);
      return copy.toDataURL('image/png');
    },
    ready: true,
  });
}

start();
