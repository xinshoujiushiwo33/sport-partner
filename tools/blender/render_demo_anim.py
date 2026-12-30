#!/usr/bin/env python3
"""NPR sport-partner demo characters → smooth RGBA frame sequences."""
from __future__ import annotations

import math
import os
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Vector

OUT_ROOT = Path(os.environ.get(
    "SPORT_PARTNER_ANIM_OUT",
    "/workspace/sport-partner/public/characters/anim",
))
FRAME_COUNT = int(os.environ.get("SPORT_PARTNER_FRAMES", "24"))
RES = (432, 576)
ONLY = os.environ.get("SPORT_PARTNER_ONLY", "")

COLORS = {
    "skin": (0.93, 0.82, 0.74, 1.0),
    "hair": (0.05, 0.05, 0.06, 1.0),
    "shirt": (0.28, 0.30, 0.32, 1.0),
    "shorts_f": (0.22, 0.23, 0.25, 1.0),
    "shorts_m": (0.08, 0.08, 0.09, 1.0),
    "leggings_f": (0.06, 0.06, 0.07, 1.0),
    "leggings_m": (0.35, 0.36, 0.38, 1.0),
    "shoe": (0.95, 0.95, 0.96, 1.0),
    "shoe_accent": (0.72, 0.72, 0.74, 1.0),
    "glasses": (0.18, 0.18, 0.2, 1.0),
    "smile": (0.55, 0.25, 0.28, 1.0),
    "eye": (0.08, 0.08, 0.09, 1.0),
}


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.cameras, bpy.data.lights, bpy.data.worlds):
        for item in list(coll):
            coll.remove(item)


def emission_mat(name, rgba):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = rgba
    em.inputs["Strength"].default_value = 1.0
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat


def mesh(name, kind, loc, scale, mat, rot=(0, 0, 0)):
    if kind == "sphere":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=10, location=(0, 0, 0))
    elif kind == "cyl":
        bpy.ops.mesh.primitive_cylinder_add(vertices=14, location=(0, 0, 0))
    elif kind == "cube":
        bpy.ops.mesh.primitive_cube_add(location=(0, 0, 0))
    elif kind == "torus":
        bpy.ops.mesh.primitive_torus_add(location=(0, 0, 0), major_radius=0.075, minor_radius=0.007)
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_euler = Euler(rot)
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    obj.location = loc
    obj.data.materials.append(mat)
    return obj


def look_at_z(obj, start: Vector, end: Vector, radius: float):
    """Place a Z-aligned cylinder from start to end (center at midpoint)."""
    mid = (start + end) * 0.5
    direction = end - start
    length = direction.length
    if length < 1e-6:
        obj.location = mid
        return
    obj.location = mid
    # Default cylinder is along Z; rotate so local +Z matches direction
    quat = direction.normalized().to_track_quat("Z", "Y")
    obj.rotation_euler = quat.to_euler()
    # Original applied scale assumed radius on X/Y and half-height 1 on Z before apply —
    # we recreate scale via dimensions
    obj.scale = (1, 1, 1)
    # Adjust mesh by setting dimensions
    obj.dimensions = Vector((radius * 2, radius * 2, length))


