// ============================================================
// Mundo abierto · ciclo de día y noche
// ============================================================
// Un día entero dura unos 14 minutos (las horas de noche pasan el doble de
// rápido). El sol sale por el este y se pone por el oeste; al atardecer el
// cielo y la luz se ponen naranjas; de noche hay luna, estrellas y una luz
// azulada suave, y los vehículos prenden los faros. La hora se guarda.
// El clima (clima.js) usa estos valores como base y les suma las nubes.
// ?hora=21 fija la hora (para probar).
(function () {
  const HP = window.HP = window.HP || {};
  const DIA = new THREE.Color(0xc9dbe6), ORO = new THREE.Color(0xe9a878), NOCHE = new THREE.Color(0x1b2a44);
  const LUZ_DIA = new THREE.Color(0xfff1dc), LUZ_ORO = new THREE.Color(0xffa860), LUZ_LUNA = new THREE.Color(0x8ea8e0);
  const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  HP.crearDiaNoche = function (entorno, escena) {
    const D = HP.guardado.datos;
    const fija = new URLSearchParams(location.search).get('hora');
    let hora = fija != null ? +fija : (D.hora != null ? D.hora : 10);
    HP.guardado.registrar((d) => { d.hora = +hora.toFixed(2); });
    const sol = new THREE.Vector3(), luna = new THREE.Vector3();
    const dn = {
      get hora() { return hora; }, set hora(h) { hora = ((h % 24) + 24) % 24; },
      // la hora que se ve: en la Hondonada el cielo no cambia y siempre hay buena luz (el reloj sigue igual)
      get horaVista() { return HP.zonaActual ? HP.zonaActual.hora : hora; },
      dia: 1, atardecer: 0, horizonte: DIA.clone(), colorLuz: LUZ_DIA.clone(), intensidad: 2.4, ambiente: 1, exposicion: 1,
      texto() { const h = Math.floor(hora), m = Math.floor((hora - h) * 60); return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; },
      get esNoche() { return dn.dia < 0.35; },
    };
    function actualizar(dt) {
      if (fija == null) hora = (hora + dt / ((hora >= 6 && hora < 20.5) ? 40 : 20)) % 24; // 40 s por hora de día, 20 s de noche
      // sol: 6 h sale por el este (+X), 12:45 arriba, 19:30 se pone por el oeste
      const th = (dn.horaVista - 6) / 13.5 * Math.PI; // sale a las 6 y se pone a las 19:30
      sol.set(Math.cos(th), Math.sin(th) * 0.9, -0.42).normalize();
      luna.set(-Math.cos(th), Math.max(0.25, -Math.sin(th) * 0.8), 0.3).normalize();
      dn.dia = suave(-0.1, 0.18, sol.y);
      dn.atardecer = (1 - suave(0.02, 0.32, sol.y)) * suave(-0.14, 0.02, sol.y);
      // horizonte: día → dorado al atardecer → noche
      dn.horizonte.copy(NOCHE).lerp(DIA, dn.dia).lerp(ORO, dn.atardecer * 0.75);
      // la luz direccional es el sol de día y la luna de noche
      const deDia = sol.y > -0.02;
      entorno.SOL_DIR.copy(sol);
      entorno.LUZ_DIR.copy(deDia ? sol : luna);
      if (deDia) { dn.colorLuz.copy(LUZ_DIA).lerp(LUZ_ORO, dn.atardecer); dn.intensidad = 2.4 * suave(-0.02, 0.22, sol.y); }
      else { dn.colorLuz.copy(LUZ_LUNA); dn.intensidad = 0.8 * suave(-0.02, -0.2, sol.y); } // más fuerte, la luna quemaba las paredes claras
      dn.ambiente = 1.95 - 0.95 * dn.dia; // de noche el cielo aclara las sombras (noche de luna, no a oscuras)
      dn.exposicion = 1.12 - 0.12 * dn.dia;
      const U = entorno.cielo.material.uniforms;
      U.uDia.value = dn.dia; U.uAtardecer.value = dn.atardecer; U.uLuna.value.copy(luna);
      entorno.sol.color.copy(dn.colorLuz);
    }
    // la luz del cielo (el HDRI) ilumina todos los materiales: de noche se baja en cada uno.
    // Cada 2 s se anotan los materiales nuevos (baldosas, vegetación que aparece) con su valor de día.
    const base = new WeakMap(); let lista = [], tRevisar = 0, ultimo = -1;
    function luzDeCielo(dt) {
      if ((tRevisar -= dt) <= 0) {
        tRevisar = 2; lista = []; const vistos = new Set();
        escena.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.envMapIntensity !== undefined && !vistos.has(m)) { vistos.add(m); if (!base.has(m)) base.set(m, (m.envMapIntensity === 1 && m.roughness >= 0.6 && m.metalness < 0.5) ? 0.45 : m.envMapIntensity); /* lo mate que quedó con el reflejo por defecto (1) se veía blanco al sol */ lista.push(m); } });
        ultimo = -1;
      }
      const f = 0.4 + 0.6 * dn.dia;
      if (Math.abs(f - ultimo) < 0.004) return;
      ultimo = f; for (const m of lista) m.envMapIntensity = base.get(m) * f;
    }
    dn.actualizar = (dt) => { actualizar(dt); if (escena) luzDeCielo(dt); };
    actualizar(0);
    return dn;
  };
})();
