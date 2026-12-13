import math
import os
import sys
import bpy
import bmesh
import mathutils

ROOT = r"C:\Users\One_notebooks\Desktop\MAKTABB"
ASSETS_DIR = os.path.join(ROOT, "assets")
PUBLIC_MODELS_DIR = os.path.join(ROOT, "frontend", "public", "assets", "models")
RENDERS_DIR = os.path.join(ASSETS_DIR, "renders")
os.makedirs(RENDERS_DIR, exist_ok=True)

sys.path.insert(0, os.path.join(ROOT, "scripts"))
import build_digestive_system as dig


def make_mat(name, rgba, roughness=0.40, metallic=0.02, blend="OPAQUE"):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.blend_method = blend
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if blend != "OPAQUE" and "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = rgba[3]
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_bone_vcol_mat(name, roughness=0.44):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.01
    attr = nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "Col"
    links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def remove_obj(name):
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)


def link_obj(obj, parent=None):
    if obj.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def sculpt_skull_point(nx, ny, nz):
    rx, ry, rz = 0.072, 0.090, 0.078
    x = nx * rx
    y = ny * ry + 0.008
    z = nz * rz + 0.014

    # Parietal bosses & temporal narrowing
    if nz > 0.05 and ny > -0.25:
        x *= 1.0 + 0.05 * math.sin(max(0.0, nz) * math.pi)
    if ny < -0.05 and -0.22 < nz < 0.40:
        temple_w = math.exp(-((abs(nx) - 0.84) ** 2) / 0.14) * math.exp(-((ny + 0.25) ** 2) / 0.18)
        x *= 1.0 - 0.11 * temple_w

    # Smooth anterior facial sculpting (no sharp boundaries!)
    if ny < -0.18:
        ant = min(1.0, (-ny - 0.18) / 0.72)
        ant = ant * ant * (3.0 - 2.0 * ant)

        # Supraorbital brow ridge
        brow = math.exp(-((nz - 0.13) ** 2) / 0.012) * math.exp(-(x ** 2) / 0.0028) * ant
        y -= 0.009 * brow

        # Deep anatomical eye orbits (smooth C2 Gaussian sockets)
        eye_l = math.exp(-((x + 0.028) ** 2) / 0.00022 - ((nz + 0.01) ** 2) / 0.015)
        eye_r = math.exp(-((x - 0.028) ** 2) / 0.00022 - ((nz + 0.01) ** 2) / 0.015)
        orbit = max(eye_l, eye_r) * ant
        y += 0.032 * orbit

        # Smooth nasal bridge (protrudes slightly above piriform aperture)
        bridge = math.exp(-(x ** 2) / 0.00009 - ((nz - 0.03) ** 2) / 0.009) * ant
        y -= 0.012 * bridge

        # Piriform nasal aperture (deep central cavity below nasal bones)
        nasal_cav = math.exp(-(x ** 2) / 0.00014 - ((nz + 0.22) ** 2) / 0.013) * ant
        y += 0.028 * nasal_cav

        # Zygomatic cheekbones + arch flare
        cheek = math.exp(-((abs(x) - 0.050) ** 2) / 0.00024 - ((nz + 0.10) ** 2) / 0.016) * ant
        y -= 0.010 * cheek
        x += math.copysign(0.005 * cheek, x)

        # Maxilla alveolar arch extending down to meet upper teeth roots cleanly
        if nz < -0.20:
            sub = min(1.0, (-nz - 0.20) / 0.55)
            sub = sub * sub * (3.0 - 2.0 * sub)
            x *= 1.0 - 0.36 * sub
            arch_proj = math.exp(-(x ** 2) / 0.0011)
            y -= 0.012 * sub * arch_proj
            z = max(z, -0.052)

    if nz < -0.45 and ny > -0.15:
        z = max(z, -0.044)

    return mathutils.Vector((x, y, z)), orbit_weight(nx, ny, nz)


