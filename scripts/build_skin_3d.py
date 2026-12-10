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


def make_mat(name, rgba, roughness=0.45, metallic=0.02, blend="OPAQUE", emission=None):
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


def link_obj(obj):
    if obj.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(obj)
    return obj


def create_slab(name, sx, sy, z0, z1, mat, wave_amp=0.0, y_min=None):
    remove_obj(name)
    bm = bmesh.new()
    nx, ny = 18, 14
    top_grid = []
    bot_grid = []
    y0 = y_min if y_min is not None else -0.5 * sy
    y1 = 0.5 * sy
    for ix in range(nx + 1):
        row_t = []
        row_b = []
        x = (ix / nx - 0.5) * sx
        for iy in range(ny + 1):
            y = y0 + (iy / ny) * (y1 - y0)
            w = wave_amp * math.sin(x * 48.0) * math.cos(y * 48.0) if wave_amp > 0 else 0.0
            row_t.append(bm.verts.new((x, y, z1 + w)))
            row_b.append(bm.verts.new((x, y, z0 + w * 0.5)))
        top_grid.append(row_t)
        bot_grid.append(row_b)

    for ix in range(nx):
        for iy in range(ny):
            bm.faces.new([top_grid[ix][iy], top_grid[ix + 1][iy], top_grid[ix + 1][iy + 1], top_grid[ix][iy + 1]])
            bm.faces.new([bot_grid[ix][iy], bot_grid[ix][iy + 1], bot_grid[ix + 1][iy + 1], bot_grid[ix + 1][iy]])
    for ix in range(nx):
        bm.faces.new([bot_grid[ix][0], bot_grid[ix + 1][0], top_grid[ix + 1][0], top_grid[ix][0]])
        bm.faces.new([bot_grid[ix][ny], top_grid[ix][ny], top_grid[ix + 1][ny], bot_grid[ix + 1][ny]])
    for iy in range(ny):
        bm.faces.new([bot_grid[0][iy], top_grid[0][iy], top_grid[0][iy + 1], bot_grid[0][iy + 1]])
        bm.faces.new([bot_grid[nx][iy], bot_grid[nx][iy + 1], top_grid[nx][iy + 1], top_grid[nx][iy]])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    return link_obj(obj)


def create_multi_tubes(name, branches, mat, segs=10):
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
    return link_obj(obj)


def create_clusters(name, centers, radius, mat):
    remove_obj(name)
    bm = bmesh.new()
    for c in centers:
        res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=radius)
        for v in res["verts"]:
            v.co += mathutils.Vector(c)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    return link_obj(obj)


