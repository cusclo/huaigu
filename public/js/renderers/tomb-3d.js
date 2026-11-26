// Three.js 陵寝与名胜古迹三维水墨丹青画境总引擎
// 整合天穹着色器、日月星斗、三重青绿远山、云雾流岚、29 种 3D 礼制建筑、
// 可交互 3D 碑石、供案与动态香火/烽火、3D 古树挂牌、3D 氛围粒子与自由环视镜头。
import * as THREE from 'three';
import { rng } from '../util.js';
import {
  mixHex,
  createMaterialPalette,
  buildArchitecture3D,
  buildStele3D,
  buildAltar3D,
  buildBurner3D,
  buildStoneLantern3D,
  buildSacredTree3D,
  buildInscriptionWall3D,
  buildCardTag3D,
  buildOffering3D,
} from './tomb-3d-kit.js';

// ============ 自定义 GLSL 天穹与远山水墨着色器 ============
const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uBotColor;
  uniform float uTime;
  uniform float uNight;
  varying vec3 vWorldDir;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
    return v;
  }

  void main() {
    float h = clamp(vWorldDir.y * 1.45 + 0.08, 0.0, 1.0);
    vec3 col = mix(uBotColor, uTopColor, pow(h, 0.72));

    // 高空横抹丝缕古画流云
    vec2 cloudUv = vWorldDir.xz / (max(0.14, vWorldDir.y + 0.16)) * 0.55;
    float c = fbm(cloudUv * vec2(1.1, 2.2) + vec2(uTime * 0.014, 0.0));
    float cloudMask = smoothstep(0.46, 0.78, c) * smoothstep(0.02, 0.25, vWorldDir.y) * (1.0 - smoothstep(0.45, 0.85, vWorldDir.y));
    vec3 cloudCol = mix(vec3(0.97, 0.94, 0.87), vec3(0.28, 0.35, 0.48), uNight);
    col = mix(col, cloudCol, cloudMask * (uNight > 0.5 ? 0.28 : 0.42));

    gl_FragColor = vec4(col, 1.0);
  }
`;

const MTN_VERT = /* glsl */ `
  varying float vNormH;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  uniform float uMaxH;
  void main() {
    vNormH = clamp(position.y / max(0.1, uMaxH), 0.0, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const MTN_FRAG = /* glsl */ `
  uniform vec3 uPeakColor;
  uniform vec3 uMistColor;
  uniform vec3 uRimColor;
  uniform float uOpacity;
  varying float vNormH;
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 sunDir = normalize(vec3(0.45, 0.65, 0.55));
    float diff = clamp(dot(normalize(vNormal), sunDir), 0.0, 1.0);
    // 山顶青绿/浓墨，山麓晕染入雾（中国山水画“山脚虚、山巅实”法则）
    vec3 col = mix(uMistColor, uPeakColor, pow(vNormH, 0.82));
    col *= 0.82 + diff * 0.28;
    // 迎光山脊轻扫淡金
    float rim = pow(diff, 2.8) * smoothstep(0.45, 0.95, vNormH);
    col = mix(col, uRimColor, rim * 0.36);
    float baseFade = smoothstep(0.0, 0.28, vNormH);
    gl_FragColor = vec4(col, uOpacity * (0.28 + 0.72 * baseFade));
  }
`;

const MIST_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const MIST_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; }
    return v;
  }
  void main() {
    float edgeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
    float edgeY = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
    float n = fbm(vec2(vUv.x * 4.2 + uTime * 0.025 + uSeed, vUv.y * 2.1 + uSeed));
    float a = smoothstep(0.32, 0.78, n) * edgeX * edgeY * uOpacity;
    gl_FragColor = vec4(uColor, a);
  }
`;

const WATER_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;
const WATER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeepColor;
  uniform vec3 uSkyColor;
  uniform vec3 uShimmerColor;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    float w1 = sin(vWorldPos.x * 1.9 + uTime * 1.2 + sin(vWorldPos.z * 1.5)) * 0.5 + 0.5;
    float w2 = cos(vWorldPos.z * 3.1 - uTime * 1.6 + vWorldPos.x * 0.7) * 0.5 + 0.5;
    float wave = w1 * 0.55 + w2 * 0.45;
    vec3 col = mix(uDeepColor, uSkyColor, 0.35 + wave * 0.28);
    // 粼粼金波 / 银波倒影
    float glint = pow(wave, 7.0) * exp(-abs(vWorldPos.x - 1.5) * 0.16);
    col = mix(col, uShimmerColor, glint * 0.75);
    float fade = 1.0 - smoothstep(0.35, 0.5, abs(vUv.x - 0.5));
    gl_FragColor = vec4(col, 0.86 * fade);
  }
`;

