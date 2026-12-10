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


def make_mat(name, rgba, roughness=0.38, metallic=0.02, blend="OPAQUE", emission=None):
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


def create_ellipsoid(name, center, radii, mat, subdiv=3, parent=None, front_half=None):
    remove_obj(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    for v in bm.verts:
        ux, uy, uz = v.co.x, v.co.y, v.co.z
        if front_half is True and uy > 0.0:
            uy = 0.0
        elif front_half is False and uy < 0.0:
            uy = 0.0
        v.co = mathutils.Vector((ux * radii[0], uy * radii[1], uz * radii[2])) + mathutils.Vector(center)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    return link_obj(obj, parent=parent)


def create_node_cluster(name, centers, radius, mat, parent=None):
    remove_obj(name)
    bm = bmesh.new()
    for c in centers:
        res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=radius)
        for v in res["verts"]:
            v.co.x *= 1.15
            v.co.y *= 0.85
            v.co += mathutils.Vector(c)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    return link_obj(obj, parent=parent)


def build_spleen(parent=None):
    for n in ["Spleen_Capsule", "Spleen_Pulp", "Spleen_RedPulp", "Spleen_WhitePulp",
              "Spleen_Trabeculae", "Spleen_CentralArteries", "Spleen_VenousSinuses"]:
        remove_obj(n)

    cap_mat = make_mat("Mat_Spleen_Cap", (0.48, 0.14, 0.22, 1.0), roughness=0.34)
    red_mat = make_mat("Mat_Spleen_Red", (0.58, 0.16, 0.20, 1.0), roughness=0.40)
    white_mat = make_mat("Mat_Spleen_White", (0.86, 0.84, 0.90, 1.0), roughness=0.38)
    trab_mat = make_mat("Mat_Spleen_Trab", (0.76, 0.56, 0.54, 1.0), roughness=0.45)
    art_mat = make_mat("Mat_Spleen_Art", (0.84, 0.14, 0.16, 1.0), roughness=0.32)
    sin_mat = make_mat("Mat_Spleen_Sin", (0.18, 0.36, 0.78, 1.0), roughness=0.32)

    create_ellipsoid("Spleen_Capsule", (0.0, -0.002, 0.0), (0.024, 0.034, 0.042), cap_mat, subdiv=3, parent=parent, front_half=True)
    create_ellipsoid("Spleen_RedPulp", (0.0, 0.002, 0.0), (0.023, 0.032, 0.040), red_mat, subdiv=3, parent=parent, front_half=False)
    create_node_cluster("Spleen_WhitePulp", [
        (0.006, -0.004, 0.018), (-0.004, -0.006, 0.005), (0.008, -0.004, -0.012), (-0.005, -0.005, -0.022),
    ], 0.0055, white_mat, parent=parent)
    create_multi_tubes("Spleen_Trabeculae", [
        ([(0.020, -0.002, 0.022), (0.005, -0.002, 0.012)], [0.002, 0.0015]),
        ([(0.020, -0.002, -0.018), (0.004, -0.002, -0.010)], [0.002, 0.0015]),
    ], trab_mat, segs=8, parent=parent)
    create_multi_tubes("Spleen_CentralArteries", [
        ([(-0.022, -0.004, 0.0), (-0.004, -0.004, 0.004), (0.010, -0.004, 0.020)], [0.0028, 0.0022, 0.0014]),
        ([(-0.004, -0.004, 0.004), (0.010, -0.004, -0.016)], [0.0020, 0.0014]),
    ], art_mat, segs=8, parent=parent)
    create_multi_tubes("Spleen_VenousSinuses", [
        ([(-0.022, -0.008, -0.005), (0.000, -0.006, -0.002), (0.012, -0.006, 0.012)], [0.0032, 0.0024, 0.0016]),
        ([(0.000, -0.006, -0.002), (0.012, -0.006, -0.020)], [0.0022, 0.0016]),
    ], sin_mat, segs=8, parent=parent)


