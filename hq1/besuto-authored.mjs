// The authored model is an optional visual layer over the existing gameplay actor.
export async function loadAuthoredBesuto(THREE, file, { unitsPerMeter = 1 / .3048, loaderUrl =
    'https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/loaders/GLTFLoader.js' } = {}) {
  const bytes = await file.arrayBuffer();
  const header = new DataView(bytes);
  if (header.byteLength < 20 || header.getUint32(0, true) !== 0x46546c67 ||
      header.getUint32(4, true) !== 2 || header.getUint32(16, true) !== 0x4e4f534a ||
      header.getUint32(12, true) > header.byteLength - 20) {
    throw new Error('Choose a binary glTF 2.0 file.');
  }
  const manifest = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, header.getUint32(12, true))));
  if ([...(manifest.buffers ?? []), ...(manifest.images ?? [])].some(item => item.uri && !item.uri.startsWith('data:'))) {
    throw new Error('Embed geometry and textures in the GLB for local review.');
  }
  const { GLTFLoader } = await import(loaderUrl);
  const gltf = await new GLTFLoader().parseAsync(bytes, '');
  const meshes = [];
  gltf.scene.traverse(node => {
    if (node.isSkinnedMesh) meshes.push(node);
    if (node.isMesh) node.castShadow = node.receiveShadow = true;
  });
  if (!meshes.some(mesh => mesh.skeleton.bones.length >= 2)) {
    throw new Error('Export a skinned mesh with an armature.');
  }

  const clips = ['Idle', 'Walk', 'Run'].map(name => {
    const clip = THREE.AnimationClip.findByName(gltf.animations, name);
    if (!clip || clip.duration <= 0 || !clip.tracks.length) {
      throw new Error(`Missing animated clip: ${name}`);
    }
    return clip;
  });
  const bounds = new THREE.Box3().setFromObject(gltf.scene);
  const height = bounds.max.y - bounds.min.y;
  if (height < 1.2 || height > 2.5 || Math.abs(bounds.min.y) > .15) {
    throw new Error('Export in meters, with the sole of the boots at Y=0.');
  }

  const root = new THREE.Group();
  root.add(gltf.scene);
  root.scale.setScalar(unitsPerMeter);
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const actions = clips.map(clip => mixer.clipAction(clip));
  const weights = [1, 0, 0];
  actions.forEach((action, i) => action.play().setEffectiveWeight(weights[i]));
  return {
    root,
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(gltf.scene);
      root.removeFromParent();
      const resources = new Set();
      root.traverse(node => {
        if (!node.isMesh) return;
        resources.add(node.geometry);
        for (const material of [node.material].flat()) {
          resources.add(material);
          for (const value of Object.values(material)) {
            if (value?.isTexture) resources.add(value);
          }
        }
        if (node.isSkinnedMesh) resources.add(node.skeleton);
      });
      for (const resource of resources) resource.dispose();
    },
    animate(dt, speed) {
      const walk = Math.min(speed / 3.5, 1);
      const run = THREE.MathUtils.smoothstep(speed, 5, 12);
      const targets = [1 - walk, walk * (1 - run), walk * run];
      const blend = 1 - Math.exp(-dt * 12);
      for (let i = 0; i < actions.length; i++) {
        weights[i] += (targets[i] - weights[i]) * blend;
        actions[i].setEffectiveWeight(weights[i]);
      }
      actions[1].setEffectiveTimeScale(THREE.MathUtils.clamp(speed / 4.5, .55, 1.6));
      actions[2].setEffectiveTimeScale(THREE.MathUtils.clamp(speed / 11, .7, 1.4));
      mixer.update(dt);
    },
  };
}
