import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { AudioData, DancePlugin, DancePluginConfig, LyricLine } from '@dancingmusic/plugin-sdk';
import { AdaptiveTrigger, SonicAudioMapper, type SonicBands } from './audio';
import { createMapMaterial, type RippleUniform } from './shader';
import {
  DEFAULT_SETTINGS,
  SETTING_SECTIONS,
  SETTINGS_SCHEMA,
  normalizeSettings,
  type SonicTopographySettings,
} from './settings';

interface SongInfo {
  title?: string;
  artist?: string;
  lyrics?: LyricLine[];
}

interface Meteor {
  active: boolean;
  x: number;
  y: number;
  z: number;
  speed: number;
  strength: number;
}

interface TrailParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
}

interface ThemeColors {
  name: string;
  base1: THREE.Color;
  base2: THREE.Color;
  fog: THREE.Color;
  coolCore: THREE.Color;
  coolEdge: THREE.Color;
  warmCore: THREE.Color;
  warmEdge: THREE.Color;
  ripple: THREE.Color;
}

const THEMES: Record<SonicTopographySettings['theme'], ThemeColors> = {
  'ink-wash': {
    name: 'Ink Wash',
    base1: new THREE.Color(1, 1, 1),
    base2: new THREE.Color(0.96, 0.96, 0.96),
    fog: new THREE.Color(1, 1, 1),
    coolCore: new THREE.Color(0, 0, 0),
    coolEdge: new THREE.Color(0.35, 0.35, 0.35),
    warmCore: new THREE.Color(0, 0, 0),
    warmEdge: new THREE.Color(0.35, 0.35, 0.35),
    ripple: new THREE.Color(0.66, 0.74, 0.76),
  },
  nocturnal: {
    name: 'Nocturnal',
    base1: new THREE.Color(0.01, 0.02, 0.04),
    base2: new THREE.Color(0.03, 0.05, 0.09),
    fog: new THREE.Color(0.01, 0.02, 0.04),
    coolCore: new THREE.Color(0.0, 0.3, 1.0),
    coolEdge: new THREE.Color(0.6, 0.2, 1.0),
    warmCore: new THREE.Color(1.0, 0.2, 0.1),
    warmEdge: new THREE.Color(1.0, 0.6, 0.0),
    ripple: new THREE.Color(0.2, 0.9, 1.0),
  },
  'neon-tokyo': {
    name: 'Neon Tokyo',
    base1: new THREE.Color(0.01, 0.005, 0.02),
    base2: new THREE.Color(0.04, 0.01, 0.06),
    fog: new THREE.Color(0.01, 0.005, 0.02),
    coolCore: new THREE.Color(1.0, 0.1, 0.6),
    coolEdge: new THREE.Color(0.6, 0.1, 1.0),
    warmCore: new THREE.Color(0.1, 1.0, 0.8),
    warmEdge: new THREE.Color(0.1, 0.4, 1.0),
    ripple: new THREE.Color(1, 1, 1),
  },
  'cyber-forest': {
    name: 'Cyber Forest',
    base1: new THREE.Color(0.01, 0.02, 0.01),
    base2: new THREE.Color(0.02, 0.05, 0.02),
    fog: new THREE.Color(0.01, 0.02, 0.01),
    coolCore: new THREE.Color(0.1, 1.0, 0.5),
    coolEdge: new THREE.Color(0.05, 0.5, 0.3),
    warmCore: new THREE.Color(0.8, 1.0, 0.1),
    warmEdge: new THREE.Color(0.9, 0.5, 0.1),
    ripple: new THREE.Color(0.6, 1.0, 0.3),
  },
  'minimal-monochrome': {
    name: 'Minimal Monochrome',
    base1: new THREE.Color(0.02, 0.02, 0.02),
    base2: new THREE.Color(0.06, 0.06, 0.06),
    fog: new THREE.Color(0.02, 0.02, 0.02),
    coolCore: new THREE.Color(0.9, 0.9, 0.9),
    coolEdge: new THREE.Color(0.4, 0.4, 0.4),
    warmCore: new THREE.Color(1, 1, 1),
    warmEdge: new THREE.Color(0.7, 0.7, 0.7),
    ripple: new THREE.Color(1, 1, 1),
  },
};