def build_lymph_node_micro():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cap_mat = make_mat("Mat_LN_Cap", (0.44, 0.72, 0.36, 1.0), roughness=0.36)
    cort_mat = make_mat("Mat_LN_Cort", (0.76, 0.56, 0.62, 1.0), roughness=0.40)
    foll_mat = make_mat("Mat_LN_Foll", (0.58, 0.44, 0.72, 1.0), roughness=0.38)
    germ_mat = make_mat("Mat_LN_Germ", (0.92, 0.86, 0.78, 1.0), roughness=0.35)
    para_mat = make_mat("Mat_LN_Para", (0.68, 0.46, 0.54, 1.0), roughness=0.42)
    med_mat = make_mat("Mat_LN_Med", (0.54, 0.34, 0.42, 1.0), roughness=0.44)
    cord_mat = make_mat("Mat_LN_Cord", (0.78, 0.52, 0.58, 1.0), roughness=0.40)
    sin_mat = make_mat("Mat_LN_Sin", (0.52, 0.82, 0.44, 1.0), roughness=0.34)
    trab_mat = make_mat("Mat_LN_Trab", (0.62, 0.78, 0.54, 1.0), roughness=0.42)

    create_ellipsoid("LymphNode_Capsule", (0.0, -0.003, 0.0), (0.075, 0.048, 0.095), cap_mat, subdiv=3, front_half=True)
    create_ellipsoid("LymphNode_Cortex", (0.0, 0.003, 0.0), (0.072, 0.045, 0.092), cort_mat, subdiv=3, front_half=False)
    create_ellipsoid("LymphNode_Paracortex", (-0.006, 0.001, 0.0), (0.048, 0.032, 0.064), para_mat, subdiv=2, front_half=False)
    create_ellipsoid("LymphNode_Medulla", (0.015, 0.0, 0.0), (0.032, 0.022, 0.042), med_mat, subdiv=2)

    # Follicles + Germinal Centers arranged along convex cortex
    foll_centers = [(-0.042, -0.006, 0.048), (-0.052, -0.006, 0.018), (-0.052, -0.006, -0.018),
                    (-0.040, -0.006, -0.048), (-0.015, -0.006, 0.068), (-0.015, -0.006, -0.068)]
    create_node_cluster("LymphNode_Follicles", foll_centers, 0.012, foll_mat)
    create_node_cluster("LymphNode_GerminalCenters", [(c[0], c[1] - 0.004, c[2]) for c in foll_centers], 0.0065, germ_mat)

    # Trabeculae
    trab_branches = [([(-0.065, -0.004, 0.035), (-0.032, -0.004, 0.022)], [0.003, 0.002]),
                     ([(-0.065, -0.004, -0.035), (-0.032, -0.004, -0.022)], [0.003, 0.002])]
    create_multi_tubes("LymphNode_Trabeculae", trab_branches, trab_mat, segs=8)

    # Medullary cords & sinuses
    create_multi_tubes("LymphNode_MedullaryCords", [
        ([(0.005, -0.004, 0.022), (0.032, -0.004, 0.010)], [0.004, 0.003]),
        ([(0.005, -0.004, -0.022), (0.032, -0.004, -0.010)], [0.004, 0.003]),
    ], cord_mat, segs=8)
    create_multi_tubes("LymphNode_MedullarySinuses", [
        ([(0.008, -0.006, 0.0), (0.048, -0.006, 0.0)], [0.0045, 0.005]),
    ], sin_mat, segs=8)

    # Afferent & Efferent vessels
    create_multi_tubes("LymphNode_AfferentVessels", [
        ([(-0.115, -0.004, 0.055), (-0.068, -0.004, 0.038)], [0.006, 0.005]),
        ([(-0.120, -0.004, 0.000), (-0.072, -0.004, 0.000)], [0.006, 0.005]),
        ([(-0.115, -0.004, -0.055), (-0.068, -0.004, -0.038)], [0.006, 0.005]),
    ], sin_mat, segs=10)
    create_multi_tubes("LymphNode_EfferentVessel", [
        ([(0.048, -0.004, 0.0), (0.125, -0.004, 0.0)], [0.008, 0.0075]),
    ], sin_mat, segs=12)


