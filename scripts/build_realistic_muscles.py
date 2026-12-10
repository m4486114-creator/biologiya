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


def get_or_create_muscle_material():
    mat = bpy.data.materials.get("Mat_Muscle_Realistic")
    if mat is None:
        mat = bpy.data.materials.new("Mat_Muscle_Realistic")
    mat.blend_method = "OPAQUE"
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.44
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.42
    bsdf.inputs["Metallic"].default_value = 0.02
    vcol = nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Col"
    links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def create_striated_muscle(
    name,
    points,
    radii,
    mat,
    is_tendon=False,
    tendon_ends=(0.15, 0.85),
    fiber_freq=14,
    u_segs=18,
    flatten=(1.0, 1.0),
):
    """
    Creates an anatomically sculpted striated muscle belly tapering into pale tendons
    along a 3D spline of (x, y, z) points.
    """
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)

    n = len(points)
    bm = bmesh.new()
    rings = []
    vert_meta = {}

    for i, pt in enumerate(points):
        t = i / max(1, n - 1)
        p = mathutils.Vector(pt)
        if i == 0:
            tangent = (mathutils.Vector(points[1]) - p).normalized()
        elif i == n - 1:
            tangent = (p - mathutils.Vector(points[-2])).normalized()
        else:
            tangent = (mathutils.Vector(points[i + 1]) - mathutils.Vector(points[i - 1])).normalized()

        up = mathutils.Vector((0, 0, 1)) if abs(tangent.z) < 0.92 else mathutils.Vector((0, 1, 0))
        side_a = tangent.cross(up).normalized()
        side_b = tangent.cross(side_a).normalized()

        rx_base, ry_base = radii[i] if isinstance(radii[i], (tuple, list)) else (radii[i], radii[i])
        rx_base *= flatten[0]
        ry_base *= flatten[1]

        ring = []
        for s in range(u_segs):
            ang = 2.0 * math.pi * s / u_segs
            # Physical muscle fiber micro-striation along belly
            belly = math.sin(math.pi * t)
            striation = 1.0 + (0.025 * belly * math.sin(ang * fiber_freq) if not is_tendon else 0.0)
            offset = (side_a * math.cos(ang) * rx_base + side_b * math.sin(ang) * ry_base) * striation
            v = bm.verts.new(p + offset)
            vert_meta[v] = (t, ang)
            ring.append(v)
        rings.append(ring)

    for i in range(n - 1):
        r1, r2 = rings[i], rings[i + 1]
        for s in range(u_segs):
            sn = (s + 1) % u_segs
            bm.faces.new((r1[s], r1[sn], r2[sn], r2[s]))

    # Cap ends cleanly
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    color_layer = bm.loops.layers.color.get("Col") or bm.loops.layers.color.new("Col")
    t_start, t_end = tendon_ends
    for f in bm.faces:
        f.smooth = True
        for loop in f.loops:
            t, ang = vert_meta.get(loop.vert, (0.5, 0.0))
            if is_tendon:
                fiber = 0.92 + 0.08 * math.sin(ang * 10)
                loop[color_layer] = (0.83 * fiber, 0.79 * fiber, 0.72 * fiber, 1.0)
            else:
                # Smooth blend from ivory tendon at origin/insertion to striated crimson muscle belly
                if t < t_start:
                    w = max(0.0, t / max(t_start, 1e-4))
                elif t > t_end:
                    w = max(0.0, (1.0 - t) / max(1.0 - t_end, 1e-4))
                else:
                    w = 1.0
                w = w * w * (3.0 - 2.0 * w)
                fiber = 0.88 + 0.12 * math.sin(ang * fiber_freq)
                mr, mg, mb = 0.64 * fiber, 0.19 * fiber, 0.17 * fiber
                tr, tg, tb = 0.84, 0.79, 0.71
                r = tr + (mr - tr) * w
                g = tg + (mg - tg) * w
                b = tb + (mb - tb) * w
                loop[color_layer] = (r, g, b, 1.0)

    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    if not is_tendon:
        mod = obj.modifiers.new("SmoothSubsurf", "SUBSURF")
        mod.levels = 1
        mod.render_levels = 1
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj


