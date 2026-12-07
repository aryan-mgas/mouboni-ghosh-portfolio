# Mouboni Ghosh — Neon Street 3D Portfolio

A responsive React + Three.js / React Three Fiber portfolio. The website loads an assembled modular GLB city, not a flattened screenshot. The city has six separately exported building GLBs and a named procedural source generator.

## Requirements
- Node.js 20.19+ (or a current supported Node release)
- npm

## Run locally
```powershell
npm.cmd install
npm.cmd run dev
```
Open the local URL printed by Vite (normally http://localhost:5173).

## Production build
```powershell
npm.cmd run build
npm.cmd run preview
```

## Free-roam city tour
Select **Have a tour** to ride through the city. Use **W/A/S/D** or the **arrow keys** to steer and ride, drag to rotate the camera, and press **Esc** or **Exit Tour** to return to the portfolio. On touch screens, use the on-screen joystick. The rider is kept within the street and collides with building footprints and major street fixtures.

Run `npm.cmd test` to check the rider collision and street-boundary rules.

## City sections and building lights
The city now has nine dedicated buildings for the Career Objective, Academic Qualifications, Internship Experience, Projects, Languages, Technical Skills, Certifications, Soft Skills and Achievements sections. The route and city platform have been widened for free-roam riding, landscaped with garden beds and miniature trees, and the camera follows close behind the cyclist in a third-person view while avoiding building obstructions. The **Buildings On/Off** control dims or illuminates building windows, signs and building-mounted glow; streetlights and general scene lighting stay on.

Soft-skills content was not present in the portfolio data used for this update, so that building is ready for the section but does not invent CV details.

## Deploy to Vercel
1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. Deploy.

## 3D assets
The `public/models/` folder contains seven GLB files: six individual building assets and one assembled city. See `ASSET_MANIFEST.json` and `BLENDER_ASSETS.md`.

Rebuild the GLBs using `python scripts/build_city.py` (requires `trimesh` and `numpy`). To generate an editable native Blender master and Blender-exported assets, install Blender 4.x and run `blender -b -P blender/build_neon_street.py`. Blender is not installed in the authoring runtime, so the `.blend` file is not included as a pre-generated binary; the full Blender generation script is included.

## Accuracy and limitations
This is a detailed procedural reconstruction based on the supplied 2D reference. The reference does not reveal the exact hidden geometry, dimensions, textures or original source model, so this cannot be guaranteed pixel-identical to an unknown original 3D asset. The models have real geometry on all sides, but further manual sculpting, text detailing and reference-by-reference refinement remain possible.

## Privacy and CV data
CV-derived details are included in the portfolio content. The phone number and email are currently shown in the contact panel; confirm public display with Mouboni before publishing. LinkedIn and GitHub URLs were not supplied and are not fabricated.
