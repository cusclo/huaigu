// Three.js 传统中式礼制建筑、碑石、供案、古树与山水肌理 3D 构件库
// 以程序化宣纸青绿/水墨手绘纹理 + 举折反宇曲面屋顶 + 真实光影材质构建博物馆级立体画境
import * as THREE from 'three';
import { rng } from '../util.js';

const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mixHex = (a, b, t) =>
  '#' + hexRgb(a).map((v, i) => Math.round(v + (hexRgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

// ============ 程序化古风美术纹理生成器 ============
function makeCanvasTex(w, h, drawFn, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.needsUpdate = true;
  return tex;
}

export function createMaterialPalette(night, sky1) {
  const disposables = [];
  const track = (x) => { disposables.push(x); return x; };

  // 1. 风化青石/汉白玉石材纹理
  const stoneTex = track(makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = night ? '#6e6c64' : '#c9c0ad';
    ctx.fillRect(0, 0, w, h);
    const R = rng('stone-tex');
    for (let i = 0; i < 650; i++) {
      const x = R() * w, y = R() * h, r = 2 + R() * 14;
      ctx.fillStyle = R() > 0.5
        ? `rgba(255,250,238,${0.03 + R() * 0.06})`
        : `rgba(38,33,26,${0.04 + R() * 0.08})`;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.4 + R() * 0.6), R() * Math.PI, 0, Math.PI * 2); ctx.fill();
    }
    // 细微石缝
    ctx.strokeStyle = 'rgba(30,26,20,0.12)';
    ctx.lineWidth = 1;
    for (let y = 32; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  }, { repeat: [2, 2] }));

  // 2. 黛瓦 / 琉璃瓦垄纹理
  const tileTex = track(makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d8d4cc';
    ctx.fillRect(0, 0, w, h);
    const cols = 16;
    const cw = w / cols;
    for (let i = 0; i < cols; i++) {
      const x = i * cw;
      const g = ctx.createLinearGradient(x, 0, x + cw, 0);
      g.addColorStop(0, '#5a5a58');
      g.addColorStop(0.35, '#e8e4da');
      g.addColorStop(0.7, '#9c9a94');
      g.addColorStop(1, '#424240');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, cw, h);
    }
    ctx.strokeStyle = 'rgba(20,20,20,0.28)';
    ctx.lineWidth = 1.4;
    for (let y = 0; y < h; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  }, { repeat: [4, 2] }));

  // 3. 江南斑驳粉墙纹理
  const wallTex = track(makeCanvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, night ? '#8f8978' : '#efe7d6');
    g.addColorStop(1, night ? '#605c50' : '#d5cab2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const R = rng('wall-tex');
    for (let i = 0; i < 45; i++) {
      const x = R() * w, y = R() * h * 0.4, len = 40 + R() * 140;
      ctx.fillStyle = `rgba(85,74,58,${0.04 + R() * 0.06})`;
      ctx.fillRect(x, y, 6 + R() * 14, len);
    }
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = `rgba(40,35,28,${0.03 + R() * 0.05})`;
      ctx.fillRect(R() * w, R() * h, 2 + R() * 4, 2 + R() * 4);
    }
  }));

  // 4. 夯土层纹（残垣与封土）
  const earthTex = track(makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = night ? '#5c5244' : '#b29770';
    ctx.fillRect(0, 0, w, h);
    const R = rng('earth-tex');
    for (let y = 0; y < h; y += 6) {
      ctx.fillStyle = R() > 0.5 ? 'rgba(60,44,26,0.12)' : 'rgba(235,218,186,0.10)';
      ctx.fillRect(0, y, w, 2 + R() * 3);
    }
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = `rgba(45,35,22,${0.05 + R() * 0.09})`;
      ctx.beginPath(); ctx.arc(R() * w, R() * h, 1 + R() * 4, 0, Math.PI * 2); ctx.fill();
    }
  }, { repeat: [2, 2] }));

  // 5. 高精庭院青石板地面纹理
  const groundTex = track(makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = night ? '#35404b' : '#c6b89c';
    ctx.fillRect(0, 0, w, h);
    const R = rng('ground-tex');
    for (let i = 0; i < 160; i++) {
      const x = R() * w, y = R() * h, r = 10 + R() * 34;
      ctx.fillStyle = R() > 0.45
        ? (night ? 'rgba(66,94,86,0.18)' : 'rgba(96,120,88,0.13)')
        : (night ? 'rgba(28,36,46,0.16)' : 'rgba(128,108,80,0.11)');
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.65, R() * Math.PI, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = night ? 'rgba(185,200,218,0.14)' : 'rgba(65,55,42,0.16)';
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      const off = ((y / 64) % 2) * 48;
      for (let x = off; x < w; x += 96) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 64); ctx.stroke();
      }
    }
  }, { repeat: [14, 14] }));

  const mat = (opts) => track(new THREE.MeshStandardMaterial(opts));
  const P = {
    night,
    sky1,
    stone: mat({ map: stoneTex, color: night ? 0xb5b2a6 : 0xd8d0be, roughness: 0.84, metalness: 0.04 }),
    stoneLight: mat({ map: stoneTex, color: night ? 0xd8d4c6 : 0xefe7d6, roughness: 0.78, metalness: 0.05 }),
    stoneDark: mat({ map: stoneTex, color: night ? 0x767874 : 0x8d8476, roughness: 0.88, metalness: 0.05 }),
    earth: mat({ map: earthTex, color: night ? 0x918573 : 0xc0a57f, roughness: 0.94, metalness: 0.02 }),
    earthGreen: mat({ map: earthTex, color: night ? 0x5c7564 : 0x7f9874, roughness: 0.90, metalness: 0.02 }),
    wall: mat({ map: wallTex, color: night ? 0xd9d2c0 : 0xf6efe2, roughness: 0.86, metalness: 0.02 }),
    redWall: mat({ map: wallTex, color: night ? 0x9e4b40 : 0xa34034, roughness: 0.82, metalness: 0.04 }),
    column: mat({ color: night ? 0xa63f34 : 0xa4342a, roughness: 0.50, metalness: 0.08 }),
    wood: mat({ color: night ? 0x6e5642 : 0x72543d, roughness: 0.76, metalness: 0.04 }),
    roofInk: mat({ map: tileTex, color: night ? 0x4d6070 : 0x3f4d55, roughness: 0.54, metalness: 0.16 }),
    roofGold: mat({ map: tileTex, color: night ? 0xd6ad50 : 0xdcb24d, roughness: 0.34, metalness: 0.44 }),
    roofJade: mat({ map: tileTex, color: night ? 0x46786b : 0x427a6a, roughness: 0.40, metalness: 0.24 }),
    bronze: mat({ color: night ? 0x6c9080 : 0x4e6e60, roughness: 0.42, metalness: 0.56 }),
    gold: mat({ color: 0xe2bc64, roughness: 0.30, metalness: 0.68 }),
    cinnabar: mat({ color: 0xb03630, roughness: 0.55, metalness: 0.06 }),
    jade: mat({ color: 0x70ad95, roughness: 0.28, metalness: 0.15, emissive: 0x1d3f32, emissiveIntensity: 0.26 }),
    lattice: mat({
      color: night ? 0xffe099 : 0x5a4430,
      emissive: night ? 0xf2aa46 : 0x3b2614,
      emissiveIntensity: night ? 0.95 : 0.10,
      roughness: 0.55,
    }),
    foliage: mat({ color: night ? 0x335045 : 0x3a5942, roughness: 0.86, metalness: 0.02 }),
    foliageDeep: mat({ color: night ? 0x253c36 : 0x2a4432, roughness: 0.88, metalness: 0.02 }),
    ground: mat({ map: groundTex, color: night ? 0x6c7c88 : 0xddd1ba, roughness: 0.92, metalness: 0.02 }),
    ghostGold: track(new THREE.MeshBasicMaterial({
      color: night ? 0xf0c975 : 0xc69844,
      transparent: true,
      opacity: night ? 0.28 : 0.24,
      wireframe: false,
      side: THREE.DoubleSide,
      depthWrite: false,
    })),
    ghostWire: track(new THREE.MeshBasicMaterial({
      color: night ? 0xffe4a3 : 0xb5822e,
      transparent: true,
      opacity: night ? 0.52 : 0.46,
      wireframe: true,
    })),
    track,
    dispose: () => disposables.forEach((d) => d.dispose && d.dispose()),
  };
  return P;
}

// ============ 1. 举折反宇中式曲面屋顶（真正起翘飞檐） ============
export function buildCurvedRoof(P, {
  w = 4.2,
  d = 2.6,
  h = 1.25,
  type = 'xieshan', // 'wudian' | 'xieshan' | 'cuanjian'
  material = null,
  finial = true,
} = {}) {
  const group = new THREE.Group();
  const roofMat = material || P.roofInk;

  if (type === 'cuanjian') {
    // 八角攒尖顶（曲线收分 + 翼角上翘）
    const radialSegs = 8;
    const heightSegs = 10;
    const positions = [];
    const uvs = [];
    const indices = [];
    const rBase = Math.max(w, d) * 0.56;
    for (let iy = 0; iy <= heightSegs; iy++) {
      const t = iy / heightSegs; // 0 = 檐口, 1 = 宝顶
      // 凹曲线举折轮廓
      const radius = rBase * Math.pow(1 - t, 1.32);
      const y = h * (1 - Math.pow(1 - t, 1.55));
      for (let ix = 0; ix <= radialSegs; ix++) {
        const ang = (ix / radialSegs) * Math.PI * 2 + Math.PI / 8;
        const cornerFlare = Math.pow(1 - t, 2.2) * 0.14 * h;
        positions.push(Math.cos(ang) * radius, y + cornerFlare, Math.sin(ang) * radius);
        uvs.push(ix / radialSegs, t);
      }
    }
    const stride = radialSegs + 1;
    for (let iy = 0; iy < heightSegs; iy++) {
      for (let ix = 0; ix < radialSegs; ix++) {
        const a = iy * stride + ix;
        const b = a + 1;
        const c = a + stride;
        const dIdx = c + 1;
        indices.push(a, b, c, b, dIdx, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, roofMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    if (finial) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 8), P.gold);
      spire.position.y = h + 0.18;
      group.add(spire);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), P.gold);
      orb.position.y = h + 0.04;
      group.add(orb);
    }
    return group;
  }

  // 庑殿顶 / 歇山顶：以参数曲面生成真实凹曲屋面 + 四隅飞檐上翘
  const segX = 18;
  const segZ = 14;
  const hw = w * 0.56;
  const hd = d * 0.56;
  const ridgeHalfW = type === 'wudian' ? hw * 0.52 : hw * 0.44;

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const vz = iz / segZ; // 0..1
    const nz = vz * 2 - 1; // -1..1
    for (let ix = 0; ix <= segX; ix++) {
      const vx = ix / segX;
      const nx = vx * 2 - 1;
      const x = nx * hw;
      const z = nz * hd;

      // 到正脊的距离（庑殿/歇山收敛）
      const dxRidge = Math.max(0, Math.abs(x) - ridgeHalfW) / Math.max(0.001, hw - ridgeHalfW);
      const dzRidge = Math.abs(z) / hd;
      const distEdge = Math.max(dxRidge, dzRidge); // 0 = 脊线, 1 = 檐口

      // 举折凹曲线（近脊陡，近檐舒缓）
      const slopeY = h * Math.pow(Math.max(0, 1 - distEdge), 1.55);
      // 反宇飞檐：四个翼角向外轻盈上翘
      const cornerLift = Math.pow(Math.abs(nx) * Math.abs(nz), 2.4) * h * 0.28;
      const y = slopeY + cornerLift;

      positions.push(x, y, z);
      uvs.push(vx * 2, vz * 2);
    }
  }
  const stride = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const dIdx = c + 1;
      indices.push(a, c, b, b, c, dIdx);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // 双面渲染保证仰望飞檐无破面
  const doubleMat = roofMat.clone();
  doubleMat.side = THREE.DoubleSide;
  P.track(doubleMat);
  const mesh = new THREE.Mesh(geo, doubleMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // 正脊横梁与两端鸱吻
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(ridgeHalfW * 2 + 0.14, 0.13, 0.13), P.stoneDark);
  ridge.position.y = h + 0.04;
  group.add(ridge);

  if (finial) {
    [-1, 1].forEach((sd) => {
      const chiwen = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 5), P.gold);
      chiwen.position.set(sd * (ridgeHalfW + 0.04), h + 0.18, 0);
      chiwen.rotation.z = -sd * 0.25;
      group.add(chiwen);
    });
  }

  return group;
}