def build_thymus_micro():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cap_mat = make_mat("Mat_Thy_Cap", (0.86, 0.64, 0.56, 1.0), roughness=0.38)
    lobe_mat = make_mat("Mat_Thy_Lobe", (0.84, 0.56, 0.50, 1.0), roughness=0.40)
    cort_mat = make_mat("Mat_Thy_Cort", (0.70, 0.44, 0.56, 1.0), roughness=0.40)
    med_mat = make_mat("Mat_Thy_Med", (0.88, 0.70, 0.72, 1.0), roughness=0.38)
    hass_mat = make_mat("Mat_Thy_Hassall", (0.96, 0.84, 0.54, 1.0), roughness=0.32)

    create_ellipsoid("Thymus_Capsule", (0.0, -0.003, 0.0), (0.055, 0.025, 0.075), cap_mat, subdiv=3, front_half=True)
    create_ellipsoid("Thymus_RightLobe", (-0.026, 0.002, 0.0), (0.026, 0.022, 0.070), lobe_mat, subdiv=3, front_half=False)
    create_ellipsoid("Thymus_LeftLobe", (0.026, 0.002, 0.0), (0.026, 0.022, 0.070), lobe_mat, subdiv=3, front_half=False)
    lob_centers = [(-0.026, -0.004, 0.032), (-0.028, -0.004, 0.0), (-0.024, -0.004, -0.032),
                   (0.026, -0.004, 0.032), (0.028, -0.004, 0.0), (0.024, -0.004, -0.032)]
    create_node_cluster("Thymus_Lobules", lob_centers, 0.013, cort_mat)
    create_node_cluster("Thymus_Cortex", lob_centers, 0.010, cort_mat)
    create_node_cluster("Thymus_Medulla", [(c[0], c[1] - 0.003, c[2]) for c in lob_centers], 0.0065, med_mat)
    create_node_cluster("Thymus_HassallsCorpuscles", [(c[0], c[1] - 0.005, c[2]) for c in lob_centers], 0.003, hass_mat)


def build_immune_cells_micro():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    t_mat = make_mat("Mat_IC_T", (0.28, 0.72, 0.94, 1.0), roughness=0.30, emission=(0.12, 0.55, 0.85, 1.0))
    b_mat = make_mat("Mat_IC_B", (0.44, 0.84, 0.48, 1.0), roughness=0.30, emission=(0.20, 0.65, 0.30, 1.0))
    mac_mat = make_mat("Mat_IC_Mac", (0.90, 0.54, 0.28, 1.0), roughness=0.38)
    neu_mat = make_mat("Mat_IC_Neu", (0.76, 0.58, 0.92, 0.85), roughness=0.30, blend="BLEND")
    dend_mat = make_mat("Mat_IC_Dend", (0.96, 0.80, 0.32, 1.0), roughness=0.34)
    nk_mat = make_mat("Mat_IC_NK", (0.92, 0.34, 0.48, 1.0), roughness=0.32)
    plas_mat = make_mat("Mat_IC_Plas", (0.34, 0.86, 0.80, 1.0), roughness=0.32)

    # 7 distinct immune cells arranged in a clean 3D gallery
    create_ellipsoid("Immune_TCell", (-0.24, 0.0, 0.06), (0.042, 0.042, 0.042), t_mat, subdiv=3)
    create_ellipsoid("Immune_BCell", (-0.08, 0.0, 0.06), (0.044, 0.044, 0.044), b_mat, subdiv=3)
    # Macrophage with pseudopodia
    create_multi_tubes("Immune_Macrophage", [
        ([(0.08, 0.0, 0.06), (0.13, 0.02, 0.09)], [0.045, 0.015]),
        ([(0.08, 0.0, 0.06), (0.04, -0.02, 0.11)], [0.040, 0.014]),
        ([(0.08, 0.0, 0.06), (0.12, -0.02, 0.02)], [0.042, 0.016]),
    ], mac_mat, segs=12)
    create_ellipsoid("Immune_Neutrophil", (0.24, 0.0, 0.06), (0.046, 0.046, 0.046), neu_mat, subdiv=3)
    # Dendritic cell with stellate arms
    dend_branches = []
    for k in range(6):
        a = k * math.pi / 3.0
        dend_branches.append(([(-0.16, 0.0, -0.08), (-0.16 + math.cos(a) * 0.068, math.sin(a) * 0.025, -0.08 + math.sin(a) * 0.068)], [0.024, 0.005]))
    create_multi_tubes("Immune_DendriticCell", dend_branches, dend_mat, segs=10)
    create_ellipsoid("Immune_NKCell", (0.0, 0.0, -0.08), (0.045, 0.045, 0.045), nk_mat, subdiv=3)
    create_ellipsoid("Immune_PlasmaCell", (0.16, 0.0, -0.08), (0.048, 0.038, 0.042), plas_mat, subdiv=3)


