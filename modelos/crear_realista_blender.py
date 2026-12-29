# Achica los modelos realistas de Poly Haven (CC0) para el juego y los junta en modelos/realista.glb
# - piedras, tronco y tocón: menos triángulos, con su textura (y relieve en las piedras)
# - copas: las ramitas se agrupan y cada grupo se convierte en dos "fotos" cruzadas, todas en una sola lámina
# Uso: blender -b --factory-startup -P modelos/crear_realista_blender.py -- <carpeta modelos> <carpeta temporal>
import bpy, sys, os, json, struct, math
import numpy as np

MOD, TMP = sys.argv[sys.argv.index("--") + 1:][:2]
ORI = os.path.join(MOD, "polyhaven-originales"); os.makedirs(TMP, exist_ok=True)
rng = np.random.default_rng(7)

# ---------- escritor de GLB (posiciones, normales y uv en enteros chicos) ----------
G = {"asset": {"version": "2.0", "generator": "Huellas Perdidas"}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "materials": [], "textures": [], "images": [],
     "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}], "accessors": [], "bufferViews": [], "buffers": [],
     "extensionsUsed": ["KHR_mesh_quantization", "EXT_texture_webp"], "extensionsRequired": ["KHR_mesh_quantization", "EXT_texture_webp"]}
BIN = bytearray()

def vista(b, target=None, stride=None):
    while len(BIN) % 4: BIN.append(0)
    v = {"buffer": 0, "byteOffset": len(BIN), "byteLength": len(b)}
    if target: v["target"] = target
    if stride: v["byteStride"] = stride
    BIN.extend(b); G["bufferViews"].append(v); return len(G["bufferViews"]) - 1

def textura(ruta):
    b = open(ruta, "rb").read(); print("X textura", os.path.basename(ruta), len(b) // 1024, "KB")
    G["images"].append({"bufferView": vista(b), "mimeType": "image/webp", "name": os.path.basename(ruta)[:-5]})
    G["textures"].append({"sampler": 0, "extensions": {"EXT_texture_webp": {"source": len(G["images"]) - 1}}}); return len(G["textures"]) - 1

def material(nombre, color, normal=None, mascara=None):
    m = {"name": nombre, "pbrMetallicRoughness": {"baseColorTexture": {"index": color}, "metallicFactor": 0, "roughnessFactor": 0.95}}
    if normal is not None: m["normalTexture"] = {"index": normal}
    if mascara is not None: m["emissiveTexture"] = {"index": mascara}; m["doubleSided"] = True   # el juego la usa como recorte (alphaMap)
    G["materials"].append(m); return len(G["materials"]) - 1

def malla(nombre, partes):  # partes: [(pos, nor, uv, idx, material)] en ejes de Blender
    prims = []; todo = np.concatenate([p[0] for p in partes]); mn, mx = todo.min(0), todo.max(0); c = (mn + mx) / 2; esc = float((mx - mn).max() / 2) or 1
    aj = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    tris = 0
    for pos, nor, uv, idx, mat in partes:
        q = np.zeros((len(pos), 4), np.int16); q[:, :3] = np.round(np.clip(aj((pos - c) / esc), -1, 1) * 32767)
        n = np.zeros((len(pos), 4), np.int8); n[:, :3] = np.round(np.clip(aj(nor), -1, 1) * 127)
        t = np.round(np.clip(np.stack([uv[:, 0], 1 - uv[:, 1]], 1), 0, 1) * 65535).astype(np.uint16)
        at = {}
        for k, a, ct, ty, st in [("POSITION", q, 5122, "VEC3", 8), ("NORMAL", n, 5120, "VEC3", 4), ("TEXCOORD_0", t, 5123, "VEC2", 4)]:
            ac = {"bufferView": vista(a.tobytes(), 34962, st), "componentType": ct, "normalized": True, "count": len(a), "type": ty}
            if k == "POSITION": ac["min"] = [int(x) for x in q[:, :3].min(0)]; ac["max"] = [int(x) for x in q[:, :3].max(0)]
            G["accessors"].append(ac); at[k] = len(G["accessors"]) - 1
        i = np.asarray(idx, np.uint16 if len(pos) < 65535 else np.uint32).ravel(); tris += len(i) // 3
        G["accessors"].append({"bufferView": vista(i.tobytes(), 34963), "componentType": 5123 if i.dtype == np.uint16 else 5125, "count": len(i), "type": "SCALAR"})
        prims.append({"attributes": at, "indices": len(G["accessors"]) - 1, "material": mat})
    G["meshes"].append({"name": nombre, "primitives": prims})
    G["nodes"].append({"name": nombre, "mesh": len(G["meshes"]) - 1, "scale": [esc] * 3, "translation": [float(c[0]), float(c[2]), float(-c[1])]})
    G["scenes"][0]["nodes"].append(len(G["nodes"]) - 1); print("X malla", nombre, tris, "triángulos, alto", round(float(mx[2] - mn[2]), 2))

# ---------- imágenes ----------
def leer(ruta):
    im = bpy.data.images.load(ruta, check_existing=False); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)
