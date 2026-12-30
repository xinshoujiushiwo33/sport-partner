# sport-partner Blender demo animation

Generates 24-frame RGBA sequences for squat and overhead-press demos.

## Output

`public/characters/anim/{gender}-{view}-{exercise}/00.png` … `23.png`

- gender: `female` | `male`
- view: `front` | `side`
- exercise: `squat` | `press`

## Render

```bash
SPORT_PARTNER_ANIM_OUT=/workspace/sport-partner/public/characters/anim \
SPORT_PARTNER_FRAMES=24 \
/workspace/blender-linux/blender-5.3.1-linux-x64/blender -b --python render_demo_anim.py
```

Optional: `SPORT_PARTNER_ONLY=female-front-squat` to render one sequence.

## Notes

Procedural NPR meshes match wardrobe colors and smile/glasses cues from the approved illustrations.
They are geometric rather than soft digital-painting style. Playback uses one opaque frame per depth step (no crossfade) to avoid double-exposure ghosting.
