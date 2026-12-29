// Como descomprimir.mjs pero deja la cuantización (KHR_mesh_quantization, que three r128 entiende):
// solo saca meshopt. Además deja solo las animaciones que sirven (una por nombre, sin repetidas)
// y borra los datos que quedan sin usar.
// Uso: node descomprimir-liviano.mjs entrada.glb salida.glb "Idle|Walk|Run|Attack|Death|Hit"
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';

const [, , ent, sal, guardar] = process.argv;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(ent);
for (const ext of doc.getRoot().listExtensionsUsed()) if (ext instanceof EXTMeshoptCompression) ext.dispose();
if (guardar) {
  const re = new RegExp(guardar, 'i'), vistos = new Set();
  for (const a of doc.getRoot().listAnimations()) {
    const corto = a.getName().split('|').pop();
    if (!re.test(corto) || vistos.has(corto)) a.dispose(); else vistos.add(corto);
  }
  await doc.transform(prune()); // (resample probado: agranda los archivos cuantizados)
}
await io.write(sal, doc);
console.log('listo', sal);
