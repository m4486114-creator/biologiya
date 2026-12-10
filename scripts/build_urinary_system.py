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


def make_mat(name, rgba, roughness=0.40, metallic=0.02, blend="OPAQUE", emission=None):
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
        bsdf.inputs["Emission Strength"].default_value = 0.25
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


def create_tube(name, points, radii, mat, segs=14, parent=None):
    remove_obj(name)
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
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    return link_obj(obj, parent=parent)


def create_multi_tubes(name, branches, mat, segs=10, parent=None):
    remove_obj(name)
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
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    return link_obj(obj, parent=parent)


def create_ellipsoid(name, center, radii, mat, subdiv=3, parent=None, bean_sign=0.0, front_half=None):
    remove_obj(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    for v in bm.verts:
        ux, uy, uz = v.co.x, v.co.y, v.co.z
        if front_half is True and uy > 0.0:
            uy = 0.0
        elif front_half is False and uy < 0.0:
            uy = 0.0
        x = ux * radii[0]
        y = uy * radii[1]
        z = uz * radii[2]
        if bean_sign != 0.0:
            # Concave hilum indentation on medial side
            if (bean_sign > 0 and ux < 0) or (bean_sign < 0 and ux > 0):
                x += bean_sign * 0.008 * (1.0 - min(1.0, abs(uz) * 1.1))
        v.co = mathutils.Vector((x, y, z)) + mathutils.Vector(center)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    return link_obj(obj, parent=parent)


def build_kidneys(parent=None, include_full_ureters=False):
    for n in [
        "Kidney_Cortex_L", "Kidney_Cortex_R", "Kidney_Medulla_L", "Kidney_Medulla_R",
        "Kidney_Pelvis_L", "Kidney_Pelvis_R", "Kidney_Capsule_L", "Kidney_Capsule_R",
        "Kidney_Pyramids_L", "Kidney_Pyramids_R", "Kidney_Columns_L", "Kidney_Columns_R",
        "Kidney_Papillae_L", "Kidney_Papillae_R", "Kidney_MinorCalyces_L", "Kidney_MinorCalyces_R",
        "Kidney_MajorCalyces_L", "Kidney_MajorCalyces_R", "Kidney_Hilum_L", "Kidney_Hilum_R",
        "Kidney_ConnectiveTissue_L", "Kidney_ConnectiveTissue_R",
        "Kidney_RenalArtery_L", "Kidney_RenalArtery_R", "Kidney_RenalVein_L", "Kidney_RenalVein_R",
        "Kidney_SegmentalArtery", "Kidney_InterlobarArtery", "Kidney_ArcuateArtery", "Kidney_InterlobularArtery",
        "Kidney_AdrenalGland_L", "Kidney_AdrenalGland_R",
        "Urinary_Ureter_L", "Urinary_Ureter_R",
    ]:
        remove_obj(n)

    capsule_mat = make_mat("Mat_Kidney_Capsule", (0.72, 0.34, 0.30, 1.0), roughness=0.35)
    cortex_mat = make_mat("Mat_Kidney_Cortex", (0.76, 0.38, 0.34, 1.0), roughness=0.40)
    medulla_mat = make_mat("Mat_Kidney_Medulla", (0.64, 0.26, 0.25, 1.0), roughness=0.42)
    pyramid_mat = make_mat("Mat_Kidney_Pyramid", (0.58, 0.22, 0.22, 1.0), roughness=0.44)
    col_mat = make_mat("Mat_Kidney_Column", (0.80, 0.44, 0.38, 1.0), roughness=0.42)
    pelvis_mat = make_mat("Mat_Kidney_Pelvis", (0.90, 0.84, 0.70, 1.0), roughness=0.34)
    conn_mat = make_mat("Mat_Kidney_Connective", (0.88, 0.78, 0.56, 1.0), roughness=0.48)
    art_mat = make_mat("Mat_Renal_Artery", (0.82, 0.14, 0.16, 1.0), roughness=0.32)
    vein_mat = make_mat("Mat_Renal_Vein", (0.16, 0.36, 0.80, 1.0), roughness=0.32)
    adrenal_mat = make_mat("Mat_Adrenal_Gland", (0.88, 0.68, 0.32, 1.0), roughness=0.42)

    seg_art_branches = []
    interlobar_branches = []
    arcuate_branches = []
    interlobular_branches = []

    for side, s, z_off in [("L", 1.0, 0.010), ("R", -1.0, -0.010)]:
        cx = s * 0.064
        cz = z_off
        # Outer front capsule (hidable in cutaway)
        create_ellipsoid(f"Kidney_Capsule_{side}", (cx, -0.002, cz), (0.025, 0.018, 0.044), capsule_mat, subdiv=3, parent=parent, bean_sign=s, front_half=True)
        # Posterior cortex shell
        create_ellipsoid(f"Kidney_Cortex_{side}", (cx, 0.002, cz), (0.024, 0.017, 0.043), cortex_mat, subdiv=3, parent=parent, bean_sign=s, front_half=False)
        # Medulla core
        create_ellipsoid(f"Kidney_Medulla_{side}", (cx - s * 0.002, 0.0, cz), (0.016, 0.011, 0.030), medulla_mat, subdiv=2, parent=parent)
        # Connective renal sinus fat
        create_ellipsoid(f"Kidney_ConnectiveTissue_{side}", (cx - s * 0.010, 0.0, cz), (0.009, 0.008, 0.016), conn_mat, subdiv=2, parent=parent)
        # Hilum
        create_ellipsoid(f"Kidney_Hilum_{side}", (cx - s * 0.018, -0.001, cz), (0.006, 0.009, 0.014), conn_mat, subdiv=2, parent=parent)

        # 5 Renal Pyramids, Columns, Papillae & Minor Calyces fanned radially
        pyr_branches = []
        col_branches = []
        pap_branches = []
        min_cal_branches = []
        for idx, ang_deg in enumerate([-58, -28, 0, 28, 58]):
            ang = math.radians(ang_deg)
            p_outer = (cx + s * 0.013 * math.cos(ang), -0.002, cz + 0.024 * math.sin(ang))
            p_inner = (cx + s * 0.003 * math.cos(ang), -0.002, cz + 0.010 * math.sin(ang))
            p_pelv = (cx - s * 0.010, -0.002, cz)
            pyr_branches.append(([p_outer, p_inner], [0.007, 0.0025]))
            pap_branches.append(([p_inner, (p_inner[0] - s * 0.003, -0.002, p_inner[2] * 0.9)], [0.003, 0.0022]))
            min_cal_branches.append(([p_inner, p_pelv], [0.0032, 0.0038]))
            if idx < 4:
                ang_mid = math.radians(ang_deg + 14)
                col_branches.append(([(cx + s * 0.015 * math.cos(ang_mid), -0.001, cz + 0.026 * math.sin(ang_mid)),
                                     (cx + s * 0.006 * math.cos(ang_mid), -0.001, cz + 0.014 * math.sin(ang_mid))], [0.004, 0.0035]))
            # Interlobar & Arcuate & Interlobular arteries
            seg_art_branches.append(([(cx - s * 0.024, -0.002, cz), (cx - s * 0.008, -0.002, cz + 0.008 * math.sin(ang))], [0.0022, 0.0016]))
            interlobar_branches.append(([(cx - s * 0.008, -0.002, cz + 0.008 * math.sin(ang)), p_outer], [0.0015, 0.0012]))
            arcuate_branches.append(([p_outer, (p_outer[0] + s * 0.004, -0.002, p_outer[2] + 0.005)], [0.0011, 0.0009]))
            interlobular_branches.append(([p_outer, (p_outer[0] + s * 0.007 * math.cos(ang), -0.002, p_outer[2] + 0.009 * math.sin(ang))], [0.0008, 0.0005]))

        create_multi_tubes(f"Kidney_Pyramids_{side}", pyr_branches, pyramid_mat, segs=8, parent=parent)
        create_multi_tubes(f"Kidney_Columns_{side}", col_branches, col_mat, segs=8, parent=parent)
        create_multi_tubes(f"Kidney_Papillae_{side}", pap_branches, pelvis_mat, segs=8, parent=parent)
        create_multi_tubes(f"Kidney_MinorCalyces_{side}", min_cal_branches, pelvis_mat, segs=8, parent=parent)
        create_multi_tubes(f"Kidney_MajorCalyces_{side}", [
            ([(cx - s * 0.005, -0.002, cz + 0.010), (cx - s * 0.013, -0.002, cz)], [0.0045, 0.006]),
            ([(cx - s * 0.005, -0.002, cz - 0.010), (cx - s * 0.013, -0.002, cz)], [0.0045, 0.006]),
        ], pelvis_mat, segs=10, parent=parent)
        create_ellipsoid(f"Kidney_Pelvis_{side}", (cx - s * 0.016, -0.002, cz), (0.010, 0.008, 0.013), pelvis_mat, subdiv=2, parent=parent)

        # Renal Artery & Vein connecting to midline aorta/IVC
        create_tube(f"Kidney_RenalArtery_{side}", [(0.0, -0.005, cz + 0.004), (cx - s * 0.032, -0.004, cz + 0.002), (cx - s * 0.018, -0.002, cz)], [0.0042, 0.0038, 0.0034], art_mat, segs=12, parent=parent)
        create_tube(f"Kidney_RenalVein_{side}", [(0.0, -0.010, cz - 0.003), (cx - s * 0.032, -0.008, cz - 0.003), (cx - s * 0.018, -0.004, cz - 0.002)], [0.0052, 0.0046, 0.0040], vein_mat, segs=12, parent=parent)

        # Adrenal Gland on superior pole
        create_ellipsoid(f"Kidney_AdrenalGland_{side}", (cx - s * 0.004, 0.0, cz + 0.044), (0.013, 0.009, 0.009), adrenal_mat, subdiv=2, parent=parent)

        # Ureters
        if include_full_ureters:
            # In human_body.glb: Organ_Kidneys is at (0, 0.032, 0.98), Organ_Bladder at (0, -0.028, 0.72)
            # Local to Organ_Kidneys: bladder entry is at (s*0.018, -0.052, -0.255)
            u_pts = [
                (cx - s * 0.020, -0.002, cz - 0.006),
                (cx - s * 0.024, -0.008, cz - 0.075),
                (s * 0.032, -0.018, -0.155),
                (s * 0.022, -0.042, -0.220),
                (s * 0.016, -0.054, -0.255),
            ]
        else:
            u_pts = [
                (cx - s * 0.020, -0.002, cz - 0.006),
                (cx - s * 0.024, -0.006, cz - 0.045),
                (cx - s * 0.028, -0.008, cz - 0.082),
            ]
        create_tube(f"Urinary_Ureter_{side}", u_pts, 0.0032, pelvis_mat, segs=10, parent=parent)

    create_multi_tubes("Kidney_SegmentalArtery", seg_art_branches, art_mat, segs=8, parent=parent)
    create_multi_tubes("Kidney_InterlobarArtery", interlobar_branches, art_mat, segs=8, parent=parent)
    create_multi_tubes("Kidney_ArcuateArtery", arcuate_branches, art_mat, segs=8, parent=parent)
    create_multi_tubes("Kidney_InterlobularArtery", interlobular_branches, art_mat, segs=6, parent=parent)


def build_nephron_micro():
    """Builds detailed 3D microscopic Nephron model."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    corp_mat = make_mat("Mat_Neph_Corpuscle", (0.94, 0.84, 0.68, 0.42), roughness=0.30, blend="BLEND")
    bowman_mat = make_mat("Mat_Neph_Bowman", (0.92, 0.78, 0.56, 1.0), roughness=0.36)
    glom_mat = make_mat("Mat_Neph_Glomerulus", (0.86, 0.16, 0.18, 1.0), roughness=0.32)
    pct_mat = make_mat("Mat_Neph_PCT", (0.90, 0.68, 0.36, 1.0), roughness=0.38)
    henle_mat = make_mat("Mat_Neph_Henle", (0.86, 0.76, 0.44, 1.0), roughness=0.38)
    dct_mat = make_mat("Mat_Neph_DCT", (0.88, 0.62, 0.32, 1.0), roughness=0.38)
    cd_mat = make_mat("Mat_Neph_Collecting", (0.92, 0.82, 0.62, 1.0), roughness=0.36)
    art_mat = make_mat("Mat_Neph_Art", (0.84, 0.14, 0.16, 1.0), roughness=0.30)
    vein_mat = make_mat("Mat_Neph_Vein", (0.18, 0.40, 0.84, 1.0), roughness=0.32)

    # 1. Renal Corpuscle outer shell (translucent) + Bowman's Capsule cup + Glomerulus tuft
    create_ellipsoid("Nephron_Corpuscle", (-0.18, 0.0, 0.14), (0.048, 0.046, 0.046), corp_mat, subdiv=3)
    create_ellipsoid("Nephron_BowmansCapsule", (-0.18, 0.015, 0.14), (0.040, 0.025, 0.040), bowman_mat, subdiv=3, front_half=False)
    glom_pts = [
        (-0.20, 0.0, 0.15), (-0.18, -0.012, 0.16), (-0.165, 0.008, 0.14),
        (-0.185, 0.012, 0.125), (-0.195, -0.008, 0.135), (-0.17, -0.005, 0.155),
    ]
    create_tube("Nephron_Glomerulus", glom_pts, 0.009, glom_mat, segs=12)

    # 2. Afferent & Efferent Arterioles
    create_tube("Nephron_AfferentArteriole", [(-0.28, 0.0, 0.17), (-0.23, 0.0, 0.16), (-0.20, 0.0, 0.15)], [0.011, 0.010, 0.009], art_mat, segs=12)
    create_tube("Nephron_EfferentArteriole", [(-0.17, -0.005, 0.155), (-0.14, 0.0, 0.18), (-0.08, 0.015, 0.15)], [0.007, 0.0065, 0.006], art_mat, segs=12)

    # 3. Proximal Convoluted Tubule (PCT)
    pct_pts = [
        (-0.14, 0.0, 0.13), (-0.11, -0.02, 0.16), (-0.08, 0.02, 0.12),
        (-0.05, -0.02, 0.16), (-0.02, 0.02, 0.11), (0.00, 0.0, 0.07),
    ]
    create_tube("Nephron_PCT", pct_pts, 0.013, pct_mat, segs=14)

    # 4. Loop of Henle (descending thin -> hairpin -> ascending thick)
    henle_pts = [
        (0.00, 0.0, 0.07), (0.00, 0.0, -0.05), (0.005, 0.0, -0.16),
        (0.028, 0.0, -0.185), (0.052, 0.0, -0.16), (0.055, 0.0, -0.02), (0.06, 0.0, 0.09),
    ]
    create_tube("Nephron_LoopOfHenle", henle_pts, [0.010, 0.007, 0.0065, 0.007, 0.009, 0.011, 0.012], henle_mat, segs=14)

    # 5. Distal Convoluted Tubule (DCT)
    dct_pts = [
        (0.06, 0.0, 0.09), (0.08, -0.02, 0.15), (0.11, 0.02, 0.12),
        (0.14, -0.015, 0.16), (0.175, 0.0, 0.14),
    ]
    create_tube("Nephron_DCT", dct_pts, 0.011, dct_mat, segs=14)

    # 6. Collecting Duct
    create_tube("Nephron_CollectingDuct", [(0.175, 0.0, 0.19), (0.175, 0.0, 0.04), (0.175, 0.0, -0.19)], [0.016, 0.017, 0.020], cd_mat, segs=16)

    # 7. Peritubular Capillaries & Vasa Recta
    create_multi_tubes("Nephron_PeritubularCapillaries", [
        ([(-0.08, 0.015, 0.15), (-0.06, 0.03, 0.11), (-0.02, -0.03, 0.14), (0.04, 0.03, 0.13), (0.12, -0.025, 0.11)], [0.005, 0.0045, 0.0045, 0.0045, 0.005]),
    ], vein_mat, segs=10)
    create_multi_tubes("Nephron_VasaRecta", [
        ([(-0.02, 0.02, 0.06), (-0.015, 0.022, -0.14), (0.03, 0.022, -0.165), (0.07, 0.022, -0.12), (0.075, 0.022, 0.06)], [0.0045, 0.004, 0.004, 0.004, 0.0045]),
    ], vein_mat, segs=10)


def build_bladder(parent=None):
    for n in [
        "Bladder_Detrusor", "Bladder_Trigone", "Bladder_Wall_Front", "Bladder_Wall",
        "Bladder_Neck", "Bladder_InternalSphincter", "Bladder_ExternalSphincter", "Bladder_Urethra",
    ]:
        remove_obj(n)

    wall_mat = make_mat("Mat_Bladder_Wall", (0.86, 0.56, 0.52, 1.0), roughness=0.40)
    det_mat = make_mat("Mat_Bladder_Detrusor", (0.78, 0.42, 0.40, 1.0), roughness=0.42)
    trig_mat = make_mat("Mat_Bladder_Trigone", (0.88, 0.62, 0.60, 1.0), roughness=0.35)
    sph_mat = make_mat("Mat_Bladder_Sphincter", (0.70, 0.34, 0.34, 1.0), roughness=0.42)

    create_ellipsoid("Bladder_Wall_Front", (0.0, -0.002, 0.005), (0.032, 0.028, 0.034), wall_mat, subdiv=3, parent=parent, front_half=True)
    create_ellipsoid("Bladder_Detrusor", (0.0, 0.002, 0.005), (0.031, 0.027, 0.033), det_mat, subdiv=3, parent=parent, front_half=False)
    create_ellipsoid("Bladder_Trigone", (0.0, 0.008, -0.006), (0.018, 0.012, 0.018), trig_mat, subdiv=2, parent=parent)
    create_tube("Bladder_Neck", [(0.0, 0.0, -0.022), (0.0, 0.0, -0.038)], [0.014, 0.009], det_mat, segs=14, parent=parent)
    create_ellipsoid("Bladder_InternalSphincter", (0.0, 0.0, -0.034), (0.011, 0.011, 0.006), sph_mat, subdiv=2, parent=parent)
    create_ellipsoid("Bladder_ExternalSphincter", (0.0, 0.0, -0.050), (0.011, 0.011, 0.006), sph_mat, subdiv=2, parent=parent)
    create_tube("Bladder_Urethra", [(0.0, 0.0, -0.038), (0.0, -0.002, -0.068)], [0.0065, 0.0055], trig_mat, segs=12, parent=parent)


def render_preview(name, cam_pos, target):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 960
    if not scene.world:
        scene.world = bpy.data.worlds.new("World")
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.03, 0.05, 0.09, 1.0)
    remove_obj("Preview_Cam")
    remove_obj("Preview_Key")
    cam_data = bpy.data.cameras.new("Preview_Cam")
    cam_obj = bpy.data.objects.new("Preview_Cam", cam_data)
    link_obj(cam_obj)
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = (mathutils.Vector(target) - mathutils.Vector(cam_pos)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj
    ldata = bpy.data.lights.new("Preview_Key", type="POINT")
    ldata.energy = 180.0
    lobj = bpy.data.objects.new("Preview_Key", ldata)
    link_obj(lobj)
    lobj.location = (1.5, -2.0, 2.0)
    scene.render.filepath = os.path.join(RENDERS_DIR, name)
    bpy.ops.render.render(write_still=True)
    remove_obj("Preview_Cam")
    remove_obj("Preview_Key")


def export_glb(filepath):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=filepath, export_format="GLB", use_selection=False, export_apply=True, export_materials="EXPORT")


def save_organ_both(slug):
    for base in [os.path.join(ASSETS_DIR, "models", "organs"), os.path.join(PUBLIC_MODELS_DIR, "organs")]:
        export_glb(os.path.join(base, f"{slug}.glb"))


def main():
    # 1. Kidneys
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_kidneys(include_full_ureters=False)
    save_organ_both("kidneys")
    for k in ["Kidney_Capsule_L", "Kidney_Capsule_R"]:
        bpy.data.objects[k].hide_render = True
    render_preview("kidney_cutaway.png", (0.0, -0.34, 0.01), (0.0, 0.0, 0.0))

    # 2. Nephron
    build_nephron_micro()
    save_organ_both("nephron")
    render_preview("nephron_3d.png", (0.0, -0.78, 0.02), (0.0, 0.0, 0.0))

    # 3. Bladder
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_bladder()
    save_organ_both("bladder")
    bpy.data.objects["Bladder_Wall_Front"].hide_render = True
    render_preview("bladder_cutaway.png", (0.0, -0.22, -0.01), (0.0, 0.0, -0.015))

    # 4. Embed into human_anatomy.blend & export human_body.glb
    blend_path = os.path.join(ASSETS_DIR, "human_anatomy.blend")
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    build_kidneys(parent=bpy.data.objects.get("Organ_Kidneys"), include_full_ureters=True)
    build_bladder(parent=bpy.data.objects.get("Organ_Bladder"))
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    for base in [os.path.join(ASSETS_DIR, "models"), PUBLIC_MODELS_DIR]:
        export_glb(os.path.join(base, "human_body.glb"))

    for o in bpy.data.objects:
        if o.name.startswith("Skin_") or o.name.startswith("Muscle_") or o.name.startswith("LargeIntestine_") or o.name.startswith("SmallIntestine_"):
            o.hide_render = True
    render_preview("urinary_body_front.png", (0.0, -1.35, 0.88), (0.0, 0.0, 0.86))
    print("6-BOSQICH BLENDER BUILD COMPLETE")


if __name__ == "__main__":
    main()

