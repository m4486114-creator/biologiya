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


def make_mat(name, rgba, roughness=0.42, metallic=0.02, blend="OPAQUE", emission=None):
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


def make_vcol_mat(name, roughness=0.45):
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


def create_tube(name, points, radii, mat, segs=14, parent=None, closed=False):
    remove_obj(name)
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
        if tan.length < 1e-6:
            tan = mathutils.Vector((0, 0, 1))
        up = mathutils.Vector((0, 0, 1)) if abs(tan.z) < 0.92 else mathutils.Vector((0, 1, 0))
        sa = tan.cross(up).normalized()
        sb = tan.cross(sa).normalized()
        r = radii[i] if isinstance(radii, (list, tuple)) else radii
        ring = []
        for s in range(segs):
            ang = 2 * math.pi * s / segs
            v = bm.verts.new(p + (sa * math.cos(ang) + sb * math.sin(ang)) * r)
            ring.append(v)
        rings.append(ring)

    for i in range(len(rings) - 1):
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new([rings[i][s], rings[i][ns], rings[i + 1][ns], rings[i + 1][s]])

    if closed and len(rings) > 2:
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new([rings[-1][s], rings[-1][ns], rings[0][ns], rings[0][s]])
    else:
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
    """Combines multiple tube branches into a single clean mesh."""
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


def create_ellipsoid(name, center, radii, mat, subdiv=3, parent=None, deform_fn=None):
    remove_obj(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    for v in bm.verts:
        p = mathutils.Vector((
            v.co.x * radii[0],
            v.co.y * radii[1],
            v.co.z * radii[2],
        ))
        if deform_fn:
            p = deform_fn(p)
        v.co = p + mathutils.Vector(center)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    return link_obj(obj, parent=parent)


def gyri_displacement(p, side_sign):
    """Multi-frequency cortical folding (gyri & sulci) returning (displaced_p, sulcus_depth)."""
    x, y, z = p.x, p.y, p.z
    # Fold pattern
    f1 = math.sin(x * 75.0 + math.cos(y * 55.0) * 1.4)
    f2 = math.sin(y * 68.0 - math.sin(z * 62.0) * 1.3)
    f3 = math.cos(z * 78.0 + math.sin(x * 65.0) * 1.2)
    ridge = (f1 * f2 + f3 * 0.65)
    # Taper displacement near medial wall so hemispheres meet cleanly at sagittal midline
    medial_dist = abs(x)
    medial_fade = min(1.0, max(0.15, (medial_dist - 0.002) / 0.015))
    disp = 0.0026 * ridge * medial_fade
    n = p.normalized() if p.length > 1e-6 else mathutils.Vector((side_sign, 0, 0))
    return p + n * disp, max(0.0, min(1.0, 0.5 - 0.5 * ridge))


def build_cortex_lobe(name, side_sign, lobe_kind, mat_vcol, parent=None):
    """Creates a realistic folded cerebral lobe mesh with gyri/sulci vertex colors."""
    remove_obj(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0)

    for v in bm.verts:
        ux, uy, uz = v.co.x, v.co.y, v.co.z
        # Flatten medial surface so left & right hemispheres face each other across longitudinal fissure
        if side_sign > 0 and ux < -0.15:
            ux = -0.15 + (ux + 0.15) * 0.18
        elif side_sign < 0 and ux > 0.15:
            ux = 0.15 + (ux - 0.15) * 0.18

        if lobe_kind == "frontal":
            p = mathutils.Vector((
                side_sign * 0.032 + ux * 0.027,
                -0.034 + uy * 0.036,
                0.020 + uz * 0.032,
            ))
            # Taper anteriorly
            if p.y < -0.035:
                p.x *= 0.86
        elif lobe_kind == "parietal":
            p = mathutils.Vector((
                side_sign * 0.033 + ux * 0.028,
                0.016 + uy * 0.032,
                0.030 + uz * 0.028,
            ))
        elif lobe_kind == "temporal":
            p = mathutils.Vector((
                side_sign * 0.044 + ux * 0.019,
                -0.006 + uy * 0.034,
                -0.012 + uz * 0.019,
            ))
        else:  # occipital
            p = mathutils.Vector((
                side_sign * 0.026 + ux * 0.023,
                0.050 + uy * 0.024,
                0.006 + uz * 0.024,
            ))

        dp, sulcus = gyri_displacement(p, side_sign)
        # Ensure hemispheres do not cross midline x=0
        if side_sign > 0 and dp.x < 0.0025:
            dp.x = 0.0025
        elif side_sign < 0 and dp.x > -0.0025:
            dp.x = -0.0025
        v.co = dp

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    # Vertex colors: warm pinkish-beige gyri, deeper rose-plum sulci
    vcol_layer = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
    base_rgb = (0.86, 0.64, 0.59)
    sulcus_rgb = (0.56, 0.34, 0.33)
    for poly in mesh.polygons:
        poly.use_smooth = True
        for loop_idx in poly.loop_indices:
            vi = mesh.loops[loop_idx].vertex_index
            co = mesh.vertices[vi].co
            _, sulcus = gyri_displacement(co, side_sign)
            r = base_rgb[0] * (1 - sulcus * 0.75) + sulcus_rgb[0] * (sulcus * 0.75)
            g = base_rgb[1] * (1 - sulcus * 0.75) + sulcus_rgb[1] * (sulcus * 0.75)
            b = base_rgb[2] * (1 - sulcus * 0.75) + sulcus_rgb[2] * (sulcus * 0.75)
            vcol_layer.data[loop_idx].color = (r, g, b, 1.0)

    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat_vcol)
    return link_obj(obj, parent=parent)


