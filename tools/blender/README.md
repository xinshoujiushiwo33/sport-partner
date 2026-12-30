# Illustrated demo animation (Blender)

Builds continuous demo frames by warping the approved illustrations in
`public/characters/poses/` — not procedural block characters.

## Behavior

- At squat/press key amounts `0 / 0.25 / 0.5 / 0.75 / 1`, the original PNGs are copied unchanged.
- Between keyframes, Blender runs a Moving Least Squares remap of the source illustration toward the next pose using silhouette handles.
- Output: `public/characters/anim/{gender}-{view}-{exercise}/00.png` … `23.png`

## Render

```bash
SPORT_PARTNER_ANIM_OUT=/path/to/public/characters/anim \
SPORT_PARTNER_FRAMES=24 \
blender -b --python tools/blender/render_demo_anim.py
```

Optional: `SPORT_PARTNER_ONLY=female-front-squat`
