# Glass Portals scene sources

Run each generator separately in a **fresh background** Blender 5.2 process, never in an open working file. Several scripts reset the scene. Back up manual changes first: the scripts replace matching .blend files under your user folder in Portfolio Design Archive/Blender and matching .glb exports in public/portals.

Example from the project root: `blender --factory-startup -b --python-exit-code 1 --python tools/glass/home.py`.

## Earlier generators (retained for comparison)

| Generator | Model | Runtime |
| --- | --- | --- |
| home.py | home | Hall, dais, beveled apertures. Worlds positions them for portrait and landscape. |
| workshop.py | projects | Industrial room and loader. |
| project_grip.py | project-grip | Real-time four-pad pickup and beveled glass; HTML labels and SVG fallback. Also renders the Home preview. |
| cabin.py | experience | Observation deck, viewport and Earth. |
| props.py | props | Eleven floating objects animated separately. |
| campus.py | education | K01 projection-mapped campus, not a survey. Three.js adds the flight and fountain motion. |
| contact.py | contact | Polar ridge and receiver; Polar.jsx animates sky and reflection. |

scene.py is a shared library. Runtime materials and camera paths live in src/components/portals, not in the editable Blender preview. Keep GLB node names stable; run node --test after export. The earlier environments use projected art designed for limited parallax, not free 360° exploration. The WebP plates also provide instant loading and non-WebGL backgrounds. The Blender folder contains proofs for K01, the gripper and the eleven props. Compare again in Chrome after export, including the camera motion. Update modelUrl in portalLayout.js after changing asset contracts.

## Environment art prompts

The approved reference images were edited into textures with this shared prompt: “Precise object removal, single widescreen 16:9 high resolution photorealistic scenery texture for 3D environment. Input is edit target. [instruction] Absolutely no letters, numbers, text, watermarks, UI, panels, labels or borders anywhere, just the clean environment plate.”

- Home: Remove all four standing portals entirely, entire portrait and buttons, leave the empty stage with colored light reflections, stars, Earth and architecture unchanged. Keep same composition, size and perspective.
- Projects: Remove glass list and scrollbar. Empty dark lunar workshop with blurred idle ivory industrial robot in distance right and moon window, keep colored reflections.
- Contact: Remove entire glass panel and left UI, reveal natural continuation of aurora and frozen lake. Preserve right satellite dish and position of ice horizon.
- Education: Remove entire education glass panel. Fill left with matching campus buildings in shade. Keep same right courtyard and fountain.

Separate Experience prompt: “Edit this exact wide spacecraft scene remove ONLY floating props (headset, coding, badge, notebook, pencil, laptop, folders, map, cable, speakerphone, screwdriver) and E03 text. Preserve entire angular interior window frame and glowing strips, black space, blue Earth limb with nighttime lights, no letters. Empty room background for 3D floating props.”

## Studio assemblies (local, December 2026)

Each command assembles nine reviewed GLBs in order from `~/Portfolio Symphony/jobs/REVIEW-<batch>-<1..9>/part.glb`. No worker scripts run during assembly. The website only needs the combined GLBs in `public/portals`. Run from the repo root with Blender 5.2 on PATH; this will regenerate the corresponding GLB and editable `~/Portfolio Design Archive/Blender/<Scene>-Studio-<batch>-<last-batch>.blend`. Save manual changes separately before rebuilding.

```text
blender --background --factory-startup -t 2 --python-exit-code 1 --python tools/glass/assemble.py -- Projects 1797479525060 bay struts lights deck aperture moon robot jaws actuator --revisions 1797480899757 bay:1 struts:2 --details 1797481339653 rail:5 socket:6 --finish 1797481740993 robot:5 struts:6 --finish 1797482495125 bay:9 --finish 1797484545498 deck:8 struts:9
blender --background --factory-startup -t 2 --python-exit-code 1 --python tools/glass/assemble.py -- Experience 1797479884099 cabin visor blocks badge book conference tools map laptop --revisions 1797480899757 cabin:3 --details 1797481339653 cabin:7 --finish 1797481740993 pencil:1 cabin:2 visor:3 badge:4 --finish 1797482495125 cabin:1 --finish 1797484545498 cabin:1
blender --background --factory-startup -t 2 --python-exit-code 1 --python tools/glass/assemble.py -- Education 1797480180043 faculty library horizon plaza fountain palm tree shrub terrace --revisions 1797480899757 faculty:4 library:5 tree:6 --details 1797481339653 planter:1 bench:2 shrubs:3 border:4 --finish 1797481740993 tree:7 --finish 1797482495125 faculty:2 fountain:3 palm:4 horizon:5 --finish 1797484545498 library:2 plaza:3 tree:4
blender --background --factory-startup -t 2 --python-exit-code 1 --python tools/glass/assemble.py -- Contact 1797480419680 mountains glacier cliff shore ice pedestal dish outpost west --revisions 1797480899757 mountains:7 glacier:8 cliff:9 --details 1797481339653 boulder:8 lamps:9 --finish 1797481740993 boulder:8 dish:9 --finish 1797482495125 cliff:6 mountains:7 pedestal:8 --finish 1797484545498 cliff:5 dish:6 shore:7
```

Keep Studio_* names stable. Three.js uses those names for part transforms, lighting and procedural materials. Home uses the separate Lunar_* assemblies. The original section exports remain available for comparison.

The active Studio scenes use mesh geometry, not full-scene camera projection. The campus repeats buildings and plants in Three.js. The polar lake uses a reflection camera below a procedural sky. The spacecraft has a separate textured rotating Earth and floating props. The warehouse and gripper render through separate passes. A low-resolution reflection camera samples the room for the deck clearcoat, not the orthographic foreground. Posters and previews are still images, and Earth uses a surface texture. These sets are composed for the current cameras, not a finished 360° walk-through.

The --revisions, --details and --finish pairs select individual replacement or additional parts by worker number. Assembly uses the last override for each part. Review the integrated result in the browser since animated parts, lighting, shaders, and gentle mouse parallax are runtime effects.

Preserve active vertex colors when joining parts: neutral multipliers belong only on unpainted meshes. The render tests check contrast in the finished GLB. Contact uses three translucent folded curtains above the terrain and the reflected camera. Experience uses a continuous wrapped night-light band and a camera-relative rotating globe.

