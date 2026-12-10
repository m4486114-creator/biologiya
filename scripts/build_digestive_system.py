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


def make_vcol_mat(name, roughness=0.40):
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


def create_tube(name, points, radii, mat, segs=16, parent=None, haustra_freq=0.0, haustra_amp=0.0, rugae_freq=0.0):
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
        r_base = radii[i] if isinstance(radii, (list, tuple)) else radii
        u = i / max(1, n_pts - 1)
        if haustra_freq > 0:
            r_base *= 1.0 + haustra_amp * math.sin(u * math.pi * haustra_freq)
        ring = []
        for s in range(segs):
            ang = 2 * math.pi * s / segs
            r = r_base
            if rugae_freq > 0:
                r *= 1.0 + 0.14 * math.sin(ang * rugae_freq + u * 6.0)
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
        p = mathutils.Vector((v.co.x * radii[0], v.co.y * radii[1], v.co.z * radii[2]))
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


def build_esophagus(parent=None):
    for n in ["Esophagus_Mucosa", "Esophagus_Sphincter", "Esophagus_Muscularis",
              "Esophagus_UpperSphincter", "Esophagus_LowerSphincter", "Esophagus_CardiaJunction"]:
        remove_obj(n)
    musc_mat = make_mat("Mat_Eso_Muscularis", (0.76, 0.42, 0.40, 1.0), roughness=0.45)
    muc_mat = make_mat("Mat_Eso_Mucosa", (0.88, 0.56, 0.56, 1.0), roughness=0.35)
    sph_mat = make_mat("Mat_Eso_Sphincter", (0.70, 0.34, 0.34, 1.0), roughness=0.42)

    pts = [
        (0.0, 0.0, 0.19),
        (0.0, 0.002, 0.12),
        (0.003, 0.004, 0.04),
        (0.006, 0.002, -0.05),
        (0.015, -0.008, -0.14),
        (0.028, -0.022, -0.20),
    ]
    create_tube("Esophagus_UpperSphincter", [(0.0, 0.0, 0.205), (0.0, 0.0, 0.175)], [0.0145, 0.0145], sph_mat, segs=18, parent=parent)
    create_tube("Esophagus_Muscularis", pts, [0.0125, 0.012, 0.012, 0.012, 0.0125, 0.013], musc_mat, segs=18, parent=parent)
    create_tube("Esophagus_Mucosa", pts, 0.009, muc_mat, segs=16, parent=parent, rugae_freq=6.0)
    create_tube("Esophagus_LowerSphincter", [(0.022, -0.015, -0.175), (0.028, -0.022, -0.205)], [0.0155, 0.016], sph_mat, segs=18, parent=parent)
    create_ellipsoid("Esophagus_CardiaJunction", (0.032, -0.026, -0.215), (0.018, 0.016, 0.014), muc_mat, subdiv=2, parent=parent)


