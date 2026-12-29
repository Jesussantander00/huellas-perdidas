// Arma mundo-abierto/js/monstruos-datos.js: los 9 monstruos de Mixamo (ya convertidos con monstruos.sh)
// y el modelo de Brasa, que se conserva del archivo anterior.
// Uso (desde la carpeta del proyecto): node herramientas/conversion/armar_monstruos.mjs <carpeta con los .glb>
import fs from 'fs';
import path from 'path';

const carpeta = process.argv[2], dest = 'mundo-abierto/js/monstruos-datos.js';
const NOMBRES = ['parasito', 'zombi', 'calabaza', 'esqueleto', 'mutante', 'nightshade', 'vampiro', 'warrok', 'maw'];
const tigre = fs.readFileSync(dest, 'utf8').match(/^\s*tigre: '(data:[^']+)'/m);
if (!tigre) throw new Error('no encontré a Brasa en ' + dest);
const sal = ['// Huellas Perdidas · mundo abierto · modelos de monstruos y de Brasa (lo arma herramientas/conversion/armar_monstruos.mjs)',
  '// Monstruos: personajes y animaciones de Mixamo (Adobe), gratis para usar dentro de un juego.',
  '// Brasa: el lobo de Quaternius (CC0, https://quaternius.com), que tigre.js pinta de tigre.',
  '(function () {', '  const HP = (window.HP = window.HP || {});', '  HP.MONSTRUOS_GLB = {', "    tigre: '" + tigre[1] + "',"];
for (const n of NOMBRES) {
  const d = fs.readFileSync(path.join(carpeta, n + '.glb'));
  console.log(n, Math.round(d.length / 1024), 'KB');
  sal.push('    ' + n + ": 'data:model/gltf-binary;base64," + d.toString('base64') + "',");
}
sal.push('  };', '})();');
fs.writeFileSync(dest, sal.join('\n') + '\n');
console.log('archivo', Math.round(fs.statSync(dest).size / 1024), 'KB');