// 粒子类型样式映射
const PARTICLE_STYLES = {
  leaf:      { n: 65,  color: 0x6f874a, size: 0.24, vy: -0.35, vx: 0.22, wander: false },
  goldleaf:  { n: 85,  color: 0xe8bc48, size: 0.28, vy: -0.32, vx: 0.26, wander: false },
  petal:     { n: 90,  color: 0xf4cdd0, size: 0.22, vy: -0.28, vx: 0.30, wander: false },
  pinkpetal: { n: 100, color: 0xf3b2ba, size: 0.22, vy: -0.28, vx: 0.32, wander: false },
  redpetal:  { n: 75,  color: 0xd04032, size: 0.24, vy: -0.40, vx: 0.20, wander: false },
  maple:     { n: 85,  color: 0xcc4e2c, size: 0.28, vy: -0.36, vx: 0.28, wander: false },
  osmanthus: { n: 120, color: 0xf7d265, size: 0.16, vy: -0.20, vx: 0.15, wander: false, glow: true },
  snow:      { n: 180, color: 0xffffff, size: 0.17, vy: -0.45, vx: 0.12, wander: false },
  rain:      { n: 220, color: 0xcfe0e6, size: 0.18, vy: -4.2,  vx: -0.65, wander: false, isRain: true },
  firefly:   { n: 70,  color: 0xffe896, size: 0.22, vy: 0.0,   vx: 0.0,  wander: true, glow: true },
  dust:      { n: 90,  color: 0xf6e3b8, size: 0.14, vy: 0.0,   vx: 0.0,  wander: true, glow: true },
  mist:      { n: 75,  color: 0xffffff, size: 0.24, vy: 0.0,   vx: 0.0,  wander: true },
  sand:      { n: 140, color: 0xe8c488, size: 0.15, vy: -0.05, vx: 1.65, wander: false },
};

function createSoftParticleTex(isRain = false) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  if (isRain) {
    const gr = ctx.createLinearGradient(32, 0, 32, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.85)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = gr;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(36, 4); ctx.lineTo(28, 60); ctx.stroke();
  } else {
    const gr = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0.65)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// 构建三重远山环幕
function buildMountainRing(seed, { radius, height, widthArc, peakColor, mistColor, rimColor, opacity, yOffset = -0.3 }) {
  const R = rng('mtn3d-' + seed);
  const segs = 64;
  const peaks = Array.from({ length: 6 }, () => ({
    t: 0.08 + R() * 0.84,
    h: 0.45 + R() * 0.55,
    w: 0.09 + R() * 0.14,
  }));

  const positions = [];
  const indices = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const ang = -widthArc / 2 + t * widthArc;
    const x = Math.sin(ang) * radius;
    const z = -Math.cos(ang) * radius;
    let ph = 0.14;
    for (const p of peaks) {
      const d = Math.abs(t - p.t) / p.w;
      if (d < 1) ph = Math.max(ph, p.h * Math.pow(1 - d * d, 1.35));
    }
    const edgeFade = Math.sin(t * Math.PI);
    const yTop = yOffset + height * ph * (0.35 + 0.65 * edgeFade) + Math.sin(t * 26 + R() * 0.1) * 0.35;
    positions.push(x, yOffset - 0.8, z);
    positions.push(x, yTop, z);
    if (i < segs) {
      const b = i * 2;
      indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    vertexShader: MTN_VERT,
    fragmentShader: MTN_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uMaxH: { value: height },
      uPeakColor: { value: new THREE.Color(peakColor) },
      uMistColor: { value: new THREE.Color(mistColor) },
      uRimColor: { value: new THREE.Color(rimColor) },
      uOpacity: { value: opacity },
    },
  });
  return { mesh: new THREE.Mesh(geo, mat), geo, mat };
}

// 供桌上的 8 个 3D 供品槽位（围绕香炉对称排布）
const ALTAR_LOCAL_SLOTS = [
  [-0.62, 0.08], [0.62, 0.08],
  [-1.08, -0.05], [1.08, -0.05],
  [-1.46, 0.12], [1.46, 0.12],
  [-0.84, -0.28], [0.84, -0.28],
];

