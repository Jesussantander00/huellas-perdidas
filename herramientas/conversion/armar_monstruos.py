# Monstruos CC0 (Quaternius, vía @netforge/asset-library-files): se les saca la compresión meshopt
# (se deja la cuantización, que three r128 entiende) y se guardan como data URLs en
# mundo-abierto/js/monstruos-datos.js (HP.MONSTRUOS_GLB) para que viajen en el juego completo.
import subprocess, base64, os
S = '/tmp/claude-0/-home-user/d0efd3be-3111-5a30-9df1-71df39657076/scratchpad/'
L = S + 'netforge/package/library/lowpoly/'
MODELOS = {
    'slime_verde': 'slime_green', 'slime_rosa': 'slime_pink', 'tigre': 'wolf',
    'diablillo': 'demon', 'ninja': 'ninja_brute', 'zombi': 'zombie', 'murcielago': 'bat',
    'fantasma': 'ghost', 'orco': 'orc_brute', 'hongo': 'mushroom_imp',
}
os.makedirs(S + 'monstruos', exist_ok=True)
out = ['// Huellas Perdidas · mundo abierto · modelos de monstruos y de Brasa',
       '// Animados de Quaternius (CC0, dominio público; https://quaternius.com), del paquete',
       '// @netforge/asset-library-files, sin la compresión meshopt (con cuantización, que three r128 entiende).',
       '// El lobo es la base de Brasa (se pinta de tigre) y de los lobos enemigos (grises).',
       '(function () {', '  const HP = (window.HP = window.HP || {});', '  HP.MONSTRUOS_GLB = {']
total = 0
for nuestro, origen in MODELOS.items():
    sal = S + 'monstruos/' + nuestro + '.glb'
    subprocess.run(['node', S + 'conv/descomprimir-liviano.mjs', L + origen + '.glb', sal, 'idle|walk|run|gallop|attack|bite_front|punch|headbutt|death|hit|fly|jump|eating'], check=True, cwd=S + 'conv', capture_output=True)
    datos = open(sal, 'rb').read(); total += len(datos)
    print(nuestro, len(datos) // 1024, 'KB')
    out.append("    %s: 'data:model/gltf-binary;base64,%s'," % (nuestro, base64.b64encode(datos).decode()))
out += ['  };', '})();']
dest = '/home/user/hp-v54/mundo-abierto/js/monstruos-datos.js'
open(dest, 'w').write('\n'.join(out) + '\n')
print('total', total // 1024, 'KB · archivo', os.path.getsize(dest) // 1024, 'KB')
