// Runs in the browser: renders one still of the avatar with the site's own code.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { STILL_SECONDS } from '@/components/story/stills';
import { AvatarStage } from '@/three/avatar/stage';

async function start() {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.loadAsync('/model.glb');
  const canvas = document.createElement('canvas');
  const stage = new AvatarStage({ canvas, model: scene, direction: 1 });

  Object.assign(window, {
    gestures: Object.keys(STILL_SECONDS),
    renderStill(gesture: keyof typeof STILL_SECONDS, width: number, height: number) {
      stage.resize(width, height, 1);
      stage.prepare(gesture, STILL_SECONDS[gesture]);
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