def build_brain_system(parent_empty=None):
    """Builds the 18-part anatomical brain inside local brain space (centered at 0,0,0)."""
    # Clean old placeholder Brain_* objects first
    for old_name in ["Brain_LeftHemisphere", "Brain_RightHemisphere", "Brain_Stem", "Brain_Cerebellum"]:
        remove_obj(old_name)

    cortex_mat = make_vcol_mat("Mat_Brain_Cortex", roughness=0.44)
    white_matter_mat = make_mat("Mat_Brain_WhiteMatter", (0.93, 0.87, 0.78, 1.0), roughness=0.38)
    deep_gray_mat = make_mat("Mat_Brain_DeepGray", (0.76, 0.56, 0.52, 1.0), roughness=0.42)
    gland_mat = make_mat("Mat_Brain_Gland", (0.88, 0.48, 0.44, 1.0), roughness=0.36)
    stem_mat = make_mat("Mat_Brain_Stem", (0.91, 0.83, 0.74, 1.0), roughness=0.40)
    cerebellum_mat = make_vcol_mat("Mat_Brain_Cerebellum", roughness=0.48)
    ventricle_mat = make_mat("Mat_Brain_Ventricles", (0.22, 0.74, 0.96, 0.65), roughness=0.22, blend="BLEND")
    meninges_mat = make_mat("Mat_Brain_Meninges", (0.78, 0.84, 0.94, 0.18), roughness=0.32, blend="BLEND")

    objs = []
    # 8 Lobes (Left & Right)
    for side_label, s in [("L", 1.0), ("R", -1.0)]:
        for kind, cap in [("frontal", "FrontalLobe"), ("parietal", "ParietalLobe"),
                          ("temporal", "TemporalLobe"), ("occipital", "OccipitalLobe")]:
            objs.append(build_cortex_lobe(f"Brain_{cap}_{side_label}", s, kind, cortex_mat, parent=parent_empty))

    # Corpus Callosum (C-shaped white matter arch in midline)
    cc_pts = [
        (0.0, -0.032, 0.006),
        (0.0, -0.025, 0.017),
        (0.0, -0.005, 0.024),
        (0.0, 0.016, 0.022),
        (0.0, 0.030, 0.013),
        (0.0, 0.024, 0.006),
    ]
    cc_r = [0.005, 0.007, 0.0075, 0.0075, 0.0085, 0.005]
    objs.append(create_tube("Brain_CorpusCallosum", cc_pts, cc_r, white_matter_mat, segs=16, parent=parent_empty))

    # Thalamus (paired ovoids straddling midline)
    objs.append(create_ellipsoid("Brain_Thalamus", (0.0, 0.004, 0.005), (0.016, 0.016, 0.011), deep_gray_mat, subdiv=3, parent=parent_empty))
    # Hypothalamus
    objs.append(create_ellipsoid("Brain_Hypothalamus", (0.0, -0.011, -0.008), (0.009, 0.009, 0.007), deep_gray_mat, subdiv=2, parent=parent_empty))
    # Pituitary gland + stalk
    objs.append(create_ellipsoid("Brain_Pituitary", (0.0, -0.016, -0.021), (0.0055, 0.006, 0.005), gland_mat, subdiv=2, parent=parent_empty))
    # Pineal gland
    objs.append(create_ellipsoid("Brain_Pineal", (0.0, 0.022, 0.004), (0.004, 0.005, 0.004), gland_mat, subdiv=2, parent=parent_empty))

    # Brainstem: Midbrain, Pons, Medulla
    objs.append(create_tube("Brain_Midbrain", [(0.0, 0.006, -0.002), (0.0, 0.009, -0.014)], [0.011, 0.010], stem_mat, segs=16, parent=parent_empty))
    objs.append(create_ellipsoid("Brain_Pons", (0.0, 0.006, -0.024), (0.014, 0.015, 0.012), stem_mat, subdiv=3, parent=parent_empty))
    objs.append(create_tube("Brain_Medulla", [(0.0, 0.011, -0.032), (0.0, 0.016, -0.056)], [0.010, 0.0075], stem_mat, segs=16, parent=parent_empty))

    # Cerebellum with folia ridges
    def folia_deform(p):
        ridge = 0.0014 * math.sin(p.z * 260.0 + p.y * 60.0)
        return p + p.normalized() * ridge

    cb_obj = create_ellipsoid("Brain_Cerebellum", (0.0, 0.041, -0.028), (0.044, 0.027, 0.023), cerebellum_mat, subdiv=4, parent=parent_empty, deform_fn=folia_deform)
    # Color cerebellum folia
    cb_mesh = cb_obj.data
    vcol = cb_mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
    for poly in cb_mesh.polygons:
        for li in poly.loop_indices:
            co = cb_mesh.vertices[cb_mesh.loops[li].vertex_index].co
            f = 0.5 + 0.5 * math.sin((co.z + 0.028) * 260.0)
            vcol.data[li].color = (0.72 + 0.14 * f, 0.48 + 0.12 * f, 0.45 + 0.10 * f, 1.0)
    objs.append(cb_obj)

    # Ventricles & CSF cavities (lateral arcs + aqueduct)
    vent_branches = [
        ([(0.011, -0.018, 0.010), (0.012, 0.002, 0.016), (0.013, 0.022, 0.011), (0.019, 0.004, -0.004)], [0.0045, 0.005, 0.0045, 0.0035]),
        ([(-0.011, -0.018, 0.010), (-0.012, 0.002, 0.016), (-0.013, 0.022, 0.011), (-0.019, 0.004, -0.004)], [0.0045, 0.005, 0.0045, 0.0035]),
        ([(0.0, 0.002, 0.006), (0.0, 0.011, -0.012), (0.0, 0.016, -0.026)], [0.0035, 0.0025, 0.0035]),
    ]
    objs.append(create_multi_tubes("Brain_Ventricles", vent_branches, ventricle_mat, segs=10, parent=parent_empty))

    # Meninges (thin protective envelope around cortex)
    objs.append(create_ellipsoid("Brain_Meninges", (0.0, 0.004, 0.012), (0.066, 0.080, 0.058), meninges_mat, subdiv=3, parent=parent_empty))
    return objs


