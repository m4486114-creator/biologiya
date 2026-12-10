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


def make_mat(name, rgba, roughness=0.42, metallic=0.02, blend="OPAQUE"):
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


def make_vcol_mat(name, roughness=0.42):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.blend_method = "OPAQUE"
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.02
    vcol = nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Col"
    links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def create_tube(name, points, radii, mat, segs=18):
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    bm = bmesh.new()
    rings = []
    for i, pt in enumerate(points):
        p = mathutils.Vector(pt)
        if i == 0:
            tan = (mathutils.Vector(points[1]) - p).normalized()
        elif i == len(points) - 1:
            tan = (p - mathutils.Vector(points[-2])).normalized()
        else:
            tan = (mathutils.Vector(points[i + 1]) - mathutils.Vector(points[i - 1])).normalized()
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
            sn = (s + 1) % segs
            bm.faces.new((rings[i][s], rings[i][sn], rings[i + 1][sn], rings[i + 1][s]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = True
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def create_hollow_chamber(name, center, scale, mat, cut_y_threshold=-0.002, thickness=0.004, apex_shift=(0.0, 0.0)):
    """Creates a thick-walled hollow heart chamber open anteriorly so cutaway mode reveals valves & chordae."""
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    for v in bm.verts:
        v.co.x *= scale[0]
        v.co.y *= scale[1]
        v.co.z *= scale[2]
        if apex_shift[0] != 0 or apex_shift[1] != 0:
            w = max(0.0, -v.co.z / max(scale[2], 1e-4))
            v.co.x += apex_shift[0] * w
            v.co.y += apex_shift[1] * w
        v.co += mathutils.Vector(center)

    # Remove anterior faces (y < cut_y_threshold) to expose the chamber interior
    to_del = [f for f in bm.faces if f.calc_center_median().y < cut_y_threshold]
    bmesh.ops.delete(bm, geom=to_del, context="FACES")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = True

    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    mod = obj.modifiers.new("WallThick", "SOLIDIFY")
    mod.thickness = thickness
    mod.offset = 1.0
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    return obj


def create_ellipsoid(name, center, scale, mat, subdiv=3, deform_fn=None, vcol_fn=None):
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    for v in bm.verts:
        v.co.x *= scale[0]
        v.co.y *= scale[1]
        v.co.z *= scale[2]
        if deform_fn:
            deform_fn(v.co)
        v.co += mathutils.Vector(center)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if vcol_fn:
        cl = bm.loops.layers.color.get("Col") or bm.loops.layers.color.new("Col")
        for f in bm.faces:
            f.smooth = True
            for loop in f.loops:
                loop[cl] = vcol_fn(loop.vert.co, loop.vert.normal)
    else:
        for f in bm.faces:
            f.smooth = True
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def build_heart_objects(mats):
    objs = []
    # Hollow cutaway chambers so Kesim/Shaffof modes clearly reveal valves, septum, and chordae!
    objs.append(create_hollow_chamber(
        "Heart_RightAtrium", (-0.024, 0.004, 0.024), (0.021, 0.020, 0.022), mats["myo_venous"],
        cut_y_threshold=-0.002, thickness=0.003,
    ))
    objs.append(create_hollow_chamber(
        "Heart_LeftAtrium", (0.020, 0.012, 0.025), (0.021, 0.019, 0.021), mats["myo_art"],
        cut_y_threshold=0.004, thickness=0.003,
    ))
    objs.append(create_hollow_chamber(
        "Heart_RightVentricle", (-0.014, -0.002, -0.018), (0.023, 0.022, 0.036), mats["myo_venous"],
        cut_y_threshold=-0.002, thickness=0.0035, apex_shift=(0.008, -0.004),
    ))
    objs.append(create_hollow_chamber(
        "Heart_LeftVentricle", (0.017, -0.002, -0.022), (0.025, 0.023, 0.044), mats["myo_art"],
        cut_y_threshold=-0.002, thickness=0.0055, apex_shift=(0.014, -0.006),
    ))

    # Removable / toggleable anterior myocardium wall
    objs.append(create_ellipsoid(
        "Heart_Myocardium_Front", (0.004, -0.018, -0.010), (0.040, 0.012, 0.046), mats["myo_wall"],
        deform_fn=lambda co: setattr(co, "x", co.x + 0.008 * max(0.0, -co.z / 0.046)),
    ))

    # Muscular interventricular septum dividing RV & LV
    objs.append(create_ellipsoid(
        "Heart_Septum", (0.002, 0.002, -0.018), (0.0045, 0.016, 0.038), mats["myo_septum"],
        deform_fn=lambda co: setattr(co, "x", co.x + 0.008 * max(0.0, -co.z / 0.038)),
    ))

    # 4 Distinct Valves (positioned right inside the cutaway chamber plane)
    objs.append(create_ellipsoid("Heart_Valve_Tricuspid", (-0.018, 0.000, 0.006), (0.011, 0.009, 0.0035), mats["valve"], subdiv=2))
    objs.append(create_ellipsoid("Heart_Valve_Mitral", (0.017, 0.002, 0.007), (0.010, 0.009, 0.0035), mats["valve"], subdiv=2))
    objs.append(create_ellipsoid("Heart_Valve_Pulmonary", (-0.005, -0.004, 0.022), (0.007, 0.007, 0.003), mats["valve"], subdiv=2))
    objs.append(create_ellipsoid("Heart_Valve_Aortic", (0.008, 0.000, 0.021), (0.007, 0.007, 0.003), mats["valve"], subdiv=2))

    # Papillary muscles + Chordae tendineae strings inside RV & LV
    bm_ch = bmesh.new()
    for sx, pz in [(-0.017, -0.028), (0.018, -0.032)]:
        res = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=10, radius1=0.0042, radius2=0.0018, depth=0.016)
        for v in res["verts"]:
            v.co += mathutils.Vector((sx, 0.001, pz))
        for dx in (-0.004, 0.0, 0.004):
            res_s = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=6, radius1=0.0007, radius2=0.0007, depth=0.024)
            for v in res_s["verts"]:
                v.co += mathutils.Vector((sx + dx, 0.001, pz + 0.018))
    bmesh.ops.recalc_face_normals(bm_ch, faces=bm_ch.faces)
    m_ch = bpy.data.meshes.new("Heart_Chordae_Papillary_Mesh")
    bm_ch.to_mesh(m_ch)
    bm_ch.free()
    o_ch = bpy.data.objects.new("Heart_Chordae_Papillary", m_ch)
    bpy.context.scene.collection.objects.link(o_ch)
    o_ch.data.materials.append(mats["valve"])
    objs.append(o_ch)

    # Smooth 11-point Aortic Arch + Pulmonary Trunk + Venae Cavae + Pulmonary Veins
    aorta_pts = []
    for k in range(11):
        u = k / 10.0
        ang = u * math.pi * 1.15
        x = 0.008 - 0.010 * (1.0 - math.cos(ang))
        y = 0.000 + 0.022 * (u ** 1.3)
        z = 0.021 + 0.044 * math.sin(ang * 0.85)
        aorta_pts.append((x, y, z))
    objs.append(create_tube("Heart_Aorta", aorta_pts, [0.0095] * len(aorta_pts), mats["artery"]))

    objs.append(create_tube(
        "Heart_SuperiorVenaCava",
        [(-0.025, 0.005, 0.032), (-0.026, 0.005, 0.048), (-0.027, 0.005, 0.065)],
        [0.0085, 0.0085, 0.0085],
        mats["vein"],
    ))
    objs.append(create_tube(
        "Heart_InferiorVenaCava",
        [(-0.024, 0.008, 0.008), (-0.024, 0.010, -0.020), (-0.024, 0.010, -0.046)],
        [0.0085, 0.0085, 0.0085],
        mats["vein"],
    ))
    pulm_pts = [
        (-0.005, -0.004, 0.022),
        (-0.005, -0.006, 0.034),
        (-0.004, -0.004, 0.046),
        (0.006, 0.000, 0.050),
        (0.022, 0.004, 0.050),
        (0.036, 0.006, 0.048),
    ]
    objs.append(create_tube("Heart_PulmonaryArtery", pulm_pts, [0.0082, 0.008, 0.0078, 0.007, 0.0065, 0.006], mats["vein"]))
    objs.append(create_tube(
        "Heart_PulmonaryVeins",
        [(0.018, 0.014, 0.025), (0.034, 0.015, 0.028), (0.048, 0.016, 0.030)],
        [0.0055, 0.0055, 0.0052],
        mats["artery"],
    ))
    return objs


