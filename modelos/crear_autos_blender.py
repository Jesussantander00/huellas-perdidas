# Achica los autos de Daniel Zhabotinsky (Sketchfab, CC-BY 4.0) y los junta en modelos/autos.glb
# - cada auto queda en: pintura (el color lo pone el juego), vidrio, piezas, faro, piloto y una rueda
# - todas las texturas van en una sola lámina de color y otra de brillo/metal
# Uso: blender -b --factory-startup -P modelos/crear_autos_blender.py -- <carpeta modelos> <carpeta temporal> <patente.png>
import bpy, sys, os, json, struct
import numpy as np
MOD, TMP, PATENTE = sys.argv[sys.argv.index("--") + 1:][:3]
ORI = os.path.join(MOD, "autos-originales"); os.makedirs(TMP, exist_ok=True)

# ---------- escritor de GLB (posiciones, normales y uv en enteros chicos) ----------
G = {"asset": {"version": "2.0", "generator": "Huellas Perdidas", "copyright": "Autos: Daniel Zhabotinsky (sketchfab.com/DanielZhabotinsky), CC-BY 4.0, modificados"}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "materials": [], "textures": [], "images": [],
     "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}], "accessors": [], "bufferViews": [], "buffers": [],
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
    G["images"].append({"bufferView": vista(b), "mimeType": "image/webp"}); G["textures"].append({"sampler": 0, "extensions": {"EXT_texture_webp": {"source": len(G["images"]) - 1}}}); return len(G["textures"]) - 1
MATS = {}
def material(n, **pbr):
    G["materials"].append({"name": n, "pbrMetallicRoughness": pbr}); MATS[n] = len(G["materials"]) - 1
def nodo(nombre, partes, extras=None):  # partes: {material: (pos, nor, uv|None, idx)} ya en ejes del juego
    todo = np.concatenate([p[0] for p in partes.values()]); mn, mx = todo.min(0), todo.max(0); c = (mn + mx) / 2; esc = float((mx - mn).max() / 2); prims = []; tris = 0
    for mat, (pos, nor, uv, idx) in partes.items():
        q = np.zeros((len(pos), 4), np.int16); q[:, :3] = np.round(np.clip((pos - c) / esc, -1, 1) * 32767)
        n = np.zeros((len(pos), 4), np.int8); n[:, :3] = np.round(np.clip(nor, -1, 1) * 127); lista = [("POSITION", q, 5122, "VEC3", 8), ("NORMAL", n, 5120, "VEC3", 4)]
        if uv is not None: lista.append(("TEXCOORD_0", np.round(np.clip(np.stack([uv[:, 0], 1 - uv[:, 1]], 1), 0, 1) * 65535).astype(np.uint16), 5123, "VEC2", 4))
        at = {}
        for k, a, ct, ty, st in lista:
            ac = {"bufferView": vista(a.tobytes(), 34962, st), "componentType": ct, "normalized": True, "count": len(a), "type": ty}
            if k == "POSITION": ac["min"] = [int(x) for x in q[:, :3].min(0)]; ac["max"] = [int(x) for x in q[:, :3].max(0)]
            G["accessors"].append(ac); at[k] = len(G["accessors"]) - 1
        i = np.asarray(idx, np.uint16).ravel(); tris += len(i) // 3
        G["accessors"].append({"bufferView": vista(i.tobytes(), 34963), "componentType": 5123, "count": len(i), "type": "SCALAR"}); prims.append({"attributes": at, "indices": len(G["accessors"]) - 1, "material": MATS[mat]})
    G["meshes"].append({"name": nombre, "primitives": prims}); nd = {"name": nombre, "mesh": len(G["meshes"]) - 1, "scale": [esc] * 3, "translation": [float(x) for x in c]}
    if extras: nd["extras"] = extras
    G["nodes"].append(nd); G["scenes"][0]["nodes"].append(len(G["nodes"]) - 1); print("X", nombre, tris, "triángulos", {k: len(v[3]) for k, v in partes.items()}, extras or "")

# ---------- la lámina: a la izquierda cuatro cuadros (partes de abajo ×3 y rueda), a la derecha las luces ----------
CELDA = {"UCB_BOTTOM": (0, 0.5, 0.25, 0.5), "UCB_BOTTOM_GT": (0.25, 0.5, 0.25, 0.5), "UCB_BOTTOM_LT": (0, 0, 0.25, 0.5), "RB1c_Tire_1k": (0.25, 0, 0.25, 0.5), "UCB_Lights_and_Glass": (0.5, 0, 0.5, 1)}
PLACA = (0.5, 0.875, 0.1875, 0.125)  # la patente pisa un vidrio que no se usa
def pixeles(im, w, h):
    im.scale(w, h); a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)
color, brillo = np.zeros((1024, 2048, 4), np.float32), np.zeros((512, 1024, 4), np.float32); color[..., 3] = brillo[..., 3] = 1; brillo[..., 1] = 0.35; puestas = set()
def pegar(lam, a, celda):
    H, W = lam.shape[:2]; x, y = round(celda[0] * W), round(celda[1] * H); lam[y:y + a.shape[0], x:x + a.shape[1], :3] = a[..., :3]
