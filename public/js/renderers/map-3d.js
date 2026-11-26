// Three.js 九州青绿立体舆图渲染引擎
// 结合 china.json 精确 Albers 轮廓、中国真实地势起伏、宋代《千里江山图》青绿设色 GLSL 着色器、
// 流动水系、微缩万里长城、云海流雾与 3D 坐标灯标。
import * as THREE from 'three';
import { project } from '../core/spatial.js';

// 世界空间与 Albers 投影的统一换算（1 世界单位 = 100 Albers 像素）
export const WORLD_SCALE = 0.01;
const DOMAIN = { xMin: -6.8, xMax: 6.8, zMin: -5.2, zMax: 5.2 };
const DOMAIN_W = DOMAIN.xMax - DOMAIN.xMin;
const DOMAIN_D = DOMAIN.zMax - DOMAIN.zMin;
const TEX_W = 512;
const TEX_H = 384;

export function geoToXZ(lon, lat) {
  const [px, py] = project(lon, lat);
  return [px * WORLD_SCALE, py * WORLD_SCALE];
}

// 中国真实宏观地势特征（青藏高原、三大阶梯、五大山脉、四大盆地、平原与荒漠）
const TOPO_FEATURES = [
  // 青藏高原主体与喜马拉雅、冈底斯、唐古拉山
  { lon: 88.0, lat: 32.2, rx: 10.5, ry: 4.8, h: 0.72, biome: 0.42 },
  { lon: 83.5, lat: 29.2, rx: 6.5,  ry: 2.2, h: 0.48, biome: 0.35 },
  { lon: 93.0, lat: 29.8, rx: 5.8,  ry: 2.4, h: 0.46, biome: 0.25 },
  { lon: 96.5, lat: 33.8, rx: 5.5,  ry: 3.0, h: 0.38, biome: 0.42 },
  // 昆仑山脉 & 阿尔金山
  { lon: 82.0, lat: 36.2, rx: 7.0,  ry: 1.8, h: 0.45, biome: 0.75 },
  { lon: 91.5, lat: 37.2, rx: 5.2,  ry: 1.6, h: 0.36, biome: 0.78 },
  // 天山 & 阿尔泰山
  { lon: 83.0, lat: 42.6, rx: 7.2,  ry: 1.5, h: 0.42, biome: 0.68 },
  { lon: 90.0, lat: 43.4, rx: 4.2,  ry: 1.4, h: 0.30, biome: 0.72 },
  { lon: 88.5, lat: 47.6, rx: 3.8,  ry: 1.6, h: 0.28, biome: 0.62 },
  // 祁连山与河西走廊
  { lon: 99.0, lat: 38.4, rx: 4.2,  ry: 1.4, h: 0.36, biome: 0.72 },
  // 横断山脉与云贵高原
  { lon: 99.8, lat: 28.2, rx: 3.2,  ry: 4.5, h: 0.46, biome: 0.16 },
  { lon: 103.5, lat: 25.5, rx: 4.5, ry: 3.0, h: 0.28, biome: 0.12 },
  { lon: 107.2, lat: 26.6, rx: 3.8, ry: 2.4, h: 0.22, biome: 0.10 },
  // 秦岭与大巴山（南北分界脊梁）
  { lon: 107.8, lat: 33.8, rx: 4.4, ry: 1.25, h: 0.34, biome: 0.28 },
  { lon: 111.0, lat: 33.4, rx: 3.0, ry: 1.3, h: 0.24, biome: 0.30 },
  // 黄土高原、吕梁山、太行山、燕山
  { lon: 108.5, lat: 36.8, rx: 4.2, ry: 2.6, h: 0.24, biome: 0.78 },
  { lon: 113.2, lat: 37.5, rx: 2.2, ry: 3.4, h: 0.28, biome: 0.56 },
  { lon: 116.5, lat: 40.8, rx: 3.6, ry: 1.4, h: 0.25, biome: 0.54 },
  // 阴山与蒙古高原南缘
  { lon: 110.5, lat: 41.8, rx: 6.5, ry: 1.8, h: 0.22, biome: 0.84 },
  // 大兴安岭 & 长白山
  { lon: 121.0, lat: 48.0, rx: 3.4, ry: 5.5, h: 0.26, biome: 0.26 },
  { lon: 128.0, lat: 42.2, rx: 2.8, ry: 3.0, h: 0.28, biome: 0.22 },
  // 泰山、大别山、黄山、武夷山、南岭、台湾中央山脉
  { lon: 117.2, lat: 36.2, rx: 1.6, ry: 1.1, h: 0.18, biome: 0.38 },
  { lon: 115.6, lat: 31.2, rx: 2.2, ry: 1.3, h: 0.17, biome: 0.18 },
  { lon: 118.2, lat: 29.8, rx: 2.2, ry: 1.6, h: 0.22, biome: 0.10 },
  { lon: 117.4, lat: 27.0, rx: 2.6, ry: 3.2, h: 0.24, biome: 0.08 },
  { lon: 112.8, lat: 25.2, rx: 4.6, ry: 1.6, h: 0.21, biome: 0.08 },
  { lon: 121.0, lat: 23.8, rx: 1.1, ry: 2.0, h: 0.28, biome: 0.10 },
  { lon: 109.7, lat: 19.1, rx: 1.2, ry: 1.0, h: 0.16, biome: 0.08 },
  // 盆地与大平原压低（凸显盆地环山与水网冲积平原）
  { lon: 83.2, lat: 39.4, rx: 6.2,  ry: 2.6, h: -0.26, biome: 0.96 }, // 塔里木大漠
  { lon: 105.0, lat: 30.6, rx: 2.8, ry: 2.1, h: -0.22, biome: 0.14 }, // 巴蜀盆地
  { lon: 115.8, lat: 35.4, rx: 4.2, ry: 3.4, h: -0.14, biome: 0.44 }, // 中原华北平原
  { lon: 113.4, lat: 30.2, rx: 3.0, ry: 2.0, h: -0.15, biome: 0.12 }, // 江汉荆襄平原
  { lon: 120.0, lat: 31.4, rx: 2.8, ry: 2.2, h: -0.16, biome: 0.08 }, // 江南太湖平原
  { lon: 124.8, lat: 45.2, rx: 3.6, ry: 3.6, h: -0.14, biome: 0.34 }, // 松嫩东北平原
];