// ============ 2. 汉白玉须弥座台基 + 望柱栏板 + 中央御阶 ============
export function buildTerrace(P, {
  w = 6.0,
  h = 0.9,
  d = 3.8,
  tiers = 1,
  rail = true,
  stairs = true,
  material = null,
  shrink = 0.10,
} = {}) {
  const group = new THREE.Group();
  const m = material || P.stoneLight;
  let y = 0;
  let cw = w, cd = d;
  const th = h / tiers;

  for (let t = 0; t < tiers; t++) {
    // 底座微收分
    const base = new THREE.Mesh(new THREE.BoxGeometry(cw, th, cd), m);
    base.position.y = y + th / 2;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // 须弥座上枋出檐线脚
    const cap = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.12, 0.08, cd + 0.12), P.stoneLight);
    cap.position.y = y + th - 0.03;
    group.add(cap);

    if (rail) {
      const railY = y + th + 0.16;
      const nPosts = Math.max(4, Math.round(cw * 1.4));
      for (let i = 0; i <= nPosts; i++) {
        const px = -cw / 2 + (cw * i) / nPosts;
        if (stairs && Math.abs(px) < w * 0.12) continue;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.30, 0.07), P.stoneLight);
        post.position.set(px, y + th + 0.15, cd / 2 - 0.06);
        group.add(post);
      }
      // 栏板横杠（避开中轴御阶）
      if (stairs) {
        const sideW = cw / 2 - w * 0.12;
        if (sideW > 0.2) {
          [-1, 1].forEach((sd) => {
            const bar = new THREE.Mesh(new THREE.BoxGeometry(sideW, 0.06, 0.05), P.stoneLight);
            bar.position.set(sd * (w * 0.12 + sideW / 2), railY, cd / 2 - 0.06);
            group.add(bar);
          });
        }
      } else {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.06, 0.05), P.stoneLight);
        bar.position.set(0, railY, cd / 2 - 0.06);
        group.add(bar);
      }
    }

    y += th;
    cw *= (1 - shrink);
    cd *= (1 - shrink);
  }

  if (stairs) {
    const sw = Math.max(0.85, w * 0.20);
    const steps = Math.max(4, Math.round(h * 5));
    const run = h * 0.95;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const stepH = h / steps;
      const step = new THREE.Mesh(new THREE.BoxGeometry(sw, stepH, run * (1 - t) + 0.18), P.stone);
      step.position.set(0, stepH * (i + 0.5), d / 2 + run * (1 - t) * 0.5);
      step.receiveShadow = true;
      group.add(step);
    }
    // 两侧垂带石坡
    [-1, 1].forEach((sd) => {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.11, h * 0.45, Math.hypot(run, h)), P.stoneLight);
      cheek.position.set(sd * (sw / 2 + 0.06), h * 0.42, d / 2 + run * 0.48);
      cheek.rotation.x = Math.atan2(h, run);
      group.add(cheek);
    });
  }

  group.userData.topY = y;
  return group;
}

// ============ 3. 殿宇楼阁（朱柱 + 额枋斗拱 + 隔扇窗棂 + 单/重檐曲面顶 + 匾额） ============
export function buildHall(P, {
  w = 4.6,
  colH = 1.6,
  d = 2.6,
  bays = 5,
  roofType = 'xieshan',
  double = false,
  roofH = 1.35,
  roofMat = null,
  wallMat = null,
  plaqueText = '',
  ghost = false,
} = {}) {
  const group = new THREE.Group();
  const cMat = ghost ? P.ghostWire : P.column;
  const wMat = ghost ? P.ghostGold : (wallMat || P.wall);
  const lMat = ghost ? P.ghostGold : P.lattice;
  const rMat = ghost ? P.ghostGold : (roofMat || P.roofInk);

  // 核心殿身
  const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, colH, d * 0.84), wMat);
  body.position.y = colH / 2;
  body.castShadow = !ghost;
  body.receiveShadow = !ghost;
  group.add(body);

  // 隔扇窗棂（夜景泛起暖黄灯火）
  const winW = (w * 0.84) / Math.max(1, bays);
  for (let i = 0; i < bays; i++) {
    const wx = -w * 0.42 + winW * (i + 0.5);
    const win = new THREE.Mesh(new THREE.BoxGeometry(winW * 0.68, colH * 0.62, 0.06), lMat);
    win.position.set(wx, colH * 0.48, d * 0.425);
    group.add(win);
  }

  // 前后朱红檐柱
  const colGeo = new THREE.CylinderGeometry(0.065, 0.075, colH, 8);
  for (let i = 0; i <= bays; i++) {
    const px = -w / 2 + (w * i) / bays;
    [-1, 1].forEach((sz) => {
      const col = new THREE.Mesh(colGeo, cMat);
      col.position.set(px, colH / 2, sz * (d * 0.46));
      col.castShadow = !ghost;
      group.add(col);
    });
  }

  // 额枋与斗拱承托层
  const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.22, d + 0.16), ghost ? P.ghostWire : P.bronze);
  beam.position.y = colH + 0.08;
  group.add(beam);

  let roofY = colH + 0.18;
  if (double) {
    const lowRoof = buildCurvedRoof(P, {
      w: w + 0.65, d: d + 0.55, h: roofH * 0.42, type: 'wudian', material: rMat, finial: false,
    });
    lowRoof.position.y = roofY;
    group.add(lowRoof);

    const upperBaseY = roofY + roofH * 0.34;
    const upperBox = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.44, d * 0.68), ghost ? P.ghostGold : P.column);
    upperBox.position.y = upperBaseY + 0.22;
    group.add(upperBox);

    const topRoof = buildCurvedRoof(P, {
      w: w * 0.88, d: d * 0.84, h: roofH * 0.74, type: roofType, material: rMat, finial: !ghost,
    });
    topRoof.position.y = upperBaseY + 0.40;
    group.add(topRoof);
    group.userData.topY = upperBaseY + 0.40 + roofH * 0.74;
  } else {
    const roof = buildCurvedRoof(P, {
      w: w + 0.45, d: d + 0.42, h: roofH, type: roofType, material: rMat, finial: !ghost,
    });
    roof.position.y = roofY;
    group.add(roof);
    group.userData.topY = roofY + roofH;
  }

  if (plaqueText && !ghost) {
    const pl = buildPlaque3D(P, plaqueText, Math.min(1.5, w * 0.34), 0.42);
    pl.position.set(0, colH + 0.12, d * 0.52);
    group.add(pl);
  }

  return group;
}

// 匾额牌匾（高精 Canvas 书法）
export function buildPlaque3D(P, text, w = 1.3, h = 0.42, { bg = '#1e2830', fg = '#e8c97a' } = {}) {
  const tex = P.track(makeCanvasTex(256, 96, (ctx, cw, ch) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, cw - 16, ch - 16);
    ctx.fillStyle = fg;
    ctx.font = 'bold 44px "Kaiti SC","STKaiti","Noto Serif SC",serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 4), cw / 2, ch / 2 + 2);
  }, { repeat: [1, 1] }));
  const mat = P.track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.2 }));
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), mat);
}

// ============ 4. 封土丘山 + 陵上古柏 ============
export function buildMound(P, {
  w = 8.5,
  h = 2.8,
  d = 6.2,
  shape = 'dome', // 'dome' | 'fudou' | 'mountain' | 'rocky'
  seed = 'm',
  material = null,
  trees = 8,
} = {}) {
  const R = rng('mound-' + seed);
  const group = new THREE.Group();
  const m = material || P.earthGreen;

  const segX = 28, segZ = 22;
  const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;

  const evalH = (x, z) => {
    const nx = x / (w * 0.5);
    const nz = z / (d * 0.5);
    const r = Math.hypot(nx, nz);
    if (r >= 1.0) return 0;
    const n = (Math.sin(x * 1.4 + R() * 0.01) * Math.cos(z * 1.3) * 0.08 + Math.sin(x * 2.9 - z * 2.3) * 0.05);
    if (shape === 'fudou') {
      // 秦汉覆斗方上大陵（平顶四棱台）
      const boxR = Math.max(Math.abs(nx), Math.abs(nz));
      if (boxR >= 1.0) return 0;
      const t = boxR < 0.38 ? 1.0 : Math.pow(1 - (boxR - 0.38) / 0.62, 1.15);
      return Math.max(0, h * t + h * n * (1 - boxR));
    }
    if (shape === 'mountain') {
      // 唐宋因山为陵（巍峨双峰主陵山）
      const p1 = Math.exp(-(Math.pow(nx * 1.3, 2) + Math.pow(nz * 1.3, 2)) * 2.2);
      const p2 = 0.62 * Math.exp(-(Math.pow((nx - 0.35) * 1.8, 2) + Math.pow((nz + 0.1) * 1.8, 2)) * 2.6);
      return Math.max(0, h * (p1 + p2) * Math.max(0, 1 - r * r) + h * n * 0.9);
    }
    if (shape === 'rocky') {
      const p = Math.pow(Math.max(0, 1 - r * r), 0.78);
      const crag = Math.abs(Math.sin(x * 2.2) * Math.cos(z * 2.6)) * 0.25;
      return Math.max(0, h * p * (0.85 + crag));
    }
    return Math.max(0, h * Math.pow(Math.max(0, 1 - r * r), 1.05) + h * n * 0.5);
  };

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, evalH(x, z));
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, m);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // 陵上苍柏
  for (let i = 0; i < trees; i++) {
    const tx = (R() - 0.5) * w * 0.64;
    const tz = (R() - 0.5) * d * 0.52;
    const ty = evalH(tx, tz);
    if (ty < h * 0.15) continue;
    const c = buildCypress3D(P, 0.75 + R() * 0.75, seed + 't' + i);
    c.position.set(tx, ty - 0.08, tz);
    group.add(c);
  }
  return group;
}

// ============ 5. 景观苍柏、竹丛、石像生、阙、华表、牌坊、宝塔、粉墙 ============
export function buildCypress3D(P, h = 1.6, seed = 'cy') {
  const R = rng('cy-' + seed);
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, h * 0.65, 6), P.wood);
  trunk.position.y = h * 0.32;
  g.add(trunk);
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const r = h * (0.26 - t * 0.14) * (0.9 + R() * 0.25);
    const cone = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), i % 2 ? P.foliage : P.foliageDeep);
    cone.scale.set(1.0, 1.35, 1.0);
    cone.position.set((R() - 0.5) * 0.08, h * (0.38 + t * 0.56), (R() - 0.5) * 0.08);
    cone.castShadow = true;
    g.add(cone);
  }
  return g;
}

export function buildBambooCluster3D(P, h = 3.2, count = 6, seed = 'bm') {
  const R = rng('bm-' + seed);
  const g = new THREE.Group();
  const stalkMat = P.track(new THREE.MeshStandardMaterial({ color: P.night ? 0x2d4a36 : 0x4b7347, roughness: 0.58 }));
  const leafMat = P.track(new THREE.MeshStandardMaterial({ color: P.night ? 0x233d2e : 0x3f663c, roughness: 0.78, side: THREE.DoubleSide }));
  for (let i = 0; i < count; i++) {
    const bx = (R() - 0.5) * 1.1;
    const bz = (R() - 0.5) * 0.7;
    const bh = h * (0.68 + R() * 0.35);
    const leanX = (R() - 0.5) * 0.45;
    const leanZ = (R() - 0.5) * 0.3;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(bx, 0, bz),
      new THREE.Vector3(bx + leanX * 0.35, bh * 0.55, bz + leanZ * 0.35),
      new THREE.Vector3(bx + leanX, bh, bz + leanZ)
    );
    const stalk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.036, 5, false), stalkMat);
    g.add(stalk);
    for (let k = 0; k < 5; k++) {
      const pt = curve.getPoint(0.45 + k * 0.12);
      for (let j = 0; j < 3; j++) {
        const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.09), leafMat);
        leaf.position.copy(pt).add(new THREE.Vector3((R() - 0.5) * 0.2, 0, (R() - 0.5) * 0.2));
        leaf.rotation.set(R() * 0.8 - 0.4, R() * Math.PI * 2, (R() - 0.5) * 0.8);
        g.add(leaf);
      }
    }
  }
  return g;
}

