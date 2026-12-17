# Modela árboles, arbustos y rocas realistas para "Huellas Perdidas" y los exporta a un solo .glb
# Cada pieza es un objeto con la base en el origen: roble_1, roble_2, pino_1, pino_2, arbusto_1, arbusto_2, roca_1..3
# Uso: blender -b --factory-startup -P crear_vegetacion_blender.py -- <carpeta_salida>
import bpy, bmesh, sys, math, random
from mathutils import Matrix, Vector, noise

SAL = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(nombre, hexcol, rough=0.9):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    r, g, b = [int(hexcol[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (r, g, b, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = 0.0
    m.diffuse_color = (r, g, b, 1)
    return m

M = {
    "tronco": mat("tronco", "5a3e2a"), "tronco_claro": mat("tronco_claro", "7a5a3e"),
    "hoja1": mat("hoja1", "3f8f3c"), "hoja2": mat("hoja2", "2f7434"), "hoja3": mat("hoja3", "5aa548"),
    "pino1": mat("pino1", "2b5e3a"), "pino2": mat("pino2", "36704a"),
    "roca": mat("roca", "7d7a74"), "roca_osc": mat("roca_osc", "5f5c57"), "musgo": mat("musgo", "5b8a3e"),
}

def poner(o, material, suave=True):
    o.data.materials.clear(); o.data.materials.append(material)
    for p in o.data.polygons: p.use_smooth = suave
    return o

def ruido(o, fuerza, escala=2.5, semilla=0.0):
    """Deforma con ruido suave (como la naturaleza: nada es una esfera perfecta)."""
    for v in o.data.vertices:
        n = noise.noise(v.co * escala + Vector((semilla, semilla * 0.7, semilla * 1.3)))
        v.co += v.normal * n * fuerza

def ico(loc, radio, material, sub=2, esc=(1, 1, 1), fuerza=0.18, semilla=0.0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=radio, location=(0, 0, 0))
    o = bpy.context.object
    ruido(o, radio * fuerza, 2.2 / max(radio, 0.1), semilla)
    o.scale = esc; o.location = loc
    return poner(o, material)

def cil(p0, p1, r0, r1, material, verts=8):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r0, radius2=r1, depth=d.length)
    o = bpy.context.object
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    o.location = (p0 + p1) / 2
    return poner(o, material)

def unir(objs, nombre):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object; o.name = nombre
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o

# ---------------- ROBLE (copa de hojas en racimos) ----------------
def roble(nombre, semilla, alto=1.75, ancho=1.25):
    random.seed(semilla); p = []
    # tronco con raíces (base ensanchada) y algo de curvatura
    p.append(cil((0, 0, 0), (0.05, 0, alto * 0.6), 0.24, 0.15, M["tronco"], 10))
    p.append(cil((0.05, 0, alto * 0.58), (-0.05, 0.02, alto), 0.15, 0.1, M["tronco"], 9))
    for k in range(4):  # raíces
        a = k * math.pi / 2 + random.uniform(-0.3, 0.3)
        p.append(cil((0, 0, 0.18), (math.cos(a) * 0.38, math.sin(a) * 0.38, -0.02), 0.09, 0.03, M["tronco"], 6))
    ramas = []
    for k in range(3):  # ramas principales hacia los racimos
        a = k * 2.1 + random.uniform(-0.3, 0.3)
        fin = Vector((math.cos(a) * ancho * 0.55, math.sin(a) * ancho * 0.3, alto + random.uniform(0.25, 0.6)))
        p.append(cil((0, 0, alto * 0.75), fin, 0.09, 0.04, M["tronco"], 6)); ramas.append(fin)
    # racimos de hojas: grandes y oscuros abajo, claros arriba
    centro = Vector((0, 0, alto + 0.85))
    p.append(ico(centro, ancho * 0.85, M["hoja2"], 2, (1.15, 0.85, 0.82), 0.22, semilla))
    for i, fin in enumerate(ramas):
        p.append(ico(fin + Vector((0, 0, 0.25)), ancho * random.uniform(0.5, 0.62), M["hoja1"], 2, (1, 0.9, 0.85), 0.25, semilla + i))
    for i in range(3):
        a = random.uniform(0, 6.28)
        p.append(ico(centro + Vector((math.cos(a) * 0.45, math.sin(a) * 0.25, 0.55 + random.uniform(0, 0.25))),
                     ancho * random.uniform(0.38, 0.5), M["hoja3"], 2, (1, 0.9, 0.85), 0.25, semilla + 7 + i))
    return unir(p, nombre)

# ---------------- PINO (capas de ramas caídas) ----------------
def pino(nombre, semilla, capas=5, alto=4.6):
    random.seed(semilla); p = []
    p.append(cil((0, 0, 0), (0, 0, alto * 0.75), 0.17, 0.05, M["tronco"], 8))
    for i in range(capas):
        t = i / capas
        radio = 1.3 * (1 - t * 0.78)
        z0 = 1.0 + t * (alto - 1.6)
        h = 1.35 * (1 - t * 0.35)
        bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=radio, radius2=0, depth=h, location=(0, 0, 0))
        o = bpy.context.object
        for v in o.data.vertices:  # borde irregular y caído, como ramas reales
            if v.co.z < 0:
                ang = math.atan2(v.co.y, v.co.x)
                f = 1 + 0.18 * math.sin(ang * 7 + semilla + i) + random.uniform(-0.08, 0.08)
                v.co.x *= f; v.co.y *= f; v.co.z -= random.uniform(0.05, 0.22)
        o.location = (random.uniform(-0.04, 0.04), random.uniform(-0.04, 0.04), z0 + h / 2)
        o.rotation_euler = (0, 0, random.uniform(0, 6.28))
        p.append(poner(o, M["pino1"] if i % 2 == 0 else M["pino2"], suave=False))
    return unir(p, nombre)

# ---------------- ARBUSTO ----------------
def arbusto(nombre, semilla):
    random.seed(semilla); p = []
    n = 5
    for i in range(n):
        r = random.uniform(0.3, 0.48)
        x = (i - (n - 1) / 2) * 0.32 + random.uniform(-0.05, 0.05)
        p.append(ico((x, random.uniform(-0.15, 0.15), r * 0.7), r, [M["hoja1"], M["hoja2"], M["hoja3"]][i % 3], 2, (1, 1, 0.8), 0.3, semilla + i))
    return unir(p, nombre)

# ---------------- ROCA (con musgo en las caras de arriba) ----------------
def roca(nombre, semilla, esc=(1.2, 0.95, 0.7)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.5)
    o = bpy.context.object
    ruido(o, 0.16, 2.6, semilla)
    for v in o.data.vertices:  # caras talladas: aplana algunos lados como roca partida
        if v.co.z < -0.12: v.co.z = -0.12 + (v.co.z + 0.12) * 0.2
        if v.co.x > 0.35: v.co.x = 0.35 + (v.co.x - 0.35) * 0.4
    o.scale = esc
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(M["roca"]); o.data.materials.append(M["musgo"]); o.data.materials.append(M["roca_osc"])
    o.data.update()
    for f in o.data.polygons:
        f.use_smooth = True
        z = f.center.z
        f.material_index = 1 if (f.normal.z > 0.72 and noise.noise(f.center * 4 + Vector((semilla, 0, 0))) > -0.15) else (2 if z < 0.0 else 0)
    # apoyada en el suelo
    zmin = min(v.co.z for v in o.data.vertices)
    o.data.transform(Matrix.Translation((0, 0, -zmin - 0.03)))
    o.name = nombre
    return o

roble("roble_1", 3); roble("roble_2", 11, alto=1.6, ancho=1.4)
pino("pino_1", 5); pino("pino_2", 9, capas=4, alto=4.0)
arbusto("arbusto_1", 21); arbusto("arbusto_2", 33)
roca("roca_1", 1.7); roca("roca_2", 4.2, (1.0, 1.0, 0.9)); roca("roca_3", 8.8, (1.5, 0.8, 0.55))

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=SAL + "/vegetacion.glb", export_format="GLB", use_selection=True, export_apply=True,
                          export_animations=False, export_cameras=False, export_lights=False)

# ---------------- Vista previa: todo en fila ----------------
orden = ["roble_1", "roble_2", "pino_1", "pino_2", "arbusto_1", "arbusto_2", "roca_1", "roca_2", "roca_3"]
xs = [0, 3, 6, 8.8, 11.2, 12.9, 14.4, 15.6, 17.0]
for n, x in zip(orden, xs): bpy.data.objects[n].location.x = x
esc = bpy.context.scene
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); esc.collection.objects.link(cam)
cam.location = (8.5, -17, 4.5); cam.data.lens = 38
cam.rotation_euler = (Vector((8.5, 0, 1.6)) - cam.location).to_track_quat("-Z", "Y").to_euler()
esc.camera = cam
esc.render.engine = "BLENDER_WORKBENCH"
esc.display.shading.light = "STUDIO"; esc.display.shading.color_type = "MATERIAL"
esc.display.shading.show_shadows = True; esc.display.shading.show_cavity = True
esc.render.resolution_x = 1200; esc.render.resolution_y = 520
esc.render.filepath = SAL + "/vegetacion_preview.png"
bpy.ops.render.render(write_still=True)
print("MODELOS_OK")
