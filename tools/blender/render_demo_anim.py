#!/usr/bin/env python3
"""Single-illustration in-betweens for sport-partner demo.

Exact keyframes copy approved pose PNGs.
Between keys, warp ONE source illustration toward the next pose using a fixed
anatomical handle topology (no nearest-neighbor rematch, no mid-segment switch
to the destination drawing). That avoids double-exposure from mixing two arts.
"""
from __future__ import annotations

import os
import shutil
from pathlib import Path

import bpy
import numpy as np

POSE_ROOT = Path(os.environ.get(
    "SPORT_PARTNER_POSES",
    "/workspace/sport-partner/public/characters/poses",
))
OUT_ROOT = Path(os.environ.get(
    "SPORT_PARTNER_ANIM_OUT",
    "/workspace/sport-partner/public/characters/anim",
))
FRAME_COUNT = int(os.environ.get("SPORT_PARTNER_FRAMES", "24"))
ONLY = os.environ.get("SPORT_PARTNER_ONLY", "")
# Max mean handle travel (px) before falling back to whole-sprite rigid motion
MAX_ARTICULATED = float(os.environ.get("SPORT_PARTNER_MAX_ARTIC", "40"))
MAX_HANDLE = float(os.environ.get("SPORT_PARTNER_MAX_HANDLE", "45"))

SQUAT_KEYS = ["stand", "squat25", "squat50", "squat75", "squat"]
PRESS_KEYS = ["rack", "press25", "press50", "press75", "press"]


def load_rgba(path: Path) -> np.ndarray:
    img = bpy.data.images.load(str(path), check_existing=False)
    w, h = img.size
    pixels = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1].copy()
    rgba = (np.clip(pixels, 0, 1) * 255).astype(np.uint8)
    bpy.data.images.remove(img)
    return rgba


def opaque_mask(rgba, thr=24):
    return rgba[:, :, 3] >= thr


def content_bbox(mask):
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return None
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def band_center(mask, minx, maxx, y0, y1):
    y0 = int(max(0, y0)); y1 = int(min(mask.shape[0] - 1, y1))
    if y1 <= y0:
        return None
    band = mask[y0:y1 + 1, minx:maxx + 1]
    if not band.any():
        return None
    ys, xs = np.where(band)
    return np.array([xs.mean() + minx, ys.mean() + y0], dtype=np.float64)


def band_side_center(mask, minx, maxx, y0, y1, side: str):
    """Centroid of left or right half of a horizontal band."""
    y0 = int(max(0, y0)); y1 = int(min(mask.shape[0] - 1, y1))
    mid = int(0.5 * (minx + maxx))
    if side == "l":
        x0, x1 = minx, mid + 2
    else:
        x0, x1 = mid - 2, maxx
    band = mask[y0:y1 + 1, x0:x1 + 1]
    if not band.any():
        return None
    ys, xs = np.where(band)
    return np.array([xs.mean() + x0, ys.mean() + y0], dtype=np.float64)


