# Modela un perrito low-poly para "Huellas Perdidas" y lo exporta a .glb
# Uso: blender -b -P crear_perro.py -- <salida.glb> <preview.png>
import bpy, sys, math
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index("--") + 1:]
SALIDA, PREVIEW = args[0], args[1]

bpy.ops.wm.read_factory_settings(use_empty=True)
esc = bpy.context.scene

def mat(nombre, hexcol, rough=0.8):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    r, g, b = [int(hexcol[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    # Guardamos el color "tal cual" (el juego trabaja en espacio lineal y lo usa directo)
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (r, g, b, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = 0.0
    m.diffuse_color = (r, g, b, 1)
    return m

M = {
    "pelaje": mat("pelaje", "d9a35e"),
    "oscuro": mat("oscuro", "8a5a2b"),
    "crema": mat("crema", "f3dcb2"),
    "negro": mat("negro", "1a1414", 0.4),
    "blanco": mat("blanco", "ffffff", 0.3),
    "lengua": mat("lengua", "ff7a8a", 0.5),
    "collar": mat("collar", "d62828", 0.6),
    "placa": mat("placa", "f2c230", 0.35),
}

def fin(obj, material, nombre):
    obj.name = nombre
    obj.data.materials.clear()
    obj.data.materials.append(material)
    for p in obj.data.polygons:
        p.use_smooth = False  # estética low-poly: caras planas
    return obj

def esfera(nombre, loc, escala, material, seg=8, anillos=6, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=anillos, radius=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = escala
    return fin(o, material, nombre)

def ico(nombre, loc, escala, material, sub=1, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = escala
    return fin(o, material, nombre)

def cono(nombre, r1, r2, largo, material, verts=6):
    """Cono con el ORIGEN en su base, apuntando hacia +Z local."""
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=largo)
    o = bpy.context.object
    o.data.transform(Matrix.Translation((0, 0, largo / 2)))
    return fin(o, material, nombre)

# ---------- Cuerpo (todo lo que no se anima) ----------
piezas = []
piezas.append(esfera("torso", (0, 0, 0), (0.40, 0.19, 0.19), M["pelaje"], 10, 7))
piezas.append(esfera("pecho", (0.20, 0, 0.04), (0.21, 0.18, 0.21), M["pelaje"], 8, 6))
piezas.append(esfera("panza", (0.02, 0, -0.07), (0.30, 0.15, 0.12), M["crema"], 8, 6))
piezas.append(esfera("mancha", (-0.08, 0, 0.09), (0.20, 0.17, 0.11), M["oscuro"], 8, 5))
piezas.append(ico("cabeza", (0.44, 0, 0.22), (0.19, 0.17, 0.17), M["pelaje"], 1))

# Hocico: cilindro corto hacia +X
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.075, depth=0.17, location=(0.60, 0, 0.17), rotation=(0, math.pi / 2, 0))
piezas.append(fin(bpy.context.object, M["crema"], "hocico"))
piezas.append(ico("nariz", (0.69, 0, 0.20), (0.035, 0.045, 0.03), M["negro"], 1))
piezas.append(esfera("lengua", (0.64, 0, 0.095), (0.05, 0.035, 0.012), M["lengua"], 6, 4))

for lado in (1, -1):
    piezas.append(ico(f"ojo_{lado}", (0.585, 0.085 * lado, 0.265), (0.032, 0.032, 0.036), M["negro"], 1))
    piezas.append(ico(f"brillo_ojo_{lado}", (0.61, 0.083 * lado, 0.28), (0.01, 0.01, 0.01), M["blanco"], 1))
    piezas.append(esfera(f"ceja_{lado}", (0.55, 0.075 * lado, 0.32), (0.045, 0.025, 0.012), M["oscuro"], 6, 4))
    # Orejas caídas
    o = cono(f"oreja_{lado}", 0.075, 0.03, 0.2, M["oscuro"], 5)
    o.location = (0.40, 0.15 * lado, 0.35)
    o.rotation_euler = (math.radians(-125) * lado, math.radians(-10), 0)
    o.scale = (1, 0.5, 1)
    piezas.append(o)

# Collar con placa
bpy.ops.mesh.primitive_torus_add(major_segments=14, minor_segments=5, major_radius=0.135, minor_radius=0.022,
                                 location=(0.31, 0, 0.13), rotation=(0, math.pi / 2 - 0.45, 0))
piezas.append(fin(bpy.context.object, M["collar"], "collar"))
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.04, depth=0.015, location=(0.37, 0, 0.0), rotation=(0, math.pi / 2 - 0.45, 0))
piezas.append(fin(bpy.context.object, M["placa"], "placa"))

for p in piezas:
    p.select_set(True)
bpy.context.view_layer.objects.active = piezas[0]
bpy.ops.object.select_all(action="DESELECT")
for p in piezas:
    p.select_set(True)
bpy.ops.object.join()
cuerpo = bpy.context.object
cuerpo.name = "perro_cuerpo"
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

# ---------- Patas (origen en la cadera, para poder balancearlas) ----------
def pata(nombre, x, y):
    bpy.ops.mesh.primitive_cylinder_add(vertices=7, radius=0.055, depth=0.25)
    o = bpy.context.object
    o.data.transform(Matrix.Translation((0, 0, -0.125)))  # cuelga hacia abajo desde el origen
    fin(o, M["pelaje"], nombre)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=7, ring_count=4, radius=1)
    pie = bpy.context.object
    pie.scale = (0.075, 0.062, 0.042)
    pie.location = (0.02, 0, -0.26)
    fin(pie, M["crema"], nombre + "_pie")
    bpy.ops.object.select_all(action="DESELECT")
    pie.select_set(True); o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = nombre
    o.location = (x, y, -0.12)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return o

pata("pata_del_izq", 0.24, 0.10)
pata("pata_del_der", 0.24, -0.10)
pata("pata_tra_izq", -0.24, 0.10)
pata("pata_tra_der", -0.24, -0.10)

# ---------- Cola (origen en la base, para menearla) ----------
cola = cono("cola", 0.045, 0.015, 0.30, M["pelaje"], 6)
cola.location = (-0.36, 0, 0.08)
cola.rotation_euler = (0, math.radians(-40), 0)  # hacia arriba y atrás
punta = ico("punta_cola", (0, 0, 0.30), (0.03, 0.03, 0.04), M["crema"], 1)
punta.parent = cola
bpy.ops.object.select_all(action="DESELECT")
punta.select_set(True); cola.select_set(True)
bpy.context.view_layer.objects.active = cola
bpy.ops.object.join()
cola = bpy.context.object
cola.name = "cola"

# ---------- Exportar ----------
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=SALIDA, export_format="GLB", use_selection=True,
                          export_apply=True, export_animations=False, export_cameras=False,
                          export_lights=False, export_normals=True, export_materials="EXPORT")

# ---------- Vista previa ----------
cam_data = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_data)
esc.collection.objects.link(cam)
cam.location = (1.0, -1.9, 0.75)
direccion = Vector((0.1, 0, 0.02)) - cam.location
cam.rotation_euler = direccion.to_track_quat("-Z", "Y").to_euler()
cam_data.lens = 45
esc.camera = cam
sol = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN"))
sol.data.energy = 3.5
sol.rotation_euler = (math.radians(50), math.radians(10), math.radians(30))
esc.collection.objects.link(sol)
mundo = bpy.data.worlds.new("w"); esc.world = mundo
mundo.use_nodes = True
mundo.node_tree.nodes["Background"].inputs["Color"].default_value = (0.55, 0.75, 0.95, 1)
mundo.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.8
esc.render.engine = "BLENDER_WORKBENCH"
esc.display.shading.light = "STUDIO"
esc.display.shading.color_type = "MATERIAL"
esc.display.shading.show_shadows = True
esc.render.resolution_x = 900
esc.render.resolution_y = 650
esc.render.filepath = PREVIEW
bpy.ops.render.render(write_still=True)
cam.location = (2.2, -0.9, 0.45)
cam.rotation_euler = (Vector((0.1, 0, 0.1)) - cam.location).to_track_quat("-Z", "Y").to_euler()
esc.render.filepath = PREVIEW.replace(".png", "_frente.png")
bpy.ops.render.render(write_still=True)
print("PERRO_OK", SALIDA)
