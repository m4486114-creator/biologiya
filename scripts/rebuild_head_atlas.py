import math
import os
import bpy
import bmesh
import mathutils

ROOT = r"C:\Users\One_notebooks\Desktop\MAKTABB"
ASSETS_DIR = os.path.join(ROOT, "assets")
PUBLIC_MODELS_DIR = os.path.join(ROOT, "frontend", "public", "assets", "models")
RENDERS_DIR = os.path.join(ASSETS_DIR, "renders")
os.makedirs(RENDERS_DIR, exist_ok=True)


def make_mat(name, rgba, roughness=0.40, metallic=0.02, blend="OPAQUE", emission=None, emission_strength=0.15):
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
    if emission and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_vcol_mat(name, roughness=0.42):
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


def link_obj(obj):
    if obj.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(obj)
    return obj


def create_ellipsoid(name, center, radii, mat, subdiv=3, rot=(0.0, 0.0, 0.0), deform_fn=None):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    rx, ry, rz = radii
    rot_m = mathutils.Euler(rot, "XYZ").to_matrix()
    cx, cy, cz = center
    for v in bm.verts:
        p = mathutils.Vector((v.co.x * rx, v.co.y * ry, v.co.z * rz))
        if deform_fn:
            p = deform_fn(p, v.co)
        p = rot_m @ p
        v.co = (cx + p.x, cy + p.y, cz + p.z)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(m)
    bm.free()
    for p in m.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, m)
    o.data.materials.append(mat)
    return link_obj(o)


def create_tube(name, points, radii, mat, segs=14):
    bm = bmesh.new()
    rings = []
    n_pts = len(points)
    for i, pt in enumerate(points):
        p = mathutils.Vector(pt)
        if i == 0:
            tan = (mathutils.Vector(points[1]) - p).normalized()
        elif i == n_pts - 1:
            tan = (p - mathutils.Vector(points[-2])).normalized()
        else:
            tan = (mathutils.Vector(points[i + 1]) - mathutils.Vector(points[i - 1])).normalized()
        if tan.length < 1e-6:
            tan = mathutils.Vector((0, 0, 1))
        up = mathutils.Vector((0, 0, 1)) if abs(tan.z) < 0.92 else mathutils.Vector((0, 1, 0))
        sa = tan.cross(up).normalized()
        sb = tan.cross(sa).normalized()
        r = radii[i] if isinstance(radii, (list, tuple)) else radii
        ring = []
        for s in range(segs):
            ang = 2 * math.pi * s / segs
            ring.append(bm.verts.new(p + (sa * math.cos(ang) + sb * math.sin(ang)) * r))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new([rings[i][s], rings[i][ns], rings[i + 1][ns], rings[i + 1][s]])
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(m)
    bm.free()
    for p in m.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, m)
    o.data.materials.append(mat)
    return link_obj(o)


def create_multi_ellipsoids(name, specs, mat, subdiv=2):
    bm = bmesh.new()
    for center, radii, rot in specs:
        tmp = bmesh.new()
        bmesh.ops.create_icosphere(tmp, subdivisions=subdiv, radius=1.0)
        rx, ry, rz = radii
        rot_m = mathutils.Euler(rot, "XYZ").to_matrix()
        cx, cy, cz = center
        vmap = {}
        for v in tmp.verts:
            p = rot_m @ mathutils.Vector((v.co.x * rx, v.co.y * ry, v.co.z * rz))
            vmap[v.index] = bm.verts.new((cx + p.x, cy + p.y, cz + p.z))
        for f in tmp.faces:
            bm.faces.new([vmap[v.index] for v in f.verts])
        tmp.free()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(m)
    bm.free()
    for p in m.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, m)
    o.data.materials.append(mat)
    return link_obj(o)


def create_multi_tubes(name, branches, mat, segs=10):
    bm = bmesh.new()
    for points, radii in branches:
        if len(points) < 2:
            continue
        rings = []
        for i, pt in enumerate(points):
            p = mathutils.Vector(pt)
            if i == 0:
                tan = (mathutils.Vector(points[1]) - p).normalized()
            elif i == len(points) - 1:
                tan = (p - mathutils.Vector(points[-2])).normalized()
            else:
                tan = (mathutils.Vector(points[i + 1]) - mathutils.Vector(points[i - 1])).normalized()
            if tan.length < 1e-6:
                tan = mathutils.Vector((0, 0, 1))
            up = mathutils.Vector((0, 0, 1)) if abs(tan.z) < 0.92 else mathutils.Vector((0, 1, 0))
            sa = tan.cross(up).normalized()
            sb = tan.cross(sa).normalized()
            r = radii[i] if isinstance(radii, (list, tuple)) else radii
            ring = []
            for s in range(segs):
                ang = 2 * math.pi * s / segs
                ring.append(bm.verts.new(p + (sa * math.cos(ang) + sb * math.sin(ang)) * r))
            rings.append(ring)
        for i in range(len(rings) - 1):
            for s in range(segs):
                ns = (s + 1) % segs
                bm.faces.new([rings[i][s], rings[i][ns], rings[i + 1][ns], rings[i + 1][s]])
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(m)
    bm.free()
    for p in m.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, m)
    o.data.materials.append(mat)
    return link_obj(o)


