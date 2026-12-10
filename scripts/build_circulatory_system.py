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


def make_mat(name, rgba, roughness=0.32, metallic=0.02, blend="OPAQUE"):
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


def build_full_vascular_tree():
    # Remove old Vessel_* objects cleanly
    for o in list(bpy.data.objects):
        if o.name.startswith("Vessel_"):
            bpy.data.objects.remove(o, do_unlink=True)

    art_mat = make_mat("Mat_Vessel_Artery", (0.82, 0.12, 0.14, 1.0), roughness=0.30)
    vein_mat = make_mat("Mat_Vessel_Vein", (0.14, 0.34, 0.78, 1.0), roughness=0.32)
    portal_mat = make_mat("Mat_Vessel_Portal", (0.36, 0.24, 0.62, 1.0), roughness=0.34)
    valve_mat = make_mat("Mat_Vessel_Valve", (0.28, 0.54, 0.90, 1.0), roughness=0.28)

    # ======================== ARTERIES ========================
    # Heart center ~ (0.015, -0.025, 1.24)
    create_multi_tubes("Vessel_Art_Aorta_Root_Ascending", [
        ([(0.015, -0.020, 1.24), (0.008, -0.022, 1.29), (-0.004, -0.020, 1.33)], [0.011, 0.011, 0.0105]),
    ], art_mat, segs=14)

    create_multi_tubes("Vessel_Art_Aorta_Arch", [
        ([(-0.004, -0.020, 1.33), (-0.004, -0.010, 1.355), (0.006, 0.006, 1.35), (0.012, 0.018, 1.32)], [0.0105, 0.010, 0.0095, 0.009]),
    ], art_mat, segs=14)

    create_multi_tubes("Vessel_Art_Aorta_Thoracic", [
        ([(0.012, 0.018, 1.32), (0.008, 0.024, 1.22), (0.004, 0.024, 1.10)], [0.009, 0.0085, 0.008]),
    ], art_mat, segs=14)

    create_multi_tubes("Vessel_Art_Aorta_Abdominal", [
        ([(0.004, 0.024, 1.10), (0.002, 0.020, 1.00), (0.002, 0.015, 0.90)], [0.008, 0.0075, 0.007]),
    ], art_mat, segs=14)

    create_multi_tubes("Vessel_Art_Brachiocephalic", [
        ([(-0.004, -0.014, 1.352), (-0.018, -0.008, 1.385), (-0.024, -0.004, 1.41)], [0.0065, 0.006, 0.0055]),
    ], art_mat, segs=12)

    # Celiac, Hepatic, Splenic & Mesenteric Arteries
    create_multi_tubes("Vessel_Art_Celiac_Hepatic_Splenic", [
        ([(0.003, 0.022, 1.07), (0.002, 0.002, 1.06)], [0.0045, 0.004]),
        ([(0.002, 0.002, 1.06), (-0.032, -0.018, 1.055), (-0.052, -0.032, 1.05)], [0.0035, 0.003, 0.0025]),
        ([(0.002, 0.002, 1.06), (0.052, 0.008, 1.055), (0.095, 0.014, 1.05)], [0.0035, 0.003, 0.0025]),
    ], art_mat, segs=10)

    create_multi_tubes("Vessel_Art_Mesenteric_SupInf", [
        ([(0.003, 0.021, 1.04), (0.006, -0.004, 0.98), (0.012, -0.018, 0.91)], [0.004, 0.0034, 0.0025]),
        ([(0.002, 0.018, 0.94), (0.022, 0.002, 0.89), (0.036, -0.004, 0.83)], [0.0032, 0.0026, 0.002]),
    ], art_mat, segs=10)

    # ======================== VEINS (CORE) ========================
    create_multi_tubes("Vessel_Vein_SVC", [
        ([(-0.022, -0.014, 1.38), (-0.020, -0.018, 1.32), (-0.018, -0.018, 1.26)], [0.0095, 0.010, 0.0105]),
    ], vein_mat, segs=14)

    create_multi_tubes("Vessel_Vein_IVC", [
        ([(-0.014, 0.015, 0.90), (-0.015, 0.018, 1.02), (-0.016, 0.014, 1.14), (-0.016, -0.008, 1.23)], [0.0085, 0.0095, 0.0105, 0.011]),
    ], vein_mat, segs=14)

    create_multi_tubes("Vessel_Vein_Pulmonary_LR", [
        ([(0.018, -0.005, 1.26), (0.068, 0.004, 1.27)], [0.0048, 0.0042]),
        ([(0.012, -0.005, 1.26), (-0.068, 0.004, 1.27)], [0.0048, 0.0042]),
    ], art_mat, segs=10)

    create_multi_tubes("Vessel_Vein_Hepatic_Portal", [
        ([(-0.055, -0.030, 1.07), (-0.016, 0.012, 1.09)], [0.0045, 0.0055]),
        ([(0.008, -0.010, 0.95), (-0.015, -0.018, 1.00), (-0.045, -0.030, 1.04)], [0.0042, 0.0048, 0.0045]),
    ], portal_mat, segs=10)

    # ======================== PAIRED LEFT/RIGHT VESSELS ========================
    for side, s in [("L", 1.0), ("R", -1.0)]:
        # Carotids & Jugulars
        c_start = (0.006, 0.004, 1.35) if s > 0 else (-0.024, -0.004, 1.41)
        create_multi_tubes(f"Vessel_Art_Carotid_Common_{side}", [
            ([c_start, (s * 0.028, 0.002, 1.45), (s * 0.030, 0.004, 1.52)], [0.0042, 0.0038, 0.0036]),
        ], art_mat, segs=10)
        create_multi_tubes(f"Vessel_Art_Carotid_IntExt_{side}", [
            ([(s * 0.030, 0.004, 1.52), (s * 0.028, 0.008, 1.58), (s * 0.026, 0.005, 1.63)], [0.0032, 0.0026, 0.0022]),
            ([(s * 0.030, 0.004, 1.52), (s * 0.036, -0.012, 1.57), (s * 0.032, -0.028, 1.62)], [0.0028, 0.0022, 0.0018]),
        ], art_mat, segs=8)
        create_multi_tubes(f"Vessel_Art_Vertebral_{side}", [
            ([(s * 0.048, 0.012, 1.40), (s * 0.020, 0.042, 1.46), (s * 0.016, 0.036, 1.57), (0.0, 0.015, 1.61)], [0.0024, 0.0022, 0.0020, 0.0018]),
        ], art_mat, segs=8)

        # Upper Limb Arteries
        sub_start = (0.008, 0.006, 1.35) if s > 0 else (-0.024, -0.004, 1.41)
        create_multi_tubes(f"Vessel_Art_Subclavian_{side}", [
            ([sub_start, (s * 0.068, 0.008, 1.405), (s * 0.125, 0.008, 1.40)], [0.0048, 0.0044, 0.0040]),
        ], art_mat, segs=10)
        create_multi_tubes(f"Vessel_Art_Axillary_{side}", [
            ([(s * 0.125, 0.008, 1.40), (s * 0.175, 0.004, 1.38), (s * 0.205, 0.002, 1.35)], [0.0040, 0.0036, 0.0034]),
        ], art_mat, segs=10)
        create_multi_tubes(f"Vessel_Art_Brachial_{side}", [
            ([(s * 0.205, 0.002, 1.35), (s * 0.220, -0.002, 1.24), (s * 0.232, -0.004, 1.11)], [0.0034, 0.0030, 0.0028]),
        ], art_mat, segs=10)
        create_multi_tubes(f"Vessel_Art_Radial_Ulnar_{side}", [
            ([(s * 0.232, -0.004, 1.11), (s * 0.256, -0.008, 0.99), (s * 0.270, -0.010, 0.87)], [0.0024, 0.0020, 0.0018]),
            ([(s * 0.232, -0.004, 1.11), (s * 0.238, 0.006, 0.99), (s * 0.254, 0.002, 0.87)], [0.0024, 0.0020, 0.0018]),
        ], art_mat, segs=8)
        create_multi_tubes(f"Vessel_Art_Palmar_Digital_{side}", [
            ([(s * 0.270, -0.010, 0.87), (s * 0.264, -0.008, 0.82), (s * 0.254, 0.002, 0.87)], [0.0016, 0.0016, 0.0016]),
            ([(s * 0.264, -0.008, 0.82), (s * 0.268, -0.008, 0.74)], [0.0012, 0.0009]),
            ([(s * 0.264, -0.008, 0.82), (s * 0.282, -0.010, 0.77)], [0.0012, 0.0009]),
        ], art_mat, segs=8)

        # Renal & Lower Limb Arteries
        z_ren = 0.99 if s > 0 else 0.97
        create_multi_tubes(f"Vessel_Art_Renal_{side}", [
            ([(0.002, 0.020, z_ren), (s * 0.032, 0.028, z_ren), (s * 0.048, 0.030, z_ren)], [0.0038, 0.0034, 0.0030]),
        ], art_mat, segs=10)

        create_multi_tubes(f"Vessel_Art_Iliac_Common_{side}", [
            ([(0.002, 0.015, 0.90), (s * 0.032, 0.010, 0.86), (s * 0.056, 0.004, 0.83)], [0.0052, 0.0048, 0.0045]),
        ], art_mat, segs=10)
        create_multi_tubes(f"Vessel_Art_Iliac_IntExt_{side}", [
            ([(s * 0.056, 0.004, 0.83), (s * 0.042, 0.014, 0.77)], [0.0032, 0.0024]),
            ([(s * 0.056, 0.004, 0.83), (s * 0.078, -0.010, 0.78)], [0.0044, 0.0040]),
        ], art_mat, segs=10)
        create_multi_tubes(f"Vessel_Art_Femoral_Deep_{side}", [
            ([(s * 0.078, -0.010, 0.78), (s * 0.088, -0.016, 0.64), (s * 0.092, 0.004, 0.52)], [0.0038, 0.0034, 0.0030]),
            ([(s * 0.082, -0.012, 0.74), (s * 0.080, 0.002, 0.60)], [0.0028, 0.0020]),
        ], art_mat, segs=10)
        create_multi_tubes(f"Vessel_Art_Popliteal_{side}", [
            ([(s * 0.092, 0.004, 0.52), (s * 0.094, 0.022, 0.45), (s * 0.094, 0.020, 0.39)], [0.0030, 0.0028, 0.0026]),
        ], art_mat, segs=10)
        create_multi_tubes(f"Vessel_Art_Tibial_Fibular_{side}", [
            ([(s * 0.094, 0.020, 0.39), (s * 0.092, -0.014, 0.24), (s * 0.090, -0.016, 0.09)], [0.0022, 0.0019, 0.0016]),
            ([(s * 0.094, 0.020, 0.39), (s * 0.092, 0.014, 0.24), (s * 0.088, 0.008, 0.09)], [0.0024, 0.0020, 0.0016]),
            ([(s * 0.094, 0.018, 0.36), (s * 0.106, 0.010, 0.22), (s * 0.102, 0.006, 0.10)], [0.0018, 0.0015, 0.0012]),
        ], art_mat, segs=8)
        create_multi_tubes(f"Vessel_Art_Pedal_Digital_{side}", [
            ([(s * 0.090, -0.016, 0.09), (s * 0.092, -0.042, 0.035), (s * 0.088, -0.082, 0.018)], [0.0015, 0.0012, 0.0009]),
            ([(s * 0.092, -0.042, 0.035), (s * 0.108, -0.075, 0.018)], [0.0012, 0.0009]),
        ], art_mat, segs=8)

        # ======================== PAIRED VEINS ========================
        create_multi_tubes(f"Vessel_Vein_Brachiocephalic_{side}", [
            ([(-0.022, -0.014, 1.38), (s * 0.034, -0.008, 1.40)], [0.0070, 0.0062]),
        ], vein_mat, segs=12)
        create_multi_tubes(f"Vessel_Vein_Jugular_IntExt_{side}", [
            ([(s * 0.034, -0.008, 1.40), (s * 0.036, 0.000, 1.50), (s * 0.032, 0.004, 1.60)], [0.0045, 0.0040, 0.0034]),
            ([(s * 0.040, -0.006, 1.41), (s * 0.044, -0.006, 1.52)], [0.0026, 0.0020]),
        ], vein_mat, segs=10)
        create_multi_tubes(f"Vessel_Vein_Subclavian_Axillary_{side}", [
            ([(s * 0.034, -0.008, 1.40), (s * 0.125, 0.000, 1.39), (s * 0.205, -0.004, 1.34)], [0.0052, 0.0044, 0.0038]),
        ], vein_mat, segs=10)
        create_multi_tubes(f"Vessel_Vein_Brachial_Radial_Hand_{side}", [
            ([(s * 0.205, -0.004, 1.34), (s * 0.226, -0.008, 1.11), (s * 0.264, -0.014, 0.87), (s * 0.268, -0.014, 0.77)], [0.0034, 0.0028, 0.0020, 0.0014]),
        ], vein_mat, segs=8)
        create_multi_tubes(f"Vessel_Vein_Renal_{side}", [
            ([(-0.015, 0.016, z_ren - 0.005), (s * 0.032, 0.022, z_ren - 0.005), (s * 0.048, 0.026, z_ren - 0.004)], [0.0045, 0.0040, 0.0036]),
        ], vein_mat, segs=10)
        create_multi_tubes(f"Vessel_Vein_Iliac_Femoral_{side}", [
            ([(-0.014, 0.015, 0.90), (s * 0.046, 0.006, 0.83), (s * 0.074, -0.014, 0.76), (s * 0.088, 0.016, 0.45)], [0.0052, 0.0046, 0.0040, 0.0032]),
        ], vein_mat, segs=10)
        create_multi_tubes(f"Vessel_Vein_Saphenous_Valves_{side}", [
            ([(s * 0.070, -0.018, 0.76), (s * 0.068, -0.024, 0.45), (s * 0.072, -0.016, 0.12)], [0.0024, 0.0022, 0.0018]),
            # Venous valve cusp rings
            ([(s * 0.068, -0.024, 0.56), (s * 0.068, -0.024, 0.545)], [0.0032, 0.0032]),
            ([(s * 0.069, -0.022, 0.34), (s * 0.069, -0.022, 0.325)], [0.0030, 0.0030]),
        ], valve_mat, segs=8)
        create_multi_tubes(f"Vessel_Vein_Tibial_Pedal_{side}", [
            ([(s * 0.088, 0.016, 0.45), (s * 0.086, 0.010, 0.12), (s * 0.088, -0.046, 0.03), (s * 0.090, -0.080, 0.016)], [0.0026, 0.0020, 0.0015, 0.0010]),
        ], vein_mat, segs=8)


