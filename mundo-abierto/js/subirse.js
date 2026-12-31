// ============================================================
// Mundo abierto · subirse y bajarse de la moto y de los autos, con el cuerpo
// ============================================================
// La regla del juego cambia en el momento en que apretás (la historia y las misiones ven que ya subiste o bajaste);
// acá solo se ve: camina hasta la puerta, la abre, entra y la cierra; en la moto pasa la pierna por encima.
// Mientras dura, no se acelera ni se camina. Si algo lo interrumpe (una escena), termina en el acto.
(function () {
  const HP = (window.HP = window.HP || {});
  const suave = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, tramo = (t, a, b) => suave((t - a) / (b - a));

  // la puerta: una copia de la chapa y el vidrio de ese costado, que gira en las bisagras; en su lugar queda el hueco oscuro
  const matHueco = new THREE.MeshBasicMaterial({ color: 0x050506, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  function armarPuerta(v) {
    const as = v.asientos.conductor.pos, z0 = as.z - 0.78, z1 = as.z + 0.42, xMin = v.caja ? v.caja.x * 0.62 : 0.55, g = new THREE.Group(), hueco = new THREE.Group(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3();
    g.position.set(-(v.caja ? v.caja.x : 0.9) + 0.02, 0, z0);
    for (const o of v.cuerpo.children) {
      if (!o.isMesh || !/^auto_(pintura|vidrio|piezas)$/.test(o.name)) continue;
      o.updateMatrix(); const G = o.geometry, P = G.attributes.position, ix = G.index, nT = (ix ? ix.count : P.count) / 3, van = [];
      const vert = (i, s) => s.fromBufferAttribute(P, i).applyMatrix4(o.matrix);
      for (let t = 0; t < nT; t++) {
        const i0 = ix ? ix.getX(t * 3) : t * 3, i1 = ix ? ix.getX(t * 3 + 1) : t * 3 + 1, i2 = ix ? ix.getX(t * 3 + 2) : t * 3 + 2; vert(i0, a); vert(i1, b); vert(i2, c);
        const mx = (a.x + b.x + c.x) / 3, my = (a.y + b.y + c.y) / 3, mz = (a.z + b.z + c.z) / 3;
        if (mx > -xMin || my < 0.3 || mz < z0 || mz > z1) continue;
        if (Math.min(a.z, b.z, c.z) < z0 - 0.14 || Math.max(a.z, b.z, c.z) > z1 + 0.14) continue;
        n.subVectors(b, a).cross(e1.subVectors(c, a)).normalize(); if (Math.abs(n.x) < 0.35) continue;
        van.push(i0, i1, i2);
      }
      if (!van.length) continue;
      const gg = new THREE.BufferGeometry(); for (const k in G.attributes) gg.setAttribute(k, G.attributes[k]); gg.setIndex(van);
      const m = Array.isArray(o.material) ? o.material[0] : o.material, hoja = new THREE.Mesh(gg, m); hoja.applyMatrix4(o.matrix); hoja.position.sub(g.position); hoja.castShadow = true; g.add(hoja);
      const dentro = new THREE.Mesh(gg, matHueco); dentro.applyMatrix4(o.matrix); dentro.position.x += 0.012; hoja.add(new THREE.Mesh(gg, matForro)); hueco.add(dentro);
    }
    v.cuerpo.add(g, hueco); return { g, hueco, n: g.children.length };
  }
  const matForro = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.95, side: THREE.BackSide }); // la puerta por dentro

  HP.crearSubirse = function (jugador) {
    const V3 = THREE.Vector3, p = new V3(), q = new V3(), qA = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), U = new V3(0, 1, 0), der = new V3(), t1 = new V3();
    let T = null;
    const HUESOS = ['Spine', 'Spine1', 'Spine2', 'Neck', 'LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
    const fotoHuesos = (N) => HUESOS.map((k) => N.huesos[k] && N.huesos[k].quaternion.clone());
    const mezclar = (N, F, k) => HUESOS.forEach((n, i) => { const h = N.huesos[n]; if (h && F[i]) h.quaternion.slerp(F[i], k); }); // k = 1: la foto
    function rotar(b, eje, a) { if (!b) return; b.getWorldQuaternion(qA); const pa = b.parent.getWorldQuaternion(new THREE.Quaternion()); qA.premultiply(Q0.setFromAxisAngle(eje, a)); b.quaternion.copy(pa.invert().multiply(qA)); b.updateMatrixWorld(true); }
    // sentado al volante: piernas dobladas y manos adelante
    function sentar(N, k) { if (k <= 0) return; const H = N.huesos; jugador.objeto.updateMatrixWorld(true); der.set(-1, 0, 0).applyQuaternion(jugador.objeto.getWorldQuaternion(Q0.clone())); const d = der.clone();
      rotar(H.LeftUpLeg, d, 1.35 * k); rotar(H.RightUpLeg, d, 1.35 * k); rotar(H.LeftLeg, d, -1.3 * k); rotar(H.RightLeg, d, -1.3 * k); rotar(H.LeftArm, d, 0.8 * k); rotar(H.RightArm, d, 0.8 * k); rotar(H.LeftForeArm, d, 0.5 * k); rotar(H.RightForeArm, d, 0.5 * k); rotar(H.Spine, d, -0.5 * Math.sin(Math.PI * Math.min(1, k * 1.05))); }
    // que la gorra no atraviese el techo: agacha la cabeza y, si hace falta, se hunde en el asiento
    function bajoTecho(N, v, k) {
      const H = N.huesos, o = jugador.objeto, cab = H.Head || H.Neck; if (!cab || k < 0.25) return;
      if (v.techo == null) { const ch = v.cuerpo.children.find((m) => m.name === 'auto_pintura'); if (!ch) return; ch.updateMatrix(); ch.geometry.computeBoundingBox(); v.techo = ch.geometry.boundingBox.clone().applyMatrix4(ch.matrix).max.y; }
      const s = Math.sin(Math.PI * Math.min(1, k)); if (s > 0.05) { der.set(-1, 0, 0).applyQuaternion(o.getWorldQuaternion(Q0)); const d = der.clone(); rotar(H.Neck, d, -0.5 * s); }
      o.updateMatrixWorld(true); cab.getWorldPosition(t1); v.cuerpo.worldToLocal(t1); const sobra = t1.y + 0.43 - (v.techo - 0.06); if (sobra > 0) { o.position.y -= sobra * tramo(k, 0.25, 0.6); o.updateMatrixWorld(true); }
      if (HP.ikPierna) for (const [a, b, c] of [['LeftUpLeg', 'LeftLeg', 'LeftFoot'], ['RightUpLeg', 'RightLeg', 'RightFoot']]) { // los pies quedan adentro, sobre el piso del auto
        H[c].getWorldPosition(t1); v.cuerpo.worldToLocal(t1); const falta = 0.42 - t1.y; if (falta <= 0) continue; t1.y += falta * tramo(k, 0.35, 0.75); v.cuerpo.localToWorld(t1); HP.ikPierna(H[a], H[b], H[c], t1);
      }
    }
    const cerrar = () => { if (T && T.puerta) { T.v.cuerpo.remove(T.puerta.g, T.puerta.hueco); for (const o of [...T.puerta.g.children, ...T.puerta.hueco.children]) o.geometry.dispose(); } };
    function terminar() { if (!T) return; cerrar(); const fin = T; T = null; jugador.pasoMontado = 0; jugador.subiendo = false; if (fin.alFin) fin.alFin(); }
    const alPiso = (x, z) => (HP.piso || HP.mundo.alturaEn)(x, z);

    // ---- subir: desde donde estaba (p0, h0) hasta el asiento ----
    function subir(v, p0, h0, alFin) {
      terminar(); if (!jugador.nino) { alFin && alFin(); return; }
      v.g.updateMatrixWorld(true); const L = v.cuerpo.worldToLocal(p0.clone()), S = v.moto ? v.asiento : v.asientos.conductor.pos, X = v.caja ? v.caja.x : 0.95;
      const lado = v.moto ? (L.x < 0 ? -1 : 1) : -1, meta = v.moto ? new V3(lado * 0.46, 0, S.z) : new V3(-(X + 0.36), 0, S.z + 0.02), camino = [L.clone().setY(0)];
      if (!v.moto && L.x > -X * 0.7) { const f = v.caja ? v.caja.z0 : 2.2, adel = L.z < S.z + 0.6, z = adel ? -(f + 0.45) : (v.caja ? v.caja.z1 : 2.2) + 0.45; if (L.x > X * 0.4) camino.push(new V3(X + 0.3, 0, z)); camino.push(new V3(-(X + 0.4), 0, z)); } // está del otro lado: da la vuelta
      camino.push(meta); let largo = 0; const tramos = []; for (let i = 1; i < camino.length; i++) { const l = camino[i].distanceTo(camino[i - 1]); tramos.push(l); largo += l; }
      T = { tipo: 'subir', v, t: 0, camino, tramos, largo, andar: largo < 0.15 ? 0.05 : Math.max(0.16, Math.min(1.5, largo / 4.6)), monta: v.moto ? 0.62 : 0.6, lado, h: h0 - v.h, alFin, puerta: v.moto ? null : armarPuerta(v) };
      T.dur = T.andar + T.monta + (v.moto ? 0 : 0.24); jugador.subiendo = true;
    }
    // ---- bajar: desde el asiento hasta donde quedó parado. foto: cómo estaba sentado ----
    function antesDeBajar(v) { const N = jugador.nino; if (!N) return null; v.g.updateMatrixWorld(true); const o = jugador.objeto; o.updateMatrixWorld(true); return { p: o.getWorldPosition(new V3()), h: v.h, huesos: v.moto ? fotoHuesos(N) : null }; }
    function bajar(v, foto, alFin) {
      terminar(); if (!foto || !jugador.nino) { alFin && alFin(); return; }
      v.g.updateMatrixWorld(true); const L = v.cuerpo.worldToLocal(jugador.pos.clone()); T = { tipo: 'bajar', v, t: 0, foto, lado: L.x < 0 ? -1 : 1, monta: v.moto ? 0.55 : 0.6, alFin, puerta: v.moto || L.x > 0 ? null : armarPuerta(v) }; T.dur = T.monta + (T.puerta ? 0.22 : 0.05);
    }
    const abre = (k) => { if (T.puerta) { T.puerta.g.rotation.y = -1.12 * k; T.puerta.hueco.visible = T.puerta.g.visible = k > 0.004; } };

    // subiendo: se llama en lugar de la pose de sentado (el cuerpo cuelga del vehículo). sentado(): deja al chico en su pose final
    function poseSubiendo(N, dt, sentado) {
      if (!T || T.tipo !== 'subir') return false;
      const v = T.v, o = jugador.objeto; T.t += dt; const t = T.t;
      o.visible = true;
      if (t < T.andar) { // camina hasta el costado
        let s = suave(t / T.andar * 0.5 + 0.5) * 2 - 1; s = s * T.largo; let i = 0; while (i < T.tramos.length - 1 && s > T.tramos[i]) s -= T.tramos[i++];
        const a = T.camino[i], b = T.camino[i + 1], k = T.tramos[i] > 1e-3 ? Math.min(1, s / T.tramos[i]) : 1; p.lerpVectors(a, b, k); jugador.pasoMontado = T.largo / T.andar;
        q.copy(p); v.cuerpo.localToWorld(q); q.y = alPiso(q.x, q.z); v.cuerpo.worldToLocal(q); o.position.copy(q);
        const hacia = T.largo > 0.15 ? Math.atan2(b.x - a.x, b.z - a.z) : Math.PI; let d = hacia - (T.giro == null ? (T.giro = Math.PI + T.h) : T.giro); d = Math.atan2(Math.sin(d), Math.cos(d)); T.giro += d * Math.min(1, dt * 14); o.rotation.set(0, T.giro, 0);
        abre(tramo(t, T.andar - 0.18, T.andar + 0.12)); if (jugador.paloEnEspalda) jugador.paloEnEspalda(N); return true;
      }
      jugador.pasoMontado = 0; if (!T.lado0) { T.lado0 = o.position.clone(); T.giro0 = o.rotation.y; }
      const k = Math.min(1, (t - T.andar) / T.monta);
      let dg = Math.PI - T.giro0; dg = Math.atan2(Math.sin(dg), Math.cos(dg));
      if (v.moto) {
        const w = suave(k), antes = fotoHuesos(N); o.rotation.set(0, Math.PI, 0); o.position.copy(T.lado0); o.updateMatrixWorld(true); sentado(); // la pose final
        const fin = o.position.clone(), w2 = tramo(k, 0.1, 1); mezclar(N, antes, 1 - w2);
        o.position.lerpVectors(T.lado0, fin, w2); o.position.y += Math.sin(Math.PI * w) * 0.1; o.rotation.set(0, T.giro0 + dg * suave(Math.min(1, k * 2)), T.lado * 0.22 * Math.sin(Math.PI * w)); o.updateMatrixWorld(true);
        pasarPierna(N, v, k, T.lado);
      } else {
        // agacha la cabeza, entra de costado y se sienta
        const S = v.asientos.conductor.pos, w = tramo(k, 0.08, 0.95); o.position.set(T.lado0.x + (S.x - T.lado0.x) * w, T.lado0.y + (S.y - 0.12 - T.lado0.y) * tramo(k, 0.15, 1), T.lado0.z + (S.z - T.lado0.z) * w); o.rotation.set(0, T.giro0 + dg * suave(k * 1.6), 0); sentar(N, w); bajoTecho(N, v, w);
        if (k >= 1) o.visible = false; // cerrada la puerta, no se ve adentro
        abre(1 - tramo(t, T.andar + T.monta * 0.82, T.dur)); if (!T.sono && t > T.andar + T.monta) { T.sono = true; if (HP.sonido) HP.sonido.puerta(); }
      }
      if (jugador.paloEnEspalda) jugador.paloEnEspalda(N);
      if (t >= T.dur) terminar();
      return true;
    }
    // la pierna del otro lado pasa por encima del asiento, no a través de la moto
    function pasarPierna(N, v, k, lado) {
      const H = N.huesos, izq = lado > 0, a = izq ? H.LeftUpLeg : H.RightUpLeg, b = izq ? H.LeftLeg : H.RightLeg, c = izq ? H.LeftFoot : H.RightFoot; if (!HP.ikPierna || k >= 1) return;
      const w = tramo(k, 0.12, 0.88), arco = Math.sin(Math.PI * w); if (arco < 0.02) return;
      v.pies[izq ? 'L' : 'R'].getWorldPosition(q); v.cuerpo.worldToLocal(q); q.y += 0.07; const S = v.asiento;
      p.set(lado * 0.3 + (q.x - lado * 0.3) * w, S.y * 0.1 + (q.y - S.y * 0.1) * w + arco * (S.y * 0.92), S.z + (q.z - S.z) * w + arco * 0.42); v.cuerpo.localToWorld(p); // por atrás y por arriba
      c.getWorldPosition(t1); t1.lerp(p, Math.min(1, arco * 2.2)); HP.ikPierna(a, b, c, t1);
    }
    // bajando: el chico ya es libre (está parado al lado); se lo ve salir
    function actualizar(dt) {
      if (!T) return;
      if (T.tipo === 'subir') { if (!jugador.montado) terminar(); return; }
      if (jugador.montado) return terminar();
      T.t += dt; const N = jugador.nino, v = T.v, o = jugador.objeto, k = Math.min(1, T.t / T.monta), w = v.moto ? suave(k) : tramo(k, 0.22, 1);
      p.copy(T.foto.p).lerp(jugador.pos, w); if (!v.moto) p.y = T.foto.p.y + (jugador.pos.y - T.foto.p.y) * tramo(k, 0.15, 0.8); o.position.copy(p); o.rotation.y = jugador.rumbo; o.visible = v.moto || k > 0.12; o.updateMatrixWorld(true);
      if (v.moto) { mezclar(N, T.foto.huesos, 1 - w); o.rotation.z = T.lado * -0.18 * Math.sin(Math.PI * k); o.updateMatrixWorld(true); pasarPierna(N, v, 1 - k, T.lado); } else { sentar(N, 1 - w); bajoTecho(N, v, 1 - w); }
      abre(tramo(T.t, 0, 0.2) * (1 - tramo(T.t, T.monta * 0.8, T.dur)));
      if (T.puerta && !T.sono && T.t > T.monta) { T.sono = true; if (HP.sonido) HP.sonido.puerta(); }
      if (jugador.paloEnEspalda) jugador.paloEnEspalda(N);
      if (T.t >= T.dur) { o.rotation.z = 0; o.visible = true; terminar(); }
    }
    return { subir, bajar, antesDeBajar, poseSubiendo, actualizar, terminar, get activo() { return T && (T.tipo === 'subir' || T.t < T.monta) ? T.tipo : null; }, get T() { return T; } };
  };
})();