export function createTomb3D(container, { fig, night, cardColors, offeringMap, onSteleClick, onCardClick, onOfferingClick, onSteleProject }) {
  const sc = fig.scene;
  const isSite = fig.kind === 'site';
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = night ? 1.12 : 1.04;
  renderer.domElement.className = 'tomb-canvas';
  container.insertBefore(renderer.domElement, container.firstChild);

  const [rawSky0, rawSky1] = sc.sky;
  const sky0 = night ? mixHex(rawSky0, '#182438', 0.28) : mixHex(rawSky0, '#f0e7d4', 0.35);
  const sky1 = night ? mixHex(rawSky1, '#263a52', 0.36) : mixHex(rawSky1, '#e6dac2', 0.35);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(sky1);
  // 轻薄灵透的水墨远雾，绝不吞没中景殿宇与山陵
  scene.fog = new THREE.FogExp2(sky1, night ? 0.011 : 0.012);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.15, 160);

  const P = createMaterialPalette(night, sky1);
  // 启用各向异性过滤，让石板地坪与琉璃瓦棱在斜视时依然锐利清晰
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (P.ground.map) P.ground.map.anisotropy = maxAniso;
  if (P.stone.map) P.stone.map.anisotropy = maxAniso;

  // ============ 光照系统（清辉月色 / 暖日金辉 + 庭院石灯暖光） ============
  const hemi = new THREE.HemisphereLight(
    night ? 0x86a8d8 : 0xfff8e8,
    night ? 0x2b3b4e : 0x99896c,
    night ? 1.32 : 1.06
  );
  scene.add(hemi);

  const sunColor = sc.celestial === 'sunset' ? 0xffbc78 : (night ? 0xd4e6ff : 0xfff3d8);
  const keyLight = new THREE.DirectionalLight(sunColor, night ? 1.72 : 1.48);
  keyLight.position.set(sc.celestial === 'sunset' ? -12 : 11, night ? 15 : 17, 11);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 45;
  keyLight.shadow.camera.left = -14;
  keyLight.shadow.camera.right = 14;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -10;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  // 清澈轮廓逆光，勾勒青绿屋脊与石碑立体折面
  const rimLight = new THREE.DirectionalLight(night ? 0x92b8e8 : 0xdde8e2, night ? 1.05 : 0.48);
  rimLight.position.set(-10, 10, -12);
  scene.add(rimLight);

  // 中景建筑柔和补光（使月下粉墙月洞门、秦陵双阙、赤壁悬崖清晰如画）
  const archGlow = new THREE.PointLight(night ? 0xffcc80 : 0xfff2d2, night ? 2.4 : 0.75, 19, 1.3);
  archGlow.position.set(0, 4.2, -3.4);
  scene.add(archGlow);

  // ============ 1. 天穹与日月星斗 ============
  const skyGeo = new THREE.SphereGeometry(95, 28, 18);
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(sky0) },
    uBotColor: { value: new THREE.Color(sky1) },
    uTime: { value: 0 },
    uNight: { value: night ? 1.0 : 0.0 },
  };
  const skyMat = P.track(new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
  }));
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // 日月星斗
  const cel = sc.celestial;
  if (cel === 'moon' || cel === 'moon-pale') {
    const moonG = new THREE.Group();
    moonG.position.set(14, 14.5, -46);
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(2.35, 20, 16),
      P.track(new THREE.MeshBasicMaterial({ color: night ? 0xf8eed4 : 0xf4ecd8 }))
    );
    moonG.add(moon);
    const haloTex = P.track(createSoftParticleTex(false));
    const halo = new THREE.Sprite(P.track(new THREE.SpriteMaterial({
      map: haloTex,
      color: night ? 0xf7e7b8 : 0xffffff,
      transparent: true,
      opacity: night ? 0.42 : 0.5,
      depthWrite: false,
    })));
    halo.scale.set(16, 16, 1);
    moonG.add(halo);
    scene.add(moonG);
  } else if (cel === 'sun' || cel === 'sunset') {
    const sunG = new THREE.Group();
    sunG.position.set(cel === 'sunset' ? -15 : 13, cel === 'sunset' ? 6.5 : 14, -46);
    const disc = new THREE.Mesh(
      new THREE.SphereGeometry(cel === 'sunset' ? 3.0 : 1.9, 20, 16),
      P.track(new THREE.MeshBasicMaterial({ color: cel === 'sunset' ? 0xe58e4c : 0xc4483a }))
    );
    sunG.add(disc);
    const haloTex = P.track(createSoftParticleTex(false));
    const halo = new THREE.Sprite(P.track(new THREE.SpriteMaterial({
      map: haloTex,
      color: cel === 'sunset' ? 0xf2aa63 : 0xe89982,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    })));
    halo.scale.set(22, 22, 1);
    sunG.add(halo);
    scene.add(sunG);
  } else if (cel === 'stars') {
    // 漫天繁星 + 璀璨北斗七星
    const R = rng('stars-' + fig.id);
    const sCount = 280;
    const sPos = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      const theta = (R() - 0.5) * Math.PI * 1.4;
      const phi = 0.14 + R() * 0.95;
      const rad = 64;
      sPos[i * 3] = Math.sin(theta) * Math.cos(phi) * rad;
      sPos[i * 3 + 1] = Math.sin(phi) * rad + 2;
      sPos[i * 3 + 2] = -Math.cos(theta) * Math.cos(phi) * rad;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const sTex = P.track(createSoftParticleTex(false));
    const sMat = P.track(new THREE.PointsMaterial({
      map: sTex, color: 0xfaf0d2, size: 0.65, transparent: true, opacity: 0.85, depthWrite: false,
    }));
    scene.add(new THREE.Points(sGeo, sMat));

    const dipperPts = [
      [4, 18, -48], [7, 19, -48], [10, 17.5, -48], [12.5, 16, -48],
      [13.2, 13, -48], [17.2, 12.2, -48], [18, 15.2, -48], [12.5, 16, -48],
    ].map((p) => new THREE.Vector3(...p));
    const dLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(dipperPts),
      P.track(new THREE.LineBasicMaterial({ color: 0xe9d9aa, transparent: true, opacity: 0.28 }))
    );
    scene.add(dLine);
    dipperPts.slice(0, 7).forEach((pt) => {
      const sp = new THREE.Sprite(P.track(new THREE.SpriteMaterial({ map: sTex, color: 0xfff3c4, transparent: true, opacity: 0.95 })));
      sp.position.copy(pt);
      sp.scale.set(1.25, 1.25, 1);
      scene.add(sp);
    });
  }

  // ============ 2. 三重青绿/水墨远山 + 山腰流岚云雾 ============
  const mtnLayers = [
    { radius: 46, height: 18, widthArc: Math.PI * 1.15, peakColor: night ? '#1b2638' : '#6f8e94', mistColor: sky1, rimColor: night ? '#6f8ab0' : '#d8c8a2', opacity: 0.86, seed: fig.id + 'a' },
    { radius: 31, height: 12, widthArc: Math.PI * 1.10, peakColor: night ? '#16202b' : '#4a6e65', mistColor: sky1, rimColor: night ? '#627c96' : '#d7be8a', opacity: 0.92, seed: fig.id + 'b' },
    { radius: 19, height: 6.5, widthArc: Math.PI * 1.05, peakColor: night ? '#121820' : '#3a544a', mistColor: sky1, rimColor: night ? '#596b7a' : '#c9ae7a', opacity: 0.96, seed: fig.id + 'c' },
  ];
  const mtnObjs = mtnLayers.map((cfg) => {
    const o = buildMountainRing(cfg.seed, cfg);
    scene.add(o.mesh);
    return o;
  });

  // 流动山岚雾带（柔化建筑与远山的衔接，极富山水画留白意境）
  const mistMats = [];
  const mistGeo = new THREE.PlaneGeometry(38, 6.2);
  [
    { y: 1.6, z: -12.5, op: night ? 0.16 : 0.42 },
    { y: 3.0, z: -22.0, op: night ? 0.18 : 0.48 },
    { y: 4.5, z: -34.0, op: night ? 0.14 : 0.40 },
  ].forEach((m, i) => {
    const mat = P.track(new THREE.ShaderMaterial({
      vertexShader: MIST_VERT,
      fragmentShader: MIST_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSeed: { value: i * 4.3 + 1.2 },
        uColor: { value: new THREE.Color(night ? 0x6b7f99 : 0xf4eee0) },
        uOpacity: { value: m.op },
      },
    }));
    mistMats.push(mat);
    const mesh = new THREE.Mesh(mistGeo, mat);
    mesh.position.set(0, m.y, m.z);
    scene.add(mesh);
  });

  // ============ 3. 庭院地坪与临水场景水波 ============
  const groundGeo = new THREE.CircleGeometry(28, 48);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMesh = new THREE.Mesh(groundGeo, P.ground);
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // 神道青石礼制小径（自观者引向碑石与中景大殿）
  const pathMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 12.0), P.stone);
  pathMesh.rotation.x = -Math.PI / 2;
  pathMesh.position.set(-0.9, 0.012, -1.8);
  pathMesh.receiveShadow = true;
  scene.add(pathMesh);

  let waterMat = null;
  const hasWater = sc.tomb === 'water' || sc.archType === 'battle_cliff' || sc.archType === 'palace_bridge' || sc.archType === 'palace_waterworks';
  if (hasWater) {
    waterMat = P.track(new THREE.ShaderMaterial({
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uDeepColor: { value: new THREE.Color(night ? 0x13202a : 0x3b5c60) },
        uSkyColor: { value: new THREE.Color(sky1) },
        uShimmerColor: { value: new THREE.Color(night ? 0xf2dfb0 : 0xfaf2de) },
      },
    }));
    const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(34, 8.5), waterMat);
    waterPlane.rotation.x = -Math.PI / 2;
    waterPlane.position.set(0, 0.025, sc.tomb === 'water' ? 4.2 : -5.4);
    scene.add(waterPlane);
  }

  // ============ 4. 中景 3D 礼制建筑群 ============
  const { root: archRoot, animated: archAnimated } = buildArchitecture3D(P, fig);
  scene.add(archRoot);

  // ============ 5. 前景核心交互：3D 碑石 + 石供案 + 庭院石灯笼 + 香炉/烽火盆 ============
  const STELE_POS = new THREE.Vector3(-1.45, 0, 0.35);
  const steleVariant = isSite
    ? (fig.role === '古战场遗址' ? 'battle' : fig.role === '建筑宫殿遗址' ? 'palace' : 'boundary')
    : (sc.steleType || 'literati');
  const titleBadge = steleVariant === 'bixi' ? '敕建' : steleVariant === 'palace' ? '御制' : steleVariant === 'imperial' ? '圣旨' : '';

  const steleGroup = buildStele3D(P, {
    variant: steleVariant,
    chars: [...(isSite ? fig.name : fig.epitaph)],
    titleBadge,
  });
  steleGroup.position.copy(STELE_POS);
  scene.add(steleGroup);

  const ALTAR_POS = new THREE.Vector3(-1.45, 0, 1.95);
  const altarGroup = buildAltar3D(P, { runner: !isSite });
  altarGroup.position.copy(ALTAR_POS);
  scene.add(altarGroup);

  const burner = buildBurner3D(P, isSite);
  burner.group.position.set(ALTAR_POS.x, altarGroup.userData.surfaceY, ALTAR_POS.z);
  scene.add(burner.group);

  // 庭院一对古雅石灯笼（点缀神道两侧，为月夜碑石与庭院洒下温润灯晕）
  const lanternL = buildStoneLantern3D(P, { withLight: true });
  lanternL.position.set(-3.35, 0, -0.85);
  const lanternR = buildStoneLantern3D(P, { withLight: true });
  lanternR.position.set(1.75, 0, -1.35);
  scene.add(lanternL, lanternR);

  // ============ 6. 右侧 3D 古树 / 胜迹题壁粉墙（优雅退让，让中景宏伟古建居于画眼） ============
  const TREE_POS = isSite ? new THREE.Vector3(3.95, 0, -0.45) : new THREE.Vector3(3.65, 0, 0.25);
  const treeBuilt = isSite
    ? buildInscriptionWall3D(P, fig)
    : buildSacredTree3D(P, sc.tree, fig.id);
  treeBuilt.group.position.copy(TREE_POS);
  if (isSite) treeBuilt.group.rotation.y = -0.34;
  scene.add(treeBuilt.group);

  // 动态挂牌层 & 动态供品层
  const cardLayer3D = new THREE.Group();
  treeBuilt.group.add(cardLayer3D);
  const offeringLayer3D = new THREE.Group();
  scene.add(offeringLayer3D);

  let cardEntries = [];
  let offeringEntries = [];

  function setCards(cards) {
    while (cardLayer3D.children.length) cardLayer3D.remove(cardLayer3D.children[0]);
    cardEntries = [];
    const hangs = treeBuilt.hangs || [];
    if (!hangs.length) return;
    const show = cards.slice(-hangs.length);
    show.forEach((c, i) => {
      const built = buildCardTag3D(P, c, cardColors, hangs[i % hangs.length]);
      cardLayer3D.add(built.pivot);
      cardEntries.push(built);
    });
  }

  function setOfferings(offerings) {
    while (offeringLayer3D.children.length) offeringLayer3D.remove(offeringLayer3D.children[0]);
    offeringEntries = [];
    const show = offerings.slice(-ALTAR_LOCAL_SLOTS.length);
    show.forEach((off, i) => {
      const def = offeringMap[off.itemId];
      if (!def) return;
      const [lx, lz] = ALTAR_LOCAL_SLOTS[i % ALTAR_LOCAL_SLOTS.length];
      const slotPos = new THREE.Vector3(ALTAR_POS.x + lx, altarGroup.userData.surfaceY, ALTAR_POS.z + lz);
      const built = buildOffering3D(P, off, def, slotPos);
      offeringLayer3D.add(built.group);
      offeringEntries.push(built);
    });
  }

  // ============ 7. 3D 立体景深氛围粒子（落花、飞雪、萤火、银杏、细雨、黄沙） ============
  const pStyle = PARTICLE_STYLES[sc.particles] || PARTICLE_STYLES.leaf;
  const pCount = pStyle.n;
  const pPos = new Float32Array(pCount * 3);
  const pMeta = [];
  const Rp = rng('part3d-' + fig.id);
  for (let i = 0; i < pCount; i++) {
    const x = (Rp() - 0.5) * 22;
    const y = 0.2 + Rp() * 10.5;
    const z = -9 + Rp() * 16;
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
    pMeta.push({ ph: Rp() * Math.PI * 2, spd: 0.65 + Rp() * 0.75 });
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pTex = P.track(createSoftParticleTex(pStyle.isRain));
  const pMat = P.track(new THREE.PointsMaterial({
    map: pTex,
    color: pStyle.color,
    size: pStyle.size,
    transparent: true,
    opacity: pStyle.glow ? 0.92 : 0.78,
    blending: pStyle.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false,
  }));
  const pPoints = new THREE.Points(pGeo, pMat);
  scene.add(pPoints);

  // ============ 8. 镜头预设与顺滑轨道环视 ============
  const PRESETS = {
    overview: { tx: 0.48, ty: 2.12, tz: -0.95, dist: 10.7, yaw: 0.03, pitch: 0.13 },
    stele:    { tx: -1.45, ty: 1.75, tz: 0.95, dist: 5.2, yaw: -0.06, pitch: 0.12 },
    tree:     { tx: isSite ? 3.75 : 3.45, ty: isSite ? 1.65 : 2.35, tz: isSite ? -0.2 : 0.25, dist: isSite ? 4.8 : 5.9, yaw: 0.18, pitch: 0.12 },
  };
  const cam = { ...PRESETS.overview };
  const target = { ...PRESETS.overview };
  // 手机竖屏默认略拉远或优先对准碑前
  if (width < 760) {
    Object.assign(cam, PRESETS.stele, { dist: 6.4 });
    Object.assign(target, cam);
  }

  let pointerNdc = new THREE.Vector2(0, 0);
  let hoveredStele = false;
  let hoveredInteractive = null;
  let dragging = false;
  let dragMoved = false;
  let dragStart = null;
  let glideAnim = null;

  function clampCameraTarget() {
    target.yaw = Math.max(-0.56, Math.min(0.56, target.yaw));
    target.pitch = Math.max(0.05, Math.min(0.46, target.pitch));
    target.dist = Math.max(4.1, Math.min(13.2, target.dist));
  }

  function focusPreset(name, ms = 720) {
    const p = PRESETS[name] || PRESETS.overview;
    const isNarrow = (renderer.domElement.clientWidth || width) < 760;
    const distBoost = isNarrow && name === 'overview' ? 2.4 : (isNarrow ? 1.0 : 0);
    const to = { ...p, dist: p.dist + distBoost };
    glideAnim = { from: { ...cam }, to, t0: performance.now(), ms };
    Object.assign(target, to);
  }

  // Raycaster 拾取 3D 碑石 / 缅怀木牌 / 供品
  const raycaster = new THREE.Raycaster();
  function pickAt(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera({ x: nx, y: ny }, camera);

    const targets = [];
    steleGroup.traverse((o) => { if (o.userData?.isStele) targets.push(o); });
    for (const c of cardEntries) targets.push(c.hitMesh);
    for (const o of offeringEntries) targets.push(o.hitMesh);

    const hits = raycaster.intersectObjects(targets, false);
    return hits.length ? hits[0].object : null;
  }

  const dom = renderer.domElement;
  dom.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    glideAnim = null;
    dragging = true;
    dragMoved = false;
    dragStart = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: target.yaw, pitch: target.pitch };
  });

  function onPointerMove(e) {
    const rect = dom.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      pointerNdc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -(((e.clientY - rect.top) / rect.height) * 2 - 1));
    }
    if (dragging && dragStart && e.pointerId === dragStart.id) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (!dragMoved && Math.hypot(dx, dy) > 6) {
        dragMoved = true;
        dom.classList.add('dragging');
      }
      if (dragMoved) {
        target.yaw = dragStart.yaw - dx * 0.0038;
        target.pitch = dragStart.pitch + dy * 0.0028;
        clampCameraTarget();
      }
      return;
    }
    // 非拖拽态：悬停高亮检测
    if (e.target === dom) {
      const hit = pickAt(e.clientX, e.clientY);
      hoveredStele = Boolean(hit?.userData?.isStele);
      hoveredInteractive = hit;
      dom.style.cursor = hit ? 'pointer' : 'grab';
    }
  }

  function onPointerUp(e) {
    if (!dragging || !dragStart || e.pointerId !== dragStart.id) return;
    const wasMoved = dragMoved;
    dragging = false;
    dragStart = null;
    dom.classList.remove('dragging');
    if (!wasMoved) {
      const hit = pickAt(e.clientX, e.clientY);
      if (hit?.userData?.isStele) onSteleClick && onSteleClick(e);
      else if (hit?.userData?.card) onCardClick && onCardClick(hit.userData.card);
      else if (hit?.userData?.offering) onOfferingClick && onOfferingClick(hit.userData.offering);
    }
  }

  function onWheel(e) {
    e.preventDefault();
    glideAnim = null;
    target.dist += e.deltaY * 0.0045;
    clampCameraTarget();
  }

  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  dom.addEventListener('wheel', onWheel, { passive: false });

  // ============ 9. 主渲染循环 ============
  let rafId = 0;
  let destroyed = false;
  const clock = new THREE.Clock();
  const steleHintWorld = new THREE.Vector3();
  let lastT = 0;

  function tick() {
    if (destroyed) return;
    rafId = requestAnimationFrame(tick);
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, t - lastT);
    lastT = t;

    // 镜头顺滑插值或预设飞行
    if (glideAnim) {
      const p = Math.min(1, (performance.now() - glideAnim.t0) / glideAnim.ms);
      const e = 1 - Math.pow(1 - p, 3);
      cam.tx = glideAnim.from.tx + (glideAnim.to.tx - glideAnim.from.tx) * e;
      cam.ty = glideAnim.from.ty + (glideAnim.to.ty - glideAnim.from.ty) * e;
      cam.tz = glideAnim.from.tz + (glideAnim.to.tz - glideAnim.from.tz) * e;
      cam.dist = glideAnim.from.dist + (glideAnim.to.dist - glideAnim.from.dist) * e;
      cam.yaw = glideAnim.from.yaw + (glideAnim.to.yaw - glideAnim.from.yaw) * e;
      cam.pitch = glideAnim.from.pitch + (glideAnim.to.pitch - glideAnim.from.pitch) * e;
      if (p >= 1) glideAnim = null;
    } else {
      const k = 0.09;
      cam.tx += (target.tx - cam.tx) * k;
      cam.ty += (target.ty - cam.ty) * k;
      cam.tz += (target.tz - cam.tz) * k;
      cam.dist += (target.dist - cam.dist) * k;
      cam.yaw += (target.yaw - cam.yaw) * k;
      cam.pitch += (target.pitch - cam.pitch) * k;
    }

    // 轻微呼吸与鼠标视差（营造身临画卷之感）
    const swayYaw = dragging ? 0 : (pointerNdc.x * 0.032 + Math.sin(t * 0.28) * 0.009);
    const swayPitch = dragging ? 0 : (-pointerNdc.y * 0.018);
    const yaw = cam.yaw + swayYaw;
    const pitch = Math.max(0.04, Math.min(0.50, cam.pitch + swayPitch));
    const hDist = Math.cos(pitch) * cam.dist;

    camera.position.set(
      cam.tx + Math.sin(yaw) * hDist,
      cam.ty + Math.sin(pitch) * cam.dist,
      cam.tz + Math.cos(yaw) * hDist
    );
    camera.lookAt(cam.tx, cam.ty, cam.tz);

    // 着色器与环境动画
    skyUniforms.uTime.value = t;
    for (const mm of mistMats) mm.uniforms.uTime.value = t;
    if (waterMat) waterMat.uniforms.uTime.value = t;

    // 碑石悬停流光渐变
    const targetAura = hoveredStele ? 0.34 : (0.04 + 0.03 * Math.sin(t * 2.2));
    steleGroup.userData.auraMat.opacity += (targetAura - steleGroup.userData.auraMat.opacity) * 0.12;
    const targetLight = hoveredStele ? 2.4 : 0.25;
    steleGroup.userData.glowLight.intensity += (targetLight - steleGroup.userData.glowLight.intensity) * 0.12;

    // 香火 / 烽火与烟雾
    burner.update(t);

    // 古树枝叶微风轻拂 + 悬挂木牌随风摇曳
    if (treeBuilt.canopyGroup) {
      treeBuilt.canopyGroup.rotation.z = Math.sin(t * 0.9) * 0.014;
    }
    for (const c of cardEntries) {
      const p = c.pivot;
      const isHov = hoveredInteractive === c.hitMesh;
      p.rotation.z = Math.sin(t * p.userData.swaySpeed + p.userData.swayPhase) * p.userData.swayAmp;
      p.rotation.x = Math.cos(t * p.userData.swaySpeed * 0.7 + p.userData.swayPhase) * (p.userData.swayAmp * 0.45);
      const targetS = isHov ? 1.18 : 1.0;
      c.hitMesh.scale.x += (targetS - c.hitMesh.scale.x) * 0.16;
      c.hitMesh.scale.y += (targetS - c.hitMesh.scale.y) * 0.16;
    }
    for (const o of offeringEntries) {
      const isHov = hoveredInteractive === o.hitMesh;
      const ty = isHov ? 0.44 : 0.34;
      o.hitMesh.position.y += (ty - o.hitMesh.position.y) * 0.15;
    }

    // 建筑内动态元素（浑仪旋转、战旗飘动、复原殿宇金影呼吸）
    for (const obj of archAnimated) {
      if (obj.userData.isArmillary) {
        obj.userData.isArmillary.r2.rotation.y = t * 0.35;
        obj.userData.isArmillary.r3.rotation.x = t * 0.22;
      } else if (obj.userData.isGhost) {
        obj.position.y = 1.83 + Math.sin(t * 1.4) * 0.06;
      } else {
        obj.traverse((child) => {
          if (child.userData?.isBannerCloth) {
            const arr = child.geometry.attributes.position.array;
            const base = child.userData.basePos;
            for (let i = 0; i < arr.length; i += 3) {
              const bx = base[i];
              arr[i + 2] = base[i + 2] + Math.sin(bx * 3.8 - t * 4.5) * 0.11 * bx;
            }
            child.geometry.attributes.position.needsUpdate = true;
          }
        });
      }
    }

    // 3D 氛围粒子更新
    const pa = pGeo.attributes.position.array;
    for (let i = 0; i < pCount; i++) {
      const meta = pMeta[i];
      if (pStyle.wander) {
        pa[i * 3] += Math.cos(t * 0.7 * meta.spd + meta.ph) * 0.008;
        pa[i * 3 + 1] += Math.sin(t * 0.9 * meta.spd + meta.ph) * 0.006;
      } else {
        pa[i * 3] += (pStyle.vx + Math.sin(t * 0.8 + meta.ph) * 0.15) * dt * meta.spd;
        pa[i * 3 + 1] += pStyle.vy * dt * meta.spd;
      }
      if (pa[i * 3 + 1] < 0.05) { pa[i * 3 + 1] = 10.5; pa[i * 3] = (Math.random() - 0.5) * 22; }
      if (pa[i * 3] > 12) pa[i * 3] = -12;
      if (pa[i * 3] < -12) pa[i * 3] = 12;
    }
    pGeo.attributes.position.needsUpdate = true;
    if (pStyle.glow && pStyle.wander) {
      pMat.opacity = 0.55 + 0.35 * Math.sin(t * 2.4);
    }

    renderer.render(scene, camera);

    // 投影碑石提示标签到屏幕坐标
    if (onSteleProject) {
      steleHintWorld.set(STELE_POS.x + 0.88, steleGroup.userData.steleTopY - 0.45, STELE_POS.z);
      steleHintWorld.project(camera);
      const cw = dom.clientWidth || width;
      const ch = dom.clientHeight || height;
      onSteleProject(
        (steleHintWorld.x * 0.5 + 0.5) * cw,
        (-steleHintWorld.y * 0.5 + 0.5) * ch,
        hoveredStele
      );
    }
  }
  tick();

  return {
    domElement: dom,
    lightIncense: () => burner.light(),
    setCards,
    setOfferings,
    focusPreset,
    resize: (w, h) => {
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    },
    destroy: () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      skyGeo.dispose();
      groundGeo.dispose();
      mistGeo.dispose();
      pGeo.dispose();
      mtnObjs.forEach((o) => { o.geo.dispose(); o.mat.dispose(); });
      P.dispose();
      renderer.dispose();
      dom.remove();
    },
  };
}
