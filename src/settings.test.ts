import { describe, expect, it } from 'vitest';
import { applyGroundEq, normalizeSettings } from './settings';

describe('normalizeSettings', () => {
  it('clamps Sonic Topography settings', () => {
    const settings = normalizeSettings({
      theme: 'bad',
      gridSize: 999,
      motionSpeed: -10,
      meteorCooldown: 999,
      lyricColor: 'red',
      lyricKaraoke: '#22d3ee',
    });

    expect(settings.theme).toBe('nocturnal');
    expect(settings.gridSize).toBe(180);
    expect(settings.motionSpeed).toBe(0);
    expect(settings.meteorCooldown).toBe(300);
    expect(settings.lyricColor).toBe('#ffffff');
    expect(settings.lyricKaraoke).toBe('#22d3ee');
  });
});

describe('applyGroundEq', () => {
  it('boosts and dulls band values around the 50 center point', () => {
    expect(applyGroundEq(0.4, 50)).toBeCloseTo(0.4);
    expect(applyGroundEq(0.4, 100)).toBeGreaterThan(0.4);
    expect(applyGroundEq(0.4, 0)).toBeLessThan(0.4);
  });
});

