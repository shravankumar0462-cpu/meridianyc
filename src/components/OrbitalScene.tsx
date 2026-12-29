import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  Radio,
  ArrowUpRight,
  Lock,
} from 'lucide-react';
import { canAccessFeature, type FeatureKey, type SubscriptionTier } from '../utils/entitlements';
import { PageSkeleton } from './PageSkeleton';

type CameraPresetKey = 'overview' | 'station' | 'swarm' | 'launch' | 'ocean';

interface PresetConfig {
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  trackNumbers: number[];
  ventures: string;
  detail: string;
}

const CAMERA_PRESETS: Record<CameraPresetKey, PresetConfig> = {
  overview: {
    label: 'Overview',
    position: [13.5, 6.8, 16.5],
    target: [0, 0.5, 0],
    trackNumbers: [1, 24, 30, 31, 40, 43],
    ventures: '#1, #24, #30, #31, #40, #43',
    detail:
      'Integrated orbital fabrication, offshore compute, reusable launch cadence, optical relays, and swarm defense.',
  },
  station: {
    label: 'Station',
    position: [6.4, 4.2, 6.8],
    target: [0, 2.2, 0],
    trackNumbers: [30, 31, 32],
    ventures: '#30 Space Manufacturing · #31 Space Computing',
    detail:
      'Microgravity optical fabrication hub with truss-braced solar arrays, thermal foil collars, and radiation-hardened compute dome.',
  },
  swarm: {
    label: 'Swarm',
    position: [-9.2, 5.4, 9.8],
    target: [0, 2.2, 0],
    trackNumbers: [40, 22, 14],
    ventures: '#40 Drone Swarm Defense · #22 Next-Gen Defense',
    detail:
      '36 autonomous counter-UAS interceptors patrolling dual inclined orbital and atmospheric perimeters.',
  },
  launch: {
    label: 'Launch',
    position: [9.8, 1.8, 6.2],
    target: [5.4, 0.3, -2.5],
    trackNumbers: [1, 34, 49],
    ventures: '#1 Cheap Space Access · #34 Rapid Manufacturing',
    detail:
      'Reusable stainless heavy booster ascending along a continuous parabolic corridor above its autonomous ocean landing deck.',
  },
  ocean: {
    label: 'Ocean Node',
    position: [-2.1, 0.55, 9.4],
    target: [-4.8, -1.65, 4.4],
    trackNumbers: [24, 9, 33],
    ventures: '#24 Floating Data Centers · #9 Data Center Supply',
    detail:
      'Deep-sea liquid-cooled compute barge with twin heat-exchanger towers, helipad deck, intake risers, and orbital laser uplink.',
  },
};