def build_capillaries_micro():
    """Builds magnified 3D Capillary Bed model."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    art_mat = make_mat("Mat_Cap_Art", (0.84, 0.14, 0.16, 1.0), roughness=0.30)
    vein_mat = make_mat("Mat_Cap_Vein", (0.16, 0.38, 0.82, 1.0), roughness=0.30)
    net_mat = make_mat("Mat_Cap_Net", (0.68, 0.24, 0.52, 1.0), roughness=0.32)
    wall_mat = make_mat("Mat_Cap_Wall", (0.94, 0.72, 0.68, 0.45), roughness=0.35, blend="BLEND")
    endo_mat = make_mat("Mat_Cap_Endo", (0.96, 0.84, 0.48, 1.0), roughness=0.36)
    tissue_mat = make_mat("Mat_Cap_Tissue", (0.86, 0.64, 0.62, 0.22), roughness=0.50, blend="BLEND")

    create_multi_tubes("Capillary_Arteriole", [
        ([(-0.28, 0.0, 0.0), (-0.16, 0.0, 0.0)], [0.024, 0.018]),
    ], art_mat, segs=16)

    create_multi_tubes("Capillary_Venule", [
        ([(0.16, 0.0, 0.0), (0.28, 0.0, 0.0)], [0.018, 0.024]),
    ], vein_mat, segs=16)

    # Capillary network meshwork
    net_branches = []
    for z_off in [-0.08, -0.04, 0.0, 0.04, 0.08]:
        y_off = 0.025 * math.sin(z_off * 25.0)
        net_branches.append((
            [(-0.16, 0.0, 0.0), (-0.08, y_off, z_off * 0.8), (0.0, -y_off, z_off), (0.08, y_off, z_off * 0.8), (0.16, 0.0, 0.0)],
            [0.008, 0.0055, 0.005, 0.0055, 0.008],
        ))
    # Cross-anastomoses
    net_branches.append(([(-0.04, 0.01, -0.05), (0.04, -0.01, 0.02)], [0.0045, 0.0045]))
    net_branches.append(([(-0.04, -0.01, 0.05), (0.04, 0.01, -0.02)], [0.0045, 0.0045]))
    create_multi_tubes("Capillary_Network", net_branches, net_mat, segs=10)

    # Single-layer Capillary Wall sleeve & Endothelial Cell nuclei
    create_multi_tubes("Capillary_Wall", [
        ([(-0.06, 0.0, 0.0), (0.06, 0.0, 0.0)], [0.011, 0.011]),
    ], wall_mat, segs=16)
    create_multi_tubes("Capillary_EndothelialCells", [
        ([(-0.04, 0.009, 0.004), (-0.02, 0.009, 0.004)], [0.004, 0.004]),
        ([(0.02, -0.009, -0.004), (0.04, -0.009, -0.004)], [0.004, 0.004]),
        ([(0.00, 0.006, 0.082), (0.02, 0.006, 0.082)], [0.004, 0.004]),
    ], endo_mat, segs=10)

    # Tissue exchange zone
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    for v in bm.verts:
        v.co.x *= 0.14
        v.co.y *= 0.08
        v.co.z *= 0.11
    mesh = bpy.data.meshes.new("Capillary_TissueExchange_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    t_obj = bpy.data.objects.new("Capillary_TissueExchange", mesh)
    t_obj.data.materials.append(tissue_mat)
    link_obj(t_obj)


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


def main():
    # 1. Build standalone capillaries.glb
    build_capillaries_micro()
    for base in [os.path.join(ASSETS_DIR, "models", "organs"), os.path.join(PUBLIC_MODELS_DIR, "organs")]:
        export_glb(os.path.join(base, "capillaries.glb"))
    render_preview("capillaries_3d.png", (0.0, -0.68, 0.08), (0.0, 0.0, 0.0))

    # 2. Embed full vascular tree into human_anatomy.blend & export human_body.glb
    blend_path = os.path.join(ASSETS_DIR, "human_anatomy.blend")
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    build_full_vascular_tree()
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    for base in [os.path.join(ASSETS_DIR, "models"), PUBLIC_MODELS_DIR]:
        export_glb(os.path.join(base, "human_body.glb"))

    for o in bpy.data.objects:
        if o.name.startswith("Skin_") or o.name.startswith("Muscle_"):
            o.hide_render = True
    render_preview("circulatory_body_front.png", (0.0, -2.55, 0.92), (0.0, 0.0, 0.88))
    print("7-BOSQICH BLENDER BUILD COMPLETE")


if __name__ == "__main__":
    main()