export function buildQue(P, h = 2.4, w = 0.85) {
  const g = new THREE.Group();
  // 母阙
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.78), P.stone);
  body.position.y = h / 2;
  body.castShadow = true;
  g.add(body);
  const roof = buildCurvedRoof(P, { w: w * 1.4, d: w * 1.2, h: 0.48, type: 'wudian' });
  roof.position.y = h;
  g.add(roof);
  // 子阙
  const subH = h * 0.58;
  const sub = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, subH, w * 0.58), P.stoneDark);
  sub.position.set(w * 0.72, subH / 2, 0);
  g.add(sub);
  const subRoof = buildCurvedRoof(P, { w: w * 0.72, d: w * 0.8, h: 0.28, type: 'wudian', finial: false });
  subRoof.position.set(w * 0.72, subH, 0);
  g.add(subRoof);
  return g;
}

export function buildHuabiao(P, h = 2.9) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.28, 8), P.stoneLight);
  base.position.y = 0.14;
  g.add(base);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, h, 8), P.stoneLight);
  col.position.y = 0.28 + h / 2;
  col.castShadow = true;
  g.add(col);
  // 穿插云板
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.06), P.stoneLight);
  wing.position.y = h * 0.82;
  g.add(wing);
  // 承露盘 + 望天吼
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.16, 0.12, 8), P.stoneLight);
  dish.position.y = 0.28 + h;
  g.add(dish);
  const beast = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), P.stone);
  beast.position.y = 0.44 + h;
  g.add(beast);
  return g;
}

export function buildPaifang(P, w = 5.4, h = 3.3, bannerText = '') {
  const g = new THREE.Group();
  const xs = [-w / 2, -w / 6, w / 6, w / 2];
  xs.forEach((px, i) => {
    const ph = (i === 1 || i === 2) ? h : h * 0.84;
    const drum = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.55, 0.42), P.stone);
    drum.position.set(px, 0.275, 0);
    g.add(drum);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, ph, 0.18), P.stoneLight);
    post.position.set(px, ph / 2, 0);
    post.castShadow = true;
    g.add(post);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 6), P.stone);
    cap.position.set(px, ph + 0.16, 0);
    g.add(cap);
  });
  const spans = [
    [-w / 3, w / 3, h * 0.64],
    [0, w / 3, h * 0.78],
    [w / 3, w / 3, h * 0.64],
  ];
  spans.forEach(([cx, sw, hy], idx) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.26, 0.24), P.stone);
    beam.position.set(cx, hy, 0);
    g.add(beam);
    const rf = buildCurvedRoof(P, { w: sw * 1.06, d: 0.85, h: 0.46, type: 'wudian', finial: idx === 1 });
    rf.position.set(cx, hy + 0.22, 0);
    g.add(rf);
  });
  if (bannerText) {
    const pl = buildPlaque3D(P, bannerText, 1.35, 0.38, { bg: '#264250', fg: '#f0dfba' });
    pl.position.set(0, h * 0.78, 0.14);
    g.add(pl);
  }
  return g;
}

export function buildPagoda(P, levels = 5, w0 = 1.6, h = 5.4) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(w0 * 0.82, w0 * 0.92, 0.35, 8), P.stoneLight);
  base.position.y = 0.175;
  g.add(base);
  let y = 0.35;
  const lh = (h - 0.8) / levels;
  for (let i = 0; i < levels; i++) {
    const scale = 1 - i * 0.13;
    const r = w0 * 0.56 * scale;
    const tierH = i === 0 ? lh * 1.25 : lh * 0.88;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, tierH, 8), P.wall);
    body.position.y = y + tierH / 2;
    body.castShadow = true;
    g.add(body);
    const eave = buildCurvedRoof(P, { w: r * 2.55, d: r * 2.55, h: 0.36, type: 'cuanjian', finial: i === levels - 1 });
    eave.position.y = y + tierH;
    g.add(eave);
    y += tierH + 0.18;
  }
  return g;
}

export function buildGardenWall(P, w = 10, h = 2.4, { moonGateX = -2.2, moonGateR = 0.95 } = {}) {
  const g = new THREE.Group();
  if (moonGateX !== null) {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(w / 2, h);
    shape.lineTo(-w / 2, h);
    shape.closePath();

    const hole = new THREE.Path();
    hole.absarc(moonGateX, moonGateR + 0.08, moonGateR, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    const extrude = new THREE.ExtrudeGeometry(shape, { depth: 0.32, bevelEnabled: false });
    extrude.translate(0, 0, -0.16);
    const wallMesh = new THREE.Mesh(extrude, P.wall);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    g.add(wallMesh);

    // 月洞门青石门框
    const ring = new THREE.Mesh(new THREE.TorusGeometry(moonGateR + 0.04, 0.07, 8, 28), P.stoneDark);
    ring.position.set(moonGateX, moonGateR + 0.08, 0.16);
    g.add(ring);
  } else {
    const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.32), P.wall);
    wallMesh.position.y = h / 2;
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    g.add(wallMesh);
  }
  // 黛瓦压顶
  const cap = buildCurvedRoof(P, { w: w + 0.35, d: 0.72, h: 0.32, type: 'wudian', finial: false });
  cap.position.y = h;
  g.add(cap);
  return g;
}

export function buildStatue(P, kind = 'horse', s = 1) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.45), P.stoneLight);
  base.position.y = 0.11;
  g.add(base);
  if (kind === 'horse') {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.28, 0.24), P.stone);
    torso.position.set(0, 0.56, 0);
    g.add(torso);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.16), P.stone);
    neck.position.set(0.24, 0.78, 0);
    neck.rotation.z = -0.3;
    g.add(neck);
    [[-0.18, -0.07], [-0.18, 0.07], [0.18, -0.07], [0.18, 0.07]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), P.stone);
      leg.position.set(lx, 0.34, lz);
      g.add(leg);
    });
  } else if (kind === 'lion') {
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), P.stone);
    body.position.set(0, 0.46, 0);
    g.add(body);
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), P.stoneLight);
    head.position.set(0.18, 0.68, 0);
    g.add(head);
  } else {
    // 翁仲文臣/兵马俑
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.85, 7), P.stone);
    robe.position.y = 0.64;
    g.add(robe);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), P.stoneLight);
    head.position.y = 1.16;
    g.add(head);
  }
  g.scale.setScalar(s);
  return g;
}

export function buildRock(P, w = 1.2, h = 1.5, d = 0.9, seed = 'rk', material = null) {
  const R = rng('rk-' + seed);
  const geo = new THREE.DodecahedronGeometry(0.6, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const n = 0.76 + 0.44 * Math.abs(Math.sin(vx * 3.1 + R() * 0.2) * Math.cos(vy * 2.7 + vz * 3.5));
    pos.setXYZ(i, vx * w * n, (vy + 0.45) * h * 0.75 * n, vz * d * n);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material || P.stone);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildBanner3D(P, h = 4.2, color = '#a8322d', charText = '') {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, h, 6), P.wood);
  pole.position.y = h / 2;
  g.add(pole);
  const spear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 4), P.gold);
  spear.position.y = h + 0.14;
  g.add(spear);

  const tex = P.track(makeCanvasTex(128, 192, (ctx, cw, ch) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#e5c687';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, cw - 16, ch - 16);
    if (charText) {
      ctx.fillStyle = '#f5ead2';
      ctx.font = 'bold 74px "Ma Shan Zheng","Kaiti SC",serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(charText.slice(0, 1), cw / 2, ch / 2 + 4);
    }
  }, { repeat: [1, 1] }));

  const clothGeo = new THREE.PlaneGeometry(1.15, 1.55, 8, 4);
  clothGeo.translate(0.58, 0, 0);
  const clothMat = P.track(new THREE.MeshStandardMaterial({
    map: tex,
    side: THREE.DoubleSide,
    roughness: 0.75,
  }));
  const cloth = new THREE.Mesh(clothGeo, clothMat);
  cloth.position.set(0.03, h - 0.85, 0);
  cloth.userData.isBannerCloth = true;
  cloth.userData.basePos = clothGeo.attributes.position.array.slice();
  g.add(cloth);
  return g;
}