// 简易确定性噪声，用于烘焙自然山脊皴纹
function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function ridgedFbm(x, y) {
  let v = 0, amp = 0.55, freq = 1.0;
  for (let i = 0; i < 4; i++) {
    const n = 1.0 - Math.abs(vnoise(x * freq, y * freq) * 2.0 - 1.0);
    v += n * n * amp;
    freq *= 2.15;
    amp *= 0.48;
  }
  return v;
}

// 烘焙 512x384 地形数据纹理（R: 海拔高度, G: 陆地遮罩, B: 海岸近海光晕, A: 干湿风物指数）
function bakeTerrainData(geoJson) {
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = TEX_W;
  maskCanvas.height = TEX_H;
  const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  mctx.fillStyle = '#000';
  mctx.fillRect(0, 0, TEX_W, TEX_H);

  const toCanvas = (lon, lat) => {
    const [wx, wz] = geoToXZ(lon, lat);
    return [
      ((wx - DOMAIN.xMin) / DOMAIN_W) * TEX_W,
      ((wz - DOMAIN.zMin) / DOMAIN_D) * TEX_H,
    ];
  };

  mctx.fillStyle = '#fff';
  mctx.beginPath();
  for (const f of geoJson.features) {
    const g = f.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    for (const poly of polys) {
      for (const ring of poly) {
        for (let i = 0; i < ring.length; i++) {
          const [cx, cy] = toCanvas(ring[i][0], ring[i][1]);
          if (i === 0) mctx.moveTo(cx, cy);
          else mctx.lineTo(cx, cy);
        }
        mctx.closePath();
      }
    }
  }
  mctx.fill();

  // 近海波纹光晕（多档模糊叠加）
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = TEX_W;
  haloCanvas.height = TEX_H;
  const hctx = haloCanvas.getContext('2d', { willReadFrequently: true });
  hctx.fillStyle = '#000';
  hctx.fillRect(0, 0, TEX_W, TEX_H);
  hctx.globalCompositeOperation = 'lighter';
  for (const [blur, alpha] of [[4, 0.48], [12, 0.34], [26, 0.24]]) {
    hctx.filter = `blur(${blur}px)`;
    hctx.globalAlpha = alpha;
    hctx.drawImage(maskCanvas, 0, 0);
  }
  hctx.filter = 'none';
  hctx.globalAlpha = 1;

  // 轻度海岸倒角模糊（使边缘顺滑不锯齿）
  const softCanvas = document.createElement('canvas');
  softCanvas.width = TEX_W;
  softCanvas.height = TEX_H;
  const sctx = softCanvas.getContext('2d', { willReadFrequently: true });
  sctx.filter = 'blur(1.4px)';
  sctx.drawImage(maskCanvas, 0, 0);

  const rawMask = mctx.getImageData(0, 0, TEX_W, TEX_H).data;
  const softMask = sctx.getImageData(0, 0, TEX_W, TEX_H).data;
  const haloData = hctx.getImageData(0, 0, TEX_W, TEX_H).data;

  // 预计算特征在世界坐标中的中心与尺度
  const feats = TOPO_FEATURES.map((f) => {
    const [wx, wz] = geoToXZ(f.lon, f.lat);
    const [wxR] = geoToXZ(f.lon + f.rx, f.lat);
    const [, wzB] = geoToXZ(f.lon, f.lat - f.ry);
    return {
      wx,
      wz,
      sx: Math.max(0.18, Math.abs(wxR - wx)),
      sz: Math.max(0.18, Math.abs(wzB - wz)),
      h: f.h,
      biome: f.biome,
    };
  });

  const rgba = new Uint8Array(TEX_W * TEX_H * 4);
  const elevGrid = new Float32Array(TEX_W * TEX_H);

  for (let py = 0; py < TEX_H; py++) {
    const v = py / (TEX_H - 1);
    const wz = DOMAIN.zMin + v * DOMAIN_D;
    for (let px = 0; px < TEX_W; px++) {
      const u = px / (TEX_W - 1);
      const wx = DOMAIN.xMin + u * DOMAIN_W;
      const idx = py * TEX_W + px;
      const p4 = idx * 4;

      const mRaw = rawMask[p4] / 255;
      const mSoft = softMask[p4] / 255;
      const halo = Math.min(1, haloData[p4] / 255);

      // 东南低、西北高的大地阶梯基调 + 山川盆地叠加
      const stepBase = 0.08 + Math.max(0, Math.min(1, (-wx + 3.2) / 7.8)) * 0.14;
      let h = stepBase;
      // 干湿风物基调（西北大漠偏向 0.85，江南岭南偏向 0.12）
      let biomeSum = 0.42 + Math.max(-0.34, Math.min(0.42, (-wx - wz * 0.9) * 0.085));
      let biomeW = 1.0;

      if (mSoft > 0.02) {
        for (let k = 0; k < feats.length; k++) {
          const ft = feats[k];
          const dx = (wx - ft.wx) / ft.sx;
          const dz = (wz - ft.wz) / ft.sz;
          const d2 = dx * dx + dz * dz;
          if (d2 > 6.5) continue;
          const w = Math.exp(-d2 * 0.95);
          h += ft.h * w;
          biomeSum += ft.biome * w * 1.4;
          biomeW += w * 1.4;
        }
        // 山脊皴法微观起伏
        const rNoise = ridgedFbm(wx * 1.35 + 4.1, wz * 1.35 + 2.7);
        const detail = (rNoise - 0.35) * (0.14 + Math.max(0, h) * 0.42);
        h = Math.max(0.04, Math.min(1.0, h + detail));
      } else {
        h = 0;
      }

      const landFactor = Math.min(1, mSoft * 1.15);
      const finalH = h * landFactor;
      elevGrid[idx] = finalH;

      const biome = Math.max(0, Math.min(1, biomeSum / biomeW));
      rgba[p4] = Math.round(finalH * 255);
      rgba[p4 + 1] = Math.round(Math.min(1, mRaw * 0.55 + mSoft * 0.45) * 255);
      rgba[p4 + 2] = Math.round(halo * 255);
      rgba[p4 + 3] = Math.round(biome * 255);
    }
  }

  const texture = new THREE.DataTexture(rgba, TEX_W, TEX_H, THREE.RGBAFormat);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  // PlaneGeometry.rotateX(-PI/2) 后 uv.y=1 对应北(-Z)、uv.y=0 对应南(+Z)，故需 flipY=true 使 py=0(北) 落于 uv.y=1
  texture.flipY = true;
  texture.needsUpdate = true;

  // CPU 端高度采样器，保证河流、城墙与灯标严丝合缝贴合 3D 山川
  function sampleElevation(wx, wz) {
    const u = Math.max(0, Math.min(1, (wx - DOMAIN.xMin) / DOMAIN_W));
    const v = Math.max(0, Math.min(1, (wz - DOMAIN.zMin) / DOMAIN_D));
    const fx = u * (TEX_W - 1);
    const fy = v * (TEX_H - 1);
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const x1 = Math.min(TEX_W - 1, x0 + 1), y1 = Math.min(TEX_H - 1, y0 + 1);
    const tx = fx - x0, ty = fy - y0;
    const h00 = elevGrid[y0 * TEX_W + x0], h10 = elevGrid[y0 * TEX_W + x1];
    const h01 = elevGrid[y1 * TEX_W + x0], h11 = elevGrid[y1 * TEX_W + x1];
    const h = (h00 * (1 - tx) + h10 * tx) * (1 - ty) + (h01 * (1 - tx) + h11 * tx) * ty;
    return h > 0.01 ? 0.045 + Math.pow(h, 1.12) * 0.62 : 0.015;
  }

  return { texture, sampleElevation };
}

