# Blender asset production

The project includes real exported GLB geometry for the six modular buildings and the assembled city in `public/models/`.

- `B1_left_corner_exchange.glb`
- `B2_middle_left_office.glb`
- `B3_right_red_projects.glb`
- `B4_portfolio_billboard.glb`
- `B5_central_hub.glb`
- `B6_skill_lab.glb`
- `neon_street_city.glb`

The GLBs were generated from the procedural source in `scripts/build_city.py` and are independently loadable assets. They are editable mesh assets, but they are not native `.blend` project files.

## Generate the editable Blender master

Install Blender 4.x, then from the project root run:

```bash
blender -b -P blender/build_neon_street.py
```

The script creates:

- `output/neon_street_master.blend` — editable Blender scene with named collections for the foundation, six buildings, street props and central sign tower.
- `public/models/neon_street_city_blender.glb` — Blender-exported full scene.
- Individual Blender-exported GLBs for the six building collections.

The Blender script is included because Blender is not installed in the authoring runtime, so a native `.blend` file could not be generated and validated here. Open the script in Blender or run the command above on a machine with Blender installed.

## Rebuild the trimesh GLBs

```bash
python scripts/build_city.py
```
