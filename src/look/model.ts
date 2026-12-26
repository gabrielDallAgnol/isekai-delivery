import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Loading a model file (a GLB) from the page's own folder.
 *
 * A model is asked for once and judged by what comes back, not by a question put to the server first: some hosts
 * answer only plain requests, and a missing file can come back as the page itself. A GLB begins with the letters
 * "glTF"; anything else is not a model, whatever it was served as.
 *
 * Some hosts will not serve a .glb file to a page at all (a Claude artifact is one). For those, `npm run
 * build:portable` writes each model as text inside a JSON file beside where the model would be, `<name>.glb.json`
 * holding `{ "glb": "<the file in base64>" }`, and builds the page to ask for that.
 */
const AS_JSON = import.meta.env.VITE_MODELS_AS_JSON === '1';

async function bytes(url: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(AS_JSON ? `${url}.json` : url);
    if (!res.ok) return null;
    if (!AS_JSON) return await res.arrayBuffer();
    const held = (await res.json()) as { glb?: unknown };
    if (typeof held?.glb !== 'string') return null;
    const text = atob(held.glb);
    const data = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) data[i] = text.charCodeAt(i);
    return data.buffer;
  } catch {
    return null;
  }
}

/** A model that may or may not have been built: the model, or null if the file is not there. One that is there and will not load is thrown. */
export async function loadModelIfThere(url: string): Promise<GLTF | null> {
  const data = await bytes(url);
  if (!data || data.byteLength < 12 || new DataView(data).getUint32(0, true) !== 0x46546c67) return null;
  // (The game's own car is made in code: its page has no model to read, and need not fetch what reads them.)
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  return await new GLTFLoader().parseAsync(data, url.slice(0, url.lastIndexOf('/') + 1));
}

/** A model the page cannot do without. */
export async function loadModel(url: string): Promise<GLTF> {
  const model = await loadModelIfThere(url);
  if (!model) throw new Error(`the model ${url.slice(url.lastIndexOf('/') + 1)} did not arrive`);
  return model;
}