// ============ 6. 3D 立体碑石（9 种形制 + 高精书法碑面 + 悬停流光） ============
export function buildStele3D(P, { variant = 'literati', chars = ['碑'], titleBadge = '' } = {}) {
  const group = new THREE.Group();
  group.name = 'stele-root';

  let seatH = 0.42;
  if (variant === 'bixi') {
    // 螭首龟趺（赑屃驮碑）
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), P.stone);
    shell.scale.set(1.15, 0.56, 1.45);
    shell.position.y = 0.34;
    shell.castShadow = true;
    group.add(shell);
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), P.stoneLight);
    head.scale.set(0.9, 0.8, 1.3);
    head.position.set(0, 0.44, 1.38);
    group.add(head);
    seatH = 0.72;
  } else if (variant === 'imperial' || variant === 'sage' || variant === 'palace') {
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.22, 1.15), P.stoneLight);
    b1.position.y = 0.11;
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.22, 0.94), P.stone);
    b2.position.y = 0.33;
    const b3 = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 0.78), P.stoneLight);
    b3.position.y = 0.52;
    group.add(b1, b2, b3);
    seatH = 0.60;
  } else if (variant === 'raw' || variant === 'battle') {
    const baseRock = buildRock(P, 2.2, 0.65, 1.1, 'st-base', P.stoneDark);
    baseRock.position.y = 0.05;
    group.add(baseRock);
    seatH = 0.38;
  } else {
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.24, 0.96), P.stone);
    b1.position.y = 0.12;
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.18, 0.78), P.stoneLight);
    b2.position.y = 0.33;
    group.add(b1, b2);
    seatH = 0.42;
  }

  const isBoundary = variant === 'boundary';
  const bw = isBoundary ? 1.85 : (variant === 'imperial' || variant === 'palace') ? 1.28 : 1.12;
  const bh = isBoundary ? 1.55 : (variant === 'imperial' || variant === 'palace') ? 2.75 : 2.50;
  const bd = 0.30;

  // 高精书法阴刻碑面 CanvasTexture
  const faceTex = P.track(makeCanvasTex(512, isBoundary ? 420 : 1024, (ctx, cw, ch) => {
    const grad = ctx.createLinearGradient(0, 0, cw, ch);
    if (P.night) {
      grad.addColorStop(0, '#5a5a54');
      grad.addColorStop(0.5, '#474742');
      grad.addColorStop(1, '#333330');
    } else {
      grad.addColorStop(0, '#d8d0be');
      grad.addColorStop(0.5, '#c4bba7');
      grad.addColorStop(1, '#ada490');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // 风化石纹与苍苔点染
    const R = rng('stele-face-' + chars.join(''));
    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = R() > 0.5 ? 'rgba(255,250,235,0.06)' : 'rgba(25,22,18,0.08)';
      ctx.beginPath();
      ctx.ellipse(R() * cw, R() * ch, 3 + R() * 18, 3 + R() * 24, R() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = P.night ? 'rgba(72,96,74,0.22)' : 'rgba(84,104,70,0.18)';
      ctx.beginPath();
      ctx.arc(R() * cw, ch * (0.72 + R() * 0.28), 6 + R() * 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // 碑额与双阴刻边线
    const pad = 42;
    ctx.strokeStyle = P.night ? 'rgba(225,205,155,0.45)' : 'rgba(42,34,26,0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(pad, pad, cw - pad * 2, ch - pad * 2);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(pad + 12, pad + 12, cw - (pad + 12) * 2, ch - (pad + 12) * 2);

    const textColor = P.night ? '#ebd28c' : (variant === 'battle' ? '#9e2820' : '#261d15');
    const shadowColor = P.night ? 'rgba(0,0,0,0.85)' : 'rgba(255,250,238,0.55)';

    if (titleBadge && !isBoundary) {
      ctx.fillStyle = P.night ? 'rgba(20,18,14,0.55)' : 'rgba(55,46,36,0.12)';
      ctx.fillRect(cw / 2 - 64, pad + 26, 128, 72);
      ctx.strokeRect(cw / 2 - 64, pad + 26, 128, 72);
      ctx.fillStyle = P.night ? '#f0cf7b' : '#8b2f24';
      ctx.font = 'bold 42px "Kaiti SC","STKaiti","Noto Serif SC",serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(titleBadge, cw / 2, pad + 64);
    }

    ctx.fillStyle = textColor;
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (isBoundary) {
      const fs = Math.min(82, Math.floor((cw - 120) / Math.max(1, chars.length)));
      ctx.font = `bold ${fs}px "Kaiti SC","STKaiti","Noto Serif SC",serif`;
      ctx.fillText(chars.join(''), cw / 2, ch / 2 + 4);
    } else {
      const startY = titleBadge ? pad + 148 : pad + 72;
      const availH = ch - startY - pad - 44;
      const step = availH / Math.max(1, chars.length);
      const fs = Math.min(86, Math.floor(step * 0.84));
      const fontFam = variant === 'battle' ? '"Ma Shan Zheng","Kaiti SC",serif' : '"Kaiti SC","STKaiti","Noto Serif SC",serif';
      ctx.font = `bold ${fs}px ${fontFam}`;
      chars.forEach((chStr, idx) => {
        ctx.fillText(chStr, cw / 2, startY + step * (idx + 0.5));
      });
    }
  }, { repeat: [1, 1] }));

  const faceMat = P.track(new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.78,
    metalness: 0.06,
    emissive: new THREE.Color(P.night ? 0x292112 : 0x16110a),
    emissiveIntensity: 0.08,
  }));

  const bodyMats = [P.stone, P.stone, P.stoneLight, P.stoneDark, faceMat, P.stone];
  const slab = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bodyMats);
  slab.position.y = seatH + bh / 2;
  slab.castShadow = true;
  slab.receiveShadow = true;
  slab.userData.isStele = true;
  group.add(slab);

  // 碑首（螭首盘龙 / 圭首尖拱 / 素圆额）
  const topY = seatH + bh;
  if (variant === 'imperial' || variant === 'bixi' || variant === 'palace') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(bw * 0.52, bw * 0.54, bd * 1.12, 16, 1, false, 0, Math.PI), P.stoneLight);
    cap.rotation.z = Math.PI / 2;
    cap.rotation.y = Math.PI / 2;
    cap.position.y = topY;
    cap.scale.set(1, 0.9, 1);
    cap.userData.isStele = true;
    group.add(cap);
    // 盘龙金珠顶
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), P.gold);
    bead.position.y = topY + bw * 0.52;
    group.add(bead);
  } else if (variant === 'sage') {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.55, 0.58, 4), P.stoneLight);
    cap.rotation.y = Math.PI / 4;
    cap.scale.set(1.25, 1, 0.42);
    cap.position.y = topY + 0.28;
    cap.userData.isStele = true;
    group.add(cap);
  } else if (!isBoundary) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(bw * 0.50, bw * 0.50, bd, 14, 1, false, 0, Math.PI), P.stone);
    cap.rotation.z = Math.PI / 2;
    cap.rotation.y = Math.PI / 2;
    cap.scale.set(1, 0.55, 1);
    cap.position.y = topY;
    cap.userData.isStele = true;
    group.add(cap);
  }

  // 柔焦径向流光光环（彻底消除矩形边线，悬停碑石时金辉浮现）
  const auraTex = P.track(makeCanvasTex(128, 128, (ctx, cw, ch) => {
    const gr = ctx.createRadialGradient(cw / 2, ch / 2, 4, cw / 2, ch / 2, cw / 2);
    gr.addColorStop(0, 'rgba(255, 224, 140, 0.95)');
    gr.addColorStop(0.42, 'rgba(244, 198, 96, 0.38)');
    gr.addColorStop(1, 'rgba(244, 198, 96, 0.0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, cw, ch);
  }, { repeat: [1, 1] }));
  const auraMat = P.track(new THREE.MeshBasicMaterial({
    map: auraTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const auraPlane = new THREE.Mesh(new THREE.PlaneGeometry(bw * 2.5, bh * 1.75), auraMat);
  auraPlane.position.set(0, seatH + bh * 0.55, -0.10);
  group.add(auraPlane);

  const glowLight = new THREE.PointLight(0xf6cd75, 0, 5.5);
  glowLight.position.set(0, seatH + bh * 0.55, 1.2);
  group.add(glowLight);

  group.userData.steleTopY = topY + 0.45;
  group.userData.faceMat = faceMat;
  group.userData.auraMat = auraMat;
  group.userData.glowLight = glowLight;
  return group;
}

// ============ 7. 石供案 + 青铜三足鼎香炉 / 胜迹青铜烽火盆 ============
export function buildAltar3D(P, { runner = true } = {}) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 1.18), P.stoneLight);
  top.position.y = 0.72;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const waist = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.14, 0.96), P.stoneDark);
  waist.position.y = 0.58;
  g.add(waist);

  [-1.28, 1.28].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.88), P.stone);
    leg.position.set(lx, 0.28, 0);
    leg.castShadow = true;
    g.add(leg);
  });

  if (runner) {
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.02, 1.22), P.cinnabar);
    cloth.position.y = 0.805;
    g.add(cloth);
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.52, 0.025), P.cinnabar);
    drape.position.set(0, 0.54, 0.605);
    g.add(drape);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.03), P.gold);
    trim.position.set(0, 0.32, 0.61);
    g.add(trim);
  }
  g.userData.surfaceY = 0.81;
  return g;
}

export function buildBurner3D(P, isSite = false) {
  const g = new THREE.Group();
  const body = isSite
    ? new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.24, 0.24, 10), P.bronze)
    : new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), P.bronze);
  body.scale.set(1.05, isSite ? 1.0 : 0.72, 1.05);
  body.position.y = 0.26;
  body.castShadow = true;
  g.add(body);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(isSite ? 0.35 : 0.24, 0.035, 8, 18), P.bronze);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = isSite ? 0.38 : 0.36;
  g.add(rim);

  // 三足鼎腿
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.22, 6), P.bronze);
    leg.position.set(Math.cos(a) * 0.18, 0.11, Math.sin(a) * 0.18);
    g.add(leg);
  }
  if (!isSite) {
    // 双立耳
    [-1, 1].forEach((sd) => {
      const ear = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 6, 12), P.bronze);
      ear.position.set(sd * 0.26, 0.42, 0);
      g.add(ear);
    });
  }

  // 香柱 / 火焰组（未点亮时隐藏）
  const litGroup = new THREE.Group();
  litGroup.visible = false;
  g.add(litGroup);

  const fireLight = new THREE.PointLight(isSite ? 0xff8a3c : 0xffaa55, 0, isSite ? 8.5 : 4.5);
  fireLight.position.set(0, 0.85, 0.15);
  g.add(fireLight);

  const smokeSprites = [];
  if (isSite) {
    // 胜迹烽火（双层动态跳动火焰）
    const outerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.72, 8),
      P.track(new THREE.MeshBasicMaterial({ color: 0xe86428, transparent: true, opacity: 0.88 }))
    );
    outerFlame.position.y = 0.68;
    const innerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.45, 8),
      P.track(new THREE.MeshBasicMaterial({ color: 0xffd578, transparent: true, opacity: 0.94 }))
    );
    innerFlame.position.y = 0.56;
    litGroup.add(outerFlame, innerFlame);
    litGroup.userData.flames = [outerFlame, innerFlame];
  } else {
    // 三炷清香与红炭香头
    const stickMat = P.track(new THREE.MeshStandardMaterial({ color: 0x9b5438, roughness: 0.8 }));
    const emberMat = P.track(new THREE.MeshBasicMaterial({ color: 0xff6e2b }));
    [-0.10, 0, 0.10].forEach((dx) => {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 5), stickMat);
      stick.position.set(dx, 0.58, 0);
      stick.rotation.z = -dx * 0.45;
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), emberMat);
      ember.position.set(dx * 1.22, 0.84, 0);
      litGroup.add(stick, ember);
    });
  }

  // 袅袅青烟粒子（柔和软边墨烟贴图）
  const smokeTex = P.track(makeCanvasTex(64, 64, (ctx, cw, ch) => {
    const gr = ctx.createRadialGradient(cw / 2, ch / 2, 2, cw / 2, ch / 2, cw / 2);
    gr.addColorStop(0, 'rgba(242,238,228,0.65)');
    gr.addColorStop(0.5, 'rgba(225,222,214,0.24)');
    gr.addColorStop(1, 'rgba(220,218,210,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, cw, ch);
  }, { repeat: [1, 1] }));

  for (let i = 0; i < 14; i++) {
    const sm = new THREE.Sprite(P.track(new THREE.SpriteMaterial({
      map: smokeTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })));
    sm.userData.phase = i / 14;
    sm.userData.drift = (i % 2 ? 1 : -1) * (0.12 + (i % 5) * 0.04);
    litGroup.add(sm);
    smokeSprites.push(sm);
  }

  let isLit = false;
  return {
    group: g,
    light() {
      isLit = true;
      litGroup.visible = true;
    },
    update(t) {
      if (!isLit) return;
      fireLight.intensity = isSite
        ? 2.2 + Math.sin(t * 9.5) * 0.45 + Math.cos(t * 14.2) * 0.25
        : 0.75 + Math.sin(t * 3.8) * 0.15;

      if (litGroup.userData.flames) {
        const [f1, f2] = litGroup.userData.flames;
        f1.scale.set(1 + Math.sin(t * 11) * 0.12, 1 + Math.cos(t * 13) * 0.18, 1 + Math.sin(t * 9) * 0.12);
        f2.scale.set(1 + Math.cos(t * 15) * 0.14, 1 + Math.sin(t * 12) * 0.20, 1);
      }
      for (const sm of smokeSprites) {
        const life = (t * 0.26 + sm.userData.phase) % 1;
        sm.position.set(
          Math.sin(life * 5.2 + sm.userData.phase * 10) * (0.16 + life * 0.32) + sm.userData.drift * life,
          (isSite ? 0.95 : 0.88) + life * 2.5,
          Math.cos(life * 4.1 + sm.userData.phase * 8) * 0.14
        );
        const s = 0.22 + life * 0.92;
        sm.scale.set(s, s * 1.15, 1);
        sm.material.opacity = Math.sin(life * Math.PI) * (isSite ? 0.36 : 0.44);
      }
    },
  };
}

// ============ 7.5 庭院中式石灯笼（点亮夜景暖辉与礼制氛围） ============
export function buildStoneLantern3D(P, { withLight = true } = {}) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.22, 6), P.stone);
  base.position.y = 0.11;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.05, 6), P.stoneLight);
  pillar.position.y = 0.74;
  pillar.castShadow = true;
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.20, 0.14, 6), P.stoneLight);
  tray.position.y = 1.32;
  // 暖光透雕灯室
  const lampCoreMat = P.track(new THREE.MeshBasicMaterial({
    color: P.night ? 0xffd78a : 0xf4dfb0,
  }));
  const lampCore = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.34, 6), lampCoreMat);
  lampCore.position.y = 1.56;
  const cap = buildCurvedRoof(P, { w: 0.78, d: 0.78, h: 0.32, type: 'cuanjian', material: P.stoneDark, finial: true });
  cap.position.y = 1.72;
  g.add(base, pillar, tray, lampCore, cap);
  if (withLight) {
    const pt = new THREE.PointLight(0xffb85c, P.night ? 2.6 : 0.45, P.night ? 10.5 : 4.5, 1.6);
    pt.position.set(0, 1.62, 0);
    g.add(pt);
    g.userData.light = pt;
  }
  return g;
}