def build_body_lymphatics():
    # Clean old Lymph_* objects
    for o in list(bpy.data.objects):
        if o.name.startswith("Lymph_"):
            bpy.data.objects.remove(o, do_unlink=True)

    duct_mat = make_mat("Mat_Lymph_Duct", (0.26, 0.84, 0.56, 1.0), roughness=0.30, emission=(0.14, 0.68, 0.42, 1.0))
    node_mat = make_mat("Mat_Lymph_Node", (0.34, 0.90, 0.48, 1.0), roughness=0.34, emission=(0.18, 0.72, 0.36, 1.0))
    org_mat = make_mat("Mat_Lymph_Organ", (0.84, 0.54, 0.52, 1.0), roughness=0.38)

    # Major Ducts & Regional Vessels
    create_multi_tubes("Lymph_Vessel_ThoracicDuct", [
        ([(0.005, 0.018, 0.94), (0.008, 0.022, 1.15), (0.012, 0.016, 1.34), (0.032, -0.006, 1.40)], [0.0042, 0.0038, 0.0035, 0.0032]),
    ], duct_mat, segs=10)

    create_multi_tubes("Lymph_Vessel_RightDuct", [
        ([(-0.040, -0.004, 1.36), (-0.034, -0.008, 1.40)], [0.0032, 0.0030]),
    ], duct_mat, segs=8)

    create_multi_tubes("Lymph_Vessel_Cervical", [
        ([(0.032, -0.006, 1.40), (0.038, -0.012, 1.50), (0.030, -0.025, 1.56)], [0.0024, 0.0022, 0.0018]),
        ([(-0.034, -0.008, 1.40), (-0.038, -0.012, 1.50), (-0.030, -0.025, 1.56)], [0.0024, 0.0022, 0.0018]),
    ], duct_mat, segs=8)

    create_multi_tubes("Lymph_Vessel_Axillary", [
        ([(0.032, -0.006, 1.40), (0.125, -0.010, 1.32), (0.205, -0.008, 1.24), (0.255, -0.012, 0.92)], [0.0026, 0.0024, 0.0020, 0.0016]),
        ([(-0.034, -0.008, 1.40), (-0.125, -0.010, 1.32), (-0.205, -0.008, 1.24), (-0.255, -0.012, 0.92)], [0.0026, 0.0024, 0.0020, 0.0016]),
    ], duct_mat, segs=8)

    create_multi_tubes("Lymph_Vessel_Thoracic", [
        ([(0.008, 0.020, 1.18), (0.055, -0.008, 1.25), (0.012, 0.016, 1.32)], [0.0022, 0.0020, 0.0022]),
        ([(0.008, 0.020, 1.18), (-0.055, -0.008, 1.25), (-0.034, -0.008, 1.38)], [0.0022, 0.0020, 0.0022]),
    ], duct_mat, segs=8)

    create_multi_tubes("Lymph_Vessel_Abdominal", [
        ([(0.005, 0.018, 0.94), (-0.025, -0.012, 0.98), (0.045, -0.010, 1.02)], [0.0028, 0.0022, 0.0022]),
    ], duct_mat, segs=8)

    create_multi_tubes("Lymph_Vessel_Pelvic", [
        ([(0.005, 0.018, 0.94), (0.042, -0.012, 0.84), (0.068, -0.036, 0.78)], [0.0028, 0.0026, 0.0024]),
        ([(0.005, 0.018, 0.94), (-0.042, -0.012, 0.84), (-0.068, -0.036, 0.78)], [0.0028, 0.0026, 0.0024]),
    ], duct_mat, segs=8)

    create_multi_tubes("Lymph_Vessel_Limb_Legs", [
        ([(0.068, -0.036, 0.78), (0.082, -0.022, 0.45), (0.088, -0.018, 0.10)], [0.0024, 0.0020, 0.0016]),
        ([(-0.068, -0.036, 0.78), (-0.082, -0.022, 0.45), (-0.088, -0.018, 0.10)], [0.0024, 0.0020, 0.0016]),
    ], duct_mat, segs=8)

    # 11 Regional Lymph Node Groups
    create_node_cluster("Lymph_Node_Cervical", [(0.038, -0.012, 1.48), (-0.038, -0.012, 1.48), (0.040, -0.010, 1.44), (-0.040, -0.010, 1.44)], 0.0085, node_mat)
    create_node_cluster("Lymph_Node_Submandibular", [(0.028, -0.042, 1.54), (-0.028, -0.042, 1.54)], 0.0075, node_mat)
    create_node_cluster("Lymph_Node_Preauricular", [(0.062, -0.012, 1.59), (-0.062, -0.012, 1.59)], 0.0065, node_mat)
    create_node_cluster("Lymph_Node_Supraclavicular", [(0.046, -0.022, 1.40), (-0.046, -0.022, 1.40)], 0.0080, node_mat)
    create_node_cluster("Lymph_Node_Axillary", [(0.135, -0.012, 1.32), (-0.135, -0.012, 1.32), (0.145, -0.010, 1.29), (-0.145, -0.010, 1.29)], 0.0095, node_mat)
    create_node_cluster("Lymph_Node_Thoracic", [(0.020, -0.014, 1.28), (-0.020, -0.014, 1.28)], 0.0080, node_mat)
    create_node_cluster("Lymph_Node_Abdominal", [(0.015, 0.012, 1.00), (-0.015, 0.012, 0.98)], 0.0085, node_mat)
    create_node_cluster("Lymph_Node_Mesenteric", [(0.012, -0.015, 0.91), (-0.014, -0.016, 0.89), (0.002, -0.018, 0.87)], 0.0075, node_mat)
    create_node_cluster("Lymph_Node_Pelvic", [(0.044, -0.008, 0.84), (-0.044, -0.008, 0.84)], 0.0085, node_mat)
    create_node_cluster("Lymph_Node_Inguinal", [(0.068, -0.036, 0.78), (-0.068, -0.036, 0.78), (0.074, -0.032, 0.76), (-0.074, -0.032, 0.76)], 0.0095, node_mat)
    create_node_cluster("Lymph_Node_Popliteal", [(0.092, 0.024, 0.45), (-0.092, 0.024, 0.45)], 0.0080, node_mat)

    # Other Lymphoid Structures
    create_ellipsoid("Lymph_Organ_Thymus", (0.0, -0.028, 1.33), (0.026, 0.012, 0.034), org_mat, subdiv=2)
    create_node_cluster("Lymph_Organ_Tonsils_Ring", [(0.014, -0.028, 1.57), (-0.014, -0.028, 1.57)], 0.007, org_mat)
    create_node_cluster("Lymph_Organ_PeyersPatches", [(0.018, -0.022, 0.86), (-0.018, -0.022, 0.85)], 0.006, org_mat)
    create_ellipsoid("Lymph_Organ_AppendixLymphoid", (-0.068, -0.018, 0.77), (0.006, 0.006, 0.014), org_mat, subdiv=2)
    create_multi_tubes("Lymph_Organ_BoneMarrow", [
        ([(0.098, 0.0, 0.78), (0.098, 0.0, 0.56)], [0.006, 0.006]),
        ([(-0.098, 0.0, 0.78), (-0.098, 0.0, 0.56)], [0.006, 0.006]),
    ], make_mat("Mat_Bone_Marrow", (0.86, 0.30, 0.28, 1.0), roughness=0.42), segs=8)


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
    lobj.location = (1.5, -2.2, 2.0)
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
    # 1. Spleen
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_spleen()
    save_organ_both("spleen")
    bpy.data.objects["Spleen_Capsule"].hide_render = True
    render_preview("spleen_cutaway.png", (0.0, -0.18, 0.0), (0.0, 0.0, 0.0))

    # 2. Lymph Node
    build_lymph_node_micro()
    save_organ_both("lymph_node")
    bpy.data.objects["LymphNode_Capsule"].hide_render = True
    render_preview("lymph_node_cutaway.png", (0.0, -0.34, 0.0), (0.0, 0.0, 0.0))

    # 3. Thymus
    build_thymus_micro()
    save_organ_both("thymus")

    # 4. Immune Cells
    build_immune_cells_micro()
    save_organ_both("immune_cells")
    render_preview("immune_cells_3d.png", (0.0, -0.75, 0.0), (0.0, 0.0, 0.0))

    # 5. Embed into human_anatomy.blend & export human_body.glb
    blend_path = os.path.join(ASSETS_DIR, "human_anatomy.blend")
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    build_spleen(parent=bpy.data.objects.get("Organ_Spleen"))
    build_body_lymphatics()
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    for base in [os.path.join(ASSETS_DIR, "models"), PUBLIC_MODELS_DIR]:
        export_glb(os.path.join(base, "human_body.glb"))

    for o in bpy.data.objects:
        if o.name.startswith("Skin_") or o.name.startswith("Muscle_"):
            o.hide_render = True
    render_preview("lymphatic_body_front.png", (0.0, -2.55, 0.95), (0.0, 0.0, 0.90))
    print("8-BOSQICH BLENDER BUILD COMPLETE")


if __name__ == "__main__":
    main()

