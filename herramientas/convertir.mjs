// Convierte las animaciones FBX de Mixamo a clips JSON compactos para el juego.
// Uso: node convertir.mjs <carpeta_fbx> <salida.json>
import fs from 'fs';
import path from 'path';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

const [dir, salida] = process.argv.slice(2);
const MAPA = { 'Breathing_Idle': 'quieto', 'Jump': 'salto', 'Sword_Downward_Slash': 'espada', 'Victory_Idle': 'victoria', 'Hit_Reaction': 'golpe',
  'Falling_Idle': 'cae', 'Falling': 'planea', 'Falling_To_Landing': 'aterriza', 'Front_Flip': 'voltereta', 'Fast_Run': 'dash' };
const FPS = { quieto: 15, victoria: 20, salto: 30, espada: 30, golpe: 30, cae: 20, planea: 20, aterriza: 30, voltereta: 30, dash: 30 };
const DEDOS = /(Thumb|Index|Middle|Ring|Pinky)\d|HeadTop_End|_End$|End\./;
const loader = new FBXLoader();
const r = (v, d) => Math.round(v * d) / d;
const out = {};
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.fbx'))) {
  const clave = MAPA[path.basename(f, '.fbx')]; if (!clave) continue;
  const buf = fs.readFileSync(path.join(dir, f));
  const obj = loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
  const clip = obj.animations[0];
  const paso = 1 / FPS[clave];
  const pistas = [];
  for (const t of clip.tracks) {
    if (/\.scale$/.test(t.name) || DEDOS.test(t.name)) continue;
    const [hueso, prop] = t.name.split('.');
    if (prop === 'position' && !/Hips$/.test(hueso)) continue; // solo la cadera se desplaza
    const nombre = hueso.replace(/^mixamorig:?/, 'mixamorig_') + '.' + prop;
    const tam = t.getValueSize(), interp = t.createInterpolant();
    const times = [], values = [];
    for (let tt = 0; tt <= clip.duration + 1e-6; tt += paso) {
      const v = interp.evaluate(Math.min(tt, clip.duration));
      times.push(r(tt, 1000));
      for (let k = 0; k < tam; k++) values.push(r(v[k], prop === 'position' ? 100 : 10000));
    }
    pistas.push({ n: nombre, t: times, v: values });
  }
  out[clave] = { d: r(clip.duration, 1000), p: pistas };
  console.log(clave, 'duración', clip.duration.toFixed(2), 's,', pistas.length, 'pistas');
}
fs.writeFileSync(salida, JSON.stringify(out));
console.log('JSON', (fs.statSync(salida).size / 1024).toFixed(0), 'KB');
