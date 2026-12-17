# Limpia el Shiba Inu de Quaternius (CC0) para el juego: deja solo las animaciones útiles y lo exporta como GLB.
# Uso: blender -b --factory-startup -P preparar_shiba_blender.py -- <entrada.glb> <salida.glb>
import bpy, sys
ent, sal = sys.argv[sys.argv.index("--") + 1:][:2]
for o in list(bpy.data.objects):  # escena vacía (sin el cubo, cámara y luz de inicio)
    bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.import_scene.gltf(filepath=ent)
for o in list(bpy.data.objects):  # sobra una esfera suelta del archivo original
    if o.type == 'MESH' and o.parent is None:
        bpy.data.objects.remove(o, do_unlink=True)
UTILES = {"Idle", "Idle_2", "Idle_2_HeadLow", "Walk", "Gallop", "Gallop_Jump", "Jump_ToIdle", "Eating"}
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
if arm.animation_data:
    for t in list(arm.animation_data.nla_tracks):
        arm.animation_data.nla_tracks.remove(t)
    arm.animation_data.action = None
vistas = set()
for a in sorted(bpy.data.actions, key=lambda x: ("|" not in x.name, x.name)):  # el original trae cada animación dos veces
    corto = a.name.split("|")[-1]
    if corto not in UTILES or corto in vistas:
        bpy.data.actions.remove(a); continue
    vistas.add(corto); a.name = corto
    tr = arm.animation_data_create().nla_tracks.new(); tr.name = corto
    tr.strips.new(corto, 0, a)
print("ACCIONES", sorted(a.name for a in bpy.data.actions))
bpy.ops.export_scene.gltf(filepath=sal, export_format='GLB', export_animation_mode='NLA_TRACKS', export_apply=False,
                          export_cameras=False, export_lights=False, export_yup=True)
import os; print("SHIBA_OK", os.path.getsize(sal) // 1024, "KB")