def build(gender: str):
    clear_scene()
    mats = {k: emission_mat(f"{gender}_{k}", v) for k, v in COLORS.items()}
    shorts_c = mats["shorts_f"] if gender == "female" else mats["shorts_m"]
    legs_c = mats["leggings_f"] if gender == "female" else mats["leggings_m"]
    w = 0.9 if gender == "female" else 1.0

    # Rigid body parts we move as wholes
    parts = {}
    parts["pelvis"] = mesh("pelvis", "cube", (0, 0, 1.0), (0.2 * w, 0.12, 0.1), shorts_c)
    parts["torso"] = mesh("torso", "cube", (0, 0, 1.32), (0.22 * w, 0.12, 0.28), mats["shirt"])
    parts["neck"] = mesh("neck", "cyl", (0, 0, 1.62), (0.045, 0.045, 0.04), mats["skin"])
    parts["head"] = mesh("head", "sphere", (0, 0, 1.82), (0.125, 0.135, 0.145), mats["skin"])

    if gender == "female":
        parts["hair"] = mesh("hair", "sphere", (0, 0.02, 1.86), (0.135, 0.145, 0.125), mats["hair"])
        parts["bangs"] = mesh("bangs", "cube", (0, -0.115, 1.90), (0.11, 0.025, 0.045), mats["hair"])
        parts["hair_l"] = mesh("hair_l", "cube", (-0.105, 0.02, 1.70), (0.045, 0.07, 0.15), mats["hair"])
        parts["hair_r"] = mesh("hair_r", "cube", (0.105, 0.02, 1.70), (0.045, 0.07, 0.15), mats["hair"])
        parts["gl_l"] = mesh("gl_l", "torus", (-0.042, -0.125, 1.83), (1, 1, 1), mats["glasses"], rot=(math.pi / 2, 0, 0))
        parts["gl_r"] = mesh("gl_r", "torus", (0.042, -0.125, 1.83), (1, 1, 1), mats["glasses"], rot=(math.pi / 2, 0, 0))
        parts["bridge"] = mesh("bridge", "cyl", (0, -0.125, 1.83), (0.005, 0.005, 0.022), mats["glasses"], rot=(0, math.pi / 2, 0))
    else:
        parts["hair"] = mesh("hair", "sphere", (0, 0.02, 1.88), (0.13, 0.14, 0.085), mats["hair"])
        parts["bangs"] = mesh("bangs", "cube", (0.015, -0.115, 1.91), (0.09, 0.025, 0.035), mats["hair"])

    parts["eye_l"] = mesh("eye_l", "sphere", (-0.04, -0.118, 1.84), (0.016, 0.01, 0.012), mats["eye"])
    parts["eye_r"] = mesh("eye_r", "sphere", (0.04, -0.118, 1.84), (0.016, 0.01, 0.012), mats["eye"])
    parts["smile"] = mesh("smile", "cube", (0, -0.122, 1.745), (0.035, 0.007, 0.007), mats["smile"])

    # Limb cylinders — repositioned every frame
    for side in ("l", "r"):
        parts[f"uarm_{side}"] = mesh(f"uarm_{side}", "cyl", (0, 0, 0), (0.04, 0.04, 0.15), mats["shirt"])
        parts[f"farm_{side}"] = mesh(f"farm_{side}", "cyl", (0, 0, 0), (0.035, 0.035, 0.13), mats["skin"])
        parts[f"hand_{side}"] = mesh(f"hand_{side}", "sphere", (0, 0, 0), (0.038, 0.028, 0.045), mats["skin"])
        parts[f"thigh_{side}"] = mesh(f"thigh_{side}", "cyl", (0, 0, 0), (0.065, 0.065, 0.2), legs_c)
        parts[f"short_{side}"] = mesh(f"short_{side}", "cyl", (0, 0, 0), (0.075, 0.075, 0.1), shorts_c)
        parts[f"shin_{side}"] = mesh(f"shin_{side}", "cyl", (0, 0, 0), (0.05, 0.05, 0.2), legs_c)
        parts[f"foot_{side}"] = mesh(f"foot_{side}", "cube", (0, 0, 0), (0.055, 0.1, 0.035), mats["shoe"])
        parts[f"sole_{side}"] = mesh(f"sole_{side}", "cube", (0, 0, 0), (0.06, 0.11, 0.012), mats["shoe_accent"])

    return parts, w, gender


def two_bone(hip: Vector, ankle: Vector, thigh_len: float, shin_len: float, knee_out: Vector):
    """Simple 2-bone IK. knee_out hints the bend plane (prefer forward -Y)."""
    hip_to_ankle = ankle - hip
    dist = min(hip_to_ankle.length, thigh_len + shin_len - 0.001)
    dist = max(dist, abs(thigh_len - shin_len) + 0.001)
    # law of cosines
    cos_a = (thigh_len ** 2 + dist ** 2 - shin_len ** 2) / (2 * thigh_len * dist)
    cos_a = max(-1.0, min(1.0, cos_a))
    ang = math.acos(cos_a)
    axis = hip_to_ankle.normalized().cross(knee_out)
    if axis.length < 1e-5:
        axis = Vector((1, 0, 0))
    axis.normalize()
    rot = Matrix.Rotation(ang, 4, axis)
    knee = hip + (rot @ (hip_to_ankle.normalized() * thigh_len))
    return knee


