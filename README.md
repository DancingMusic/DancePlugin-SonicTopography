# DancePlugin-SonicTopography

Sonic Topography is an independent DancingMusic Dance plugin extracted from the
local `/Users/wuguangliang/workspace/sonic-topography` visualizer concept. It
keeps the core 3D terrain behavior: audio-driven columns, 8-band ground EQ,
theme color mixing, ripples, meteors, particles, orbit camera, double-click
camera recentering, and lyrics drawn over the visual stage.

## Boundary

- The host owns playback, queue, connectors, lyrics resolution, and audio
  analysis.
- The plugin consumes `AudioData`, `currentSong`, `currentTime`, and user
  settings through `@dancingmusic/plugin-sdk`.
- The plugin does not create an audio element, attach an analyser, call music
  connectors, or render host controls.

## Build

```bash
npm install
npm run typecheck
npm test
npm run build
```

The production bundle is committed at `dist/index.js` for pinned jsDelivr
loading.

## Registry URL

```text
https://cdn.jsdelivr.net/gh/DancingMusic/DancePlugin-SonicTopography@v1.0.0/dist/index.js
```

## Settings

The plugin exposes the Sonic-style controls through the SDK setting schema:

- theme preset
- grid density
- scene rotation and auto-rotate
- 8-band ground EQ plus motion speed
- ripple and meteor trigger controls
- lyric style, position, size, glow, and karaoke color

## License

This plugin follows the Sonic Topography non-commercial learning license. Keep it
as an independent implementation repository and load it dynamically from
DancingMusic. Do not merge the source into the GPL host repository unless the
copyright holder explicitly relicenses it.

