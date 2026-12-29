cd "$(dirname "$0")/.." && python -c "
h=open('mundo-abierto/index.html',encoding='utf-8').read().replace('<script src=\"js/calidad-grafica.js\">','<script src=\"__datos.js\"></script>\n<script src=\"js/calidad-grafica.js\">')
open('mundo-abierto/__con-nino.html','w',encoding='utf-8').write(h)"
