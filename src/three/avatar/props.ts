import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { AvatarRig } from './rig';
import { smoothstep } from './skeleton';

/** A plain ink-coloured laptop he carries on his left forearm. */
export function createLaptop() {
  const group = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: '#8E8C87', roughness: 0.38, metalness: 0.35 });
  const keys = new THREE.MeshStandardMaterial({ color: '#141413', roughness: 0.8 });
  const glow = new THREE.MeshStandardMaterial({ color: '#F6EFE4', emissive: '#FFB98F', emissiveIntensity: 0.55, roughness: 0.5 });
  const mark = new THREE.MeshStandardMaterial({ color: '#F04400', emissive: '#F04400', emissiveIntensity: 0.35, roughness: 0.5 });

  const base = new THREE.Mesh(new RoundedBoxGeometry(0.315, 0.013, 0.215, 3, 0.006), shell);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.002, 0.1), keys);
  deck.position.set(0, 0.0072, 0.018);
  const lid = new THREE.Group();
  lid.position.set(0, 0.006, 0.106);
  const back = new THREE.Mesh(new RoundedBoxGeometry(0.315, 0.21, 0.008, 3, 0.004), shell);
  back.position.set(0, 0.105, 0);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.185), glow);
  screen.position.set(0, 0.106, -0.0045);
  screen.rotation.y = Math.PI;
  const logo = new THREE.Mesh(new THREE.CircleGeometry(0.014, 24), mark);
  logo.position.set(0, 0.112, 0.0046);
  lid.add(back, screen, logo);
  group.add(base, deck, lid);
  group.traverse((c) => {
    const mesh = c as THREE.Mesh;
    if (mesh.isMesh) mesh.castShadow = true;
  });
  group.visible = false;

  const hand = new THREE.Vector3();
  const typing = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const quat = new THREE.Quaternion();

  return {
    group,
    update(rig: AvatarRig, body: THREE.Object3D, _dt: number) {
      const out = rig.laptop;
      group.visible = out > 0.02;
      if (!group.visible) return;
      // Rests on the left palm and wrist, opening towards him
      rig.skeleton.pos('LeftHand', hand);
      rig.skeleton.pos('RightHandMiddle1', typing);
      // Centred between the hand that carries it and the one that types
      const reach = Math.min(0.16, Math.max(0.09, (hand.x - typing.x) * 0.5));
      offset.set(hand.x - reach, hand.y + 0.05, hand.z + 0.075);
      const settle = 1 - smoothstep(0, 1, out);
      offset.y -= settle * 0.12;
      group.position.copy(offset).applyQuaternion(body.quaternion).add(body.position);
      quat.setFromEuler(new THREE.Euler(0.05 + settle * 0.5, 0.06, -0.03));
      group.quaternion.copy(body.quaternion).multiply(quat);
      group.scale.setScalar(Math.max(0.001, Math.min(1.02, out)));
      lid.rotation.x = 0.42 + settle * -1.8;
    },
    dispose() {
      [shell, keys, glow, mark].forEach((m) => m.dispose());
    },
  };
}