def guardar(a, nombre, lado, calidad):  # a: (h, w, 4) con los valores tal cual del archivo
    h, w = a.shape[:2]; im = bpy.data.images.new("s", w, h, alpha=False); a = a.copy(); a[..., 3] = 1; im.pixels.foreach_set(a.astype(np.float32).ravel())
    if lado != w: im.scale(lado, lado)
    ruta = os.path.join(TMP, nombre + ".webp"); im.filepath_raw = ruta; im.file_format = "WEBP"; im.save(filepath=ruta, quality=calidad); bpy.data.images.remove(im); return ruta
def rellenar(c, m, pasos=24):  # extiende el color hacia lo transparente, así los bordes no salen negros
    c = c.copy(); m = m.copy(); media = c[m].mean(0)
    for _ in range(pasos):
        s = np.zeros_like(c); n = np.zeros(m.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            mm = np.roll(m, (dy, dx), (0, 1)); s += np.roll(c, (dy, dx), (0, 1)) * mm[..., None]; n += mm
        nuevo = (~m) & (n > 0); c[nuevo] = s[nuevo] / n[nuevo][:, None]; m |= nuevo
    c[~m] = media; return c

# ---------- mallas ----------
def cargar(a):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(ORI, a, a + ".gltf"))
    return {o.name: o for o in bpy.data.objects if o.type == "MESH"}
def tex(a, n): return os.path.join(ORI, a, "textures", n)
def reducir(o, tris):
    o.data.calc_loop_triangles(); n = len(o.data.loop_triangles)
    if n > tris:
        # soldar primero: el archivo trae los vértices partidos y al achicar se abrirían grietas
        w = o.modifiers.new("w", "WELD"); w.merge_threshold = 1e-5
        d = o.modifiers.new("d", "DECIMATE"); d.ratio = tris / n; d.use_collapse_triangulate = True
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(o.matrix_world); return me
def datos(me, solo=None):  # vértices únicos por (posición, normal, uv)
    me.calc_loop_triangles(); L = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("loops", L)
    if solo is not None:
        mt = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get("material_index", mt); L = L.reshape(-1, 3)[np.isin(mt, solo)].ravel()
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", vi)
    no = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get("vector", no); no = no.reshape(-1, 3)
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    todo = np.concatenate([co[vi[L]], np.round(no[L], 2), np.round(uv[L], 5)], 1); u, inv = np.unique(todo, axis=0, return_inverse=True)
    return u[:, :3], u[:, 3:6], u[:, 6:8], inv.reshape(-1, 3)
def centrar(d, apoyo=0.0):  # base en el piso y centrada
    p = d[0].copy(); mn, mx = p.min(0), p.max(0); p -= [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, mn[2] + (mx[2] - mn[2]) * apoyo]; return (p,) + d[1:]
def uv01(d): return d[:2] + (d[2] - np.floor(d[2].min(0)),) + d[3:]