def apply_pose(parts, gender: str, w: float, exercise: str, amount: float, view: str):
    a = max(0.0, min(1.0, amount))
    # Fixed ankles
    ankle_l = Vector((-0.11 * w, 0.0, 0.08))
    ankle_r = Vector((0.11 * w, 0.0, 0.08))
    thigh_len, shin_len = 0.42, 0.42

    if exercise == "squat":
        # Hips drop and move back (-Y), torso leans forward
        hip_z = 1.0 - a * 0.42
        hip_y = -a * 0.28
        hip_l = Vector((-0.11 * w, hip_y, hip_z))
        hip_r = Vector((0.11 * w, hip_y, hip_z))
        knee_hint = Vector((0, -1, 0))
        knee_l = two_bone(hip_l, ankle_l, thigh_len, shin_len, knee_hint)
        knee_r = two_bone(hip_r, ankle_r, thigh_len, shin_len, knee_hint)
        # Push knees slightly forward for readable squat
        knee_l.y = min(knee_l.y, hip_y + 0.08 + a * 0.18)
        knee_r.y = min(knee_r.y, hip_y + 0.08 + a * 0.18)
        # Recompute roughly: keep ankle fixed, move knee forward, place hip
        knee_l = Vector((-0.12 * w, 0.05 + a * 0.22, 0.48 - a * 0.06))
        knee_r = Vector((0.12 * w, 0.05 + a * 0.22, 0.48 - a * 0.06))
        hip_l = Vector((-0.11 * w, -a * 0.30, 1.0 - a * 0.45))
        hip_r = Vector((0.11 * w, -a * 0.30, 1.0 - a * 0.45))

        shoulder_z = 1.50 - a * 0.40
        shoulder_y = -a * 0.22
        sh_l = Vector((-0.26 * w, shoulder_y, shoulder_z))
        sh_r = Vector((0.26 * w, shoulder_y, shoulder_z))
        # Arms hang toward knees
        el_l = Vector((-0.28 * w, shoulder_y - 0.05, shoulder_z - 0.28))
        el_r = Vector((0.28 * w, shoulder_y - 0.05, shoulder_z - 0.28))
        wr_l = Vector((-0.26 * w, shoulder_y - 0.02, shoulder_z - 0.52))
        wr_r = Vector((0.26 * w, shoulder_y - 0.02, shoulder_z - 0.52))

        pelvis_c = (hip_l + hip_r) * 0.5
        parts["pelvis"].location = pelvis_c
        parts["torso"].location = Vector((0, shoulder_y * 0.85, shoulder_z - 0.18))
        parts["torso"].rotation_euler = Euler((a * 0.55, 0, 0))
        parts["pelvis"].rotation_euler = Euler((a * 0.25, 0, 0))
        head_c = Vector((0, shoulder_y * 0.7 - a * 0.04, shoulder_z + 0.34))
        parts["neck"].location = Vector((0, head_c.y + 0.02, head_c.z - 0.18))
        parts["head"].location = head_c
        parts["head"].rotation_euler = Euler((-a * 0.08, 0, 0))
    else:
        # Overhead press: legs planted, arms raise
        hip_l = Vector((-0.11 * w, 0.0, 1.0))
        hip_r = Vector((0.11 * w, 0.0, 1.0))
        knee_l = Vector((-0.11 * w, 0.02, 0.52))
        knee_r = Vector((0.11 * w, 0.02, 0.52))
        sh_l = Vector((-0.26 * w, 0.0, 1.50))
        sh_r = Vector((0.26 * w, 0.0, 1.50))
        # rack → press
        # elbows start out/down, end near head height inward
        # Keep arms in front of the torso so side orthographic views show the raise.
        el_l = Vector((-0.36 * w + a * 0.12 * w, -0.18 - a * 0.05, 1.22 + a * 0.50))
        el_r = Vector((0.36 * w - a * 0.12 * w, -0.18 - a * 0.05, 1.22 + a * 0.50))
        wr_l = Vector((-0.12 * w + a * 0.02 * w, -0.16 - a * 0.04, 1.42 + a * 0.70))
        wr_r = Vector((0.12 * w - a * 0.02 * w, -0.16 - a * 0.04, 1.42 + a * 0.70))
        parts["pelvis"].location = Vector((0, 0, 1.0))
        parts["pelvis"].rotation_euler = Euler((0, 0, 0))
        parts["torso"].location = Vector((0, -a * 0.03, 1.32))
        parts["torso"].rotation_euler = Euler((-a * 0.06, 0, 0))
        head_c = Vector((0, -a * 0.02, 1.82))
        parts["neck"].location = Vector((0, 0, 1.62))
        parts["head"].location = head_c
        parts["head"].rotation_euler = Euler((0, 0, 0))

    # Face / hair follow head
    hc = parts["head"].location
    follow = {
        "hair": Vector((0, 0.02, 0.04)),
        "bangs": Vector((0.0 if gender == "female" else 0.015, -0.115, 0.08 if gender == "female" else 0.09)),
        "hair_l": Vector((-0.105, 0.02, -0.12)),
        "hair_r": Vector((0.105, 0.02, -0.12)),
        "eye_l": Vector((-0.04, -0.118, 0.02)),
        "eye_r": Vector((0.04, -0.118, 0.02)),
        "smile": Vector((0, -0.122, -0.075)),
        "gl_l": Vector((-0.042, -0.125, 0.01)),
        "gl_r": Vector((0.042, -0.125, 0.01)),
        "bridge": Vector((0, -0.125, 0.01)),
    }
    for name, off in follow.items():
        if name in parts:
            parts[name].location = hc + off
            parts[name].rotation_euler = parts["head"].rotation_euler.copy() if name not in ("gl_l", "gl_r", "bridge") else parts[name].rotation_euler

    # Legs
    for side, hip, knee, ankle in (
        ("l", hip_l, knee_l, ankle_l),
        ("r", hip_r, knee_r, ankle_r),
    ):
        look_at_z(parts[f"thigh_{side}"], hip, knee, 0.065)
        look_at_z(parts[f"short_{side}"], hip, hip.lerp(knee, 0.45), 0.078)
        look_at_z(parts[f"shin_{side}"], knee, ankle, 0.05)
        foot = parts[f"foot_{side}"]
        sole = parts[f"sole_{side}"]
        foot.location = ankle + Vector((0, -0.05, -0.02))
        foot.rotation_euler = Euler((0, 0, 0))
        sole.location = ankle + Vector((0, -0.05, -0.045))
        sole.rotation_euler = Euler((0, 0, 0))

    # Arms
    for side, sh, el, wr in (
        ("l", sh_l, el_l, wr_l),
        ("r", sh_r, el_r, wr_r),
    ):
        look_at_z(parts[f"uarm_{side}"], sh, el, 0.042)
        look_at_z(parts[f"farm_{side}"], el, wr, 0.035)
        parts[f"hand_{side}"].location = wr