def build_spinal_cord_and_nerves():
    """Rebuilds anatomically routed spinal cord & peripheral nerves inside the human body."""
    for n in ["Nerve_SpinalCord", "Nerve_Brachial_L", "Nerve_Brachial_R", "Nerve_Sciatic_L", "Nerve_Sciatic_R"]:
        remove_obj(n)

    nerve_mat = make_mat("Mat_Nerve_Gold", (0.94, 0.78, 0.24, 1.0), roughness=0.38, emission=(0.94, 0.72, 0.16, 1.0))
    cord_mat = make_mat("Mat_Spinal_Cord", (0.95, 0.87, 0.62, 1.0), roughness=0.38)
    meninges_mat = make_mat("Mat_Spinal_Meninges", (0.76, 0.85, 0.96, 0.24), roughness=0.30, blend="BLEND")
    ganglion_mat = make_mat("Mat_Nerve_Ganglion", (0.96, 0.68, 0.22, 1.0), roughness=0.35)

    # Spinal canal centerline following vertebral column posterior curve (from foramen magnum z=1.59 down to sacrum z=0.80)
    # Cervical (1.59 -> 1.43)
    cerv_pts = [(0.0, 0.042, 1.59), (0.0, 0.044, 1.54), (0.0, 0.048, 1.49), (0.0, 0.056, 1.43)]
    # Thoracic (1.43 -> 1.07)
    thor_pts = [(0.0, 0.056, 1.43), (0.0, 0.064, 1.35), (0.0, 0.069, 1.26), (0.0, 0.068, 1.17), (0.0, 0.062, 1.07)]
    # Lumbar (1.07 -> 0.90)
    lumb_pts = [(0.0, 0.062, 1.07), (0.0, 0.058, 1.01), (0.0, 0.056, 0.95), (0.0, 0.058, 0.90)]
    # Sacral / Cauda equina (0.90 -> 0.79)
    sacr_pts = [(0.0, 0.058, 0.90), (0.0, 0.060, 0.85), (0.0, 0.064, 0.79)]

    create_tube("Nerve_SpinalCord_Cervical", cerv_pts, [0.0085, 0.009, 0.0095, 0.009], cord_mat, segs=14)
    create_tube("Nerve_SpinalCord_Thoracic", thor_pts, [0.009, 0.008, 0.0075, 0.008, 0.0085], cord_mat, segs=14)
    create_tube("Nerve_SpinalCord_Lumbar", lumb_pts, [0.009, 0.009, 0.007, 0.005], cord_mat, segs=14)
    create_tube("Nerve_SpinalCord_Sacral", sacr_pts, [0.0045, 0.0035, 0.002], cord_mat, segs=12)
    create_tube("Nerve_SpinalCord_Meninges", cerv_pts + thor_pts[1:] + lumb_pts[1:], 0.0115, meninges_mat, segs=14)

    # Paired spinal roots & dorsal root ganglia exiting along spine
    root_branches = []
    for z in [1.54, 1.49, 1.44, 1.38, 1.31, 1.24, 1.17, 1.10, 1.03, 0.96, 0.89]:
        y_base = 0.058 if z > 1.0 else 0.057
        for s in (1.0, -1.0):
            root_branches.append(([(0.0, y_base, z + 0.005), (s * 0.018, y_base - 0.003, z), (s * 0.032, y_base - 0.008, z - 0.006)], [0.0022, 0.0036, 0.0024]))
    create_multi_tubes("Nerve_Spinal_Roots_Ganglia", root_branches, ganglion_mat, segs=8)

    # Cranial nerves (optic/trigeminal/vagus descending cleanly along neck)
    cranial_branches = []
    for s in (1.0, -1.0):
        cranial_branches.append(([(s * 0.010, -0.002, 1.63), (s * 0.022, -0.035, 1.64), (s * 0.028, -0.055, 1.65)], [0.0022, 0.002, 0.0018]))
        cranial_branches.append(([(s * 0.012, 0.015, 1.60), (s * 0.026, -0.012, 1.56), (s * 0.036, -0.030, 1.53)], [0.0022, 0.002, 0.0016]))
        # Vagus nerve descending beside trachea/esophagus
        cranial_branches.append(([(s * 0.012, 0.020, 1.59), (s * 0.024, 0.012, 1.50), (s * 0.022, 0.008, 1.38), (s * 0.018, 0.004, 1.24)], [0.0022, 0.0022, 0.002, 0.0018]))
    create_multi_tubes("Nerve_Cranial", cranial_branches, nerve_mat, segs=8)

    # Thoracic intercostal nerves wrapping along rib cage
    thoracic_branches = []
    for z_start in [1.36, 1.30, 1.24, 1.18, 1.12]:
        for s in (1.0, -1.0):
            thoracic_branches.append((
                [(s * 0.022, 0.055, z_start), (s * 0.088, 0.042, z_start - 0.015), (s * 0.125, 0.005, z_start - 0.028), (s * 0.095, -0.045, z_start - 0.038)],
                [0.0024, 0.0022, 0.002, 0.0016],
            ))
    create_multi_tubes("Nerve_Thoracic_Intercostal", thoracic_branches, nerve_mat, segs=8)

    # Left & Right Plexuses and Limb Nerves
    for side, s in [("L", 1.0), ("R", -1.0)]:
        # Cervical plexus (C1-C4)
        create_multi_tubes(f"Nerve_CervicalPlexus_{side}", [
            ([(s * 0.016, 0.042, 1.54), (s * 0.042, 0.024, 1.50), (s * 0.055, 0.008, 1.46)], [0.0025, 0.0028, 0.002]),
            ([(s * 0.018, 0.045, 1.49), (s * 0.045, 0.022, 1.46), (s * 0.035, 0.006, 1.35)], [0.0024, 0.0022, 0.0018]),
        ], nerve_mat, segs=8)

        # Brachial plexus (C5-T1 -> shoulder)
        create_multi_tubes(f"Nerve_Brachial_{side}", [
            ([(s * 0.020, 0.050, 1.45), (s * 0.075, 0.028, 1.43), (s * 0.145, 0.012, 1.41), (s * 0.195, 0.006, 1.38)], [0.0032, 0.0038, 0.0035, 0.0030]),
            ([(s * 0.022, 0.052, 1.41), (s * 0.085, 0.026, 1.40), (s * 0.145, 0.012, 1.41)], [0.0030, 0.0034, 0.0030]),
            ([(s * 0.022, 0.054, 1.37), (s * 0.090, 0.026, 1.38), (s * 0.155, 0.010, 1.39)], [0.0028, 0.0032, 0.0028]),
        ], nerve_mat, segs=8)

        # Arm nerves (median, radial, ulnar along humerus down to elbow z=1.11)
        create_multi_tubes(f"Nerve_Arm_{side}", [
            ([(s * 0.195, 0.006, 1.38), (s * 0.215, 0.004, 1.26), (s * 0.228, 0.004, 1.12)], [0.0032, 0.0028, 0.0026]),
            ([(s * 0.195, 0.008, 1.38), (s * 0.228, 0.016, 1.25), (s * 0.242, 0.006, 1.12)], [0.0028, 0.0025, 0.0022]),
            ([(s * 0.190, 0.012, 1.37), (s * 0.205, 0.018, 1.24), (s * 0.218, 0.015, 1.11)], [0.0026, 0.0024, 0.0022]),
        ], nerve_mat, segs=8)

        # Forearm & Hand nerves (elbow z=1.11 -> wrist z=0.86 -> fingers z=0.73)
        create_multi_tubes(f"Nerve_Forearm_Hand_{side}", [
            ([(s * 0.228, 0.004, 1.12), (s * 0.248, -0.004, 0.99), (s * 0.262, -0.008, 0.87), (s * 0.270, -0.010, 0.78)], [0.0025, 0.0022, 0.0018, 0.0014]),
            ([(s * 0.218, 0.015, 1.11), (s * 0.240, 0.008, 0.98), (s * 0.254, 0.002, 0.87), (s * 0.256, 0.002, 0.77)], [0.0022, 0.0019, 0.0016, 0.0012]),
            ([(s * 0.262, -0.008, 0.87), (s * 0.280, -0.012, 0.81), (s * 0.285, -0.012, 0.76)], [0.0015, 0.0012, 0.0009]),
            ([(s * 0.262, -0.008, 0.87), (s * 0.266, -0.008, 0.80), (s * 0.266, -0.008, 0.73)], [0.0015, 0.0012, 0.0009]),
        ], nerve_mat, segs=8)

        # Lumbar plexus (L1-L4)
        create_multi_tubes(f"Nerve_LumbarPlexus_{side}", [
            ([(s * 0.018, 0.054, 1.02), (s * 0.052, 0.034, 0.96), (s * 0.082, 0.008, 0.88)], [0.0032, 0.0034, 0.0028]),
            ([(s * 0.018, 0.054, 0.96), (s * 0.056, 0.030, 0.92), (s * 0.082, 0.008, 0.88)], [0.0030, 0.0032, 0.0028]),
        ], nerve_mat, segs=8)

        # Sacral plexus (L4-S4)
        create_multi_tubes(f"Nerve_SacralPlexus_{side}", [
            ([(s * 0.018, 0.056, 0.91), (s * 0.058, 0.044, 0.85), (s * 0.092, 0.030, 0.79)], [0.0036, 0.0040, 0.0038]),
            ([(s * 0.016, 0.058, 0.85), (s * 0.058, 0.044, 0.82), (s * 0.092, 0.030, 0.79)], [0.0034, 0.0038, 0.0036]),
        ], nerve_mat, segs=8)

        # Femoral nerve (anterior thigh)
        create_multi_tubes(f"Nerve_Femoral_{side}", [
            ([(s * 0.082, 0.008, 0.88), (s * 0.092, -0.024, 0.74), (s * 0.095, -0.026, 0.58), (s * 0.090, -0.018, 0.45)], [0.0030, 0.0026, 0.0022, 0.0018]),
        ], nerve_mat, segs=8)

        # Sciatic & tibial/fibular nerves (posterior thigh -> lower leg)
        create_multi_tubes(f"Nerve_Sciatic_{side}", [
            ([(s * 0.092, 0.030, 0.79), (s * 0.098, 0.030, 0.62), (s * 0.095, 0.022, 0.46), (s * 0.094, 0.018, 0.25), (s * 0.092, 0.012, 0.09)], [0.0042, 0.0036, 0.0030, 0.0024, 0.0020]),
            ([(s * 0.095, 0.022, 0.46), (s * 0.112, 0.002, 0.30), (s * 0.106, -0.012, 0.12)], [0.0026, 0.0022, 0.0018]),
        ], nerve_mat, segs=8)

        # Foot nerves (ankle -> toes)
        create_multi_tubes(f"Nerve_Foot_{side}", [
            ([(s * 0.092, 0.012, 0.09), (s * 0.092, -0.015, 0.04), (s * 0.090, -0.075, 0.02)], [0.0020, 0.0016, 0.0012]),
            ([(s * 0.106, -0.012, 0.12), (s * 0.100, -0.045, 0.04), (s * 0.110, -0.090, 0.018)], [0.0018, 0.0014, 0.0010]),
        ], nerve_mat, segs=8)


