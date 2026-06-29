import type { DancePluginConfig } from '@dancingmusic/plugin-sdk';

export type GroundBandId =
  | 'subBass'
  | 'bass'
  | 'lowMid'
  | 'mid'
  | 'highMid'
  | 'presence'
  | 'brilliance'
  | 'air';

export interface SonicTopographySettings {
  theme: 'nocturnal' | 'neon-tokyo' | 'cyber-forest' | 'minimal-monochrome' | 'ink-wash';
  gridSize: number;
  autoRotate: boolean;
  rotationSpeed: number;
  motionSpeed: number;
  glowIntensity: number;
  subBassEq: number;
  bassEq: number;
  lowMidEq: number;
  midEq: number;
  highMidEq: number;
  presenceEq: number;
  brillianceEq: number;
  airEq: number;
  ripples: boolean;
  rippleSensitivity: number;
  meteors: boolean;
  meteorSensitivity: number;
  meteorCooldown: number;
  lyricsStyle: 'timeline' | 'bounce' | 'hidden';
  lyricsPosition: 'left' | 'center' | 'right';
  lyricSize: number;
  lyricFont: 'sans' | 'serif';
  lyricColor: string;
  lyricGlow: string;
  lyricKaraoke: string;
}

export const DEFAULT_SETTINGS: SonicTopographySettings = {
  theme: 'nocturnal',
  gridSize: 160,
  autoRotate: true,
  rotationSpeed: 0.5,
  motionSpeed: 50,
  glowIntensity: 1,
  subBassEq: 50,
  bassEq: 50,
  lowMidEq: 50,
  midEq: 50,
  highMidEq: 50,
  presenceEq: 50,
  brillianceEq: 50,
  airEq: 50,
  ripples: true,
  rippleSensitivity: 0.15,
  meteors: true,
  meteorSensitivity: 0.45,
  meteorCooldown: 241,
  lyricsStyle: 'timeline',
  lyricsPosition: 'left',
  lyricSize: 34,
  lyricFont: 'serif',
  lyricColor: '#ffffff',
  lyricGlow: '#38bdf8',
  lyricKaraoke: '#22d3ee',
};

export const SETTING_SECTIONS = [
  { id: 'scene', label: '场景', order: 10, defaultOpen: true },
  { id: 'ground', label: '地面 EQ', order: 20, defaultOpen: true },
  { id: 'triggers', label: '触发', order: 30, defaultOpen: false },
  { id: 'lyrics', label: '歌词', order: 40, defaultOpen: false },
] satisfies NonNullable<DancePluginConfig['settingSections']>;