def build_anatomical_lung_cone(side, mats):
    """
    Sculpts a realistic conical anatomical lung and partitions it cleanly along
    anatomical fissures into 3 right lobes or 2 left lobes (with cardiac notch).
    """
    bm_full = bmesh.new()
    bmesh.ops.create_icosphere(bm_full, subdivisions=4, radius=1.0)

    cx = -0.072 if side == "R" else 0.072
    for v in bm_full.verts:
        nx, ny, nz = v.co.x, v.co.y, v.co.z
        # Conical taper: narrow rounded apex (+Z), broad concave base (-Z)
        taper = 0.56 + 0.44 * (1.0 - max(-1.0, min(1.0, nz))) * 0.5
        rx = 0.046 * taper
        ry = 0.058 * taper
        rz = 0.098
        x = nx * rx
        y = ny * ry
        z = nz * rz

        # Flatten medial mediastinal surface facing heart
        if side == "R" and x > 0.014:
            x = 0.014 + (x - 0.014) * 0.25
        elif side == "L" and x < -0.014:
            x = -0.014 + (x + 0.014) * 0.25
            # Cardiac notch on left lung anterior-medial lower half
            if z < 0.02 and y < 0.01:
                x += 0.014 * math.exp(-((z + 0.03) ** 2) / 0.0025)

        # Concave diaphragmatic base
        if nz < -0.35:
            base_w = (-nz - 0.35) / 0.65
            z = max(z, -0.078 + 0.016 * base_w * math.exp(-(x ** 2 + y ** 2) / 0.002))

        v.co = mathutils.Vector((cx + x, y, 1.0 * z + 0.014))

    groups = {}
    for f in bm_full.faces:
        c = f.calc_center_median()
        # Oblique fissure plane: z = 0.006 + 0.45 * y
        oblique_z = 0.006 + 0.45 * c.y
        if side == "R":
            if c.z > max(0.026, oblique_z):
                lname = "Lungs_Right_UpperLobe"
            elif c.z > oblique_z and c.y < 0.025:
                lname = "Lungs_Right_MiddleLobe"
            else:
                lname = "Lungs_Right_LowerLobe"
        else:
            lname = "Lungs_Left_UpperLobe" if c.z > oblique_z else "Lungs_Left_LowerLobe"
        groups.setdefault(lname, []).append(f)

    created = []
    for lname, faces in groups.items():
        old = bpy.data.objects.get(lname)
        if old:
            bpy.data.objects.remove(old, do_unlink=True)
        bm_p = bmesh.new()
        vmap = {}
        for f in faces:
            nvs = []
            for v in f.verts:
                if v.index not in vmap:
                    vmap[v.index] = bm_p.verts.new(v.co)
                nvs.append(vmap[v.index])
            try:
                bm_p.faces.new(nvs)
            except ValueError:
                pass
        bmesh.ops.recalc_face_normals(bm_p, faces=bm_p.faces)
        cl = bm_p.loops.layers.color.get("Col") or bm_p.loops.layers.color.new("Col")
        for f in bm_p.faces:
            f.smooth = True
            for loop in f.loops:
                co = loop.vert.co
                mottle = 0.90 + 0.10 * math.sin(co.x * 110) * math.cos(co.z * 110)
                loop[cl] = (0.82 * mottle, 0.45 * mottle, 0.48 * mottle, 1.0)
        mesh = bpy.data.meshes.new(f"{lname}_Mesh")
        bm_p.to_mesh(mesh)
        bm_p.free()
        obj = bpy.data.objects.new(lname, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.data.materials.append(mats["lung"])
        created.append(obj)

    bm_full.free()
    return created


def build_lungs_and_respiratory_objects(mats):
    objs = []
    objs.append(create_ellipsoid("Resp_NasalCavity", (0.0, -0.026, 0.232), (0.017, 0.020, 0.015), mats["airway"], subdiv=2))
    objs.append(create_tube("Resp_Pharynx", [(0.0, -0.010, 0.228), (0.0, 0.004, 0.195), (0.0, 0.004, 0.164)], [0.012, 0.011, 0.010], mats["airway"]))
    objs.append(create_ellipsoid("Resp_Larynx", (0.0, -0.002, 0.154), (0.015, 0.015, 0.017), mats["cartilage"], subdiv=2))

    bm_tr = bmesh.new()
    res_t = bmesh.ops.create_cone(bm_tr, cap_ends=False, cap_tris=False, segments=18, radius1=0.0095, radius2=0.0095, depth=0.095)
    for v in res_t["verts"]:
        v.co += mathutils.Vector((0.0, 0.0, 0.098))
    for i in range(13):
        rz = 0.056 + i * 0.0068
        for s in range(18):
            a1 = 2 * math.pi * s / 18
            a2 = 2 * math.pi * (s + 1) / 18
            r_out = 0.0112
            v1 = bm_tr.verts.new((math.cos(a1) * r_out, math.sin(a1) * r_out, rz - 0.0017))
            v2 = bm_tr.verts.new((math.cos(a2) * r_out, math.sin(a2) * r_out, rz - 0.0017))
            v3 = bm_tr.verts.new((math.cos(a2) * r_out, math.sin(a2) * r_out, rz + 0.0017))
            v4 = bm_tr.verts.new((math.cos(a1) * r_out, math.sin(a1) * r_out, rz + 0.0017))
            bm_tr.faces.new((v1, v2, v3, v4))
    bmesh.ops.recalc_face_normals(bm_tr, faces=bm_tr.faces)
    m_tr = bpy.data.meshes.new("Resp_Trachea_Mesh")
    bm_tr.to_mesh(m_tr)
    bm_tr.free()
    o_tr = bpy.data.objects.new("Resp_Trachea", m_tr)
    bpy.context.scene.collection.objects.link(o_tr)
    o_tr.data.materials.append(mats["cartilage"])
    objs.append(o_tr)

    objs.append(create_tube(
        "Lungs_Bronchi",
        [(0.0, 0.0, 0.052), (-0.036, 0.0, 0.026), (-0.068, 0.0, 0.008)],
        [0.0085, 0.0068, 0.0044],
        mats["cartilage"],
    ))
    objs.append(create_tube(
        "Lungs_Bronchi_L",
        [(0.0, 0.0, 0.052), (0.042, 0.0, 0.022), (0.072, 0.0, 0.004)],
        [0.0085, 0.0066, 0.0042],
        mats["cartilage"],
    ))
    objs.append(create_tube(
        "Lungs_Bronchioles",
        [(-0.068, 0.0, 0.008), (-0.088, -0.010, -0.015), (-0.095, -0.012, -0.035)],
        [0.0038, 0.0026, 0.0016],
        mats["cartilage"],
    ))

    objs.extend(build_anatomical_lung_cone("R", mats))
    objs.extend(build_anatomical_lung_cone("L", mats))

    # Alveoli cluster (grape-like acinus)
    bm_alv = bmesh.new()
    for ox, oy, oz in [
        (0.0, 0.0, 0.0), (0.010, 0.004, 0.006), (-0.010, 0.004, 0.006),
        (0.006, -0.008, -0.006), (-0.006, -0.008, -0.006), (0.0, 0.008, -0.008),
    ]:
        res = bmesh.ops.create_icosphere(bm_alv, subdivisions=2, radius=0.0072)
        for v in res["verts"]:
            v.co += mathutils.Vector((-0.092 + ox, -0.014 + oy, -0.036 + oz))
    bmesh.ops.recalc_face_normals(bm_alv, faces=bm_alv.faces)
    m_alv = bpy.data.meshes.new("Lungs_Alveoli_Cluster_Mesh")
    bm_alv.to_mesh(m_alv)
    bm_alv.free()
    o_alv = bpy.data.objects.new("Lungs_Alveoli_Cluster", m_alv)
    bpy.context.scene.collection.objects.link(o_alv)
    o_alv.data.materials.append(mats["alveoli"])
    objs.append(o_alv)

    objs.append(create_ellipsoid(
        "Resp_Diaphragm", (0.0, 0.0, -0.082), (0.118, 0.070, 0.022), mats["diaphragm"], subdiv=3,
        deform_fn=lambda co: setattr(co, "z", co.z + 0.012 * math.cos(co.x * 18.0)),
    ))
    return objs


def run_build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = {
        "myo_art": make_mat("Mat_Heart_Art", (0.72, 0.21, 0.21, 1.0), 0.36),
        "myo_venous": make_mat("Mat_Heart_Venous", (0.56, 0.19, 0.23, 1.0), 0.38),
        "myo_wall": make_mat("Mat_Heart_Wall", (0.76, 0.24, 0.23, 0.90), 0.36, blend="BLEND"),
        "myo_septum": make_mat("Mat_Heart_Septum", (0.66, 0.22, 0.22, 1.0), 0.40),
        "valve": make_mat("Mat_Heart_Valve", (0.91, 0.87, 0.80, 1.0), 0.34),
        "artery": make_mat("Mat_Vessel_Artery", (0.80, 0.17, 0.16, 1.0), 0.32),
        "vein": make_mat("Mat_Vessel_Vein", (0.20, 0.42, 0.72, 1.0), 0.34),
    }

    build_heart_objects(mats)
    for out_path in [
        os.path.join(ASSETS_DIR, "models", "organs", "heart.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "organs", "heart.glb"),
    ]:
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", export_apply=True, export_materials="EXPORT")

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 900
    scene.render.resolution_y = 900
    world = bpy.data.worlds.new("World")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.04, 0.06, 0.09, 1.0)
    cam = bpy.data.objects.new("HCam", bpy.data.cameras.new("HCam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    key = bpy.data.objects.new("HKey", bpy.data.lights.new("HKey", type="AREA"))
    key.data.energy = 10
    key.location = (0.25, -0.4, 0.25)
    key.rotation_euler = (math.radians(65), 0, math.radians(30))
    scene.collection.objects.link(key)
    wall = bpy.data.objects.get("Heart_Myocardium_Front")
    if wall:
        wall.hide_render = True
    cam.location = (0.0, -0.24, 0.005)
    cam.rotation_euler = (math.radians(90), 0, 0)
    scene.render.filepath = os.path.join(RENDERS_DIR, "heart_cutaway.png")
    bpy.ops.render.render(write_still=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats_l = {
        "airway": make_mat("Mat_Resp_Airway", (0.78, 0.40, 0.42, 1.0), 0.44),
        "cartilage": make_mat("Mat_Resp_Cartilage", (0.86, 0.83, 0.78, 1.0), 0.40),
        "lung": make_vcol_mat("Mat_Lungs_Spongy", 0.48),
        "alveoli": make_mat("Mat_Lungs_Alveoli", (0.89, 0.56, 0.57, 1.0), 0.42),
        "diaphragm": make_mat("Mat_Resp_Diaphragm", (0.64, 0.24, 0.22, 1.0), 0.46),
    }
    build_lungs_and_respiratory_objects(mats_l)
    for out_path in [
        os.path.join(ASSETS_DIR, "models", "organs", "lungs.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "organs", "lungs.glb"),
    ]:
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", export_apply=True, export_materials="EXPORT")

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 900
    scene.render.resolution_y = 900
    world = bpy.data.worlds.new("World")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.04, 0.06, 0.09, 1.0)
    cam = bpy.data.objects.new("LCam", bpy.data.cameras.new("LCam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    key = bpy.data.objects.new("LKey", bpy.data.lights.new("LKey", type="AREA"))
    key.data.energy = 16
    key.location = (0.4, -0.6, 0.4)
    key.rotation_euler = (math.radians(65), 0, math.radians(35))
    scene.collection.objects.link(key)
    cam.location = (0.0, -0.56, 0.04)
    cam.rotation_euler = (math.radians(90), 0, 0)
    scene.render.filepath = os.path.join(RENDERS_DIR, "lungs_respiratory.png")
    bpy.ops.render.render(write_still=True)

    human_path = os.path.join(ASSETS_DIR, "human_anatomy.blend")
    bpy.ops.wm.open_mainfile(filepath=human_path)
    for obj in list(bpy.data.objects):
        if obj.name.startswith("Heart_") or obj.name.startswith("Lungs_") or obj.name.startswith("Resp_") or obj.name in ("Organ_Heart", "Organ_Lungs"):
            bpy.data.objects.remove(obj, do_unlink=True)

    bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS_DIR, "models", "organs", "heart.glb"))
    for obj in bpy.context.selected_objects:
        if obj.type == "MESH":
            obj.location += mathutils.Vector((0.016, -0.032, 1.245))

    bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS_DIR, "models", "organs", "lungs.glb"))
    for obj in bpy.context.selected_objects:
        if obj.type == "MESH":
            obj.location += mathutils.Vector((0.0, -0.018, 1.265))

    bpy.ops.wm.save_as_mainfile(filepath=human_path)
    for out_path in [
        os.path.join(ASSETS_DIR, "models", "human_body.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "human_body.glb"),
    ]:
        bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", export_apply=True, export_materials="EXPORT")
    print("DONE 3-BOSQICH HOLLOW CUTAWAY & CONICAL LUNGS")


if __name__ == "__main__":
    run_build()
