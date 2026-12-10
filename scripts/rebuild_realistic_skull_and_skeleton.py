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


def get_or_create_bone_material():
    mat = bpy.data.materials.get("Mat_Bone_Realistic")
    if mat is None:
        mat = bpy.data.materials.new("Mat_Bone_Realistic")
    mat.blend_method = "OPAQUE"
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.56
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.35
    bsdf.inputs["Metallic"].default_value = 0.02
    vcol = nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Col"
    links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def paint_bone_ao_and_normals(obj, bone_mat, center_override=None, is_skull=False):
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    color_layer = bm.loops.layers.color.get("Col") or bm.loops.layers.color.new("Col")

    if center_override is not None:
        center = mathutils.Vector(center_override)
    elif len(bm.verts) > 0:
        center = sum((v.co for v in bm.verts), mathutils.Vector()) / len(bm.verts)
    else:
        center = mathutils.Vector((0, 0, 0))

    for f in bm.faces:
        f.smooth = True
        for loop in f.loops:
            v = loop.vert
            d = v.co - center
            dir_v = d.normalized() if d.length > 1e-5 else v.normal
            outward = max(0.0, min(1.0, (v.normal.dot(dir_v) + 1.0) * 0.5))
            ao = 0.74 + 0.26 * outward

            # Deepen orbital and nasal cavity interior AO for realistic skull depth
            if is_skull and v.co.y < -0.025:
                eye_l = math.exp(-((v.co.x + 0.029) ** 2) / 0.00018 - ((v.co.z - 0.002) ** 2) / 0.00016)
                eye_r = math.exp(-((v.co.x - 0.029) ** 2) / 0.00018 - ((v.co.z - 0.002) ** 2) / 0.00016)
                nasal = math.exp(-(v.co.x ** 2) / 0.00011 - ((v.co.z + 0.020) ** 2) / 0.00018)
                cav = max(eye_l, eye_r, nasal)
                ao *= max(0.28, 1.0 - 0.68 * cav)

            loop[color_layer] = (0.86 * ao, 0.79 * ao, 0.64 * ao, 1.0)

    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.clear()
    mesh.materials.append(bone_mat)
    mesh.update()


def sculpt_skull_surface_point(nx, ny, nz):
    rx = 0.072
    ry = 0.090
    rz = 0.078

    x = nx * rx
    y = ny * ry + 0.008
    z = nz * rz + 0.015

    # Parietal bosses & temporal narrowing
    if nz > 0.05 and ny > -0.25:
        x *= 1.0 + 0.055 * math.sin(max(0.0, nz) * math.pi)
    if ny < -0.05 and -0.22 < nz < 0.40:
        temple_w = math.exp(-((abs(nx) - 0.85) ** 2) / 0.14) * math.exp(-((ny + 0.25) ** 2) / 0.18)
        x *= 1.0 - 0.11 * temple_w

    # Anterior facial sculpting
    if ny < -0.22:
        ant = min(1.0, (-ny - 0.22) / 0.78)

        # Supraorbital brow ridge
        brow = math.exp(-((nz - 0.15) ** 2) / 0.014) * ant
        y -= 0.010 * brow

        # Deep Eye Orbits
        eye_l = math.exp(-((x + 0.029) ** 2) / 0.00021 - ((nz - 0.002) ** 2) / 0.015)
        eye_r = math.exp(-((x - 0.029) ** 2) / 0.00021 - ((nz - 0.002) ** 2) / 0.015)
        orbit = max(eye_l, eye_r) * ant
        y += 0.026 * orbit

        # Nasal bridge
        bridge = math.exp(-(x ** 2) / 0.00008 - ((nz - 0.04) ** 2) / 0.011) * ant
        y -= 0.013 * bridge

        # Piriform nasal cavity
        nasal_cav = math.exp(-(x ** 2) / 0.00013 - ((nz + 0.16) ** 2) / 0.014) * ant
        y += 0.024 * nasal_cav

        # Zygomatic arches / cheekbones
        cheek = math.exp(-((abs(x) - 0.050) ** 2) / 0.00022 - ((nz + 0.10) ** 2) / 0.016) * ant
        y -= 0.011 * cheek
        x += math.copysign(0.005 * cheek, x)

        # Maxilla alveolar arch
        if nz < -0.18:
            sub = min(1.0, (-nz - 0.18) / 0.55)
            x *= 1.0 - 0.34 * sub
            y -= 0.008 * sub * math.exp(-(x ** 2) / 0.0012)
            z = max(z, -0.044)

    if nz < -0.45 and ny > -0.15:
        z = max(z, -0.046)

    return mathutils.Vector((x, y, z))


