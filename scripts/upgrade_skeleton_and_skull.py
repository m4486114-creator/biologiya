import math
import os
import shutil
import bpy
import bmesh
import mathutils

ROOT = r"C:\Users\One_notebooks\Desktop\MAKTABB"
ASSETS_DIR = os.path.join(ROOT, "assets")
PUBLIC_MODELS_DIR = os.path.join(ROOT, "frontend", "public", "assets", "models")
RENDERS_DIR = os.path.join(ASSETS_DIR, "renders")
os.makedirs(RENDERS_DIR, exist_ok=True)


def get_or_create_bone_material():
    mat = bpy.data.materials.get("Mat_Bone_Realistic")
    if mat is None:
        mat = bpy.data.materials.new("Mat_Bone_Realistic")
    mat.use_nodes = True
    mat.blend_method = "OPAQUE"
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.78, 0.71, 0.56, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.58
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.35
    bsdf.inputs["Metallic"].default_value = 0.02

    # Mix vertex color crevice AO with aged ivory bone base
    vcol = nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Col"
    links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def get_or_create_enamel_material():
    mat = bpy.data.materials.get("Mat_Teeth_Enamel")
    if mat is None:
        mat = bpy.data.materials.new("Mat_Teeth_Enamel")
    mat.use_nodes = True
    mat.blend_method = "OPAQUE"
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.91, 0.88, 0.80, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.26
        bsdf.inputs["Metallic"].default_value = 0.0
    return mat


def get_or_create_soft_tissue_material(name, rgba, roughness=0.45):
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.blend_method = "OPAQUE"
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = 0.0
    return mat


def ensure_normals_and_bone_vcol(obj, bone_mat):
    if obj.type != "MESH":
        return
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    # Subtle ambient/curvature shading in vertex color "Col" so bones never look flat white
    color_layer = bm.loops.layers.color.get("Col")
    if color_layer is None:
        color_layer = bm.loops.layers.color.new("Col")

    center = mathutils.Vector((0.0, 0.0, 0.0))
    if len(bm.verts) > 0:
        center = sum((v.co for v in bm.verts), mathutils.Vector()) / len(bm.verts)

    for f in bm.faces:
        f.smooth = True
        for loop in f.loops:
            v = loop.vert
            # Curvature proxy: convex outer ridges brighter ivory, recessed grooves warmer/darker
            normal_dot = max(0.0, min(1.0, (v.normal.dot((v.co - center).normalized() if (v.co - center).length > 1e-5 else v.normal) + 1.0) * 0.5))
            ao = 0.78 + 0.22 * normal_dot
            # Aged ivory palette: (0.83, 0.76, 0.61) * ao
            loop[color_layer] = (0.83 * ao, 0.76 * ao, 0.61 * ao, 1.0)

    bm.to_mesh(mesh)
    bm.free()

    mesh.materials.clear()
    mesh.materials.append(bone_mat)
    mesh.update()