def orbit_weight(nx, ny, nz):
    if ny >= -0.25:
        return 0.0
    x = nx * 0.072
    eye_l = math.exp(-((x + 0.028) ** 2) / 0.00020 - ((nz + 0.01) ** 2) / 0.013)
    eye_r = math.exp(-((x - 0.028) ** 2) / 0.00020 - ((nz + 0.01) ** 2) / 0.013)
    nasal = math.exp(-(x ** 2) / 0.00012 - ((nz + 0.22) ** 2) / 0.011)
    return min(1.0, max(eye_l, eye_r, nasal * 0.92))


def classify_cranium_quad(d):
    nx, ny, nz = d.x, d.y, d.z
    if ny < -0.45:
        if nz > 0.08:
            return "Head_Bone_Frontal"
        if abs(nx) < 0.20 and -0.12 <= nz <= 0.08:
            return "Head_Bone_Nasal"
        if abs(nx) >= 0.42 and -0.28 <= nz <= 0.08:
            return "Head_Bone_Zygomatic_L" if nx < 0 else "Head_Bone_Zygomatic_R"
        if nz < -0.12:
            return "Head_Bone_Maxilla"
        return "Head_Bone_Ethmoid"
    if nz > 0.08 and ny < -0.15:
        return "Head_Bone_Frontal"
    if ny > 0.44 and nz < 0.42:
        return "Head_Bone_Occipital"
    if nz < 0.08 and abs(nx) > 0.35 and -0.35 <= ny <= 0.44:
        return "Head_Bone_Temporal_L" if nx < 0 else "Head_Bone_Temporal_R"
    if nz < -0.15 and abs(nx) <= 0.35 and -0.45 <= ny <= 0.25:
        return "Head_Bone_Sphenoid"
    if nz >= 0.06:
        return "Head_Bone_Parietal_L" if nx < 0 else "Head_Bone_Parietal_R"
    return "Head_Bone_Occipital"


def create_mandible_mesh(mat):
    remove_obj("Head_Bone_Mandible")
    bm = bmesh.new()
    # U-shaped anatomical mandible from right condyle -> ramus -> angle -> chin -> left angle -> ramus -> condyle
    pts = [
        (0.050, 0.004, -0.020),   # Right condyle (TMJ)
        (0.049, 0.002, -0.045),   # Right ramus upper
        (0.046, -0.012, -0.072),  # Right angle
        (0.036, -0.038, -0.082),  # Right body
        (0.018, -0.058, -0.086),  # Right parasymphysis
        (0.000, -0.064, -0.087),  # Chin (mental protuberance)
        (-0.018, -0.058, -0.086), # Left parasymphysis
        (-0.036, -0.038, -0.082), # Left body
        (-0.046, -0.012, -0.072), # Left angle
        (-0.049, 0.002, -0.045),  # Left ramus upper
        (-0.050, 0.004, -0.020),  # Left condyle (TMJ)
    ]
    radii_xy = [
        (0.0055, 0.0065),
        (0.0045, 0.012),
        (0.0055, 0.013),
        (0.0065, 0.011),
        (0.0068, 0.011),
        (0.0075, 0.012),
        (0.0068, 0.011),
        (0.0065, 0.011),
        (0.0055, 0.013),
        (0.0045, 0.012),
        (0.0055, 0.0065),
    ]
    segs = 18
    rings = []
    for i, pt in enumerate(pts):
        p = mathutils.Vector(pt)
        if i == 0:
            tan = (mathutils.Vector(pts[1]) - p).normalized()
        elif i == len(pts) - 1:
            tan = (p - mathutils.Vector(pts[-2])).normalized()
        else:
            tan = (mathutils.Vector(pts[i + 1]) - mathutils.Vector(pts[i - 1])).normalized()
        up = mathutils.Vector((0, 0, 1)) if abs(tan.z) < 0.9 else mathutils.Vector((0, 1, 0))
        sa = tan.cross(up).normalized()
        sb = tan.cross(sa).normalized()
        rx, ry = radii_xy[i]
        ring = []
        for s in range(segs):
            ang = 2 * math.pi * s / segs
            ring.append(bm.verts.new(p + sa * math.cos(ang) * rx + sb * math.sin(ang) * ry))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new([rings[i][s], rings[i][ns], rings[i + 1][ns], rings[i + 1][s]])
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Head_Bone_Mandible_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new("Head_Bone_Mandible", mesh)
    obj.data.materials.append(mat)
    return link_obj(obj)