def add_bilateral(base_name, points, radii, mat, **kwargs):
    create_striated_muscle(f"{base_name}_L", points, radii, mat, **kwargs)
    mirrored = [(-p[0], p[1], p[2]) for p in points]
    create_striated_muscle(f"{base_name}_R", mirrored, radii, mat, **kwargs)


def build_all_body_muscles():
    human_path = os.path.join(ASSETS_DIR, "human_anatomy.blend")
    bpy.ops.wm.open_mainfile(filepath=human_path)

    # Clear old Muscle_* so we rebuild the full 14-group anatomical system cleanly
    for obj in list(bpy.data.objects):
        if obj.name.startswith("Muscle_"):
            bpy.data.objects.remove(obj, do_unlink=True)

    mat = get_or_create_muscle_material()

    # 1. HEAD & FACE MUSCLES (flush on unified skull at z ~ 1.56..1.71, y ~ -0.08..0.09)
    add_bilateral(
        "Muscle_Head_Frontalis",
        [(0.022, -0.054, 1.662), (0.024, -0.058, 1.682), (0.022, -0.048, 1.702), (0.018, -0.028, 1.714)],
        [0.013, 0.016, 0.015, 0.010],
        mat,
        tendon_ends=(0.10, 0.78),
        flatten=(1.2, 0.28),
    )
    add_bilateral(
        "Muscle_Head_Temporalis",
        [(0.064, -0.018, 1.665), (0.068, 0.002, 1.655), (0.062, 0.005, 1.630), (0.054, -0.012, 1.608)],
        [0.018, 0.022, 0.015, 0.008],
        mat,
        tendon_ends=(0.12, 0.85),
        flatten=(0.35, 1.3),
    )
    add_bilateral(
        "Muscle_Head_Masseter",
        [(0.054, -0.036, 1.622), (0.056, -0.032, 1.602), (0.052, -0.030, 1.580), (0.048, -0.032, 1.566)],
        [0.012, 0.015, 0.014, 0.010],
        mat,
        tendon_ends=(0.12, 0.88),
        flatten=(0.55, 1.1),
    )
    add_bilateral(
        "Muscle_Head_OrbicularisOculi",
        [(0.029, -0.072, 1.650), (0.036, -0.070, 1.644), (0.029, -0.071, 1.636), (0.020, -0.072, 1.644)],
        [0.006, 0.007, 0.006, 0.006],
        mat,
        tendon_ends=(0.05, 0.95),
        flatten=(1.3, 0.45),
    )
    add_bilateral(
        "Muscle_Head_Zygomaticus",
        [(0.046, -0.062, 1.620), (0.036, -0.068, 1.605), (0.024, -0.072, 1.592)],
        [0.005, 0.006, 0.005],
        mat,
    )
    create_striated_muscle(
        "Muscle_Head_OrbicularisOris",
        [(-0.022, -0.073, 1.590), (-0.010, -0.077, 1.593), (0.0, -0.078, 1.593), (0.010, -0.077, 1.593), (0.022, -0.073, 1.590)],
        [0.005, 0.007, 0.008, 0.007, 0.005],
        mat,
        tendon_ends=(0.05, 0.95),
    )

    # 2. NECK MUSCLES (SCM wrapping mastoid process to sternum/clavicle)
    add_bilateral(
        "Muscle_Neck_SCM",
        [(0.055, 0.010, 1.575), (0.048, -0.008, 1.525), (0.035, -0.032, 1.465), (0.018, -0.060, 1.402)],
        [0.010, 0.014, 0.013, 0.008],
        mat,
        tendon_ends=(0.14, 0.86),
    )

    # 3. SHOULDER MUSCLES (Deltoid wrapping clavicle/acromion -> deltoid tuberosity of humerus)
    add_bilateral(
        "Muscle_Shoulder_Deltoid",
        [(0.180, 0.002, 1.418), (0.205, 0.000, 1.404), (0.224, -0.003, 1.380), (0.230, -0.004, 1.350), (0.226, -0.003, 1.318), (0.222, -0.002, 1.285)],
        [0.016, 0.030, 0.036, 0.033, 0.024, 0.012],
        mat,
        tendon_ends=(0.14, 0.84),
        flatten=(1.0, 1.1),
    )

    # 4. CHEST MUSCLES (Pectoralis Major: sternum/clavicle -> humerus)
    add_bilateral(
        "Muscle_Chest_PectoralisMajor",
        [(0.016, -0.098, 1.345), (0.065, -0.105, 1.335), (0.125, -0.088, 1.340), (0.195, -0.032, 1.348)],
        [0.018, 0.036, 0.034, 0.014],
        mat,
        tendon_ends=(0.12, 0.80),
        flatten=(0.65, 1.45),
    )

    # 5. ABDOMEN MUSCLES (Rectus Abdominis + External Obliques + Linea Alba aponeurosis)
    add_bilateral(
        "Muscle_Abdomen_RectusAbdominis",
        [(0.030, -0.088, 1.215), (0.032, -0.092, 1.145), (0.032, -0.090, 1.075), (0.028, -0.084, 1.005), (0.022, -0.072, 0.935)],
        [0.016, 0.024, 0.025, 0.022, 0.013],
        mat,
        tendon_ends=(0.12, 0.85),
        flatten=(1.25, 0.55),
    )
    add_bilateral(
        "Muscle_Abdomen_ExternalOblique",
        [(0.102, -0.040, 1.185), (0.105, -0.048, 1.105), (0.098, -0.052, 1.020), (0.088, -0.038, 0.925)],
        [0.016, 0.025, 0.024, 0.014],
        mat,
        tendon_ends=(0.14, 0.82),
        flatten=(0.6, 1.3),
    )
    create_striated_muscle(
        "Muscle_Tendon_LineaAlba",
        [(0.0, -0.094, 1.220), (0.0, -0.095, 1.120), (0.0, -0.091, 1.020), (0.0, -0.076, 0.925)],
        [0.008, 0.009, 0.008, 0.006],
        mat,
        is_tendon=True,
        flatten=(1.1, 0.4),
    )

    # 6. BACK MUSCLES (Trapezius, Latissimus Dorsi, Erector Spinae)
    add_bilateral(
        "Muscle_Back_Trapezius",
        [(0.016, 0.072, 1.545), (0.045, 0.068, 1.460), (0.105, 0.054, 1.400), (0.035, 0.068, 1.290)],
        [0.014, 0.028, 0.026, 0.012],
        mat,
        tendon_ends=(0.14, 0.86),
        flatten=(1.3, 0.45),
    )
    add_bilateral(
        "Muscle_Back_LatissimusDorsi",
        [(0.032, 0.068, 1.240), (0.095, 0.056, 1.210), (0.145, 0.022, 1.265), (0.190, 0.006, 1.320)],
        [0.016, 0.034, 0.032, 0.014],
        mat,
        tendon_ends=(0.15, 0.82),
        flatten=(0.6, 1.4),
    )
    add_bilateral(
        "Muscle_Back_ErectorSpinae",
        [(0.028, 0.074, 0.900), (0.030, 0.078, 1.020), (0.030, 0.074, 1.140), (0.028, 0.068, 1.260)],
        [0.015, 0.022, 0.021, 0.014],
        mat,
        tendon_ends=(0.12, 0.86),
    )

    # 7. UPPER ARM MUSCLES (Biceps + Triceps wrapping Humerus_L/R at x=0.221, z=1.10..1.40)
    add_bilateral(
        "Muscle_Arm_Biceps",
        [(0.218, -0.014, 1.345), (0.226, -0.026, 1.275), (0.232, -0.028, 1.205), (0.238, -0.016, 1.125)],
        [0.012, 0.025, 0.026, 0.011],
        mat,
        tendon_ends=(0.16, 0.84),
    )
    add_bilateral(
        "Muscle_Arm_Triceps",
        [(0.222, 0.022, 1.345), (0.228, 0.028, 1.275), (0.234, 0.026, 1.205), (0.240, 0.018, 1.125)],
        [0.012, 0.025, 0.024, 0.010],
        mat,
        tendon_ends=(0.16, 0.82),
    )

    # 8. FOREARM MUSCLES (Flexors & Extensors wrapping Forearm_L/R at x=0.245, z=0.83..1.10)
    add_bilateral(
        "Muscle_Forearm_Flexor",
        [(0.238, -0.015, 1.105), (0.242, -0.022, 1.035), (0.248, -0.018, 0.960), (0.252, -0.010, 0.845)],
        [0.014, 0.023, 0.019, 0.009],
        mat,
        tendon_ends=(0.12, 0.72),
    )
    add_bilateral(
        "Muscle_Forearm_Extensor",
        [(0.242, 0.016, 1.105), (0.248, 0.022, 1.035), (0.252, 0.018, 0.960), (0.256, 0.010, 0.845)],
        [0.014, 0.022, 0.018, 0.009],
        mat,
        tendon_ends=(0.12, 0.72),
    )

    # 9. HAND & FINGER MUSCLES (Thenar eminence & Interossei at x=0.256, z=0.72..0.82)
    add_bilateral(
        "Muscle_Hand_Thenar",
        [(0.246, -0.012, 0.818), (0.238, -0.016, 0.790), (0.236, -0.012, 0.765)],
        [0.008, 0.011, 0.007],
        mat,
        tendon_ends=(0.12, 0.86),
    )
    add_bilateral(
        "Muscle_Hand_Interossei",
        [(0.258, -0.004, 0.810), (0.259, -0.004, 0.778), (0.260, -0.004, 0.745)],
        [0.010, 0.012, 0.008],
        mat,
        flatten=(1.4, 0.45),
    )

    # 10. PELVIS & GLUTE MUSCLES (Gluteus Maximus & Medius)
    add_bilateral(
        "Muscle_Glute_GluteusMaximus",
        [(0.048, 0.068, 0.865), (0.095, 0.076, 0.825), (0.118, 0.062, 0.775), (0.118, 0.042, 0.725)],
        [0.022, 0.042, 0.040, 0.016],
        mat,
        tendon_ends=(0.14, 0.84),
        flatten=(1.1, 0.95),
    )
    add_bilateral(
        "Muscle_Glute_GluteusMedius",
        [(0.112, 0.022, 0.905), (0.138, 0.020, 0.865), (0.140, 0.012, 0.815)],
        [0.018, 0.028, 0.014],
        mat,
    )

    # 11. THIGH MUSCLES (Quadriceps, Hamstrings, Sartorius, Adductors wrapping Femur_L/R x=0.103, z=0.45..0.85)
    add_bilateral(
        "Muscle_Thigh_Quadriceps",
        [(0.104, -0.028, 0.825), (0.106, -0.042, 0.720), (0.104, -0.044, 0.610), (0.098, -0.032, 0.495)],
        [0.022, 0.042, 0.040, 0.018],
        mat,
        tendon_ends=(0.14, 0.82),
    )
    add_bilateral(
        "Muscle_Thigh_Hamstrings",
        [(0.092, 0.032, 0.805), (0.100, 0.040, 0.695), (0.100, 0.038, 0.585), (0.096, 0.028, 0.475)],
        [0.020, 0.036, 0.034, 0.016],
        mat,
        tendon_ends=(0.14, 0.84),
    )
    add_bilateral(
        "Muscle_Thigh_Sartorius",
        [(0.132, -0.032, 0.845), (0.108, -0.048, 0.725), (0.082, -0.038, 0.600), (0.072, -0.012, 0.465)],
        [0.010, 0.013, 0.012, 0.008],
        mat,
    )
    add_bilateral(
        "Muscle_Thigh_Adductors",
        [(0.052, -0.012, 0.795), (0.068, -0.014, 0.715), (0.082, -0.010, 0.625), (0.090, -0.006, 0.545)],
        [0.016, 0.026, 0.022, 0.012],
        mat,
    )

    # 12. KNEE TENDONS & ILIOTIBIAL BAND
    add_bilateral(
        "Muscle_Tendon_Patellar",
        [(0.096, -0.034, 0.488), (0.095, -0.036, 0.448), (0.094, -0.032, 0.405)],
        [0.016, 0.015, 0.013],
        mat,
        is_tendon=True,
        flatten=(1.2, 0.45),
    )
    add_bilateral(
        "Muscle_Tendon_ITBand",
        [(0.142, 0.002, 0.845), (0.146, -0.002, 0.680), (0.132, -0.006, 0.520), (0.118, -0.010, 0.430)],
        [0.014, 0.016, 0.014, 0.010],
        mat,
        is_tendon=True,
        flatten=(0.45, 1.3),
    )

    # 13. CALF MUSCLES (Gastrocnemius, Soleus, Tibialis Anterior wrapping Tibia_L/R x=0.092, z=0.10..0.43)
    add_bilateral(
        "Muscle_Calf_Gastrocnemius",
        [(0.094, 0.026, 0.435), (0.096, 0.036, 0.365), (0.094, 0.034, 0.295), (0.092, 0.028, 0.225)],
        [0.018, 0.032, 0.028, 0.014],
        mat,
        tendon_ends=(0.14, 0.78),
    )
    add_bilateral(
        "Muscle_Calf_Soleus",
        [(0.092, 0.020, 0.340), (0.094, 0.024, 0.250), (0.092, 0.022, 0.165)],
        [0.020, 0.022, 0.012],
        mat,
        tendon_ends=(0.15, 0.80),
    )
    add_bilateral(
        "Muscle_Calf_TibialisAnterior",
        [(0.102, -0.020, 0.405), (0.104, -0.024, 0.320), (0.100, -0.022, 0.225), (0.096, -0.026, 0.115)],
        [0.014, 0.020, 0.016, 0.008],
        mat,
        tendon_ends=(0.12, 0.74),
    )

    # 14. FOOT MUSCLES & ACHILLES TENDON
    add_bilateral(
        "Muscle_Tendon_Achilles",
        [(0.092, 0.028, 0.235), (0.091, 0.030, 0.155), (0.090, 0.032, 0.075)],
        [0.013, 0.010, 0.011],
        mat,
        is_tendon=True,
    )
    add_bilateral(
        "Muscle_Foot_Extensor",
        [(0.092, -0.030, 0.088), (0.092, -0.062, 0.062), (0.092, -0.096, 0.042)],
        [0.014, 0.018, 0.012],
        mat,
        tendon_ends=(0.12, 0.72),
        flatten=(1.4, 0.45),
    )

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

    # Render front & back muscle + skeleton verification images
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            obj.hide_render = not (obj.name.startswith("Skeleton_") or obj.name.startswith("Muscle_"))

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024

    world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.04, 0.06, 0.09, 1.0)

    cam_data = bpy.data.cameras.new("MuscleCam")
    cam = bpy.data.objects.new("MuscleCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    key_data = bpy.data.lights.new("MuscleKey", type="AREA")
    key_data.energy = 175
    key_data.size = 2.2
    key = bpy.data.objects.new("MuscleKey", key_data)
    key.location = (1.5, -2.3, 2.1)
    key.rotation_euler = (math.radians(66), 0, math.radians(34))
    scene.collection.objects.link(key)

    cam.location = (0.0, -2.85, 0.92)
    cam.rotation_euler = (math.radians(90), 0, 0)
    scene.render.filepath = os.path.join(RENDERS_DIR, "muscles_front.png")
    bpy.ops.render.render(write_still=True)

    cam.location = (0.0, 2.85, 0.92)
    cam.rotation_euler = (math.radians(90), 0, math.radians(180))
    key.location = (-1.5, 2.3, 2.1)
    key.rotation_euler = (math.radians(66), 0, math.radians(215))
    scene.render.filepath = os.path.join(RENDERS_DIR, "muscles_back.png")
    bpy.ops.render.render(write_still=True)

    total_m = sum(1 for o in bpy.data.objects if o.name.startswith("Muscle_"))
    print("BUILT_TOTAL_MUSCLE_MESHES=", total_m)


if __name__ == "__main__":
    build_all_body_muscles()