// ============ 8. 程序化 3D 水墨古树（手绘枝叶贴图簇，告别生硬多面体球块） ============
function makeFoliageClusterTex(kind, leafHex, night) {
  return makeCanvasTex(256, 256, (ctx, cw, ch) => {
    ctx.clearRect(0, 0, cw, ch);
    const R = rng('fcluster-' + kind + leafHex);
    const baseCol = new THREE.Color(leafHex);
    if (night) baseCol.multiplyScalar(0.85).lerp(new THREE.Color(0x527488), 0.18);
    const lightCol = baseCol.clone().lerp(new THREE.Color(night ? 0xbad2e0 : 0xf4ecd6), 0.36);
    const darkCol = baseCol.clone().multiplyScalar(0.55);

    const toCss = (c, a) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;

    if (kind === 'pine') {
      // 宋画松针扇面（层层放射状松针笔触）
      for (let fan = 0; fan < 9; fan++) {
        const fx = cw * (0.22 + R() * 0.56);
        const fy = ch * (0.42 + R() * 0.36);
        const rad = 42 + R() * 34;
        const c = fan % 3 === 0 ? lightCol : (fan % 2 === 0 ? baseCol : darkCol);
        ctx.strokeStyle = toCss(c, 0.88);
        ctx.lineWidth = 2.6;
        for (let k = 0; k < 17; k++) {
          const a = -Math.PI * 0.92 + (k / 16) * Math.PI * 0.84;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + Math.cos(a) * rad, fy + Math.sin(a) * rad * 0.62);
          ctx.stroke();
        }
      }
    } else if (kind === 'plum' || kind === 'blossom') {
      // 繁花点染（五瓣梅花/桃花簇 + 金蕊）
      for (let i = 0; i < 28; i++) {
        const fx = cw * (0.16 + R() * 0.68);
        const fy = ch * (0.16 + R() * 0.68);
        const dist = Math.hypot((fx - cw / 2) / (cw * 0.42), (fy - ch / 2) / (ch * 0.42));
        if (dist > 1.0) continue;
        const pr = 7 + R() * 9;
        const col = R() > 0.35 ? baseCol : lightCol;
        ctx.fillStyle = toCss(col, 0.92);
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2 + R();
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a) * pr * 0.55, fy + Math.sin(a) * pr * 0.55, pr * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(248,224,138,0.95)';
        ctx.beginPath(); ctx.arc(fx, fy, pr * 0.24, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // 水墨点叶法（宋元画派介字点/胡椒点/银杏叶簇）
      for (let i = 0; i < 95; i++) {
        const ang = R() * Math.PI * 2;
        const dist = Math.pow(R(), 0.65) * 96;
        const fx = cw / 2 + Math.cos(ang) * dist;
        const fy = ch / 2 + Math.sin(ang) * dist * 0.78;
        const rx = 10 + R() * 14, ry = 5 + R() * 8;
        const col = fy < ch * 0.45 ? lightCol : (R() > 0.4 ? baseCol : darkCol);
        ctx.fillStyle = toCss(col, 0.78 + R() * 0.18);
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(R() * Math.PI);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }, { repeat: [1, 1] });
}

export function buildSacredTree3D(P, treeCfg, seed) {
  const R = rng('tree3d-' + seed + (treeCfg?.kind || 'pine'));
  const r = (a, b) => a + R() * (b - a);
  const group = new THREE.Group();
  const kind = treeCfg?.kind || 'pine';
  const leafHex = treeCfg?.leaf || '#2f4b38';

  const barkMat = P.track(new THREE.MeshStandardMaterial({
    color: P.night ? 0x5c4d40 : 0x4b3b2d,
    roughness: 0.92,
  }));
  const clusterTex = P.track(makeFoliageClusterTex(kind, leafHex, P.night));
  const sprayMat = P.track(new THREE.MeshStandardMaterial({
    map: clusterTex,
    transparent: true,
    alphaTest: 0.14,
    side: THREE.DoubleSide,
    roughness: 0.85,
    emissive: new THREE.Color(leafHex),
    emissiveIntensity: P.night ? 0.18 : 0.04,
  }));

  // 立体交叉手绘叶簇构件（从任意视角环视均丰盈写意，毫无几何塑料感）
  const addFoliageSpray = (parent, pos, scaleX = 1.6, scaleY = 1.2) => {
    const sg = new THREE.Group();
    sg.position.copy(pos);
    for (let k = 0; k < 3; k++) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(scaleX, scaleY), sprayMat);
      pl.rotation.y = (k / 3) * Math.PI + r(-0.2, 0.2);
      pl.rotation.x = r(-0.22, 0.22);
      sg.add(pl);
    }
    const topPl = new THREE.Mesh(new THREE.PlaneGeometry(scaleX * 0.9, scaleX * 0.8), sprayMat);
    topPl.rotation.x = -Math.PI / 2 + r(-0.15, 0.15);
    topPl.position.y = scaleY * 0.12;
    sg.add(topPl);
    parent.add(sg);
  };

  const canopyGroup = new THREE.Group();
  group.add(canopyGroup);
  const hangs = [];

  if (kind === 'bamboo') {
    const stalkMat = P.track(new THREE.MeshStandardMaterial({ color: P.night ? 0x3d664a : 0x457044, roughness: 0.52 }));
    const leafMat = P.track(new THREE.MeshStandardMaterial({ color: P.night ? 0x355c42 : 0x406a3d, roughness: 0.78, side: THREE.DoubleSide }));
    for (let i = 0; i < 7; i++) {
      const bx = (i - 3) * 0.42 + r(-0.12, 0.12);
      const bz = r(-0.55, 0.55);
      const bh = r(4.4, 6.2);
      const bendX = r(-0.65, 0.65);
      const bendZ = r(-0.45, 0.45);
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(bx, 0, bz),
        new THREE.Vector3(bx + leanScale(bendX, 0.3), bh * 0.5, bz + leanScale(bendZ, 0.3)),
        new THREE.Vector3(bx + bendX, bh, bz + bendZ)
      );
      const stalk = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, r(0.045, 0.068), 6, false), stalkMat);
      stalk.castShadow = true;
      group.add(stalk);

      for (let k = 0; k < 4; k++) {
        const pt = curve.getPoint(0.42 + k * 0.14);
        if (k < 2) hangs.push(pt.clone().add(new THREE.Vector3(0, -0.05, 0.12)));
        for (let l = 0; l < 4; l++) {
          const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.11), leafMat);
          leaf.position.copy(pt).add(new THREE.Vector3(r(-0.3, 0.3), r(-0.1, 0.2), r(-0.3, 0.3)));
          leaf.rotation.set(r(-0.4, 0.4), r(0, Math.PI * 2), r(-0.6, 0.6));
          canopyGroup.add(leaf);
        }
      }
    }
  } else if (kind === 'pine') {
    // 苍松：虬曲苍干 + 手绘松针层云扇面
    const trunkPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.26, 1.45, 0.14),
      new THREE.Vector3(0.22, 2.95, -0.10),
      new THREE.Vector3(-0.18, 4.35, 0.08),
      new THREE.Vector3(0.06, 5.25, 0),
    ];
    const curve = new THREE.CatmullRomCurve3(trunkPts);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.20, 8, false), barkMat);
    trunk.castShadow = true;
    group.add(trunk);

    const boughs = [
      { t: 0.44, dir: [-1.85, 0.18, 0.42], sx: 2.5, sy: 1.1 },
      { t: 0.56, dir: [1.65, 0.24, -0.28], sx: 2.3, sy: 1.0 },
      { t: 0.68, dir: [-1.55, 0.28, -0.44], sx: 2.1, sy: 0.95 },
      { t: 0.80, dir: [1.40, 0.30, 0.45],  sx: 2.0, sy: 0.95 },
      { t: 0.92, dir: [-0.85, 0.32, 0.18], sx: 1.9, sy: 0.90 },
      { t: 1.00, dir: [0.05, 0.18, 0.0],   sx: 2.3, sy: 1.05 },
    ];
    boughs.forEach((b) => {
      const origin = curve.getPoint(b.t);
      const tip = origin.clone().add(new THREE.Vector3(...b.dir));
      const bCurve = new THREE.QuadraticBezierCurve3(origin, origin.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 0.28, 0)), tip);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(bCurve, 8, 0.075, 6, false), barkMat));
      if (b.t <= 0.85) {
        hangs.push(bCurve.getPoint(0.55).add(new THREE.Vector3(0, -0.06, 0.08)));
        hangs.push(bCurve.getPoint(0.84).add(new THREE.Vector3(0, -0.06, 0.08)));
      }
      addFoliageSpray(canopyGroup, tip.clone().add(new THREE.Vector3(0, 0.22, 0)), b.sx, b.sy);
    });
  } else if (kind === 'willow') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.35, 1.8, 0.1),
      new THREE.Vector3(0.15, 3.8, -0.1),
      new THREE.Vector3(-0.1, 4.9, 0.08),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.22, 8, false), barkMat);
    trunk.castShadow = true;
    group.add(trunk);

    const strandMat = P.track(new THREE.MeshBasicMaterial({
      color: new THREE.Color(leafHex).multiplyScalar(P.night ? 0.85 : 1.0),
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    }));
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.3;
      const origin = curve.getPoint(0.68 + (i % 3) * 0.12);
      const tip = origin.clone().add(new THREE.Vector3(Math.cos(ang) * 1.65, 0.55, Math.sin(ang) * 1.45));
      const bCurve = new THREE.QuadraticBezierCurve3(origin, origin.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 0.35, 0)), tip);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(bCurve, 6, 0.072, 6, false), barkMat));
      hangs.push(bCurve.getPoint(0.65).add(new THREE.Vector3(0, -0.06, 0.1)));
      hangs.push(bCurve.getPoint(0.92).add(new THREE.Vector3(0, -0.06, 0.1)));
      addFoliageSpray(canopyGroup, tip, 1.5, 1.0);
      for (let s = 0; s < 8; s++) {
        const sp = bCurve.getPoint(0.32 + (s / 8) * 0.68).add(new THREE.Vector3(r(-0.35, 0.35), 0, r(-0.35, 0.35)));
        const len = r(1.5, 2.8);
        const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.052, len), strandMat);
        ribbon.position.set(sp.x, sp.y - len / 2, sp.z);
        ribbon.rotation.y = r(0, Math.PI);
        canopyGroup.add(ribbon);
      }
    }
  } else {
    // 寒梅 / 桃花 / 银杏 / 古樟 / 古柏（苍劲分枝 + 轻盈写意手绘叶团）
    const isCypress = kind === 'cypress';
    const trunkH = isCypress ? 5.0 : 3.0;
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(r(-0.22, 0.22), trunkH * 0.45, r(-0.15, 0.15)),
      new THREE.Vector3(r(-0.26, 0.26), trunkH, r(-0.15, 0.15)),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 14, 0.19, 8, false), barkMat);
    trunk.castShadow = true;
    group.add(trunk);

    if (isCypress) {
      for (let i = 0; i < 12; i++) {
        const t = i / 12;
        const rad = (1 - t * 0.68) * 1.15;
        const ang = i * 2.39996;
        const py = 1.45 + t * 3.8;
        addFoliageSpray(canopyGroup, new THREE.Vector3(Math.cos(ang) * rad * 0.48, py, Math.sin(ang) * rad * 0.48), 1.45 - t * 0.45, 1.15);
        if (i < 10) hangs.push(new THREE.Vector3(Math.cos(ang) * rad * 0.85, py - 0.1, Math.sin(ang) * rad * 0.85));
      }
    } else {
      const topPt = trunkCurve.getPoint(1);
      const branchCount = 7;
      for (let i = 0; i < branchCount; i++) {
        const ang = (i / branchCount) * Math.PI * 2 + r(-0.22, 0.22);
        const reach = r(1.3, 2.15);
        const rise = r(0.95, 1.95);
        const origin = trunkCurve.getPoint(r(0.66, 1.0));
        const tip = origin.clone().add(new THREE.Vector3(Math.cos(ang) * reach, rise, Math.sin(ang) * reach * 0.85));
        const mid = origin.clone().lerp(tip, 0.5).add(new THREE.Vector3(r(-0.18, 0.18), 0.28, r(-0.18, 0.18)));
        const bCurve = new THREE.QuadraticBezierCurve3(origin, mid, tip);
        const limb = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 8, 0.075, 6, false), barkMat);
        limb.castShadow = true;
        group.add(limb);

        hangs.push(bCurve.getPoint(0.54).add(new THREE.Vector3(0, -0.06, 0.08)));
        hangs.push(bCurve.getPoint(0.84).add(new THREE.Vector3(0, -0.06, 0.08)));

        addFoliageSpray(canopyGroup, bCurve.getPoint(0.68), 1.55, 1.25);
        addFoliageSpray(canopyGroup, tip, 1.75, 1.35);
      }
      addFoliageSpray(canopyGroup, topPt.clone().add(new THREE.Vector3(0, 1.55, 0)), 2.2, 1.6);
    }
  }

  return { group, canopyGroup, hangs };
}

function leanScale(v, k) { return v * k; }

