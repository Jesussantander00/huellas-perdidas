// Arma una prueba para herramientas/mundo.mjs: node armar.mjs guion.txt salida.json
// El guion tiene trozos de código separados por líneas "// ---". Una línea "// foto nombre" saca una foto y
// "// espera ms" espera. Cada trozo puede usar todo lo del robot (robot.js) y devuelve lo que quiera con return.
import fs from 'node:fs';
const [guion, salida] = process.argv.slice(2), robot = fs.readFileSync(new URL('./robot.js', import.meta.url), 'utf8');
const todo = 'W, K, J, G, V, M, C, H, Mi, R, B, $, av, ir, quieto, dist, caminar, pelear, escena, est, real, cargar, portal, focos, cosas, jefe, irMoto, seguir, cerca, lim, P2';
const l = [['eval', robot.trim()]];
for (const q of fs.readFileSync(guion, 'utf8').split(/\r?\n(?=\/\/ (?:---|foto|espera))/)) {
  const m = q.match(/^\/\/ (foto|espera) (\S+)/); if (m) l.push([m[1], m[1] === 'espera' ? +m[2] : m[2]]);
  const c = q.replace(/^\/\/ (---|foto|espera).*$/m, '').trim(); if (c) l.push(['eval', `(async () => { const { ${todo} } = __b; try { ${c}\n } catch (e) { return 'ERROR ' + e.stack.slice(0, 700); } })()`]);
}
fs.writeFileSync(salida, JSON.stringify(l));
