# Achica los materiales de Poly Haven (CC0) para las casas, las calles y las veredas del pueblo
# y los guarda como texto en mundo-abierto/js/casas-datos.js (HP.TEX_CASAS).
# Uso: blender -b --factory-startup -P modelos/crear_casas_blender.py -- <carpeta modelos> <carpeta temporal>
import bpy, sys, os, base64
import numpy as np
MOD, TMP = sys.argv[sys.argv.index("--") + 1:][:2]
ORI = os.path.join(MOD, "polyhaven-originales", "casas"); os.makedirs(TMP, exist_ok=True)

def leer(n):
    im = bpy.data.images.load(os.path.join(ORI, n + ".jpg")); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)
def guardar(a, n, lado, q):
    h, w = a.shape[:2]; im = bpy.data.images.new("s", w, h, alpha=False); a = np.clip(a, 0, 1).copy(); a[..., 3] = 1; im.pixels.foreach_set(a.astype(np.float32).ravel()); im.scale(lado, lado)
    r = os.path.join(TMP, n + ".webp"); im.filepath_raw = r; im.file_format = "WEBP"; im.save(filepath=r, quality=q); bpy.data.images.remove(im)
    b = open(r, "rb").read(); print("X", n, len(b) // 1024, "KB"); return "data:image/webp;base64," + base64.b64encode(b).decode()
def blanquear(a, claro=0.9, fuerza=0.75):  # pared casi blanca: el color lo pone cada casa
    g = a[..., :3].mean(-1, keepdims=True); a = a.copy(); a[..., :3] = claro + ((g - g.mean()) * 0.8 + (a[..., :3] - a[..., :3].mean((0, 1))) * 0.2) * fuerza / max(0.35, float(g.mean())); return a

def tono(a, color, sat):  # corrige el color de la foto (menos marrón, más parejo)
    g = a[..., :3].mean(-1, keepdims=True); a = a.copy(); a[..., :3] = (g + (a[..., :3] - g) * sat) * np.array(color, np.float32); return a

TONO = {"vereda": ((1.35, 1.33, 1.27), 0.25), "asfalto": ((1.0, 1.02, 1.05), 0.1), "tejas": ((0.92, 0.88, 0.86), 0.72), "ladrillo": ((0.95, 0.86, 0.8), 1.15), "puerta": ((1.7, 1.7, 1.7), 0.9)}
S = {}
for k, n, lado, q in (("tejas", "clay_roof_tiles_02", 512, 80), ("ladrillo", "brick_wall_02", 512, 80), ("vereda", "concrete_pavers_02", 512, 80), ("asfalto", "asphalt_03", 512, 86), ("puerta", "rough_pine_door", 512, 80)):
    S[k] = guardar(tono(leer(n + "_diffuse"), *TONO[k]), k, lado, q)
S["revoque"] = guardar(blanquear(leer("white_stucco_02_diffuse")), "revoque", 512, 82)
for k, n, lado in (("tejas", "clay_roof_tiles_02", 512), ("ladrillo", "brick_wall_02", 512), ("vereda", "concrete_pavers_02", 512), ("asfalto", "asphalt_03", 512), ("puerta", "rough_pine_door", 512), ("revoque", "white_stucco_02", 512)):
    S[k + "_n"] = guardar(leer(n + "_nor_gl"), k + "_n", lado, 74)
sal = os.path.join(MOD, "..", "mundo-abierto", "js", "casas-datos.js")
with open(sal, "w", encoding="utf-8", newline="\n") as f:
    f.write("// Huellas Perdidas · materiales de las casas y las calles (Poly Haven, CC0), hechos con modelos/crear_casas_blender.py\n(function () {\n  const HP = (window.HP = window.HP || {});\n  HP.TEX_CASAS = {\n" + "".join("    %s: '%s',\n" % (k, v) for k, v in S.items()) + "  };\n})();\n")
print("X total", os.path.getsize(sal) // 1024, "KB")