def sculpt_skull_point(nx, ny, nz):
    rx, ry, rz = 0.072, 0.090, 0.078
    x = nx * rx
    y = ny * ry + 0.008
    z = nz * rz + 0.014

    if nz > 0.05 and ny > -0.25:
        x *= 1.0 + 0.05 * math.sin(max(0.0, nz) * math.pi)
    if ny < -0.05 and -0.22 < nz < 0.40:
        temple_w = math.exp(-((abs(nx) - 0.84) ** 2) / 0.14) * math.exp(-((ny + 0.25) ** 2) / 0.18)
        x *= 1.0 - 0.11 * temple_w

    cav = 0.0
    if ny < -0.18:
        ant = min(1.0, (-ny - 0.18) / 0.72)
        ant = ant * ant * (3.0 - 2.0 * ant)

        brow = math.exp(-((nz - 0.13) ** 2) / 0.012) * math.exp(-(x ** 2) / 0.0028) * ant
        y -= 0.009 * brow

        eye_l = math.exp(-((x + 0.028) ** 2) / 0.00022 - ((nz + 0.01) ** 2) / 0.015)
        eye_r = math.exp(-((x - 0.028) ** 2) / 0.00022 - ((nz + 0.01) ** 2) / 0.015)
        orbit = max(eye_l, eye_r) * ant
        y += 0.033 * orbit

        bridge = math.exp(-(x ** 2) / 0.00009 - ((nz - 0.03) ** 2) / 0.009) * ant
        y -= 0.012 * bridge

        nasal_cav = math.exp(-(x ** 2) / 0.00014 - ((nz + 0.22) ** 2) / 0.013) * ant
        y += 0.029 * nasal_cav

        cheek = math.exp(-((abs(x) - 0.050) ** 2) / 0.00024 - ((nz + 0.10) ** 2) / 0.016) * ant
        y -= 0.010 * cheek
        x += math.copysign(0.005 * cheek, x)

        if nz < -0.20:
            sub = min(1.0, (-nz - 0.20) / 0.55)
            sub = sub * sub * (3.0 - 2.0 * sub)
            x *= 1.0 - 0.36 * sub
            arch_proj = math.exp(-(x ** 2) / 0.0011)
            y -= 0.012 * sub * arch_proj
            z = max(z, -0.054)

        cav = min(1.0, max(eye_l, eye_r, nasal_cav * 0.92))

    if nz < -0.45 and ny > -0.15:
        z = max(z, -0.044)

    return mathutils.Vector((x, y, z)), cav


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