export const SETTINGS_SCHEMA = {
  theme: {
    type: 'select',
    label: '主题',
    default: DEFAULT_SETTINGS.theme,
    section: 'scene',
    order: 10,
    options: [
      { label: 'Nocturnal', value: 'nocturnal' },
      { label: 'Neon Tokyo', value: 'neon-tokyo' },
      { label: 'Cyber Forest', value: 'cyber-forest' },
      { label: 'Minimal Monochrome', value: 'minimal-monochrome' },
      { label: 'Ink Wash', value: 'ink-wash' },
    ],
  },
  gridSize: { type: 'number', label: '地形密度', default: DEFAULT_SETTINGS.gridSize, min: 80, max: 180, step: 4, section: 'scene', order: 20 },
  autoRotate: { type: 'boolean', label: '自动旋转', default: DEFAULT_SETTINGS.autoRotate, section: 'scene', order: 30 },
  rotationSpeed: { type: 'number', label: '旋转速度', default: DEFAULT_SETTINGS.rotationSpeed, min: 0, max: 2, step: 0.05, section: 'scene', order: 40 },
  motionSpeed: { type: 'number', label: '起伏速度', default: DEFAULT_SETTINGS.motionSpeed, min: 0, max: 100, step: 1, section: 'scene', order: 50 },
  glowIntensity: { type: 'number', label: '发光强度', default: DEFAULT_SETTINGS.glowIntensity, min: 0.4, max: 2.2, step: 0.05, section: 'scene', order: 60 },
  subBassEq: { type: 'number', label: 'SUB BASS / 中心抬升', default: 50, min: 0, max: 100, step: 1, section: 'ground', order: 10 },
  bassEq: { type: 'number', label: 'BASS / 低频重量', default: 50, min: 0, max: 100, step: 1, section: 'ground', order: 20 },
  lowMidEq: { type: 'number', label: 'LOW MID / 慢波流动', default: 50, min: 0, max: 100, step: 1, section: 'ground', order: 30 },
  midEq: { type: 'number', label: 'MID / 方向流', default: 50, min: 0, max: 100, step: 1, section: 'ground', order: 40 },
  highMidEq: { type: 'number', label: 'HIGH MID / 尖峰', default: 50, min: 0, max: 100, step: 1, section: 'ground', order: 50 },
  presenceEq: { type: 'number', label: 'PRESENCE / 闪光触发', default: 50, min: 0, max: 100, step: 1, section: 'ground', order: 60 },
  brillianceEq: { type: 'number', label: 'BRILLIANCE / 边缘微闪', default: 50, min: 0, max: 100, step: 1, section: 'ground', order: 70 },
  airEq: { type: 'number', label: 'AIR / 空气颗粒', default: 50, min: 0, max: 100, step: 1, section: 'ground', order: 80 },
  ripples: { type: 'boolean', label: '低频涟漪', default: DEFAULT_SETTINGS.ripples, section: 'triggers', order: 10 },
  rippleSensitivity: { type: 'number', label: '涟漪灵敏度', default: DEFAULT_SETTINGS.rippleSensitivity, min: 0.05, max: 0.8, step: 0.01, section: 'triggers', order: 20 },
  meteors: { type: 'boolean', label: '高频流星', default: DEFAULT_SETTINGS.meteors, section: 'triggers', order: 30 },
  meteorSensitivity: { type: 'number', label: '流星灵敏度', default: DEFAULT_SETTINGS.meteorSensitivity, min: 0.05, max: 0.9, step: 0.01, section: 'triggers', order: 40 },
  meteorCooldown: { type: 'number', label: '流星冷却帧', default: DEFAULT_SETTINGS.meteorCooldown, min: 20, max: 300, step: 1, section: 'triggers', order: 50 },
  lyricsStyle: {
    type: 'select',
    label: '歌词样式',
    default: DEFAULT_SETTINGS.lyricsStyle,
    section: 'lyrics',
    order: 10,
    options: [
      { label: '时间线', value: 'timeline' },
      { label: '动态跳动', value: 'bounce' },
      { label: '隐藏', value: 'hidden' },
    ],
  },
  lyricsPosition: {
    type: 'select',
    label: '歌词位置',
    default: DEFAULT_SETTINGS.lyricsPosition,
    section: 'lyrics',
    order: 20,
    options: [
      { label: '左侧', value: 'left' },
      { label: '居中', value: 'center' },
      { label: '右侧', value: 'right' },
    ],
  },
  lyricSize: { type: 'number', label: '歌词字号', default: DEFAULT_SETTINGS.lyricSize, min: 22, max: 72, step: 1, section: 'lyrics', order: 30 },
  lyricFont: {
    type: 'select',
    label: '歌词字体',
    default: DEFAULT_SETTINGS.lyricFont,
    section: 'lyrics',
    order: 40,
    options: [
      { label: '黑体', value: 'sans' },
      { label: '宋体', value: 'serif' },
    ],
  },
  lyricColor: { type: 'color', label: '歌词颜色', default: DEFAULT_SETTINGS.lyricColor, section: 'lyrics', order: 50 },
  lyricGlow: { type: 'color', label: '歌词辉光', default: DEFAULT_SETTINGS.lyricGlow, section: 'lyrics', order: 60 },
  lyricKaraoke: { type: 'color', label: '歌词高亮', default: DEFAULT_SETTINGS.lyricKaraoke, section: 'lyrics', order: 70 },
} satisfies NonNullable<DancePluginConfig['settings']>;

export const GROUND_BANDS: Array<[GroundBandId, keyof SonicTopographySettings]> = [
  ['subBass', 'subBassEq'],
  ['bass', 'bassEq'],
  ['lowMid', 'lowMidEq'],
  ['mid', 'midEq'],
  ['highMid', 'highMidEq'],
  ['presence', 'presenceEq'],
  ['brilliance', 'brillianceEq'],
  ['air', 'airEq'],
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function numberSetting(value: unknown, fallback: number, min: number, max: number): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? clamp(numeric, min, max) : fallback;
}