def anatomical_handles(rgba, view: str) -> np.ndarray:
    """Fixed-topology handles. Same index always means the same body landmark."""
    mask = opaque_mask(rgba)
    bbox = content_bbox(mask)
    if bbox is None:
        return np.zeros((0, 2), dtype=np.float64)
    minx, miny, maxx, maxy = bbox
    H = max(1, maxy - miny)
    W = max(1, maxx - minx)

    def yc(t0, t1):
        return band_center(mask, minx, maxx, miny + t0 * H, miny + t1 * H)

    def ys(t0, t1, side):
        return band_side_center(mask, minx, maxx, miny + t0 * H, miny + t1 * H, side)

    # Order is the topology identity across poses.
    names = []
    pts = []

    def add(name, p):
        if p is None:
            # placeholder: bbox-relative fallback so topology length stays fixed
            if name.startswith("head"):
                p = np.array([minx + 0.5 * W, miny + 0.08 * H])
            elif "foot" in name:
                sx = -0.18 if name.endswith("_l") else 0.18
                if view == "side":
                    sx = 0.05
                p = np.array([minx + (0.5 + sx) * W, miny + 0.95 * H])
            elif "hand" in name:
                sx = -0.28 if name.endswith("_l") else 0.28
                if view == "side":
                    sx = 0.2
                p = np.array([minx + (0.5 + sx) * W, miny + 0.42 * H])
            else:
                p = np.array([minx + 0.5 * W, miny + 0.5 * H])
        names.append(name)
        pts.append(p)

    add("head", yc(0.00, 0.14))
    add("neck", yc(0.14, 0.22))
    add("chest", yc(0.22, 0.36))
    add("pelvis", yc(0.44, 0.56))
    if view == "front":
        add("shoulder_l", ys(0.20, 0.32, "l"))
        add("shoulder_r", ys(0.20, 0.32, "r"))
        add("hand_l", ys(0.34, 0.52, "l"))
        add("hand_r", ys(0.34, 0.52, "r"))
        add("hip_l", ys(0.48, 0.58, "l"))
        add("hip_r", ys(0.48, 0.58, "r"))
        add("knee_l", ys(0.64, 0.76, "l"))
        add("knee_r", ys(0.64, 0.76, "r"))
        add("foot_l", ys(0.88, 1.00, "l"))
        add("foot_r", ys(0.88, 1.00, "r"))
    else:
        # Side: single visible limbs
        add("shoulder_l", ys(0.20, 0.32, "r"))  # near side often on content edge
        add("hand_l", ys(0.30, 0.55, "r"))
        add("hip_l", ys(0.48, 0.58, "r"))
        add("knee_l", ys(0.64, 0.76, "r"))
        add("foot_l", ys(0.88, 1.00, "r"))
        # Keep a back-edge anchor for stability
        add("back", ys(0.30, 0.55, "l"))

    return np.vstack(pts)


def mls_rigid_warp(points, src_h, dst_h, alpha=1.0):
    if len(src_h) < 3:
        return points.copy()
    N = len(src_h)
    out = np.zeros_like(points)
    eps = 1e-6
    for i, p in enumerate(points):
        d2 = np.sum((src_h - p) ** 2, axis=1) + eps
        w = 1.0 / (d2 ** alpha)
        w_sum = w.sum()
        p_star = (w[:, None] * src_h).sum(0) / w_sum
        q_star = (w[:, None] * dst_h).sum(0) / w_sum
        ph = src_h - p_star
        qh = dst_h - q_star
        mu_s = 0.0
        M = np.zeros((2, 2), dtype=np.float64)
        for j in range(N):
            mu_s += w[j] * np.dot(ph[j], ph[j])
            M += w[j] * np.outer(qh[j], ph[j])
        if mu_s < eps:
            out[i] = p + (q_star - p_star)
            continue
        U, S, Vt = np.linalg.svd(M)
        R = U @ Vt
        if np.linalg.det(R) < 0:
            U[:, -1] *= -1
            R = U @ Vt
        scale = S.sum() / mu_s
        # Clamp local scale to reduce extreme stretch (wavy legs)
        scale = float(np.clip(scale, 0.85, 1.15))
        out[i] = q_star + scale * (R @ (p - p_star))
    return out


def rigid_whole(src_rgba, src_bb, dst_bb, t):
    """Translate+scale whole sprite from src bbox toward dst bbox. Always single body."""
    h, w = src_rgba.shape[:2]
    if src_bb is None or dst_bb is None:
        return src_rgba.copy()
    sx0, sy0, sx1, sy1 = src_bb
    dx0, dy0, dx1, dy1 = dst_bb
    scx = (sx0 + sx1) * 0.5
    scy = (sy0 + sy1) * 0.5
    dcx = (dx0 + dx1) * 0.5
    dcy = (dy0 + dy1) * 0.5
    sw = max(1.0, sx1 - sx0); sh = max(1.0, sy1 - sy0)
    dw = max(1.0, dx1 - dx0); dh = max(1.0, dy1 - dy0)
    cx = scx * (1 - t) + dcx * t
    cy = scy * (1 - t) + dcy * t
    scl_x = (sw * (1 - t) + dw * t) / sw
    scl_y = (sh * (1 - t) + dh * t) / sh
    # Inverse map
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float64)
    src_x = (xx - cx) / max(1e-6, scl_x) + scx
    src_y = (yy - cy) / max(1e-6, scl_y) + scy
    out = np.zeros_like(src_rgba)
    x0 = np.floor(src_x).astype(np.int32)
    y0 = np.floor(src_y).astype(np.int32)
    x1 = x0 + 1
    y1 = y0 + 1
    wa = (x1 - src_x) * (y1 - src_y)
    wb = (src_x - x0) * (y1 - src_y)
    wc = (x1 - src_x) * (src_y - y0)
    wd = (src_x - x0) * (src_y - y0)

    def at(chan, xx, yy):
        m = (xx >= 0) & (xx < w) & (yy >= 0) & (yy < h)
        r = np.zeros(xx.shape, dtype=np.float64)
        r[m] = chan[yy[m], xx[m]]
        return r

    valid = (x0 >= 0) & (x1 < w) & (y0 >= 0) & (y1 < h)
    for c in range(4):
        a = src_rgba[:, :, c].astype(np.float64)
        chan = wa * at(a, x0, y0) + wb * at(a, x1, y0) + wc * at(a, x0, y1) + wd * at(a, x1, y1)
        out[:, :, c] = np.clip(np.where(valid, chan, 0.0), 0, 255)
    out = out.astype(np.uint8)
    out[out[:, :, 3] < 8, :3] = 0
    return out


