// ============================================================
// Mundo abierto · autos realistas
// ============================================================
// Modelos de Daniel Zhabotinsky (sketchfab.com/DanielZhabotinsky, CC-BY 4.0) achicados con
// modelos/crear_autos_blender.py. Todos comparten la lámina de texturas; la pintura es un color
// liso, así cada auto sale del color que haga falta. El frente mira hacia -Z.
(function () {
  const HP = (window.HP = window.HP || {});
  let carga = null, comunes = null;

  // posiciones y normales vienen en enteros chicos: se pasan a números normales, ya en metros
  function geometria(o, tex) {
    const g = new THREE.BufferGeometry(), a = o.geometry.attributes, n = a.position.count, v = new THREE.Vector3(), p = new Float32Array(n * 3), no = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      v.set(a.position.getX(i), a.position.getY(i), a.position.getZ(i)).divideScalar(32767).applyMatrix4(o.matrixWorld).toArray(p, i * 3);
      v.set(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)).normalize().toArray(no, i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3));
    if (tex && a.uv) { const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = a.uv.getX(i) / 65535; uv[i * 2 + 1] = a.uv.getY(i) / 65535; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
    else { const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = p[i * 3] / 1.6 + 0.5; uv[i * 2 + 1] = (p[i * 3 + 1] - 1.1) / 0.7; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); } // de frente: para el vidrio rajado
    g.setIndex(o.geometry.index); g.computeBoundingSphere(); return g;
  }
  function cargar() {
    return carga || (carga = HP.cargarGLB('AUTOS_GLB', '../modelos/autos.glb').then((gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const N = {}; let lamina = null, brillo = null;
      for (const nodo of gltf.scene.children) {
        const partes = {};
        nodo.traverse((o) => { if (!o.isMesh) return; const m = o.material; if (m.map) { lamina = m.map; brillo = m.roughnessMap; } partes[m.name] = geometria(o, !!m.map); });
        N[nodo.name] = { partes, datos: nodo.userData };
      }
      lamina.anisotropy = HP.finura || 4;
      const C = materiales(); C.piezas.map = lamina; C.piezas.roughnessMap = C.piezas.metalnessMap = brillo; C.piezas.needsUpdate = true;
      return { N, lamina, brillo };
    }));
  }
  function materiales() {
    if (comunes) return comunes;
    const lz = document.createElement('canvas'); lz.width = lz.height = 64; const x = lz.getContext('2d');
    const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(0.6, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (comunes = {
      piezas: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, envMapIntensity: 1 }),
      vidrio: new THREE.MeshStandardMaterial({ color: 0x11181d, roughness: 0.04, metalness: 0.35, envMapIntensity: 1.5 }),
      sombra: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lz), transparent: true, depthWrite: false }),
    });
  }
  const baja = () => HP.calidad && HP.calidad.nombre === 'baja';
  // la pintura: chapa con barniz (refleja el cielo); con el barniz apagado en calidad baja
  HP.pinturaAuto = (hex, color = new THREE.Color(hex).convertSRGBToLinear().multiplyScalar(0.7)) => (baja() ? new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.3, envMapIntensity: 1.1 })
    : new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.05 }));

  // rellena un auto cuando el modelo terminó de cargar.
  // a: { cuerpo, pintura, faro, piloto, vidrio?, propio? (formas propias, para abollarlo), ruedas: [{ sitio, gira, sx, sz }] }
  // Devuelve una promesa con las medidas (eje, trocha, radio, largo…)
  HP.vestirAuto = function (modelo, a) {
    return cargar().then(({ N, lamina, brillo }) => {
      const M = N[modelo], R = N['rueda_' + modelo], C = materiales(), D = M.datos;
      for (const m of [a.faro, a.piloto]) { m.map = m.emissiveMap = lamina; m.roughnessMap = m.metalnessMap = brillo; m.needsUpdate = true; }
      for (const m of [a.faro, a.piloto]) { m.color.set(0xffffff); m.emissive.multiplyScalar(2.2); } // la lámina oscurece la luz: se compensa
      const mats = { pintura: a.pintura, vidrio: a.vidrio || C.vidrio, piezas: C.piezas, faro: a.faro, piloto: a.piloto };
      for (const k in M.partes) { const o = new THREE.Mesh(a.propio ? M.partes[k].clone() : M.partes[k], mats[k]); o.castShadow = k === 'pintura' || k === 'piezas'; o.receiveShadow = k !== 'vidrio'; o.name = 'auto_' + k; a.cuerpo.add(o); }
      a.ruedas.forEach((r) => {
        const o = new THREE.Mesh(R.partes.piezas, C.piezas); o.rotation.y = r.sx > 0 ? Math.PI : 0; o.castShadow = true; r.gira.add(o);
        r.sitio.position.set(r.sx * D.trocha, D.radio, r.sz * D.eje);
      });
      if (a.sombra) { a.sombra.scale.set(D.ancho * 1.35, D.largo * 1.2, 1); a.sombra.position.z = D.largo / 2 - D.frente; }
      return D;
    });
  };
  HP.sombraAuto = () => { const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), materiales().sombra); s.rotation.x = -Math.PI / 2; s.position.y = 0.05; s.renderOrder = 1; return s; };
  HP.lucesAuto = () => ({
    faro: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe6b0, emissiveIntensity: 0.15, roughness: 0.3, metalness: 0.4 }),
    piloto: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff3020, emissiveIntensity: 0.25, roughness: 0.3, metalness: 0 }),
  });
})();