def build_clean_skull_for_head_deep():
    """Builds a completely smooth, unified-normal anatomical skull in head_deep.blend."""
    for obj in list(bpy.data.objects):
        if obj.name.startswith("Head_Bone_") or obj.name.startswith("Skull_Gums_") or obj.name.startswith("Head_Tooth_") or obj.name.startswith("Skull_Teeth"):
            bpy.data.objects.remove(obj, do_unlink=True)

    bone_mat = make_bone_vcol_mat("Mat_Skull_Bone_Clean", roughness=0.42)
    tooth_mat = make_mat("Mat_Teeth_Enamel_Clean", (0.95, 0.93, 0.87, 1.0), roughness=0.18)

    # 1. Build unified high-res cranium to compute seamless smooth normals
    bm_full = bmesh.new()
    bmesh.ops.create_uvsphere(bm_full, u_segments=88, v_segments=64, radius=1.0)
    vert_dirs = {}
    vert_cav = {}
    for v in bm_full.verts:
        d = v.co.normalized() if v.co.length > 1e-6 else mathutils.Vector((0, 0, 1))
        vert_dirs[v.index] = d
        co, cav = sculpt_skull_point(d.x, d.y, d.z)
        v.co = co
        vert_cav[v.index] = cav

    bmesh.ops.recalc_face_normals(bm_full, faces=bm_full.faces)
    mesh_ref = bpy.data.meshes.new("_Skull_Unified_Ref")
    bm_full.to_mesh(mesh_ref)
    for p in mesh_ref.polygons:
        p.use_smooth = True
    ref_obj = bpy.data.objects.new("_Skull_Unified_Ref", mesh_ref)
    link_obj(ref_obj)

    # 2. Split into anatomical bone regions & transfer smooth normals from ref_obj so ZERO seam artifacts appear
    groups = {}
    for f in bm_full.faces:
        avg_dir = sum((vert_dirs[v.index] for v in f.verts), mathutils.Vector()) / len(f.verts)
        bname = classify_cranium_quad(avg_dir.normalized())
        groups.setdefault(bname, []).append(f)

    for bname, faces in groups.items():
        bm_sub = bmesh.new()
        col_layer = bm_sub.loops.layers.color.new("Col")
        vmap = {}
        for f in faces:
            new_verts = []
            for v in f.verts:
                if v.index not in vmap:
                    vmap[v.index] = bm_sub.verts.new(v.co)
                new_verts.append(vmap[v.index])
            nf = bm_sub.faces.new(new_verts)
            for loop, orig_v in zip(nf.loops, f.verts):
                cav = vert_cav[orig_v.index]
                # Deepen orbital & nasal cavity shading naturally
                shade = 1.0 - 0.72 * (cav ** 1.4)
                loop[col_layer] = (0.87 * shade, 0.80 * shade, 0.66 * shade, 1.0)
        bmesh.ops.recalc_face_normals(bm_sub, faces=bm_sub.faces)
        m = bpy.data.meshes.new(bname + "_Mesh")
        bm_sub.to_mesh(m)
        bm_sub.free()
        for p in m.polygons:
            p.use_smooth = True
        o = bpy.data.objects.new(bname, m)
        o.data.materials.append(bone_mat)
        link_obj(o)

        # Transfer seamless custom normals from unified reference mesh
        mod = o.modifiers.new("NormalTransfer", "DATA_TRANSFER")
        mod.object = ref_obj
        mod.use_loop_data = True
        mod.data_types_loops = {"CUSTOM_NORMAL"}
        mod.loop_mapping = "NEAREST_POLYNOR"
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)

    remove_obj("_Skull_Unified_Ref")
    bpy.data.meshes.remove(mesh_ref)
    bm_full.free()

    # 3. Clean anatomical mandible (solid ivory bone color)
    mand_mat = make_mat("Mat_Skull_Mandible_Clean", (0.87, 0.80, 0.66, 1.0), roughness=0.42)
    create_mandible_mesh(mand_mat)

    # 4. Anatomically seated upper & lower teeth (14 upper + 14 lower) directly inside alveolar sockets
    for arch_label, z_base, is_upper in [("Upper", -0.055, True), ("Lower", -0.072, False)]:
        for idx in range(14):
            u = (idx - 6.5) / 6.5  # -1..+1
            ang = u * 1.18
            x = math.sin(ang) * 0.024
            y = -0.062 + (1.0 - math.cos(ang)) * 0.036
            is_molar = abs(idx - 6.5) > 3.2
            rx = 0.0032 if is_molar else 0.0024
            ry = 0.0028 if is_molar else 0.0020
            rz = 0.0048
            bm_t = bmesh.new()
            bmesh.ops.create_icosphere(bm_t, subdivisions=2, radius=1.0)
            for v in bm_t.verts:
                v.co.x = v.co.x * rx + x
                v.co.y = v.co.y * ry + y
                v.co.z = v.co.z * rz + z_base
            bmesh.ops.recalc_face_normals(bm_t, faces=bm_t.faces)
            tm = bpy.data.meshes.new(f"Head_Tooth_{arch_label}_{idx}_Mesh")
            bm_t.to_mesh(tm)
            bm_t.free()
            for p in tm.polygons:
                p.use_smooth = True
            tobj = bpy.data.objects.new(f"Head_Tooth_{arch_label}_{idx}", tm)
            tobj.data.materials.append(tooth_mat)
            link_obj(tobj)

    # 5. Recess eyeballs & optic nerves deep inside bony orbits (never poking out) & tuck tongue inside oral cavity
    for side, sx in [("L", -0.028), ("R", 0.028)]:
        eye = bpy.data.objects.get(f"Head_Eye_{side}")
        if eye:
            eye.location = (sx, -0.040, 0.012)
            eye.scale = (0.65, 0.65, 0.65)
    tongue = bpy.data.objects.get("Head_Tongue")
    if tongue:
        tongue.location = (0.0, -0.032, -0.069)
        tongue.scale = (0.65, 0.65, 0.55)


