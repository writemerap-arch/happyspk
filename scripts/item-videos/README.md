# Item videos

Turns photo cut-outs (`cutouts/*.webp`, transparent) into looping menu videos. The Fillet, in its menu video and the
scroll film, is a 3D model instead (`burger3d/`), built after Happy's own photos. No video footage and no paid tools.

    pip install numpy opencv-python-headless pillow      # and ffmpeg on the PATH
    A=../../clients/randys/assets
    python3 render.py zinger out        # out/zinger.mp4 and its poster out/zinger.webp
    python3 render.py sheet zinger x.png   # quick contact sheet, for trying changes

The 3D Fillet (about an hour on 4 cores; Python 3.13):

    pip install bpy scipy
    python3 burger3d/render.py film burger3d/out/film && python3 render.py film burger3d/out/film $A/sequence
    python3 burger3d/render.py clip burger3d/out/clip && python3 render.py fillet out

Copy the `.mp4` to `assets/videos/` and the `.webp` to `assets/photos/`: same name = paired on the site.

- `engine.py`: layers, light, reflection, smoke, flames, crumbs
- `items.py`: where each burger splits into bun, filling and base
- `render.py`: the choreography of each item (size, fire, heights, bursts)

To replace a photo, drop a new cut-out over the old one. A burger's split lines in `items.py` are read off its photo, so they need redrawing too.