const _vec3 = new THREE.Vector3();
const _targetVec = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createEarthTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#16273d');
    grad.addColorStop(0.28, '#0c1a2e');
    grad.addColorStop(0.55, '#081322');
    grad.addColorStop(0.8, '#0d1d31');
    grad.addColorStop(1, '#16263a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle atmospheric cloud bands
    ctx.fillStyle = 'rgba(180, 212, 245, 0.055)';
    for (let i = 0; i < 34; i++) {
      const cx = (i * 197) % 1024;
      const cy = 50 + ((i * 89) % 410);
      const rx = 60 + ((i * 37) % 105);
      const ry = 7 + ((i * 13) % 16);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, ((i % 5) - 2) * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }

    const continents: Array<Array<[number, number, number, number, number]>> = [
      [[210, 155, 76, 42, -0.18], [248, 195, 42, 34, 0.25], [176, 132, 38, 22, 0.1]],
      [[296, 305, 38, 62, 0.18], [282, 264, 28, 26, -0.1]],
      [[520, 148, 72, 32, -0.08], [620, 156, 98, 44, 0.05], [730, 182, 74, 38, 0.2], [795, 168, 44, 26, -0.2]],
      [[532, 262, 54, 68, 0.08], [552, 218, 46, 30, -0.15]],
      [[826, 336, 48, 30, 0.12]],
    ];
    for (const cluster of continents) {
      ctx.fillStyle = '#1b2634';
      for (const [cx, cy, rx, ry, rot] of cluster) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#263242';
      for (const [cx, cy, rx, ry, rot] of cluster) {
        ctx.beginPath();
        ctx.ellipse(cx + 3, cy - 2, rx * 0.78, ry * 0.76, rot, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const hubs: Array<[number, number]> = [
      [190, 158], [218, 168], [244, 186], [230, 148], [262, 200],
      [296, 280], [312, 318], [505, 152], [534, 146], [562, 162],
      [540, 224], [556, 258], [648, 174], [696, 188], [748, 182],
      [784, 174], [818, 338], [848, 344],
    ];
    let seed = 4219;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (const [hx, hy] of hubs) {
      for (let j = 0; j < 9; j++) {
        const px = hx + (rand() - 0.5) * 30;
        const py = hy + (rand() - 0.5) * 20;
        const r = 0.7 + rand() * 1.15;
        ctx.fillStyle = `rgba(255, 164, 98, ${(0.32 + rand() * 0.52).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createSolarTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 128);
    grad.addColorStop(0, '#0f1b2e');
    grad.addColorStop(0.5, '#193052');
    grad.addColorStop(1, '#101d30');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = 'rgba(242, 178, 108, 0.45)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
    for (let y = 0; y <= 128; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createHelipadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#252c36';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#f29f4b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(64, 64, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f4f5f7';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', 64, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBrushedMetalBump(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y++) {
      const shade = 112 + Math.floor(Math.sin(y * 1.7) * 14 + (y % 3) * 6);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 128, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

interface OrbitalSceneProps {
  onOpenVentureByNumber?: (num: number) => void;
  tier?: SubscriptionTier;
  onTriggerPaywall?: (feature: FeatureKey) => void;
}

export function OrbitalScene({
  onOpenVentureByNumber,
  tier = 'free',
  onTriggerPaywall,
}: OrbitalSceneProps) {
  const canControlAll = canAccessFeature(tier, 'orbital-full');
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<CameraPresetKey>('overview');
  const [exploded, setExploded] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [showLinks, setShowLinks] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [sceneReady, setSceneReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const controlsStateRef = useRef({
    preset: 'overview' as CameraPresetKey,
    transitionActive: false,
    explodedTarget: 0,
    speed: 1,
    playing: true,
    showLinks: true,
  });

  useEffect(() => {
    controlsStateRef.current.explodedTarget = exploded;
  }, [exploded]);

  useEffect(() => {
    controlsStateRef.current.speed = speed;
  }, [speed]);

  useEffect(() => {
    controlsStateRef.current.playing = playing;
  }, [playing]);

  useEffect(() => {
    controlsStateRef.current.showLinks = showLinks;
  }, [showLinks]);

  const selectPreset = (key: CameraPresetKey) => {
    if (key !== 'overview' && !canControlAll) {
      onTriggerPaywall?.('orbital-full');
      return;
    }
    setPreset(key);
    controlsStateRef.current.preset = key;
    controlsStateRef.current.transitionActive = true;
  };

  const resetView = () => {
    setExploded(0);
    setSpeed(1);
    setPlaying(true);
    setShowLinks(true);
    setPreset('overview');
    controlsStateRef.current.preset = 'overview';
    controlsStateRef.current.explodedTarget = 0;
    controlsStateRef.current.speed = 1;
    controlsStateRef.current.playing = true;
    controlsStateRef.current.showLinks = true;
    controlsStateRef.current.transitionActive = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser environment.');
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight - 64;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('data-testid', 'orbital-webgl-canvas');
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);
    const readyTimer = window.setTimeout(() => setSceneReady(true), 220);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Graphics context paused. Reload to restore 3D scene.');
    };
    const onContextRestored = () => setWebglError(null);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070a10);
    scene.fog = new THREE.FogExp2(0x070a10, 0.015);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 220);
    camera.position.set(...CAMERA_PRESETS.overview.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.2;
    controls.maxDistance = 36;
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.addEventListener('start', () => {
      controlsStateRef.current.transitionActive = false;
    });

    // Studio PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Warm key / cool fill / rim lighting rig
    const hemiLight = new THREE.HemisphereLight(0x90b4ea, 0x181c26, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe7c4, 2.55);
    keyLight.position.set(14, 13, 11);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -14;
      keyLight.shadow.camera.right = 14;
      keyLight.shadow.camera.top = 14;
      keyLight.shadow.camera.bottom = -14;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 42;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x568bd0, 1.3);
    rimLight.position.set(-14, 7, -12);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const earthTex = createEarthTexture(maxAniso);
    const solarTex = createSolarTexture(maxAniso);
    const helipadTex = createHelipadTexture();
    const bumpTex = createBrushedMetalBump();

    // Materials
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0xc9d0da,
      metalness: 0.86,
      roughness: 0.25,
      bumpMap: bumpTex,
      bumpScale: 0.014,
    });
    const darkGraphiteMat = new THREE.MeshStandardMaterial({
      color: 0x28303d,
      metalness: 0.68,
      roughness: 0.52,
      bumpMap: bumpTex,
      bumpScale: 0.018,
    });
    const kaptonGoldMat = new THREE.MeshStandardMaterial({
      color: 0xd9a03d,
      metalness: 0.9,
      roughness: 0.26,
    });
    const accentAmberMat = new THREE.MeshStandardMaterial({
      color: 0xf26522,
      emissive: 0xa6350d,
      emissiveIntensity: 0.72,
      metalness: 0.28,
      roughness: 0.34,
    });
    const beaconCyanMat = new THREE.MeshBasicMaterial({ color: 0x5cc9ff });
    const solarPanelMat = new THREE.MeshStandardMaterial({
      map: solarTex,
      color: 0xffffff,
      metalness: 0.48,
      roughness: 0.2,
    });
    const glassDomeMat = new THREE.MeshPhysicalMaterial({
      color: 0xa8cef5,
      metalness: 0.08,
      roughness: 0.1,
      transparent: true,
      opacity: 0.46,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const linkBeamMat = new THREE.MeshBasicMaterial({
      color: 0xf28246,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cyanLinkMat = new THREE.MeshBasicMaterial({
      color: 0x56b6f5,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Earth Globe + Dual Atmospheric Rim
    const earthGroup = new THREE.Group();
    earthGroup.position.set(0, -15.4, -6.4);
    const earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(11.4, 56, 38),
      new THREE.MeshStandardMaterial({
        map: earthTex,
        color: 0xffffff,
        roughness: 0.82,
        metalness: 0.1,
      })
    );
    earthGroup.add(earthMesh);

    const innerAtmo = new THREE.Mesh(
      new THREE.SphereGeometry(11.78, 48, 32),
      new THREE.MeshBasicMaterial({
        color: 0x4b94e6,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    const outerAtmo = new THREE.Mesh(
      new THREE.SphereGeometry(12.25, 42, 28),
      new THREE.MeshBasicMaterial({
        color: 0xe68449,
        transparent: true,
        opacity: 0.06,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    earthGroup.add(innerAtmo, outerAtmo);
    scene.add(earthGroup);

    // Orbital Station (Composite Multi-Part Manufacturing & Compute Hub: #30, #31)
    const stationGroup = new THREE.Group();
    stationGroup.position.set(0, 2.2, 0);

    const coreHull = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 3.8, 18), titaniumMat);
    coreHull.rotation.z = Math.PI / 2;
    stationGroup.add(coreHull);

    // Kapton foil thermal collar bands
    for (const bx of [-1.2, 0, 1.2]) {
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.81, 0.055, 10, 28),
        bx === 0 ? accentAmberMat : kaptonGoldMat
      );
      collar.rotation.y = Math.PI / 2;
      collar.position.x = bx;
      stationGroup.add(collar);
    }

    const hubRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.14, 14, 36), darkGraphiteMat);
    hubRing.rotation.y = Math.PI / 2;
    stationGroup.add(hubRing);

    const fabPodLeft = new THREE.Group();
    const podL = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 1.55, 16), darkGraphiteMat);
    podL.rotation.z = Math.PI / 2;
    const capL = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 12), titaniumMat);
    capL.position.x = -0.78;
    const dockCollarL = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 10, 24), kaptonGoldMat);
    dockCollarL.rotation.y = Math.PI / 2;
    dockCollarL.position.x = 0.7;
    const accentL = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 10, 24), accentAmberMat);
    accentL.rotation.y = Math.PI / 2;
    accentL.position.x = -0.35;
    const beaconL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), beaconCyanMat);
    beaconL.position.set(-1.32, 0, 0);
    fabPodLeft.add(podL, capL, dockCollarL, accentL, beaconL);
    fabPodLeft.position.set(-2.55, 0, 0);
    stationGroup.add(fabPodLeft);

    const fabPodRight = fabPodLeft.clone();
    fabPodRight.rotation.y = Math.PI;
    fabPodRight.position.set(2.55, 0, 0);
    stationGroup.add(fabPodRight);

    const computeDome = new THREE.Group();
    const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.76, 0.45, 18), darkGraphiteMat);
    const domeGlass = new THREE.Mesh(
      new THREE.SphereGeometry(0.57, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      glassDomeMat
    );
    domeGlass.position.y = 0.2;
    const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.27, 0), accentAmberMat);
    innerCore.position.y = 0.44;
    const innerHalo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.025, 8, 24), beaconCyanMat);
    innerHalo.rotation.x = Math.PI / 2;
    innerHalo.position.y = 0.44;
    computeDome.add(domeBase, domeGlass, innerCore, innerHalo);
    computeDome.position.set(0, 0.88, 0);
    stationGroup.add(computeDome);

    // Truss-braced solar array wings
    function buildSolarWing(zSign: 1 | -1): THREE.Group {
      const wing = new THREE.Group();
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 5.5), titaniumMat);
      wing.add(boom);

      // Cross-brace struts
      for (const bz of [-2.0, -0.7, 0.7, 2.0]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.07, 0.07), darkGraphiteMat);
        strut.position.set(0, 0, bz);
        wing.add(strut);
      }

      const panelGeo = new THREE.BoxGeometry(1.48, 0.05, 4.55);
      const trimGeo = new THREE.BoxGeometry(1.56, 0.06, 4.63);
      for (const px of [-0.9, 0.9]) {
        const trim = new THREE.Mesh(trimGeo, titaniumMat);
        trim.position.set(px, 0, 0);
        const panel = new THREE.Mesh(panelGeo, solarPanelMat);
        panel.position.set(px, 0.008, 0);
        wing.add(trim, panel);
      }
      const tipBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), accentAmberMat);
      tipBeacon.position.set(0, 0.08, zSign * 2.75);
      wing.add(tipBeacon);
      wing.position.set(0, 0, zSign * 3.25);
      return wing;
    }
    const wingLeft = buildSolarWing(1);
    const wingRight = buildSolarWing(-1);
    stationGroup.add(wingLeft, wingRight);

    const radiatorGroup = new THREE.Group();
    const radGeo = new THREE.BoxGeometry(0.06, 2.25, 0.92);
    const rad1 = new THREE.Mesh(radGeo, darkGraphiteMat);
    rad1.position.set(-0.92, -1.68, 0);
    const rad2 = new THREE.Mesh(radGeo, darkGraphiteMat);
    rad2.position.set(0.92, -1.68, 0);
    radiatorGroup.add(rad1, rad2);
    stationGroup.add(radiatorGroup);

    const dishGroup = new THREE.Group();
    const dishPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 8), titaniumMat);
    const dishBowl = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.24, 18, 1, true), titaniumMat);
    dishBowl.position.set(0, 0.62, 0);
    dishBowl.rotation.x = Math.PI * 0.72;
    const dishTip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), beaconCyanMat);
    dishTip.position.set(0, 0.76, -0.14);
    dishGroup.add(dishPole, dishBowl, dishTip);
    dishGroup.position.set(-1.35, 1.1, 0.45);
    stationGroup.add(dishGroup);

    scene.add(stationGroup);

    // Reusable Heavy Launch Vehicle (#1) + Autonomous Landing Platform
    const rocketGroup = new THREE.Group();
    const rBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 2.85, 20), titaniumMat);
    const rNose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.98, 20), titaniumMat);
    rNose.position.y = 1.9;
    const rBand = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.24, 20), darkGraphiteMat);
    rBand.position.y = 0.66;
    const rGoldStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.346, 0.346, 0.1, 20), kaptonGoldMat);
    rGoldStripe.position.y = -0.5;
    const rSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.46, 20), darkGraphiteMat);
    rSkirt.position.y = -1.56;
    const finGeo = new THREE.BoxGeometry(0.44, 0.78, 0.06);
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(finGeo, darkGraphiteMat);
      const a = (i * Math.PI) / 2;
      fin.position.set(Math.cos(a) * 0.43, -1.25, Math.sin(a) * 0.43);
      fin.rotation.y = -a;
      rocketGroup.add(fin);
    }
    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 1.48, 12),
      new THREE.MeshBasicMaterial({
        color: 0xff853d,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      })
    );
    plume.rotation.x = Math.PI;
    plume.position.y = -2.48;
    const plumeHalo = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 2.05, 12),
      new THREE.MeshBasicMaterial({
        color: 0xf25b1d,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    plumeHalo.rotation.x = Math.PI;
    plumeHalo.position.y = -2.72;
    rocketGroup.add(rBody, rNose, rBand, rGoldStripe, rSkirt, plume, plumeHalo);
    rocketGroup.position.set(5.4, 0.5, -2.5);
    rocketGroup.rotation.z = 0.28;
    scene.add(rocketGroup);

    // Floating drone-ship landing barge beneath rocket corridor
    const droneShip = new THREE.Group();
    droneShip.position.set(6.55, -2.65, -2.65);
    const shipDeck = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 1.35), darkGraphiteMat);
    const shipTrim = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.04, 1.4), accentAmberMat);
    shipTrim.position.y = 0.05;
    const shipRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 8, 28), beaconCyanMat);
    shipRing.rotation.x = Math.PI / 2;
    shipRing.position.y = 0.085;
    droneShip.add(shipDeck, shipTrim, shipRing);
    scene.add(droneShip);

    // Floating Offshore Data Center Node (#24)
    const oceanNode = new THREE.Group();
    oceanNode.position.set(-4.8, -1.75, 4.4);
    const seaPatch = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.25, 0.1, 44),
      new THREE.MeshStandardMaterial({
        color: 0x0e2c48,
        metalness: 0.5,
        roughness: 0.18,
        transparent: true,
        opacity: 0.94,
      })
    );
    seaPatch.position.y = -0.34;
    oceanNode.add(seaPatch);

    // Animated water ripple rings
    const rippleMat1 = new THREE.MeshBasicMaterial({
      color: 0x56a3e8,
      transparent: true,
      opacity: 0.48,
    });
    const rippleMat2 = new THREE.MeshBasicMaterial({
      color: 0x56a3e8,
      transparent: true,
      opacity: 0.25,
    });
    const ripple1 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.024, 8, 48), rippleMat1);
    ripple1.rotation.x = Math.PI / 2;
    ripple1.position.y = -0.27;
    const ripple2 = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.022, 8, 48), rippleMat2);
    ripple2.rotation.x = Math.PI / 2;
    ripple2.position.y = -0.27;
    oceanNode.add(ripple1, ripple2);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 2.3), darkGraphiteMat);
    deck.position.y = 0.14;
    oceanNode.add(deck);

    // Helipad landing surface
    const helipad = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.76),
      new THREE.MeshBasicMaterial({ map: helipadTex })
    );
    helipad.rotation.x = -Math.PI / 2;
    helipad.position.set(0.68, 0.252, 0.68);
    oceanNode.add(helipad);

    const legGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.64, 12);
    for (const [lx, lz] of [
      [-0.86, -0.86],
      [0.86, -0.86],
      [-0.86, 0.86],
      [0.86, 0.86],
    ]) {
      const leg = new THREE.Mesh(legGeo, titaniumMat);
      leg.position.set(lx, -0.06, lz);
      oceanNode.add(leg);
    }

    // Twin cooling/compute towers + riser pipes
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.86, 0.76), titaniumMat);
    r1.position.set(-0.5, 0.64, -0.36);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.86, 0.76), titaniumMat);
    r2.position.set(0.48, 0.64, -0.36);
    const vent1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.24, 12), darkGraphiteMat);
    vent1.position.set(-0.5, 1.15, -0.36);
    const vent2 = vent1.clone();
    vent2.position.set(0.48, 1.15, -0.36);
    const r3 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.56), darkGraphiteMat);
    r3.position.set(-0.34, 0.44, 0.52);
    const nodeLight = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.055, 0.055), accentAmberMat);
    nodeLight.position.set(-0.34, 0.67, 0.77);
    const uplinkPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.7, 8), titaniumMat);
    uplinkPole.position.set(0.68, 1.32, -0.36);
    const uplinkTip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), beaconCyanMat);
    uplinkTip.position.set(0.68, 1.68, -0.36);
    oceanNode.add(r1, r2, vent1, vent2, r3, nodeLight, uplinkPole, uplinkTip);
    scene.add(oceanNode);

    // Dual Orbital Inclination Rings
    const orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.9, 0.018, 8, 108),
      new THREE.MeshBasicMaterial({ color: 0xf26522, transparent: true, opacity: 0.28 })
    );
    orbitRing.position.set(0, 2.2, 0);
    orbitRing.rotation.x = Math.PI * 0.45;
    scene.add(orbitRing);

    const polarRing = new THREE.Mesh(
      new THREE.TorusGeometry(7.35, 0.013, 8, 108),
      new THREE.MeshBasicMaterial({ color: 0x56b6f5, transparent: true, opacity: 0.18 })
    );
    polarRing.position.set(0, 2.2, 0);
    polarRing.rotation.y = Math.PI * 0.34;
    polarRing.rotation.x = Math.PI * 0.16;
    scene.add(polarRing);

    // Optical Laser-Link Beams & Parabolic Launch Trajectory (Toggleable)
    const linksGroup = new THREE.Group();
    const oceanToStationCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.12, -0.05, 4.04),
      new THREE.Vector3(-2.6, 2.15, 2.1),
      new THREE.Vector3(-1.35, 3.85, 0.35),
    ]);
    const launchToStationCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(6.55, -2.55, -2.65),
      new THREE.Vector3(5.3, 0.65, -2.45),
      new THREE.Vector3(3.65, 3.25, -1.25),
      new THREE.Vector3(2.1, 2.65, -0.2),
    ]);
    const relayArcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.12, -0.05, 4.04),
      new THREE.Vector3(1.1, -1.25, 2.45),
      new THREE.Vector3(6.55, -2.55, -2.65),
    ]);

    linksGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(oceanToStationCurve, 36, 0.025, 6, false), cyanLinkMat),
      new THREE.Mesh(new THREE.TubeGeometry(launchToStationCurve, 40, 0.028, 6, false), linkBeamMat),
      new THREE.Mesh(new THREE.TubeGeometry(relayArcCurve, 36, 0.018, 6, false), cyanLinkMat)
    );

    const pulseGeo = new THREE.SphereGeometry(0.11, 10, 10);
    const pulseOcean = new THREE.Mesh(pulseGeo, beaconCyanMat);
    const pulseLaunch = new THREE.Mesh(pulseGeo, accentAmberMat);
    const pulseRelay = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), beaconCyanMat);
    linksGroup.add(pulseOcean, pulseLaunch, pulseRelay);
    scene.add(linksGroup);

    // Autonomous Drone Swarm Defense (#40) — InstancedMesh (36 units)
    const SWARM_COUNT = 36;
    const droneGeo = new THREE.ConeGeometry(0.11, 0.38, 4);
    droneGeo.rotateX(Math.PI / 2);
    const swarmMesh = new THREE.InstancedMesh(droneGeo, titaniumMat, SWARM_COUNT);
    swarmMesh.frustumCulled = false;
    const swarmAngles = new Float32Array(SWARM_COUNT);
    const swarmRadii = new Float32Array(SWARM_COUNT);
    const swarmHeights = new Float32Array(SWARM_COUNT);
    const swarmSpeeds = new Float32Array(SWARM_COUNT);
    for (let i = 0; i < SWARM_COUNT; i++) {
      swarmAngles[i] = (i / SWARM_COUNT) * Math.PI * 2;
      swarmRadii[i] = 5.45 + (i % 4) * 0.64;
      swarmHeights[i] = 1.65 + Math.sin(i * 1.3) * 1.15;
      swarmSpeeds[i] = 0.22 + (i % 5) * 0.04;
    }
    scene.add(swarmMesh);

    // Color-varied Starfield via InstancedMesh
    const STAR_COUNT = 460;
    const starGeo = new THREE.SphereGeometry(0.06, 4, 4);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const starField = new THREE.InstancedMesh(starGeo, starMat, STAR_COUNT);
    const palette = [0xdbe8ff, 0xfff1dc, 0xa8c9ff, 0xf2c89c, 0xffffff];
    for (let i = 0; i < STAR_COUNT; i++) {
      const r = 34 + ((i * 37) % 40);
      const theta = (i * 2.39996) % (Math.PI * 2);
      const phi = Math.acos(1 - 2 * (((i * 13) % STAR_COUNT) / STAR_COUNT));
      _vec3.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) + 8,
        r * Math.sin(phi) * Math.sin(theta)
      );
      const s = 0.5 + ((i * 7) % 10) * 0.11;
      _scale.set(s, s, s);
      _mat4.compose(_vec3, _quat, _scale);
      starField.setMatrixAt(i, _mat4);
      _color.setHex(palette[i % palette.length]);
      starField.setColorAt(i, _color);
    }
    starField.instanceMatrix.needsUpdate = true;
    if (starField.instanceColor) starField.instanceColor.needsUpdate = true;
    starField.computeBoundingSphere();
    scene.add(starField);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let currentExploded = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 85);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = window.setTimeout(cb, 100);
      }
    }

    function updateScene(dt: number) {
      const st = controlsStateRef.current;
      if (st.playing) {
        elapsed += dt * st.speed;
      }

      // Exploded Assembly damping
      currentExploded = THREE.MathUtils.damp(currentExploded, st.explodedTarget, 5.5, dt);
      fabPodLeft.position.x = -2.55 - currentExploded * 1.45;
      fabPodRight.position.x = 2.55 + currentExploded * 1.45;
      wingLeft.position.z = 3.25 + currentExploded * 1.25;
      wingRight.position.z = -3.25 - currentExploded * 1.25;
      computeDome.position.y = 0.88 + currentExploded * 0.95;
      radiatorGroup.position.y = -currentExploded * 0.85;

      // Alive kinematics
      stationGroup.rotation.y = Math.sin(elapsed * 0.16) * 0.28 + elapsed * 0.06;
      innerCore.rotation.y = elapsed * 0.85;
      innerHalo.rotation.z = -elapsed * 0.55;
      polarRing.rotation.z = elapsed * 0.08;
      earthMesh.rotation.y = elapsed * 0.025;
      rocketGroup.position.y = 0.5 + Math.sin(elapsed * 0.72) * 0.45;
      plume.scale.set(1, 0.88 + Math.sin(elapsed * 18) * 0.16, 1);
      plumeHalo.scale.set(1, 0.92 + Math.sin(elapsed * 14) * 0.14, 1);
      oceanNode.position.y = -1.75 + Math.sin(elapsed * 0.9) * 0.07;

      // Concentric water ripple pulse
      const rip = (elapsed * 0.45) % 1;
      const rip2 = (elapsed * 0.45 + 0.5) % 1;
      ripple1.scale.setScalar(0.8 + rip * 0.55);
      rippleMat1.opacity = (1 - rip) * 0.52;
      ripple2.scale.setScalar(0.7 + rip2 * 0.45);
      rippleMat2.opacity = (1 - rip2) * 0.36;

      // Toggleable laser-links & traveling data packets
      linksGroup.visible = st.showLinks;
      if (st.showLinks) {
        oceanToStationCurve.getPointAt((elapsed * 0.34) % 1, pulseOcean.position);
        launchToStationCurve.getPointAt((elapsed * 0.26) % 1, pulseLaunch.position);
        relayArcCurve.getPointAt((elapsed * 0.22 + 0.4) % 1, pulseRelay.position);
      }

      // Autonomous swarm perimeter
      for (let i = 0; i < SWARM_COUNT; i++) {
        const ang = swarmAngles[i] + elapsed * swarmSpeeds[i];
        const rad = swarmRadii[i];
        const y = swarmHeights[i] + Math.sin(elapsed * 1.1 + i) * 0.22;
        _vec3.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
        _euler.set(0, -ang, 0.12);
        _quat.setFromEuler(_euler);
        _scale.set(1, 1, 1);
        _mat4.compose(_vec3, _quat, _scale);
        swarmMesh.setMatrixAt(i, _mat4);
      }
      swarmMesh.instanceMatrix.needsUpdate = true;

      if (st.transitionActive) {
        const targetPreset = CAMERA_PRESETS[st.preset];
        _vec3.set(...targetPreset.position);
        _targetVec.set(...targetPreset.target);
        const factor = 1 - Math.exp(-5.0 * dt);
        camera.position.lerp(_vec3, factor);
        controls.target.lerp(_targetVec, factor);
        if (camera.position.distanceTo(_vec3) < 0.05) {
          st.transitionActive = false;
        }
      }

      controls.update();
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      updateScene(dt);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight - 64;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.clearTimeout(readyTimer);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else if (mat) {
          mat.dispose();
        }
      });
      envTarget.dispose();
      earthTex.dispose();
      solarTex.dispose();
      helipadTex.dispose();
      bumpTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const activeMeta = CAMERA_PRESETS[preset];

  return (
    <div className="relative w-full h-[calc(100vh-64px)] min-h-[560px] bg-[#070A10] overflow-hidden">
      <div ref={mountRef} className="w-full h-full" />

      {!sceneReady && !webglError && (
        <div className="absolute inset-0 z-20 transition-opacity duration-300">
          <PageSkeleton view="orbital" />
        </div>
      )}

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#070A10] p-6">
          <div className="max-w-md bg-[#11141A] border border-white/10 rounded-xl p-6 text-center">
            <h3 className="text-lg font-semibold text-[#F4F5F7] mb-2">3D Viewport Unavailable</h3>
            <p className="text-sm text-[#A0A7B4]">{webglError}</p>
          </div>
        </div>
      )}

      {/* Minimal top-left context caption with clickable venture jumps */}
      <div className="absolute top-5 left-5 max-w-xs rounded-xl bg-[#070A10]/82 border border-white/10 px-4 py-3.5 space-y-2">
        <div className="text-[11px] text-[#FF8A50] font-medium tracking-wide">
          {activeMeta.ventures}
        </div>
        <h2 className="text-base font-semibold text-[#F4F5F7] leading-snug">
          {activeMeta.label} Spatial Twin
        </h2>
        <p className="text-xs text-[#B5BCC8] leading-relaxed">{activeMeta.detail}</p>
        {onOpenVentureByNumber && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {activeMeta.trackNumbers.slice(0, 4).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => onOpenVentureByNumber(num)}
                className="inline-flex items-center gap-0.5 rounded-md border border-white/15 bg-white/5 hover:bg-[#24786A] hover:border-[#24786A] px-2 py-0.5 text-[11px] font-mono text-[#DCE2DC] transition-colors"
              >
                #{String(num).padStart(2, '0')}
                <ArrowUpRight className="w-2.5 h-2.5" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible unified bottom control dock */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 w-[min(980px,94vw)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          className="mb-2 inline-flex items-center gap-1.5 rounded-t-lg border border-white/10 bg-[#0D1017]/92 px-3 py-1.5 text-xs font-medium text-[#D2D7E0] hover:text-white transition-colors whitespace-nowrap"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockOpen && (
          <div className="w-full rounded-xl border border-white/10 bg-[#0D1017]/94 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#161A22] overflow-x-auto max-w-full">
              {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => {
                const locked = key !== 'overview' && !canControlAll;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => selectPreset(key)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      preset === key
                        ? 'bg-[#24786A] text-white'
                        : 'text-[#A0A7B4] hover:text-white'
                    }`}
                  >
                    {locked && <Lock className="w-3 h-3 opacity-75" />}
                    {CAMERA_PRESETS[key].label}
                  </button>
                );
              })}
            </div>

            {canControlAll ? (
              <label className="flex items-center gap-2 text-xs text-[#A0A7B4] whitespace-nowrap">
                <span>Exploded</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={exploded}
                  onChange={(e) => setExploded(Number(e.target.value))}
                  className="w-20 accent-[#24786A] cursor-pointer"
                  aria-label="Exploded view separation"
                />
                <span className="font-mono tabular-nums text-[#F4F5F7] w-8 text-right">
                  {Math.round(exploded * 100)}%
                </span>
              </label>
            ) : (
              <button
                type="button"
                onClick={() => onTriggerPaywall?.('orbital-full')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 bg-[#161A22] text-xs font-medium text-[#D2D7E0] hover:border-[#24786A] hover:text-white transition-colors whitespace-nowrap"
              >
                <Lock className="w-3 h-3 text-[#24786A]" />
                Exploded · Starter
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!canControlAll) {
                    onTriggerPaywall?.('orbital-full');
                    return;
                  }
                  setShowLinks((prev) => !prev);
                }}
                aria-pressed={showLinks}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                  !canControlAll
                    ? 'border-white/10 bg-[#161A22] text-[#A0A7B4] hover:text-white'
                    : showLinks
                    ? 'border-[#24786A]/60 bg-[#24786A]/15 text-[#FFB088]'
                    : 'border-white/10 bg-[#161A22] text-[#A0A7B4] hover:text-white'
                }`}
              >
                {canControlAll ? <Radio className="w-3.5 h-3.5" /> : <Lock className="w-3 h-3 text-[#24786A]" />}
                Links
              </button>

              <label className="flex items-center gap-1.5 text-xs text-[#A0A7B4] whitespace-nowrap">
                <span>Speed</span>
                <input
                  type="range"
                  min={0.25}
                  max={2.5}
                  step={0.25}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-14 accent-[#24786A] cursor-pointer"
                  aria-label="Simulation speed"
                />
              </label>

              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? 'Pause simulation' : 'Play simulation'}
                className="p-2 rounded-lg border border-white/10 bg-[#161A22] text-[#F4F5F7] hover:bg-[#283833] transition-colors"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={resetView}
                aria-label="Reset camera view"
                className="p-2 rounded-lg border border-white/10 bg-[#161A22] text-[#F4F5F7] hover:bg-[#283833] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