// ============ 9. 胜迹题壁粉墙（精致庭院屏风尺度，绝不遮挡中景宏伟建筑与题壁牌匾） ============
export function buildInscriptionWall3D(P, fig) {
  const g = new THREE.Group();
  const w = 2.68, h = 2.28;

  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.30, 0.24, 0.56), P.stone);
  base.position.y = 0.12;
  g.add(base);

  const poem = (fig.works?.[0]?.text || fig.motto || '').replace(/\s+/g, '');
  const wallFaceTex = P.track(makeCanvasTex(512, 420, (ctx, cw, ch) => {
    const gr = ctx.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, P.night ? '#a49d8c' : '#f4ecdb');
    gr.addColorStop(1, P.night ? '#787264' : '#ddd1b8');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = 'rgba(42,35,28,0.24)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, cw - 36, ch - 36);
    ctx.fillStyle = P.night ? 'rgba(20,18,16,0.52)' : 'rgba(38,32,24,0.34)';
    ctx.font = '26px "Ma Shan Zheng","Kaiti SC",serif';
    ctx.textAlign = 'center';
    const cols = 8, perCol = 9;
    for (let c = 0; c < cols; c++) {
      const seg = poem.slice(c * perCol, (c + 1) * perCol);
      for (let r = 0; r < seg.length; r++) {
        ctx.fillText(seg[r], cw - 56 - c * 56, 98 + r * 32);
      }
    }
  }, { repeat: [1, 1] }));

  const wallFrontMat = P.track(new THREE.MeshStandardMaterial({ map: wallFaceTex, roughness: 0.86 }));
  const wallBox = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.28), [P.wall, P.wall, P.wall, P.wall, wallFrontMat, P.wall]);
  wallBox.position.y = 0.24 + h / 2;
  wallBox.castShadow = true;
  wallBox.receiveShadow = true;
  g.add(wallBox);

  const roof = buildCurvedRoof(P, { w: w + 0.52, d: 0.92, h: 0.48, type: 'xieshan' });
  roof.position.y = 0.24 + h + 0.02;
  g.add(roof);

  // 「题壁」匾额端正悬于檐下墙首，完全避开飞檐
  const pl = buildPlaque3D(P, '题壁', 0.86, 0.28, { bg: '#9e2b25', fg: '#f6ead2' });
  pl.position.set(0, 0.24 + h - 0.22, 0.17);
  g.add(pl);

  // 横木与 12 个题壁挂牌锚点
  const hangs = [];
  const rows = [1.96, 1.48, 1.00];
  const xs = [-0.90, -0.30, 0.30, 0.90];
  rows.forEach((ry, ri) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, w - 0.36, 6), P.wood);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, ry, 0.19);
    g.add(bar);
    xs.forEach((cx, ci) => {
      hangs.push(new THREE.Vector3(cx + ((ri + ci) % 2 ? 0.04 : -0.04), ry, 0.22));
    });
  });

  return { group: g, canopyGroup: null, hangs };
}

// ============ 10. 3D 悬挂木牌（缅怀卡）与供品立牌 ============
export function buildCardTag3D(P, card, cardColors, anchorPos) {
  const col = cardColors[card.color] || cardColors.zhu;
  const Rc = rng(card.id);
  const cordLen = 0.24 + Rc() * 0.28;
  const pivot = new THREE.Group();
  pivot.position.copy(anchorPos);
  pivot.userData.swayPhase = Rc() * Math.PI * 2;
  pivot.userData.swaySpeed = 1.1 + Rc() * 0.8;
  pivot.userData.swayAmp = 0.055 + Rc() * 0.06;

  // 红/金丝挂绳
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, cordLen, 4),
    P.track(new THREE.MeshBasicMaterial({ color: P.night ? 0xe5ca8b : 0xa8322d }))
  );
  cord.position.y = -cordLen / 2;
  pivot.add(cord);

  const label = [...card.text.replace(/[\s，。！？、,.!?：:；;“”"'（）()…—-]/g, '')].slice(0, 2);
  const tex = P.track(makeCanvasTex(96, 200, (ctx, cw, ch) => {
    ctx.fillStyle = col.fill;
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, cw - 10, ch - 10);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.arc(cw / 2, 22, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col.text;
    ctx.font = 'bold 46px "Kaiti SC","STKaiti","Noto Serif SC",serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    label.forEach((chStr, idx) => ctx.fillText(chStr, cw / 2, 76 + idx * 54));
  }, { repeat: [1, 1] }));

  const tagMat = P.track(new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.62,
    metalness: 0.05,
    emissive: new THREE.Color(col.fill),
    emissiveIntensity: P.night ? 0.16 : 0.04,
  }));
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.56, 0.032), tagMat);
  tag.position.y = -cordLen - 0.28;
  tag.userData.card = card;
  tag.castShadow = true;
  pivot.add(tag);

  // 流苏穗
  const tassel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.022, 0.18, 5),
    P.track(new THREE.MeshBasicMaterial({ color: col.fill }))
  );
  tassel.position.y = -cordLen - 0.64;
  pivot.add(tassel);

  return { pivot, hitMesh: tag };
}

export function buildOffering3D(P, off, def, slotPos) {
  const g = new THREE.Group();
  g.position.copy(slotPos);

  // 精致红木小托盘底座
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.16, 0.05, 12), P.wood);
  tray.position.y = 0.025;
  g.add(tray);

  // 将现有精美 SVG 供品转为高精 3D 精灵供奉于托盘之上
  const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-26 -54 52 56" width="128" height="138">${def.svg}</svg>`;
  const blobUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
  const img = new Image();
  const c = document.createElement('canvas');
  c.width = 128; c.height = 138;
  const tex = P.track(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  img.onload = () => {
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 138);
    ctx.drawImage(img, 0, 0, 128, 138);
    tex.needsUpdate = true;
  };
  img.src = blobUrl;

  const spriteMat = P.track(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(0.56, 0.60, 1);
  sprite.position.y = 0.34;
  sprite.userData.offering = off;
  g.add(sprite);

  return { group: g, hitMesh: sprite };
}