// ============ 《千里江山 × 古宣纸舆图》自定义 GLSL 着色器 ============
const TERRAIN_VERT = /* glsl */ `
  uniform sampler2D uDataTex;
  uniform vec2 uDomainMin;
  uniform vec2 uDomainSize;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vElev;
  varying float vMask;
  varying float vHalo;
  varying float vBiome;

  float dispY(float elev, float mask) {
    float land = smoothstep(0.08, 0.55, mask);
    return mix(-0.015, 0.045 + pow(max(0.0, elev), 1.12) * 0.62, land);
  }

  void main() {
    vUv = uv;
    vec4 d = texture2D(uDataTex, uv);
    vElev = d.r;
    vMask = d.g;
    vHalo = d.b;
    vBiome = d.a;

    vec3 pos = position;
    pos.y = dispY(d.r, d.g);
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const TERRAIN_FRAG = /* glsl */ `
  uniform sampler2D uDataTex;
  uniform float uTime;
  uniform vec2 uTexel;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vElev;
  varying float vMask;
  varying float vHalo;
  varying float vBiome;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.05 + vec2(13.4, 7.2);
      a *= 0.5;
    }
    return v;
  }

  float sampleY(vec2 uv) {
    vec4 d = texture2D(uDataTex, clamp(uv, 0.0, 1.0));
    float land = smoothstep(0.08, 0.55, d.g);
    return mix(-0.015, 0.045 + pow(max(0.0, d.r), 1.12) * 0.62, land);
  }

  void main() {
    // 精细法线采样（注意 flipY=true 下 uv.y 增大指向北 -Z，故 Z 分量为 hU - hD）
    float hL = sampleY(vUv - vec2(uTexel.x, 0.0));
    float hR = sampleY(vUv + vec2(uTexel.x, 0.0));
    float hD = sampleY(vUv - vec2(0.0, uTexel.y));
    float hU = sampleY(vUv + vec2(0.0, uTexel.y));
    vec3 N = normalize(vec3((hL - hR) * 18.0, 1.0, (hU - hD) * 18.0));

    vec3 sunDir = normalize(vec3(0.55, 0.78, 0.36));
    vec3 fillDir = normalize(vec3(-0.55, 0.65, -0.45));
    float diff = clamp(dot(N, sunDir), 0.0, 1.0);
    float fill = clamp(dot(N, fillDir), 0.0, 1.0);
    float slope = 1.0 - clamp(N.y, 0.0, 1.0);

    // 宣纸纤维与矿物颜料颗粒
    float paper = fbm(vWorldPos.xz * 7.5);
    float fineGrain = noise(vWorldPos.xz * 42.0);
    float wash = fbm(vWorldPos.xz * 2.1 + vec2(3.1, -1.7));

    // ====== 海洋（古宣纸淡青色 + 海岸动态水波纹 + 计里画方） ======
    vec3 seaOuter = vec3(0.902, 0.865, 0.782);   // 卷边熟宣暖色
    vec3 seaMid   = vec3(0.795, 0.840, 0.822);   // 淡青绿古海
    vec3 seaShore = vec3(0.620, 0.732, 0.742);   // 沿岸石青晕染
    vec3 seaCol = mix(seaOuter, seaMid, smoothstep(0.04, 0.50, vHalo));
    seaCol = mix(seaCol, seaShore, smoothstep(0.42, 0.90, vHalo));

    // 传统海水纹（沿海岸外扩的细腻动态涟漪）
    float wavePhase = vHalo * 36.0 - uTime * 0.85 + wash * 2.8;
    float shoreWaves = pow(0.5 + 0.5 * sin(wavePhase), 6.0) * smoothstep(0.10, 0.76, vHalo) * (1.0 - smoothstep(0.84, 0.98, vHalo));
    seaCol = mix(seaCol, vec3(0.96, 0.94, 0.89), shoreWaves * 0.38);

    // 远海淡墨水纹与古图计里画方格网
    float openRipple = sin(vWorldPos.x * 8.0 + wash * 4.5 + uTime * 0.35) * sin(vWorldPos.z * 9.5 - uTime * 0.25);
    seaCol -= vec3(0.022, 0.018, 0.014) * smoothstep(0.55, 0.95, openRipple) * 0.32;
    vec2 grid = abs(fract(vWorldPos.xz * 1.15 - 0.5) - 0.5) / fwidth(vWorldPos.xz * 1.15);
    float gridLine = 1.0 - min(min(grid.x, grid.y), 1.0);
    seaCol = mix(seaCol, vec3(0.52, 0.47, 0.39), gridLine * 0.08);

    // 海岸投下的浅墨暗影（增加浮雕立体悬浮感）
    float coastShadow = smoothstep(0.64, 0.96, vHalo) * (1.0 - smoothstep(0.42, 0.56, vMask));
    seaCol *= 1.0 - coastShadow * 0.12;

    // ====== 九州陆地（千里江山青绿矿物设色 + 泥金勾脊） ======
    vec3 colXuan      = vec3(0.935, 0.892, 0.794); // 熟宣平原
    vec3 colOchre     = vec3(0.855, 0.750, 0.578); // 赭石黄土/西域丝路
    vec3 colJiangnan  = vec3(0.778, 0.838, 0.742); // 江南嫩绿水乡
    vec3 colMalachite = vec3(0.395, 0.585, 0.475); // 石绿中麓
    vec3 colAzurite   = vec3(0.215, 0.395, 0.460); // 石青崇山
    vec3 colSnow      = vec3(0.955, 0.938, 0.895); // 昆仑雪峰胡粉
    vec3 colGold      = vec3(0.915, 0.770, 0.465); // 泥金勾山脊

    // 按风物干湿调制平原底色
    vec3 baseLand = mix(colJiangnan, colXuan, smoothstep(0.08, 0.45, vBiome));
    baseLand = mix(baseLand, colOchre, smoothstep(0.56, 0.92, vBiome));

    // 按海拔与坡度逐层晕染石绿 -> 石青 -> 雪顶
    float greenMix = smoothstep(0.14, 0.42, vElev) * (1.0 - vBiome * 0.32) + slope * 0.32;
    vec3 landCol = mix(baseLand, colMalachite, clamp(greenMix * 0.76, 0.0, 0.86));
    float blueMix = smoothstep(0.34, 0.74, vElev) + slope * smoothstep(0.20, 0.55, vElev) * 0.42;
    landCol = mix(landCol, colAzurite, clamp(blueMix * 0.80, 0.0, 0.88));
    float snowMix = smoothstep(0.70, 0.94, vElev + (wash - 0.5) * 0.12);
    landCol = mix(landCol, colSnow, snowMix * 0.82);

    // 淡墨等高线与山麓披麻皴肌理
    float contourFreq = vElev * 22.0;
    float contour = 1.0 - smoothstep(0.0, 0.08, abs(fract(contourFreq) - 0.5));
    landCol = mix(landCol, vec3(0.20, 0.18, 0.15), contour * smoothstep(0.14, 0.45, vElev) * 0.12);

    // 温润明朗的山水光照（避免暗面死黑）
    float lightTerm = 0.78 + diff * 0.30 + fill * 0.14 - slope * 0.06;
    landCol *= lightTerm;

    // 泥金高光勾勒迎光山脊（宋代青绿金碧韵味）
    float goldRim = smoothstep(0.26, 0.68, vElev) * pow(diff, 2.4) * smoothstep(0.08, 0.42, slope);
    landCol = mix(landCol, colGold, clamp(goldRim * 0.65, 0.0, 0.55));

    // 融合陆地与海洋，并以焦墨细笔勾勒疆界海岸线
    float landBlend = smoothstep(0.42, 0.54, vMask);
    vec3 col = mix(seaCol, landCol, landBlend);

    float coastInk = exp(-pow((vMask - 0.48) / 0.045, 2.0));
    col = mix(col, vec3(0.175, 0.148, 0.118), coastInk * 0.74);

    // 叠加细腻宣纸肌理
    col *= 0.96 + paper * 0.055 + (fineGrain - 0.5) * 0.024;

    // 边缘古卷柔暗晕染（消融世界尽头，融入画底）
    float edgeX = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
    float edgeY = smoothstep(0.0, 0.13, vUv.y) * smoothstep(1.0, 0.87, vUv.y);
    float scrollMask = edgeX * edgeY;
    vec3 bgPaper = vec3(0.915, 0.878, 0.796);
    col = mix(bgPaper, col, scrollMask);

    gl_FragColor = vec4(col, 1.0);
  }