def create_half_shell_tube(name, points, radii, mat, segs=18, parent=None, front=True):
    """Creates a clean half-cylinder shell (front y<0 or back y>0) so cutaway reveals interior."""
    remove_obj(name)
    bm = bmesh.new()
    n_pts = len(points)
    rings = []
    start_ang = math.pi if front else 0.0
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
        up = mathutils.Vector((0, 1, 0))
        sa = tan.cross(up).normalized()
        if sa.length < 1e-6:
            sa = mathutils.Vector((1, 0, 0))
        sb = mathutils.Vector((0, 1, 0))
        r = radii[i] if isinstance(radii, (list, tuple)) else radii
        ring = []
        for s in range(segs + 1):
            ang = start_ang + math.pi * (s / segs)
            ring.append(bm.verts.new(p + sa * (math.cos(ang) * r) + sb * (math.sin(ang) * r * 0.85)))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for s in range(segs):
            bm.faces.new([rings[i][s], rings[i][s + 1], rings[i + 1][s + 1], rings[i + 1][s]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    return link_obj(obj, parent=parent)


def build_stomach(parent=None):
    for n in ["Stomach_Body", "Stomach_Fundus", "Stomach_Pylorus", "Stomach_Serosa_Front",
              "Stomach_Cardia", "Stomach_Rugae", "Stomach_PyloricAntrum", "Stomach_PyloricCanal", "Stomach_PyloricSphincter"]:
        remove_obj(n)

    serosa_mat = make_mat("Mat_Stomach_Serosa", (0.84, 0.50, 0.46, 1.0), roughness=0.38)
    rugae_mat = make_mat("Mat_Stomach_Rugae", (0.78, 0.34, 0.35, 1.0), roughness=0.34)
    sph_mat = make_mat("Mat_Stomach_Sphincter", (0.72, 0.32, 0.32, 1.0), roughness=0.40)

    # Smooth 13-point J-shaped stomach centerline
    body_pts = []
    body_r = []
    for k in range(13):
        u = k / 12.0
        ang = u * math.pi * 0.88
        x = 0.004 + 0.022 * math.sin(ang) - 0.026 * (u ** 2)
        y = -0.005 - 0.004 * math.sin(ang)
        z = 0.044 - 0.088 * math.sin(u * math.pi * 0.58) + 0.014 * (u ** 3)
        r = 0.020 + 0.012 * math.sin(u * math.pi)
        body_pts.append((x, y, z))
        body_r.append(r)

    create_ellipsoid("Stomach_Cardia", (-0.004, -0.004, 0.048), (0.017, 0.015, 0.015), serosa_mat, subdiv=2, parent=parent)
    create_ellipsoid("Stomach_Fundus", (0.022, 0.001, 0.048), (0.025, 0.024, 0.024), serosa_mat, subdiv=3, parent=parent)
    # Posterior half-shell & anterior half-shell (hiding anterior reveals internal Rugae!)
    create_half_shell_tube("Stomach_Body", body_pts, body_r, serosa_mat, segs=18, parent=parent, front=False)
    create_half_shell_tube("Stomach_Serosa_Front", body_pts, body_r, serosa_mat, segs=18, parent=parent, front=True)
    # Internal mucosal rugae folds
    create_tube("Stomach_Rugae", body_pts[1:-1], [r * 0.68 for r in body_r[1:-1]], rugae_mat, segs=24, parent=parent, rugae_freq=10.0)
    create_tube("Stomach_PyloricAntrum", [body_pts[-1], (-0.032, -0.006, -0.036)], [0.020, 0.016], serosa_mat, segs=18, parent=parent)
    create_tube("Stomach_PyloricCanal", [(-0.032, -0.006, -0.036), (-0.048, -0.002, -0.028)], [0.015, 0.012], serosa_mat, segs=16, parent=parent)
    create_ellipsoid("Stomach_PyloricSphincter", (-0.052, -0.001, -0.026), (0.011, 0.014, 0.014), sph_mat, subdiv=2, parent=parent)


def build_liver_and_biliary(parent=None):
    for n in ["Liver_RightLobe", "Liver_LeftLobe", "Liver_Gallbladder",
              "Liver_QuadrateLobe", "Liver_CaudateLobe", "Liver_PortaHepatis",
              "Liver_HepaticArtery", "Liver_PortalVein", "Liver_HepaticVeins",
              "Liver_CysticDuct", "Liver_CommonHepaticDuct", "Liver_CommonBileDuct"]:
        remove_obj(n)

    liver_mat = make_mat("Mat_Liver_Parenchyma", (0.52, 0.16, 0.14, 1.0), roughness=0.32)
    liver_dark = make_mat("Mat_Liver_Deep", (0.45, 0.13, 0.12, 1.0), roughness=0.35)
    gb_mat = make_mat("Mat_Bile_Green", (0.28, 0.56, 0.20, 1.0), roughness=0.30)
    duct_mat = make_mat("Mat_Bile_Duct", (0.36, 0.64, 0.24, 1.0), roughness=0.34)
    art_mat = make_mat("Mat_Hepatic_Art", (0.82, 0.14, 0.14, 1.0), roughness=0.32)
    portal_mat = make_mat("Mat_Portal_Vein", (0.36, 0.24, 0.62, 1.0), roughness=0.34)
    vein_mat = make_mat("Mat_Hepatic_Vein", (0.16, 0.34, 0.78, 1.0), roughness=0.34)

    create_ellipsoid("Liver_RightLobe", (-0.026, 0.002, 0.008), (0.058, 0.046, 0.046), liver_mat, subdiv=3, parent=parent)
    create_ellipsoid("Liver_LeftLobe", (0.042, -0.008, 0.016), (0.042, 0.030, 0.026), liver_mat, subdiv=3, parent=parent)
    create_ellipsoid("Liver_QuadrateLobe", (0.006, -0.016, -0.014), (0.020, 0.018, 0.014), liver_dark, subdiv=2, parent=parent)
    create_ellipsoid("Liver_CaudateLobe", (0.006, 0.016, 0.004), (0.018, 0.016, 0.018), liver_dark, subdiv=2, parent=parent)
    create_ellipsoid("Liver_PortaHepatis", (0.006, -0.004, -0.018), (0.016, 0.014, 0.010), liver_dark, subdiv=2, parent=parent)

    # Vessels at porta hepatis & hepatic veins
    create_tube("Liver_HepaticArtery", [(0.025, 0.005, -0.042), (0.010, -0.002, -0.018), (-0.012, 0.0, 0.002)], [0.0038, 0.0032, 0.0025], art_mat, segs=12, parent=parent)
    create_tube("Liver_PortalVein", [(0.018, 0.008, -0.048), (0.008, 0.002, -0.018), (-0.016, 0.002, 0.006)], [0.0065, 0.006, 0.0045], portal_mat, segs=12, parent=parent)
    create_multi_tubes("Liver_HepaticVeins", [
        ([(-0.020, 0.010, 0.018), (0.004, 0.016, 0.036)], [0.0045, 0.006]),
        ([(0.025, 0.008, 0.022), (0.004, 0.016, 0.036)], [0.0040, 0.0055]),
    ], vein_mat, segs=10, parent=parent)

    # Gallbladder & biliary tree
    create_ellipsoid("Liver_Gallbladder", (-0.015, -0.030, -0.028), (0.013, 0.020, 0.012), gb_mat, subdiv=3, parent=parent)
    create_tube("Liver_CysticDuct", [(-0.014, -0.020, -0.024), (-0.004, -0.012, -0.026)], [0.0032, 0.0028], duct_mat, segs=10, parent=parent)
    create_tube("Liver_CommonHepaticDuct", [(0.006, -0.006, -0.014), (-0.004, -0.012, -0.026)], [0.0032, 0.0030], duct_mat, segs=10, parent=parent)
    create_tube("Liver_CommonBileDuct", [(-0.004, -0.012, -0.026), (-0.002, -0.010, -0.045), (0.006, -0.006, -0.062)], [0.0034, 0.0032, 0.0030], duct_mat, segs=10, parent=parent)


def build_pancreas(parent=None):
    for n in ["Pancreas_Head", "Pancreas_Body", "Pancreas_Tail", "Pancreas_Duct",
              "Pancreas_MainDuct", "Pancreas_Acini", "Pancreas_Islets"]:
        remove_obj(n)

    panc_mat = make_mat("Mat_Pancreas_Lobules", (0.88, 0.72, 0.36, 1.0), roughness=0.45)
    duct_mat = make_mat("Mat_Pancreas_Duct", (0.76, 0.86, 0.62, 1.0), roughness=0.32)
    acini_mat = make_mat("Mat_Pancreas_Acini", (0.82, 0.62, 0.28, 1.0), roughness=0.48)
    islet_mat = make_mat("Mat_Pancreas_Islets", (0.94, 0.42, 0.48, 1.0), roughness=0.30, emission=(0.85, 0.32, 0.38, 1.0))

    create_ellipsoid("Pancreas_Head", (-0.032, 0.0, -0.010), (0.022, 0.016, 0.024), panc_mat, subdiv=3, parent=parent)
    create_tube("Pancreas_Body", [(-0.022, 0.0, -0.004), (0.005, -0.002, 0.004), (0.032, 0.004, 0.012)], [0.016, 0.015, 0.013], panc_mat, segs=16, parent=parent, haustra_freq=5.0, haustra_amp=0.10)
    create_tube("Pancreas_Tail", [(0.032, 0.004, 0.012), (0.054, 0.010, 0.018), (0.070, 0.014, 0.022)], [0.013, 0.010, 0.006], panc_mat, segs=14, parent=parent)
    create_tube("Pancreas_MainDuct", [(-0.042, -0.003, -0.012), (-0.015, -0.004, -0.004), (0.020, -0.002, 0.008), (0.062, 0.008, 0.018)], [0.0034, 0.0030, 0.0026, 0.0018], duct_mat, segs=10, parent=parent)

    # Lobular acini & endocrine islets of Langerhans
    acini_branches = []
    for x, z in [(-0.025, -0.015), (-0.005, 0.008), (0.018, 0.014), (0.042, 0.018)]:
        acini_branches.append(([(x, -0.012, z - 0.004), (x + 0.004, -0.014, z + 0.004)], [0.0055, 0.0045]))
    create_multi_tubes("Pancreas_Acini", acini_branches, acini_mat, segs=8, parent=parent)
    create_multi_tubes("Pancreas_Islets", [
        ([(0.012, -0.012, 0.006), (0.014, -0.012, 0.008)], [0.0045, 0.0045]),
        ([(0.038, -0.008, 0.014), (0.040, -0.008, 0.016)], [0.0045, 0.0045]),
        ([(0.056, -0.004, 0.020), (0.058, -0.004, 0.022)], [0.0040, 0.0040]),
    ], islet_mat, segs=10, parent=parent)


def build_small_intestine(parent=None):
    for n in ["SmallIntestine_Duodenum", "SmallIntestine_Jejunum", "SmallIntestine_Ileum", "SmallIntestine_Muscularis"]:
        remove_obj(n)

    duo_mat = make_mat("Mat_SI_Duodenum", (0.86, 0.56, 0.52, 1.0), roughness=0.38)
    jej_mat = make_mat("Mat_SI_Jejunum", (0.88, 0.58, 0.56, 1.0), roughness=0.40)
    ile_mat = make_mat("Mat_SI_Ileum", (0.84, 0.52, 0.52, 1.0), roughness=0.40)
    musc_mat = make_mat("Mat_SI_Muscularis", (0.78, 0.44, 0.44, 1.0), roughness=0.42)

    # C-shaped duodenum wrapping pancreas head
    duo_pts = [
        (-0.018, -0.006, 0.135),
        (-0.044, -0.004, 0.115),
        (-0.042, 0.002, 0.078),
        (-0.010, 0.004, 0.068),
        (0.022, -0.004, 0.080),
    ]
    create_tube("SmallIntestine_Duodenum", duo_pts, 0.0135, duo_mat, segs=16, parent=parent, haustra_freq=8.0, haustra_amp=0.06)

    # Jejunum coils (dense realistic folds)
    jej_pts = []
    for k in range(36):
        u = k / 35.0
        x = 0.048 * math.sin(u * math.pi * 5.0)
        y = -0.012 + 0.014 * math.cos(u * math.pi * 3.0)
        z = 0.068 - u * 0.055
        jej_pts.append((x, y, z))
    create_tube("SmallIntestine_Jejunum", jej_pts, 0.012, jej_mat, segs=14, parent=parent, haustra_freq=18.0, haustra_amp=0.07)

    # Ileum coils -> cecum
    ile_pts = []
    for k in range(32):
        u = k / 31.0
        x = -0.045 * math.sin(u * math.pi * 4.2) - u * 0.025
        y = -0.008 + 0.014 * math.sin(u * math.pi * 2.5)
        z = 0.014 - u * 0.065
        ile_pts.append((x, y, z))
    create_tube("SmallIntestine_Ileum", ile_pts, 0.011, ile_mat, segs=14, parent=parent, haustra_freq=14.0, haustra_amp=0.06)

    # Cutaway mucosal/muscular fold segment
    create_tube("SmallIntestine_Muscularis", [(-0.020, -0.022, 0.032), (0.020, -0.022, 0.032)], 0.013, musc_mat, segs=18, parent=parent, rugae_freq=10.0)


def build_large_intestine(parent=None):
    for n in ["LargeIntestine_Cecum", "LargeIntestine_Colon", "LargeIntestine_Rectum",
              "LargeIntestine_Appendix", "LargeIntestine_AscendingColon",
              "LargeIntestine_TransverseColon", "LargeIntestine_DescendingColon",
              "LargeIntestine_SigmoidColon", "LargeIntestine_AnalCanal"]:
        remove_obj(n)

    colon_mat = make_mat("Mat_LI_Colon", (0.76, 0.46, 0.44, 1.0), roughness=0.42)
    cecum_mat = make_mat("Mat_LI_Cecum", (0.72, 0.42, 0.42, 1.0), roughness=0.42)
    rect_mat = make_mat("Mat_LI_Rectum", (0.68, 0.38, 0.38, 1.0), roughness=0.44)

    create_ellipsoid("LargeIntestine_Cecum", (-0.080, -0.006, -0.052), (0.024, 0.022, 0.028), cecum_mat, subdiv=3, parent=parent)
    create_tube("LargeIntestine_Appendix", [(-0.076, -0.002, -0.075), (-0.068, 0.006, -0.098), (-0.056, 0.010, -0.112)], [0.005, 0.004, 0.003], cecum_mat, segs=10, parent=parent)

    # Haustrated ascending, transverse, descending & sigmoid colon
    asc_pts = [(-0.080, -0.006, -0.035), (-0.086, -0.008, 0.020), (-0.086, -0.010, 0.075), (-0.080, -0.012, 0.115)]
    create_tube("LargeIntestine_AscendingColon", asc_pts, 0.021, colon_mat, segs=18, parent=parent, haustra_freq=10.0, haustra_amp=0.16)

    trans_pts = [(-0.080, -0.012, 0.115), (-0.040, -0.028, 0.105), (0.00, -0.032, 0.100), (0.045, -0.026, 0.112), (0.082, -0.010, 0.125)]
    create_tube("LargeIntestine_TransverseColon", trans_pts, 0.020, colon_mat, segs=18, parent=parent, haustra_freq=12.0, haustra_amp=0.16)

    desc_pts = [(0.082, -0.010, 0.125), (0.088, -0.006, 0.065), (0.086, -0.002, 0.005), (0.080, 0.004, -0.050)]
    create_tube("LargeIntestine_DescendingColon", desc_pts, 0.019, colon_mat, segs=18, parent=parent, haustra_freq=10.0, haustra_amp=0.16)

    sig_pts = [(0.080, 0.004, -0.050), (0.058, 0.010, -0.078), (0.025, 0.018, -0.082), (0.0, 0.022, -0.072)]
    create_tube("LargeIntestine_SigmoidColon", sig_pts, 0.018, colon_mat, segs=16, parent=parent, haustra_freq=8.0, haustra_amp=0.13)

    create_tube("LargeIntestine_Rectum", [(0.0, 0.022, -0.072), (0.0, 0.026, -0.108), (0.0, 0.024, -0.135)], [0.019, 0.021, 0.015], rect_mat, segs=16, parent=parent)
    create_tube("LargeIntestine_AnalCanal", [(0.0, 0.024, -0.135), (0.0, 0.022, -0.158)], [0.014, 0.011], rect_mat, segs=16, parent=parent)


def build_intestinal_villi_micro():
    """Builds magnified 3D intestinal villi & microvilli cross-section."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    epi_mat = make_mat("Mat_Villi_Epi", (0.88, 0.56, 0.56, 0.65), roughness=0.35, blend="BLEND")
    brush_mat = make_mat("Mat_Villi_Brush", (0.94, 0.72, 0.68, 1.0), roughness=0.45)
    cap_mat = make_mat("Mat_Villi_Cap", (0.82, 0.16, 0.18, 1.0), roughness=0.30)
    lac_mat = make_mat("Mat_Villi_Lacteal", (0.28, 0.80, 0.58, 1.0), roughness=0.30)
    sub_mat = make_mat("Mat_Villi_Sub", (0.76, 0.42, 0.42, 1.0), roughness=0.45)

    # Submucosa base block
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= 0.24
        v.co.y *= 0.16
        v.co.z = v.co.z * 0.06 - 0.03
    mesh = bpy.data.meshes.new("Villi_Submucosa_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    sub_obj = bpy.data.objects.new("Villi_Submucosa", mesh)
    sub_obj.data.materials.append(sub_mat)
    link_obj(sub_obj)

    epi_branches = []
    cap_branches = []
    lac_branches = []
    brush_branches = []
    positions = [(-0.07, -0.03), (0.0, -0.03), (0.07, -0.03), (-0.035, 0.035), (0.035, 0.035)]
    for vx, vy in positions:
        epi_branches.append(([(vx, vy, 0.0), (vx, vy, 0.07), (vx, vy, 0.125)], [0.024, 0.022, 0.016]))
        lac_branches.append(([(vx, vy, -0.02), (vx, vy, 0.06), (vx, vy, 0.105)], [0.005, 0.0045, 0.004]))
        cap_branches.append(([(vx - 0.010, vy, -0.02), (vx - 0.010, vy + 0.006, 0.06), (vx, vy, 0.112), (vx + 0.010, vy - 0.006, 0.06), (vx + 0.010, vy, -0.02)], [0.0028, 0.0025, 0.0022, 0.0025, 0.0028]))
        for ang_i in range(6):
            a = 2 * math.pi * ang_i / 6
            dx, dy = math.cos(a) * 0.017, math.sin(a) * 0.017
            brush_branches.append(([(vx + dx, vy + dy, 0.105), (vx + dx * 1.25, vy + dy * 1.25, 0.125)], [0.003, 0.002]))

    create_multi_tubes("Villi_Epithelium", epi_branches, epi_mat, segs=12)
    create_multi_tubes("Villi_MicrovilliBrush", brush_branches, brush_mat, segs=6)
    create_multi_tubes("Villi_Capillaries", cap_branches, cap_mat, segs=8)
    create_multi_tubes("Villi_Lacteal", lac_branches, lac_mat, segs=8)


def build_liver_lobule_micro():
    """Builds magnified 3D hexagonal hepatic lobule."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    hep_mat = make_mat("Mat_Lobule_Hep", (0.58, 0.22, 0.18, 1.0), roughness=0.38)
    cv_mat = make_mat("Mat_Lobule_CV", (0.18, 0.36, 0.80, 1.0), roughness=0.30)
    triad_mat = make_mat("Mat_Lobule_Triad", (0.34, 0.66, 0.24, 1.0), roughness=0.32)
    sin_mat = make_mat("Mat_Lobule_Sin", (0.80, 0.18, 0.20, 1.0), roughness=0.32)

    create_tube("LiverLobule_CentralVein", [(0.0, 0.0, -0.07), (0.0, 0.0, 0.07)], 0.014, cv_mat, segs=16)
    hep_branches = []
    sin_branches = []
    triad_branches = []
    for k in range(6):
        ang = k * math.pi / 3.0
        cx, cy = math.cos(ang) * 0.10, math.sin(ang) * 0.10
        triad_branches.append(([(cx, cy, -0.065), (cx, cy, 0.065)], [0.008, 0.008]))
        # Radiating hepatocyte plates & sinusoids
        for z in [-0.03, 0.0, 0.03]:
            sin_branches.append(([(cx * 0.88, cy * 0.88, z), (cx * 0.2, cy * 0.2, z)], [0.004, 0.004]))
        ang_mid = ang + math.pi / 6.0
        mx, my = math.cos(ang_mid) * 0.062, math.sin(ang_mid) * 0.062
        hep_branches.append(([(mx, my, -0.055), (mx, my, 0.055)], [0.024, 0.024]))

    create_multi_tubes("LiverLobule_Hepatocytes", hep_branches, hep_mat, segs=8)
    create_multi_tubes("LiverLobule_PortalTriad", triad_branches, triad_mat, segs=10)
    create_multi_tubes("LiverLobule_Sinusoids", sin_branches, sin_mat, segs=8)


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
    # 1. Esophagus
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_esophagus()
    save_organ_both("esophagus")

    # 2. Stomach
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_stomach()
    save_organ_both("stomach")
    bpy.data.objects["Stomach_Serosa_Front"].hide_render = True
    render_preview("stomach_cutaway.png", (0.02, -0.26, 0.01), (0.0, 0.0, 0.0))

    # 3. Liver & Biliary
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_liver_and_biliary()
    save_organ_both("liver")
    render_preview("liver_biliary.png", (0.0, -0.30, -0.02), (0.0, 0.0, -0.01))

    # 4. Pancreas
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_pancreas()
    save_organ_both("pancreas")

    # 5. Small Intestine
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_small_intestine()
    save_organ_both("small_intestine")

    # 6. Large Intestine
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_large_intestine()
    save_organ_both("large_intestine")

    # 7. Microscopic Villi & Liver Lobule
    build_intestinal_villi_micro()
    save_organ_both("intestinal_villi")
    render_preview("villi_micro.png", (0.0, -0.45, 0.14), (0.0, 0.0, 0.04))

    build_liver_lobule_micro()
    save_organ_both("liver_lobule")

    # 8. Embed all into human_anatomy.blend & export human_body.glb
    blend_path = os.path.join(ASSETS_DIR, "human_anatomy.blend")
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    build_esophagus(parent=bpy.data.objects.get("Organ_Esophagus"))
    build_stomach(parent=bpy.data.objects.get("Organ_Stomach"))
    build_liver_and_biliary(parent=bpy.data.objects.get("Organ_Liver"))
    build_pancreas(parent=bpy.data.objects.get("Organ_Pancreas"))
    build_small_intestine(parent=bpy.data.objects.get("Organ_SmallIntestine"))
    build_large_intestine(parent=bpy.data.objects.get("Organ_LargeIntestine"))

    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    for base in [os.path.join(ASSETS_DIR, "models"), PUBLIC_MODELS_DIR]:
        export_glb(os.path.join(base, "human_body.glb"))

    for o in bpy.data.objects:
        if o.name.startswith("Skin_") or o.name.startswith("Muscle_"):
            o.hide_render = True
    render_preview("digestive_body_front.png", (0.0, -1.65, 1.02), (0.0, 0.0, 0.96))
    print("5-BOSQICH BLENDER BUILD COMPLETE")


if __name__ == "__main__":
    main()
