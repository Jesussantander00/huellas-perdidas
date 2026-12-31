// Texturas nítidas (1024 puntos) para la versión web, desde los originales de Poly Haven (CC0).
// Uso: node herramientas/texturas-web.mjs → texturas-polyhaven/web/*.webp
// Los tonos de las casas son los mismos que en modelos/crear_casas_blender.py.
import { chromium } from 'playwright'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), sale = path.join(raiz, 'texturas-polyhaven/web'); fs.mkdirSync(sale, { recursive: true });
const lista = fs.readdirSync(path.join(raiz, 'texturas-polyhaven/originales')).filter((f) => /\.jpg$/.test(f)).map((f) => ({ de: 'texturas-polyhaven/originales/' + f, a: f.replace(/_[124]k\.jpg$/, '').replace('_diffuse', '_diff') }));
const TONO = { vereda: [[1.35, 1.33, 1.27], 0.25], asfalto: [[1, 1.02, 1.05], 0.1], tejas: [[0.92, 0.88, 0.86], 0.72], ladrillo: [[0.95, 0.86, 0.8], 1.15], puerta: [[1.7, 1.7, 1.7], 0.9] };
for (const [k, n] of Object.entries({ tejas: 'clay_roof_tiles_02', ladrillo: 'brick_wall_02', vereda: 'concrete_pavers_02', asfalto: 'asphalt_03', puerta: 'rough_pine_door', revoque: 'white_stucco_02' })) {
  lista.push({ de: `modelos/polyhaven-originales/casas/${n}_diffuse.jpg`, a: 'casa_' + k, tono: TONO[k], blanco: k === 'revoque' }, { de: `modelos/polyhaven-originales/casas/${n}_nor_gl.jpg`, a: 'casa_' + k + '_nor_gl' });
}
const nav = await chromium.launch({ channel: 'msedge' }), pag = await nav.newPage(); let total = 0;
for (const f of lista) {
  const b64 = await pag.evaluate(async ([src, f, relieve]) => {
    const im = new Image(); im.src = src; await im.decode(); const L = Math.min(1024, im.width), c = document.createElement('canvas'); c.width = c.height = L; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, L, L);
    if (f.tono || f.blanco) {
      const q = x.getImageData(0, 0, L, L), d = q.data, N = L * L; let mg = 0; const m = [0, 0, 0]; for (let i = 0; i < N * 4; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k] / 255 / N; mg = (m[0] + m[1] + m[2]) / 3;
      for (let i = 0; i < N * 4; i += 4) { const g = (d[i] + d[i + 1] + d[i + 2]) / 765; for (let k = 0; k < 3; k++) { const v = d[i + k] / 255; d[i + k] = 255 * (f.blanco ? 0.9 + ((g - mg) * 0.8 + (v - m[k]) * 0.2) * 0.75 / Math.max(0.35, mg) : (g + (v - g) * f.tono[1]) * f.tono[0][k]); } }
      x.putImageData(q, 0, 0);
    }
    return c.toDataURL('image/webp', relieve ? 0.9 : 0.86).split(',')[1];
  }, ['data:image/jpeg;base64,' + fs.readFileSync(path.join(raiz, f.de)).toString('base64'), f, /_nor_/.test(f.a)]);
  const b = Buffer.from(b64, 'base64'); fs.writeFileSync(path.join(sale, f.a + '.webp'), b); total += b.length; console.log(f.a, b.length >> 10, 'KB');
}
await nav.close(); console.log('total', (total / 1048576).toFixed(1), 'MB');