def build_skin_cross_section():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Materials
    corneum_mat = make_mat("Mat_Skin_Corneum", (0.91, 0.72, 0.60, 1.0), roughness=0.58)
    lucidum_mat = make_mat("Mat_Skin_Lucidum", (0.94, 0.80, 0.70, 1.0), roughness=0.45)
    gran_mat = make_mat("Mat_Skin_Granulosum", (0.85, 0.62, 0.54, 1.0), roughness=0.50)
    spin_mat = make_mat("Mat_Skin_Spinosum", (0.80, 0.54, 0.48, 1.0), roughness=0.50)
    basale_mat = make_mat("Mat_Skin_Basale", (0.72, 0.44, 0.42, 1.0), roughness=0.48)
    dermis_mat = make_mat("Mat_Skin_Dermis", (0.88, 0.64, 0.62, 0.45), roughness=0.46, blend="BLEND")
    adipose_mat = make_mat("Mat_Skin_Adipose", (0.95, 0.78, 0.30, 1.0), roughness=0.42)
    hair_mat = make_mat("Mat_Skin_Hair", (0.18, 0.12, 0.08, 1.0), roughness=0.35)
    foll_mat = make_mat("Mat_Skin_Follicle", (0.76, 0.52, 0.48, 1.0), roughness=0.44)
    seb_mat = make_mat("Mat_Skin_Sebaceous", (0.94, 0.84, 0.48, 1.0), roughness=0.42)
    sweat_mat = make_mat("Mat_Skin_Sweat", (0.68, 0.82, 0.90, 1.0), roughness=0.32)
    apocrine_mat = make_mat("Mat_Skin_Apocrine", (0.82, 0.68, 0.84, 1.0), roughness=0.36)
    arrector_mat = make_mat("Mat_Skin_Arrector", (0.74, 0.24, 0.24, 1.0), roughness=0.48)
    art_mat = make_mat("Mat_Skin_Artery", (0.84, 0.14, 0.16, 1.0), roughness=0.30)
    vein_mat = make_mat("Mat_Skin_Vein", (0.16, 0.38, 0.82, 1.0), roughness=0.32)
    nerve_mat = make_mat("Mat_Skin_Nerve", (0.96, 0.80, 0.22, 1.0), roughness=0.34, emission=(0.9, 0.7, 0.15, 1.0))

    sx, sy = 0.28, 0.22

    # 1. Epidermis (5 histological sub-layers, z = 0.055 .. 0.095)
    create_slab("Skin_Epidermis_Corneum", sx, sy, 0.084, 0.095, corneum_mat, wave_amp=0.0018)
    create_slab("Skin_Epidermis_Lucidum", sx, sy, 0.079, 0.084, lucidum_mat, wave_amp=0.0014)
    create_slab("Skin_Epidermis_Granulosum", sx, sy, 0.073, 0.079, gran_mat, wave_amp=0.0016)
    create_slab("Skin_Epidermis_Spinosum", sx, sy, 0.062, 0.073, spin_mat, wave_amp=0.0022)
    create_slab("Skin_Epidermis_Basale", sx, sy, 0.055, 0.062, basale_mat, wave_amp=0.0032)

    # 2. Dermis (inset on front -Y face so follicles, glands, vessels & receptors are exposed cleanly)
    create_slab("Skin_Dermis", sx, sy, -0.045, 0.055, dermis_mat, wave_amp=0.0015, y_min=-0.075)

    # 3. Hypodermis / Subcutaneous Adipose Lobules (z = -0.10 .. -0.045)
    fat_centers = []
    for ix in range(-3, 4):
        for iy in range(-2, 3):
            for iz in range(2):
                fat_centers.append((ix * 0.036 + (iz * 0.012), iy * 0.040, -0.058 - iz * 0.026))
    create_clusters("Skin_Hypodermis_Adipose", fat_centers, 0.020, adipose_mat)

    # 4. Hair Shaft & Root + Follicle + Arrector Pili + Sebaceous Gland
    hair_x = -0.045
    create_multi_tubes("Skin_Hair_Shaft_Root", [
        ([(hair_x - 0.012, -0.01, -0.032), (hair_x, -0.005, 0.045), (hair_x + 0.016, 0.0, 0.095), (hair_x + 0.036, 0.006, 0.165)], [0.007, 0.0045, 0.0035, 0.0018]),
        ([(0.055, 0.035, -0.028), (0.062, 0.035, 0.055), (0.078, 0.035, 0.155)], [0.006, 0.0038, 0.0016]),
    ], hair_mat, segs=12)

    create_multi_tubes("Skin_Hair_Follicle", [
        ([(hair_x - 0.014, -0.01, -0.036), (hair_x - 0.005, -0.006, 0.025), (hair_x + 0.010, -0.002, 0.072)], [0.012, 0.009, 0.007]),
        ([(0.054, 0.035, -0.032), (0.058, 0.035, 0.035), (0.066, 0.035, 0.070)], [0.011, 0.008, 0.006]),
    ], foll_mat, segs=12)

    create_clusters("Skin_SebaceousGland", [
        (hair_x + 0.014, -0.005, 0.036), (hair_x + 0.024, -0.012, 0.032), (hair_x + 0.018, 0.006, 0.028),
    ], 0.011, seb_mat)

    create_multi_tubes("Skin_ArrectorPili", [
        ([(hair_x - 0.002, -0.006, 0.002), (hair_x + 0.035, -0.004, 0.032), (hair_x + 0.058, -0.002, 0.054)], [0.0045, 0.006, 0.004]),
    ], arrector_mat, segs=10)

    # 5. Eccrine & Apocrine Sweat Glands
    ecc_pts = [
        (0.035, -0.045, -0.025), (0.048, -0.035, -0.018), (0.032, -0.028, -0.010),
        (0.046, -0.042, -0.002), (0.038, -0.038, 0.025), (0.038, -0.038, 0.096),
    ]
    create_multi_tubes("Skin_EccrineSweatGland", [(ecc_pts, 0.0042)], sweat_mat, segs=10)

    apo_pts = [
        (hair_x - 0.035, 0.025, -0.038), (hair_x - 0.022, 0.015, -0.025),
        (hair_x - 0.032, 0.008, -0.010), (hair_x - 0.008, -0.004, 0.032),
    ]
    create_multi_tubes("Skin_ApocrineSweatGland", [(apo_pts, 0.0052)], apocrine_mat, segs=10)

    # 6. Vascular Plexuses (Arteries, Veins & Dermal Capillary Loops)
    create_multi_tubes("Skin_Vessels_Arteries", [
        ([(-0.135, -0.06, -0.052), (0.0, -0.055, -0.050), (0.135, -0.05, -0.052)], [0.0055, 0.0055, 0.0055]),
        ([(-0.08, -0.055, -0.050), (-0.08, -0.04, 0.045), (-0.06, -0.04, 0.052)], [0.0026, 0.0020, 0.0018]),
        ([(0.08, -0.052, -0.050), (0.08, -0.04, 0.045), (0.10, -0.04, 0.052)], [0.0026, 0.0020, 0.0018]),
    ], art_mat, segs=10)

    create_multi_tubes("Skin_Vessels_Veins", [
        ([(-0.135, -0.068, -0.060), (0.0, -0.064, -0.058), (0.135, -0.060, -0.060)], [0.0062, 0.0062, 0.0062]),
        ([(-0.06, -0.04, 0.052), (-0.055, -0.058, -0.058)], [0.0020, 0.0028]),
        ([(0.10, -0.04, 0.052), (0.105, -0.058, -0.058)], [0.0020, 0.0028]),
    ], vein_mat, segs=10)

    # 7. Sensory Nerve Endings & Corpuscles
    create_multi_tubes("Skin_Nerves_FreeEndings", [
        ([(-0.12, 0.04, -0.065), (-0.09, 0.02, -0.020), (-0.095, 0.01, 0.042), (-0.092, 0.01, 0.065)], [0.0032, 0.0025, 0.0018, 0.0012]),
        ([(0.01, 0.04, -0.065), (0.015, 0.02, -0.015), (0.012, 0.01, 0.052)], [0.0030, 0.0022, 0.0014]),
    ], nerve_mat, segs=8)
    create_clusters("Skin_MeissnerCorpuscle", [(-0.095, -0.025, 0.048), (0.012, -0.020, 0.048)], 0.0065, nerve_mat)
    create_clusters("Skin_PacinianCorpuscle", [(-0.105, -0.045, -0.032), (0.095, -0.045, -0.035)], 0.013, nerve_mat)
    create_clusters("Skin_MerkelCells", [(-0.020, -0.045, 0.058), (0.045, -0.045, 0.058)], 0.0045, nerve_mat)
    create_clusters("Skin_RuffiniEndings", [(0.085, 0.015, -0.005), (-0.085, 0.025, -0.008)], 0.008, nerve_mat)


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
    lobj.location = (0.6, -0.9, 0.9)
    scene.render.filepath = os.path.join(RENDERS_DIR, name)
    bpy.ops.render.render(write_still=True)


def export_glb(filepath):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=filepath, export_format="GLB", use_selection=False, export_apply=True, export_materials="EXPORT")


def main():
    build_skin_cross_section()
    for base in [os.path.join(ASSETS_DIR, "models", "organs"), os.path.join(PUBLIC_MODELS_DIR, "organs")]:
        export_glb(os.path.join(base, "skin_cross_section.glb"))
    render_preview("skin_cross_section.png", (0.28, -0.42, 0.14), (0.0, 0.0, 0.01))
    print("9-BOSQICH BLENDER BUILD COMPLETE")


if __name__ == "__main__":
    main()