def classify_cranium_quad(center_dir):
    nx, ny, nz = center_dir.x, center_dir.y, center_dir.z
    if ny < -0.45:
        if nz > 0.09:
            return "Head_Bone_Frontal"
        if abs(nx) < 0.22 and -0.10 <= nz <= 0.09:
            return "Head_Bone_Nasal"
        if abs(nx) >= 0.44 and -0.26 <= nz <= 0.09:
            return "Head_Bone_Zygomatic_L" if nx < 0 else "Head_Bone_Zygomatic_R"
        if nz < -0.10:
            return "Head_Bone_Maxilla"
        return "Head_Bone_Ethmoid"
    if nz > 0.09 and ny < -0.15:
        return "Head_Bone_Frontal"
    if ny > 0.44 and nz < 0.42:
        return "Head_Bone_Occipital"
    if nz < 0.09 and abs(nx) > 0.35 and -0.35 <= ny <= 0.44:
        return "Head_Bone_Temporal_L" if nx < 0 else "Head_Bone_Temporal_R"
    if nz < -0.15 and abs(nx) <= 0.35 and -0.45 <= ny <= 0.25:
        return "Head_Bone_Sphenoid"
    if nz >= 0.06:
        return "Head_Bone_Parietal_L" if nx < 0 else "Head_Bone_Parietal_R"
    return "Head_Bone_Occipital"


def build_cohesive_cranium(bone_mat):
    for obj in list(bpy.data.objects):
        if obj.name.startswith("Head_Bone_"):
            bpy.data.objects.remove(obj, do_unlink=True)

    # Smooth UV quad sphere (64x48) eliminates jagged triangle suture edges!
    bm_full = bmesh.new()
    bmesh.ops.create_uvsphere(bm_full, u_segments=64, v_segments=48, radius=1.0)

    vert_dirs = {}
    for v in bm_full.verts:
        d = v.co.normalized() if v.co.length > 1e-6 else mathutils.Vector((0, 0, 1))
        vert_dirs[v.index] = d
        v.co = sculpt_skull_surface_point(d.x, d.y, d.z)

    groups = {}
    for f in bm_full.faces:
        avg_dir = sum((vert_dirs[v.index] for v in f.verts), mathutils.Vector()) / len(f.verts)
        bname = classify_cranium_quad(avg_dir.normalized())
        groups.setdefault(bname, []).append(f)

    created = []
    for bname, faces in groups.items():
        bm_part = bmesh.new()
        vmap = {}
        for f in faces:
            new_vs = []
            for v in f.verts:
                if v.index not in vmap:
                    vmap[v.index] = bm_part.verts.new(v.co)
                new_vs.append(vmap[v.index])
            try:
                bm_part.faces.new(new_vs)
            except ValueError:
                pass
        bmesh.ops.recalc_face_normals(bm_part, faces=bm_part.faces)
        mesh = bpy.data.meshes.new(f"{bname}_Mesh")
        bm_part.to_mesh(mesh)
        bm_part.free()

        obj = bpy.data.objects.new(bname, mesh)
        bpy.context.scene.collection.objects.link(obj)
        paint_bone_ao_and_normals(obj, bone_mat, center_override=(0, 0.008, 0.01), is_skull=True)
        created.append(obj)

    bm_full.free()
    return created