def build_neuron_model():
    """Builds high-detail 3D Neuron model with dendrites, soma, nucleus, axon, myelin, Ranvier nodes, terminals & synapse."""
    bpy.ops.wm.read_factory_settings(use_empty=True)

    soma_mat = make_mat("Mat_Neuron_Soma", (0.28, 0.72, 0.94, 0.48), roughness=0.28, blend="BLEND", emission=(0.12, 0.55, 0.85, 1.0))
    nucleus_mat = make_mat("Mat_Neuron_Nucleus", (0.58, 0.36, 0.96, 1.0), roughness=0.25, emission=(0.45, 0.25, 0.85, 1.0))
    dendrite_mat = make_mat("Mat_Neuron_Dendrite", (0.32, 0.78, 0.96, 1.0), roughness=0.35, emission=(0.18, 0.60, 0.88, 1.0))
    axon_mat = make_mat("Mat_Neuron_Axon", (0.96, 0.80, 0.26, 1.0), roughness=0.34, emission=(0.85, 0.62, 0.12, 1.0))
    myelin_mat = make_mat("Mat_Neuron_Myelin", (0.94, 0.91, 0.82, 1.0), roughness=0.32)
    ranvier_mat = make_mat("Mat_Neuron_Ranvier", (0.98, 0.54, 0.16, 1.0), roughness=0.30, emission=(0.95, 0.45, 0.10, 1.0))
    terminal_mat = make_mat("Mat_Neuron_Terminal", (0.36, 0.88, 0.72, 1.0), roughness=0.35)
    synapse_mat = make_mat("Mat_Neuron_Synapse", (0.86, 0.44, 0.88, 0.85), roughness=0.28, blend="BLEND", emission=(0.70, 0.28, 0.75, 1.0))

    # 1. Soma (cell body at x = -0.35)
    soma_center = (-0.35, 0.0, 0.0)
    create_ellipsoid("Neuron_Soma", soma_center, (0.095, 0.088, 0.088), soma_mat, subdiv=3)
    # 2. Nucleus inside Soma
    create_ellipsoid("Neuron_Nucleus", soma_center, (0.042, 0.040, 0.040), nucleus_mat, subdiv=3)

    # 3. Dendrites radiating from Soma
    dend_branches = []
    dirs = [
        (-1.0, 0.6, 0.4), (-1.0, -0.6, 0.35), (-0.9, 0.2, 0.85),
        (-0.9, -0.2, -0.85), (-0.6, 0.9, -0.3), (-0.6, -0.9, -0.3),
        (-0.3, 0.75, 0.75), (-0.3, -0.75, 0.75),
    ]
    for dx, dy, dz in dirs:
        d = mathutils.Vector((dx, dy, dz)).normalized()
        p0 = mathutils.Vector(soma_center) + d * 0.065
        p1 = p0 + d * 0.085
        p2 = p1 + (d + mathutils.Vector((-0.15, 0.25, 0.18))).normalized() * 0.085
        p3 = p1 + (d + mathutils.Vector((-0.15, -0.22, -0.18))).normalized() * 0.08
        dend_branches.append(([p0, p1, p2], [0.018, 0.009, 0.003]))
        dend_branches.append(([p1, p3], [0.009, 0.003]))
    create_multi_tubes("Neuron_Dendrites", dend_branches, dendrite_mat, segs=10)

    # 4. Axon extending from x=-0.27 to x=+0.34
    axon_pts = [(-0.27, 0.0, 0.0), (-0.12, 0.008, 0.005), (0.04, -0.006, -0.004), (0.20, 0.005, 0.004), (0.34, 0.0, 0.0)]
    axon_r = [0.024, 0.013, 0.013, 0.013, 0.012]
    create_tube("Neuron_Axon", axon_pts, axon_r, axon_mat, segs=14)

    # 5. Myelin Sheaths (4 Schwann cell segments with clear gaps)
    myelin_branches = []
    nodes_branches = []
    seg_x = [(-0.20, -0.09), (-0.06, 0.05), (0.08, 0.19), (0.22, 0.31)]
    for x0, x1 in seg_x:
        xm = 0.5 * (x0 + x1)
        myelin_branches.append((
            [(x0, 0.0, 0.0), (x0 + 0.015, 0.0, 0.0), (xm, 0.0, 0.0), (x1 - 0.015, 0.0, 0.0), (x1, 0.0, 0.0)],
            [0.016, 0.029, 0.031, 0.029, 0.016],
        ))
    create_multi_tubes("Neuron_MyelinSheaths", myelin_branches, myelin_mat, segs=16)

    # 6. Nodes of Ranvier (rings between myelin segments)
    for nx in [-0.075, 0.065, 0.205]:
        nodes_branches.append(([(nx - 0.010, 0.0, 0.0), (nx, 0.0, 0.0), (nx + 0.010, 0.0, 0.0)], [0.015, 0.017, 0.015]))
    create_multi_tubes("Neuron_NodesOfRanvier", nodes_branches, ranvier_mat, segs=14)

    # 7. Axon Terminals (branching boutons at x=0.34..0.47)
    term_branches = []
    t_dirs = [(1.0, 0.45, 0.25), (1.0, -0.45, 0.25), (1.0, 0.22, -0.45), (1.0, -0.22, -0.45)]
    for dx, dy, dz in t_dirs:
        d = mathutils.Vector((dx, dy, dz)).normalized()
        p0 = mathutils.Vector((0.34, 0.0, 0.0))
        p1 = p0 + d * 0.075
        p2 = p1 + d * 0.045
        term_branches.append(([p0, p1, p2], [0.010, 0.006, 0.014]))
    create_multi_tubes("Neuron_AxonTerminals", term_branches, terminal_mat, segs=10)

    # 8. Postsynaptic Synapse (cleft + receptor spine)
    create_ellipsoid("Neuron_Synapse", (0.505, 0.0, 0.0), (0.028, 0.078, 0.068), synapse_mat, subdiv=3)


