# Achica las texturas de Poly Haven para el juego (512 px color, 256 px relieve) y las guarda como JPG.
# Uso: blender -b --factory-startup -P achicar_texturas_blender.py -- <carpeta_originales> <carpeta_salida>
import bpy, sys, os

ORIG, SAL = sys.argv[sys.argv.index("--") + 1:][:2]
os.makedirs(SAL, exist_ok=True)
esc = bpy.context.scene
esc.render.image_settings.file_format = "JPEG"
esc.render.image_settings.quality = 80
# Guardar los colores tal cual (sin el "look" de cine de Blender, que cambiaría los tonos y arruinaría el relieve)
esc.view_settings.view_transform = "Standard"
esc.view_settings.look = "None"
esc.view_settings.exposure = 0.0
esc.view_settings.gamma = 1.0
esc.display_settings.display_device = "sRGB"
for nombre in sorted(os.listdir(ORIG)):
    if not nombre.lower().endswith(".jpg"):
        continue
    img = bpy.data.images.load(os.path.join(ORIG, nombre))
    lado = 256 if "_nor_" in nombre else 512
    img.scale(lado, lado)
    destino = os.path.join(SAL, nombre.replace("_1k", "").replace("_diffuse", "_diff"))
    img.save_render(destino, scene=esc)
    print("ACHICADA", nombre, "->", os.path.basename(destino), os.path.getsize(destino) // 1024, "KB")
print("TEXTURAS_OK")
