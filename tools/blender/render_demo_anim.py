#!/usr/bin/env python3
"""Warp approved illustrated pose PNGs inside Blender for continuous demo frames.

Exact keyframe amounts copy the original illustrations unchanged.
Between keyframes, Moving Least Squares remaps the source illustration toward
the next pose using silhouette handles — no procedural block characters.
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

SQUAT_KEYS = ["stand", "squat25", "squat50", "squat75", "squat"]
PRESS_KEYS = ["rack", "press25", "press50", "press75", "press"]


def load_rgba(path: Path) -> np.ndarray:
    img = bpy.data.images.load(str(path), check_existing=False)
    try:
        img.colorspace_settings.name = "Non-Color"
    except Exception:
        pass
    w, h = img.size
    pixels = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
    pixels = pixels[::-1, :, :].copy()
    rgba = (np.clip(pixels, 0, 1) * 255).astype(np.uint8)
    bpy.data.images.remove(img)
    return rgba


def opaque_mask(rgba: np.ndarray, thr: int = 24) -> np.ndarray:
    return rgba[:, :, 3] >= thr


def content_bbox(mask: np.ndarray):
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return None
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def sample_handles(rgba: np.ndarray) -> np.ndarray:
    mask = opaque_mask(rgba)
    bbox = content_bbox(mask)
    if bbox is None:
        return np.zeros((0, 2), dtype=np.float64)
    minx, miny, maxx, maxy = bbox
    h = max(1, maxy - miny)
    w = max(1, maxx - minx)
    pts = []

    def band_center(y0, y1):
        y0 = int(max(miny, y0))
        y1 = int(min(maxy, y1))
        band = mask[y0 : y1 + 1, minx : maxx + 1]
        if not band.any():
            return None
        ys, xs = np.where(band)
        return np.array([xs.mean() + minx, ys.mean() + y0], dtype=np.float64)

    def band_edges(y0, y1):
        y0 = int(max(miny, y0))
        y1 = int(min(maxy, y1))
        band = mask[y0 : y1 + 1, minx : maxx + 1]
        if not band.any():
            return None, None
        lefts, rights = [], []
        for row in band:
            xs = np.where(row)[0]
            if len(xs) == 0:
                continue
            lefts.append(xs.min())
            rights.append(xs.max())
        if not lefts:
            return None, None
        cy = 0.5 * (y0 + y1)
        return (
            np.array([minx + float(np.mean(lefts)), cy], dtype=np.float64),
            np.array([minx + float(np.mean(rights)), cy], dtype=np.float64),
        )

    for t in [0.06, 0.14, 0.22, 0.30, 0.40, 0.50, 0.60, 0.70, 0.80, 0.90, 0.96]:
        y = miny + t * h
        c = band_center(y - 2, y + 2)
        if c is not None:
            pts.append(c)
        l, r = band_edges(y - 3, y + 3)
        if l is not None:
            pts.append(l)
            pts.append(r)

    for t in np.linspace(0.15, 0.85, 7):
        x = minx + t * w
        col = mask[miny : maxy + 1, int(x)]
        ys = np.where(col)[0]
        if len(ys):
            pts.append(np.array([x, miny + ys.min()], dtype=np.float64))
            pts.append(np.array([x, miny + ys.max()], dtype=np.float64))

    foot = band_edges(maxy - h * 0.05, maxy)
    if foot[0] is not None:
        pts.append(foot[0])
        pts.append(foot[1])
        mid = band_center(maxy - h * 0.05, maxy)
        if mid is not None:
            pts.append(mid)

    head = band_center(miny, miny + h * 0.12)
    if head is not None:
        pts.append(head)

    return np.unique(np.vstack(pts), axis=0) if pts else np.zeros((0, 2))


def match_handles(src: np.ndarray, dst: np.ndarray):
    if len(src) == 0 or len(dst) == 0:
        return src[:0], dst[:0]
    paired_s, paired_d = [], []
    used = set()
    for s in src:
        d = np.linalg.norm(dst - s, axis=1)
        j = int(np.argmin(d))
        if j in used or d[j] > 180:
            continue
        used.add(j)
        paired_s.append(s)
        paired_d.append(dst[j])
    if not paired_s:
        return src[:0], dst[:0]
    return np.vstack(paired_s), np.vstack(paired_d)


def mls_rigid_warp(points: np.ndarray, src_h: np.ndarray, dst_h: np.ndarray, alpha: float = 1.0) -> np.ndarray:
    if len(src_h) < 3:
        return points.copy()
    N = len(src_h)
    out = np.zeros_like(points)
    eps = 1e-6
    for i, p in enumerate(points):
        d2 = np.sum((src_h - p) ** 2, axis=1) + eps
        w = 1.0 / (d2 ** alpha)
        w_sum = w.sum()
        p_star = (w[:, None] * src_h).sum(axis=0) / w_sum
        q_star = (w[:, None] * dst_h).sum(axis=0) / w_sum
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
        out[i] = q_star + scale * (R @ (p - p_star))
    return out


def warp_rgba(src_rgba: np.ndarray, src_h: np.ndarray, dst_h: np.ndarray, t: float) -> np.ndarray:
    """Inverse MLS remap: output pixels sample the illustrated source once."""
    h, w = src_rgba.shape[:2]
    if len(src_h) < 3 or t <= 1e-6:
        return src_rgba.copy()
    if t >= 1.0 - 1e-6:
        # caller should copy destination original instead
        return src_rgba.copy()
    cur = src_h * (1.0 - t) + dst_h * t
    # Subsample warp field then upsample for speed on 864x1152
    step = 4
    ys = np.arange(0, h, step)
    xs = np.arange(0, w, step)
    yy, xx = np.meshgrid(ys, xs, indexing="ij")
    pts = np.stack([xx.reshape(-1), yy.reshape(-1)], axis=1).astype(np.float64)
    mapped = mls_rigid_warp(pts, cur, src_h, alpha=1.0)
    map_x = mapped[:, 0].reshape(yy.shape)
    map_y = mapped[:, 1].reshape(yy.shape)

    # Bilinear upsample flow to full res
    full_x = np.zeros((h, w), dtype=np.float64)
    full_y = np.zeros((h, w), dtype=np.float64)
    # fill coarse then interpolate
    for iy, y in enumerate(ys):
        for ix, x in enumerate(xs):
            y1 = min(h - 1, y + step)
            x1 = min(w - 1, x + step)
            # write cell
            full_x[y:y1, x:x1] = map_x[iy, ix] + (np.arange(x1 - x)[None, :] - 0)  # adjust below
    # Better: interpolate properly
    from numpy import interp
    # Use simple expand with offset for local pixel within cell
    for iy, y in enumerate(ys):
        y1 = min(h, y + step)
        for ix, x in enumerate(xs):
            x1 = min(w, x + step)
            base_x = map_x[iy, ix]
            base_y = map_y[iy, ix]
            # Neighbor for gradient estimate
            ix2 = min(ix + 1, map_x.shape[1] - 1)
            iy2 = min(iy + 1, map_x.shape[0] - 1)
            dx = (map_x[iy, ix2] - map_x[iy, ix]) / max(1, (xs[ix2] - xs[ix]) if ix2 != ix else step)
            dy = (map_y[iy2, ix] - map_y[iy, ix]) / max(1, (ys[iy2] - ys[iy]) if iy2 != iy else step)
            yy_local = np.arange(y, y1) - y
            xx_local = np.arange(x, x1) - x
            grid_x = base_x + xx_local[None, :] * dx
            # also add y contribution from horizontal neighbor's y? keep simple affine per cell
            grid_y = base_y + yy_local[:, None] * dy
            # add cross terms lightly
            dx2 = (map_x[iy2, ix] - map_x[iy, ix]) / max(1, (ys[iy2] - ys[iy]) if iy2 != iy else step)
            dy2 = (map_y[iy, ix2] - map_y[iy, ix]) / max(1, (xs[ix2] - xs[ix]) if ix2 != ix else step)
            grid_x = base_x + xx_local[None, :] * ((map_x[iy, ix2] - base_x) / max(1, (xs[ix2] - x) if ix2 != ix else step)) + yy_local[:, None] * dx2
            grid_y = base_y + yy_local[:, None] * ((map_y[iy2, ix] - base_y) / max(1, (ys[iy2] - y) if iy2 != iy else step)) + xx_local[None, :] * dy2
            full_x[y:y1, x:x1] = grid_x
            full_y[y:y1, x:x1] = grid_y

    out = np.zeros_like(src_rgba)
    x0 = np.floor(full_x).astype(np.int32)
    y0 = np.floor(full_y).astype(np.int32)
    x1 = x0 + 1
    y1 = y0 + 1
    wa = (x1 - full_x) * (y1 - full_y)
    wb = (full_x - x0) * (y1 - full_y)
    wc = (x1 - full_x) * (full_y - y0)
    wd = (full_x - x0) * (full_y - y0)
    valid = (x0 >= 0) & (x1 < w) & (y0 >= 0) & (y1 < h)

    def at(chan: np.ndarray, xx: np.ndarray, yy: np.ndarray) -> np.ndarray:
        m = (xx >= 0) & (xx < w) & (yy >= 0) & (yy < h)
        r = np.zeros(xx.shape, dtype=np.float64)
        r[m] = chan[yy[m], xx[m]]
        return r

    for c in range(4):
        a = src_rgba[:, :, c].astype(np.float64)
        chan = wa * at(a, x0, y0) + wb * at(a, x1, y0) + wc * at(a, x0, y1) + wd * at(a, x1, y1)
        out[:, :, c] = np.clip(np.where(valid, chan, 0.0), 0, 255)
    out = out.astype(np.uint8)
    out[out[:, :, 3] < 8, :3] = 0
    return out


def save_rgba(path: Path, rgba: np.ndarray):
    path.parent.mkdir(parents=True, exist_ok=True)
    # Prefer Pillow if available in Blender; else Blender image save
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


def keyframe_paths(gender: str, view: str, exercise: str):
    keys = SQUAT_KEYS if exercise == "squat" else PRESS_KEYS
    paths = []
    for k in keys:
        p = POSE_ROOT / f"{gender}-{view}-{k}.png"
        if not p.exists():
            raise FileNotFoundError(p)
        paths.append(p)
    return keys, paths


def render_sequence(gender: str, view: str, exercise: str):
    key = f"{gender}-{view}-{exercise}"
    if ONLY and ONLY != key:
        print("SKIP", key, flush=True)
        return
    out_dir = OUT_ROOT / key
    out_dir.mkdir(parents=True, exist_ok=True)
    names, paths = keyframe_paths(gender, view, exercise)
    rgbas = [load_rgba(p) for p in paths]
    handles = [sample_handles(r) for r in rgbas]
    key_amounts = [i / (len(names) - 1) for i in range(len(names))]
    key_frames = [int(round(a * (FRAME_COUNT - 1))) for a in key_amounts]
    for i in range(1, len(key_frames)):
        if key_frames[i] <= key_frames[i - 1]:
            key_frames[i] = key_frames[i - 1] + 1
    key_frames[0] = 0
    key_frames[-1] = FRAME_COUNT - 1
    print(f"SEQ {key} key_frames={key_frames}", flush=True)

    for ki, fr in enumerate(key_frames):
        copy_original(paths[ki], out_dir / f"{fr:02d}.png")
        print(f"COPY {key} {fr:02d} <- {names[ki]}", flush=True)

    for seg in range(len(names) - 1):
        f0, f1 = key_frames[seg], key_frames[seg + 1]
        src_h, dst_h = match_handles(handles[seg], handles[seg + 1])
        print(
            f"SEG {key} {names[seg]}->{names[seg+1]} handles={len(src_h)} frames {f0+1}..{f1-1}",
            flush=True,
        )
        for fr in range(f0 + 1, f1):
            t = (fr - f0) / (f1 - f0)
            out_path = out_dir / f"{fr:02d}.png"
            # Near the end of a segment, warp from destination backward for sharper landing
            if t < 0.5:
                warped = warp_rgba(rgbas[seg], src_h, dst_h, t)
            else:
                # invert handles: warp destination image backward
                warped = warp_rgba(rgbas[seg + 1], dst_h, src_h, 1.0 - t)
            save_rgba(out_path, warped)
            print(f"WARP {key} {fr:02d} t={t:.3f}", flush=True)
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