`;

// 流动江河着色器
const RIVER_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const RIVER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uHighlight;
  uniform float uDashed;
  varying vec2 vUv;
  void main() {
    float edge = 1.0 - smoothstep(0.32, 0.5, abs(vUv.y - 0.5));
    float flow = 0.5 + 0.5 * sin(vUv.x * 38.0 - uTime * 2.2);
    vec3 col = mix(uColor, uHighlight, pow(flow, 3.0) * 0.55);
    float alpha = edge * 0.88;
    if (uDashed > 0.5) {
      float dash = step(0.32, fract(vUv.x * 26.0 - uTime * 0.25));
      alpha *= dash * 0.78;
    }
    gl_FragColor = vec4(col, alpha);
  }
`;

// 轻柔飘动的山间水墨流云着色器
const CLOUD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const CLOUD_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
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
    vec2 q = vUv * 2.0 - 1.0;
    float radial = 1.0 - smoothstep(0.15, 0.98, length(q * vec2(0.95, 1.35)));
    float n = fbm(vUv * vec2(3.6, 2.2) + vec2(uTime * 0.035 + uSeed, uSeed * 0.7));
    float cloud = smoothstep(0.36, 0.76, n) * radial;
    gl_FragColor = vec4(vec3(0.97, 0.95, 0.90), cloud * uOpacity);
  }
