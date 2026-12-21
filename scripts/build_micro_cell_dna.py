import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS_DIR = os.path.join(ROOT, "assets")
OUT_ORGANS_ASSETS = os.path.join(ASSETS_DIR, "models", "organs")
OUT_ORGANS_PUBLIC = os.path.join(ROOT, "frontend", "public", "assets", "models", "organs")
RENDERS_DIR = os.path.join(ASSETS_DIR, "renders")

os.makedirs(OUT_ORGANS_ASSETS, exist_ok=True)
os.makedirs(OUT_ORGANS_PUBLIC, exist_ok=True)
os.makedirs(RENDERS_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_material(name, color, roughness=0.4, metallic=0.0, emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
    return mat


def shade_smooth_obj(obj):
    if obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def add_studio_lighting_and_camera(cam_pos, target=(0, 0, 0)):
    # Key light
    key_data = bpy.data.lights.new("KeyLight", type="AREA")
    key_data.energy = 140
    key_data.size = 4.0
    key = bpy.data.objects.new("KeyLight", key_data)
    key.location = (3.2, -3.0, 3.6)
    bpy.context.collection.objects.link(key)

    # Rim light
    rim_data = bpy.data.lights.new("RimLight", type="AREA")
    rim_data.energy = 90
    rim_data.color = (0.65, 0.88, 1.0)
    rim_data.size = 3.0
    rim = bpy.data.objects.new("RimLight", rim_data)
    rim.location = (-3.2, 2.8, 2.4)
    bpy.context.collection.objects.link(rim)

    # Fill light
    fill_data = bpy.data.lights.new("FillLight", type="AREA")
    fill_data.energy = 55
    fill_data.size = 4.5
    fill = bpy.data.objects.new("FillLight", fill_data)
    fill.location = (-2.6, -2.5, -1.2)
    bpy.context.collection.objects.link(fill)

    # Camera
    cam_data = bpy.data.cameras.new("RenderCam")
    cam = bpy.data.objects.new("RenderCam", cam_data)
    cam.location = cam_pos
    direction = Vector(target) - Vector(cam_pos)
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    # Dark studio world
    world = bpy.data.worlds.new("StudioWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.025, 0.045, 0.085, 1.0)
        bg.inputs["Strength"].default_value = 1.0


def render_preview(filename):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items] else "CYCLES"
    scene.render.resolution_x = 960
    scene.render.resolution_y = 720
    scene.render.filepath = os.path.join(RENDERS_DIR, filename)
    bpy.ops.render.render(write_still=True)


def export_glb(filename):
    # Export only mesh objects (exclude lights/camera)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            obj.select_set(True)
    for out_dir in (OUT_ORGANS_ASSETS, OUT_ORGANS_PUBLIC):
        path = os.path.join(out_dir, filename)
        bpy.ops.export_scene.gltf(
            filepath=path,
            export_format="GLB",
            use_selection=True,
            export_apply=True,
            export_materials="EXPORT",
        )
        print("Exported:", path)


def build_cutaway_sphere(name, radius, inner_radius, cut_quadrant=True, mat=None, u_seg=64, v_seg=36):
    """Creates a clean 3/4 cutaway spherical shell (no booleans needed, watertight)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    phi_start = 0.0
    phi_end = math.pi * 1.5 if cut_quadrant else math.pi * 2.0

    # Outer & inner rings for shell
    def make_surface(r, invert=False):
        verts_grid = []
        for iv in range(v_seg + 1):
            theta = (iv / v_seg) * math.pi
            sin_t = math.sin(theta)
            cos_t = math.cos(theta)
            row = []
            for iu in range(u_seg + 1):
                phi = phi_start + (iu / u_seg) * (phi_end - phi_start)
                x = r * sin_t * math.cos(phi)
                y = r * sin_t * math.sin(phi)
                z = r * cos_t
                row.append(bm.verts.new((x, y, z)))
            verts_grid.append(row)

        for iv in range(v_seg):
            for iu in range(u_seg):
                v00 = verts_grid[iv][iu]
                v10 = verts_grid[iv][iu + 1]
                v11 = verts_grid[iv + 1][iu + 1]
                v01 = verts_grid[iv + 1][iu]
                if invert:
                    bm.faces.new((v00, v01, v11, v10))
                else:
                    bm.faces.new((v00, v10, v11, v01))
        return verts_grid

    outer = make_surface(radius, invert=False)
    if inner_radius > 0.0:
        inner = make_surface(inner_radius, invert=True)
        # Cap the two cutaway meridian planes (iu=0 and iu=u_seg)
        for iv in range(v_seg):
            # Plane at phi_start
            bm.faces.new((outer[iv][0], outer[iv + 1][0], inner[iv + 1][0], inner[iv][0]))
            # Plane at phi_end
            bm.faces.new((outer[iv][-1], inner[iv][-1], inner[iv + 1][-1], outer[iv + 1][-1]))

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    shade_smooth_obj(obj)
    return obj


def build_cell_scene():
    clear_scene()

    mat_membrane = make_pbr_material("Mat_Cell_Membrane", (0.22, 0.65, 0.85), roughness=0.28)
    mat_cytoplasm = make_pbr_material("Mat_Cell_Cytoplasm", (0.14, 0.36, 0.52), roughness=0.55)
    mat_nucleus = make_pbr_material("Mat_Cell_Nucleus", (0.48, 0.25, 0.72), roughness=0.35)
    mat_nucleolus = make_pbr_material("Mat_Cell_Nucleolus", (0.85, 0.22, 0.55), roughness=0.25, emission=(0.75, 0.18, 0.45), emission_strength=0.35)
    mat_mito = make_pbr_material("Mat_Cell_Mitochondria", (0.92, 0.42, 0.16), roughness=0.35)
    mat_cristae = make_pbr_material("Mat_Cell_Cristae", (0.98, 0.74, 0.24), roughness=0.32)
    mat_er = make_pbr_material("Mat_Cell_ER", (0.24, 0.76, 0.74), roughness=0.38)
    mat_golgi = make_pbr_material("Mat_Cell_Golgi", (0.18, 0.82, 0.54), roughness=0.34)
    mat_lyso = make_pbr_material("Mat_Cell_Lysosome", (0.35, 0.88, 0.38), roughness=0.28)
    mat_centro = make_pbr_material("Mat_Cell_Centrosome", (0.95, 0.85, 0.28), roughness=0.3)
    mat_ribo = make_pbr_material("Mat_Cell_Ribosome", (0.95, 0.92, 0.65), roughness=0.4)

    # Rotate cutaway toward front-right (+X, -Y)
    cut_rot = (0.0, 0.0, -math.pi * 0.15)

    # 1. Plasma Membrane (outer shell) & Cytoplasm core
    membrane = build_cutaway_sphere("Cell_Membrane", 1.0, 0.94, cut_quadrant=True, mat=mat_membrane)
    membrane.rotation_euler = cut_rot

    cyto = build_cutaway_sphere("Cell_Cytoplasm", 0.935, 0.0, cut_quadrant=True, mat=mat_cytoplasm, u_seg=48, v_seg=28)
    cyto.rotation_euler = cut_rot
    # Flatten top slightly for organic look, keep lower hemisphere filled
    cyto.scale = (1.0, 1.0, 0.98)

    # 2. Nucleus & Nucleolus (central)
    nucleus = build_cutaway_sphere("Cell_Nucleus", 0.34, 0.29, cut_quadrant=True, mat=mat_nucleus, u_seg=48, v_seg=28)
    nucleus.location = (-0.06, 0.06, 0.04)
    nucleus.rotation_euler = cut_rot

    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=0.12, location=(-0.06, 0.06, 0.04))
    nucleolus = bpy.context.active_object
    nucleolus.name = "Cell_Nucleolus"
    nucleolus.data.materials.append(mat_nucleolus)
    shade_smooth_obj(nucleolus)

    # 3. Rough Endoplasmic Reticulum (curved folded arcs around nucleus)
    er_objs = []
    for i, (r, z_off, ang) in enumerate([(0.44, 0.02, 0.4), (0.51, -0.04, 0.55), (0.58, 0.06, 0.3)]):
        bpy.ops.mesh.primitive_torus_add(
            major_segments=36,
            minor_segments=14,
            major_radius=r,
            minor_radius=0.028,
            location=(-0.06, 0.06, z_off),
        )
        t = bpy.context.active_object
        t.name = f"Cell_ER_{i}"
        t.scale = (1.0, 0.85, 1.8)
        t.rotation_euler = (0.35 * (i - 1), 0.25, ang)
        t.data.materials.append(mat_er)
        shade_smooth_obj(t)
        er_objs.append(t)

    # Join ER pieces into single Cell_ER_Rough
    bpy.ops.object.select_all(action="DESELECT")
    for o in er_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = er_objs[0]
    bpy.ops.object.join()
    bpy.context.active_object.name = "Cell_ER_Rough"

    # 4. Mitochondria (3 bean organelles with inner cristae)
    mito_specs = [
        ("Cell_Mitochondria_1", (0.48, -0.32, 0.22), (0.3, 0.2, 0.8)),
        ("Cell_Mitochondria_2", (-0.42, -0.45, -0.25), (-0.4, 0.5, 2.1)),
        ("Cell_Mitochondria_3", (0.32, 0.44, -0.32), (0.2, -0.4, -0.7)),
    ]
    for name, loc, rot in mito_specs:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=0.11, location=loc)
        m_obj = bpy.context.active_object
        m_obj.name = name
        m_obj.scale = (1.75, 0.85, 0.72)
        m_obj.rotation_euler = rot
        m_obj.data.materials.append(mat_mito)
        shade_smooth_obj(m_obj)

        # Inner cristae ring
        bpy.ops.mesh.primitive_torus_add(major_segments=24, minor_segments=10, major_radius=0.065, minor_radius=0.014, location=loc)
        c_obj = bpy.context.active_object
        c_obj.name = f"{name}_Cristae"
        c_obj.scale = (1.6, 0.75, 0.65)
        c_obj.rotation_euler = rot
        c_obj.data.materials.append(mat_cristae)
        shade_smooth_obj(c_obj)

    # 5. Golgi Apparatus (curved stack + vesicles)
    golgi_parts = []
    for i in range(4):
        bpy.ops.mesh.primitive_torus_add(
            major_segments=28,
            minor_segments=12,
            major_radius=0.18 + i * 0.032,
            minor_radius=0.018,
            location=(0.35, -0.48, -0.18 + i * 0.045),
        )
        g = bpy.context.active_object
        g.scale = (1.1, 0.65, 0.9)
        g.rotation_euler = (0.4, -0.2, -0.6)
        g.data.materials.append(mat_golgi)
        shade_smooth_obj(g)
        golgi_parts.append(g)
    bpy.ops.object.select_all(action="DESELECT")
    for o in golgi_parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = golgi_parts[0]
    bpy.ops.object.join()
    bpy.context.active_object.name = "Cell_Golgi"

    # 6. Lysosomes (2)
    for idx, loc in enumerate([(0.56, 0.14, 0.34), (-0.52, -0.22, 0.32)], start=1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=22, ring_count=14, radius=0.075, location=loc)
        l_obj = bpy.context.active_object
        l_obj.name = f"Cell_Lysosome_{idx}"
        l_obj.data.materials.append(mat_lyso)
        shade_smooth_obj(l_obj)

    # 7. Centrosome (paired perpendicular centrioles)
    centro_parts = []
    for rot_c, off in [((0.2, 0.0, 0.0), (0, 0, 0)), ((1.57, 0.3, 0.4), (0.06, 0.04, 0.02))]:
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=16,
            radius=0.024,
            depth=0.11,
            location=(-0.34 + off[0], 0.32 + off[1], 0.28 + off[2]),
            rotation=rot_c,
        )
        c = bpy.context.active_object
        c.data.materials.append(mat_centro)
        shade_smooth_obj(c)
        centro_parts.append(c)
    bpy.ops.object.select_all(action="DESELECT")
    for o in centro_parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = centro_parts[0]
    bpy.ops.object.join()
    bpy.context.active_object.name = "Cell_Centrosome"

    # 8. Free Ribosomes
    ribo_parts = []
    ribo_coords = [
        (0.25, -0.58, 0.12), (0.18, -0.52, 0.25), (-0.18, -0.56, 0.18),
        (-0.28, -0.48, -0.08), (0.52, -0.15, -0.22), (0.12, 0.54, 0.22),
        (-0.48, 0.12, -0.35), (0.42, 0.32, 0.15),
    ]
    for loc in ribo_coords:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.022, location=loc)
        r = bpy.context.active_object
        r.data.materials.append(mat_ribo)
        shade_smooth_obj(r)
        ribo_parts.append(r)
    bpy.ops.object.select_all(action="DESELECT")
    for o in ribo_parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = ribo_parts[0]
    bpy.ops.object.join()
    bpy.context.active_object.name = "Cell_Ribosomes"

    add_studio_lighting_and_camera(cam_pos=(2.35, -2.15, 1.35), target=(0, 0, 0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ASSETS_DIR, "cell.blend"))
    export_glb("cell.glb")
    render_preview("cell_cutaway.png")


def build_tube_along_points(name, points, radius, mat, segments=14):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for i, pt in enumerate(points):
        p = Vector(pt)
        if i == 0:
            tangent = (Vector(points[1]) - p).normalized()
        elif i == len(points) - 1:
            tangent = (p - Vector(points[-2])).normalized()
        else:
            tangent = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()
        up = Vector((0, 0, 1)) if abs(tangent.z) < 0.9 else Vector((1, 0, 0))
        binorm = tangent.cross(up).normalized()
        norm = binorm.cross(tangent).normalized()

        ring = []
        for s in range(segments):
            ang = (s / segments) * 2.0 * math.pi
            v_pos = p + (binorm * math.cos(ang) + norm * math.sin(ang)) * radius
            ring.append(bm.verts.new(v_pos))
        rings.append(ring)

    for i in range(len(rings) - 1):
        for s in range(segments):
            s_next = (s + 1) % segments
            bm.faces.new((rings[i][s], rings[i][s_next], rings[i + 1][s_next], rings[i + 1][s]))

    # Cap ends
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    shade_smooth_obj(obj)
    return obj


def build_dna_scene():
    clear_scene()

    mat_strand_a = make_pbr_material("Mat_DNA_StrandA", (0.12, 0.62, 0.95), roughness=0.25)
    mat_strand_b = make_pbr_material("Mat_DNA_StrandB", (0.42, 0.32, 0.92), roughness=0.25)
    mat_adenine = make_pbr_material("Mat_DNA_Adenine", (0.94, 0.32, 0.28), roughness=0.32)
    mat_thymine = make_pbr_material("Mat_DNA_Thymine", (0.96, 0.72, 0.18), roughness=0.32)
    mat_guanine = make_pbr_material("Mat_DNA_Guanine", (0.18, 0.82, 0.48), roughness=0.32)
    mat_cytosine = make_pbr_material("Mat_DNA_Cytosine", (0.20, 0.78, 0.92), roughness=0.32)
    mat_hbond = make_pbr_material("Mat_DNA_HBond", (0.85, 0.94, 1.0), roughness=0.2, emission=(0.6, 0.85, 1.0), emission_strength=0.45)

    helix_radius = 0.42
    height = 2.4
    turns = 1.45
    steps = 96

    pts_a = []
    pts_b = []
    for i in range(steps + 1):
        t = i / steps
        ang = t * turns * 2.0 * math.pi
        z = (t - 0.5) * height
        pts_a.append((helix_radius * math.cos(ang), helix_radius * math.sin(ang), z))
        pts_b.append((helix_radius * math.cos(ang + math.pi), helix_radius * math.sin(ang + math.pi), z))

    build_tube_along_points("DNA_Backbone_StrandA", pts_a, 0.042, mat_strand_a, segments=14)
    build_tube_along_points("DNA_Backbone_StrandB", pts_b, 0.042, mat_strand_b, segments=14)

    # 16 base pairs with complementary pairing (A-T, G-C)
    pair_types = ["AT", "GC", "TA", "CG", "AT", "CG", "GC", "TA", "CG", "AT", "GC", "TA", "AT", "GC", "CG", "TA"]
    base_groups = {"A": [], "T": [], "G": [], "C": []}
    hbonds = []

    for idx, pair in enumerate(pair_types):
        t = (idx + 0.5) / len(pair_types)
        ang = t * turns * 2.0 * math.pi
        z = (t - 0.5) * height
        pa = Vector((helix_radius * math.cos(ang), helix_radius * math.sin(ang), z))
        pb = Vector((helix_radius * math.cos(ang + math.pi), helix_radius * math.sin(ang + math.pi), z))
        mid = (pa + pb) * 0.5
        axis = (pb - pa).normalized()
        rot_quat = Vector((0, 0, 1)).rotation_difference(axis)

        half_len = (pb - pa).length * 0.42
        pos_left = pa.lerp(mid, 0.48)
        pos_right = pb.lerp(mid, 0.48)

        left_code, right_code = pair[0], pair[1]
        mat_map = {"A": mat_adenine, "T": mat_thymine, "G": mat_guanine, "C": mat_cytosine}

        for pos, code in ((pos_left, left_code), (pos_right, right_code)):
            bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.028, depth=half_len, location=pos)
            rung = bpy.context.active_object
            rung.rotation_euler = rot_quat.to_euler()
            rung.data.materials.append(mat_map[code])
            shade_smooth_obj(rung)
            base_groups[code].append(rung)

        # Hydrogen bond connector in center
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.013, depth=0.09, location=mid)
        hb = bpy.context.active_object
        hb.rotation_euler = rot_quat.to_euler()
        hb.data.materials.append(mat_hbond)
        shade_smooth_obj(hb)
        hbonds.append(hb)

    name_map = {
        "A": "DNA_Base_Adenine",
        "T": "DNA_Base_Thymine",
        "G": "DNA_Base_Guanine",
        "C": "DNA_Base_Cytosine",
    }
    for code, objs in base_groups.items():
        if not objs:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        bpy.context.active_object.name = name_map[code]

    bpy.ops.object.select_all(action="DESELECT")
    for o in hbonds:
        o.select_set(True)
    bpy.context.view_layer.objects.active = hbonds[0]
    bpy.ops.object.join()
    bpy.context.active_object.name = "DNA_Hydrogen_Bonds"

    add_studio_lighting_and_camera(cam_pos=(2.3, -2.3, 0.55), target=(0, 0, 0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ASSETS_DIR, "dna.blend"))
    export_glb("dna.glb")
    render_preview("dna_helix.png")


if __name__ == "__main__":
    build_cell_scene()
    build_dna_scene()

