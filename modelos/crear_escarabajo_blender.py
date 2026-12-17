# Mariquita (escarabajo) low-poly para Huellas Perdidas, con 6 patas articuladas y antenas.
# Mira hacia +X (adelante en el juego), Z arriba. Piezas con nombre para animar en el juego:
#   pata_0..pata_5 (pivote en la cadera; 0-2 lado izquierdo z+, 3-5 derecho), antena_0/1, elitro_izq/der
# Uso: blender -b --factory-startup -P crear_escarabajo_blender.py -- <salida.glb> [<vista.png>]
import bpy, bmesh, sys, math, os
from mathutils import Vector
args = sys.argv[sys.argv.index("--") + 1:]
sal = args[0]; vista = args[1] if len(args) > 1 else None
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
def mat(n, c, r=0.5, m=0.0):
    x = bpy.data.materials.new(n); x.use_nodes = True
    b = next(nd for nd in x.node_tree.nodes if nd.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = m
    return x
ROJO = mat("caparazon", (0.72, 0.03, 0.02), 0.28); NEGRO = mat("negro", (0.012, 0.012, 0.014), 0.45)
BLANCO = mat("blanco", (0.9, 0.88, 0.82), 0.5); OJO = mat("ojo", (0.02, 0.02, 0.02), 0.15)
def esfera(n, pos, esc, m, seg=16, anillos=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=anillos, location=pos)
    o = bpy.context.object; o.name = n; o.scale = esc; o.data.materials.append(m)
    bpy.ops.object.transform_apply(scale=True); bpy.ops.object.shade_smooth(); return o
def cilindro(n, a, b, r, m):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object; o.name = n; o.data.materials.append(m)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    bpy.ops.object.transform_apply(rotation=True); bpy.ops.object.shade_smooth(); return o
raiz = bpy.data.objects.new("escarabajo", None); bpy.context.scene.collection.objects.link(raiz)
cuerpo = bpy.data.objects.new("cuerpo", None); bpy.context.scene.collection.objects.link(cuerpo); cuerpo.parent = raiz
# vientre negro y élitros (dos medias cúpulas rojas)
v = esfera("vientre", (-0.02, 0, 0.17), (0.3, 0.24, 0.1), NEGRO); v.parent = cuerpo
for lado, s in (("izq", 1), ("der", -1)):
    e = esfera("elitro_" + lado, (-0.03, 0, 0.19), (0.33, 0.27, 0.2), ROJO, 20, 12)
    bm = bmesh.new(); bm.from_mesh(e.data)
    borrar = [vv for vv in bm.verts if vv.co.z < 0.165 - 0.19 or (vv.co.y * s) < -0.005]
    bmesh.ops.delete(bm, geom=borrar, context='VERTS'); bm.to_mesh(e.data); bm.free()
    e.parent = cuerpo
    for (x, y, r) in ((0.08, 0.12, 0.045), (-0.1, 0.15, 0.05), (-0.04, 0.06, 0.04), (-0.2, 0.08, 0.035)):
        p = esfera(f"mancha_{lado}_{x}", (x, y * s, 0.0), (r, r, r * 0.35), NEGRO, 10, 6)
        # se apoya sobre la superficie del élitro
        z = 0.19 + 0.2 * math.sqrt(max(0.0, 1 - (x / 0.33) ** 2 - (y / 0.27) ** 2)) - 0.004
        p.location.z = z; p.parent = e
# tórax negro con manchas blancas, cabeza, ojos
t = esfera("torax", (0.25, 0, 0.18), (0.11, 0.17, 0.09), NEGRO); t.parent = cuerpo
for s in (1, -1):
    w = esfera(f"blanco_{s}", (0.27, 0.1 * s, 0.235), (0.045, 0.035, 0.02), BLANCO, 10, 6); w.parent = cuerpo
cab = esfera("cabeza", (0.35, 0, 0.15), (0.075, 0.1, 0.065), NEGRO); cab.parent = cuerpo
for s in (1, -1):
    o = esfera(f"ojo_{s}", (0.4, 0.065 * s, 0.17), (0.022, 0.022, 0.022), BLANCO, 8, 6); o.parent = cuerpo
for i, s in enumerate((1, -1)):
    piv = bpy.data.objects.new(f"antena_{i}", None); bpy.context.scene.collection.objects.link(piv)
    piv.location = (0.4, 0.04 * s, 0.19); piv.parent = cuerpo
    a = cilindro(f"antena_{i}_m", (0, 0, 0), (0.08, 0.06 * s, 0.06), 0.006, NEGRO); a.parent = piv
    k = esfera(f"antena_{i}_p", (0.08, 0.06 * s, 0.06), (0.013, 0.013, 0.013), NEGRO, 8, 6); k.parent = piv
# 6 patas: pivote en la cadera; muslo hacia afuera y abajo, tibia hasta el suelo
for i, x in enumerate((0.2, 0.04, -0.12)):
    for lado, s in ((0, 1), (1, -1)):
        n = i + 3 * lado
        piv = bpy.data.objects.new(f"pata_{n}", None); bpy.context.scene.collection.objects.link(piv)
        piv.location = (x, 0.12 * s, 0.13); piv.parent = cuerpo
        rodilla = (0.03 * (1 if i == 0 else -1 if i == 2 else 0), 0.13 * s, 0.03)
        pie = (0.07 * (1 if i == 0 else -1 if i == 2 else 0) + (0.02 if i == 0 else 0), 0.2 * s, -0.13)
        m1 = cilindro(f"pata_{n}_muslo", (0, 0, 0), rodilla, 0.014, NEGRO); m1.parent = piv
        m2 = cilindro(f"pata_{n}_tibia", rodilla, pie, 0.01, NEGRO); m2.parent = piv
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
if vista:
    esc = bpy.context.scene
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); esc.collection.objects.link(cam)
    cam.location = (0.9, -1.1, 0.75); cam.rotation_euler = (math.radians(62), 0, math.radians(40)); esc.camera = cam
    luz = bpy.data.objects.new("sol", bpy.data.lights.new("sol", 'SUN')); esc.collection.objects.link(luz); luz.rotation_euler = (0.6, 0.3, 0.8); luz.data.energy = 3
    esc.world = bpy.data.worlds.new("m"); esc.world.color = (0.8, 0.8, 0.8)
    try: esc.render.engine = 'BLENDER_EEVEE_NEXT'
    except TypeError:
        try: esc.render.engine = 'BLENDER_EEVEE'
        except TypeError: pass
    esc.render.resolution_x = 700; esc.render.resolution_y = 500; esc.render.filepath = vista
    esc.view_settings.view_transform = "Standard"
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam); bpy.data.objects.remove(luz)
bpy.ops.export_scene.gltf(filepath=sal, export_format='GLB', export_cameras=False, export_lights=False, export_yup=True)
print("ESCARABAJO_OK", os.path.getsize(sal) // 1024, "KB", "triangulos", tris)