`;

// 构建贴合地形起伏的 3D 丝带几何体（用于长江、黄河、淮河、珠江、大运河）
function buildRiverRibbon(lonLatPts, sampleElevation, width = 0.055, yOffset = 0.018) {
  const pts3 = lonLatPts.map(([lon, lat]) => {
    const [wx, wz] = geoToXZ(lon, lat);
    return new THREE.Vector3(wx, sampleElevation(wx, wz) + yOffset, wz);
  });
  const curve = new THREE.CatmullRomCurve3(pts3);
  const segs = Math.max(40, lonLatPts.length * 6);
  const sampled = curve.getPoints(segs);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const p = sampled[i];
    const prev = sampled[Math.max(0, i - 1)];
    const next = sampled[Math.min(segs, i + 1)];
    const tangent = new THREE.Vector3().subVectors(next, prev).normalize();
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    // 河道自上游向下游渐宽
    const t = i / segs;
    const hw = width * (0.45 + 0.65 * Math.pow(t, 0.7));
    const y = sampleElevation(p.x, p.z) + yOffset;
    positions.push(p.x - side.x * hw, y, p.z - side.z * hw);
    positions.push(p.x + side.x * hw, y, p.z + side.z * hw);
    uvs.push(t, 0, t, 1);
    if (i < segs) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

// 微缩万里长城（嘉峪关 → 榆林 → 大同 → 居庸关 → 山海关）
const GREAT_WALL_COORDS = [
  [98.2, 39.8], [100.4, 38.9], [102.6, 37.9], [104.8, 37.6], [106.8, 37.8],
  [109.2, 38.3], [111.4, 39.5], [113.3, 40.1], [115.2, 40.3], [116.1, 40.4],
  [117.3, 40.5], [118.6, 40.2], [119.75, 40.0],
];

function buildGreatWall(sampleElevation) {
  const group = new THREE.Group();
  const pts = GREAT_WALL_COORDS.map(([lon, lat]) => {
    const [wx, wz] = geoToXZ(lon, lat);
    return new THREE.Vector3(wx, sampleElevation(wx, wz) + 0.025, wz);
  });
  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 90;
  const sampled = curve.getPoints(segs);

  // 城墙本体（精巧暖金赭石浮雕墙脊）
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xc4a268,
    roughness: 0.72,
    metalness: 0.18,
  });
  const tubeGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(sampled.map((p) => new THREE.Vector3(p.x, sampleElevation(p.x, p.z) + 0.015, p.z))),
    segs,
    0.0085,
    5,
    false
  );
  const wallMesh = new THREE.Mesh(tubeGeo, wallMat);
  wallMesh.scale.y = 1.5;
  group.add(wallMesh);

  // 沿线微缩烽火敌楼（InstancedMesh 零开销）
  const towerCount = 16;
  const towerGeo = new THREE.BoxGeometry(0.022, 0.036, 0.022);
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xa67c44, roughness: 0.65, metalness: 0.2 });
  const towers = new THREE.InstancedMesh(towerGeo, towerMat, towerCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < towerCount; i++) {
    const p = curve.getPoint(i / (towerCount - 1));
    const y = sampleElevation(p.x, p.z);
    dummy.position.set(p.x, y + 0.024, p.z);
    dummy.rotation.y = (i * 0.7) % Math.PI;
    dummy.updateMatrix();
    towers.setMatrixAt(i, dummy.matrix);
  }
  towers.instanceMatrix.needsUpdate = true;
  group.add(towers);
  return group;
}

export function createMap3D(container, { geoJson, rivers, canals, lakes, entities, roleMeta, onFrame }) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.domElement.className = 'map-canvas';
  container.insertBefore(renderer.domElement, container.firstChild);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeae0ca);
  scene.fog = new THREE.FogExp2(0xeae0ca, 0.032);

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);

  // 温润古典光照
  const hemi = new THREE.HemisphereLight(0xfff7e4, 0x6f837a, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d2, 1.35);
  sun.position.set(6, 9, -4);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xa3c2c4, 0.45);
  rim.position.set(-7, 4, 6);
  scene.add(rim);

  // 1. 烘焙地形纹理与 3D 浮雕网格
  const { texture: dataTex, sampleElevation } = bakeTerrainData(geoJson);
  const terrainGeo = new THREE.PlaneGeometry(DOMAIN_W, DOMAIN_D, 240, 180);
  terrainGeo.rotateX(-Math.PI / 2);
  const terrainUniforms = {
    uDataTex: { value: dataTex },
    uDomainMin: { value: new THREE.Vector2(DOMAIN.xMin, DOMAIN.zMin) },
    uDomainSize: { value: new THREE.Vector2(DOMAIN_W, DOMAIN_D) },
    uTime: { value: 0 },
    uTexel: { value: new THREE.Vector2(1 / TEX_W, 1 / TEX_H) },
  };
  const terrainMat = new THREE.ShaderMaterial({
    vertexShader: TERRAIN_VERT,
    fragmentShader: TERRAIN_FRAG,
    uniforms: terrainUniforms,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  scene.add(terrainMesh);

  // 2. 3D 流动水系（纤柔青绿与古金水脉）
  const riverMats = [];
  for (const [name, pts] of Object.entries(rivers)) {
    const isYellow = name === '黄河';
    const mat = new THREE.ShaderMaterial({
      vertexShader: RIVER_VERT,
      fragmentShader: RIVER_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(isYellow ? 0xae9058 : 0x528d96) },
        uHighlight: { value: new THREE.Color(isYellow ? 0xf2dfaa : 0xd2ecea) },
        uDashed: { value: 0.0 },
      },
    });
    riverMats.push(mat);
    const ribbon = new THREE.Mesh(buildRiverRibbon(pts, sampleElevation, isYellow ? 0.036 : 0.040, 0.016), mat);
    scene.add(ribbon);
  }
  for (const pts of Object.values(canals)) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: RIVER_VERT,
      fragmentShader: RIVER_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0x527d8a) },
        uHighlight: { value: new THREE.Color(0xdfeeec) },
        uDashed: { value: 1.0 },
      },
    });
    riverMats.push(mat);
    scene.add(new THREE.Mesh(buildRiverRibbon(pts, sampleElevation, 0.026, 0.018), mat));
  }

  // 3. 四大名湖（洞庭、鄱阳、太湖、青海湖）
  const lakeMat = new THREE.MeshStandardMaterial({
    color: 0x5c9096,
    roughness: 0.25,
    metalness: 0.15,
    transparent: true,
    opacity: 0.82,
  });
  for (const pts of Object.values(lakes)) {
    const shape = new THREE.Shape();
    let cx = 0, cz = 0;
    const xz = pts.map(([lon, lat]) => {
      const p = geoToXZ(lon, lat);
      cx += p[0]; cz += p[1];
      return p;
    });
    cx /= xz.length; cz /= xz.length;
    xz.forEach(([x, z], i) => {
      if (i === 0) shape.moveTo(x - cx, -(z - cz));
      else shape.lineTo(x - cx, -(z - cz));
    });
    shape.closePath();
    const lg = new THREE.ShapeGeometry(shape);
    lg.rotateX(-Math.PI / 2);
    const lm = new THREE.Mesh(lg, lakeMat);
    lm.position.set(cx, sampleElevation(cx, cz) + 0.02, cz);
    scene.add(lm);
  }

  // 4. 北疆微缩万里长城
  scene.add(buildGreatWall(sampleElevation));

  // 5. 飘浮山间水墨流云（柔和不遮挡视线）
  const cloudMats = [];
  const cloudSeeds = [
    [-2.8, 1.05, -0.4, 3.2, 1.6, 0.36],
    [-1.4, 1.15, 0.9,  2.8, 1.4, 0.30],
    [2.6,  0.85, 1.4,  3.4, 1.7, 0.28],
    [3.5,  0.82, -1.6, 3.0, 1.5, 0.26],
    [-3.6, 0.92, -2.0, 3.4, 1.6, 0.32],
    [0.8,  0.98, 2.5,  3.2, 1.5, 0.28],
    [-0.5, 1.08, -2.6, 3.6, 1.6, 0.24],
  ];
  const cloudGeo = new THREE.PlaneGeometry(1, 1);
  cloudGeo.rotateX(-Math.PI / 2);
  cloudSeeds.forEach(([x, y, z, sx, sz, op], i) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: CLOUD_VERT,
      fragmentShader: CLOUD_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSeed: { value: i * 3.7 + 1.1 },
        uOpacity: { value: op },
      },
    });
    cloudMats.push(mat);
    const m = new THREE.Mesh(cloudGeo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, 1, sz);
    scene.add(m);
  });

  // 6. 空中微浮金尘（营造古画金箔浮尘氛围）
  const dustCount = 90;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 11;
    dustPos[i * 3 + 1] = 0.4 + Math.random() * 1.9;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 8.5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xdab96e,
    size: 0.045,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // 7. 3D 立体人文坐标玉柱与焦点光束（在三维地势上拔地而起）
  const entityPositions = entities.map((f) => {
    const [wx, wz] = geoToXZ(f.lon, f.lat);
    const wy = sampleElevation(wx, wz);
    return new THREE.Vector3(wx, wy, wz);
  });

  // 焦点光柱（顶部羽化渐隐的柔光丝柱）+ 地面晕染光环
  const focusBeacon = new THREE.Group();
  focusBeacon.visible = false;
  const beamGeo = new THREE.CylinderGeometry(0.005, 0.022, 0.56, 12, 1, true);
  beamGeo.translate(0, 0.28, 0);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xc84534) },
      uOpacity: { value: 0.55 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv; void main(){ float fade=pow(1.0-vUv.y, 1.8)*smoothstep(0.0, 0.12, vUv.y); gl_FragColor=vec4(uColor, fade*uOpacity); }`,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  focusBeacon.add(beamMesh);

  const ringGeo = new THREE.RingGeometry(0.045, 0.075, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xd4a348,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.015;
  focusBeacon.add(ringMesh);
  scene.add(focusBeacon);

  // 161 处精巧 3D 微雕玉钉（InstancedMesh）
  const pinGeo = new THREE.OctahedronGeometry(0.022, 0);
  const pinMat = new THREE.MeshStandardMaterial({
    roughness: 0.3,
    metalness: 0.28,
    emissive: new THREE.Color(0x221008),
    emissiveIntensity: 0.22,
  });
  const pinInst = new THREE.InstancedMesh(pinGeo, pinMat, entities.length);
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  const pinVisibility = new Uint8Array(entities.length).fill(1);
  const pinDimmed = new Uint8Array(entities.length).fill(0);

  function syncPins() {
    for (let i = 0; i < entities.length; i++) {
      const p = entityPositions[i];
      const f = entities[i];
      const vis = pinVisibility[i];
      const dim = pinDimmed[i];
      if (!vis) {
        dummy.position.set(0, -10, 0);
        dummy.scale.setScalar(0.0001);
      } else {
        const s = dim ? 0.45 : (f.kind === 'site' ? 1.15 : 0.95);
        dummy.position.set(p.x, p.y + 0.042 * s, p.z);
        dummy.scale.set(s, s * (f.kind === 'site' ? 1.35 : 1.0), s);
        dummy.rotation.y = f.kind === 'site' ? Math.PI / 4 : 0;
      }
      dummy.updateMatrix();
      pinInst.setMatrixAt(i, dummy.matrix);
      const hex = roleMeta[f.role]?.color || '#a8322d';
      colorTmp.set(hex);
      if (dim) colorTmp.lerp(new THREE.Color(0xb8ae99), 0.72);
      pinInst.setColorAt(i, colorTmp);
    }
    pinInst.instanceMatrix.needsUpdate = true;
    if (pinInst.instanceColor) pinInst.instanceColor.needsUpdate = true;
  }
  syncPins();
  scene.add(pinInst);

  // ============ 3D 相机状态与惯性控制 ============
  // 俯仰角 pitch: 0.64 (~37°) 为经典立体沙盘视角；1.48 (~85°) 为平展传统舆图视角
  const PITCH_3D = 0.68;
  const PITCH_FLAT = 1.48;
  const camState = {
    tx: 0.15, tz: -0.05, dist: 9.6, pitch: PITCH_3D, yaw: 0.0,
  };
  const camTarget = { ...camState };
  let mode3D = true;
  let pointerNdc = { x: 0, y: 0 };
  let isInteracting = false;
  let flyAnim = null;

  function computeFitState(w, h) {
    const aspect = Math.max(0.5, w / Math.max(1, h));
    // 兼顾宽屏桌面与竖屏手机的合适视距，完整收入九州全貌
    const baseDist = aspect < 0.85 ? 13.8 : aspect < 1.25 ? 11.2 : 9.4;
    return {
      tx: 0.18,
      tz: -0.08,
      dist: baseDist,
      pitch: mode3D ? PITCH_3D : PITCH_FLAT,
      yaw: 0.0,
    };
  }
  Object.assign(camState, computeFitState(width, height));
  Object.assign(camTarget, camState);

  function updateCameraMatrix(t) {
    // 细腻呼吸与鼠标微视差（不干扰拖拽）
    const pStrength = isInteracting ? 0 : (mode3D ? 0.022 : 0.006);
    const yaw = camState.yaw + pointerNdc.x * pStrength + Math.sin(t * 0.25) * 0.004;
    const pitch = Math.max(0.42, Math.min(1.52, camState.pitch - pointerNdc.y * pStrength * 0.6));
    const dist = camState.dist;

    const horiz = Math.cos(pitch) * dist;
    const camX = camState.tx + Math.sin(yaw) * horiz;
    const camY = Math.sin(pitch) * dist;
    const camZ = camState.tz + Math.cos(yaw) * horiz;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(camState.tx, 0.08, camState.tz);
    camera.updateMatrixWorld();
  }

  // 屏幕坐标 -> 世界地面 (y = 0.08) 交点（用于精准拖拽和鼠标锚点缩放）
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.08);
  const hitTmp = new THREE.Vector3();
  function screenToGround(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera({ x: nx, y: ny }, camera);
    return raycaster.ray.intersectPlane(groundPlane, hitTmp.clone());
  }

  // 世界坐标 -> 屏幕像素坐标
  const projTmp = new THREE.Vector3();
  function projectWorld(vec3) {
    const w = renderer.domElement.clientWidth || width;
    const h = renderer.domElement.clientHeight || height;
    projTmp.copy(vec3).project(camera);
    return [(projTmp.x * 0.5 + 0.5) * w, (-projTmp.y * 0.5 + 0.5) * h, projTmp.z];
  }
  function projectGeo(lon, lat, elevOffset = 0.03) {
    const [wx, wz] = geoToXZ(lon, lat);
    const wy = sampleElevation(wx, wz) + elevOffset;
    projTmp.set(wx, wy, wz).project(camera);
    const w = renderer.domElement.clientWidth || width;
    const h = renderer.domElement.clientHeight || height;
    return [(projTmp.x * 0.5 + 0.5) * w, (-projTmp.y * 0.5 + 0.5) * h];
  }

  function clampTarget() {
    camTarget.tx = Math.max(-4.8, Math.min(4.8, camTarget.tx));
    camTarget.tz = Math.max(-3.6, Math.min(3.6, camTarget.tz));
    camTarget.dist = Math.max(2.1, Math.min(16.5, camTarget.dist));
    camTarget.pitch = Math.max(0.42, Math.min(1.50, camTarget.pitch));
    camTarget.yaw = Math.max(-0.68, Math.min(0.68, camTarget.yaw));
  }

  function animateTo(targetPatch, ms = 680, onDone) {
    const from = { ...camState };
    const to = { ...camTarget, ...targetPatch };
    Object.assign(camTarget, to);
    clampTarget();
    flyAnim = { from, to: { ...camTarget }, t0: performance.now(), ms, onDone };
  }

  let rafId = 0;
  let destroyed = false;
  const clock = new THREE.Clock();

  function tick() {
    if (destroyed) return;
    rafId = requestAnimationFrame(tick);
    const t = clock.getElapsedTime();

    if (flyAnim) {
      const p = Math.min(1, (performance.now() - flyAnim.t0) / flyAnim.ms);
      const e = 1 - Math.pow(1 - p, 3);
      camState.tx = flyAnim.from.tx + (flyAnim.to.tx - flyAnim.from.tx) * e;
      camState.tz = flyAnim.from.tz + (flyAnim.to.tz - flyAnim.from.tz) * e;
      camState.dist = flyAnim.from.dist + (flyAnim.to.dist - flyAnim.from.dist) * e;
      camState.pitch = flyAnim.from.pitch + (flyAnim.to.pitch - flyAnim.from.pitch) * e;
      camState.yaw = flyAnim.from.yaw + (flyAnim.to.yaw - flyAnim.from.yaw) * e;
      if (p >= 1) {
        const done = flyAnim.onDone;
        flyAnim = null;
        if (done) done();
      }
    } else {
      // 柔和阻尼插值
      const lerp = 0.14;
      camState.tx += (camTarget.tx - camState.tx) * lerp;
      camState.tz += (camTarget.tz - camState.tz) * lerp;
      camState.dist += (camTarget.dist - camState.dist) * lerp;
      camState.pitch += (camTarget.pitch - camState.pitch) * lerp;
      camState.yaw += (camTarget.yaw - camState.yaw) * lerp;
    }

    terrainUniforms.uTime.value = t;
    for (const rm of riverMats) rm.uniforms.uTime.value = t;
    for (const cm of cloudMats) cm.uniforms.uTime.value = t;
    dustPoints.rotation.y = t * 0.015;
    dustPoints.position.y = Math.sin(t * 0.5) * 0.06;

    if (focusBeacon.visible) {
      const pulse = 0.85 + 0.35 * Math.sin(t * 3.8);
      ringMesh.scale.setScalar(pulse);
      ringMat.opacity = 0.9 - (pulse - 0.85) * 0.8;
      beamMat.uniforms.uOpacity.value = 0.48 + 0.20 * Math.sin(t * 3.0);
    }

    updateCameraMatrix(t);
    renderer.render(scene, camera);

    if (onFrame) {
      const fit = computeFitState(renderer.domElement.clientWidth || width, renderer.domElement.clientHeight || height);
      onFrame({ zoomRatio: fit.dist / Math.max(0.5, camState.dist), mode3D });
    }
  }
  tick();

  return {
    domElement: renderer.domElement,
    entityPositions,
    projectWorld,
    projectGeo,
    screenToGround,
    sampleElevation,
    getState: () => ({ ...camTarget, mode3D }),
    setState: (s) => {
      flyAnim = null;
      if (typeof s.mode3D === 'boolean') mode3D = s.mode3D;
      Object.assign(camTarget, s);
      clampTarget();
      Object.assign(camState, camTarget);
    },
    setTarget: (patch) => {
      flyAnim = null;
      Object.assign(camTarget, patch);
      clampTarget();
    },
    animateTo,
    resetView: (animate = true) => {
      const w = renderer.domElement.clientWidth || width;
      const h = renderer.domElement.clientHeight || height;
      const fit = computeFitState(w, h);
      if (animate) animateTo(fit, 640);
      else {
        flyAnim = null;
        Object.assign(camTarget, fit);
        Object.assign(camState, fit);
      }
    },
    toggleMode3D: () => {
      mode3D = !mode3D;
      animateTo({ pitch: mode3D ? PITCH_3D : PITCH_FLAT, yaw: 0 }, 620);
      return mode3D;
    },
    isMode3D: () => mode3D,
    setInteracting: (v) => { isInteracting = v; },
    setPointerNdc: (x, y) => { pointerNdc.x = x; pointerNdc.y = y; },
    setFocusEntity: (idx, colorHex) => {
      if (idx == null || idx < 0) {
        focusBeacon.visible = false;
        return;
      }
      focusBeacon.visible = true;
      focusBeacon.position.copy(entityPositions[idx]);
      beamMat.uniforms.uColor.value.set(colorHex || '#c84534');
    },
    updatePins: (visArr, dimArr) => {
      for (let i = 0; i < entities.length; i++) {
        pinVisibility[i] = visArr[i] ? 1 : 0;
        pinDimmed[i] = dimArr[i] ? 1 : 0;
      }
      syncPins();
    },
    zoomBy: (factor, clientX, clientY) => {
      flyAnim = null;
      const before = clientX != null ? screenToGround(clientX, clientY) : null;
      const nextDist = Math.max(2.1, Math.min(16.5, camTarget.dist / factor));
      if (before) {
        const ratio = 1 - nextDist / camTarget.dist;
        camTarget.tx += (before.x - camTarget.tx) * ratio;
        camTarget.tz += (before.z - camTarget.tz) * ratio;
      }
      camTarget.dist = nextDist;
      clampTarget();
    },
    resize: (w, h) => {
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    },
    destroy: () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      dataTex.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      cloudGeo.dispose();
      cloudMats.forEach((m) => m.dispose());
      riverMats.forEach((m) => m.dispose());
      dustGeo.dispose();
      dustMat.dispose();
      pinGeo.dispose();
      pinMat.dispose();
      beamGeo.dispose();
      beamMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