def build_anatomical_mandible(bone_mat):
    old = bpy.data.objects.get("Head_Bone_Mandible")
    if old:
        bpy.data.objects.remove(old, do_unlink=True)

    bm = bmesh.new()
    arch_pts = [
        ((-0.052, -0.012, -0.014), 0.006, 0.009),
        ((-0.050, -0.022, -0.044), 0.006, 0.013),
        ((-0.046, -0.036, -0.070), 0.006, 0.013),
        ((-0.036, -0.056, -0.078), 0.006, 0.011),
        ((-0.020, -0.072, -0.082), 0.006, 0.011),
        ((0.000, -0.078, -0.084), 0.007, 0.012),
        ((0.020, -0.072, -0.082), 0.006, 0.011),
        ((0.036, -0.056, -0.078), 0.006, 0.011),
        ((0.046, -0.036, -0.070), 0.006, 0.013),
        ((0.050, -0.022, -0.044), 0.006, 0.013),
        ((0.052, -0.012, -0.014), 0.006, 0.009),
    ]

    rings = []
    segs = 16
    for pt, rx, rz in arch_pts:
        p = mathutils.Vector(pt)
        ring = []
        for s in range(segs):
            ang = 2.0 * math.pi * s / segs
            v = bm.verts.new((
                p.x + math.cos(ang) * rx,
                p.y + math.cos(ang) * rx * 0.55,
                p.z + math.sin(ang) * rz,
            ))
            ring.append(v)
        rings.append(ring)

    for i in range(len(rings) - 1):
        r1, r2 = rings[i], rings[i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r1[s], r1[sn], r2[sn], r2[s]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])

    mesh = bpy.data.meshes.new("Head_Bone_Mandible_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("Head_Bone_Mandible", mesh)
    bpy.context.scene.collection.objects.link(obj)
    mod = obj.modifiers.new("Subsurf_Mandible", "SUBSURF")
    mod.levels = 2
    mod.render_levels = 2
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    paint_bone_ao_and_normals(obj, bone_mat, center_override=(0, -0.04, -0.05))
    return obj


def upgrade_head_deep_clean():
    head_path = os.path.join(ASSETS_DIR, "head_deep.blend")
    bpy.ops.wm.open_mainfile(filepath=head_path)

    bone_mat = get_or_create_bone_material()
    build_cohesive_cranium(bone_mat)
    build_anatomical_mandible(bone_mat)

    bpy.ops.wm.save_as_mainfile(filepath=head_path)
    for out_path in [
        os.path.join(ASSETS_DIR, "models", "regions", "head_deep.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "regions", "head_deep.glb"),
    ]:
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            export_apply=True,
            export_materials="EXPORT",
        )


def fix_upper_cervical_vertebrae(bone_mat):
    # Remove oversized Vertebra_19..22 and rebuild cleanly at exact vertebra dimensions (~0.044m)
    for idx in range(19, 25):
        old = bpy.data.objects.get(f"Skeleton_Vertebra_{idx}")
        if old:
            bpy.data.objects.remove(old, do_unlink=True)

    v18 = bpy.data.objects.get("Skeleton_Vertebra_18")
    if not v18:
        return
    # Measure actual world bounds of v18
    v18_dims = v18.dimensions.copy()
    for idx, z, y, s in [
        (19, 1.466, 0.046, 0.94),
        (20, 1.498, 0.043, 0.90),
        (21, 1.530, 0.040, 0.88),
        (22, 1.562, 0.036, 0.92),
    ]:
        mesh = bpy.data.meshes.new(f"Skeleton_Vertebra_{idx}_Mesh")
        obj = bpy.data.objects.new(f"Skeleton_Vertebra_{idx}", mesh)
        bpy.context.scene.collection.objects.link(obj)
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        for v in bm.verts:
            v.co.x *= (v18_dims.x * 0.5 * s)
            v.co.y *= (v18_dims.y * 0.5 * s)
            v.co.z *= (v18_dims.z * 0.48)
            v.co.y += y
            v.co.z += z
        bm.to_mesh(mesh)
        bm.free()
        paint_bone_ao_and_normals(obj, bone_mat)


def upgrade_human_body_with_cohesive_skull():
    human_path = os.path.join(ASSETS_DIR, "human_anatomy.blend")
    head_path = os.path.join(ASSETS_DIR, "head_deep.blend")
    bpy.ops.wm.open_mainfile(filepath=human_path)

    for old_name in list(bpy.data.objects.keys()):
        if (
            old_name.startswith("Skeleton_Skull")
            or old_name.startswith("Skeleton_Jaw")
            or old_name.startswith("Skeleton_Teeth")
        ):
            bpy.data.objects.remove(bpy.data.objects[old_name], do_unlink=True)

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

    offset = mathutils.Vector((0.0, 0.015, 1.638))
    skull_objs = []
    for obj in data_to.objects:
        if obj is None:
            continue
        obj.name = rename_map[obj.name]
        bpy.context.scene.collection.objects.link(obj)
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for v in obj.data.vertices:
            v.co += offset
        obj.data.update()
        skull_objs.append(obj)

    bone_mat = get_or_create_bone_material()
    fix_upper_cervical_vertebrae(bone_mat)

    bpy.ops.wm.save_as_mainfile(filepath=human_path)

    for out_path in [
        os.path.join(ASSETS_DIR, "models", "human_body.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "human_body.glb"),
    ]:
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            export_apply=True,
            export_materials="EXPORT",
        )

    bpy.ops.object.select_all(action="DESELECT")
    for obj in skull_objs:
        obj.select_set(True)
    for out_path in [
        os.path.join(ASSETS_DIR, "models", "bones", "skull.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "bones", "skull.glb"),
    ]:
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            use_selection=True,
            export_apply=True,
            export_materials="EXPORT",
        )

    for obj in bpy.data.objects:
        if obj.type == "MESH":
            obj.hide_render = not obj.name.startswith("Skeleton_")

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024

    world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.04, 0.06, 0.09, 1.0)

    cam_data = bpy.data.cameras.new("VerifyCam3")
    cam = bpy.data.objects.new("VerifyCam3", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    key_data = bpy.data.lights.new("VerifyKey3", type="AREA")
    key_data.energy = 160
    key_data.size = 2.0
    key = bpy.data.objects.new("VerifyKey3", key_data)
    key.location = (1.5, -2.2, 2.2)
    key.rotation_euler = (math.radians(65), 0, math.radians(35))
    scene.collection.objects.link(key)

    cam.location = (0.0, -2.85, 0.92)
    cam.rotation_euler = (math.radians(90), 0, 0)
    scene.render.filepath = os.path.join(RENDERS_DIR, "skeleton_front.png")
    bpy.ops.render.render(write_still=True)

    cam.location = (0.14, -0.42, 1.64)
    cam.rotation_euler = (math.radians(89), 0, math.radians(18))
    scene.render.filepath = os.path.join(RENDERS_DIR, "skull_front.png")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    upgrade_head_deep_clean()
    upgrade_human_body_with_cohesive_skull()