const SPACING = 1.05;
const MAX_RIPPLES = 10;
const MAX_METEORS = 20;
const MAX_PARTICLES = 220;
const CLICK_DRAG_THRESHOLD = 7;
const thumbnailUrl = 'https://cdn.jsdelivr.net/gh/DancingMusic/DancePlugin-SonicTopography@v1.0.2/docs/assets/sonic-topography-cover.webp';

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function fontStack(kind: SonicTopographySettings['lyricFont']): string {
  if (kind === 'serif') return '"Source Han Serif SC","Noto Serif SC","Songti SC",Georgia,serif';
  return '"PingFang SC","Noto Sans SC","Microsoft YaHei",Inter,sans-serif';
}

function createTextTexture(width = 2048, height = 768) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot create lyric canvas');
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx, texture };
}

export default class SonicTopographyPlugin implements DancePlugin {
  config: DancePluginConfig = {
    id: 'sonic-topography',
    name: 'Sonic Topography',
    description: '移植 Sonic Topography 3D 音乐地形：音频驱动柱体、地面 EQ、涟漪、流星和舞台歌词。',
    author: 'DancingMusic',
    version: '1.0.2',
    category: 'geometric',
    price: 0,
    thumbnail: thumbnailUrl,
    rendering: { context: 'webgl' },
    hostOverlay: { showSongCover: false, showSongMetadata: false },
    settingSections: SETTING_SECTIONS,
    settings: SETTINGS_SCHEMA,
  };

  private canvas: HTMLCanvasElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private controls: OrbitControls | null = null;
  private terrain: THREE.InstancedMesh<THREE.BoxGeometry, THREE.ShaderMaterial> | null = null;
  private terrainMaterial: THREE.ShaderMaterial | null = null;
  private meteorMesh: THREE.InstancedMesh<THREE.BoxGeometry, THREE.MeshBasicMaterial> | null = null;
  private particleMesh: THREE.InstancedMesh<THREE.BoxGeometry, THREE.MeshBasicMaterial> | null = null;
  private lyricPlane: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null;
  private lyricCanvas: ReturnType<typeof createTextTexture> | null = null;
  private fog: THREE.Fog | null = null;
  private settings = { ...DEFAULT_SETTINGS };
  private audioMapper = new SonicAudioMapper();
  private pulseTrigger = new AdaptiveTrigger();
  private meteorTrigger = new AdaptiveTrigger();
  private ripples: RippleUniform[] = new Array(MAX_RIPPLES).fill(null).map(() => ({
    pos: new THREE.Vector2(),
    time: -100,
    strength: 0,
    isActive: 0,
    rippleType: 0,
  }));
  private rippleIndex = 0;
  private meteors: Meteor[] = new Array(MAX_METEORS).fill(null).map(() => ({ active: false, x: 0, y: -1000, z: 0, speed: 0, strength: 0 }));
  private meteorIndex = 0;
  private particles: TrailParticle[] = new Array(MAX_PARTICLES).fill(null).map(() => ({
    active: false,
    x: 0,
    y: -1000,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 1,
    scale: 1,
  }));
  private particleIndex = 0;
  private elapsed = 0;
  private currentTime = 0;
  private song: SongInfo = {};
  private gridSize = 0;
  private targetCamera = {
    active: false,
    t: 0,
    fromPosition: new THREE.Vector3(),
    toPosition: new THREE.Vector3(35, 25, 35),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(0, 0, 0),
  };
  private pointerDown: { x: number; y: number; time: number } | null = null;
  private readonly onPointerDown = (event: PointerEvent) => this.handlePointerDown(event);
  private readonly onPointerUp = (event: PointerEvent) => this.handlePointerUp(event);
  private readonly onDoubleClick = () => this.animateCameraHome();

