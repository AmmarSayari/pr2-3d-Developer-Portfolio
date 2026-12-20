# Arcade Sound Library · 20 December 2026

These are the nine final game soundtracks from the listening session, not the earlier ambient drafts. Each file is a standalone browser Web Audio ES module. No external samples, dependencies, or online account are required.

- [1. Coin Quest](01-coin-quest.js) **Selected for Arcade Crossing** — Bright classic coin-op platformer.
- [2. Turbo Track](02-turbo-track.js) — Colorful 90s kart racer.
- [3. Starborne Saga](03-starborne-saga.js) — Orchestral 16-bit fantasy JRPG mini-OST.
- [4. Pocket Panic](04-pocket-panic.js) — Deliberately authentic crunchy 8-bit handheld action game.
- [5. Combo City](05-combo-city.js) — Rhythm-game cabinet, sleek punch and strong groove.
- [6. Bumper Bay](06-bumper-bay.js) — Physical arcade pinball adventure inside pixel space.
- [7. Mega Mecha](07-mega-mecha.js) — 90s Japanese arcade mech game with authentic FM rock sound.
- [8. Star Carnival](08-star-carnival.js) — Whimsical 16-bit cartoon adventure with playful acoustic-like voices and portamento.
- [9. Vector Raid](09-vector-raid.js) — Retro space shooter cabinet meets early electro.

## Reuse

The portfolio imports createScore from editions/arcade/coin-quest.js. To change the edition's music later, copy the selected module to editions/arcade/ and update the import in scene.js. This source archive is not imported by the site or included in its production build.

Create one AudioContext after a user gesture. Call createScore(context) once. Call destination('hero'), fade(true), and activate('start'). Gate sounds when hidden or when media plays. To mute, call fade(false); close the context when disposing the score.

- Destinations: hero, education, experience, projects, contact.
- chime(hz, id): hover. Use 'ui' or the destination id. Typical frequencies: 294, 440, 330, 494, 587.
- flight(1.25, hz, to, from): full level change with doors and shuttle. Call destination(to) at 625 ms, or directly for an instant change.
- activate(action): start, select, gallery, item, back.
- The original listening page was local only. The stored files are the sound generators, not recorded MP3s.