def subdivide_if_coarse(obj, min_verts=120, levels=1):
    if obj.type != "MESH" or len(obj.data.vertices) >= min_verts:
        return
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new("Subsurf_Upgrade", "SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    bpy.ops.object.modifier_apply(modifier=mod.name)


def upgrade_head_deep():
    head_path = os.path.join(ASSETS_DIR, "head_deep.blend")
    bpy.ops.wm.open_mainfile(filepath=head_path)

    bone_mat = get_or_create_bone_material()
    enamel_mat = get_or_create_enamel_material()
    gum_mat = get_or_create_soft_tissue_material("Mat_Mouth_Gums", (0.68, 0.30, 0.33, 1.0), 0.48)
    tongue_mat = get_or_create_soft_tissue_material("Mat_Mouth_Tongue", (0.72, 0.28, 0.34, 1.0), 0.42)

    for obj in list(bpy.data.objects):
        if obj.type != "MESH":
            continue
        if obj.name.startswith("Head_Bone_"):
            if obj.name in ("Head_Bone_Nasal",):
                subdivide_if_coarse(obj, min_verts=180, levels=2)
            else:
                subdivide_if_coarse(obj, min_verts=120, levels=1)
            ensure_normals_and_bone_vcol(obj, bone_mat)
        elif obj.name.startswith("Head_Eye_Orbit_"):
            subdivide_if_coarse(obj, min_verts=160, levels=2)
            ensure_normals_and_bone_vcol(obj, bone_mat)
        elif obj.name.startswith("Head_Tooth_"):
            obj.data.materials.clear()
            obj.data.materials.append(enamel_mat)
            for p in obj.data.polygons:
                p.use_smooth = True
        elif obj.name == "Head_Mouth_Gums":
            obj.data.materials.clear()
            obj.data.materials.append(gum_mat)
            for p in obj.data.polygons:
                p.use_smooth = True
        elif obj.name == "Head_Mouth_Tongue":
            obj.data.materials.clear()
            obj.data.materials.append(tongue_mat)
            for p in obj.data.polygons:
                p.use_smooth = True
            # Center tongue cleanly inside mandibular arch, below upper teeth & behind incisors
            obj.location.y = max(obj.location.y, 0.003)
            obj.scale = (0.92, 0.90, 0.88)

    bpy.ops.wm.save_as_mainfile(filepath=head_path)

    for out_path in [
        os.path.join(ASSETS_DIR, "models", "regions", "head_deep.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "regions", "head_deep.glb"),
    ]:
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            export_apply=True,
            export_materials="EXPORT",
        )
    print("UPGRADED head_deep.glb")


def build_sculpted_sacrum(bone_mat):
    old = bpy.data.objects.get("Skeleton_Sacrum")
    if old:
        bpy.data.objects.remove(old, do_unlink=True)

    mesh = bpy.data.meshes.new("Skeleton_Sacrum_Mesh")
    obj = bpy.data.objects.new("Skeleton_Sacrum", mesh)
    bpy.context.scene.collection.objects.link(obj)

    bm = bmesh.new()
    # 6 tapered sacral + coccygeal segments forming anatomical triangular sacrum
    segments = [
        (0.805, 0.068, 0.052, 0.022),
        (0.782, 0.064, 0.044, 0.020),
        (0.760, 0.066, 0.035, 0.018),
        (0.739, 0.069, 0.026, 0.015),
        (0.720, 0.070, 0.018, 0.012),
        (0.703, 0.068, 0.010, 0.008),
    ]
    for z, y, rx, ry in segments:
        res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        for v in res["verts"]:
            v.co.x *= rx
            v.co.y *= ry
            v.co.z *= 0.014
            v.co.y += y
            v.co.z += z

    bm.to_mesh(mesh)
    bm.free()
    ensure_normals_and_bone_vcol(obj, bone_mat)
    return obj


def add_floating_ribs_11_12(bone_mat):
    # Add realistic floating ribs 11 & 12 based on Rib 10 if missing
    for side in ("L", "R"):
        rib10 = bpy.data.objects.get(f"Skeleton_Rib_{side}_10")
        if not rib10:
            continue
        for num, dz, sx, sy in [(11, -0.028, 0.76, 0.72), (12, -0.054, 0.54, 0.52)]:
            name = f"Skeleton_Rib_{side}_{num}"
            existing = bpy.data.objects.get(name)
            if existing:
                bpy.data.objects.remove(existing, do_unlink=True)
            dup = rib10.copy()
            dup.data = rib10.data.copy()
            dup.name = name
            bpy.context.scene.collection.objects.link(dup)

            # Scale vertices around the posterior spine attachment point
            bm = bmesh.new()
            bm.from_mesh(dup.data)
            anchor = mathutils.Vector((0.02 if side == "L" else -0.02, 0.04, 1.15))
            for v in bm.verts:
                d = v.co - anchor
                v.co.x = anchor.x + d.x * sx
                v.co.y = anchor.y + d.y * sy
                v.co.z = v.co.z + dz
            bm.to_mesh(dup.data)
            bm.free()
            ensure_normals_and_bone_vcol(dup, bone_mat)


def upgrade_human_anatomy_and_skull():
    human_path = os.path.join(ASSETS_DIR, "human_anatomy.blend")
    head_path = os.path.join(ASSETS_DIR, "head_deep.blend")
    bpy.ops.wm.open_mainfile(filepath=human_path)

    # Remove old coarse skull/jaw/teeth so there is ONLY ONE unified skull model
    for old_name in list(bpy.data.objects.keys()):
        if (
            old_name.startswith("Skeleton_Skull")
            or old_name.startswith("Skeleton_Jaw")
            or old_name.startswith("Skeleton_Teeth")
        ):
            bpy.data.objects.remove(bpy.data.objects[old_name], do_unlink=True)

    # Append unified skull + teeth + gums from head_deep.blend
    rename_map = {
        "Head_Bone_Frontal": "Skeleton_Skull_Frontal",
        "Head_Bone_Parietal_L": "Skeleton_Skull_Parietal_L",
        "Head_Bone_Parietal_R": "Skeleton_Skull_Parietal_R",
        "Head_Bone_Temporal_L": "Skeleton_Skull_Temporal_L",
        "Head_Bone_Temporal_R": "Skeleton_Skull_Temporal_R",
        "Head_Bone_Occipital": "Skeleton_Skull_Occipital",
        "Head_Bone_Nasal": "Skeleton_Skull_Nasal",
        "Head_Bone_Zygomatic_L": "Skeleton_Skull_Zygomatic_L",
        "Head_Bone_Zygomatic_R": "Skeleton_Skull_Zygomatic_R",
        "Head_Bone_Maxilla": "Skeleton_Skull_Maxilla",
        "Head_Bone_Sphenoid": "Skeleton_Skull_Sphenoid",
        "Head_Bone_Ethmoid": "Skeleton_Skull_Ethmoid",
        "Head_Bone_Mandible": "Skeleton_Jaw",
        "Head_Tooth_Incisor_Upper": "Skeleton_Teeth_Upper_Incisor",
        "Head_Tooth_Canine_Upper": "Skeleton_Teeth_Upper_Canine",
        "Head_Tooth_Premolar_Upper": "Skeleton_Teeth_Upper_Premolar",
        "Head_Tooth_Molar_Upper": "Skeleton_Teeth_Upper_Molar",
        "Head_Tooth_Incisor_Lower": "Skeleton_Teeth_Lower_Incisor",
        "Head_Tooth_Canine_Lower": "Skeleton_Teeth_Lower_Canine",
        "Head_Tooth_Premolar_Lower": "Skeleton_Teeth_Lower_Premolar",
        "Head_Tooth_Molar_Lower": "Skeleton_Teeth_Lower_Molar",
        "Head_Mouth_Gums": "Skeleton_Teeth_Gums",
    }

    with bpy.data.libraries.load(head_path, link=False) as (data_from, data_to):
        data_to.objects = [n for n in data_from.objects if n in rename_map]

    offset = mathutils.Vector((0.0, -0.0075, 1.6364))
    skull_objs = []
    for obj in data_to.objects:
        if obj is None:
            continue
        new_name = rename_map[obj.name]
        obj.name = new_name
        bpy.context.scene.collection.objects.link(obj)
        # Apply object transform + translate onto cervical spine
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for v in obj.data.vertices:
            v.co += offset
        obj.data.update()
        skull_objs.append(obj)

    bone_mat = get_or_create_bone_material()
    build_sculpted_sacrum(bone_mat)
    add_floating_ribs_11_12(bone_mat)

    # Upgrade materials & normals across ALL skeleton meshes
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        if obj.name.startswith("Skeleton_") and not obj.name.startswith("Skeleton_Teeth"):
            ensure_normals_and_bone_vcol(obj, bone_mat)

    bpy.ops.wm.save_as_mainfile(filepath=human_path)

    # Export full human_body.glb
    for out_path in [
        os.path.join(ASSETS_DIR, "models", "human_body.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "human_body.glb"),
    ]:
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            export_apply=True,
            export_materials="EXPORT",
        )
    print("EXPORTED unified human_body.glb")

    # Also export unified skull.glb (selected skull objects only)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in skull_objs:
        obj.select_set(True)
    for out_path in [
        os.path.join(ASSETS_DIR, "models", "bones", "skull.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "bones", "skull.glb"),
    ]:
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            use_selection=True,
            export_apply=True,
            export_materials="EXPORT",
        )
    print("EXPORTED unified skull.glb")

    # Render skeleton_front.png and skull_front.png for visual verification
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            obj.hide_render = not obj.name.startswith("Skeleton_")

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024

    world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.04, 0.06, 0.09, 1.0)

    cam_data = bpy.data.cameras.new("VerifyCam")
    cam = bpy.data.objects.new("VerifyCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    key_data = bpy.data.lights.new("VerifyKey", type="AREA")
    key_data.energy = 140
    key_data.size = 2.0
    key = bpy.data.objects.new("VerifyKey", key_data)
    key.location = (1.5, -2.2, 2.2)
    key.rotation_euler = (math.radians(65), 0, math.radians(35))
    scene.collection.objects.link(key)

    # Full skeleton render
    cam.location = (0.0, -2.85, 0.92)
    cam.rotation_euler = (math.radians(90), 0, 0)
    scene.render.filepath = os.path.join(RENDERS_DIR, "skeleton_front.png")
    bpy.ops.render.render(write_still=True)

    # Unified skull close-up render
    cam.location = (0.14, -0.44, 1.65)
    cam.rotation_euler = (math.radians(89), 0, math.radians(18))
    scene.render.filepath = os.path.join(RENDERS_DIR, "skull_front.png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED skeleton_front.png and skull_front.png")


if __name__ == "__main__":
    upgrade_head_deep()
    upgrade_human_anatomy_and_skull()