def build_spinal_cord_cross_section():
    """Builds detailed spinal cord cross-section GLB for focused inspection."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    white_mat = make_mat("Mat_SC_White", (0.94, 0.90, 0.80, 1.0), roughness=0.38)
    gray_mat = make_mat("Mat_SC_Gray", (0.72, 0.54, 0.50, 1.0), roughness=0.45)
    canal_mat = make_mat("Mat_SC_Canal", (0.20, 0.76, 0.96, 1.0), roughness=0.22)
    root_mat = make_mat("Mat_SC_Roots", (0.95, 0.78, 0.24, 1.0), roughness=0.36)
    meninges_mat = make_mat("Mat_SC_Meninges", (0.76, 0.85, 0.96, 0.25), roughness=0.30, blend="BLEND")

    # White matter outer cylinder
    create_tube("Spinal_WhiteMatter", [(0.0, 0.0, -0.06), (0.0, 0.0, 0.06)], 0.052, white_mat, segs=24)
    # Gray matter butterfly (paired horns + commissure)
    create_multi_tubes("Spinal_GrayMatter", [
        ([(0.018, -0.028, -0.062), (0.018, -0.028, 0.062)], [0.014, 0.014]),
        ([(-0.018, -0.028, -0.062), (-0.018, -0.028, 0.062)], [0.014, 0.014]),
        ([(0.020, 0.024, -0.062), (0.020, 0.024, 0.062)], [0.009, 0.009]),
        ([(-0.020, 0.024, -0.062), (-0.020, 0.024, 0.062)], [0.009, 0.009]),
        ([(-0.022, 0.0, 0.0), (0.022, 0.0, 0.0)], [0.010, 0.010]),
    ], gray_mat, segs=12)
    create_tube("Spinal_CentralCanal", [(0.0, 0.0, -0.065), (0.0, 0.0, 0.065)], 0.0045, canal_mat, segs=12)
    create_multi_tubes("Spinal_AnteriorRoot", [
        ([(0.022, -0.042, 0.0), (0.060, -0.025, 0.0), (0.095, 0.0, 0.0)], [0.006, 0.006, 0.006]),
        ([(-0.022, -0.042, 0.0), (-0.060, -0.025, 0.0), (-0.095, 0.0, 0.0)], [0.006, 0.006, 0.006]),
    ], root_mat, segs=10)
    create_multi_tubes("Spinal_PosteriorRoot", [
        ([(0.024, 0.042, 0.0), (0.060, 0.026, 0.0), (0.095, 0.0, 0.0)], [0.006, 0.006, 0.006]),
        ([(-0.024, 0.042, 0.0), (-0.060, 0.026, 0.0), (-0.095, 0.0, 0.0)], [0.006, 0.006, 0.006]),
    ], root_mat, segs=10)
    create_ellipsoid("Spinal_Ganglion", (0.072, 0.020, 0.0), (0.016, 0.012, 0.012), root_mat, subdiv=2)
    create_tube("Spinal_Meninges", [(0.0, 0.0, -0.062), (0.0, 0.0, 0.062)], 0.062, meninges_mat, segs=24)


def render_preview(name, cam_pos, target, ortho_scale=None):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 960
    if not scene.world:
        scene.world = bpy.data.worlds.new("World")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.03, 0.05, 0.09, 1.0)

    remove_obj("Preview_Cam")
    remove_obj("Preview_Key")
    remove_obj("Preview_Fill")
    cam_data = bpy.data.cameras.new("Preview_Cam")
    if ortho_scale:
        cam_data.type = "ORTHO"
        cam_data.ortho_scale = ortho_scale
    cam_obj = bpy.data.objects.new("Preview_Cam", cam_data)
    link_obj(cam_obj)
    cam_obj.location = cam_pos
    direction = mathutils.Vector(target) - mathutils.Vector(cam_pos)
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    for lname, lpos, energy in [("Preview_Key", (1.8, -2.0, 2.2), 180.0), ("Preview_Fill", (-1.8, -1.5, 1.0), 80.0)]:
        ldata = bpy.data.lights.new(lname, type="POINT")
        ldata.energy = energy
        lobj = bpy.data.objects.new(lname, ldata)
        link_obj(lobj)
        lobj.location = lpos

    scene.render.filepath = os.path.join(RENDERS_DIR, name)
    bpy.ops.render.render(write_still=True)
    remove_obj("Preview_Cam")
    remove_obj("Preview_Key")
    remove_obj("Preview_Fill")


def export_glb(filepath):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_materials="EXPORT",
    )


def main():
    # 1. Build standalone brain.glb
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_brain_system(parent_empty=None)
    for p in [
        os.path.join(ASSETS_DIR, "models", "organs", "brain.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "organs", "brain.glb"),
    ]:
        export_glb(p)
    # Render sagittal cutaway preview (hide right hemisphere lobes)
    for o in bpy.data.objects:
        if o.name.endswith("_R"):
            o.hide_render = True
    render_preview("brain_sagittal.png", (0.28, -0.02, 0.01), (0.0, 0.0, 0.0))

    # 2. Build standalone neuron.glb
    build_neuron_model()
    for p in [
        os.path.join(ASSETS_DIR, "models", "organs", "neuron.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "organs", "neuron.glb"),
    ]:
        export_glb(p)
    render_preview("neuron_3d.png", (0.08, -1.15, 0.25), (0.06, 0.0, 0.0))

    # 3. Build standalone spinal_cord.glb
    build_spinal_cord_cross_section()
    for p in [
        os.path.join(ASSETS_DIR, "models", "organs", "spinal_cord.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "organs", "spinal_cord.glb"),
    ]:
        export_glb(p)
    render_preview("spinal_cross_section.png", (0.18, -0.22, 0.16), (0.0, 0.0, 0.0))

    # 4. Open human_anatomy.blend, embed detailed Brain + Spinal Cord + Peripheral Nerves, save & export human_body.glb
    blend_path = os.path.join(ASSETS_DIR, "human_anatomy.blend")
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    organ_brain = bpy.data.objects.get("Organ_Brain")
    if organ_brain is None:
        organ_brain = bpy.data.objects.new("Organ_Brain", None)
        organ_brain.location = (0.0, 0.015, 1.64)
        link_obj(organ_brain)
    build_brain_system(parent_empty=organ_brain)
    build_spinal_cord_and_nerves()

    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    for p in [
        os.path.join(ASSETS_DIR, "models", "human_body.glb"),
        os.path.join(PUBLIC_MODELS_DIR, "human_body.glb"),
    ]:
        export_glb(p)

    # Render nervous system body preview (hide skin & front muscles for clear view)
    for o in bpy.data.objects:
        if o.name.startswith("Skin_") or o.name.startswith("Muscle_"):
            o.hide_render = True
    render_preview("nervous_body_front.png", (0.0, -2.55, 0.95), (0.0, 0.0, 0.90))
    print("4-BOSQICH BLENDER BUILD COMPLETE")


if __name__ == "__main__":
    main()