function booleanSetting(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function selectSetting<T extends string>(value: unknown, fallback: T, allowed: readonly T[]): T {
  return allowed.includes(value as T) ? value as T : fallback;
}

function colorSetting(value: unknown, fallback: string): string {
  const color = String(value || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;
}

export function normalizeSettings(input: Record<string, unknown> = {}): SonicTopographySettings {
  return {
    theme: selectSetting(input.theme, DEFAULT_SETTINGS.theme, ['nocturnal', 'neon-tokyo', 'cyber-forest', 'minimal-monochrome', 'ink-wash']),
    gridSize: Math.round(numberSetting(input.gridSize, DEFAULT_SETTINGS.gridSize, 80, 180) / 4) * 4,
    autoRotate: booleanSetting(input.autoRotate, DEFAULT_SETTINGS.autoRotate),
    rotationSpeed: numberSetting(input.rotationSpeed, DEFAULT_SETTINGS.rotationSpeed, 0, 2),
    motionSpeed: numberSetting(input.motionSpeed, DEFAULT_SETTINGS.motionSpeed, 0, 100),
    glowIntensity: numberSetting(input.glowIntensity, DEFAULT_SETTINGS.glowIntensity, 0.4, 2.2),
    subBassEq: numberSetting(input.subBassEq, DEFAULT_SETTINGS.subBassEq, 0, 100),
    bassEq: numberSetting(input.bassEq, DEFAULT_SETTINGS.bassEq, 0, 100),
    lowMidEq: numberSetting(input.lowMidEq, DEFAULT_SETTINGS.lowMidEq, 0, 100),
    midEq: numberSetting(input.midEq, DEFAULT_SETTINGS.midEq, 0, 100),
    highMidEq: numberSetting(input.highMidEq, DEFAULT_SETTINGS.highMidEq, 0, 100),
    presenceEq: numberSetting(input.presenceEq, DEFAULT_SETTINGS.presenceEq, 0, 100),
    brillianceEq: numberSetting(input.brillianceEq, DEFAULT_SETTINGS.brillianceEq, 0, 100),
    airEq: numberSetting(input.airEq, DEFAULT_SETTINGS.airEq, 0, 100),
    ripples: booleanSetting(input.ripples, DEFAULT_SETTINGS.ripples),
    rippleSensitivity: numberSetting(input.rippleSensitivity, DEFAULT_SETTINGS.rippleSensitivity, 0.05, 0.8),
    meteors: booleanSetting(input.meteors, DEFAULT_SETTINGS.meteors),
    meteorSensitivity: numberSetting(input.meteorSensitivity, DEFAULT_SETTINGS.meteorSensitivity, 0.05, 0.9),
    meteorCooldown: numberSetting(input.meteorCooldown, DEFAULT_SETTINGS.meteorCooldown, 20, 300),
    lyricsStyle: selectSetting(input.lyricsStyle, DEFAULT_SETTINGS.lyricsStyle, ['timeline', 'bounce', 'hidden']),
    lyricsPosition: selectSetting(input.lyricsPosition, DEFAULT_SETTINGS.lyricsPosition, ['left', 'center', 'right']),
    lyricSize: numberSetting(input.lyricSize, DEFAULT_SETTINGS.lyricSize, 22, 72),
    lyricFont: selectSetting(input.lyricFont, DEFAULT_SETTINGS.lyricFont, ['sans', 'serif']),
    lyricColor: colorSetting(input.lyricColor, DEFAULT_SETTINGS.lyricColor),
    lyricGlow: colorSetting(input.lyricGlow, DEFAULT_SETTINGS.lyricGlow),
    lyricKaraoke: colorSetting(input.lyricKaraoke, DEFAULT_SETTINGS.lyricKaraoke),
  };
}

export function applyGroundEq(value: number, eq: number): number {
  const delta = (eq - 50) / 50;
  if (delta >= 0) return clamp(value * (1 + delta * 1.8), 0, 1);
  const dullness = Math.abs(delta);
  return clamp(Math.max(0, value - dullness * 0.35) * (1 - dullness * 0.35), 0, 1);
}

