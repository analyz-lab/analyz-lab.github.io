// The realistic character: a model made in Blender (MPFB base body, muscular and lean, with underpants,
// swept-back hair and three swappable faces stored as morph targets). The hair flows slowly backwards.
import { THREE } from './viewer.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

export const FACES = ['Noah', 'Marcus', 'Kenji'];
const HEIGHT_SCALE = 0.94; // the anatomy layers are about 1.78 m tall; the model is 1.9 m

export async function loadCharacter() {
  const gltf = await new GLTFLoader().loadAsync('assets/character.glb');
  const group = gltf.scene;
  group.scale.setScalar(HEIGHT_SCALE);
  let body = null, hair = null;
  group.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    if (o.morphTargetDictionary) body = o;
    if (o.name === 'Hair') hair = o;
  });
  if (!body) throw new Error('character.glb has no face morph targets');
  if (!hair) throw new Error('character.glb has no hair mesh');
  for (const f of FACES) if (!(f in body.morphTargetDictionary)) throw new Error(`character.glb is missing face ${f}`);
  hair.material.side = THREE.DoubleSide;

  const rest = hair.geometry.attributes.position.array.slice();
  const t = hair.geometry.attributes.uv.array;       // x = position along the strand, 0 at the scalp, 1 at the tip
  const pos = hair.geometry.attributes.position;
  let clock = 0;

  function update(dt) {
    clock += dt;
    for (let i = 0; i < pos.count; i++) {
      const u = t[i * 2], w = u * u;
      const ph = rest[i * 3] * 90 + rest[i * 3 + 2] * 70; // strands near each other move together
      // a steady drift backwards, a slow swell and a little sideways sway; the roots stay put
      const back = w * (0.012 + 0.010 * Math.sin(clock * 0.55 + ph) + 0.004 * Math.sin(clock * 1.3 + ph * 2.1));
      const side = w * 0.006 * Math.sin(clock * 0.4 + ph * 1.3);
      const lift = w * 0.004 * Math.sin(clock * 0.7 + ph * 0.7);
      pos.array[i * 3] = rest[i * 3] + side;
      pos.array[i * 3 + 1] = rest[i * 3 + 1] + lift;
      pos.array[i * 3 + 2] = rest[i * 3 + 2] - back; // back is -z (the character faces +z)
    }
    pos.needsUpdate = true;
  }

  function setFace(name) {
    if (!FACES.includes(name)) throw new Error(`Unknown face ${name}`);
    body.morphTargetInfluences.fill(0);
    body.morphTargetInfluences[body.morphTargetDictionary[name]] = 1;
  }
  setFace(FACES[0]);
  return { group, setFace, update };
}
