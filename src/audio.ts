import type { AudioData } from '@dancingmusic/plugin-sdk';
import type { SonicTopographySettings } from './settings';
import { applyGroundEq } from './settings';

export interface SonicBands {
  subBass: number;
  bass: number;
  lowMid: number;
  mid: number;
  highMid: number;
  presence: number;
  brilliance: number;
  air: number;
  bassLegacy: number;
  midLegacy: number;
  trebleLegacy: number;
  energy: number;
  warmth: number;
  brightness: number;
  sharpness: number;
  smoothness: number;
  density: number;
  spectralCentroid: number;
  pulseFlux: number;
  meteorFlux: number;
}

export interface SmoothedBands extends SonicBands {}

const ZERO_BANDS: SonicBands = {
  subBass: 0,
  bass: 0,
  lowMid: 0,
  mid: 0,
  highMid: 0,
  presence: 0,
  brilliance: 0,
  air: 0,
  bassLegacy: 0,
  midLegacy: 0,
  trebleLegacy: 0,
  energy: 0,
  warmth: 0,
  brightness: 0,
  sharpness: 0,
  smoothness: 1,
  density: 0,
  spectralCentroid: 0,
  pulseFlux: 0,
  meteorFlux: 0,
};

export class SonicAudioMapper {
  readonly smoothed: SmoothedBands = { ...ZERO_BANDS };
  private prev: number[] = [];
  private prevBrightness = 0;

  map(input: AudioData, deltaTime: number, isPlaying: boolean, settings: SonicTopographySettings): SonicBands {
    const frequency = input.frequencyData || new Uint8Array();
    const binCount = frequency.length || 1;
    let energySum = 0;
    let centroidNum = 0;
    let centroidDen = 0;
    let jumpVolatilitySum = 0;
    let pulseFlux = 0;
    let meteorFlux = 0;

    let subBassSum = 0;
    let bassSum = 0;
    let lowMidSum = 0;
    let midSum = 0;
    let highMidSum = 0;
    let presenceSum = 0;
    let brillianceSum = 0;
    let airSum = 0;

    for (let i = 0; i < binCount; i++) {
      const value = frequency[i] / 255;
      const prev = this.prev[i] || 0;
      energySum += value;
      centroidNum += i * value;
      centroidDen += value;
      jumpVolatilitySum += Math.abs(value - prev);

      const diff = value - prev;
      if (diff > 0 && i >= 0 && i <= 16) pulseFlux += diff;
      if (diff > 0 && i >= 159 && i <= 174) meteorFlux += diff;
      this.prev[i] = isPlaying ? value : 0;

      if (i <= Math.max(1, Math.floor(binCount * 0.004))) subBassSum += value;
      else if (i <= Math.floor(binCount * 0.008)) bassSum += value;
      else if (i <= Math.floor(binCount * 0.016)) lowMidSum += value;
      else if (i <= Math.floor(binCount * 0.04)) midSum += value;
      else if (i <= Math.floor(binCount * 0.09)) highMidSum += value;
      else if (i <= Math.floor(binCount * 0.18)) presenceSum += value;
      else if (i <= Math.floor(binCount * 0.36)) brillianceSum += value;
      else if (i <= Math.floor(binCount * 0.73)) airSum += value;
    }

    const avg = (sum: number, startRatio: number, endRatio: number, fallbackDivisor: number) => {
      const start = Math.floor(binCount * startRatio);
      const end = Math.max(start + 1, Math.floor(binCount * endRatio));
      return sum / Math.max(1, end - start || fallbackDivisor);
    };

    const rb = input.rhythm?.bands;
    const section = input.rhythm?.section;
    const raw: SonicBands = {
      subBass: blendBand(avg(subBassSum, 0, 0.004, 2), rb?.sub ?? input.bassLevel * 0.7),
      bass: blendBand(avg(bassSum, 0.004, 0.008, 2), rb?.kick ?? input.bassLevel),
      lowMid: blendBand(avg(lowMidSum, 0.008, 0.016, 4), rb?.low ?? input.midLevel * 0.35),
      mid: blendBand(avg(midSum, 0.016, 0.04, 11), rb?.body ?? input.midLevel * 0.65),
      highMid: blendBand(avg(highMidSum, 0.04, 0.09, 28), rb?.vocal ?? input.midLevel * 0.75),
      presence: blendBand(avg(presenceSum, 0.09, 0.18, 47), rb?.snap ?? input.trebleLevel * 0.65),
      brilliance: blendBand(avg(brillianceSum, 0.18, 0.36, 93), rb?.treble ?? input.trebleLevel),
      air: blendBand(avg(airSum, 0.36, 0.73, 186), Math.max(input.trebleLevel * 0.75, section?.bloom ?? 0)),
      bassLegacy: input.bassLevel,
      midLegacy: input.midLevel,
      trebleLegacy: input.trebleLevel,
      energy: Math.max(input.energy, input.rhythm?.energy ?? 0, energySum / binCount),
      warmth: 0,
      brightness: 0,
      sharpness: 0,
      smoothness: Math.max(0, 1 - (jumpVolatilitySum / binCount) * 2),
      density: 0,
      spectralCentroid: centroidDen > 0 ? centroidNum / centroidDen : 0,
      pulseFlux,
      meteorFlux,
    };

    raw.subBass = applyGroundEq(raw.subBass, settings.subBassEq);
    raw.bass = applyGroundEq(raw.bass, settings.bassEq);
    raw.lowMid = applyGroundEq(raw.lowMid, settings.lowMidEq);
    raw.mid = applyGroundEq(raw.mid, settings.midEq);
    raw.highMid = applyGroundEq(raw.highMid, settings.highMidEq);
    raw.presence = applyGroundEq(raw.presence, settings.presenceEq);
    raw.brilliance = applyGroundEq(raw.brilliance, settings.brillianceEq);
    raw.air = applyGroundEq(raw.air, settings.airEq);

    const lowTotal = raw.subBass + raw.bass + raw.lowMid + raw.mid;
    const highTotal = raw.presence + raw.brilliance + raw.air;
    const total = Math.max(0.001, lowTotal + raw.highMid + highTotal);
    raw.warmth = lowTotal / total;
    raw.brightness = highTotal / total;
    raw.sharpness = Math.max(0, raw.brightness - this.prevBrightness) * 10;
    this.prevBrightness = raw.brightness;

    const activeThreshold = Math.max(0.02, raw.energy * 1.45);
    raw.density = [
      raw.subBass,
      raw.bass,
      raw.lowMid,
      raw.mid,
      raw.highMid,
      raw.presence,
      raw.brilliance,
      raw.air,
    ].filter((value) => value > activeThreshold).length / 8;

    const responseRate = lerp(2.2, 60, settings.motionSpeed / 100);
    const responseBlend = 1 - Math.exp(-responseRate * Math.max(0.001, deltaTime));
    for (const key of Object.keys(this.smoothed) as Array<keyof SonicBands>) {
      if (key === 'pulseFlux' || key === 'meteorFlux') {
        this.smoothed[key] = raw[key];
      } else {
        this.smoothed[key] += (raw[key] - this.smoothed[key]) * responseBlend;
      }
    }
    return { ...this.smoothed };
  }
}