def build_head_atlas():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Materials
    bone_vcol_mat = make_vcol_mat("Mat_Head_Bone_VCol", roughness=0.42)
    bone_mat = make_mat("Mat_Head_Bone", (0.87, 0.80, 0.66, 1.0), roughness=0.42)
    skin_mat = make_mat("Mat_Head_Skin", (0.88, 0.69, 0.56, 0.36), roughness=0.52, blend="BLEND")
    muscle_mat = make_mat("Mat_Head_Muscle", (0.72, 0.22, 0.22, 1.0), roughness=0.48)
    cortex_mat = make_mat("Mat_Head_BrainCortex", (0.88, 0.64, 0.58, 1.0), roughness=0.44)
    cereb_mat = make_mat("Mat_Head_Cerebellum", (0.82, 0.54, 0.50, 1.0), roughness=0.48)
    stem_mat = make_mat("Mat_Head_Brainstem", (0.91, 0.83, 0.74, 1.0), roughness=0.40)
    vent_mat = make_mat("Mat_Head_Ventricles", (0.22, 0.74, 0.96, 0.65), roughness=0.22, blend="BLEND")
    meninges_mat = make_mat("Mat_Head_Meninges", (0.78, 0.86, 0.96, 0.18), roughness=0.30, blend="BLEND")
    sclera_mat = make_mat("Mat_Head_EyeSclera", (0.96, 0.96, 0.95, 1.0), roughness=0.20)
    cornea_mat = make_mat("Mat_Head_EyeCornea", (0.85, 0.95, 1.0, 0.42), roughness=0.06, blend="BLEND")
    iris_mat = make_mat("Mat_Head_EyeIris", (0.20, 0.46, 0.68, 1.0), roughness=0.25)
    pupil_mat = make_mat("Mat_Head_EyePupil", (0.04, 0.04, 0.05, 1.0), roughness=0.15)
    lens_mat = make_mat("Mat_Head_EyeLens", (0.90, 0.94, 0.98, 0.75), roughness=0.12, blend="BLEND")
    retina_mat = make_mat("Mat_Head_EyeRetina", (0.82, 0.36, 0.24, 1.0), roughness=0.38)
    nerve_mat = make_mat("Mat_Head_Nerve", (0.94, 0.80, 0.24, 1.0), roughness=0.32, emission=(0.94, 0.80, 0.24, 1.0), emission_strength=0.14)
    artery_mat = make_mat("Mat_Head_Artery", (0.82, 0.14, 0.16, 1.0), roughness=0.30)
    vein_mat = make_mat("Mat_Head_Vein", (0.18, 0.36, 0.78, 1.0), roughness=0.32)
    enamel_mat = make_mat("Mat_Head_Enamel", (0.95, 0.93, 0.87, 1.0), roughness=0.16)
    dentin_mat = make_mat("Mat_Head_Dentin", (0.90, 0.82, 0.58, 1.0), roughness=0.30)
    pulp_mat = make_mat("Mat_Head_Pulp", (0.84, 0.28, 0.30, 1.0), roughness=0.35)
    gum_mat = make_mat("Mat_Head_Gums", (0.82, 0.44, 0.48, 1.0), roughness=0.38)
    tongue_mat = make_mat("Mat_Head_Tongue", (0.80, 0.36, 0.40, 1.0), roughness=0.45)
    mucosa_mat = make_mat("Mat_Head_Mucosa", (0.84, 0.48, 0.48, 1.0), roughness=0.42)
    ear_cart_mat = make_mat("Mat_Head_EarCartilage", (0.86, 0.68, 0.56, 1.0), roughness=0.46)
    ossicle_mat = make_mat("Mat_Head_Ossicles", (0.92, 0.88, 0.76, 1.0), roughness=0.32)
    cochlea_mat = make_mat("Mat_Head_Cochlea", (0.76, 0.66, 0.86, 1.0), roughness=0.30)
    gland_mat = make_mat("Mat_Head_Gland", (0.88, 0.56, 0.48, 1.0), roughness=0.40)

    # =========================================================================
    # 1. SKULL CRANIUM & FACIAL BONES (Unified normal-transferred smooth mesh)
    # =========================================================================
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
    ref_obj = link_obj(bpy.data.objects.new("_Skull_Unified_Ref", mesh_ref))

    groups = {}
    for f in bm_full.faces:
        avg_dir = sum((vert_dirs[v.index] for v in f.verts), mathutils.Vector()) / len(f.verts)
        groups.setdefault(classify_cranium_quad(avg_dir.normalized()), []).append(f)

    for bname, faces in groups.items():
        bm_sub = bmesh.new()
        col_layer = bm_sub.loops.layers.color.new("Col")
        vmap = {}
        for f in faces:
            nvs = []
            for v in f.verts:
                if v.index not in vmap:
                    vmap[v.index] = bm_sub.verts.new(v.co)
                nvs.append(vmap[v.index])
            nf = bm_sub.faces.new(nvs)
            for loop, orig_v in zip(nf.loops, f.verts):
                cav = vert_cav[orig_v.index]
                shade = 1.0 - 0.74 * (cav ** 1.4)
                loop[col_layer] = (0.87 * shade, 0.80 * shade, 0.66 * shade, 1.0)
        bmesh.ops.recalc_face_normals(bm_sub, faces=bm_sub.faces)
        m = bpy.data.meshes.new(bname + "_Mesh")
        bm_sub.to_mesh(m)
        bm_sub.free()
        for p in m.polygons:
            p.use_smooth = True
        o = link_obj(bpy.data.objects.new(bname, m))
        o.data.materials.append(bone_vcol_mat)
        mod = o.modifiers.new("NormalTransfer", "DATA_TRANSFER")
        mod.object = ref_obj
        mod.use_loop_data = True
        mod.data_types_loops = {"CUSTOM_NORMAL"}
        mod.loop_mapping = "NEAREST_POLYNOR"
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)

    bpy.data.objects.remove(ref_obj, do_unlink=True)
    bpy.data.meshes.remove(mesh_ref)
    bm_full.free()

    # Additional facial & orbital bones
    create_ellipsoid("Head_Bone_Palatine", (0.0, -0.026, -0.038), (0.018, 0.018, 0.003), bone_mat, subdiv=2)
    create_ellipsoid("Head_Bone_Vomer", (0.0, -0.032, -0.022), (0.002, 0.015, 0.014), bone_mat, subdiv=2)
    create_multi_ellipsoids(
        "Head_Bone_InferiorConcha",
        [((-0.008, -0.038, -0.024), (0.003, 0.014, 0.005), (0, 0, 0)),
         ((0.008, -0.038, -0.024), (0.003, 0.014, 0.005), (0, 0, 0))],
        bone_mat,
        subdiv=2,
    )
    create_multi_ellipsoids(
        "Head_Bone_OrbitWall",
        [((-0.028, -0.024, 0.012), (0.015, 0.014, 0.013), (0, 0, 0)),
         ((0.028, -0.024, 0.012), (0.015, 0.014, 0.013), (0, 0, 0))],
        make_mat("Mat_Head_OrbitCavity", (0.28, 0.24, 0.20, 1.0), roughness=0.65),
        subdiv=2,
    )

    # Mandible (TMJ condyle -> ramus -> angle -> body -> chin)
    mand_pts = [
        (0.050, 0.004, -0.018), (0.049, 0.000, -0.042), (0.046, -0.012, -0.066),
        (0.037, -0.034, -0.079), (0.019, -0.055, -0.084), (0.000, -0.062, -0.085),
        (-0.019, -0.055, -0.084), (-0.037, -0.034, -0.079), (-0.046, -0.012, -0.066),
        (-0.049, 0.000, -0.042), (-0.050, 0.004, -0.018),
    ]
    mand_radii = [0.0055, 0.0075, 0.0085, 0.0085, 0.0085, 0.0095, 0.0085, 0.0085, 0.0085, 0.0075, 0.0055]
    create_tube("Head_Bone_Mandible", mand_pts, mand_radii, bone_mat, segs=20)

    # =========================================================================
    # 2. TEETH (Incisors, Canines, Premolars, Molars + Enamel/Dentin/Pulp/Roots)
    # =========================================================================
    inc_specs, can_specs, pre_specs, mol_specs = [], [], [], []
    root_specs, dentin_specs, pulp_specs = [], [], []

    for z_crown, root_dir in [(-0.052, 0.009), (-0.072, -0.009)]:
        for idx in range(14):
            u = (idx - 6.5) / 6.5
            ang = u * 1.16
            x = math.sin(ang) * 0.0235
            y = -0.061 + (1.0 - math.cos(ang)) * 0.034
            d_mid = abs(idx - 6.5)
            if d_mid < 1.8:
                inc_specs.append(((x, y, z_crown), (0.0023, 0.0016, 0.0045), (0, 0, 0)))
            elif d_mid < 2.8:
                can_specs.append(((x, y, z_crown), (0.0025, 0.0020, 0.0050), (0, 0, 0)))
            elif d_mid < 4.8:
                pre_specs.append(((x, y, z_crown), (0.0028, 0.0024, 0.0044), (0, 0, 0)))
            else:
                mol_specs.append(((x, y, z_crown), (0.0033, 0.0029, 0.0042), (0, 0, 0)))
            root_specs.append(((x, y, z_crown + root_dir), (0.0014, 0.0014, 0.0055), (0, 0, 0)))
            dentin_specs.append(((x, y, z_crown), (0.0018, 0.0014, 0.0034), (0, 0, 0)))
            pulp_specs.append(((x, y, z_crown + root_dir * 0.25), (0.0008, 0.0008, 0.0036), (0, 0, 0)))

    create_multi_ellipsoids("Head_Tooth_Incisors", inc_specs, enamel_mat, subdiv=2)
    create_multi_ellipsoids("Head_Tooth_Canines", can_specs, enamel_mat, subdiv=2)
    create_multi_ellipsoids("Head_Tooth_Premolars", pre_specs, enamel_mat, subdiv=2)
    create_multi_ellipsoids("Head_Tooth_Molars", mol_specs, enamel_mat, subdiv=2)
    create_multi_ellipsoids("Head_Tooth_Roots", root_specs, dentin_mat, subdiv=1)
    create_multi_ellipsoids("Head_Tooth_Dentin", dentin_specs, dentin_mat, subdiv=1)
    create_multi_ellipsoids("Head_Tooth_Pulp", pulp_specs, pulp_mat, subdiv=1)

    # =========================================================================
    # 3. BRAIN & MENINGES (Anatomically seated inside cranial vault)
    # =========================================================================
    def gyri_deform(p, u):
        return p * (1.0 + 0.035 * math.sin(u.x * 14.0) * math.cos(u.y * 12.0) * math.sin(u.z * 12.0))

    create_ellipsoid("Head_Brain_FrontalLobe", (0.0, -0.024, 0.030), (0.048, 0.034, 0.032), cortex_mat, subdiv=3, deform_fn=gyri_deform)
    create_ellipsoid("Head_Brain_ParietalLobe", (0.0, 0.018, 0.042), (0.052, 0.032, 0.028), cortex_mat, subdiv=3, deform_fn=gyri_deform)
    create_multi_ellipsoids(
        "Head_Brain_TemporalLobe",
        [((-0.042, 0.002, 0.006), (0.018, 0.028, 0.018), (0.2, 0, 0)),
         ((0.042, 0.002, 0.006), (0.018, 0.028, 0.018), (0.2, 0, 0))],
        cortex_mat,
        subdiv=3,
    )
    create_ellipsoid("Head_Brain_OccipitalLobe", (0.0, 0.052, 0.016), (0.042, 0.024, 0.024), cortex_mat, subdiv=3, deform_fn=gyri_deform)
    create_ellipsoid("Head_Brain_Cerebellum", (0.0, 0.042, -0.020), (0.038, 0.022, 0.018), cereb_mat, subdiv=3)
    create_tube("Head_Brain_Brainstem", [(0.0, 0.006, 0.004), (0.0, 0.008, -0.016), (0.0, 0.012, -0.042)], [0.010, 0.012, 0.0075], stem_mat, segs=14)
    create_ellipsoid("Head_Brain_Diencephalon", (0.0, 0.004, 0.012), (0.015, 0.015, 0.012), stem_mat, subdiv=2)
    create_ellipsoid("Head_Brain_Pituitary", (0.0, -0.012, -0.008), (0.0045, 0.005, 0.004), gland_mat, subdiv=2)
    create_tube("Head_Brain_CorpusCallosum", [(0.0, -0.020, 0.022), (0.0, 0.004, 0.028), (0.0, 0.026, 0.020)], [0.008, 0.009, 0.008], stem_mat, segs=12)
    create_multi_tubes(
        "Head_Brain_Ventricles",
        [([(-0.012, -0.012, 0.022), (-0.014, 0.014, 0.024)], [0.005, 0.006]),
         ([(0.012, -0.012, 0.022), (0.014, 0.014, 0.024)], [0.005, 0.006])],
        vent_mat,
        segs=8,
    )
    create_ellipsoid("Head_Brain_Meninges", (0.0, 0.006, 0.018), (0.058, 0.072, 0.052), meninges_mat, subdiv=3)

    # =========================================================================
    # 4. EYE ANATOMY (Properly recessed inside orbits, hidden in skull mode)
    # =========================================================================
    eye_y = -0.045
    eye_z = 0.012
    create_multi_ellipsoids("Head_Eye_Sclera", [((-0.028, eye_y, eye_z), (0.0105, 0.0105, 0.0105), (0, 0, 0)), ((0.028, eye_y, eye_z), (0.0105, 0.0105, 0.0105), (0, 0, 0))], sclera_mat, subdiv=3)
    create_multi_ellipsoids("Head_Eye_Cornea", [((-0.028, eye_y - 0.0085, eye_z), (0.0062, 0.0038, 0.0062), (0, 0, 0)), ((0.028, eye_y - 0.0085, eye_z), (0.0062, 0.0038, 0.0062), (0, 0, 0))], cornea_mat, subdiv=2)
    create_multi_ellipsoids("Head_Eye_Iris", [((-0.028, eye_y - 0.0082, eye_z), (0.0052, 0.0018, 0.0052), (0, 0, 0)), ((0.028, eye_y - 0.0082, eye_z), (0.0052, 0.0018, 0.0052), (0, 0, 0))], iris_mat, subdiv=2)
    create_multi_ellipsoids("Head_Eye_Pupil", [((-0.028, eye_y - 0.0092, eye_z), (0.0023, 0.0012, 0.0023), (0, 0, 0)), ((0.028, eye_y - 0.0092, eye_z), (0.0023, 0.0012, 0.0023), (0, 0, 0))], pupil_mat, subdiv=2)
    create_multi_ellipsoids("Head_Eye_Lens", [((-0.028, eye_y - 0.0045, eye_z), (0.0042, 0.0024, 0.0042), (0, 0, 0)), ((0.028, eye_y - 0.0045, eye_z), (0.0042, 0.0024, 0.0042), (0, 0, 0))], lens_mat, subdiv=2)
    create_multi_ellipsoids("Head_Eye_Retina", [((-0.028, eye_y + 0.003, eye_z), (0.0082, 0.0072, 0.0082), (0, 0, 0)), ((0.028, eye_y + 0.003, eye_z), (0.0082, 0.0072, 0.0082), (0, 0, 0))], retina_mat, subdiv=2)
    create_multi_tubes(
        "Head_Eye_Muscles",
        [([(-0.028, eye_y, eye_z + 0.009), (-0.022, -0.022, 0.010)], [0.0022, 0.0018]),
         ([(-0.028, eye_y, eye_z - 0.009), (-0.022, -0.022, 0.008)], [0.0022, 0.0018]),
         ([(0.028, eye_y, eye_z + 0.009), (0.022, -0.022, 0.010)], [0.0022, 0.0018]),
         ([(0.028, eye_y, eye_z - 0.009), (0.022, -0.022, 0.008)], [0.0022, 0.0018])],
        muscle_mat,
        segs=8,
    )
    create_multi_tubes(
        "Head_Eye_OpticNerve",
        [([(-0.028, eye_y + 0.009, eye_z), (-0.014, -0.020, 0.008), (0.0, -0.012, 0.006)], [0.0025, 0.0022, 0.0020]),
         ([(0.028, eye_y + 0.009, eye_z), (0.014, -0.020, 0.008), (0.0, -0.012, 0.006)], [0.0025, 0.0022, 0.0020])],
        nerve_mat,
        segs=8,
    )
    create_multi_ellipsoids(
        "Head_Eye_Lacrimal",
        [((-0.038, eye_y - 0.002, eye_z + 0.009), (0.004, 0.003, 0.003), (0, 0, 0)),
         ((0.038, eye_y - 0.002, eye_z + 0.009), (0.004, 0.003, 0.003), (0, 0, 0))],
        gland_mat,
        subdiv=2,
    )

    # =========================================================================
    # 5. NOSE, ORAL CAVITY, TONGUE & SALIVARY GLANDS
    # =========================================================================
    create_ellipsoid("Head_Nose_Septum", (0.0, -0.048, -0.014), (0.0018, 0.016, 0.013), mucosa_mat, subdiv=2)
    create_multi_ellipsoids(
        "Head_Nose_Conchae",
        [((-0.007, -0.044, -0.016), (0.003, 0.014, 0.008), (0, 0, 0)),
         ((0.007, -0.044, -0.016), (0.003, 0.014, 0.008), (0, 0, 0))],
        mucosa_mat,
        subdiv=2,
    )
    create_ellipsoid("Head_Nose_Olfactory", (0.0, -0.042, 0.001), (0.008, 0.012, 0.003), nerve_mat, subdiv=2)
    create_multi_ellipsoids(
        "Head_Nose_Sinuses",
        [((-0.014, -0.056, 0.026), (0.009, 0.006, 0.008), (0, 0, 0)),
         ((0.014, -0.056, 0.026), (0.009, 0.006, 0.008), (0, 0, 0)),
         ((-0.024, -0.044, -0.022), (0.010, 0.011, 0.010), (0, 0, 0)),
         ((0.024, -0.044, -0.022), (0.010, 0.011, 0.010), (0, 0, 0))],
        make_mat("Mat_Head_Sinus", (0.35, 0.65, 0.86, 0.45), roughness=0.30, blend="BLEND"),
        subdiv=2,
    )

    create_ellipsoid("Head_Mouth_HardPalate", (0.0, -0.040, -0.043), (0.018, 0.018, 0.003), mucosa_mat, subdiv=2)
    create_ellipsoid("Head_Mouth_SoftPalate", (0.0, -0.018, -0.046), (0.016, 0.012, 0.003), mucosa_mat, subdiv=2)
    # Tongue neatly inside mandibular arch, BELOW tooth occlusal plane
    create_ellipsoid("Head_Mouth_Tongue", (0.0, -0.036, -0.070), (0.014, 0.020, 0.007), tongue_mat, subdiv=3)
    # Smooth gum arches hugging roots
    gum_pts_u = [(math.sin(u * 1.15) * 0.0235, -0.061 + (1.0 - math.cos(u * 1.15)) * 0.034, -0.048) for u in [i / 10.0 for i in range(-10, 11)]]
    gum_pts_l = [(math.sin(u * 1.15) * 0.0235, -0.061 + (1.0 - math.cos(u * 1.15)) * 0.034, -0.076) for u in [i / 10.0 for i in range(-10, 11)]]
    create_multi_tubes("Head_Mouth_Gums", [(gum_pts_u, 0.0042), (gum_pts_l, 0.0042)], gum_mat, segs=10)
    create_multi_ellipsoids(
        "Head_Mouth_SalivaryGlands",
        [((-0.056, -0.008, -0.050), (0.009, 0.012, 0.014), (0, 0, 0)),
         ((0.056, -0.008, -0.050), (0.009, 0.012, 0.014), (0, 0, 0)),
         ((-0.026, -0.032, -0.082), (0.008, 0.010, 0.006), (0, 0, 0)),
         ((0.026, -0.032, -0.082), (0.008, 0.010, 0.006), (0, 0, 0))],
        gland_mat,
        subdiv=2,
    )

    # =========================================================================
    # 6. EAR & AUDITORY APPARATUS (Left & Right temporal region)
    # =========================================================================
    create_multi_ellipsoids(
        "Head_Ear_Auricle",
        [((-0.075, 0.012, -0.004), (0.006, 0.016, 0.024), (0.0, -0.2, 0.0)),
         ((0.075, 0.012, -0.004), (0.006, 0.016, 0.024), (0.0, 0.2, 0.0))],
        ear_cart_mat,
        subdiv=3,
    )
    create_multi_tubes(
        "Head_Ear_Canal",
        [([(-0.070, 0.010, -0.006), (-0.048, 0.010, -0.006)], 0.0035),
         ([(0.070, 0.010, -0.006), (0.048, 0.010, -0.006)], 0.0035)],
        mucosa_mat,
        segs=10,
    )
    create_multi_ellipsoids(
        "Head_Ear_TympanicMembrane",
        [((-0.048, 0.010, -0.006), (0.0012, 0.0045, 0.0045), (0, 0, 0)),
         ((0.048, 0.010, -0.006), (0.0012, 0.0045, 0.0045), (0, 0, 0))],
        meninges_mat,
        subdiv=2,
    )
    create_multi_ellipsoids(
        "Head_Ear_Ossicles",
        [((-0.045, 0.010, -0.005), (0.003, 0.002, 0.002), (0, 0, 0)),
         ((0.045, 0.010, -0.005), (0.003, 0.002, 0.002), (0, 0, 0))],
        ossicle_mat,
        subdiv=2,
    )
    create_multi_ellipsoids(
        "Head_Ear_Cochlea",
        [((-0.038, 0.010, -0.006), (0.0045, 0.0045, 0.0045), (0, 0, 0)),
         ((0.038, 0.010, -0.006), (0.0045, 0.0045, 0.0045), (0, 0, 0))],
        cochlea_mat,
        subdiv=2,
    )
    create_multi_tubes(
        "Head_Ear_VestibulocochlearNerve",
        [([(-0.036, 0.010, -0.006), (-0.012, 0.010, -0.014)], 0.0020),
         ([(0.036, 0.010, -0.006), (0.012, 0.010, -0.014)], 0.0020)],
        nerve_mat,
        segs=8,
    )

    # =========================================================================
    # 7. HEAD & NECK MUSCLES + SKIN CONTOUR
    # =========================================================================
    create_ellipsoid("Head_Muscle_Frontalis", (0.0, -0.068, 0.044), (0.042, 0.012, 0.018), muscle_mat, subdiv=3)
    create_multi_ellipsoids(
        "Head_Muscle_OrbicularisOculi",
        [((-0.028, -0.066, 0.012), (0.017, 0.005, 0.013), (0, 0, 0)),
         ((0.028, -0.066, 0.012), (0.017, 0.005, 0.013), (0, 0, 0))],
        muscle_mat,
        subdiv=2,
    )
    create_ellipsoid("Head_Muscle_OrbicularisOris", (0.0, -0.072, -0.062), (0.022, 0.006, 0.012), muscle_mat, subdiv=2)
    create_multi_tubes(
        "Head_Muscle_Zygomaticus",
        [([(-0.044, -0.056, -0.014), (-0.022, -0.068, -0.056)], 0.0045),
         ([(0.044, -0.056, -0.014), (0.022, -0.068, -0.056)], 0.0045)],
        muscle_mat,
        segs=8,
    )
    create_multi_ellipsoids(
        "Head_Muscle_Masseter",
        [((-0.050, -0.024, -0.054), (0.009, 0.016, 0.022), (0.15, 0, 0)),
         ((0.050, -0.024, -0.054), (0.009, 0.016, 0.022), (0.15, 0, 0))],
        muscle_mat,
        subdiv=3,
    )
    create_multi_ellipsoids(
        "Head_Muscle_Temporalis",
        [((-0.058, 0.002, 0.014), (0.008, 0.028, 0.026), (0, 0, 0)),
         ((0.058, 0.002, 0.014), (0.008, 0.028, 0.026), (0, 0, 0))],
        muscle_mat,
        subdiv=3,
    )
    create_multi_tubes(
        "Head_Muscle_Sternocleidomastoid",
        [([(-0.048, 0.024, -0.025), (-0.024, -0.020, -0.145)], [0.009, 0.007]),
         ([(0.048, 0.024, -0.025), (0.024, -0.020, -0.145)], [0.009, 0.007])],
        muscle_mat,
        segs=10,
    )

    # Smooth translucent external head & neck contour
    create_ellipsoid("Head_Skin_HeadNeck", (0.0, 0.004, 0.002), (0.082, 0.100, 0.102), skin_mat, subdiv=4)

    # =========================================================================
    # 8. NECK INTEGRATION, CRANIAL NERVES & VESSELS
    # =========================================================================
    cerv_specs = [((0.0, 0.018, -0.055 - i * 0.016), (0.018, 0.016, 0.007), (0, 0, 0)) for i in range(7)]
    create_multi_ellipsoids("Head_Neck_CervicalSpine", cerv_specs, bone_mat, subdiv=2)
    create_tube("Head_Neck_SpinalCord", [(0.0, 0.012, -0.042), (0.0, 0.020, -0.155)], [0.0065, 0.006], nerve_mat, segs=12)
    create_tube("Head_Neck_PharynxLarynx", [(0.0, -0.008, -0.048), (0.0, -0.012, -0.155)], [0.013, 0.011], mucosa_mat, segs=14)

    create_multi_tubes(
        "Head_Nerve_Cranial",
        [([(0.0, 0.004, -0.012), (-0.032, -0.046, -0.020)], 0.0022),
         ([(0.0, 0.004, -0.012), (0.032, -0.046, -0.020)], 0.0022),
         ([(-0.014, 0.012, -0.024), (-0.046, -0.024, -0.048)], 0.0020),
         ([(0.014, 0.012, -0.024), (0.046, -0.024, -0.048)], 0.0020)],
        nerve_mat,
        segs=8,
    )
    create_multi_tubes(
        "Head_Vessel_Carotid",
        [([(-0.022, -0.002, -0.155), (-0.024, -0.002, -0.045), (-0.018, 0.002, 0.004)], 0.0038),
         ([(0.022, -0.002, -0.155), (0.024, -0.002, -0.045), (0.018, 0.002, 0.004)], 0.0038)],
        artery_mat,
        segs=10,
    )
    create_multi_tubes(
        "Head_Vessel_Jugular",
        [([(-0.030, 0.004, -0.155), (-0.032, 0.004, -0.045), (-0.024, 0.008, -0.005)], 0.0044),
         ([(0.030, 0.004, -0.155), (0.032, 0.004, -0.045), (0.024, 0.008, -0.005)], 0.0044)],
        vein_mat,
        segs=10,
    )


