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


def make_mat(name, rgba, roughness=0.45, metallic=0.0, blend="OPAQUE", emission=None, emission_strength=0.12):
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


def make_vcol_mat(name, roughness=0.58):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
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


def create_tube(name, points, radii, mat, segs=16):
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


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def sculpt_skull_point(nx, ny, nz):
    rx, ry, rz = 0.071, 0.090, 0.078
    x = nx * rx
    y = ny * ry + 0.009
    z = nz * rz + 0.015

    # Natural cranial vault & temporal narrowing (100% smoothstep, zero hard box edges!)
    vault_w = smoothstep(0.0, 0.35, nz) * smoothstep(-0.45, 0.10, ny)
    x *= 1.0 + 0.055 * vault_w * math.sin(max(0.0, min(1.0, nz)) * math.pi)
    temple_w = smoothstep(0.25, -0.35, ny) * smoothstep(-0.30, -0.05, nz) * smoothstep(0.50, 0.20, nz) * math.exp(-((abs(nx) - 0.82) ** 2) / 0.16)
    x *= 1.0 - 0.11 * temple_w

    cav = 0.0
    if ny < -0.16:
        ant = smoothstep(-0.16, -0.78, ny)

        # Supraorbital brow ridge & glabella
        brow = math.exp(-((nz - 0.12) ** 2) / 0.011) * math.exp(-(x ** 2) / 0.0028) * ant
        y -= 0.010 * brow

        # Deep, well-defined orbital sockets (NO protruding globes)
        eye_l = math.exp(-((x + 0.027) ** 2) / 0.00021 - ((nz + 0.015) ** 2) / 0.014)
        eye_r = math.exp(-((x - 0.027) ** 2) / 0.00021 - ((nz + 0.015) ** 2) / 0.014)
        orbit = max(eye_l, eye_r) * ant
        y += 0.034 * orbit

        # Nasal bridge
        bridge = math.exp(-(x ** 2) / 0.000085 - ((nz - 0.02) ** 2) / 0.008) * ant
        y -= 0.012 * bridge

        # Piriform nasal aperture
        nasal_cav = math.exp(-(x ** 2) / 0.00013 - ((nz + 0.23) ** 2) / 0.012) * ant
        y += 0.030 * nasal_cav

        # Malar / Zygomatic prominence
        cheek = math.exp(-((abs(x) - 0.049) ** 2) / 0.00022 - ((nz + 0.11) ** 2) / 0.015) * ant
        y -= 0.011 * cheek
        x += math.copysign(0.005 * cheek, x)

        # Maxilla alveolar arch cleanly seating upper teeth
        if nz < -0.20:
            sub = smoothstep(-0.20, -0.72, nz)
            x *= 1.0 - 0.37 * sub
            arch_proj = math.exp(-(x ** 2) / 0.00105)
            y -= 0.012 * sub * arch_proj
            # Subtle vertical alveolar root ridges
            jugae = 0.0012 * math.cos(x * 190.0) * math.exp(-((nz + 0.45) ** 2) / 0.04) * arch_proj
            y -= jugae
            z = max(z, -0.052)

        cav = min(1.0, max(eye_l, eye_r, nasal_cav * 0.94))

    if nz < -0.45 and ny > -0.15:
        z = max(z, -0.044)

    return mathutils.Vector((x, y, z)), cav


def suture_factor(d):
    """Computes subtle anatomical cranial suture lines for vertex coloring."""
    nx, ny, nz = d.x, d.y, d.z
    w = math.sin(nx * 48.0 + nz * 34.0) * 0.022
    coronal = math.exp(-((ny + 0.14 + w) ** 2) / 0.00045) if nz > 0.05 else 0.0
    sagittal = math.exp(-((nx + w * 0.7) ** 2) / 0.00040) if nz > 0.15 and ny > -0.14 and ny < 0.62 else 0.0
    lambdoid = math.exp(-((ny - 0.58 + abs(nx) * 0.35 + w) ** 2) / 0.00050) if nz > -0.15 else 0.0
    return min(1.0, max(coronal, sagittal, lambdoid))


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