def warp_rgba(src_rgba, src_h, dst_h, t):
    h, w = src_rgba.shape[:2]
    if len(src_h) < 3 or t <= 1e-6:
        return src_rgba.copy()
    cur = src_h * (1.0 - t) + dst_h * t
    step = 3
    ys = np.arange(0, h, step)
    xs = np.arange(0, w, step)
    yy, xx = np.meshgrid(ys, xs, indexing="ij")
    pts = np.stack([xx.reshape(-1), yy.reshape(-1)], axis=1).astype(np.float64)
    # Inverse: where does each output coarse pixel sample in the source?
    mapped = mls_rigid_warp(pts, cur, src_h, alpha=1.0)
    map_x = mapped[:, 0].reshape(yy.shape)
    map_y = mapped[:, 1].reshape(yy.shape)

    full_x = np.zeros((h, w), dtype=np.float64)
    full_y = np.zeros((h, w), dtype=np.float64)
    for iy, y in enumerate(ys):
        y1 = min(h, y + step)
        for ix, x in enumerate(xs):
            x1 = min(w, x + step)
            ix2 = min(ix + 1, map_x.shape[1] - 1)
            iy2 = min(iy + 1, map_x.shape[0] - 1)
            base_x = map_x[iy, ix]
            base_y = map_y[iy, ix]
            dx = (map_x[iy, ix2] - base_x) / max(1, (xs[ix2] - x) if ix2 != ix else step)
            dy = (map_y[iy2, ix] - base_y) / max(1, (ys[iy2] - y) if iy2 != iy else step)
            dx2 = (map_x[iy2, ix] - base_x) / max(1, (ys[iy2] - y) if iy2 != iy else step)
            dy2 = (map_y[iy, ix2] - base_y) / max(1, (xs[ix2] - x) if ix2 != ix else step)
            yy_local = np.arange(y, y1) - y
            xx_local = np.arange(x, x1) - x
            full_x[y:y1, x:x1] = base_x + xx_local[None, :] * dx + yy_local[:, None] * dx2
            full_y[y:y1, x:x1] = base_y + yy_local[:, None] * dy + xx_local[None, :] * dy2

    out = np.zeros_like(src_rgba)
    x0 = np.floor(full_x).astype(np.int32)
    y0 = np.floor(full_y).astype(np.int32)
    x1 = x0 + 1
    y1 = y0 + 1
    wa = (x1 - full_x) * (y1 - full_y)
    wb = (full_x - x0) * (y1 - full_y)
    wc = (x1 - full_x) * (full_y - y0)
    wd = (full_x - x0) * (full_y - y0)

    def at(chan, xx, yy):
        m = (xx >= 0) & (xx < w) & (yy >= 0) & (yy < h)
        r = np.zeros(xx.shape, dtype=np.float64)
        r[m] = chan[yy[m], xx[m]]
        return r

    valid = (x0 >= 0) & (x1 < w) & (y0 >= 0) & (y1 < h)
    for c in range(4):
        a = src_rgba[:, :, c].astype(np.float64)
        chan = wa * at(a, x0, y0) + wb * at(a, x1, y0) + wc * at(a, x0, y1) + wd * at(a, x1, y1)
        out[:, :, c] = np.clip(np.where(valid, chan, 0.0), 0, 255)
    out = out.astype(np.uint8)
    out[out[:, :, 3] < 8, :3] = 0
    return out


