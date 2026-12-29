// Dice en qué se va el peso de cada GLB. Uso: node pesar-glb.mjs a.glb b.glb
import fs from 'fs';
for (const f of process.argv.slice(2)) {
  const b = fs.readFileSync(f), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString());
  const t = { malla: 0, animacion: 0, imagenes: 0 }, vista = new Map();
  for (const m of j.meshes) for (const p of m.primitives) for (const a of [...Object.values(p.attributes), p.indices]) vista.set(j.accessors[a].bufferView, 'malla');
  for (const a of j.animations || []) for (const s of a.samplers) { vista.set(j.accessors[s.input].bufferView, 'animacion'); vista.set(j.accessors[s.output].bufferView, 'animacion'); }
  for (const i of j.images || []) vista.set(i.bufferView, 'imagenes');
  for (const [v, k] of vista) t[k] += j.bufferViews[v].byteLength;
  console.log(f.split(/[\\/]/).pop(), Object.fromEntries(Object.entries(t).map(([k, v]) => [k, (v / 1024 | 0) + ' KB'])), 'json', (b.readUInt32LE(12) / 1024 | 0) + ' KB',
    'imgs', (j.images || []).map((i) => i.name + ':' + (j.bufferViews[i.bufferView].byteLength / 1024 | 0)).join(' '), 'anims', (j.animations || []).map((a) => a.name + '(' + a.channels.length + ')').join(' '),
    'prims', j.meshes.flatMap((m) => m.primitives.map((p) => Object.keys(p.attributes).join('+') + ' v' + j.accessors[p.attributes.POSITION].count)).join(' | '), 'mats', JSON.stringify(j.materials.map((m) => [m.name, m.alphaMode, m.emissiveFactor, !!m.normalTexture])));
}