// ============ 11. 29 种历代陵寝与名胜古迹 3D 建筑群总装 ============
export function buildArchitecture3D(P, fig) {
  const sc = fig.scene || {};
  const arch = sc.archType || (fig.kind === 'site' ? 'palace_platform' : 'poet_garden');
  const banner = sc.archBanner || fig.name.slice(0, 4);
  const R = rng('arch3d-' + fig.id);

  const root = new THREE.Group();
  root.position.set(0, 0, -6.2); // 建筑群退居中景，留出宽阔礼制神道与碑前庭院
  const animated = []; // 供主循环驱动旋转浑仪、猎猎战旗、火光等

  const cypressRow = (x0, x1, z, n, h = 2.0) => {
    for (let i = 0; i < n; i++) {
      const px = x0 + ((x1 - x0) * i) / Math.max(1, n - 1) + (R() - 0.5) * 0.4;
      const pz = z + (R() - 0.5) * 0.6;
      const c = buildCypress3D(P, h * (0.85 + R() * 0.35), fig.id + 'cr' + i + z);
      c.position.set(px, 0, pz);
      root.add(c);
    }
  };
  const spiritPath = (kinds = ['horse', 'lion', 'official'], zStart = 1.6, zEnd = 4.6) => {
    kinds.forEach((kd, i) => {
      const t = i / Math.max(1, kinds.length - 1);
      const z = zStart + (zEnd - zStart) * t;
      [-1, 1].forEach((sd) => {
        const st = buildStatue(P, kd, 0.92 + t * 0.16);
        st.position.set(sd * (2.6 + t * 0.4), 0, z);
        st.rotation.y = sd > 0 ? Math.PI : 0;
        root.add(st);
      });
    });
  };

  switch (arch) {
    // ——— 帝王陵寝 ———
    case 'emperor_fudou': {
      const m = buildMound(P, { w: 12.5, h: 4.1, d: 9.5, shape: 'fudou', seed: fig.id, trees: 14 });
      m.position.z = -3.8;
      root.add(m);
      [-4.2, 4.2].forEach((x) => {
        const q = buildQue(P, 2.7, 0.95);
        q.position.set(x, 0, 1.4);
        if (x < 0) q.scale.x = -1;
        root.add(q);
      });
      cypressRow(-7.2, -5.0, -0.5, 4, 2.1);
      cypressRow(5.0, 7.2, -0.5, 4, 2.1);
      spiritPath(['horse', 'lion', 'official'], 1.8, 4.6);
      break;
    }
    case 'emperor_shanling': {
      const m = buildMound(P, { w: 16.5, h: 6.2, d: 11.5, shape: 'mountain', seed: fig.id, trees: 18 });
      m.position.set(0.6, 0, -5.2);
      root.add(m);
      [-2.8, 2.8].forEach((x) => {
        const hb = buildHuabiao(P, 3.2);
        hb.position.set(x, 0, 1.8);
        root.add(hb);
      });
      [-4.8, 4.8].forEach((x) => {
        const q = buildQue(P, 2.2, 0.8);
        q.position.set(x, 0, 0.8);
        if (x < 0) q.scale.x = -1;
        root.add(q);
      });
      spiritPath(['horse', 'horse', 'official'], 2.2, 4.8);
      break;
    }
    case 'emperor_minglou': {
      const m = buildMound(P, { w: 10.5, h: 3.3, d: 8.5, shape: 'dome', seed: fig.id, trees: 12 });
      m.position.z = -4.2;
      root.add(m);
      // 朱红宝城城垣
      const wall = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.5, 0.7), P.redWall);
      wall.position.set(0, 0.75, -0.8);
      wall.castShadow = true;
      root.add(wall);
      // 方城明楼
      const fang = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.1, 2.4), P.redWall);
      fang.position.set(0, 1.05, 0.2);
      fang.castShadow = true;
      root.add(fang);
      const archDoor = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.25, 2.46), P.stoneDark);
      archDoor.position.set(0, 0.62, 0.2);
      root.add(archDoor);
      const minglou = buildHall(P, {
        w: 2.9, colH: 1.05, d: 1.9, bays: 3, roofType: 'xieshan', double: true, roofH: 1.15, roofMat: P.roofGold, plaqueText: banner,
      });
      minglou.position.set(0, 2.1, 0.2);
      root.add(minglou);
      cypressRow(-6.8, -5.0, -0.6, 4, 2.2);
      cypressRow(5.0, 6.8, -0.6, 4, 2.2);
      break;
    }
    case 'emperor_ordos': {
      // 成吉思汗八白室金顶大帐 + 九斿白纛苏鲁锭
      const yurt = (cx, cz, r, h) => {
        const yg = new THREE.Group();
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, h * 0.48, 16), P.wall);
        cyl.position.y = h * 0.24;
        cyl.castShadow = true;
        yg.add(cyl);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), P.roofGold);
        dome.scale.y = 0.88;
        dome.position.y = h * 0.46;
        yg.add(dome);
        const door = new THREE.Mesh(new THREE.BoxGeometry(r * 0.36, h * 0.42, 0.12), P.cinnabar);
        door.position.set(0, h * 0.21, r);
        yg.add(door);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 6), P.gold);
        spire.position.y = h * 0.46 + r * 0.96;
        yg.add(spire);
        yg.position.set(cx, 0, cz);
        return yg;
      };
      root.add(yurt(0, -1.2, 2.1, 3.2));
      root.add(yurt(-3.8, -2.0, 1.35, 2.2));
      root.add(yurt(3.8, -2.0, 1.35, 2.2));
      [-5.2, 5.2].forEach((x) => {
        const b = buildBanner3D(P, 4.3, '#e8e0cc', '汗');
        b.position.set(x, 0, 0.8);
        root.add(b);
        animated.push(b);
      });
      break;
    }
    // ——— 圣贤哲人：孔林石牌坊与柏林 ———
    case 'sage_paifang': {
      cypressRow(-7.5, 7.5, -2.6, 11, 2.5);
      const m = buildMound(P, { w: 5.5, h: 1.9, d: 4.5, shape: 'dome', seed: fig.id, trees: 5 });
      m.position.set(1.6, 0, -3.4);
      root.add(m);
      const pf = buildPaifang(P, 5.8, 3.4, banner);
      pf.position.set(0, 0, 0.4);
      root.add(pf);
      break;
    }
    // ——— 将相名臣：敕建重檐御碑亭 ———
    case 'minister_pavilion': {
      const m = buildMound(P, { w: 6.2, h: 2.2, d: 5.2, shape: 'dome', seed: fig.id, trees: 6 });
      m.position.set(3.4, 0, -2.8);
      root.add(m);
      const t = buildTerrace(P, { w: 4.6, h: 0.65, d: 3.6, tiers: 1, rail: true });
      t.position.set(-0.6, 0, -0.4);
      root.add(t);
      const pav = buildHall(P, {
        w: 3.2, colH: 1.75, d: 2.6, bays: 3, roofType: 'xieshan', double: true, roofH: 1.45, roofMat: P.roofJade, plaqueText: banner,
      });
      pav.position.set(-0.6, t.userData.topY, -0.4);
      root.add(pav);
      cypressRow(-6.8, -4.4, -1.2, 4, 2.2);
      cypressRow(5.5, 7.4, -1.2, 3, 2.3);
      spiritPath(['official', 'horse'], 2.0, 4.2);
      break;
    }
    // ——— 名将名帅：冢象祁连叠石将坛 ———
    case 'general_qilian': {
      const m = buildMound(P, { w: 9.8, h: 3.6, d: 7.4, shape: 'rocky', seed: fig.id, material: P.stone, trees: 4 });
      m.position.set(0.2, 0, -2.4);
      root.add(m);
      for (let i = 0; i < 10; i++) {
        const rk = buildRock(P, 1.1 + R() * 1.1, 1.0 + R() * 1.3, 1.0 + R() * 0.9, 'ql' + i, i % 2 ? P.stone : P.stoneDark);
        rk.position.set((R() - 0.5) * 6.5, R() * 1.4, -1.4 + (R() - 0.5) * 3.0);
        root.add(rk);
      }
      const horse = buildStatue(P, 'horse', 1.45);
      horse.position.set(-3.8, 0, 1.6);
      root.add(horse);
      const lion = buildStatue(P, 'lion', 1.25);
      lion.position.set(3.8, 0, 1.6);
      lion.rotation.y = Math.PI;
      root.add(lion);
      const fl = buildBanner3D(P, 4.4, '#a8322d', banner.slice(0, 1));
      fl.position.set(5.0, 0, 0.6);
      root.add(fl);
      animated.push(fl);
      cypressRow(-7.2, -5.2, -0.6, 3, 2.3);
      break;
    }
    // ——— 起义豪杰：三层誓师盟坛 + 战旗 ———
    case 'rebel_altar': {
      const t = buildTerrace(P, { w: 7.6, h: 1.85, d: 5.2, tiers: 3, rail: false, material: P.earth, shrink: 0.16 });
      t.position.set(0, 0, -1.2);
      root.add(t);
      const cl = buildRock(P, 4.6, 5.2, 3.2, 'rb-cl', P.stoneDark);
      cl.position.set(5.4, 0, -3.5);
      root.add(cl);
      const b1 = buildBanner3D(P, 4.2, '#a8322d', '义');
      b1.position.set(-4.0, 0, 0.6);
      const b2 = buildBanner3D(P, 3.7, '#3c2a24', banner.slice(0, 1));
      b2.position.set(3.8, 0, 0.8);
      root.add(b1, b2);
      animated.push(b1, b2);
      break;
    }
    // ——— 高僧：兴教寺五层密檐舍利塔 ———
    case 'monk_pagoda': {
      const w = buildGardenWall(P, 9.6, 1.2, { moonGateX: null });
      w.position.set(0, 0, -2.0);
      root.add(w);
      const p1 = buildPagoda(P, 5, 1.8, 5.9);
      p1.position.set(2.4, 0, -0.6);
      const p2 = buildPagoda(P, 3, 1.15, 3.2);
      p2.position.set(-2.5, 0, -0.4);
      root.add(p1, p2);
      cypressRow(-6.8, -4.6, -1.2, 4, 2.2);
      break;
    }
    // ——— 百工天文：登封观星台 + 可旋转青铜浑仪 ———
    case 'scholar_observatory': {
      const obsBase = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.15, 3.4, 4), P.stoneDark);
      obsBase.rotation.y = Math.PI / 4;
      obsBase.position.set(-2.4, 1.7, -1.2);
      obsBase.castShadow = true;
      root.add(obsBase);
      const topHall = buildHall(P, { w: 2.1, colH: 0.72, d: 1.5, bays: 3, roofType: 'xieshan', roofH: 0.72 });
      topHall.position.set(-2.4, 3.4, -1.2);
      root.add(topHall);
      // 测景量天尺（石圭）
      const gui = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 0.52), P.stoneLight);
      gui.position.set(0.6, 0.12, -0.4);
      root.add(gui);
      // 3D 动态旋转青铜浑仪
      const armGroup = new THREE.Group();
      armGroup.position.set(3.6, 2.05, -0.4);
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.1, 8), P.stone);
      plinth.position.y = -1.5;
      armGroup.add(plinth);
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.055, 8, 36), P.bronze);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.045, 8, 36), P.gold);
      r2.rotation.y = Math.PI / 3;
      const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.80, 0.04, 8, 36), P.bronze);
      r3.rotation.x = Math.PI / 2.4;
      const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), P.gold);
      axis.rotation.z = 0.42;
      armGroup.add(r1, r2, r3, axis);
      armGroup.userData.isArmillary = { r2, r3 };
      root.add(armGroup);
      animated.push(armGroup);
      break;
    }
    // ——— 百工医圣：飞檐祠堂 ———
    case 'artisan_shrine': {
      const w = buildGardenWall(P, 11.2, 1.35, { moonGateX: null });
      w.position.set(0, 0, -2.5);
      root.add(w);
      const t = buildTerrace(P, { w: 5.8, h: 0.72, d: 3.8, tiers: 1, rail: true });
      t.position.set(0, 0, -0.6);
      root.add(t);
      const h = buildHall(P, {
        w: 4.4, colH: 1.6, d: 2.5, bays: 5, roofType: 'xieshan', roofH: 1.38, roofMat: P.roofJade, plaqueText: banner,
      });
      h.position.set(0, t.userData.topY, -0.6);
      root.add(h);
      cypressRow(-6.8, -4.6, -1.2, 3, 2.2);
      break;
    }
    // ——— 文豪艺人：江南粉墙黛瓦月洞门 + 太湖奇石 + 修竹诗冢 ———
    case 'poet_garden': {
      const gw = buildGardenWall(P, 10.6, 2.55, { moonGateX: -2.8, moonGateR: 0.98 });
      gw.position.set(-0.6, 0, -1.6);
      root.add(gw);
      const bgBamboo = buildBambooCluster3D(P, 3.8, 7, fig.id + 'bgb');
      bgBamboo.position.set(-3.3, 0, -2.9);
      root.add(bgBamboo);
      const m = buildMound(P, { w: 3.6, h: 1.3, d: 3.2, shape: 'dome', seed: fig.id, trees: 2 });
      m.position.set(0.8, 0, -0.4);
      root.add(m);
      // 青砖罗圈墓垣
      const ringWall = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.14, 6, 24, Math.PI * 1.15), P.stone);
      ringWall.rotation.x = Math.PI / 2;
      ringWall.rotation.z = -Math.PI * 0.08;
      ringWall.position.set(0.8, 0.25, -0.4);
      root.add(ringWall);
      const taihu = buildRock(P, 1.15, 1.9, 0.85, 'taihu', P.stoneLight);
      taihu.position.set(3.2, 0, 0.3);
      root.add(taihu);
      const rightBamboo = buildBambooCluster3D(P, 3.5, 5, fig.id + 'rb');
      rightBamboo.position.set(4.5, 0, -0.6);
      root.add(rightBamboo);
      break;
    }

    // ============ 17 种名胜古迹 3D 实景 ============
    case 'battle_chariot': {
      const t = buildTerrace(P, { w: 8.6, h: 1.0, d: 5.4, tiers: 1, rail: false, material: P.earth });
      t.position.set(0, 0, -1.2);
      root.add(t);
      // 帅帐
      const tent = new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.3, 6), P.wall);
      tent.position.set(0, t.userData.topY + 1.15, -1.2);
      tent.castShadow = true;
      root.add(tent);
      const b1 = buildBanner3D(P, 4.1, '#a8322d', banner.slice(0, 1));
      b1.position.set(-2.6, t.userData.topY, -0.6);
      const b2 = buildBanner3D(P, 3.6, '#2e4652', '帅');
      b2.position.set(2.6, t.userData.topY, -0.6);
      root.add(b1, b2);
      animated.push(b1, b2);
      // 战车残轮
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.065, 6, 18), P.wood);
      wheel.position.set(-4.5, 0.68, 1.2);
      wheel.rotation.y = 0.45;
      root.add(wheel);
      break;
    }
    case 'battle_altar': {
      const t = buildTerrace(P, { w: 7.4, h: 1.65, d: 5.2, tiers: 2, rail: false, material: P.earth, shrink: 0.22 });
      t.position.set(0, 0, -1.4);
      root.add(t);
      [-5.5, 5.5].forEach((x, idx) => {
        const ruin = buildRock(P, 3.2, 1.4, 0.9, 'ba' + idx, P.earth);
        ruin.position.set(x, 0, -2.0);
        root.add(ruin);
      });
      const b1 = buildBanner3D(P, 3.8, '#8f2923', banner.slice(0, 1));
      b1.position.set(-2.1, t.userData.topY, -1.0);
      const b2 = buildBanner3D(P, 3.4, '#333b42', '');
      b2.position.set(2.1, t.userData.topY, -1.0);
      root.add(b1, b2);
      animated.push(b1, b2);
      break;
    }
    case 'battle_cliff': {
      // 临江赤壁摩崖（偏左错开前景碑石，配映江火光与战船楼船）
      const cliffRock = buildRock(P, 7.6, 6.8, 4.6, 'chibi-cl', P.redWall);
      cliffRock.position.set(-5.2, 0, -2.2);
      root.add(cliffRock);
      const cliffFire = new THREE.PointLight(0xff7738, 3.8, 12);
      cliffFire.position.set(-3.8, 3.6, 1.4);
      root.add(cliffFire);
      // 摩崖朱砂题刻（完整清晰落于崖壁）
      const cliffChars = fig.id === 'site_chibi' ? '赤壁' : banner.slice(0, 2);
      const carveTex = P.track(makeCanvasTex(192, 320, (ctx, cw, ch) => {
        ctx.clearRect(0, 0, cw, ch);
        ctx.fillStyle = '#e03c2a';
        ctx.shadowColor = 'rgba(255,140,60,0.65)';
        ctx.shadowBlur = 12;
        ctx.font = 'bold 110px "Ma Shan Zheng","Kaiti SC",serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        [...cliffChars].forEach((cStr, i) => ctx.fillText(cStr, cw / 2, 95 + i * 128));
      }, { repeat: [1, 1] }));
      const carvePlane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 2.9),
        P.track(new THREE.MeshBasicMaterial({ map: carveTex, transparent: true }))
      );
      carvePlane.position.set(-4.65, 3.55, 0.45);
      carvePlane.rotation.y = 0.28;
      root.add(carvePlane);
      // 江面楼船与跃动赤焰
      [[1.4, -0.4, 1.05], [4.0, -2.2, 0.78]].forEach(([bx, bz, s], i) => {
        const ship = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.44, 0.88), P.wood);
        hull.position.y = 0.22;
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.52, 0.65), P.redWall);
        cabin.position.set(-0.2, 0.68, 0);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 6), P.wood);
        mast.position.y = 1.4;
        const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.65), P.wall);
        sail.material.side = THREE.DoubleSide;
        sail.position.set(0.35, 1.5, 0.05);
        sail.rotation.y = -0.35;
        ship.add(hull, cabin, mast, sail);
        const glow = new THREE.PointLight(0xff7d34, i === 0 ? 3.2 : 1.8, 9.5);
        glow.position.set(-0.2, 1.35, 0.6);
        ship.add(glow);
        ship.position.set(bx, 0, bz);
        ship.scale.setScalar(s);
        root.add(ship);
      });
      break;
    }
    case 'battle_pass': {
      // 雄关箭楼 + 两侧绝壁 + 城墙雉堞
      [-6.5, 6.5].forEach((x, idx) => {
        const peak = buildRock(P, 4.8, 5.6, 4.2, 'bp' + idx, P.stoneDark);
        peak.position.set(x, 0, -2.0);
        root.add(peak);
      });
      const wall = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.3, 1.8), P.stone);
      wall.position.set(0, 1.15, -0.6);
      wall.castShadow = true;
      root.add(wall);
      const gate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.45, 1.88), P.stoneDark);
      gate.position.set(0, 0.72, -0.6);
      root.add(gate);
      for (let x = -4.8; x <= 4.8; x += 0.65) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.22), P.stoneLight);
        merlon.position.set(x, 2.46, 0.22);
        root.add(merlon);
      }
      const tower = buildHall(P, {
        w: 4.0, colH: 1.15, d: 2.0, bays: 5, roofType: 'xieshan', double: true, roofH: 1.35, plaqueText: banner,
      });
      tower.position.set(0, 2.3, -0.6);
      root.add(tower);
      break;
    }
    case 'palace_imperial': {
      // 紫禁城太和殿规制：三层汉白玉丹陛 + 重檐庑殿金顶
      const t = buildTerrace(P, { w: 11.4, h: 2.0, d: 6.4, tiers: 3, rail: true, shrink: 0.10 });
      t.position.set(0, 0, -1.6);
      root.add(t);
      const hall = buildHall(P, {
        w: 7.4, colH: 1.8, d: 3.6, bays: 9, roofType: 'wudian', double: true, roofH: 2.15, roofMat: P.roofGold, wallMat: P.redWall, plaqueText: banner,
      });
      hall.position.set(0, t.userData.topY, -1.6);
      root.add(hall);
      break;
    }
    case 'palace_platform': {
      // 夯土大殿残台 + 金色虚影复原殿宇（似存似亡，沧桑恢弘）
      const t = buildTerrace(P, { w: 11.6, h: 1.75, d: 6.4, tiers: 2, rail: false, material: P.earth, shrink: 0.14 });
      t.position.set(0, 0, -1.6);
      root.add(t);
      // 柱础石列
      for (let x = -4.2; x <= 4.2; x += 1.05) {
        const baseStone = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.14, 8), P.stoneDark);
        baseStone.position.set(x, t.userData.topY + 0.07, -0.2);
        root.add(baseStone);
      }
      const ghostHall = buildHall(P, {
        w: 7.8, colH: 1.95, d: 3.8, bays: 9, roofType: 'wudian', double: true, roofH: 2.2, ghost: true,
      });
      ghostHall.position.set(0, t.userData.topY + 0.08, -1.6);
      ghostHall.userData.isGhost = true;
      root.add(ghostHall);
      animated.push(ghostHall);
      break;
    }
    case 'palace_tower': {
      // 黄鹤楼 / 滕王阁 / 岳阳楼：三层重檐飞阁
      const t = buildTerrace(P, { w: 6.6, h: 1.25, d: 4.8, tiers: 1, rail: true });
      t.position.set(0, 0, -1.4);
      root.add(t);
      let y = t.userData.topY;
      for (let i = 0; i < 3; i++) {
        const w = 4.6 - i * 0.95;
        const d = 3.2 - i * 0.55;
        const ch = i === 0 ? 1.4 : 1.12;
        const rh = i === 2 ? 1.45 : 0.85;
        const hMesh = buildHall(P, {
          w, colH: ch, d, bays: 5 - i, roofType: i === 2 ? 'xieshan' : 'wudian', roofH: rh, roofMat: P.roofGold, plaqueText: i === 0 ? banner : '',
        });
        hMesh.position.set(0, y, -1.4);
        root.add(hMesh);
        y += ch + rh * 0.52;
      }
      break;
    }
    case 'palace_pavilion': {
      // 会稽兰亭：茂林修竹 + 八角攒尖碑亭 + 太湖奇石
      root.add(buildBambooCluster3D(P, 4.4, 8, fig.id + 'lt1').translateX(-4.8).translateZ(-1.6));
      root.add(buildBambooCluster3D(P, 4.2, 7, fig.id + 'lt2').translateX(4.8).translateZ(-1.8));
      const t = buildTerrace(P, { w: 3.8, h: 0.52, d: 3.8, tiers: 1, rail: false, stairs: false });
      t.position.set(0.6, 0, -1.2);
      root.add(t);
      const pav = buildHall(P, {
        w: 2.6, colH: 1.65, d: 2.6, bays: 2, roofType: 'cuanjian', roofH: 1.55, roofMat: P.roofJade, plaqueText: banner,
      });
      pav.position.set(0.6, t.userData.topY, -1.2);
      root.add(pav);
      const rk = buildRock(P, 1.6, 1.3, 1.1, 'lt-rk', P.stoneLight);
      rk.position.set(-2.6, 0, 0.4);
      root.add(rk);
      break;
    }
    case 'palace_bridge': {
      // 赵州桥：敞肩单孔石拱桥
      const bridgeG = new THREE.Group();
      const span = 9.4, rise = 2.1;
      const shape = new THREE.Shape();
      shape.moveTo(-span / 2, 0);
      shape.quadraticCurveTo(0, rise + 0.72, span / 2, 0);
      shape.lineTo(span / 2 - 0.6, 0);
      shape.quadraticCurveTo(0, rise - 0.15, -span / 2 + 0.6, 0);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.8, bevelEnabled: false });
      geo.translate(0, 0, -0.9);
      const archMesh = new THREE.Mesh(geo, P.stoneLight);
      archMesh.castShadow = true;
      bridgeG.add(archMesh);
      bridgeG.position.set(0, -0.1, -1.6);
      root.add(bridgeG);
      break;
    }
    case 'palace_waterworks': {
      if (fig.id === 'site_nanhai1') {
        // 南海一号古沉船船体肋骨
        const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, 7.6, 10, 1, true, 0, Math.PI), P.wood);
        hull.rotation.z = Math.PI / 2;
        hull.rotation.x = Math.PI;
        hull.position.set(0, 1.1, -1.6);
        hull.material.side = THREE.DoubleSide;
        root.add(hull);
        for (let i = -3; i <= 3; i++) {
          const jar = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), P.jade);
          jar.position.set(i * 0.85, 0.7, -1.6);
          root.add(jar);
        }
      } else {
        // 都江堰分水鱼嘴 + 二王庙青山
        const hill = buildMound(P, { w: 7.5, h: 3.1, d: 5.5, shape: 'mountain', seed: 'djy', trees: 8 });
        hill.position.set(3.6, 0, -3.2);
        root.add(hill);
        const temple = buildHall(P, { w: 2.2, colH: 0.8, d: 1.5, bays: 3, roofType: 'xieshan', roofH: 0.72 });
        temple.position.set(3.6, 2.6, -3.0);
        root.add(temple);
        const yuzui = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6.2, 5), P.stone);
        yuzui.rotation.z = Math.PI / 2;
        yuzui.scale.set(0.45, 1, 0.9);
        yuzui.position.set(-1.5, 0.25, -0.6);
        root.add(yuzui);
      }
      break;
    }
    case 'arch_jade_altar': {
      const t = buildTerrace(P, { w: 9.2, h: 1.75, d: 6.2, tiers: 3, rail: false, material: P.earth, shrink: 0.18 });
      t.position.set(0, 0, -1.6);
      root.add(t);
      // 良渚玉琮王
      const cong = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.4, 1.05), P.jade);
      cong.position.set(3.8, 1.2, -0.2);
      cong.rotation.y = Math.PI / 6;
      const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 2.46, 16), P.stoneDark);
      bore.position.copy(cong.position);
      root.add(cong, bore);
      break;
    }
    case 'arch_terracotta':
    case 'arch_bronze_pit': {
      // 考古探方基框
      const rimBox = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.35, 5.4), P.earth);
      rimBox.position.set(0, 0.175, -1.6);
      root.add(rimBox);
      if (arch === 'arch_terracotta') {
        // 秦始皇兵马俑军阵方队
        for (let row = 0; row < 3; row++) {
          for (let col = -4; col <= 4; col++) {
            if (col === 0) continue;
            const wStat = buildStatue(P, 'official', 0.85);
            wStat.position.set(col * 0.95, 0.35, -3.2 + row * 1.45);
            root.add(wStat);
          }
        }
      } else {
        // 后母戊青铜大方鼎
        const ding = new THREE.Group();
        const vessel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.35, 1.3), P.bronze);
        vessel.position.y = 1.45;
        ding.add(vessel);
        [[-0.75, -0.45], [-0.75, 0.45], [0.75, -0.45], [0.75, 0.45]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.9, 8), P.bronze);
          leg.position.set(lx, 0.45, lz);
          ding.add(leg);
        });
        [-0.75, 0.75].forEach((ex) => {
          const ear = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 6, 14), P.bronze);
          ear.position.set(ex, 2.28, 0);
          ding.add(ear);
        });
        ding.position.set(3.2, 0.35, -0.8);
        root.add(ding);
      }
      break;
    }
    case 'arch_sanxingdui': {
      // 青铜神树 + 巨型纵目青铜面具
      const treeG = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 4.6, 8), P.bronze);
      trunk.position.y = 2.3;
      treeG.add(trunk);
      [1.3, 2.5, 3.7].forEach((by, bi) => {
        for (let k = 0; k < 3; k++) {
          const ang = (k / 3) * Math.PI * 2 + bi * 0.7;
          const b = new THREE.Mesh(new THREE.TorusGeometry(0.85 - bi * 0.14, 0.045, 6, 16, Math.PI * 0.75), P.bronze);
          b.position.set(Math.cos(ang) * 0.55, by, Math.sin(ang) * 0.55);
          b.rotation.y = -ang;
          treeG.add(b);
          const bird = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), P.gold);
          bird.position.set(Math.cos(ang) * 1.1, by + 0.35, Math.sin(ang) * 1.1);
          treeG.add(bird);
        }
      });
      treeG.position.set(-3.8, 0, -1.2);
      root.add(treeG);

      // 纵目面具
      const maskG = new THREE.Group();
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.0), P.stone);
      ped.position.y = 0.7;
      const face = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.65, 0.45), P.bronze);
      face.position.y = 2.25;
      [-1, 1].forEach((sd) => {
        const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.82, 10), P.gold);
        eye.rotation.x = Math.PI / 2;
        eye.position.set(sd * 0.58, 2.38, 0.45);
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 4), P.bronze);
        ear.rotation.z = -sd * 1.1;
        ear.position.set(sd * 1.45, 2.35, -0.05);
        maskG.add(eye, ear);
      });
      maskG.add(ped, face);
      maskG.position.set(2.9, 0, -1.0);
      root.add(maskG);
      break;
    }
    case 'arch_desert_stupa': {
      // 大漠生土佛塔与丝路残垣
      const d1 = buildMound(P, { w: 10.5, h: 2.3, d: 6.5, shape: 'dome', seed: 'dune1', material: P.earth, trees: 0 });
      d1.position.set(-4.2, 0, -4.0);
      const d2 = buildMound(P, { w: 9.5, h: 2.0, d: 6.0, shape: 'dome', seed: 'dune2', material: P.earth, trees: 0 });
      d2.position.set(4.5, 0, -4.4);
      root.add(d1, d2);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.65, 2.8), P.earth);
      base.position.set(0.4, 0.82, -1.4);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), P.earth);
      dome.scale.y = 1.6;
      dome.position.set(0.4, 1.6, -1.4);
      root.add(base, dome);
      [-4.2, 4.0].forEach((x, i) => {
        const ruin = buildRock(P, 2.8, 1.6, 0.85, 'ds' + i, P.earth);
        ruin.position.set(x, 0, -1.0);
        root.add(ruin);
      });
      break;
    }
    case 'arch_mogao':
    case 'arch_grotto': {
      const cliffMat = arch === 'arch_mogao' ? P.earth : P.stone;
      const cliff = buildRock(P, 15.0, 7.2, 4.6, 'gr-cl', cliffMat);
      cliff.position.set(0, 0, -3.6);
      root.add(cliff);
      if (arch === 'arch_mogao') {
        // 莫高窟九层木构窟檐
        let y = 0;
        for (let i = 0; i < 5; i++) {
          const w = 2.8 - i * 0.25;
          const hMesh = buildHall(P, {
            w, colH: 0.72, d: 1.2, bays: 3, roofType: i === 4 ? 'cuanjian' : 'wudian', roofH: 0.48, roofMat: P.roofJade,
          });
          hMesh.position.set(-2.6, y, -0.6);
          root.add(hMesh);
          y += 0.96;
        }
      } else {
        // 云冈 / 龙门大佛龛与金光佛影
        const niche = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 4.2, 12), P.stoneDark);
        niche.position.set(-2.8, 2.1, -1.4);
        const halo = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.15, 24), P.track(new THREE.MeshBasicMaterial({
          color: 0xe8c474, transparent: true, opacity: 0.55, side: THREE.DoubleSide,
        })));
        halo.position.set(-2.8, 3.2, -0.5);
        const buddhaBody = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.5, 10), P.stoneLight);
        buddhaBody.position.set(-2.8, 1.45, -0.8);
        const buddhaHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), P.stoneLight);
        buddhaHead.position.set(-2.8, 3.05, -0.8);
        const bLight = new THREE.PointLight(0xf3c872, 1.8, 7);
        bLight.position.set(-2.8, 2.8, 0.8);
        root.add(niche, halo, buddhaBody, buddhaHead, bLight);
      }
      break;
    }
    default: {
      const t = buildTerrace(P, { w: 6.4, h: 0.9, d: 4.0, tiers: 1, rail: true });
      t.position.set(0, 0, -1.0);
      root.add(t);
      const h = buildHall(P, { w: 4.4, colH: 1.6, d: 2.5, bays: 5, plaqueText: banner });
      h.position.set(0, t.userData.topY, -1.0);
      root.add(h);
    }
  }

  return { root, animated };
}
