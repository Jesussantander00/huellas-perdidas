cd /home/user/hp-v54 && python3 -c "
h=open('mundo-abierto/index.html').read().replace('<script src=\"js/calidad-grafica.js\">','<script src=\"__datos.js\"></script>\n<script src=\"js/calidad-grafica.js\">')
open('mundo-abierto/__con-nino.html','w').write(h)"