def copa(nombre, a, objeto, mats, hojas_mat, img_hojas, img_alfa, otros, K, LADO, calidad, aplasta):
    """agrupa las ramitas y las fotografía en una lámina; devuelve la parte de hojas"""
    obs = cargar(a); o = obs[objeto]; me = o.data; me.transform(o.matrix_world); o.matrix_world.identity()
    nombres = [m.name for m in me.materials]; sel = [k for k, n in enumerate(nombres) if n in mats]
    me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("vertices", T); T = T.reshape(-1, 3)
    TL = np.empty(len(T) * 3, np.int32); me.loop_triangles.foreach_get("loops", TL); TL = TL.reshape(-1, 3)
    mt = np.empty(len(T), np.int32); me.loop_triangles.foreach_get("material_index", mt); ok = np.isin(mt, sel); T, TL, mt = T[ok], TL[ok], mt[ok]
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    eje = np.array([np.median(co[:, 0]), np.median(co[:, 1])]); cen = co[T].mean(1)
    # grupos (k-medias; el alto pesa más para que las ramas de abetos queden en capas)
    f = cen * [1, 1, aplasta]; m = f[rng.choice(len(f), min(40000, len(f)), replace=False)]; C = m[rng.choice(len(m), K, replace=False)]
    dist = lambda X: ((X[:, None] - C[None]) ** 2).sum(2)
    for _ in range(25):
        g = dist(m).argmin(1); C = np.stack([m[g == k].mean(0) if (g == k).any() else m[rng.integers(len(m))] for k in range(K)])
    g = np.concatenate([dist(f[i:i + 20000]).argmin(1) for i in range(0, len(f), 20000)])
    N = math.ceil(math.sqrt(K * 2)); V, UV, S, MI = [], [], [], []; P_, U_, I_ = [], [], []; k2 = 0
    radio = np.percentile(np.hypot(*(co[:, :2] - eje).T), 98); alto = co[T][:, :, 2]; z0, z1 = alto.min(), alto.max()
    for k in range(K):
        q = g == k
        if q.sum() < 20: continue
        p = co[T[q]].reshape(-1, 3); c = p.mean(0); w, vec = np.linalg.eigh(np.cov((p - c)[::max(1, len(p) // 20000)].T)); a1, a2, a3 = vec[:, 2], vec[:, 1], vec[:, 0]
        # sombra propia: más oscuro hacia adentro y abajo de la copa
        rr = np.hypot(p[:, 0] - eje[0], p[:, 1] - eje[1]) / radio; hh = (p[:, 2] - z0) / (z1 - z0)
        s = np.clip(0.42 + 0.5 * np.clip(rr / np.maximum(0.25, 1.05 - hh * (1 if aplasta > 1 else 0.3)), 0, 1) + 0.12 * hh, 0, 1)
        for e1, e2, e3 in ((a1, a2, a3), (a1, a3, a2)):
            x, y, z = (p - c) @ e1, (p - c) @ e2, (p - c) @ e3; b = [np.percentile(x, .3), np.percentile(x, 99.7), np.percentile(y, .3), np.percentile(y, 99.7)]
            i, j = k2 % N, k2 // N; k2 += 1; mar = 0.03
            tx = np.clip((x - b[0]) / (b[1] - b[0]), 0, 1) * (1 - 2 * mar) + mar; ty = np.clip((y - b[2]) / (b[3] - b[2]), 0, 1) * (1 - 2 * mar) + mar
            V.append(np.stack([i + tx, j + ty, z * 0.2], 1)); UV.append(uv[TL[q]].reshape(-1, 2)); S.append(s); MI.append(mt[q])
            for u_, v_, X, Y in ((mar, mar, b[0], b[2]), (1 - mar, mar, b[1], b[2]), (1 - mar, 1 - mar, b[1], b[3]), (mar, 1 - mar, b[0], b[3])): P_.append(c + e1 * X + e2 * Y); U_.append(((i + u_) / N, (j + v_) / N))
            n = len(P_) - 4; I_ += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
    V, UV, S, MI = np.concatenate(V), np.concatenate(UV), np.concatenate(S), np.concatenate(MI)
    # la lámina: todo acostado en una grilla y una sola foto desde arriba
    sc = bpy.data.scenes.new("foto"); bpy.context.window.scene = sc
    lm = bpy.data.meshes.new("lam"); lm.vertices.add(len(V)); lm.vertices.foreach_set("co", V.astype(np.float32).ravel()); nt = len(V) // 3
    lm.loops.add(len(V)); lm.loops.foreach_set("vertex_index", np.arange(len(V), dtype=np.int32)); lm.polygons.add(nt); lm.polygons.foreach_set("loop_start", np.arange(0, len(V), 3, dtype=np.int32))
    for n in mats: lm.materials.append(foto_mat(n, img_hojas if n == hojas_mat else otros[n], img_alfa if n == hojas_mat else None))
    orden = {s_: mats.index(nombres[s_]) for s_ in sel}; lm.polygons.foreach_set("material_index", np.array([orden[x] for x in MI], np.int32))
    lm.update(calc_edges=True); lm.uv_layers.new(name="uv").data.foreach_set("uv", UV.astype(np.float32).ravel())
    at = lm.attributes.new("sombra", "FLOAT", "POINT"); at.data.foreach_set("value", S.astype(np.float32)); lo = bpy.data.objects.new("lam", lm); sc.collection.objects.link(lo)
    cd = bpy.data.cameras.new("c"); cd.type = "ORTHO"; cd.ortho_scale = N; cd.clip_end = 100; cam = bpy.data.objects.new("c", cd); cam.location = (N / 2, N / 2, 50); sc.collection.objects.link(cam); sc.camera = cam
    r = sc.render; r.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.transparent_max_bounces = 64; sc.cycles.max_bounces = 0; r.film_transparent = True; r.resolution_x = r.resolution_y = LADO; r.resolution_percentage = 100
    sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"; sc.display_settings.display_device = "sRGB"
    r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; ruta = os.path.join(TMP, nombre + "_lamina.png"); r.filepath = ruta; bpy.ops.render.render(write_still=True, scene=sc.name)
    im = leer(ruta); alfa = im[..., 3]; color = rellenar(im[..., :3], alfa > 0.5); sal = np.dstack([color, np.ones_like(alfa)])
    alfa = np.clip(alfa * 1.35, 0, 1); masc = np.dstack([alfa] * 3 + [np.ones_like(alfa)])
    print("X lámina", nombre, "grupos", k2 // 2, "cubierto", round(float((alfa > 0.4).mean()), 2))
    mat = material(nombre + "_hojas", textura(guardar(sal, nombre + "_hojas", LADO, calidad)), mascara=textura(guardar(masc, nombre + "_recorte", LADO // 2, 55)))
    P_ = np.array(P_, np.float32); nor = P_ - [eje[0], eje[1], z0 + (z1 - z0) * 0.3]; nor /= np.linalg.norm(nor, axis=1)[:, None]
    return o, (P_, nor.astype(np.float32), np.array(U_, np.float32), np.array(I_), mat), [k for k, n in enumerate(nombres) if n not in mats], eje

def foto_mat(nombre, color, alfa):
    m = bpy.data.materials.new("foto_" + nombre); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); n = nt.nodes.new; L = nt.links.new
    c = n("ShaderNodeTexImage"); c.image = bpy.data.images.load(color); at = n("ShaderNodeAttribute"); at.attribute_name = "sombra"
    e = n("ShaderNodeEmission"); L(c.outputs["Color"], e.inputs["Color"]); L(at.outputs["Fac"], e.inputs["Strength"]); s = n("ShaderNodeOutputMaterial")
    if alfa:
        a = n("ShaderNodeTexImage"); a.image = bpy.data.images.load(alfa); a.image.colorspace_settings.name = "Non-Color"; t = n("ShaderNodeBsdfTransparent"); x = n("ShaderNodeMixShader")
        L(a.outputs["Color"], x.inputs[0]); L(t.outputs[0], x.inputs[1]); L(e.outputs[0], x.inputs[2]); L(x.outputs[0], s.inputs["Surface"])
    else: L(e.outputs[0], s.inputs["Surface"])
    return m

def arbol(nombre, tronco_tris, corteza, hojas_args):
    o, hojas, resto, eje = copa(nombre, *hojas_args); me = o.data
    # tronco: solo la madera gruesa
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index not in resto], context="FACES"); bm.to_mesh(me); bm.free()
    vieja = bpy.data.scenes["foto"]; bpy.context.window.scene = next(x for x in bpy.data.scenes if x != vieja); bpy.data.scenes.remove(vieja)
    o = bpy.data.objects.new("tronco", me.copy()); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
    d = uv01(datos(reducir(o, tronco_tris))); z0 = min(d[0][:, 2].min(), 0); mv = np.array([eje[0], eje[1], 0], np.float32) * 0 + np.array([np.median(d[0][d[0][:, 2] < 0.3][:, 0]), np.median(d[0][d[0][:, 2] < 0.3][:, 1]), 0], np.float32)
    rep = d[2].max(); uvt = d[2] / max(1, math.ceil(rep)); print("X uv tronco hasta", rep)
    cort = leer(corteza); r = max(1, math.ceil(rep)); cort = np.tile(cort, (r, r, 1)) if r > 1 else cort
    mt = material(nombre + "_corteza", textura(guardar(cort, nombre + "_corteza", 512, 72)))
    malla(nombre, [(d[0] - mv, d[1], uvt, d[3], mt), (hojas[0] - mv,) + hojas[1:]])

# ---------- a trabajar ----------
F = "fir_sapling_medium"; I = "island_tree_02"
arbol("Abeto", 1500, tex(F, F + "_branches_diff_1k.jpg"), (F, F + "_a_LOD0", [F + "_twigs"], F + "_twigs", tex(F, F + "_twigs_diff_1k.jpg"), tex(F, "alfa.png"), {}, 84, 2048, 62, 2.2))
arbol("Frondoso", 1300, tex(I, I + "_diff_1k.jpg"), (I, I + "_LOD0", [I + "_leaves", I + "_branches"], I + "_leaves", tex(I, I + "_leaves_diff_1k.jpg"), tex(I, "alfa.png"), {I + "_branches": tex(I, I + "_branches_diff_1k.jpg")}, 72, 2048, 62, 1.0))

obs = cargar("rock_moss_set_01"); P = "rock_moss_set_01"
mt = material("PiedraMusgo", textura(guardar(leer(tex(P, P + "_diff_1k.jpg")), "piedra", 1024, 78)), textura(guardar(leer(tex(P, P + "_nor_gl_1k.jpg")), "piedra_relieve", 1024, 72)))
for k, n in enumerate(["rock01", "rock02", "rock04", "rock05", "rock06"]): malla("Piedra_%d" % (k + 1), [uv01(centrar(datos(reducir(obs[P + "_" + n], 900)), 0.12)) + (mt,)])
obs = cargar("boulder_01"); P = "boulder_01"
mt = material("Roca", textura(guardar(leer(tex(P, P + "_diff_1k.jpg")), "roca", 1024, 78)), textura(guardar(leer(tex(P, P + "_nor_gl_1k.jpg")), "roca_relieve", 1024, 72)))
malla("RocaGrande", [uv01(centrar(datos(reducir(obs[P], 1800)), 0.06)) + (mt,)])
for a, n, t in (("tree_stump_01", "Tocon", 900), ("dead_tree_trunk", "Tronco", 900)):
    obs = cargar(a); mt = material(n, textura(guardar(leer(tex(a, a + "_diff_1k.jpg")), n.lower(), 512, 76))); malla(n, [uv01(centrar(datos(reducir(obs[a], t)), 0.08)) + (mt,)])
a = "fern_02"; obs = cargar(a); mt = material("Helecho", textura(guardar(leer(tex(a, a + "_diff_1k.jpg")), "helecho", 512, 76)), mascara=textura(guardar(leer(tex(a, "alfa.png")), "helecho_recorte", 512, 60)))
for k, v in enumerate("bc"): malla("Helecho_%d" % (k + 1), [uv01(centrar(datos(reducir(obs[a + "_" + v], 900)), 0.05)) + (mt,)])
a = "shrub_03"; obs = cargar(a); mt = material("Mata", textura(guardar(leer(tex(a, a + "_diff_1k.jpg")), "mata", 512, 76)), mascara=textura(guardar(leer(tex(a, "alfa.png")), "mata_recorte", 512, 60)))
tallos = []; ang = 0.0
for k, v in enumerate("abcdab"):
    p, no, uv, ix = centrar(datos(reducir(obs[a + "_" + v] , 420))); ang += 2.4; r = 0.0 if k == 0 else 0.12 + 0.03 * k; ca, sa = math.cos(ang), math.sin(ang); R = np.array([[ca, sa, 0], [-sa, ca, 0], [0, 0, 1]], np.float32)
    tallos.append((p @ R + np.array([r * ca, r * sa, 0], np.float32), no @ R, uv, ix))
of = np.cumsum([0] + [len(t[0]) for t in tallos[:-1]]); malla("Mata", [uv01((np.concatenate([t[0] for t in tallos]), np.concatenate([t[1] for t in tallos]), np.concatenate([t[2] for t in tallos]), np.concatenate([t[3] + f for t, f in zip(tallos, of)]))) + (mt,)])

while len(BIN) % 4: BIN.append(0)
G["buffers"] = [{"byteLength": len(BIN)}]; js = json.dumps(G, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4)
sal = os.path.join(MOD, "realista.glb")
with open(sal, "wb") as f: f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(BIN)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(BIN), 0x004E4942) + BIN)
print("X listo", os.path.getsize(sal) // 1024, "KB")
