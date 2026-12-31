// Arma la carpeta que se sube a la página web (Vercel): node herramientas/armar-web.mjs
// Copia SOLO lo que el juego pide. Nada de originales de Mixamo, herramientas, notas ni fotos.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), sale = path.join(raiz, 'capturas', 'web');
const LISTA = [
  'index.html', 'graficos.js', 'carrera', 'mundo-abierto', 'texturas-polyhaven/juego', 'texturas-polyhaven/web', 'texturas-polyhaven/hdri/cielo_juego_256.hdr', 'sonidos-ambiente/campo.mp3',
  ...['autos.glb', 'granjero.glb', 'naturaleza.glb', 'realista.glb', 'jabali.glb', 'michelle.glb', 'michelle_animaciones.json', 'nino.glb', 'nino_animaciones.json', 'nino_animaciones_extra.json', 'nino_textura_0.jpg', 'nino_cara.webp'].map((f) => 'modelos/' + f),
];
const FUERA = /__con-nino\.html$|\.fbx$|\.md$|\.py$|[\\/]\.[^\\/]+$/i;
fs.mkdirSync(sale, { recursive: true });
for (const f of fs.readdirSync(sale)) if (f !== '.vercel') fs.rmSync(path.join(sale, f), { recursive: true }); // (.vercel recuerda a qué proyecto va)
let bytes = 0, n = 0;
for (const f of LISTA) {
  if (!fs.existsSync(path.join(raiz, f))) { console.log('FALTA', f); continue; }
  fs.cpSync(path.join(raiz, f), path.join(sale, f), { recursive: true, filter: (o) => { if (FUERA.test(o)) return false; const s = fs.statSync(o); if (s.isFile()) { bytes += s.size; n++; } return true; } });
}
// los monstruos, cada uno en su archivo: se bajan de a uno cuando hacen falta, no 8 MB juntos antes de empezar
{
  const f = path.join(sale, 'mundo-abierto/js/monstruos-datos.js'), dir = path.join(sale, 'modelos/monstruos'), t = fs.readFileSync(f, 'utf8'); fs.mkdirSync(dir, { recursive: true }); let q = 0;
  const corto = t.replace(/(\w+): 'data:model\/gltf-binary;base64,([A-Za-z0-9+/=]+)'/g, (_, k, b) => { fs.writeFileSync(path.join(dir, k + '.glb'), Buffer.from(b, 'base64')); q++; return k + ": '../modelos/monstruos/" + k + ".glb'"; });
  if (q < 10 || corto.length > 5000) throw new Error('no pude separar los monstruos (' + q + ')');
  bytes -= t.length * 0.25; fs.writeFileSync(f, corto); n += q;
}
// que los buscadores no lo muestren: lo abre quien tiene el enlace
fs.writeFileSync(path.join(sale, 'vercel.json'), JSON.stringify({ headers: [{ source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }] }, null, 2));
console.log(n + ' archivos, ' + (bytes / 1048576).toFixed(1) + ' MB en ' + sale);
