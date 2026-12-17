# Achica un HDRI de Poly Haven a 256x128 (sobra para iluminar) y lo guarda en formato Radiance .hdr.
# Uso: blender -b --factory-startup -P achicar_hdri_blender.py -- <entrada.hdr> <salida.hdr>
import bpy, sys, os
ent, sal = sys.argv[sys.argv.index("--") + 1:][:2]
img = bpy.data.images.load(ent)
img.scale(256, 128)
esc = bpy.context.scene
esc.render.image_settings.file_format = "HDR"
esc.view_settings.view_transform = "Standard"; esc.view_settings.look = "None"
img.filepath_raw = sal; img.file_format = "HDR"; img.save()
print("HDRI_OK", os.path.getsize(sal) // 1024, "KB")
