# Modela la espada de madera del niño y al "perrero" (enemigo con red) para "Huellas Perdidas".
# El perrero tiene piezas separadas para animarlo: perrero_cuerpo, pierna_izq/der (origen en la cadera),
# brazo_izq/der (origen en el hombro; el derecho lleva la red). Mira hacia +X. Alto ~1.8.
# Uso: blender -b --factory-startup -P crear_perrero_espada_blender.py -- <carpeta_salida>
import bpy, bmesh, sys, math
from mathutils import Matrix, Vector

SAL = sys.argv[sys.argv.index("--") + 1]

def limpiar(): bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(nombre, hexcol, rough=0.8):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    r, g, b = [int(hexcol[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (r, g, b, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = 0.0
    m.diffuse_color = (r, g, b, 1)
    return m

def poner(o, material, suave=True):
    o.data.materials.clear(); o.data.materials.append(material)
    for p in o.data.polygons: p.use_smooth = suave
    return o

def esfera(loc, esc, material, seg=16, an=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=an, radius=1, location=loc)
    o = bpy.context.object; o.scale = esc
    return poner(o, material)

def cil(p0, p1, r0, r1, material, verts=12, suave=True):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r0, radius2=r1, depth=d.length)
    o = bpy.context.object
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); o.location = (p0 + p1) / 2
    return poner(o, material, suave)

def caja(loc, esc, material, rot=(0, 0, 0), bisel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = esc
    if bisel:
        bpy.ops.object.transform_apply(scale=True)
        mod = o.modifiers.new("b", "BEVEL"); mod.width = bisel; mod.segments = 2
        bpy.ops.object.modifier_apply(modifier="b")
    return poner(o, material, suave=bisel > 0)

def unir(objs, nombre, origen=(0, 0, 0)):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object; o.name = nombre
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.data.transform(Matrix.Translation(-Vector(origen)))  # el origen queda en la articulación
    o.location = origen
    return o

def exportar(ruta):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=ruta, export_format="GLB", use_selection=True, export_apply=True,
                              export_animations=False, export_cameras=False, export_lights=False)

def vista(ruta, objetivo, desde, lente=50, w=700, h=700):
    esc = bpy.context.scene
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); esc.collection.objects.link(cam)
    cam.location = desde; cam.data.lens = lente
    cam.rotation_euler = (Vector(objetivo) - cam.location).to_track_quat("-Z", "Y").to_euler()
    esc.camera = cam
    esc.render.engine = "BLENDER_WORKBENCH"
    esc.display.shading.light = "STUDIO"; esc.display.shading.color_type = "MATERIAL"
    esc.display.shading.show_shadows = True; esc.display.shading.show_cavity = True
    esc.render.resolution_x = w; esc.render.resolution_y = h
    esc.render.filepath = ruta
    bpy.ops.render.render(write_still=True)

# =====================================================================
# ESPADA DE MADERA  (empuñadura en el origen, hoja hacia +Z; ~0.78 de largo)
# =====================================================================
limpiar()
madera = mat("madera_hoja", "c89a62", 0.75)
madera_osc = mat("madera_guarda", "7a5232", 0.8)
tela = mat("tela_roja", "c62a2a", 0.95)
p = []
# hoja: tabla afinada con punta
me = bpy.data.meshes.new("hoja"); bm = bmesh.new()
L, A, G = 0.56, 0.045, 0.014
perfil = [(-A, 0.08), (A, 0.08), (A * 0.85, L - 0.06), (0, L + 0.02), (-A * 0.85, L - 0.06)]
fr = [bm.verts.new((x, G, z)) for x, z in perfil]
at = [bm.verts.new((x, -G, z)) for x, z in perfil]
bm.faces.new(fr); bm.faces.new(list(reversed(at)))
for i in range(len(perfil)):
    j = (i + 1) % len(perfil)
    bm.faces.new((fr[i], fr[j], at[j], at[i]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(me); bm.free()
hoja = bpy.data.objects.new("hoja", me); bpy.context.scene.collection.objects.link(hoja); poner(hoja, madera, suave=False)
p.append(hoja)
p.append(caja((0, 0, 0.065), (0.2, 0.05, 0.035), madera_osc, bisel=0.008))   # guarda
p.append(cil((0, 0, -0.13), (0, 0, 0.05), 0.022, 0.024, tela, 10))            # mango con tela
for k in range(4):  # vueltas de la tela
    p.append(cil((0, 0, -0.11 + k * 0.045), (0, 0, -0.095 + k * 0.045), 0.027, 0.027, tela, 10))
p.append(esfera((0, 0, -0.15), (0.035, 0.035, 0.03), madera_osc, 12, 8))     # pomo
unir(p, "espada")
exportar(SAL + "/espada.glb")
vista(SAL + "/espada_preview.png", (0, 0, 0.2), (0.6, -1.1, 0.5), 50, 500, 500)

# =====================================================================
# PERRERO
# =====================================================================
limpiar()
piel = mat("piel", "d9a07a", 0.7)
pelo = mat("pelo", "3a2a1e", 0.9)
chaleco = mat("chaleco", "e06a1a", 0.75)
reflejo = mat("reflejo", "e8eef2", 0.3)
camisa = mat("camisa", "5a6b7a", 0.85)
pantalon = mat("pantalon", "3b4a35", 0.9)
cinturon = mat("cinturon", "2a1d14", 0.6)
bota = mat("bota", "3a2616", 0.7)
gorra = mat("gorra", "2f4a2f", 0.85)
ojo = mat("ojo_perrero", "151210", 0.3)
palo = mat("palo", "8a8f96", 0.4)
aro = mat("aro_red", "c4302b", 0.5)
malla = mat("malla_red", "f2f2ea", 0.8)

c = []
# torso y cadera
c.append(esfera((0, 0, 1.22), (0.17, 0.25, 0.3), chaleco, 20, 14))
c.append(esfera((0.03, 0, 1.12), (0.16, 0.235, 0.2), chaleco, 18, 10))           # barriga
c.append(cil((0, 0, 1.3), (0, 0, 1.335), 0.205, 0.2, reflejo, 20))                  # franja reflectante
c.append(cil((0, 0, 1.1), (0, 0, 1.135), 0.215, 0.215, reflejo, 20))
c.append(cil((0, 0, 0.94), (0, 0, 0.99), 0.2, 0.2, cinturon, 20))                   # cinturón
c.append(caja((0.19, 0, 0.965), (0.03, 0.07, 0.05), aro, bisel=0.005))             # hebilla
c.append(esfera((0, 0, 0.9), (0.16, 0.22, 0.13), pantalon, 16, 10))                 # cadera
c.append(esfera((0.02, 0, 1.47), (0.12, 0.2, 0.08), camisa, 14, 8))                  # cuello de la camisa
# cabeza
c.append(cil((0, 0, 1.47), (0, 0, 1.58), 0.06, 0.06, piel, 12))                      # cuello
c.append(esfera((0.01, 0, 1.67), (0.12, 0.11, 0.135), piel, 20, 14))                # cabeza
c.append(esfera((0.125, 0, 1.655), (0.03, 0.025, 0.035), piel, 10, 8))              # nariz
for s in (1, -1):
    c.append(esfera((0.0, 0.11 * s, 1.67), (0.025, 0.015, 0.035), piel, 10, 6))     # orejas
    c.append(esfera((0.108, 0.045 * s, 1.69), (0.012, 0.014, 0.012), ojo, 8, 6))    # ojos
    c.append(cil((0.105, 0.075 * s, 1.725), (0.11, 0.02 * s, 1.715), 0.009, 0.009, pelo, 6))  # cejas fruncidas
c.append(esfera((0.115, 0, 1.615), (0.022, 0.06, 0.016), pelo, 12, 6))              # bigote
c.append(esfera((0.07, 0, 1.585), (0.06, 0.09, 0.04), pelo, 12, 8))                  # barba corta
c.append(esfera((-0.02, 0, 1.69), (0.12, 0.115, 0.115), pelo, 16, 10))              # pelo (atrás)
# gorra con visera
bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=10, radius=1, location=(0.005, 0, 1.73))
gor = bpy.context.object
bm = bmesh.new(); bm.from_mesh(gor.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.05], context="VERTS")
bm.to_mesh(gor.data); bm.free()
gor.scale = (0.13, 0.125, 0.09); poner(gor, gorra); c.append(gor)
c.append(caja((0.15, 0, 1.73), (0.13, 0.2, 0.012), gorra, rot=(0, -0.12, 0), bisel=0.004))  # visera
c.append(caja((0.09, 0.0, 1.785), (0.035, 0.05, 0.03), reflejo, bisel=0.004))       # parche de la gorra
cuerpo = unir(c, "perrero_cuerpo")

def pierna(nombre, s):
    cad = Vector((0, 0.1 * s, 0.92)); p = []
    p.append(cil(cad, (0.01, 0.1 * s, 0.5), 0.085, 0.07, pantalon, 12))
    p.append(esfera((0.01, 0.1 * s, 0.5), (0.07, 0.07, 0.07), pantalon, 12, 8))     # rodilla
    p.append(cil((0.01, 0.1 * s, 0.5), (0.0, 0.1 * s, 0.13), 0.068, 0.058, pantalon, 12))
    p.append(caja((0.05, 0.1 * s, 0.07), (0.27, 0.12, 0.14), bota, bisel=0.03))      # bota
    p.append(caja((0.07, 0.1 * s, 0.012), (0.29, 0.13, 0.025), cinturon, bisel=0.008))  # suela
    return unir(p, nombre, tuple(cad))

def brazo(nombre, s, con_red):
    hom = Vector((0, 0.27 * s, 1.42)); p = []
    p.append(esfera(hom, (0.08, 0.08, 0.08), chaleco, 12, 8))
    codo = Vector((0.05, 0.3 * s, 1.13))
    p.append(cil(hom, codo, 0.065, 0.055, camisa, 12))
    p.append(esfera(codo, (0.055, 0.055, 0.055), camisa, 10, 8))
    mano = Vector((0.2, 0.3 * s, 0.93)) if con_red else Vector((0.1, 0.29 * s, 0.86))
    p.append(cil(codo, mano, 0.052, 0.04, camisa, 12))
    p.append(esfera(mano, (0.05, 0.045, 0.055), piel, 12, 8))
    if con_red:
        # palo largo hacia adelante y arriba, con un aro rojo y la malla
        base = mano + Vector((-0.12, 0, -0.04)); punta = mano + Vector((0.95, 0, 0.62))
        p.append(cil(base, punta, 0.018, 0.016, palo, 8))
        d = Vector((0.45, 0, -0.89)).normalized()          # hacia dónde cuelga la bolsa
        centro = punta + Vector((0.16, 0, 0.0))
        rot_aro = d.to_track_quat("Z", "Y").to_euler()
        bpy.ops.mesh.primitive_torus_add(major_segments=24, minor_segments=6, major_radius=0.24, minor_radius=0.016,
                                         location=centro, rotation=rot_aro)
        p.append(poner(bpy.context.object, aro))
        p.append(cil(punta, centro - d * 0.0 + Vector((-0.08, 0, 0.05)), 0.018, 0.016, palo, 8))
        # bolsa de red: media esfera abierta que cuelga del aro (en el juego se ve como malla)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1)
        bolsa = bpy.context.object
        bm = bmesh.new(); bm.from_mesh(bolsa.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > 0.01], context="VERTS")
        bm.to_mesh(bolsa.data); bm.free()
        bolsa.scale = (0.235, 0.235, 0.36)
        bolsa.rotation_euler = (-d).to_track_quat("Z", "Y").to_euler()   # la parte abierta mira al aro
        bolsa.location = centro
        p.append(poner(bolsa, malla))
    return unir(p, nombre, tuple(hom))

pierna("pierna_izq", 1); pierna("pierna_der", -1)
brazo("brazo_izq", 1, False); brazo("brazo_der", -1, True)
exportar(SAL + "/perrero.glb")
vista(SAL + "/perrero_preview.png", (0.25, 0, 1.0), (3.2, -4.6, 1.8), 50, 800, 700)
print("MODELOS_OK")