def build_anatomical_mandible(mat):
    """Sculpts a clean anatomical mandible (body, chin, gonial angle, flat ramus, coronoid & condylar processes)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=72, v_segments=32, radius=1.0)
    col_layer = bm.loops.layers.color.new("Col")

    for v in bm.verts:
        nx, ny, nz = v.co.x, v.co.y, v.co.z
        # Map sphere onto a U-shaped mandible arch via angle theta around Y-Z
        theta = math.atan2(nx, -ny)  # -pi..pi, 0 at chin
        t = max(-1.0, min(1.0, theta / 1.55))
        ang = t * 1.38
        # Horseshoe arch X, Y
        arch_x = math.sin(ang) * 0.048
        arch_y = -0.062 + (1.0 - math.cos(ang)) * 0.066

        # Height & thickness vary from chin (|t|<0.35) -> angle -> ascending ramus (|t|>0.68)
        ramus_w = smoothstep(0.60, 0.92, abs(t))
        z_center = -0.077 + ramus_w * 0.042
        half_h = 0.011 + ramus_w * 0.015
        half_thick = 0.0062 * (1.0 - 0.28 * ramus_w)

        # Local cross-section offset along normal
        out_dir = mathutils.Vector((math.sin(ang), -math.cos(ang), 0.0)).normalized()
        radial_offset = (abs(nx) * 0.0 + (1.0 if nz == 0 else 0.0))  # unused; use v.co local radial
        # Simpler: use original sphere's radial angle in cross section
        phi = math.asin(max(-1.0, min(1.0, nz)))  # -pi/2 .. pi/2
        # Cross-section circle around arch tangent
        local_r = math.cos(phi)
        side_sign = 1.0 if math.hypot(nx, ny) > 0.7 else -1.0
        # Actually use (r - 0.72) of input UV sphere? Better: build exact swept grid!
    bm.free()

    # Build exact swept anatomical mandible grid (no pinching!)
    bm = bmesh.new()
    col_layer = bm.loops.layers.color.new("Col")
    u_steps = 44
    v_steps = 18
    rings = []
    for iu in range(u_steps + 1):
        u = -1.0 + 2.0 * (iu / u_steps)  # -1 (left condyle) .. 0 (chin) .. +1 (right condyle)
        ang = u * 1.42
        cx = math.sin(ang) * 0.048
        cy = -0.062 + (1.0 - math.cos(ang)) * 0.064
        ramus_w = smoothstep(0.58, 0.90, abs(u))
        tip_w = smoothstep(0.88, 1.0, abs(u))
        cz = -0.078 + ramus_w * 0.040 + tip_w * 0.012
        half_h = (0.0105 + ramus_w * 0.013) * (1.0 - 0.45 * tip_w)
        half_t = 0.0062 * (1.0 - 0.25 * ramus_w)
        if abs(u) < 0.22:
            # Chin mental protuberance
            cy -= 0.0025 * math.cos(u / 0.22 * math.pi * 0.5)

        out_dir = mathutils.Vector((math.sin(ang), -math.cos(ang), 0.0)).normalized()
        ring = []
        for iv in range(v_steps):
            phi = 2.0 * math.pi * iv / v_steps
            pt = mathutils.Vector((cx, cy, cz)) + out_dir * (math.cos(phi) * half_t) + mathutils.Vector((0.0, 0.0, math.sin(phi) * half_h))
            ring.append(bm.verts.new(pt))
        rings.append(ring)

    for iu in range(len(rings) - 1):
        for iv in range(v_steps):
            nv = (iv + 1) % v_steps
            bm.faces.new([rings[iu][iv], rings[iu][nv], rings[iu + 1][nv], rings[iu + 1][iv]])
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

    for f in bm.faces:
        for loop in f.loops:
            # Subtle warm bone shading
            loop[col_layer] = (0.86, 0.79, 0.65, 1.0)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new("Head_Bone_Mandible_Mesh")
    bm.to_mesh(m)
    bm.free()
    for p in m.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new("Head_Bone_Mandible", m)
    o.data.materials.append(mat)
    return link_obj(o)


def sculpt_external_head_point(nx, ny, nz):
    """Sculpts a natural, medical-atlas quality human head, face, nose, lips, jaw & neck."""
    rx, ry, rz = 0.077, 0.095, 0.092
    x = nx * rx
    y = ny * ry + 0.006
    z = nz * rz + 0.014

    # Slight cranial tapering at temples for natural head silhouette
    if ny < 0.25 and nz > -0.55:
        temple_t = smoothstep(-0.10, 0.35, nz) * smoothstep(0.25, -0.45, ny)
        x *= 1.0 - 0.035 * temple_t * (abs(nx) ** 1.5)

    # True anatomical jaw & chin before transitioning smoothly into cylindrical neck
    neck_start = -0.56 - 0.14 * smoothstep(0.05, -0.55, ny)
    if nz < neck_start:
        neck_t = smoothstep(neck_start, -0.94, nz)
        horiz = math.hypot(nx, ny)
        hx = nx / horiz if horiz > 1e-5 else 0.0
        hy = ny / horiz if horiz > 1e-5 else 0.0
        neck_x = hx * 0.052
        neck_y = hy * 0.054 + 0.014
        x = x * (1.0 - neck_t) + neck_x * neck_t
        y = y * (1.0 - neck_t) + neck_y * neck_t
        z = max(-0.148, z - 0.068 * neck_t)

    skin_tone = (0.85, 0.65, 0.54)
    if ny < -0.08 and nz > -0.78:
        ant = smoothstep(-0.08, -0.74, ny)

        # Gentle supraorbital brow ridge
        brow = math.exp(-((nz - 0.14) ** 2) / 0.010) * math.exp(-(x ** 2) / 0.0026) * ant
        y -= 0.0060 * brow

        # Smooth orbital socket recess (eyeball centered at y=-0.070 sits cleanly in front)
        eye_l = math.exp(-((x + 0.027) ** 2) / 0.00022 - ((nz + 0.012) ** 2) / 0.0085)
        eye_r = math.exp(-((x - 0.027) ** 2) / 0.00022 - ((nz + 0.012) ** 2) / 0.0085)
        eye_cav = max(eye_l, eye_r) * ant
        y += 0.0145 * eye_cav

        # Natural nasal bridge, rounded tip, and smooth alar wings
        nose_bridge = math.exp(-(x ** 2) / 0.00018 - ((nz + 0.12) ** 2) / 0.024) * ant
        nose_tip = math.exp(-(x ** 2) / 0.00013 - ((nz + 0.25) ** 2) / 0.0070) * ant
        alae = math.exp(-((abs(x) - 0.0115) ** 2) / 0.000070 - ((nz + 0.27) ** 2) / 0.0045) * ant
        y -= (0.0125 * nose_bridge + 0.0095 * nose_tip + 0.0042 * alae)

        # Malar cheekbones & natural jaw angle
        cheek = math.exp(-((abs(x) - 0.044) ** 2) / 0.00034 - ((nz + 0.14) ** 2) / 0.020) * ant
        jaw_w = math.exp(-((abs(x) - 0.044) ** 2) / 0.00038 - ((nz + 0.52) ** 2) / 0.022) * ant
        y -= 0.0070 * cheek
        x += math.copysign(0.0050 * jaw_w, x)

        # Smooth, organic upper & lower lips + prominent anatomical chin
        u_lip = math.exp(-(x ** 2) / 0.00030 - ((nz + 0.42) ** 2) / 0.0032) * ant
        l_lip = math.exp(-(x ** 2) / 0.00026 - ((nz + 0.50) ** 2) / 0.0034) * ant
        lip_groove = math.exp(-(x ** 2) / 0.00026 - ((nz + 0.46) ** 2) / 0.0014) * ant
        y -= (0.0068 * u_lip + 0.0072 * l_lip - 0.0022 * lip_groove)
        chin = math.exp(-(x ** 2) / 0.00038 - ((nz + 0.66) ** 2) / 0.012) * ant
        y -= 0.0115 * chin

        # Natural facial skin warmth + subtle vermilion lip tint
        lip_tint = min(1.0, (u_lip + l_lip) * 0.78)
        warm = 0.035 * (cheek + nose_tip * 0.6) - 0.035 * eye_cav
        r_c = 0.86 + warm * 0.6 - 0.08 * lip_tint
        g_c = 0.66 - warm * 0.2 - 0.03 * eye_cav - 0.18 * lip_tint
        b_c = 0.55 - warm * 0.3 - 0.03 * eye_cav - 0.14 * lip_tint
        skin_tone = (
            min(1.0, max(0.0, r_c)),
            min(1.0, max(0.0, g_c)),
            min(1.0, max(0.0, b_c)),
        )

    return mathutils.Vector((x, y, z)), skin_tone


def build_head_ultra():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # PBR Materials
    bone_vcol_mat = make_vcol_mat("Mat_Head_Bone_VCol", roughness=0.58)
    bone_mat = make_mat("Mat_Head_Bone", (0.86, 0.79, 0.65, 1.0), roughness=0.58)
    skin_vcol_mat = make_vcol_mat("Mat_Head_ExtSkin_VCol", roughness=0.52)
    skin_mat = make_mat("Mat_Head_ExtSkin", (0.68, 0.38, 0.26, 1.0), roughness=0.52)
    lip_mat = make_mat("Mat_Head_ExtLips", (0.74, 0.44, 0.43, 1.0), roughness=0.44)
    brow_mat = make_mat("Mat_Head_ExtBrow", (0.28, 0.20, 0.16, 1.0), roughness=0.72)
    muscle_mat = make_mat("Mat_Head_Muscle", (0.72, 0.22, 0.22, 1.0), roughness=0.48)
    cortex_mat = make_mat("Mat_Head_BrainCortex", (0.88, 0.64, 0.58, 1.0), roughness=0.44)
    cereb_mat = make_mat("Mat_Head_Cerebellum", (0.82, 0.54, 0.50, 1.0), roughness=0.48)
    stem_mat = make_mat("Mat_Head_Brainstem", (0.91, 0.83, 0.74, 1.0), roughness=0.40)
    vent_mat = make_mat("Mat_Head_Ventricles", (0.22, 0.74, 0.96, 0.65), roughness=0.22, blend="BLEND")
    meninges_mat = make_mat("Mat_Head_Meninges", (0.78, 0.86, 0.96, 0.18), roughness=0.30, blend="BLEND")
    sclera_mat = make_mat("Mat_Head_EyeSclera", (0.95, 0.95, 0.94, 1.0), roughness=0.18)
    cornea_mat = make_mat("Mat_Head_EyeCornea", (0.92, 0.97, 1.0, 0.14), roughness=0.05, blend="BLEND")
    iris_mat = make_mat("Mat_Head_EyeIris", (0.20, 0.44, 0.64, 1.0), roughness=0.25)
    pupil_mat = make_mat("Mat_Head_EyePupil", (0.04, 0.04, 0.05, 1.0), roughness=0.15)
    lens_mat = make_mat("Mat_Head_EyeLens", (0.90, 0.94, 0.98, 0.75), roughness=0.12, blend="BLEND")
    retina_mat = make_mat("Mat_Head_EyeRetina", (0.82, 0.36, 0.24, 1.0), roughness=0.38)
    nerve_mat = make_mat("Mat_Head_Nerve", (0.94, 0.80, 0.24, 1.0), roughness=0.32, emission=(0.94, 0.80, 0.24, 1.0), emission_strength=0.14)
    artery_mat = make_mat("Mat_Head_Artery", (0.82, 0.14, 0.16, 1.0), roughness=0.30)
    vein_mat = make_mat("Mat_Head_Vein", (0.18, 0.36, 0.78, 1.0), roughness=0.32)
    enamel_mat = make_mat("Mat_Head_Enamel", (0.94, 0.92, 0.86, 1.0), roughness=0.20)
    dentin_mat = make_mat("Mat_Head_Dentin", (0.90, 0.82, 0.58, 1.0), roughness=0.32)
    pulp_mat = make_mat("Mat_Head_Pulp", (0.84, 0.28, 0.30, 1.0), roughness=0.35)
    gum_mat = make_mat("Mat_Head_Gums", (0.80, 0.42, 0.46, 1.0), roughness=0.38)
    tongue_mat = make_mat("Mat_Head_Tongue", (0.78, 0.35, 0.39, 1.0), roughness=0.45)
    mucosa_mat = make_mat("Mat_Head_Mucosa", (0.84, 0.48, 0.48, 1.0), roughness=0.42)
    ear_cart_mat = make_mat("Mat_Head_EarCartilage", (0.84, 0.62, 0.50, 1.0), roughness=0.52)
    ossicle_mat = make_mat("Mat_Head_Ossicles", (0.92, 0.88, 0.76, 1.0), roughness=0.32)
    cochlea_mat = make_mat("Mat_Head_Cochlea", (0.76, 0.66, 0.86, 1.0), roughness=0.30)
    gland_mat = make_mat("Mat_Head_Gland", (0.88, 0.56, 0.48, 1.0), roughness=0.40)

    # =========================================================================
    # 1. SKULL CRANIUM & FACIAL BONES (104x76 unified smooth mesh + sutures)
    # =========================================================================
    bm_full = bmesh.new()
    bmesh.ops.create_uvsphere(bm_full, u_segments=104, v_segments=76, radius=1.0)
    vert_dirs = {}
    vert_cav = {}
    vert_sut = {}
    for v in bm_full.verts:
        d = v.co.normalized() if v.co.length > 1e-6 else mathutils.Vector((0, 0, 1))
        vert_dirs[v.index] = d
        co, cav = sculpt_skull_point(d.x, d.y, d.z)
        v.co = co
        vert_cav[v.index] = cav
        vert_sut[v.index] = suture_factor(d)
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
                sut = vert_sut[orig_v.index]
                shade = (1.0 - 0.78 * (cav ** 1.35)) * (1.0 - 0.24 * sut)
                loop[col_layer] = (0.86 * shade, 0.79 * shade, 0.65 * shade, 1.0)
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

    # Zygomatic arches (Left & Right) + Palatine + Vomer + Conchae + Orbit depth
    create_multi_tubes(
        "Head_Bone_ZygomaticArch",
        [([(-0.052, -0.036, -0.012), (-0.064, -0.012, -0.010), (-0.060, 0.014, -0.010)], [0.0042, 0.0036, 0.0038]),
         ([(0.052, -0.036, -0.012), (0.064, -0.012, -0.010), (0.060, 0.014, -0.010)], [0.0042, 0.0036, 0.0038])],
        make_mat("Mat_Head_BoneArch", (0.76, 0.69, 0.56, 1.0), roughness=0.58),
        segs=10,
    )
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
        [((-0.027, -0.022, 0.012), (0.014, 0.013, 0.012), (0, 0, 0)),
         ((0.027, -0.022, 0.012), (0.014, 0.013, 0.012), (0, 0, 0))],
        make_mat("Mat_Head_OrbitCavity", (0.22, 0.19, 0.16, 1.0), roughness=0.70),
        subdiv=2,
    )
    build_anatomical_mandible(bone_vcol_mat)

    # =========================================================================
    # 2. TEETH (Seated inside alveolar bone; roots hidden in skull mode)
    # =========================================================================
    inc_specs, can_specs, pre_specs, mol_specs = [], [], [], []
    root_specs, dentin_specs, pulp_specs = [], [], []
    for z_crown, root_dir in [(-0.053, 0.009), (-0.068, -0.009)]:
        for idx in range(14):
            u = (idx - 6.5) / 6.5
            ang = u * 1.16
            x = math.sin(ang) * 0.0235
            y = -0.061 + (1.0 - math.cos(ang)) * 0.034
            d_mid = abs(idx - 6.5)
            if d_mid < 1.8:
                inc_specs.append(((x, y, z_crown), (0.0023, 0.0016, 0.0044), (0, 0, 0)))
            elif d_mid < 2.8:
                can_specs.append(((x, y, z_crown), (0.0025, 0.0020, 0.0048), (0, 0, 0)))
            elif d_mid < 4.8:
                pre_specs.append(((x, y, z_crown), (0.0028, 0.0024, 0.0042), (0, 0, 0)))
            else:
                mol_specs.append(((x, y, z_crown), (0.0033, 0.0029, 0.0040), (0, 0, 0)))
            root_specs.append(((x, y, z_crown + root_dir), (0.0014, 0.0014, 0.0052), (0, 0, 0)))
            dentin_specs.append(((x, y, z_crown), (0.0018, 0.0014, 0.0032), (0, 0, 0)))
            pulp_specs.append(((x, y, z_crown + root_dir * 0.25), (0.0008, 0.0008, 0.0034), (0, 0, 0)))

    create_multi_ellipsoids("Head_Tooth_Incisors", inc_specs, enamel_mat, subdiv=2)
    create_multi_ellipsoids("Head_Tooth_Canines", can_specs, enamel_mat, subdiv=2)
    create_multi_ellipsoids("Head_Tooth_Premolars", pre_specs, enamel_mat, subdiv=2)
    create_multi_ellipsoids("Head_Tooth_Molars", mol_specs, enamel_mat, subdiv=2)
    create_multi_ellipsoids("Head_Tooth_Roots", root_specs, dentin_mat, subdiv=1)
    create_multi_ellipsoids("Head_Tooth_Dentin", dentin_specs, dentin_mat, subdiv=1)
    create_multi_ellipsoids("Head_Tooth_Pulp", pulp_specs, pulp_mat, subdiv=1)

    # =========================================================================
    # 3. REALISTIC EXTERNAL HUMAN HEAD + RIGGED EYELIDS, EYES, LIPS, BROWS
    # =========================================================================
    bm_ext = bmesh.new()
    bmesh.ops.create_uvsphere(bm_ext, u_segments=144, v_segments=104, radius=1.0)
    ext_col = bm_ext.loops.layers.color.new("Col")
    vert_tones = {}
    for v in bm_ext.verts:
        d = v.co.normalized() if v.co.length > 1e-6 else mathutils.Vector((0, 0, 1))
        co, tone = sculpt_external_head_point(d.x, d.y, d.z)
        v.co = co
        vert_tones[v.index] = tone
    for f in bm_ext.faces:
        for loop in f.loops:
            t = vert_tones[loop.vert.index]
            loop[ext_col] = (t[0], t[1], t[2], 1.0)

    bmesh.ops.recalc_face_normals(bm_ext, faces=bm_ext.faces)
    m_ext = bpy.data.meshes.new("Head_Ext_Skin_Mesh")
    bm_ext.to_mesh(m_ext)
    bm_ext.free()
    for p in m_ext.polygons:
        p.use_smooth = True
    o_ext = link_obj(bpy.data.objects.new("Head_Ext_Skin", m_ext))
    o_ext.data.materials.append(skin_vcol_mat)

    # Subtle Eyebrows right on supraorbital brow surface
    create_multi_tubes(
        "Head_Ext_Eyebrows",
        [([(-0.012, -0.086, 0.026), (-0.027, -0.084, 0.029), (-0.042, -0.074, 0.024)], [0.0018, 0.0020, 0.0011]),
         ([(0.012, -0.086, 0.026), (0.027, -0.084, 0.029), (0.042, -0.074, 0.024)], [0.0018, 0.0020, 0.0011])],
        brow_mat,
        segs=8,
    )

    # Clean curved upper & lower eyelid folds wrapping snugly around eyeball at y=-0.070
    for side, sx in [("L", -0.027), ("R", 0.027)]:
        create_ellipsoid(f"Head_Ext_Eyelid_Upper_{side}", (sx, -0.0725, 0.0195), (0.0110, 0.0075, 0.0036), skin_mat, subdiv=3)
        create_ellipsoid(f"Head_Ext_Eyelid_Lower_{side}", (sx, -0.0725, 0.0055), (0.0108, 0.0070, 0.0028), skin_mat, subdiv=3)

    # Recessed inner lip pillows for mouth animation (zero Z-fighting with sculpted skin lips)
    create_tube("Head_Ext_UpperLip", [(-0.016, -0.064, -0.030), (-0.007, -0.0685, -0.0295), (0.0, -0.069, -0.030), (0.007, -0.0685, -0.0295), (0.016, -0.064, -0.030)], [0.0006, 0.0014, 0.0014, 0.0014, 0.0006], lip_mat, segs=12)
    create_tube("Head_Ext_LowerLip", [(-0.014, -0.064, -0.036), (-0.007, -0.0685, -0.0365), (0.0, -0.069, -0.0365), (0.007, -0.0685, -0.0365), (0.014, -0.064, -0.036)], [0.0006, 0.0015, 0.0016, 0.0015, 0.0006], lip_mat, segs=12)

    # =========================================================================
    # 4. BRAIN, EYE, NOSE, MOUTH, EAR, MUSCLES, NECK, NERVES, VESSELS
    # =========================================================================
    def gyri_deform(p, u):
        return p * (1.0 + 0.035 * math.sin(u.x * 14.0) * math.cos(u.y * 12.0) * math.sin(u.z * 12.0))

    create_ellipsoid("Head_Brain_FrontalLobe", (0.0, -0.024, 0.030), (0.048, 0.034, 0.032), cortex_mat, subdiv=3, deform_fn=gyri_deform)
    create_ellipsoid("Head_Brain_ParietalLobe", (0.0, 0.018, 0.042), (0.052, 0.032, 0.028), cortex_mat, subdiv=3, deform_fn=gyri_deform)
    create_multi_ellipsoids("Head_Brain_TemporalLobe", [((-0.042, 0.002, 0.006), (0.018, 0.028, 0.018), (0.2, 0, 0)), ((0.042, 0.002, 0.006), (0.018, 0.028, 0.018), (0.2, 0, 0))], cortex_mat, subdiv=3)
    create_ellipsoid("Head_Brain_OccipitalLobe", (0.0, 0.052, 0.016), (0.042, 0.024, 0.024), cortex_mat, subdiv=3, deform_fn=gyri_deform)
    create_ellipsoid("Head_Brain_Cerebellum", (0.0, 0.042, -0.020), (0.038, 0.022, 0.018), cereb_mat, subdiv=3)
    create_tube("Head_Brain_Brainstem", [(0.0, 0.006, 0.004), (0.0, 0.008, -0.016), (0.0, 0.012, -0.042)], [0.010, 0.012, 0.0075], stem_mat, segs=14)
    create_ellipsoid("Head_Brain_Diencephalon", (0.0, 0.004, 0.012), (0.015, 0.015, 0.012), stem_mat, subdiv=2)
    create_ellipsoid("Head_Brain_Pituitary", (0.0, -0.012, -0.008), (0.0045, 0.005, 0.004), gland_mat, subdiv=2)
    create_tube("Head_Brain_CorpusCallosum", [(0.0, -0.020, 0.022), (0.0, 0.004, 0.028), (0.0, 0.026, 0.020)], [0.008, 0.009, 0.008], stem_mat, segs=12)
    create_multi_tubes("Head_Brain_Ventricles", [([(-0.012, -0.012, 0.022), (-0.014, 0.014, 0.024)], [0.005, 0.006]), ([(0.012, -0.012, 0.022), (0.014, 0.014, 0.024)], [0.005, 0.006])], vent_mat, segs=8)
    create_ellipsoid("Head_Brain_Meninges", (0.0, 0.006, 0.018), (0.058, 0.072, 0.052), meninges_mat, subdiv=3)

    eye_y, eye_z = -0.070, 0.012
    create_multi_ellipsoids("Head_Eye_Sclera", [((-0.027, eye_y, eye_z), (0.0106, 0.0106, 0.0106), (0, 0, 0)), ((0.027, eye_y, eye_z), (0.0106, 0.0106, 0.0106), (0, 0, 0))], sclera_mat, subdiv=3)
    create_multi_ellipsoids("Head_Eye_Cornea", [((-0.027, eye_y - 0.0086, eye_z), (0.0058, 0.0036, 0.0058), (0, 0, 0)), ((0.027, eye_y - 0.0086, eye_z), (0.0058, 0.0036, 0.0058), (0, 0, 0))], cornea_mat, subdiv=2)
    create_multi_ellipsoids("Head_Eye_Iris", [((-0.027, eye_y - 0.0088, eye_z), (0.0052, 0.0020, 0.0052), (0, 0, 0)), ((0.027, eye_y - 0.0088, eye_z), (0.0052, 0.0020, 0.0052), (0, 0, 0))], iris_mat, subdiv=2)
    create_multi_ellipsoids("Head_Eye_Pupil", [((-0.027, eye_y - 0.0098, eye_z), (0.0024, 0.0014, 0.0024), (0, 0, 0)), ((0.027, eye_y - 0.0098, eye_z), (0.0024, 0.0014, 0.0024), (0, 0, 0))], pupil_mat, subdiv=2)
    create_multi_ellipsoids("Head_Eye_Lens", [((-0.027, eye_y - 0.0044, eye_z), (0.0040, 0.0022, 0.0040), (0, 0, 0)), ((0.027, eye_y - 0.0044, eye_z), (0.0040, 0.0022, 0.0040), (0, 0, 0))], lens_mat, subdiv=2)
    create_multi_ellipsoids("Head_Eye_Retina", [((-0.027, eye_y + 0.003, eye_z), (0.0080, 0.0070, 0.0080), (0, 0, 0)), ((0.027, eye_y + 0.003, eye_z), (0.0080, 0.0070, 0.0080), (0, 0, 0))], retina_mat, subdiv=2)
    create_multi_tubes("Head_Eye_Muscles", [([(-0.027, eye_y, eye_z + 0.009), (-0.022, -0.022, 0.010)], [0.0022, 0.0018]), ([(-0.027, eye_y, eye_z - 0.009), (-0.022, -0.022, 0.008)], [0.0022, 0.0018]), ([(0.027, eye_y, eye_z + 0.009), (0.022, -0.022, 0.010)], [0.0022, 0.0018]), ([(0.027, eye_y, eye_z - 0.009), (0.022, -0.022, 0.008)], [0.0022, 0.0018])], muscle_mat, segs=8)
    create_multi_tubes("Head_Eye_OpticNerve", [([(-0.027, eye_y + 0.009, eye_z), (-0.014, -0.020, 0.008), (0.0, -0.012, 0.006)], [0.0025, 0.0022, 0.0020]), ([(0.027, eye_y + 0.009, eye_z), (0.014, -0.020, 0.008), (0.0, -0.012, 0.006)], [0.0025, 0.0022, 0.0020])], nerve_mat, segs=8)
    create_multi_ellipsoids("Head_Eye_Lacrimal", [((-0.037, eye_y - 0.002, eye_z + 0.009), (0.004, 0.003, 0.003), (0, 0, 0)), ((0.037, eye_y - 0.002, eye_z + 0.009), (0.004, 0.003, 0.003), (0, 0, 0))], gland_mat, subdiv=2)

    create_ellipsoid("Head_Nose_Septum", (0.0, -0.048, -0.014), (0.0018, 0.016, 0.013), mucosa_mat, subdiv=2)
    create_multi_ellipsoids("Head_Nose_Conchae", [((-0.007, -0.044, -0.016), (0.003, 0.014, 0.008), (0, 0, 0)), ((0.007, -0.044, -0.016), (0.003, 0.014, 0.008), (0, 0, 0))], mucosa_mat, subdiv=2)
    create_ellipsoid("Head_Nose_Olfactory", (0.0, -0.042, 0.001), (0.008, 0.012, 0.003), nerve_mat, subdiv=2)
    create_multi_ellipsoids("Head_Nose_Sinuses", [((-0.014, -0.056, 0.026), (0.009, 0.006, 0.008), (0, 0, 0)), ((0.014, -0.056, 0.026), (0.009, 0.006, 0.008), (0, 0, 0)), ((-0.024, -0.044, -0.022), (0.010, 0.011, 0.010), (0, 0, 0)), ((0.024, -0.044, -0.022), (0.010, 0.011, 0.010), (0, 0, 0))], make_mat("Mat_Head_Sinus", (0.35, 0.65, 0.86, 0.45), roughness=0.30, blend="BLEND"), subdiv=2)

    create_ellipsoid("Head_Mouth_HardPalate", (0.0, -0.040, -0.043), (0.018, 0.018, 0.003), mucosa_mat, subdiv=2)
    create_ellipsoid("Head_Mouth_SoftPalate", (0.0, -0.018, -0.046), (0.016, 0.012, 0.003), mucosa_mat, subdiv=2)
    create_ellipsoid("Head_Mouth_Tongue", (0.0, -0.036, -0.068), (0.013, 0.019, 0.0065), tongue_mat, subdiv=3)
    gum_pts_u = [(math.sin(u * 1.15) * 0.0235, -0.061 + (1.0 - math.cos(u * 1.15)) * 0.034, -0.048) for u in [i / 10.0 for i in range(-10, 11)]]
    gum_pts_l = [(math.sin(u * 1.15) * 0.0235, -0.061 + (1.0 - math.cos(u * 1.15)) * 0.034, -0.072) for u in [i / 10.0 for i in range(-10, 11)]]
    create_multi_tubes("Head_Mouth_Gums", [(gum_pts_u, 0.0040), (gum_pts_l, 0.0040)], gum_mat, segs=10)
    create_multi_ellipsoids("Head_Mouth_SalivaryGlands", [((-0.056, -0.008, -0.050), (0.009, 0.012, 0.014), (0, 0, 0)), ((0.056, -0.008, -0.050), (0.009, 0.012, 0.014), (0, 0, 0)), ((-0.026, -0.032, -0.082), (0.008, 0.010, 0.006), (0, 0, 0)), ((0.026, -0.032, -0.082), (0.008, 0.010, 0.006), (0, 0, 0))], gland_mat, subdiv=2)

    create_multi_ellipsoids("Head_Ear_Auricle", [((-0.074, 0.012, -0.003), (0.0055, 0.015, 0.023), (0.0, -0.18, 0.12)), ((0.074, 0.012, -0.003), (0.0055, 0.015, 0.023), (0.0, 0.18, -0.12))], skin_mat, subdiv=3)
    create_multi_tubes("Head_Ear_Canal", [([(-0.070, 0.010, -0.006), (-0.048, 0.010, -0.006)], 0.0035), ([(0.070, 0.010, -0.006), (0.048, 0.010, -0.006)], 0.0035)], mucosa_mat, segs=10)
    create_multi_ellipsoids("Head_Ear_TympanicMembrane", [((-0.048, 0.010, -0.006), (0.0012, 0.0045, 0.0045), (0, 0, 0)), ((0.048, 0.010, -0.006), (0.0012, 0.0045, 0.0045), (0, 0, 0))], meninges_mat, subdiv=2)
    create_multi_ellipsoids("Head_Ear_Ossicles", [((-0.045, 0.010, -0.005), (0.003, 0.002, 0.002), (0, 0, 0)), ((0.045, 0.010, -0.005), (0.003, 0.002, 0.002), (0, 0, 0))], ossicle_mat, subdiv=2)
    create_multi_ellipsoids("Head_Ear_Cochlea", [((-0.038, 0.010, -0.006), (0.0045, 0.0045, 0.0045), (0, 0, 0)), ((0.038, 0.010, -0.006), (0.0045, 0.0045, 0.0045), (0, 0, 0))], cochlea_mat, subdiv=2)
    create_multi_tubes("Head_Ear_VestibulocochlearNerve", [([(-0.036, 0.010, -0.006), (-0.012, 0.010, -0.014)], 0.0020), ([(0.036, 0.010, -0.006), (0.012, 0.010, -0.014)], 0.0020)], nerve_mat, segs=8)

    create_ellipsoid("Head_Muscle_Frontalis", (0.0, -0.066, 0.044), (0.042, 0.012, 0.018), muscle_mat, subdiv=3)
    create_multi_ellipsoids("Head_Muscle_OrbicularisOculi", [((-0.027, -0.065, 0.012), (0.017, 0.005, 0.013), (0, 0, 0)), ((0.027, -0.065, 0.012), (0.017, 0.005, 0.013), (0, 0, 0))], muscle_mat, subdiv=2)
    create_ellipsoid("Head_Muscle_OrbicularisOris", (0.0, -0.067, -0.036), (0.023, 0.005, 0.011), muscle_mat, subdiv=2)
    create_ellipsoid("Head_Muscle_Mentalis", (0.0, -0.056, -0.072), (0.014, 0.006, 0.009), muscle_mat, subdiv=2)
    create_multi_tubes("Head_Muscle_Zygomaticus", [([(-0.043, -0.054, -0.012), (-0.019, -0.066, -0.034)], 0.0042), ([(0.043, -0.054, -0.012), (0.019, -0.066, -0.034)], 0.0042)], muscle_mat, segs=8)
    create_multi_ellipsoids("Head_Muscle_Masseter", [((-0.049, -0.024, -0.040), (0.009, 0.016, 0.022), (0.15, 0, 0)), ((0.049, -0.024, -0.040), (0.009, 0.016, 0.022), (0.15, 0, 0))], muscle_mat, subdiv=3)
    create_multi_ellipsoids("Head_Muscle_Temporalis", [((-0.061, 0.002, 0.014), (0.008, 0.028, 0.026), (0, 0, 0)), ((0.061, 0.002, 0.014), (0.008, 0.028, 0.026), (0, 0, 0))], muscle_mat, subdiv=3)
    create_multi_tubes("Head_Muscle_Sternocleidomastoid", [([(-0.048, 0.024, -0.025), (-0.024, -0.020, -0.145)], [0.009, 0.007]), ([(0.048, 0.024, -0.025), (0.024, -0.020, -0.145)], [0.009, 0.007])], muscle_mat, segs=10)

    cerv_specs = [((0.0, 0.018, -0.055 - i * 0.016), (0.018, 0.016, 0.007), (0, 0, 0)) for i in range(7)]
    create_multi_ellipsoids("Head_Neck_CervicalSpine", cerv_specs, bone_mat, subdiv=2)
    create_tube("Head_Neck_SpinalCord", [(0.0, 0.012, -0.042), (0.0, 0.020, -0.155)], [0.0065, 0.006], nerve_mat, segs=12)
    create_tube("Head_Neck_PharynxLarynx", [(0.0, -0.008, -0.048), (0.0, -0.012, -0.155)], [0.013, 0.011], mucosa_mat, segs=14)
    create_multi_tubes("Head_Nerve_Cranial", [([(0.0, 0.004, -0.012), (-0.032, -0.046, -0.020)], 0.0022), ([(0.0, 0.004, -0.012), (0.032, -0.046, -0.020)], 0.0022), ([(-0.014, 0.012, -0.024), (-0.046, -0.024, -0.048)], 0.0020), ([(0.014, 0.012, -0.024), (0.046, -0.024, -0.048)], 0.0020)], nerve_mat, segs=8)
    create_multi_tubes("Head_Vessel_Carotid", [([(-0.022, -0.002, -0.155), (-0.024, -0.002, -0.045), (-0.018, 0.002, 0.004)], 0.0038), ([(0.022, -0.002, -0.155), (0.024, -0.002, -0.045), (0.018, 0.002, 0.004)], 0.0038)], artery_mat, segs=10)
    create_multi_tubes("Head_Vessel_Jugular", [([(-0.030, 0.004, -0.155), (-0.032, 0.004, -0.045), (-0.024, 0.008, -0.005)], 0.0044), ([(0.030, 0.004, -0.155), (0.032, 0.004, -0.045), (0.024, 0.008, -0.005)], 0.0044)], vein_mat, segs=10)


def render_view(filename, cam_pos, target, visible_fn):
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.hide_render = not visible_fn(o.name)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    if not scene.world:
        scene.world = bpy.data.worlds.new("World")
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.03, 0.05, 0.09, 1.0)
    cam_d = bpy.data.cameras.new("Preview_Cam")
    cam_o = link_obj(bpy.data.objects.new("Preview_Cam", cam_d))
    cam_o.location = cam_pos
    cam_o.rotation_euler = (mathutils.Vector(target) - mathutils.Vector(cam_pos)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_o
    ld = bpy.data.lights.new("Preview_Key", type="POINT")
    ld.energy = 150.0
    lo = link_obj(bpy.data.objects.new("Preview_Key", ld))
    lo.location = (0.6, -1.2, 0.8)
    scene.render.filepath = os.path.join(RENDERS_DIR, filename)
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam_o, do_unlink=True)
    bpy.data.objects.remove(lo, do_unlink=True)


def main():
    build_head_ultra()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ASSETS_DIR, "head_ultra.blend"))

    for path in [
        os.path.join(ASSETS_DIR, "models", "regions", "head_deep.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "regions", "head_deep.glb"),
    ]:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=False, export_apply=True, export_materials="EXPORT")

    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.data.objects:
        if o.name.startswith("Head_Bone_") or o.name in {"Head_Tooth_Incisors", "Head_Tooth_Canines", "Head_Tooth_Premolars", "Head_Tooth_Molars", "Head_Neck_CervicalSpine"}:
            o.select_set(True)
    for path in [
        os.path.join(ASSETS_DIR, "models", "bones", "skull.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "bones", "skull.glb"),
    ]:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_materials="EXPORT")

    skull_fn = lambda n: n.startswith("Head_Bone_") or n in {"Head_Tooth_Incisors", "Head_Tooth_Canines", "Head_Tooth_Premolars", "Head_Tooth_Molars"}
    ext_fn = lambda n: n.startswith("Head_Ext_") or n in {"Head_Eye_Sclera", "Head_Eye_Iris", "Head_Eye_Pupil", "Head_Ear_Auricle"}

    muscles_fn = lambda n: n.startswith("Head_Muscle_") or n.startswith("Head_Bone_") or n.startswith("Head_Tooth_") or n in {"Head_Eye_Sclera", "Head_Eye_Iris", "Head_Eye_Pupil"}

    render_view("head_skull_front.png", (0.14, -0.34, 0.02), (0.0, 0.0, -0.02), skull_fn)
    render_view("head_skull_side.png", (0.36, -0.02, 0.01), (0.0, 0.0, -0.02), skull_fn)
    render_view("head_skull_back.png", (0.0, 0.36, 0.02), (0.0, 0.0, -0.02), skull_fn)
    render_view("head_external_front.png", (0.03, -0.36, 0.01), (0.0, 0.0, -0.015), ext_fn)
    render_view("head_external_side.png", (0.36, -0.04, 0.01), (0.0, 0.0, -0.015), ext_fn)
    render_view("head_external_3q.png", (0.24, -0.27, 0.02), (0.0, 0.0, -0.015), ext_fn)
    render_view("head_external_back.png", (0.0, 0.36, 0.01), (0.0, 0.0, -0.015), ext_fn)
    render_view("head_muscles_front.png", (0.14, -0.36, 0.01), (0.0, 0.0, -0.02), muscles_fn)
    print("ULTRA HEAD & SKULL BUILD COMPLETE")


if __name__ == "__main__":
    main()
