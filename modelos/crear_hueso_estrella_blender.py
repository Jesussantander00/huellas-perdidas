# Modela el hueso y la estrella secreta de "Huellas Perdidas" (low-poly) y los exporta a .glb
# Uso: blender -b --factory-startup -P crear_hueso_estrella_blender.py -- <carpeta_salida>
import bpy, bmesh, sys, math
from mathutils import Matrix, Vector

SAL = sys.argv[sys.argv.index("--") + 1]

def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(nombre, hexcol, rough=0.8):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    r, g, b = [int(hexcol[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (r, g, b, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = 0.0
    m.diffuse_color = (r, g, b, 1)
    return m

def plano(o, material):
    o.data.materials.clear(); o.data.materials.append(material)
    for p in o.data.polygons: p.use_smooth = False
    return o

def unir(objs, nombre):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = nombre
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o

def exportar(ruta):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=ruta, export_format="GLB", use_selection=True, export_apply=True,
                              export_animations=False, export_cameras=False, export_lights=False)

def vista(ruta, objetivo, desde):
    esc = bpy.context.scene
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    esc.collection.objects.link(cam)
    cam.location = desde
    cam.rotation_euler = (Vector(objetivo) - cam.location).to_track_quat("-Z", "Y").to_euler()
    esc.camera = cam
    esc.render.engine = "BLENDER_WORKBENCH"
    esc.display.shading.light = "STUDIO"
    esc.display.shading.color_type = "MATERIAL"
    esc.render.resolution_x = 600; esc.render.resolution_y = 450
    esc.render.filepath = ruta
    bpy.ops.render.render(write_still=True)

# ===================== HUESO =====================
# Mismo tamaño que el hueso viejo: eje de 0.36 a lo largo de X, nudos en los extremos.
limpiar()
hueso_m = mat("hueso", "f0e4c4", 0.85)
piezas = []
for lado in (1, -1):
    # medio eje: más grueso cerca del nudo, más fino en el centro
    bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=0.052, radius2=0.04, depth=0.19,
                                    location=(0.095 * lado, 0, 0), rotation=(0, -math.pi / 2 * lado, 0))
    piezas.append(plano(bpy.context.object, hueso_m))
    for sy in (1, -1):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.078, location=(0.2 * lado, 0, 0.048 * sy))
        o = bpy.context.object
        o.scale = (1.0, 0.85, 1.0)
        piezas.append(plano(o, hueso_m))
hueso = unir(piezas, "hueso")
exportar(SAL + "/hueso.glb")
vista(SAL + "/hueso_preview.png", (0, 0, 0), (0.25, -0.75, 0.3))

# ===================== ESTRELLA =====================
# Estrella de 5 puntas "tallada" como una gema: borde plano y una punta al frente y atrás.
# Se arma en el plano XZ de Blender (en el juego queda mirando a la cámara).
limpiar()
oro = mat("estrella", "ffd23f", 0.35)
R, r, prof = 0.46, 0.2, 0.13
me = bpy.data.meshes.new("estrella")
bm = bmesh.new()
borde = []
for i in range(10):
    ang = math.pi / 2 + i * math.pi / 5
    rad = R if i % 2 == 0 else r
    borde.append(bm.verts.new((math.cos(ang) * rad, 0, math.sin(ang) * rad)))
frente = bm.verts.new((0, -prof, 0))
atras = bm.verts.new((0, prof, 0))
for i in range(10):
    a, b = borde[i], borde[(i + 1) % 10]
    bm.faces.new((a, b, frente))
    bm.faces.new((b, a, atras))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(me); bm.free()
est = bpy.data.objects.new("estrella", me)
bpy.context.scene.collection.objects.link(est)
plano(est, oro)
exportar(SAL + "/estrella.glb")
vista(SAL + "/estrella_preview.png", (0, 0, 0), (0.6, -1.6, 0.35))
print("MODELOS_OK")