export class AdaptiveTrigger {
  private history: number[] = new Array(40).fill(0);
  private index = 0;
  private smoothedFlux = 0;
  private prevSmoothedFlux = 0;
  private hold = 0;

  tick(fluxScore: number, sensitivity: number, cooldown: number): number {
    if (this.hold > 0) this.hold--;
    this.smoothedFlux += (fluxScore - this.smoothedFlux) * 0.4;
    this.history[this.index] = this.smoothedFlux;
    this.index = (this.index + 1) % this.history.length;

    const avg = this.history.reduce((sum, value) => sum + value, 0) / this.history.length;
    const variance = this.history.reduce((sum, value) => sum + Math.pow(value - avg, 2), 0) / this.history.length;
    const std = Math.sqrt(variance);
    const thresholdMultiplier = Math.max(0.1, 5 - sensitivity * 4);
    const threshold = Math.max(0.05, avg + std * thresholdMultiplier);
    const isPeak = this.prevSmoothedFlux > threshold && this.prevSmoothedFlux >= this.smoothedFlux;
    const strength = isPeak && this.hold <= 0 && this.prevSmoothedFlux - this.smoothedFlux > 0.0001
      ? Math.min(3, this.prevSmoothedFlux * 3)
      : 0;
    if (strength > 0) this.hold = Math.round(cooldown);
    this.prevSmoothedFlux = this.smoothedFlux;
    return strength;
  }
}

function blendBand(raw: number, rhythm: number): number {
  return clamp01(raw * 0.72 + rhythm * 0.38);
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

