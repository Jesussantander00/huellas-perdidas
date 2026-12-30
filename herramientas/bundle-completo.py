# Junta todo el juego (menú, niveles clásicos y mundo abierto) en un solo archivo.
import re, base64, json, os, subprocess, gzip
ESB = 'herramientas/node_modules/esbuild/bin/esbuild'
TMP_CARRERA = 'capturas/carrera-bundle.js'
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); os.makedirs('capturas', exist_ok=True)
d = 'mundo-abierto/'
def b64(p, m): return 'data:%s;base64,%s' % (m, base64.b64encode(open(p, 'rb').read()).decode())
# 1) el mundo, sin los modelos (dentro del juego los toma del menú)
h = open(d + 'index.html', encoding='utf-8').read()
tex = {n: b64('texturas-polyhaven/juego/' + n, 'image/jpeg') for n in os.listdir('texturas-polyhaven/juego') if n.endswith('_diff.jpg') or n in ('leafy_grass_nor_gl.jpg', 'dry_ground_01_nor_gl.jpg')}
realista = base64.b64encode(open('modelos/realista.glb', 'rb').read()).decode()
autos = base64.b64encode(open('modelos/autos.glb', 'rb').read()).decode()
pre = '<script>window.REALISTA_GLB="' + realista + '";window.AUTOS_GLB="' + autos + '";</script>\n<script>window.TEX_VALLE=%s;window.HDR_VALLE=%s;</script>\n' % (json.dumps(tex), json.dumps(b64('texturas-polyhaven/hdri/cielo_juego_256.hdr', 'application/octet-stream')))
def js(m):
    c = open(d + m.group(1), encoding='utf-8').read()
    c = c.replace("carga.load('../texturas-polyhaven/juego/' + nombre)", "carga.load((window.TEX_VALLE && window.TEX_VALLE[nombre]) || '../texturas-polyhaven/juego/' + nombre)")
    c = c.replace("load('../texturas-polyhaven/juego/' + 'concrete_floor_02_diff.jpg')", "load((window.TEX_VALLE && window.TEX_VALLE['concrete_floor_02_diff.jpg']) || '../texturas-polyhaven/juego/concrete_floor_02_diff.jpg')")
    c = c.replace("load('../texturas-polyhaven/hdri/cielo_juego_256.hdr',", "load(window.HDR_VALLE || '../texturas-polyhaven/hdri/cielo_juego_256.hdr',")
    if not m.group(1).endswith('-datos.js'):  # sin comentarios ni espacios de más: el artifact acepta hasta 32 MB
        c = subprocess.run(['node', ESB, '--minify-whitespace', '--charset=utf8', '--log-level=warning'], input=c.encode(), capture_output=True, check=True).stdout.decode()
    return '<script>\n' + c.replace('</script', '<\\/script') + '\n</script>'
h = re.sub(r'<script src="(js/[^"]+)"></script>', js, h)
k = h.index('GLTFLoader.js"></script>') + len('GLTFLoader.js"></script>')
h = h[:k] + '\n' + pre + h[k:]
# va comprimido (gzip) y en base64: se abre recién al entrar al mundo, y así queda lugar para el resto del juego
def comprimir(t): return json.dumps(base64.b64encode(gzip.compress(t.encode('utf-8'), 9, mtime=0)).decode())
ABRIR = '''<script>window.__abrirPaquete = async function (clave) {
  const u = '__url' + clave; if (window[u]) return window[u];
  const b = atob(window[clave]), n = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) n[i] = b.charCodeAt(i);
  const t = await new Response(new Blob([n]).stream().pipeThrough(new DecompressionStream('gzip'))).blob();
  window[clave] = null; return (window[u] = URL.createObjectURL(new Blob([t], { type: 'text/html' })));
};</script>\n'''
mundo_txt = comprimir(h)
# 2) el juego principal, con graficos.js adentro y el mundo como Blob
g = open('index.html', encoding='utf-8').read()
g = g.replace('<script src="graficos.js"></script>', '<script>\n' + open('graficos.js', encoding='utf-8').read().replace('</script', '<\\/script') + '\n</script>')
a = "marco.src = 'mundo-abierto/index.html';"
assert g.count(a) == 1
g = g.replace(a, "window.__abrirPaquete('__MUNDO_HTML').then((u) => { marco.src = u; });")
k = g.index('<script'); g = g[:k] + ABRIR + '<script>window.__MUNDO_HTML=' + mundo_txt + ';</script>\n' + g[k:]
# 3) el mundo extra viejo (Cañón del desierto): sus módulos juntos en uno solo (esbuild) y como Blob
subprocess.run(['node', ESB, 'carrera/js/main.js', '--bundle', '--format=esm', '--external:three', '--external:three/addons/*', '--minify-whitespace', '--charset=utf8', '--outfile=' + TMP_CARRERA, '--log-level=warning'], check=True)
c = open('carrera/index.html', encoding='utf-8').read()
a2 = '<script type="module" src="js/main.js"></script>'
assert c.count(a2) == 1
c = c.replace(a2, '<script type="module">\n' + open(TMP_CARRERA, encoding='utf-8').read().replace('</script', '<\\/script') + '\n</script>')
carrera_txt = comprimir(c)
a3 = "marco.src = 'carrera/index.html';"
assert g.count(a3) == 1
g = g.replace(a3, "window.__abrirPaquete('__CARRERA_HTML').then((u) => { marco.src = u; });")
k = g.index('<script'); g = g[:k] + '<script>window.__CARRERA_HTML=' + carrera_txt + ';</script>\n' + g[k:]
open('capturas/huellas-perdidas.html', 'w', encoding='utf-8').write(g)
print(os.path.getsize('capturas/huellas-perdidas.html') // 1024, 'KB')
