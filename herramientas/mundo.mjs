// node mundo.mjs nombre "query" "acciones json" ; acciones: [["tecla",ms],["mouse",dx,dy],["espera",ms]]
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const [nombre = 'm', q = '', acc = '[]'] = process.argv.slice(2);
const raiz = process.cwd(), T128 = path.join(raiz, 'herramientas/node_modules/three');
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary' };
const srv = http.createServer((qq, r) => { let u = decodeURIComponent(qq.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(raiz, u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const [w, h] = (process.env.TAM || '1280x720').split('x').map(Number);
const nav = await chromium.launch({ channel: process.env.NAVEGADOR || 'msedge', args: process.env.GPU ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', ...(process.env.NVIDIA ? ['--force_high_performance_gpu', '--force-high-performance-gpu'] : [])] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await nav.newContext(process.env.MOVIL ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : { viewport: { width: w, height: h } });
const pag = await ctx.newPage();
const errores = []; pag.on('pageerror', (e) => errores.push(String(e))); pag.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver')) errores.push(m.text()); if (m.text().startsWith('[') && !m.text().includes('GL Driver')) console.log(m.text()); });
await pag.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', (r) => r.fulfill({ path: T128 + '/build/three.min.js', contentType: 'text/javascript' }));
await pag.route('https://cdn.jsdelivr.net/npm/three@0.128.0/**', (r) => r.fulfill({ path: T128 + '/' + r.request().url().split('three@0.128.0/')[1], contentType: 'text/javascript' }));
const t0 = Date.now();
await pag.goto(`http://localhost:${srv.address().port}/${process.env.HTML || 'mundo-abierto/index.html'}?${q}`);
await pag.waitForTimeout(+(process.env.ESPERA || 5000));
for (const a of JSON.parse(acc)) {
  if (a[0] === 'mouse') { await pag.evaluate(([dx, dy]) => { HP.entrada.camDx += dx; HP.entrada.camDy += dy; }, [a[1], a[2]]); }
  else if (a[0] === 'espera') await pag.waitForTimeout(a[1]);
  else if (a[0] === 'eval') console.log('EVAL', JSON.stringify(await pag.evaluate(a[1])));
  else if (a[0] === 'foto') await pag.screenshot({ path: `capturas/${a[1]}.png` });
  else { for (const k of a[0].split('+')) await pag.keyboard.down(k); await pag.waitForTimeout(a[1]); for (const k of a[0].split('+')) await pag.keyboard.up(k); }
}
await pag.waitForTimeout(800);
await pag.screenshot({ path: `capturas/${nombre}.png` });
const fps = await pag.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else ok(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); }));
const est = await pag.evaluate(() => window.__mundo ? { x: +__mundo.jugador.pos.x.toFixed(1), y: +__mundo.jugador.pos.y.toFixed(2), z: +__mundo.jugador.pos.z.toFixed(1), tris: __mundo.renderizador.info.render.triangles, calls: __mundo.renderizador.info.render.calls } : null);
console.log(JSON.stringify({ nombre, fps: +fps.toFixed(1), est }), errores.length ? 'ERRORES: ' + errores.slice(0, 5).join(' | ') : '');
await nav.close(); srv.close();