def setup_camera(view: str):
    if view == "front":
        bpy.ops.object.camera_add(location=(0, -3.4, 1.05))
        cam = bpy.context.active_object
        cam.rotation_euler = Euler((math.pi / 2, 0, 0))
    else:
        bpy.ops.object.camera_add(location=(3.4, -0.12, 1.05))
        cam = bpy.context.active_object
        cam.rotation_euler = Euler((math.pi / 2, 0, math.pi / 2))
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 2.4
    bpy.context.scene.camera = cam


def setup_render(out_path: Path):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 4
    scene.cycles.use_denoising = False
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "NONE"
    except Exception:
        pass
    scene.cycles.device = "CPU"
    scene.render.resolution_x, scene.render.resolution_y = RES
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = str(out_path)
    scene.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.0


def render_one(gender, view, exercise):
    key = f"{gender}-{view}-{exercise}"
    if ONLY and ONLY != key:
        print("SKIP", key, flush=True)
        return
    out_dir = OUT_ROOT / key
    out_dir.mkdir(parents=True, exist_ok=True)
    parts, w, g = build(gender)
    setup_camera(view)
    for i in range(FRAME_COUNT):
        amount = i / (FRAME_COUNT - 1)
        apply_pose(parts, g, w, exercise, amount, view)
        path = out_dir / f"{i:02d}.png"
        setup_render(path)
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED {key} {i:02d} a={amount:.3f}", flush=True)
    print("DONE", key, flush=True)


def main():
    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    for gender in ("female", "male"):
        for view in ("front", "side"):
            for exercise in ("squat", "press"):
                render_one(gender, view, exercise)
    print("ALL_DONE", flush=True)


if __name__ == "__main__":
    main()