def rebuild_all():
    # A. Fix head_deep.blend -> head_deep.glb & skull.glb
    head_path = os.path.join(ASSETS_DIR, "head_deep.blend")
    bpy.ops.wm.open_mainfile(filepath=head_path)
    build_clean_skull_for_head_deep()
    bpy.ops.wm.save_as_mainfile(filepath=head_path)

    for path in [
        os.path.join(ASSETS_DIR, "models", "regions", "head_deep.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "regions", "head_deep.glb"),
    ]:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=False, export_apply=True, export_materials="EXPORT")

    # Export clean skull.glb (only Head_Bone_* and Head_Tooth_* - NO eyeballs or tongue!)
    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.data.objects:
        if o.name.startswith("Head_Bone_") or o.name.startswith("Head_Tooth_"):
            o.select_set(True)
    for path in [
        os.path.join(ASSETS_DIR, "models", "bones", "skull.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "bones", "skull.glb"),
    ]:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_materials="EXPORT")

    # Render skull preview without eyeballs
    for o in bpy.data.objects:
        if not (o.name.startswith("Head_Bone_") or o.name.startswith("Head_Tooth_")):
            o.hide_render = True
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    remove_obj("Preview_Cam")
    remove_obj("Preview_Key")
    cam_d = bpy.data.cameras.new("Preview_Cam")
    cam_o = bpy.data.objects.new("Preview_Cam", cam_d)
    link_obj(cam_o)
    cam_o.location = (0.14, -0.34, 0.04)
    cam_o.rotation_euler = (mathutils.Vector((0.0, 0.0, -0.015)) - cam_o.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_o
    ld = bpy.data.lights.new("Preview_Key", type="POINT")
    ld.energy = 120.0
    lo = bpy.data.objects.new("Preview_Key", ld)
    link_obj(lo)
    lo.location = (0.6, -1.2, 0.8)
    scene.render.filepath = os.path.join(RENDERS_DIR, "skull_front.png")
    bpy.ops.render.render(write_still=True)
    remove_obj("Preview_Cam")
    remove_obj("Preview_Key")

    # B. Fix continuous Small & Large Intestine in build_digestive_system.py -> export GLBs
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_continuous_small_intestine(parent=None)
    for base in [os.path.join(ASSETS_DIR, "models", "organs"), os.path.join(PUBLIC_MODELS_DIR, "organs")]:
        bpy.ops.export_scene.gltf(filepath=os.path.join(base, "small_intestine.glb"), export_format="GLB", use_selection=False, export_apply=True, export_materials="EXPORT")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_continuous_large_intestine(parent=None)
    for base in [os.path.join(ASSETS_DIR, "models", "organs"), os.path.join(PUBLIC_MODELS_DIR, "organs")]:
        bpy.ops.export_scene.gltf(filepath=os.path.join(base, "large_intestine.glb"), export_format="GLB", use_selection=False, export_apply=True, export_materials="EXPORT")

    # C. Embed updated skull + continuous intestines into human_anatomy.blend & export human_body.glb
    blend_path = os.path.join(ASSETS_DIR, "human_anatomy.blend")
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    build_continuous_small_intestine(parent=bpy.data.objects.get("Organ_SmallIntestine"))
    build_continuous_large_intestine(parent=bpy.data.objects.get("Organ_LargeIntestine"))
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    for base in [os.path.join(ASSETS_DIR, "models"), PUBLIC_MODELS_DIR]:
        bpy.ops.export_scene.gltf(filepath=os.path.join(base, "human_body.glb"), export_format="GLB", use_selection=False, export_apply=True, export_materials="EXPORT")

    print("SKULL & INTESTINES FIX COMPLETE")


def build_continuous_small_intestine(parent=None):
    for n in ["SmallIntestine_Duodenum", "SmallIntestine_Jejunum", "SmallIntestine_Ileum", "SmallIntestine_Muscularis"]:
        remove_obj(n)

    duo_mat = make_mat("Mat_SI_Duodenum", (0.86, 0.56, 0.52, 1.0), roughness=0.38)
    jej_mat = make_mat("Mat_SI_Jejunum", (0.88, 0.58, 0.56, 1.0), roughness=0.40)
    ile_mat = make_mat("Mat_SI_Ileum", (0.84, 0.52, 0.52, 1.0), roughness=0.40)
    musc_mat = make_mat("Mat_SI_Muscularis", (0.78, 0.44, 0.44, 1.0), roughness=0.42)

    # C-shaped duodenum ending cleanly at duodenojejunal flexure (0.022, -0.004, 0.072)
    duo_pts = [
        (-0.018, -0.006, 0.132),
        (-0.044, -0.004, 0.114),
        (-0.042, 0.002, 0.080),
        (-0.010, 0.004, 0.068),
        (0.022, -0.004, 0.072),
    ]
    dig.create_tube("SmallIntestine_Duodenum", duo_pts, 0.013, duo_mat, segs=16, parent=parent, haustra_freq=8.0, haustra_amp=0.06)

    # Jejunum coils starting seamlessly at (0.022, -0.004, 0.072), bounded inside [-0.052, 0.052]
    jej_pts = []
    for k in range(42):
        u = k / 41.0
        x = 0.022 * (1.0 - u) + 0.046 * math.sin(u * math.pi * 5.0) * math.sin(u * math.pi)
        y = -0.004 * (1.0 - u) - 0.014 * u + 0.011 * math.cos(u * math.pi * 4.0) * math.sin(u * math.pi)
        z = 0.072 - u * 0.062
        jej_pts.append((x, y, z))
    dig.create_tube("SmallIntestine_Jejunum", jej_pts, 0.012, jej_mat, segs=14, parent=parent, haustra_freq=18.0, haustra_amp=0.07)

    # Ileum coils starting at jejunum end (0.0, -0.018, 0.010) and terminating directly at Cecum (-0.070, -0.006, -0.052)
    ile_pts = []
    for k in range(36):
        u = k / 35.0
        base_x = 0.0 * (1.0 - u) + (-0.070) * u
        x = base_x + 0.036 * math.sin(u * math.pi * 4.0) * math.sin(u * math.pi)
        y = -0.018 * (1.0 - u) + (-0.006) * u + 0.010 * math.sin(u * math.pi * 3.0) * math.sin(u * math.pi)
        z = 0.010 * (1.0 - u) + (-0.052) * u
        ile_pts.append((x, y, z))
    dig.create_tube("SmallIntestine_Ileum", ile_pts, 0.011, ile_mat, segs=14, parent=parent, haustra_freq=14.0, haustra_amp=0.06)

    # Integrated mucosal fold cuff right at the duodenojejunal transition (no floating bar!)
    dig.create_tube("SmallIntestine_Muscularis", [(-0.010, 0.004, 0.068), (0.010, 0.000, 0.070), (0.022, -0.004, 0.072)], 0.0138, musc_mat, segs=18, parent=parent, rugae_freq=10.0)


def build_continuous_large_intestine(parent=None):
    for n in ["LargeIntestine_Cecum", "LargeIntestine_Colon", "LargeIntestine_Rectum",
              "LargeIntestine_Appendix", "LargeIntestine_AscendingColon",
              "LargeIntestine_TransverseColon", "LargeIntestine_DescendingColon",
              "LargeIntestine_SigmoidColon", "LargeIntestine_AnalCanal"]:
        remove_obj(n)

    colon_mat = make_mat("Mat_LI_Colon", (0.76, 0.46, 0.44, 1.0), roughness=0.42)
    cecum_mat = make_mat("Mat_LI_Cecum", (0.72, 0.42, 0.42, 1.0), roughness=0.42)
    rect_mat = make_mat("Mat_LI_Rectum", (0.68, 0.38, 0.38, 1.0), roughness=0.44)

    # Cecum pouch at (-0.078, -0.006, -0.050)
    dig.create_ellipsoid("LargeIntestine_Cecum", (-0.078, -0.006, -0.050), (0.023, 0.021, 0.026), cecum_mat, subdiv=3, parent=parent)
    # Appendix attached directly to posteromedial cecum wall
    dig.create_tube("LargeIntestine_Appendix", [(-0.074, -0.002, -0.070), (-0.066, 0.006, -0.094), (-0.054, 0.010, -0.108)], [0.005, 0.004, 0.003], cecum_mat, segs=10, parent=parent)

    # Continuous haustrated colon: Ascending -> Transverse -> Descending -> Sigmoid -> Rectum -> Anal Canal
    asc_pts = [(-0.078, -0.006, -0.040), (-0.084, -0.008, 0.018), (-0.084, -0.010, 0.075), (-0.078, -0.012, 0.114)]
    dig.create_tube("LargeIntestine_AscendingColon", asc_pts, 0.020, colon_mat, segs=18, parent=parent, haustra_freq=10.0, haustra_amp=0.16)

    trans_pts = [(-0.078, -0.012, 0.114), (-0.040, -0.028, 0.102), (0.00, -0.032, 0.098), (0.045, -0.026, 0.110), (0.080, -0.010, 0.124)]
    dig.create_tube("LargeIntestine_TransverseColon", trans_pts, 0.0195, colon_mat, segs=18, parent=parent, haustra_freq=12.0, haustra_amp=0.16)

    desc_pts = [(0.080, -0.010, 0.124), (0.086, -0.006, 0.065), (0.084, -0.002, 0.005), (0.078, 0.004, -0.050)]
    dig.create_tube("LargeIntestine_DescendingColon", desc_pts, 0.0185, colon_mat, segs=18, parent=parent, haustra_freq=10.0, haustra_amp=0.16)

    sig_pts = [(0.078, 0.004, -0.050), (0.056, 0.010, -0.076), (0.024, 0.018, -0.080), (0.0, 0.022, -0.072)]
    dig.create_tube("LargeIntestine_SigmoidColon", sig_pts, 0.018, colon_mat, segs=16, parent=parent, haustra_freq=8.0, haustra_amp=0.13)

    dig.create_tube("LargeIntestine_Rectum", [(0.0, 0.022, -0.072), (0.0, 0.026, -0.108), (0.0, 0.024, -0.135)], [0.0185, 0.020, 0.015], rect_mat, segs=16, parent=parent)
    dig.create_tube("LargeIntestine_AnalCanal", [(0.0, 0.024, -0.135), (0.0, 0.022, -0.158)], [0.014, 0.011], rect_mat, segs=16, parent=parent)


if __name__ == "__main__":
    rebuild_all()

