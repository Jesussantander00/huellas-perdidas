# Limpia el Granjero de Quaternius (CC0) para usarlo como perrero: deja solo las animaciones útiles.
# Uso: blender -b --factory-startup -P preparar_granjero_blender.py -- <entrada.glb> <salida.glb>
import bpy, sys, os
ent, sal = sys.argv[sys.argv.index("--") + 1:][:2]
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.import_scene.gltf(filepath=ent)
UTILES = {"Idle", "Walk", "Run", "Sword_Slash", "Idle_Sword", "HitRecieve", "Death"}
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
if arm.animation_data:
    for t in list(arm.animation_data.nla_tracks):
        arm.animation_data.nla_tracks.remove(t)
    arm.animation_data.action = None
vistas = set()
for a in sorted(bpy.data.actions, key=lambda x: ("|" not in x.name, x.name)):
    corto = a.name.split("|")[-1]
    if corto not in UTILES or corto in vistas:
        bpy.data.actions.remove(a); continue
    vistas.add(corto)
    tr = arm.animation_data_create().nla_tracks.new(); tr.name = corto
    tr.strips.new(corto, 0, a)
print("ACCIONES", sorted(vistas))
bpy.ops.export_scene.gltf(filepath=sal, export_format='GLB', export_animation_mode='NLA_TRACKS', export_cameras=False, export_lights=False)
print("GRANJERO_OK", os.path.getsize(sal) // 1024, "KB")