def foldover_score(src_h, dst_h, t):
    """Rough risk: mean handle travel and max travel."""
    cur = src_h * (1.0 - t) + dst_h * t
    d = np.linalg.norm(cur - src_h, axis=1)
    return float(d.mean()), float(d.max())


def save_rgba(path: Path, rgba: np.ndarray):
    path.parent.mkdir(parents=True, exist_ok=True)
    try:
        from PIL import Image
        Image.fromarray(rgba, "RGBA").save(path)
        return
    except Exception:
        pass
    img = bpy.data.images.new(path.stem, width=rgba.shape[1], height=rgba.shape[0], alpha=True)
    flat = (rgba.astype(np.float32) / 255.0)[::-1, :, :].reshape(-1)
    img.pixels = flat.tolist()
    img.filepath_raw = str(path)
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


def copy_original(src: Path, dst: Path):
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)


def keyframe_paths(gender, view, exercise):
    keys = SQUAT_KEYS if exercise == "squat" else PRESS_KEYS
    return keys, [POSE_ROOT / f"{gender}-{view}-{k}.png" for k in keys]


def render_sequence(gender, view, exercise):
    key = f"{gender}-{view}-{exercise}"
    if ONLY and ONLY != key:
        print("SKIP", key, flush=True)
        return
    out_dir = OUT_ROOT / key
    out_dir.mkdir(parents=True, exist_ok=True)
    names, paths = keyframe_paths(gender, view, exercise)
    rgbas = [load_rgba(p) for p in paths]
    handles = [anatomical_handles(r, view) for r in rgbas]
    bboxes = [content_bbox(opaque_mask(r)) for r in rgbas]
    key_frames = [int(round(i / (len(names) - 1) * (FRAME_COUNT - 1))) for i in range(len(names))]
    for i in range(1, len(key_frames)):
        if key_frames[i] <= key_frames[i - 1]:
            key_frames[i] = key_frames[i - 1] + 1
    key_frames[0] = 0
    key_frames[-1] = FRAME_COUNT - 1
    print(f"SEQ {key} key_frames={key_frames} handles={len(handles[0])}", flush=True)

    for ki, fr in enumerate(key_frames):
        copy_original(paths[ki], out_dir / f"{fr:02d}.png")
        print(f"COPY {key} {fr:02d} <- {names[ki]}", flush=True)

    for seg in range(len(names) - 1):
        f0, f1 = key_frames[seg], key_frames[seg + 1]
        src_h, dst_h = handles[seg], handles[seg + 1]
        mean_d = float(np.linalg.norm(dst_h - src_h, axis=1).mean())
        print(
            f"SEG {key} {names[seg]}->{names[seg+1]} mean_travel={mean_d:.1f} frames {f0+1}..{f1-1}",
            flush=True,
        )
        for fr in range(f0 + 1, f1):
            t = (fr - f0) / (f1 - f0)
            out_path = out_dir / f"{fr:02d}.png"
            # Always sample ONE source drawing for the whole segment.
            # Use articulated MLS only for modest motion; else whole-sprite rigid.
            mean_t, max_t = foldover_score(src_h, dst_h, t)
            if mean_d <= MAX_ARTICULATED and max_t <= MAX_HANDLE:
                warped = warp_rgba(rgbas[seg], src_h, dst_h, t)
                mode = "mls"
            else:
                warped = rigid_whole(rgbas[seg], bboxes[seg], bboxes[seg + 1], t)
                mode = "rigid"
            save_rgba(out_path, warped)
            print(f"WARP {key} {fr:02d} t={t:.3f} mode={mode} travel={mean_t:.1f}/{max_t:.1f}", flush=True)
    print("DONE", key, flush=True)


def main():
    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    for gender in ("female", "male"):
        for view in ("front", "side"):
            for exercise in ("squat", "press"):
                render_sequence(gender, view, exercise)
    print("ALL_DONE", flush=True)


if __name__ == "__main__":
    main()
