// js/glb-lite.js: a small reader for the two live-site study models (decision 7, 2026-11-29). vendor/three has no
// GLTFLoader and nothing else is downloaded, so this reads only what those files use: one binary chunk, flat nodes
// without transforms, triangle primitives with POSITION, NORMAL and 16- or 32-bit indices, and each material's
// baseColorFactor. Anything else (textures, transforms, sparse or strided data, extensions) throws, so a different
// file fails loudly instead of drawing wrong.
import { THREE } from './kit.js?v=5704ebd8';

const toSRGB = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

export async function readGlb(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`glb-lite: ${url} ${res.status}`);
  const buf = await res.arrayBuffer(), dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67 || dv.getUint32(4, true) !== 2) throw new Error(`glb-lite: ${url} is not glTF 2 binary`);
  const jsonLen = dv.getUint32(12, true);
  if (dv.getUint32(16, true) !== 0x4e4f534a) throw new Error('glb-lite: first chunk is not JSON');
  const gl = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
  const binAt = 20 + jsonLen;
  if (dv.getUint32(binAt + 4, true) !== 0x004e4942) throw new Error('glb-lite: second chunk is not BIN');
  const bin = binAt + 8;
  if ((gl.extensionsUsed || []).length || (gl.textures || []).length) throw new Error('glb-lite: extensions or textures not supported');

  const read = (i, comps) => {
    const a = gl.accessors[i], v = gl.bufferViews[a.bufferView];
    if (a.sparse || v.byteStride) throw new Error('glb-lite: sparse or strided data not supported');
    const off = bin + (v.byteOffset || 0) + (a.byteOffset || 0), n = a.count * comps;
    if (a.componentType === 5126) return new Float32Array(buf.slice(off, off + n * 4));
    if (a.componentType === 5123) return new Uint16Array(buf.slice(off, off + n * 2));
    if (a.componentType === 5125) return new Uint32Array(buf.slice(off, off + n * 4));
    throw new Error(`glb-lite: component type ${a.componentType} not supported`);
  };
  const materials = (gl.materials || []).map((m) => {
    const c = (m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorFactor) || [1, 1, 1, 1];
    const [r, g, b] = c.slice(0, 3).map((x) => Math.round(255 * Math.min(1, Math.max(0, toSRGB(x)))));
    return { name: m.name || '', color: (r << 16) | (g << 8) | b };
  });
  const parts = [];
  const scene = gl.scenes[gl.scene || 0];
  for (const ni of scene.nodes) {
    const node = gl.nodes[ni];
    if (node.matrix || node.translation || node.rotation || node.scale || node.children) throw new Error('glb-lite: node transforms not supported');
    if (node.mesh === undefined) continue;
    for (const p of gl.meshes[node.mesh].primitives) {
      if ((p.mode ?? 4) !== 4 || p.attributes.NORMAL === undefined || p.indices === undefined) throw new Error('glb-lite: only indexed triangles with normals');
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(read(p.attributes.POSITION, 3), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(read(p.attributes.NORMAL, 3), 3));
      geo.setIndex(new THREE.BufferAttribute(read(p.indices, 1), 1));
      const mat = materials[p.material ?? -1] || { name: '', color: 0xffffff };
      parts.push({ geo, material: mat.name, color: mat.color });
    }
  }
  return { parts, materials };
}
