# Junta modelos del Stylized Nature MegaKit de Quaternius (CC0) en un solo GLB liviano para el juego.
# - comparte las texturas repetidas, las achica a 256 px y quita los mapas de relieve de la corteza
# - simplifica los árboles con muchos triángulos
# Uso: blender -b --factory-startup -P armar_naturaleza_blender.py -- <carpeta_glb> <salida.glb>
import bpy, sys, os
carpeta, sal = sys.argv[sys.argv.index("--") + 1:][:2]
ELEGIDOS = ["Tree_1", "Tree_2", "Tree_3", "Tree_5", "Pine_1", "Pine_2", "Pine_3", "Dead_1", "Dead_2",
            "Twisted_1", "Bush", "BushFlowers", "Fern", "PlantBig_1", "Plant_1", "FlowerGroup_1", "FlowerGroup_2",
            "Mushroom", "RockMedium_1", "RockMedium_2", "RockMedium_3", "Clover_1", "TallGrass", "GrassWispy_1"]
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
for nombre in ELEGIDOS:
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(carpeta, nombre + ".glb"))
    nuevos = [o for o in bpy.data.objects if o not in antes]
    raiz = bpy.data.objects.new(nombre, None); bpy.context.scene.collection.objects.link(raiz)
    for o in nuevos:
        if o.parent is None: o.parent = raiz
    for o in nuevos:
        if o.type != 'MESH': continue
        tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if tris > 3000:  # árboles pesados: a ~55 %
            m = o.modifiers.new("simplificar", 'DECIMATE'); m.ratio = max(0.35, 1800 / tris)
            bpy.context.view_layer.objects.active = o
            with bpy.context.temp_override(object=o, active_object=o):
                bpy.ops.object.modifier_apply(modifier=m.name)
# texturas: una sola copia por nombre, sin mapas de relieve, a 256 px
por_nombre = {}
for img in list(bpy.data.images):
    base = img.name.split(".")[0]
    if base in por_nombre and img is not por_nombre[base]:
        img.user_remap(por_nombre[base]); bpy.data.images.remove(img); continue
    por_nombre[base] = img
for mat in bpy.data.materials:
    if not mat.use_nodes: continue
    for n in list(mat.node_tree.nodes):
        if n.type == 'NORMAL_MAP':
            for l in list(n.outputs[0].links): mat.node_tree.links.remove(l)
for img in bpy.data.images:
    if img.type != 'IMAGE': continue
    lado = 512 if any(k in img.name for k in ("Leaves", "Leaf", "Flowers", "Grass")) else 256  # las hojas necesitan más detalle
    if img.size[0] > lado:
        img.pixels[0]  # carga los píxeles antes de achicar
        img.scale(lado, lado)
        img.pack()
tris_total = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
print("IMAGENES", [(i.name, i.size[:]) for i in bpy.data.images if i.type == 'IMAGE'])
bpy.ops.export_scene.gltf(filepath=sal, export_format='GLB', export_cameras=False, export_lights=False, export_image_format='AUTO')
print("NATURALEZA_OK", os.path.getsize(sal) // 1024, "KB", "triangulos", tris_total)