def imagen_de(m, entrada):
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); pend = [l.from_node for l in p.inputs[entrada].links]
    while pend:
        n = pend.pop()
        if n.type == "TEX_IMAGE": return n.image
        for i in n.inputs: pend += [l.from_node for l in i.links]
def a_lamina(m):
    k = m.name.split(".")[0]
    if k in puestas or k not in CELDA: return
    puestas.add(k); c = CELDA[k]; W, H = round(c[2] * 2048), round(c[3] * 1024)
    pegar(color, pixeles(imagen_de(m, "Base Color").copy(), W, H), c)
    r = imagen_de(m, "Roughness")
    if r: r = r.copy(); r.colorspace_settings.name = "Non-Color"; pegar(brillo, pixeles(r, W // 2, H // 2), c)

# ---------- mallas ----------
def juntar(obs, uvs):  # une objetos: posiciones (mundo), triángulos y uv por esquina (ya en la lámina)
    P, T, U, b = [], [], [], 0
    for o in obs:
        me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles); L = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get("loops", L); V = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get("vertices", V)
        co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); M = np.array(o.matrix_world); co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        if np.linalg.det(M[:3, :3]) < 0: V = V.reshape(-1, 3)[:, ::-1].ravel(); L = L.reshape(-1, 3)[:, ::-1].ravel()
        P.append(co); T.append(V.reshape(-1, 3) + b); b += len(co)
        if uvs:
            uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)[L].reshape(-1, 3, 2); uv -= np.floor(uv.mean(1, keepdims=True)); uv = np.clip(uv, 0.002, 0.998)
            c = CELDA[me.materials[0].name.split(".")[0].replace("_Transperent", "")]; U.append(uv * [c[2], c[3]] + [c[0], c[1]])
    return np.concatenate(P), np.concatenate(T), (np.concatenate(U) if uvs else None)
def achicar(P, T, U, tris, angulo=0.65):
    me = bpy.data.meshes.new("p"); me.from_pydata(P.tolist(), [], T.tolist())
    if U is not None: me.uv_layers.new(name="u").data.foreach_set("uv", U.astype(np.float32).ravel())
    o = bpy.data.objects.new("p", me); bpy.context.collection.objects.link(o)
    w = o.modifiers.new("w", "WELD"); w.merge_threshold = 4e-4
    if len(T) > tris: d = o.modifiers.new("d", "DECIMATE"); d.ratio = tris / len(T); d.use_collapse_triangulate = True
    m2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); m2.shade_smooth(); m2.set_sharp_from_angle(angle=angulo)
    m2.calc_loop_triangles(); L = np.empty(len(m2.loop_triangles) * 3, np.int32); m2.loop_triangles.foreach_get("loops", L)
    vi = np.empty(len(m2.loops), np.int32); m2.loops.foreach_get("vertex_index", vi); co = np.empty(len(m2.vertices) * 3, np.float32); m2.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    no = np.empty(len(m2.loops) * 3, np.float32); m2.corner_normals.foreach_get("vector", no); no = no.reshape(-1, 3); todo = [np.round(co[vi[L]], 4), np.round(no[L], 2)]
    if U is not None: uv = np.empty(len(m2.loops) * 2, np.float32); m2.uv_layers[0].data.foreach_get("uv", uv); todo.append(np.round(uv.reshape(-1, 2)[L], 4))
    u, inv = np.unique(np.concatenate(todo, 1), axis=0, return_inverse=True); return u[:, :3], u[:, 3:6], (u[:, 6:8] if U is not None else None), inv.reshape(-1, 3)
def juego(d, cx, cy, cz):  # frente +X, izquierda +Y, arriba +Z  →  frente -Z, izquierda -X, arriba +Y
    g = lambda a: np.stack([-a[:, 1], a[:, 2], -a[:, 0]], 1); return (g(d[0] - np.array([cx, cy, cz], np.float32)), g(d[1])) + d[2:]
def placa(x, y, z, frente):  # rectángulo de 40 × 13 cm que mira hacia adelante o hacia atrás
    s = 1 if frente else -1; p = np.array([[x, y - s * 0.2 * k, z + h] for k, h in ((-1, -0.065), (1, -0.065), (1, 0.065), (-1, 0.065))], np.float32); c = PLACA
    u = np.array([[1, 0], [0, 0], [0, 1], [1, 1]], np.float32) * [c[2], c[3]] + [c[0], c[1]]
    return p, np.tile(np.array([[s, 0, 0]], np.float32), (4, 1)), u.astype(np.float32), np.array([[0, 2, 1], [0, 3, 2]])
def sumar(a, b): return tuple(np.concatenate([x, y]) if k < 3 else np.concatenate([x, y + len(a[0])]) for k, (x, y) in enumerate(zip(a, b)))

