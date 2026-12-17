# Modela la avispa y el jefe (Gran Jabalí) de "Huellas Perdidas", con más detalle y realismo,
# y los exporta a .glb.  Uso: blender -b --factory-startup -P crear_avispa_jabali_blender.py -- <carpeta_salida>
import bpy, bmesh, sys, math, random
from mathutils import Matrix, Vector, Euler

SAL = sys.argv[sys.argv.index("--") + 1]
random.seed(7)

def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(nombre, hexcol, rough=0.8, metal=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    r, g, b = [int(hexcol[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (r, g, b, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    m.diffuse_color = (r, g, b, 1)
    return m

def poner(o, material, suave=True, nombre=None):
    o.data.materials.clear(); o.data.materials.append(material)
    for p in o.data.polygons: p.use_smooth = suave
    if nombre: o.name = nombre
    return o

def esfera(loc, esc, material, seg=16, an=10, rot=(0, 0, 0), suave=True):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=an, radius=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = esc
    return poner(o, material, suave)

def cono(loc, r1, r2, largo, material, rot=(0, 0, 0), verts=10, suave=True, base_en_origen=False):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=largo, location=loc, rotation=rot)
    o = bpy.context.object
    if base_en_origen:
        o.data.transform(Matrix.Translation((0, 0, largo / 2)))
    return poner(o, material, suave)

def ruido(o, fuerza):
    """Pequeñas irregularidades para que no se vea 'de plástico'."""
    for v in o.data.vertices:
        v.co += v.normal * random.uniform(-fuerza, fuerza)

def unir(objs, nombre, aplicar_loc=True):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object; o.name = nombre
    bpy.ops.object.transform_apply(location=aplicar_loc, rotation=True, scale=True)
    return o

def exportar(ruta):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=ruta, export_format="GLB", use_selection=True, export_apply=True,
                              export_animations=False, export_cameras=False, export_lights=False)

def vista(ruta, objetivo, desde, lente=50):
    esc = bpy.context.scene
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    esc.collection.objects.link(cam)
    cam.location = desde; cam.data.lens = lente
    cam.rotation_euler = (Vector(objetivo) - cam.location).to_track_quat("-Z", "Y").to_euler()
    esc.camera = cam
    esc.render.engine = "BLENDER_WORKBENCH"
    esc.display.shading.light = "STUDIO"
    esc.display.shading.color_type = "MATERIAL"
    esc.display.shading.show_shadows = True
    esc.display.shading.show_cavity = True
    esc.render.resolution_x = 800; esc.render.resolution_y = 560
    esc.render.filepath = ruta
    bpy.ops.render.render(write_still=True)

# =====================================================================
# AVISPA  (mira hacia +X; ~0.85 de largo)
# =====================================================================
limpiar()
amarillo = mat("amarillo", "f5b800", 0.45)
negro = mat("negro", "17140f", 0.3)
patas_m = mat("patas", "c98a12", 0.5)
ojo_m = mat("ojo_avispa", "0d0b08", 0.15)
ala_m = mat("ala", "eaf6ff", 0.1)

partes = []
partes.append(esfera((0.08, 0, 0.0), (0.12, 0.1, 0.1), negro, 16, 10))               # tórax
partes.append(esfera((0.12, 0, 0.07), (0.05, 0.06, 0.02), amarillo, 10, 6))           # mancha del tórax
partes.append(esfera((-0.045, 0, -0.01), (0.04, 0.035, 0.035), negro, 10, 6))         # cintura
# Abdomen con rayas: se pintan bandas negras según la posición de cada cara
bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=16, radius=1, location=(-0.25, 0, -0.035), rotation=(0, math.pi / 2, 0))
abd = bpy.context.object
abd.data.materials.append(amarillo); abd.data.materials.append(negro)
for p in abd.data.polygons:
    p.use_smooth = True
    z = p.center.z  # a lo largo del abdomen (antes de rotarlo), de -1 a 1
    banda = (z + 1) * 2.6
    p.material_index = 1 if (banda % 1) < 0.38 and z > -0.85 else 0
abd.scale = (0.14, 0.135, 0.22)
abd.rotation_euler = (0, math.pi / 2 + 0.2, 0)
partes.append(abd)
partes.append(cono((-0.47, 0, -0.08), 0.022, 0.0, 0.1, negro, rot=(0, -math.pi / 2 + 0.2, 0), verts=8))  # aguijón
partes.append(esfera((0.22, 0, 0.015), (0.075, 0.09, 0.085), amarillo, 14, 10))      # cabeza
partes.append(esfera((0.2, 0, 0.07), (0.06, 0.07, 0.035), negro, 10, 6))              # frente oscura
for s in (1, -1):
    partes.append(esfera((0.245, 0.06 * s, 0.025), (0.035, 0.03, 0.06), ojo_m, 12, 8))  # ojos compuestos
    # antenas en dos tramos
    a1 = cono((0.27, 0.03 * s, 0.07), 0.009, 0.007, 0.1, negro, rot=(-0.5 * s, 0.7, 0), verts=6, base_en_origen=True)
    a2 = cono((0.32, 0.075 * s, 0.135), 0.007, 0.004, 0.09, negro, rot=(-0.6 * s, 1.5, 0), verts=6, base_en_origen=True)
    partes += [a1, a2]
    # mandíbula
    partes.append(cono((0.29, 0.02 * s, -0.04), 0.012, 0.0, 0.05, negro, rot=(0, 2.2, 0.4 * s), verts=6))
    # 3 pares de patas (muslo + pata)
    for k, x in enumerate((0.13, 0.07, 0.01)):
        incl = (k - 1) * 0.35
        m1 = cono((x, 0.06 * s, -0.06), 0.014, 0.011, 0.12, patas_m, rot=(2.3 * s, incl, 0), verts=6, base_en_origen=True)
        fin1 = Vector((x, 0.06 * s, -0.06)) + (Euler((2.3 * s, incl, 0)).to_matrix() @ Vector((0, 0, 0.12)))
        m2 = cono(tuple(fin1), 0.011, 0.006, 0.13, patas_m, rot=(math.pi - 0.25 * s, incl * 1.6, 0), verts=6, base_en_origen=True)
        partes += [m1, m2]
cuerpo = unir(partes, "avispa_cuerpo")

def ala(nombre, s):
    """Ala con el ORIGEN en la raíz (para batirla girando en X). Casi horizontal, inclinada hacia arriba."""
    me = bpy.data.meshes.new(nombre); bm = bmesh.new()
    centro = bm.verts.new((0, 0, 0)); borde = []
    for i in range(18):
        t = i / 18 * 2 * math.pi
        x = -0.15 + math.cos(t) * 0.16
        y = (0.055 + math.sin(t) * 0.055) * s
        borde.append(bm.verts.new((x, y, 0)))
    for i in range(18):
        bm.faces.new((centro, borde[i], borde[(i + 1) % 18]) if s > 0 else (centro, borde[(i + 1) % 18], borde[i]))
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(ala_m)
    o.data.transform(Matrix.Rotation(-0.25 * s, 4, "Z"))   # barrida hacia atrás
    o.data.transform(Matrix.Rotation(-0.45 * s, 4, "X"))   # levantada
    o.location = (0.1, 0.045 * s, 0.085)
    # segunda ala (trasera, más chica) pegada a la misma raíz
    return o

ala("ala_izq", 1); ala("ala_der", -1)
exportar(SAL + "/avispa.glb")
vista(SAL + "/avispa_preview.png", (-0.08, 0, -0.03), (0.7, -1.6, 0.6), 50)

# =====================================================================
# JEFE: GRAN JABALÍ  (mira hacia +X; patas en z=0; ~2.9 de largo)
# =====================================================================
limpiar()
pelaje = mat("pelaje", "4a3526", 0.95)
oscuro = mat("oscuro", "241810", 0.95)
claro = mat("claro", "6e5442", 0.95)
hocico_m = mat("hocico", "8c6a5c", 0.6)
colmillo = mat("colmillo", "efe4c8", 0.35)
pezuna = mat("pezuna", "15100c", 0.4)
ojo = mat("ojo", "ff3b2f", 0.3)

c = []
torso = esfera((-0.1, 0, 0.98), (1.05, 0.52, 0.5), pelaje, 24, 16); ruido(torso, 0.035); c.append(torso)
hombros = esfera((0.5, 0, 1.08), (0.68, 0.58, 0.62), pelaje, 22, 14); ruido(hombros, 0.035); c.append(hombros)
panza = esfera((0.0, 0, 0.72), (0.85, 0.42, 0.25), claro, 18, 10); c.append(panza)
cabeza = esfera((1.2, 0, 0.88), (0.55, 0.38, 0.42), pelaje, 20, 14, rot=(0, 0.38, 0)); ruido(cabeza, 0.02); c.append(cabeza)
c.append(cono((1.62, 0, 0.66), 0.24, 0.18, 0.5, oscuro, rot=(0, math.pi / 2 + 0.38, 0), verts=16))   # hocico
c.append(cono((1.86, 0, 0.56), 0.185, 0.185, 0.06, hocico_m, rot=(0, math.pi / 2 + 0.38, 0), verts=16))  # disco de la nariz
for s in (1, -1):
    c.append(esfera((1.9, 0.07 * s, 0.57), (0.02, 0.035, 0.05), pezuna, 8, 6))           # fosas nasales
    # colmillos curvos (tres tramos)
    p0 = Vector((1.72, 0.17 * s, 0.5)); d = Vector((0.15, 0.1 * s, 0.3)).normalized(); r = 0.05
    for k in range(3):
        largo = 0.13
        rot = d.to_track_quat("Z", "Y").to_euler()
        c.append(cono(tuple(p0), r, r * 0.7, largo, colmillo, rot=tuple(rot), verts=8, base_en_origen=True))
        p0 = p0 + d * largo * 0.95; r *= 0.7
        d = (d + Vector((-0.25, 0.08 * s, 0.1))).normalized()
    c.append(esfera((1.46, 0.24 * s, 1.03), (0.07, 0.045, 0.06), ojo, 10, 8))            # ojos rojos
    c.append(esfera((1.43, 0.22 * s, 1.07), (0.08, 0.05, 0.02), oscuro, 10, 6))          # ceño
    oreja = cono((1.02, 0.25 * s, 1.18), 0.13, 0.0, 0.32, oscuro, rot=(-0.55 * s, -0.35, 0), verts=8)
    oreja.scale = (1, 0.45, 1); c.append(oreja)
# Crin de cerdas a lo largo del lomo
for i in range(30):
    x = -0.85 + i * 0.065
    # altura real del lomo en ese punto (el más alto entre torso y hombros), un poco hundida
    sup = lambda cx, rx, cz, rz: cz + rz * math.sqrt(max(0.0, 1 - ((x - cx) / rx) ** 2))
    alto = max(sup(-0.1, 1.05, 0.98, 0.5), sup(0.5, 0.68, 1.08, 0.62)) - 0.05
    c.append(cono((x, random.uniform(-0.06, 0.06), alto), 0.035, 0.0, random.uniform(0.12, 0.2), oscuro,
                  rot=(random.uniform(-0.15, 0.15), -0.55, 0), verts=6, suave=False, base_en_origen=True))
# Cola fina con mechón
c.append(cono((-1.1, 0, 1.08), 0.03, 0.02, 0.35, oscuro, rot=(0, -2.5, 0), verts=6, base_en_origen=True))
c.append(cono((-1.31, 0, 0.8), 0.07, 0.0, 0.16, oscuro, rot=(0, -2.7, 0), verts=6, suave=False, base_en_origen=True))
cuerpo = unir(c, "jabali_cuerpo")

def pata(nombre, x, y, delantera):
    largo = 0.9  # la cadera queda dentro del cuerpo, así la pata no se ve "suelta"
    o = cono((0, 0, 0), 0.15 if delantera else 0.17, 0.065, largo, pelaje, verts=10)
    o.data.transform(Matrix.Translation((0, 0, -largo / 2)) @ Matrix.Rotation(math.pi, 4, "X"))  # cuelga desde la cadera
    rod = esfera((0, 0, -0.58), (0.085, 0.08, 0.09), pelaje, 10, 6)
    pez = cono((0.02, 0, -largo + 0.04), 0.075, 0.06, 0.09, pezuna, verts=10)
    o = unir([o, rod, pez], nombre)
    o.location = (x, y, largo)
    return o

pata("pata_0", -0.72, -0.3, False); pata("pata_1", -0.72, 0.3, False)
pata("pata_2", 0.72, -0.3, True); pata("pata_3", 0.72, 0.3, True)
exportar(SAL + "/jabali.glb")
vista(SAL + "/jabali_preview.png", (0.3, 0, 0.8), (2.6, -4.6, 1.8), 50)
print("MODELOS_OK")
