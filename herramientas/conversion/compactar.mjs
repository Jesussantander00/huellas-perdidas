// Achica un GLB de Blender sin que se note: malla cuantizada (three r128 la entiende), animaciones sin los
// canales que no se mueven, materiales transparentes recortados y sin datos de sobra.
// Necesita: npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions
// Uso: node compactar.mjs entrada.glb salida.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, quantize } from '@gltf-transform/functions';

const [, , ent, sal] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(ent), R = doc.getRoot();
for (const m of R.listMaterials()) if (m.getAlphaMode() === 'BLEND') m.setAlphaMode('MASK').setAlphaCutoff(0.4);
// canales que se quedan en su lugar de reposo: no hacen falta
for (const an of R.listAnimations()) for (const c of an.listChannels()) {
  const a = c.getSampler().getOutput(), n = c.getTargetNode(), k = c.getTargetPath();
  const base = k === 'rotation' ? n.getRotation() : k === 'translation' ? n.getTranslation() : k === 'scale' ? n.getScale() : null;
  if (!base) continue;
  const tol = k === 'translation' ? 1e-3 * Math.max(1, Math.hypot(...base)) : 1e-3, v = [];
  let quieto = true;
  for (let i = 0; i < a.getCount() && quieto; i++) {
    a.getElement(i, v);
    const s = k === 'rotation' && v.reduce((x, y, j) => x + y * base[j], 0) < 0 ? -1 : 1;
    if (v.some((x, j) => Math.abs(x * s - base[j]) > tol)) quieto = false;
  }
  if (quieto) { const s = c.getSampler(); c.dispose(); s.dispose(); }
}
// los giros, en enteros de 16 bits
for (const an of R.listAnimations()) for (const s of an.listSamplers()) {
  const a = s.getOutput();
  if (a.getType() !== 'VEC4' || a.getNormalized()) continue;
  a.setArray(Int16Array.from(a.getArray(), (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767))).setNormalized(true);
}
await doc.transform(dedup(), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeWeight: 8 }), prune());
await io.write(sal, doc);
