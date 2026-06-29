import { describe, expect, it } from 'vitest';
import type { AudioData } from '@dancingmusic/plugin-sdk';
import { SonicAudioMapper } from './audio';
import { DEFAULT_SETTINGS } from './settings';

function audioData(): AudioData {
  const frequencyData = new Uint8Array(512);
  frequencyData[1] = 240;
  frequencyData[3] = 220;
  frequencyData[180] = 180;
  return {
    frequencyData,
    timeDomainData: new Uint8Array(256),
    bassLevel: 0.8,
    midLevel: 0.3,
    trebleLevel: 0.4,
    volume: 0.6,
    energy: 0.7,
    beatDetected: true,
    bpm: 120,
    bassChange: 0.8,
    volumeChange: 0.6,
    rhythm: {
      bands: { sub: 0.8, kick: 0.7, low: 0.2, body: 0.3, vocal: 0.2, snap: 0.4, mid: 0.2, treble: 0.5, volume: 0.6, energy: 0.7 },
      onset: { bass: 1, energy: 0.8, score: 1 },
      section: { energy: 0.7, low: 0.8, lift: 0.6, dynamics: 1.2, density: 0.5, climax: 0.4, bloom: 0.3 },
      beat: { hit: true, time: 1, strength: 0.9, confidence: 0.9, score: 1, low: 0.8, body: 0.4, vocal: 0.3, snap: 0.2, mass: 0.6, sharpness: 0.3, tempoAssist: false, tempoGap: 0, tempoConfidence: 0.8, combo: 'downbeat', source: 'realtime' },
      pulse: 1,
      bass: 0.8,
      mid: 0.3,
      treble: 0.5,
      energy: 0.7,
    },
  };
}

describe('SonicAudioMapper', () => {
  it('maps SDK audio into Sonic terrain bands', () => {
    const mapper = new SonicAudioMapper();
    const bands = mapper.map(audioData(), 1 / 60, true, DEFAULT_SETTINGS);
    expect(bands.subBass).toBeGreaterThan(0);
    expect(bands.bass).toBeGreaterThan(0);
    expect(bands.energy).toBeGreaterThan(0);
    expect(bands.pulseFlux).toBeGreaterThan(0);
  });
});

