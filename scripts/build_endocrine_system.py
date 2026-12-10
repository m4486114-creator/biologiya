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


def make_mat(name, rgba, roughness=0.38, metallic=0.02, blend="OPAQUE", emission=None, emission_strength=0.18):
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


def create_ellipsoid(name, center, radii, mat, subdiv=3, rot=(0.0, 0.0, 0.0), deform_fn=None, parent=None):
    remove_obj(name)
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
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    return link_obj(obj, parent=parent)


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


def create_merged_ellipsoids(name, specs, mat, subdiv=2):
    remove_obj(name)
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
            nv = bm.verts.new((cx + p.x, cy + p.y, cz + p.z))
            vmap[v.index] = nv
        for f in tmp.faces:
            bm.faces.new([vmap[v.index] for v in f.verts])
        tmp.free()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    return link_obj(obj)


def build_endocrine_system():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Center offset so model spans roughly Z = [-0.36, +0.36] around (0,0,0)
    Z0 = -1.28

    # Translucent anatomical context landmarks (non-selectable Ref_*)
    ref_mat = make_mat("Mat_Ref_Context", (0.45, 0.62, 0.78, 0.16), roughness=0.45, blend="BLEND")
    ref_kidney_mat = make_mat("Mat_Ref_Kidney", (0.58, 0.25, 0.24, 0.34), roughness=0.45, blend="BLEND")

    # Reference brain silhouette
    create_ellipsoid("Ref_Brain", (0.0, 0.004, 1.62 + Z0), (0.068, 0.084, 0.060), ref_mat, subdiv=3)
    # Reference trachea
    create_tube("Ref_Trachea", [(0.0, -0.008, 1.43 + Z0), (0.0, -0.008, 1.24 + Z0)], [0.011, 0.010], ref_mat, segs=16)
    # Reference kidneys below adrenals
    for side, sx in [("L", 0.058), ("R", -0.058)]:
        create_ellipsoid(
            f"Ref_Kidney_{side}",
            (sx, 0.018, 0.995 + Z0),
            (0.026, 0.018, 0.044),
            ref_kidney_mat,
            subdiv=3,
            rot=(0.0, sx * 1.4, 0.0),
        )

    # 1. Pituitary Gland (Gipofiz bezi) - Adenohypophysis + Neurohypophysis + Infundibulum
    pit_mat = make_mat("Mat_Endocrine_Pituitary", (0.92, 0.42, 0.48, 1.0), roughness=0.34, emission=(0.92, 0.42, 0.48, 1.0), emission_strength=0.22)
    create_merged_ellipsoids(
        "Endocrine_Pituitary",
        [
            ((0.0, -0.020, 1.560 + Z0), (0.011, 0.009, 0.008), (0.0, 0.0, 0.0)),   # anterior lobe
            ((0.0, -0.010, 1.561 + Z0), (0.008, 0.007, 0.007), (0.0, 0.0, 0.0)),   # posterior lobe
            ((0.0, -0.015, 1.572 + Z0), (0.0035, 0.0035, 0.010), (0.2, 0.0, 0.0)), # infundibulum
        ],
        pit_mat,
        subdiv=3,
    )

    # 2. Pineal Gland (Epifiz bezi)
    pin_mat = make_mat("Mat_Endocrine_Pineal", (0.86, 0.56, 0.88, 1.0), roughness=0.32, emission=(0.86, 0.56, 0.88, 1.0), emission_strength=0.22)
    create_ellipsoid("Endocrine_Pineal", (0.0, 0.024, 1.588 + Z0), (0.0075, 0.010, 0.007), pin_mat, subdiv=3, rot=(-0.25, 0.0, 0.0))

    # 3. Thyroid Gland (Qalqonsimon bez) - Butterfly shape (Left, Right, Isthmus, Pyramidal lobe)
    thy_mat = make_mat("Mat_Endocrine_Thyroid", (0.82, 0.34, 0.36, 1.0), roughness=0.36)
    create_merged_ellipsoids(
        "Endocrine_Thyroid",
        [
            ((0.020, -0.014, 1.388 + Z0), (0.013, 0.011, 0.025), (0.05, -0.18, 0.0)),  # left lobe
            ((-0.020, -0.014, 1.388 + Z0), (0.013, 0.011, 0.025), (0.05, 0.18, 0.0)),  # right lobe
            ((0.0, -0.021, 1.384 + Z0), (0.016, 0.006, 0.009), (0.0, 0.0, 0.0)),       # isthmus
            ((0.004, -0.021, 1.402 + Z0), (0.004, 0.004, 0.012), (0.0, 0.0, 0.0)),     # pyramidal lobe
        ],
        thy_mat,
        subdiv=3,
    )

    # 4. Parathyroid Glands (Qalqonoldi bezlari - 4 posterior nodules)
    para_mat = make_mat("Mat_Endocrine_Parathyroid", (0.96, 0.78, 0.24, 1.0), roughness=0.30, emission=(0.96, 0.78, 0.24, 1.0), emission_strength=0.18)
    create_merged_ellipsoids(
        "Endocrine_Parathyroid",
        [
            ((0.022, -0.002, 1.402 + Z0), (0.005, 0.004, 0.006), (0.0, 0.0, 0.0)),
            ((0.020, -0.002, 1.376 + Z0), (0.005, 0.004, 0.006), (0.0, 0.0, 0.0)),
            ((-0.022, -0.002, 1.402 + Z0), (0.005, 0.004, 0.006), (0.0, 0.0, 0.0)),
            ((-0.020, -0.002, 1.376 + Z0), (0.005, 0.004, 0.006), (0.0, 0.0, 0.0)),
        ],
        para_mat,
        subdiv=2,
    )

    # 5. Thymus Gland (Timus bezi) - Bilobed lobulated mediastinal organ
    thy_mus_mat = make_mat("Mat_Endocrine_Thymus", (0.90, 0.68, 0.56, 1.0), roughness=0.44)
    def lobule_deform(p, unit_co):
        bump = 1.0 + 0.09 * math.sin(unit_co.x * 8.0) * math.cos(unit_co.z * 9.0)
        return p * bump

    create_merged_ellipsoids(
        "Endocrine_Thymus",
        [
            ((0.014, -0.028, 1.258 + Z0), (0.017, 0.011, 0.032), (0.10, -0.16, 0.0)),
            ((-0.014, -0.028, 1.258 + Z0), (0.017, 0.011, 0.032), (0.10, 0.16, 0.0)),
        ],
        thy_mus_mat,
        subdiv=3,
    )

    # 6. Adrenal Glands (Buyrak usti bezlari - golden triangular caps on upper kidney poles)
    adr_mat = make_mat("Mat_Endocrine_Adrenal", (0.94, 0.70, 0.22, 1.0), roughness=0.38)
    create_merged_ellipsoids(
        "Endocrine_Adrenal",
        [
            ((0.056, 0.016, 1.044 + Z0), (0.020, 0.013, 0.016), (0.0, -0.25, 0.0)),
            ((-0.056, 0.016, 1.044 + Z0), (0.020, 0.013, 0.016), (0.0, 0.25, 0.0)),
        ],
        adr_mat,
        subdiv=3,
    )

    # 7. Pancreatic Islets (Oshqozon osti bezining endokrin qismi - Langerhans orolchalari)
    panc_ref_mat = make_mat("Mat_Ref_Pancreas", (0.86, 0.72, 0.38, 0.42), roughness=0.45, blend="BLEND")
    create_tube(
        "Ref_PancreasBody",
        [(-0.022, -0.014, 1.028 + Z0), (0.005, -0.016, 1.036 + Z0), (0.038, -0.012, 1.046 + Z0), (0.068, -0.004, 1.056 + Z0)],
        [0.016, 0.013, 0.011, 0.007],
        panc_ref_mat,
        segs=16,
    )
    islets_mat = make_mat("Mat_Endocrine_Islets", (0.28, 0.86, 0.74, 1.0), roughness=0.28, emission=(0.28, 0.86, 0.74, 1.0), emission_strength=0.32)
    islet_specs = [
        ((-0.018, -0.018, 1.028 + Z0), (0.004, 0.004, 0.004), (0, 0, 0)),
        ((-0.005, -0.019, 1.034 + Z0), (0.0045, 0.0045, 0.0045), (0, 0, 0)),
        ((0.010, -0.019, 1.038 + Z0), (0.004, 0.004, 0.004), (0, 0, 0)),
        ((0.024, -0.017, 1.043 + Z0), (0.0045, 0.0045, 0.0045), (0, 0, 0)),
        ((0.038, -0.015, 1.047 + Z0), (0.004, 0.004, 0.004), (0, 0, 0)),
        ((0.052, -0.011, 1.052 + Z0), (0.004, 0.004, 0.004), (0, 0, 0)),
        ((0.062, -0.007, 1.056 + Z0), (0.0035, 0.0035, 0.0035), (0, 0, 0)),
    ]
    create_merged_ellipsoids("Endocrine_Pancreas_Islets", islet_specs, islets_mat, subdiv=2)


def export_glb(filepath):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=filepath, export_format="GLB", use_selection=False, export_apply=True, export_materials="EXPORT")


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
    ldata.energy = 160.0
    lobj = bpy.data.objects.new("Preview_Key", ldata)
    link_obj(lobj)
    lobj.location = (0.8, -1.6, 0.8)
    scene.render.filepath = os.path.join(RENDERS_DIR, name)
    bpy.ops.render.render(write_still=True)
    remove_obj("Preview_Cam")
    remove_obj("Preview_Key")


def main():
    build_endocrine_system()
    for base in [os.path.join(ASSETS_DIR, "models", "organs"), os.path.join(PUBLIC_MODELS_DIR, "organs")]:
        export_glb(os.path.join(base, "endocrine_system.glb"))
    render_preview("endocrine_system.png", (0.28, -0.92, 0.08), (0.0, 0.0, 0.02))
    print("11-BOSQICH BLENDER BUILD COMPLETE")


if __name__ == "__main__":
    main()

