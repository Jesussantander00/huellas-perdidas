// Mundo abierto · en la web, los materiales de casas y calles se bajan en 1024 puntos (texturas-polyhaven/web, hechas con herramientas/texturas-web.mjs)
(function () {
  const HP = (window.HP = window.HP || {}); if (!HP.nitida && HP.TEX_CASAS) return;
  const T = {}; for (const k of ['tejas', 'ladrillo', 'vereda', 'asfalto', 'puerta', 'revoque']) { T[k] = '../texturas-polyhaven/web/casa_' + k + '.webp'; T[k + '_n'] = '../texturas-polyhaven/web/casa_' + k + '_nor_gl.webp'; }
  HP.TEX_CASAS = Object.assign({}, HP.TEX_CASAS, T);
})();
