# Blender demo animation (sport-partner)

Generates 24-frame continuous demo sequences under `public/characters/anim/`
from the approved illustrated pose PNGs in `public/characters/poses/`.

## Method (single-illustration anatomical MLS)

- Exact keyframes (00, 06, 12, 17, 23) are **byte copies** of the original pose drawings.
- In-betweens warp **one source illustration** for the whole segment toward the next pose.
- Handles use a **fixed anatomical topology** (same landmark indices across poses).
- No mid-segment switch to the destination drawing (that caused double-exposure / ghost shoes).
- No nearest-neighbor handle rematch.
- If mean handle travel or per-frame max travel is large, fall back to whole-sprite rigid
  translate+scale so the silhouette stays single.

This replaces the earlier two-drawing MLS / crossfade approach that produced doubled shoes,
doubled arms, split hair, and wavy legs.

## Run

```bash
BL=/workspace/blender-linux/blender-5.3.1-linux-x64/blender   # or Windows Blender
export SPORT_PARTNER_POSES=/path/to/public/characters/poses
export SPORT_PARTNER_ANIM_OUT=/path/to/public/characters/anim
export SPORT_PARTNER_FRAMES=24
# optional: SPORT_PARTNER_ONLY=female-front-squat
# optional: SPORT_PARTNER_MAX_ARTIC=40 SPORT_PARTNER_MAX_HANDLE=45
$BL --background --python tools/blender/render_demo_anim.py
```

Requires Blender 5.x with numpy + Pillow in Blender's Python.

## Sequences

8 sequences: `{female,male}-{front,side}-{squat,press}`, 24 PNGs each (`00.png`…`23.png`).