  init(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x010204);
    this.fog = new THREE.Fog(0x010204, 30, 95);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 260);
    this.camera.position.set(35, 25, 35);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x010204, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 120;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.1;
    this.controls.target.set(0, 0, 0);

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 1);
    key.position.set(10, 20, 10);
    this.scene.add(key);

    this.createTerrain(this.settings.gridSize);
    this.createMeteors();
    this.createLyrics();
    this.applyTheme(1);
    this.bindPointerEvents();
    this.resize(canvas.width || canvas.clientWidth || 800, canvas.height || canvas.clientHeight || 600);
  }

  render(audioData: AudioData, deltaTime: number, isPlaying: boolean): void {
    if (!this.renderer || !this.scene || !this.camera || !this.terrainMaterial) return;
    const delta = Math.min(0.05, Math.max(0.001, deltaTime || 1 / 60));
    this.elapsed += delta;

    const bands = this.audioMapper.map(audioData, delta, isPlaying, this.settings);
    this.updateTriggers(audioData, bands, isPlaying);
    this.updateTerrainMaterial(bands, delta);
    this.updateMeteors(delta);
    this.updateParticles(delta);
    this.updateCamera(delta);
    this.updateLyrics(audioData, bands, isPlaying);

    if (this.controls) {
      this.controls.autoRotate = this.settings.autoRotate && !this.targetCamera.active;
      this.controls.autoRotateSpeed = this.settings.rotationSpeed;
      this.controls.update();
    }
    this.renderer.render(this.scene, this.camera);
  }

  resize(width: number, height: number): void {
    if (!this.renderer || !this.camera) return;
    const w = Math.max(1, width || this.canvas?.clientWidth || 800);
    const h = Math.max(1, height || this.canvas?.clientHeight || 600);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  updateSettings(settings: Record<string, unknown>): void {
    const previousGrid = this.settings.gridSize;
    this.settings = normalizeSettings({ ...this.settings, ...settings });
    if (settings.currentSong && typeof settings.currentSong === 'object') this.song = settings.currentSong as SongInfo;
    if (typeof settings.currentTime === 'number') this.currentTime = settings.currentTime;
    if (this.scene && previousGrid !== this.settings.gridSize) this.createTerrain(this.settings.gridSize);
  }

  dispose(): void {
    this.unbindPointerEvents();
    this.controls?.dispose();
    this.terrain?.geometry.dispose();
    this.terrain?.material.dispose();
    this.meteorMesh?.geometry.dispose();
    this.meteorMesh?.material.dispose();
    this.particleMesh?.geometry.dispose();
    this.particleMesh?.material.dispose();
    this.lyricPlane?.geometry.dispose();
    this.lyricPlane?.material.dispose();
    this.lyricCanvas?.texture.dispose();
    this.renderer?.dispose();
    this.canvas = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.terrain = null;
    this.terrainMaterial = null;
    this.meteorMesh = null;
    this.particleMesh = null;
    this.lyricPlane = null;
    this.lyricCanvas = null;
  }

  private createTerrain(gridSize: number): void {
    if (!this.scene) return;
    if (this.terrain) {
      this.scene.remove(this.terrain);
      this.terrain.geometry.dispose();
      this.terrain.material.dispose();
      this.terrain = null;
    }
    this.gridSize = gridSize;
    const count = gridSize * gridSize;
    const geometry = new THREE.BoxGeometry(0.9, 1, 0.9);
    const material = createMapMaterial();
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    const matrix = new THREE.Matrix4();
    const offset = (gridSize * SPACING) / 2;
    let i = 0;
    for (let x = 0; x < gridSize; x++) {
      for (let z = 0; z < gridSize; z++) {
        matrix.makeTranslation(x * SPACING - offset, 0.5, z * SPACING - offset);
        mesh.setMatrixAt(i, matrix);
        i++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    this.scene.add(mesh);
    this.terrain = mesh;
    this.terrainMaterial = material;
  }

  private createMeteors(): void {
    if (!this.scene) return;
    const meteorMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const particleMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.6 });
    this.meteorMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 1.2, 0.4), meteorMaterial, MAX_METEORS);
    this.particleMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), particleMaterial, MAX_PARTICLES);
    this.meteorMesh.frustumCulled = false;
    this.particleMesh.frustumCulled = false;
    this.scene.add(this.meteorMesh, this.particleMesh);
  }

  private createLyrics(): void {
    if (!this.scene) return;
    this.lyricCanvas = createTextTexture();
    const material = new THREE.MeshBasicMaterial({
      map: this.lyricCanvas.texture,
      transparent: true,
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
    });
    this.lyricPlane = new THREE.Mesh(new THREE.PlaneGeometry(18, 6.75), material);
    this.lyricPlane.renderOrder = 50;
    this.scene.add(this.lyricPlane);
  }

  private updateTerrainMaterial(bands: SonicBands, delta: number): void {
    if (!this.terrainMaterial) return;
    const uniforms = this.terrainMaterial.uniforms;
    const theme = THEMES[this.settings.theme] || THEMES.nocturnal;
    const lerpSpeed = Math.min(1, 3 * delta);
    uniforms.uTime.value = this.elapsed;
    uniforms.uSubBass.value = bands.subBass;
    uniforms.uBass.value = bands.bass;
    uniforms.uLowMid.value = bands.lowMid;
    uniforms.uMid.value = bands.mid;
    uniforms.uHighMid.value = bands.highMid;
    uniforms.uPresence.value = bands.presence;
    uniforms.uBrilliance.value = bands.brilliance;
    uniforms.uAir.value = bands.air;
    uniforms.uEnergy.value = bands.energy;
    uniforms.uWarmth.value = bands.warmth;
    uniforms.uBrightness.value = bands.brightness;
    uniforms.uSharpness.value = bands.sharpness;
    uniforms.uSmoothness.value = bands.smoothness;
    uniforms.uDensity.value = bands.density;
    uniforms.uRipples.value = this.ripples;
    uniforms.uBaseColor1.value.lerp(theme.base1, lerpSpeed);
    uniforms.uBaseColor2.value.lerp(theme.base2, lerpSpeed);
    uniforms.uFogColor.value.lerp(theme.fog, lerpSpeed);
    uniforms.uCoolCore.value.lerp(theme.coolCore, lerpSpeed);
    uniforms.uCoolEdge.value.lerp(theme.coolEdge, lerpSpeed);
    uniforms.uWarmCore.value.lerp(theme.warmCore, lerpSpeed);
    uniforms.uWarmEdge.value.lerp(theme.warmEdge, lerpSpeed);
    uniforms.uRippleColor.value.lerp(theme.ripple, lerpSpeed);
    uniforms.uGlowIntensity.value += (this.settings.glowIntensity - uniforms.uGlowIntensity.value) * lerpSpeed;
    if (this.scene) this.scene.background = theme.fog;
    if (this.fog) this.fog.color.lerp(theme.base1, lerpSpeed);
    this.renderer?.setClearColor(theme.fog, 1);
  }

  private updateTriggers(audioData: AudioData, bands: SonicBands, isPlaying: boolean): void {
    if (!isPlaying) return;
    const beatStrength = audioData.rhythm?.beat?.strength ?? (audioData.beatDetected ? 0.75 : 0);
    const pulseStrength = Math.max(
      this.settings.ripples ? this.pulseTrigger.tick(bands.pulseFlux, this.settings.rippleSensitivity, 60) : 0,
      audioData.beatDetected ? beatStrength * 1.3 : 0,
      (audioData.rhythm?.onset?.bass ?? 0) * 1.2,
    );
    if (pulseStrength > 0.12) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * 25;
      this.addRipple(Math.cos(angle) * dist, Math.sin(angle) * dist, Math.min(pulseStrength * 2.4, 4));
    }

    const meteorStrength = this.settings.meteors
      ? Math.max(
        this.meteorTrigger.tick(bands.meteorFlux, this.settings.meteorSensitivity, this.settings.meteorCooldown),
        (audioData.rhythm?.section?.climax ?? 0) * (audioData.rhythm?.onset?.score ?? 0),
      )
      : 0;
    if (meteorStrength > 0.22) this.addMeteor(Math.min(1.8, meteorStrength));
  }

  private addRipple(x: number, z: number, strength: number, white = false): void {
    const ripple = this.ripples[this.rippleIndex];
    ripple.pos.set(x, z);
    ripple.time = this.elapsed;
    ripple.strength = strength;
    ripple.isActive = 1;
    ripple.rippleType = white ? 1 : 0;
    this.rippleIndex = (this.rippleIndex + 1) % this.ripples.length;
  }

  private addMeteor(strength: number): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * 25;
    const meteor = this.meteors[this.meteorIndex];
    meteor.active = true;
    meteor.x = Math.cos(angle) * dist;
    meteor.z = Math.sin(angle) * dist;
    meteor.y = 30 + Math.random() * 10;
    meteor.speed = 1 + Math.random() * 0.5 + strength * 1.5;
    meteor.strength = strength;
    this.meteorIndex = (this.meteorIndex + 1) % this.meteors.length;
  }

  private spawnParticle(x: number, y: number, z: number, speedMultiplier: number): void {
    const p = this.particles[this.particleIndex];
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 1.5;
    p.y = y + (Math.random() - 0.5) * 1.5;
    p.z = z + (Math.random() - 0.5) * 1.5;
    p.vx = (Math.random() - 0.5) * 2;
    p.vy = Math.random() * 2 + speedMultiplier * 10;
    p.vz = (Math.random() - 0.5) * 2;
    p.life = 0;
    p.maxLife = 0.5 + Math.random() * 0.5;
    p.scale = Math.random() * 0.6 + 0.2;
    this.particleIndex = (this.particleIndex + 1) % this.particles.length;
  }

  private updateMeteors(delta: number): void {
    if (!this.meteorMesh) return;
    const matrix = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const material = this.meteorMesh.material;
    const theme = THEMES[this.settings.theme] || THEMES.nocturnal;
    material.color.copy(theme.warmCore).lerp(new THREE.Color(0xffffff), 0.7);

    for (let i = 0; i < this.meteors.length; i++) {
      const meteor = this.meteors[i];
      if (!meteor.active) {
        pos.set(0, -1000, 0);
        scale.set(0, 0, 0);
      } else {
        meteor.y -= meteor.speed * 60 * delta;
        if (meteor.y <= 0) {
          meteor.active = false;
          this.addRipple(meteor.x, meteor.z, Math.min(meteor.strength, 1.2), true);
          for (let j = 0; j < 10; j++) this.spawnParticle(meteor.x, 0.5, meteor.z, meteor.speed * 1.5);
        }
        pos.set(meteor.x, Math.max(0, meteor.y), meteor.z);
        scale.set(1.5, 1.5, 1.5);
        if (meteor.y > 0 && Math.random() > 0.3) this.spawnParticle(meteor.x, meteor.y, meteor.z, meteor.speed * 0.2);
      }
      matrix.compose(pos, quat, scale);
      this.meteorMesh.setMatrixAt(i, matrix);
    }
    this.meteorMesh.instanceMatrix.needsUpdate = true;
  }

  private updateParticles(delta: number): void {
    if (!this.particleMesh) return;
    const matrix = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const theme = THEMES[this.settings.theme] || THEMES.nocturnal;
    this.particleMesh.material.color.copy(theme.warmCore).lerp(new THREE.Color(0xffffff), 0.7);
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) {
        pos.set(0, -1000, 0);
        scale.set(0, 0, 0);
      } else {
        p.life += delta;
        if (p.life >= p.maxLife) {
          p.active = false;
          scale.set(0, 0, 0);
        } else {
          p.x += p.vx * delta * 10;
          p.y += p.vy * delta * 10;
          p.z += p.vz * delta * 10;
          const size = p.scale * (1 - p.life / p.maxLife);
          pos.set(p.x, p.y, p.z);
          scale.set(size, size, size);
        }
      }
      matrix.compose(pos, quat, scale);
      this.particleMesh.setMatrixAt(i, matrix);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
  }

  private updateCamera(delta: number): void {
    if (!this.camera || !this.controls || !this.targetCamera.active) return;
    this.targetCamera.t = Math.min(1, this.targetCamera.t + delta / 0.75);
    const k = 1 - Math.pow(1 - this.targetCamera.t, 3);
    this.camera.position.copy(this.targetCamera.fromPosition).lerp(this.targetCamera.toPosition, k);
    this.controls.target.copy(this.targetCamera.fromTarget).lerp(this.targetCamera.toTarget, k);
    if (this.targetCamera.t >= 1) this.targetCamera.active = false;
  }

  private updateLyrics(audioData: AudioData, bands: SonicBands, isPlaying: boolean): void {
    if (!this.lyricPlane || !this.lyricCanvas || !this.camera) return;
    if (this.settings.lyricsStyle === 'hidden' || !this.song.lyrics?.length) {
      this.lyricPlane.visible = false;
      return;
    }
    this.lyricPlane.visible = true;
    const lyrics = this.song.lyrics;
    let activeIndex = -1;
    for (let i = 0; i < lyrics.length; i++) {
      if (this.currentTime >= lyrics[i].time - 0.2) activeIndex = i;
      else break;
    }
    const active = lyrics[Math.max(0, activeIndex)] || lyrics[0];
    const next = lyrics[Math.max(0, activeIndex + 1)];
    const start = active?.time ?? 0;
    const span = Math.max(0.8, (next?.time ?? start + 4) - start);
    const progress = clamp01((this.currentTime - start) / span);
    const { ctx, canvas, texture } = this.lyricCanvas;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.globalAlpha = isPlaying ? 1 : 0.4;
    const theme = THEMES[this.settings.theme] || THEMES.nocturnal;
    const accent = `#${theme.ripple.getHexString()}`;
    const glow = this.settings.lyricGlow || accent;
    const activeSize = this.settings.lyricSize;
    const inactiveSize = Math.max(16, activeSize * 0.56);
    const family = fontStack(this.settings.lyricFont);

    if (this.settings.lyricsStyle === 'bounce') {
      const scale = 1 + Math.max(audioData.rhythm?.bands?.sub ?? 0, bands.bass) * 0.15;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.scale(scale, scale);
      ctx.font = `900 ${activeSize * 1.25}px ${family}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawKaraokeText(ctx, active.text, 0, 0, progress, this.settings.lyricColor, this.settings.lyricKaraoke, glow);
    } else {
      const centerY = canvas.height * 0.5;
      const left = canvas.width * 0.16;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(0,0,0,0.78)';
      ctx.lineWidth = 7;
      for (let i = Math.max(0, activeIndex - 4); i <= Math.min(lyrics.length - 1, activeIndex + 5); i++) {
        const line = lyrics[i];
        const offset = i - Math.max(0, activeIndex);
        const isActive = i === activeIndex || (activeIndex < 0 && i === 0);
        const y = centerY + offset * activeSize * 1.42;
        ctx.font = `${isActive ? 900 : 500} ${isActive ? activeSize : inactiveSize}px ${family}`;
        ctx.globalAlpha = isActive ? 1 : (i < activeIndex ? 0.42 : 0.52);
        if (isActive) drawKaraokeText(ctx, line.text, left, y, progress, this.settings.lyricColor, this.settings.lyricKaraoke, glow);
        else {
          ctx.fillStyle = this.settings.lyricColor;
          ctx.shadowBlur = 4;
          ctx.shadowColor = 'rgba(0,0,0,0.9)';
          ctx.strokeText(line.text, left, y);
          ctx.fillText(line.text, left, y);
        }
      }
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = accent;
      ctx.fillRect(left - 36, canvas.height * 0.13, 2, canvas.height * 0.74);
    }
    ctx.restore();
    texture.needsUpdate = true;

    const distance = 18;
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    right.setFromMatrixColumn(this.camera.matrixWorld, 0);
    up.setFromMatrixColumn(this.camera.matrixWorld, 1);
    const xOffset = this.settings.lyricsPosition === 'left' ? -7.5 : this.settings.lyricsPosition === 'right' ? 7.5 : 0;
    const yOffset = this.settings.lyricsStyle === 'bounce' ? 0 : -0.3;
    this.lyricPlane.position.copy(this.camera.position)
      .add(forward.multiplyScalar(distance))
      .add(right.multiplyScalar(xOffset))
      .add(up.multiplyScalar(yOffset));
    this.lyricPlane.quaternion.copy(this.camera.quaternion);
  }

  private bindPointerEvents(): void {
    if (!this.canvas) return;
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('dblclick', this.onDoubleClick);
  }

  private unbindPointerEvents(): void {
    if (!this.canvas) return;
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('dblclick', this.onDoubleClick);
  }

  private handlePointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.pointerDown = { x: event.clientX, y: event.clientY, time: performance.now() };
  }

  private handlePointerUp(event: PointerEvent): void {
    if (event.button !== 0 || !this.pointerDown || !this.canvas || !this.camera) return;
    const dx = event.clientX - this.pointerDown.x;
    const dy = event.clientY - this.pointerDown.y;
    const moved = Math.hypot(dx, dy);
    const duration = performance.now() - this.pointerDown.time;
    this.pointerDown = null;
    if (moved > CLICK_DRAG_THRESHOLD) return;
    const rect = this.canvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -(((event.clientY - rect.top) / rect.height) * 2 - 1),
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(mouse, this.camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const point = new THREE.Vector3();
    if (ray.ray.intersectPlane(plane, point)) {
      const strength = Math.min(0.2 + (duration / 1000) * 2.8, 3);
      this.addRipple(point.x, point.z, strength);
    }
  }

  private animateCameraHome(): void {
    if (!this.camera || !this.controls) return;
    this.targetCamera.active = true;
    this.targetCamera.t = 0;
    this.targetCamera.fromPosition.copy(this.camera.position);
    this.targetCamera.fromTarget.copy(this.controls.target);
    this.targetCamera.toPosition.set(35, 25, 35);
    this.targetCamera.toTarget.set(0, 0, 0);
  }

  private applyTheme(force = 0): void {
    if (!this.terrainMaterial) return;
    const theme = THEMES[this.settings.theme] || THEMES.nocturnal;
    const uniforms = this.terrainMaterial.uniforms;
    const mix = force || 1;
    uniforms.uBaseColor1.value.lerp(theme.base1, mix);
    uniforms.uBaseColor2.value.lerp(theme.base2, mix);
    uniforms.uFogColor.value.lerp(theme.fog, mix);
    uniforms.uCoolCore.value.lerp(theme.coolCore, mix);
    uniforms.uCoolEdge.value.lerp(theme.coolEdge, mix);
    uniforms.uWarmCore.value.lerp(theme.warmCore, mix);
    uniforms.uWarmEdge.value.lerp(theme.warmEdge, mix);
    uniforms.uRippleColor.value.lerp(theme.ripple, mix);
  }
}

function drawKaraokeText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  progress: number,
  base: string,
  accent: string,
  glow: string,
): void {
  const chars = Array.from(text || '');
  const fadeWindow = Math.max(3, chars.length * 0.15);
  const currentFloatIndex = progress * (chars.length + fadeWindow);
  let cursor = x;
  const centered = ctx.textAlign === 'center';
  const totalWidth = chars.reduce((sum, char) => sum + ctx.measureText(char).width, 0);
  if (centered) cursor -= totalWidth / 2;
  ctx.shadowBlur = 24;
  ctx.shadowColor = glow;
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];
    const width = ctx.measureText(char).width;
    const diff = currentFloatIndex - i;
    const mix = diff >= fadeWindow ? 1 : diff <= 0 ? 0 : diff / fadeWindow;
    ctx.fillStyle = mix > 0.5 ? accent : base;
    ctx.strokeStyle = 'rgba(0,0,0,0.82)';
    ctx.lineWidth = 8;
    ctx.strokeText(char, cursor, y);
    ctx.fillText(char, cursor, y);
    cursor += width;
  }
}