material("pintura", metallicFactor=0.3, roughnessFactor=0.35); material("vidrio", metallicFactor=0.2, roughnessFactor=0.05)
for n in ("piezas", "faro", "piloto"): material(n, metallicFactor=1, roughnessFactor=1)
for nombre, pint, piez, rued in (("camioneta", 2900, 2500, 420), ("familiar", 2700, 2100, 380), ("sedan", 2500, 2100, 420), ("furgon", 2700, 1900, 380), ("chico", 2100, 1500, 380)):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(ORI, nombre + ".glb")); bpy.context.view_layer.update()
    g = {k: [] for k in ("pintura", "vidrio", "piezas", "faro", "piloto", "rueda", "placa")}
    for o in [o for o in bpy.data.objects if o.type == "MESH"]:
        n, m = o.name, o.data.materials[0]; k = m.name.split(".")[0]; a_lamina(m)
        if "Interior" in n or "Steering" in n or "Steernig" in n or "Trunk_Cover" in n or "Rollcage" in n or "Carbadges" in k: continue
        if "Bodymat" in k or "bodymat" in k: g["pintura"].append(o)
        elif "Wheel" in n: g["rueda"].append(o)
        elif "umberplate" in k: g["placa"].append(o)
        elif "Transperent" in k:
            if "aillights" in n: g["piloto"].append(o)
            elif "eadlights" not in n: g["vidrio"].append(o)
        elif "eadlights" in n: g["faro"].append(o)
        elif "rakelights" in n or "acklights" in n: g["piloto"].append(o)
        else: g["piezas"].append(o)
    cajas = []
    for o in g["rueda"]: P = juntar([o], False)[0]; cajas.append((P.min(0), P.max(0), o))
    centros = np.array([(a + b) / 2 for a, b, _ in cajas]); cx, cy = float(centros[:, 0].max() + centros[:, 0].min()) / 2, float(centros[:, 1].max() + centros[:, 1].min()) / 2
    fl = int(np.argmax(centros[:, 0] + centros[:, 1])); radio = float(cajas[fl][1][2] - cajas[fl][0][2]) / 2; piso = float(np.mean([a[2] for a, _, _ in cajas]))
    pie = achicar(*juntar(g["piezas"], True), piez)
    for o in g["placa"]:
        P = juntar([o], False)[0]; c = (P.min(0) + P.max(0)) / 2; fr = c[0] > cx; pie = sumar(pie, placa(float(P[:, 0].max() + 0.012 if fr else P[:, 0].min() - 0.012), float(c[1]), float(c[2]), fr))
    pin = achicar(*juntar(g["pintura"], False), pint); caja = np.concatenate([pin[0], pie[0]])
    partes = {"pintura": pin, "vidrio": achicar(*juntar(g["vidrio"], False), 260), "piezas": pie, "faro": achicar(*juntar(g["faro"], True), 160), "piloto": achicar(*juntar(g["piloto"], True), 200)}
    nodo(nombre, {k: juego(v, cx, cy, piso) for k, v in partes.items()}, {"eje": round(float(centros[:, 0].max()) - cx, 3), "trocha": round(float(centros[:, 1].max()) - cy, 3), "radio": round(radio, 3),
         "largo": round(float(np.ptp(caja[:, 0])), 2), "ancho": round(float(np.ptp(pin[0][:, 1])), 2), "alto": round(float(caja[:, 2].max()) - piso, 2), "frente": round(float(caja[:, 0].max()) - cx, 2)})
    nodo("rueda_" + nombre, {"piezas": juego(achicar(*juntar([cajas[fl][2]], True), rued, 0.8), *[float(x) for x in centros[fl]])})

im = bpy.data.images.load(PATENTE); pegar(color, pixeles(im, round(PLACA[2] * 2048), round(PLACA[3] * 1024)), PLACA)
x, y = round(PLACA[0] * 1024), round(PLACA[1] * 512); brillo[y:, x:x + round(PLACA[2] * 1024), 1] = 0.5; brillo[y:, x:x + round(PLACA[2] * 1024), 2] = 0; brillo[..., 0] = 0
def guardar(a, n, q):
    h, w = a.shape[:2]; im = bpy.data.images.new("s", w, h, alpha=False); im.pixels.foreach_set(a.ravel()); r = os.path.join(TMP, n + ".webp"); im.filepath_raw = r; im.file_format = "WEBP"; im.save(filepath=r, quality=q); return r
tc, tb = textura(guardar(color, "autos_color", 80)), textura(guardar(brillo, "autos_brillo", 70))
for n in ("piezas", "faro", "piloto"): G["materials"][MATS[n]]["pbrMetallicRoughness"].update(baseColorTexture={"index": tc}, metallicRoughnessTexture={"index": tb})
while len(BIN) % 4: BIN.append(0)
G["buffers"] = [{"byteLength": len(BIN)}]; js = json.dumps(G, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4); sal = os.path.join(MOD, "autos.glb")
with open(sal, "wb") as f: f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(BIN)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(BIN), 0x004E4942) + BIN)
print("X listo", os.path.getsize(sal) // 1024, "KB")