def export_and_render():
    build_head_atlas()
    head_blend = os.path.join(ASSETS_DIR, "head_deep.blend")
    bpy.ops.wm.save_as_mainfile(filepath=head_blend)

    for path in [
        os.path.join(ASSETS_DIR, "models", "regions", "head_deep.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "regions", "head_deep.glb"),
    ]:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=False, export_apply=True, export_materials="EXPORT")

    # Export pure anatomical skull.glb (only Head_Bone_* + Head_Tooth_* + Head_Neck_CervicalSpine, NO eyeballs/tongue!)
    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.data.objects:
        if o.name.startswith("Head_Bone_") or o.name.startswith("Head_Tooth_") or o.name == "Head_Neck_CervicalSpine":
            o.select_set(True)
    for path in [
        os.path.join(ASSETS_DIR, "models", "bones", "skull.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "bones", "skull.glb"),
    ]:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_materials="EXPORT")

    # Render clean skull preview (3/4 front view)
    for o in bpy.data.objects:
        if not (o.name.startswith("Head_Bone_") or o.name.startswith("Head_Tooth_") or o.name == "Head_Neck_CervicalSpine"):
            o.hide_render = True

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 960
    if not scene.world:
        scene.world = bpy.data.worlds.new("World")
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.03, 0.05, 0.09, 1.0)
    cam_d = bpy.data.cameras.new("Preview_Cam")
    cam_o = link_obj(bpy.data.objects.new("Preview_Cam", cam_d))
    cam_o.location = (0.14, -0.34, 0.02)
    cam_o.rotation_euler = (mathutils.Vector((0.0, 0.0, -0.02)) - cam_o.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_o
    ld = bpy.data.lights.new("Preview_Key", type="POINT")
    ld.energy = 140.0
    lo = link_obj(bpy.data.objects.new("Preview_Key", ld))
    lo.location = (0.6, -1.2, 0.8)
    scene.render.filepath = os.path.join(RENDERS_DIR, "head_atlas_skull.png")
    bpy.ops.render.render(write_still=True)
    print("HEAD ATLAS REBUILD COMPLETE")


if __name__ == "__main__":
    export_and_render()

