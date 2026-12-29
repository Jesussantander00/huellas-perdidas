# Arma la lista de acciones para mundo.mjs. Uso:
#   python3 armar.py salida.json eval:@archivo.js eval:'codigo' espera:3000 foto:nombre
import sys, json
salida, pasos = sys.argv[1], []
for a in sys.argv[2:]:
    tipo, val = a.split(':', 1)
    if tipo == 'eval':
        pasos.append(['eval', open(val[1:], encoding='utf-8').read() if val.startswith('@') else val])
    elif tipo == 'espera':
        pasos.append(['espera', int(val)])
    elif tipo == 'foto':
        pasos.append(['foto', val])
    elif tipo == 'mouse':
        dx, dy = val.split(':')
        pasos.append(['mouse', int(dx), int(dy)])
    else:
        pasos.append([tipo, int(val)])
open(salida, 'w', encoding='utf-8').write(json.dumps(pasos))
