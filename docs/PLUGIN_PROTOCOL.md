# Sonic Topography Plugin Protocol

## Runtime

`src/index.ts` default-exports a `DancePlugin` class.

Lifecycle:

```text
init(canvas)
resize(width, height)
updateSettings({ currentSong, currentTime, ...userSettings })
render(audioData, deltaTime, isPlaying)
dispose()
```

## Host Data

Required host inputs:

- `AudioData.frequencyData`
- `AudioData.rhythm`
- `AudioData.energy`
- `AudioData.beatDetected`
- `currentSong.title`
- `currentSong.artist`
- `currentSong.lyrics`
- `currentTime`

The plugin reads `frequencyData` and the unified rhythm frame only. It does not
create a private analyser.

## Rendering

The plugin declares:

```ts
rendering: { context: 'webgl' }
hostOverlay: { showSongCover: false, showSongMetadata: false }
```

The host should provide a fresh canvas for WebGL and hide the top-left song
overlay because the visual stage owns its full-screen composition.

