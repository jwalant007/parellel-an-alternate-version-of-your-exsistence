"""
PARALLEL — Blender 4.x Automated PBR Asset Builder & Exporter
Usage (on a workstation with Blender 4.x installed):
    blender --background --python blender-pipeline/build_assets.py -- --out public/models --fbx-out ue5-blueprint/Content/Imports

Creates clean-topology starter assets with Principled BSDF PBR materials:
  - football_match.glb / .fbx
  - cafe_chair.glb / .fbx
  - glass_vase.glb / .fbx
  - hardcover_book.glb / .fbx

Scale convention: 1 Blender unit = 1.0 meter (Three.js 1m, UE5 FBX 100cm).
"""

import os
import sys
import math

try:
    import bpy  # type: ignore
except ImportError:
    bpy = None


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    out_glb = "public/models"
    out_fbx = "ue5-blueprint/Content/Imports"
    i = 0
    while i < len(argv):
        if argv[i] == "--out" and i + 1 < len(argv):
            out_glb = argv[i + 1]
            i += 2
        elif argv[i] == "--fbx-out" and i + 1 < len(argv):
            out_fbx = argv[i + 1]
            i += 2
        else:
            i += 1
    return out_glb, out_fbx


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_material(name, base_color, roughness=0.5, metallic=0.0, transmission=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if "Transmission Weight" in bsdf.inputs:
            bsdf.inputs["Transmission Weight"].default_value = transmission
    return mat


def auto_uv_and_export(obj, asset_name, out_glb, out_fbx):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    # Smart UV unwrap for clean PBR baking
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")

    os.makedirs(out_glb, exist_ok=True)
    os.makedirs(out_fbx, exist_ok=True)

    glb_path = os.path.join(out_glb, f"{asset_name}.glb")
    fbx_path = os.path.join(out_fbx, f"{asset_name}.fbx")

    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        use_selection=True,
        export_format="GLB",
        export_apply=True,
    )
    bpy.ops.export_scene.fbx(
        filepath=fbx_path,
        use_selection=True,
        apply_unit_scale=True,
        global_scale=1.0,
        axis_forward="-Z",
        axis_up="Y",
        mesh_smooth_type="FACE",
    )
    print(f"[PARALLEL] Exported {glb_path} and {fbx_path}")


def build_football(out_glb, out_fbx):
    clear_scene()
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.11, location=(0, 0.11, 0))
    ball = bpy.context.active_object
    ball.name = "SM_Football_Match"
    ball.data.materials.append(make_pbr_material("M_Football_Leather", (0.94, 0.94, 0.94), roughness=0.42))
    auto_uv_and_export(ball, "football_match", out_glb, out_fbx)


def build_glass_vase(out_glb, out_fbx):
    clear_scene()
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.12, depth=0.38, location=(0, 0.19, 0))
    vase = bpy.context.active_object
    vase.name = "SM_Glass_Vase"
    vase.data.materials.append(
        make_pbr_material("M_Clear_Glass", (0.72, 0.88, 0.98), roughness=0.06, metallic=0.0, transmission=0.92)
    )
    auto_uv_and_export(vase, "glass_vase", out_glb, out_fbx)


def build_hardcover_book(out_glb, out_fbx):
    clear_scene()
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.025, 0))
    book = bpy.context.active_object
    book.name = "SM_Hardcover_Book"
    book.scale = (0.18, 0.045, 0.25)
    book.data.materials.append(make_pbr_material("M_Book_Cloth", (0.12, 0.23, 0.54), roughness=0.82))
    auto_uv_and_export(book, "hardcover_book", out_glb, out_fbx)


def build_chair(out_glb, out_fbx):
    clear_scene()
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.45, 0))
    seat = bpy.context.active_object
    seat.name = "SM_Cafe_Chair"
    seat.scale = (0.46, 0.05, 0.46)
    seat.data.materials.append(make_pbr_material("M_Oak_Wood", (0.46, 0.28, 0.14), roughness=0.62))
    auto_uv_and_export(seat, "cafe_chair", out_glb, out_fbx)


def main():
    if bpy is None:
        print("This script must be executed inside Blender 4.x: blender --background --python blender-pipeline/build_assets.py")
        sys.exit(1)
    out_glb, out_fbx = parse_args()
    build_football(out_glb, out_fbx)
    build_glass_vase(out_glb, out_fbx)
    build_hardcover_book(out_glb, out_fbx)
    build_chair(out_glb, out_fbx)


if __name__ == "__main__":
    main()
