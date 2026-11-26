// 舆图视图：Three.js 九州青绿立体浮雕山水 + 流动水系 + 智能聚合印记 + 双域筛选 + 百贤古迹检索
import { ENTITIES, ONLY_FIGURES, ONLY_SITES, ERAS, FIGURE_ROLES, SITE_ROLES, ROLE_META } from './data.js';
import { project } from './core/spatial.js';
import { svgEl, html, esc, api } from './util.js';
import { renderPortraitHtml } from './core/portraits.js';
import { isSoundEnabled, toggleSound, playChime, playZither } from './core/sound.js';
import { createMap3D, geoToXZ } from './renderers/map-3d.js';

// 历史水系（黄河、长江、淮河、珠江）
const RIVERS = {
  黄河: [[96.0, 35.0], [98.2, 34.9], [100.5, 34.6], [101.6, 35.9], [103.4, 36.1], [104.8, 37.4], [105.9, 37.5], [106.5, 38.9], [107.0, 40.3], [108.5, 40.8], [110.0, 40.6], [111.3, 40.2], [111.0, 39.0], [110.6, 37.5], [110.4, 35.5], [110.3, 34.6], [111.3, 34.8], [112.5, 34.9], [113.6, 34.9], [114.6, 35.0], [115.6, 35.7], [116.5, 36.3], [117.5, 37.0], [118.6, 37.6], [119.2, 37.8]],
  长江: [[91.0, 33.5], [94.0, 33.4], [97.0, 33.0], [98.6, 31.0], [99.2, 28.5], [100.0, 26.8], [100.5, 26.0], [101.8, 26.6], [103.0, 26.2], [104.6, 28.8], [105.4, 28.8], [106.6, 29.6], [108.0, 30.5], [109.5, 31.0], [110.8, 30.8], [111.4, 30.4], [112.2, 30.1], [113.0, 29.5], [114.3, 30.6], [115.5, 29.9], [116.6, 29.8], [117.4, 30.6], [118.4, 31.4], [118.8, 32.1], [119.9, 32.2], [121.0, 31.8], [121.9, 31.4]],
  淮河: [[113.4, 32.5], [114.8, 32.4], [116.2, 32.6], [117.5, 33.0], [118.8, 33.3], [119.6, 33.6]],
  珠江: [[106.5, 24.5], [108.4, 23.7], [110.2, 23.4], [111.8, 23.2], [113.2, 22.9], [113.8, 22.2]],
};

const CANALS = {
  京杭运河: [[116.4, 39.9], [117.1, 39.1], [116.8, 37.2], [116.1, 35.4], [117.3, 34.3], [119.4, 32.4], [120.6, 31.3], [120.2, 30.2]],
};

// 著名大湖（洞庭湖、鄱阳湖、太湖、青海湖）
const LAKES = {
  洞庭湖: [[112.4, 29.4], [112.8, 29.6], [113.1, 29.3], [112.9, 28.9], [112.5, 29.0]],
  鄱阳湖: [[116.0, 29.4], [116.4, 29.6], [116.6, 29.1], [116.3, 28.7], [115.9, 29.0]],
  太湖:   [[119.9, 31.3], [120.4, 31.4], [120.6, 31.1], [120.3, 30.9], [119.9, 31.0]],
  青海湖: [[99.6, 36.8], [100.2, 37.0], [100.8, 36.9], [100.5, 36.5], [99.8, 36.6]],
};

// 古九州人文地理印记
const REGIONS = [
  { t: '关 中', at: [108.6, 34.4], size: 15 },
  { t: '中 原', at: [113.6, 34.5], size: 15 },
  { t: '齐 鲁', at: [118.0, 36.4], size: 15 },
  { t: '江 南', at: [119.7, 30.8], size: 15 },
  { t: '巴 蜀', at: [104.2, 30.5], size: 15 },
  { t: '荆 襄', at: [112.2, 31.3], size: 14 },
  { t: '幽 燕', at: [116.8, 40.2], size: 14 },
  { t: '塞 北', at: [111.5, 41.6], size: 14 },
  { t: '岭 南', at: [113.2, 23.4], size: 14 },
  { t: '西 域', at: [86.5, 41.8], size: 15 },
  { t: '吐 蕃', at: [89.2, 31.8], size: 14 },
];

const LABELS = [
  { t: '黄 河', at: [108.6, 41.5], cls: 'map-river-label', size: 12 },
  { t: '长 江', at: [111.6, 29.6], cls: 'map-river-label', size: 12 },
  { t: '淮 河', at: [117.2, 33.3], cls: 'map-river-label', size: 11 },
  { t: '珠 江', at: [111.5, 23.6], cls: 'map-river-label', size: 11 },
  { t: '大运河', at: [118.8, 33.8], cls: 'map-canal-label', size: 11 },
  { t: '东 海', at: [124.5, 28.5], cls: 'map-sea-label', size: 15 },
  { t: '黄 海', at: [123.0, 35.5], cls: 'map-sea-label', size: 15 },
  { t: '南 海', at: [114.5, 18.6], cls: 'map-sea-label', size: 15 },
  { t: '渤 海', at: [120.2, 38.6], cls: 'map-sea-label', size: 14 },
];

let geoJsonCache = null;
async function loadGeoJson() {
  if (geoJsonCache) return geoJsonCache;
  let r = await fetch('./data/china.json');
  if (!r.ok) r = await fetch('/data/china.json');
  geoJsonCache = await r.json();
  return geoJsonCache;
}

// 视图状态在页面间保留，返回舆图时不重置
let saved3D = null;
let savedEra = '全部';
let savedRole = '全部';
let savedKind = 'all';
let savedHideDim = false;

export function renderMap(root) {
  const view = html(`
    <section class="view map-view">
      <div class="map-stage">
        <svg class="map-svg"></svg>
      </div>
      <div class="map-frame-border" aria-hidden="true"></div>
      <div class="map-loading" role="status" aria-live="polite">
        <div class="ml-ink"></div>
        <div class="ml-text">青 绿 展 卷 中</div>
      </div>
      <div class="brand">
        <div class="brand-title">怀古</div>
        <div class="brand-col">
          <span class="seal">千载</span>
          <span class="brand-sub">一图寻故人</span>
        </div>
      </div>
      <div class="map-top-right">
        <div class="map-hint">
          <b class="visible-count">${ENTITIES.length}</b> 处人文坐标 · ${ONLY_FIGURES.length} 先贤 / ${ONLY_SITES.length} 古迹<br/>
          ● 先贤陵寝 · ◆ 名胜古迹 · 拖拽漫游 · 右键环视 · 滚轮缩放
        </div>
        <div class="top-right-btns">
          <div class="kind-switch" role="group" aria-label="舆图图层切换">
            <button type="button" data-kind="all">全部</button>
            <button type="button" data-kind="figure">● 先贤陵墓</button>
            <button type="button" data-kind="site">◆ 名胜古迹</button>
          </div>
          <button class="dim-toggle" type="button" hidden aria-pressed="false" title="筛选时隐去或淡显未选中的印记">隐去未选</button>
          <button class="roster-trigger" type="button" title="打开百贤与古迹名录检索（快捷键 /）">
            <span class="rt-seal">录</span>
            <span>名录检索</span>
          </button>
        </div>
      </div>
      <button class="filter-fab" type="button" aria-expanded="false">
        <span class="ff-icon" aria-hidden="true">筛</span><span class="ff-text">筛选</span><em class="ff-badge" hidden></em>
      </button>
      <div class="sheet-backdrop" hidden></div>
      <div class="filter-dock" id="map-filter-dock">
        <div class="sheet-head">
          <b>筛选印记</b>
          <button type="button" class="sheet-reset">重置</button>
          <button type="button" class="sheet-done">完成</button>
        </div>
        <div class="sheet-label">身份 · 类别</div>
        <nav class="role-bar" aria-label="人物身份与古迹类别筛选"></nav>
        <div class="sheet-label">朝代</div>
        <nav class="era-bar" aria-label="历史朝代筛选"></nav>
      </div>
      <div class="map-tools">
        <button class="icon-btn view-mode-btn" type="button" data-z="tilt" title="切换立体山水 / 平展舆图" aria-label="切换立体山水或平展舆图" aria-pressed="true"><span class="vm-char">山</span></button>
        <button class="icon-btn sound-toggle" type="button" title="金石声律切换" aria-label="金石声律" aria-pressed="${isSoundEnabled()}"><span class="sound-icon" aria-hidden="true">${isSoundEnabled() ? '🎵' : '🔇'}</span></button>
        <button class="icon-btn" type="button" data-z="in" title="放大" aria-label="放大舆图">＋</button>
        <button class="icon-btn" type="button" data-z="out" title="缩小" aria-label="缩小舆图">－</button>
        <button class="icon-btn" type="button" data-z="reset" title="复位" aria-label="复位舆图视野">◎</button>
      </div>
      <aside class="roster-drawer" aria-hidden="true">
        <div class="rd-head">
          <div>
            <h3>神州怀古录</h3>
            <p>${ONLY_FIGURES.length} 位历代先贤 · ${ONLY_SITES.length} 处名胜古迹</p>
          </div>
          <button class="rd-close" type="button" aria-label="关闭名录">×</button>
        </div>
        <div class="rd-search-wrap">
          <input type="search" class="rd-search" placeholder="搜姓名、古战场、宫殿、考古遗址、朝代、地域……" />
        </div>
        <div class="rd-list"></div>
      </aside>
    </section>`);
  root.appendChild(view);

  const stage = view.querySelector('.map-stage');
  const svg = view.querySelector('.map-svg');
  const overlay = svgEl('g', { class: 'map-geo-overlay' }, svg);
  const clusterLayer = svgEl('g', { class: 'cluster-layer' }, svg);
  const markerLayer = svgEl('g', { class: 'marker-layer' }, svg);
  const focusLayer = svgEl('g', { style: 'pointer-events:none' }, svg);

  let map3d = null;
  let pop = null;
  let destroyed = false;
  let layoutDirty = true;
  let lastZoomRatio = 1;
  const W = () => svg.clientWidth || window.innerWidth;
  const H = () => svg.clientHeight || window.innerHeight;

  // 屏幕注记层：古九州水印、江河海洋注记
  const regionEls = REGIONS.map((r) => {
    const t = svgEl('text', { class: 'map-region-label', 'font-size': r.size, 'text-anchor': 'middle' }, overlay);
    t.textContent = r.t;
    return t;
  });

  const labelEls = LABELS.map((l) => {
    const t = svgEl('text', { class: l.cls, 'font-size': l.size, 'text-anchor': 'middle' }, overlay);
    t.textContent = l.t;
    return t;
  });

  // 悬停高亮浮动层
  const focusGroup = svgEl('g', { opacity: 0 }, focusLayer);
  const focusRing = svgEl('circle', { r: 12, fill: 'none', stroke: '#a8322d', 'stroke-width': 2.2 }, focusGroup);
  const focusName = svgEl('text', { class: 'm-label focus-name', x: 15, y: 5, 'font-size': 16.5, 'font-weight': 'bold' }, focusGroup);
  const focusSub = svgEl('text', { class: 'm-sub focus-sub', x: 46, y: 4, 'font-size': 11 }, focusGroup);

  const markers = ENTITIES.map((f, i) => {
    const roleColor = ROLE_META[f.role]?.color || '#a8322d';
    const isSite = f.kind === 'site';
    const g = svgEl('g', {
      class: `marker ${isSite ? 'is-site' : 'is-figure'}`, tabindex: -1, role: 'button',
      'aria-label': `${f.name} · ${isSite ? f.role : f.dynasty} · ${f.place}`,
    }, markerLayer);

    svgEl('circle', { class: 'm-hit', r: 14, fill: 'transparent' }, g);
    svgEl('circle', { class: 'm-ripple', r: 7.5, style: `stroke:${roleColor}; animation-delay:${(i % 7) * 0.45}s` }, g);

    const dot = isSite
      ? svgEl('rect', { class: 'm-dot m-diamond', x: -4.5, y: -4.5, width: 9, height: 9, rx: 1.3, transform: 'rotate(45)', style: `fill:${roleColor}` }, g)
      : svgEl('circle', { class: 'm-dot', r: 4.8, style: `fill:${roleColor}` }, g);

    const label = svgEl('text', { class: 'm-label', x: 10, y: 4.5, 'font-size': 14.5 }, g);
    label.textContent = f.name;
    const sub = svgEl('text', { class: 'm-sub', x: 10 + f.name.length * 14.5 + 4, y: 3.5, 'font-size': 10 }, g);
    sub.textContent = isSite ? f.role.replace('遗址', '') : f.dynasty.split(/[·（(]/)[0];

    const mObj = { idx: i, f, g, dot, label, sub, isSite, roleColor, sx: -999, sy: -999, hovered: false };

    g.addEventListener('pointerenter', () => {
      if (g.classList.contains('dim')) return;
      mObj.hovered = true;
      layoutDirty = true;
    });
    g.addEventListener('pointerleave', () => {
      mObj.hovered = false;
      layoutDirty = true;
    });
    g.addEventListener('click', (e) => {
      if (moved) return;
      e.stopPropagation();
      openPop(f, g);
    });
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPop(f, g); }
    });
    return mObj;
  });

  // 聚合印记：同屏过密的标记合并为古铜朱印数字圆，点击 3D 飞近展开
  const clusterPool = [];
  function clusterEl(i) {
    if (clusterPool[i]) return clusterPool[i];
    const g = svgEl('g', { class: 'cluster', tabindex: 0, role: 'button' }, clusterLayer);
    svgEl('circle', { class: 'c-halo', r: 17.5 }, g);
    svgEl('circle', { class: 'c-body', r: 12.5 }, g);
    const t = svgEl('text', { class: 'c-num', 'text-anchor': 'middle', y: 4.5 }, g);
    const title = svgEl('title', {}, g);
    const go = (e) => { e.stopPropagation(); if (!moved && g._members) zoomToMembers(g._members); };
    g.addEventListener('click', go);
    g.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), go(e)));
    g.addEventListener('pointerdown', (e) => e.stopPropagation());
    clusterPool[i] = { g, t, title };
    return clusterPool[i];
  }

  function zoomToMembers(members) {
    if (!map3d || !members.length) return;
    closePop();
    let cx = 0, cz = 0;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const m of members) {
      const p = map3d.entityPositions[m.idx];
      cx += p.x; cz += p.z;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    cx /= members.length;
    cz /= members.length;
    const span = Math.max(maxX - minX, maxZ - minZ, 0.35);
    const curDist = map3d.getState().dist;
    const nextDist = Math.max(2.6, Math.min(curDist * 0.56, span * 3.8 + 1.8));
    map3d.animateTo({ tx: cx, tz: cz, dist: nextDist }, 640);
  }

  // 每帧同步 3D 坐标到屏幕注记层 + 轻量避让聚合
  let frameSkip = 0;
  function syncOverlay(zoomRatio) {
    if (!map3d) return;
    lastZoomRatio = zoomRatio;
    const vw = W(), vh = H();

    // 古九州区域水印（宏观凸显，深入淡出）
    const regionOpacity = Math.max(0.12, Math.min(0.56, 0.68 - (zoomRatio - 1) * 0.18));
    for (let i = 0; i < REGIONS.length; i++) {
      const [sx, sy] = map3d.projectGeo(REGIONS[i].at[0], REGIONS[i].at[1], 0.14);
      regionEls[i].setAttribute('x', sx.toFixed(1));
      regionEls[i].setAttribute('y', sy.toFixed(1));
      regionEls[i].style.opacity = regionOpacity;
    }
    for (let i = 0; i < LABELS.length; i++) {
      const [sx, sy] = map3d.projectGeo(LABELS[i].at[0], LABELS[i].at[1], 0.06);
      labelEls[i].setAttribute('x', sx.toFixed(1));
      labelEls[i].setAttribute('y', sy.toFixed(1));
    }

    const dotR = Math.max(4.0, Math.min(6.4, 4.0 + (zoomRatio - 1) * 0.65));
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      const pos = map3d.entityPositions[i];
      const [sx, sy, sz] = map3d.projectWorld(pos);
      m.sx = sx; m.sy = sy;
      const inFront = sz < 1 && sx > -80 && sx < vw + 80 && sy > -80 && sy < vh + 80;
      if (!inFront) {
        m.g.style.visibility = 'hidden';
        continue;
      }
      m.g.style.visibility = '';
      if (m.isSite) {
        const s = dotR * 1.75;
        m.dot.setAttribute('x', (-s / 2).toFixed(1));
        m.dot.setAttribute('y', (-s / 2).toFixed(1));
        m.dot.setAttribute('width', s.toFixed(1));
        m.dot.setAttribute('height', s.toFixed(1));
      } else {
        m.dot.setAttribute('r', dotR.toFixed(1));
      }
      m.g.setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
    }

    // 悬停/激活的焦点 3D 光柱与屏幕铭牌
    const focused = markers.find((m) => m.hovered && !m.g.classList.contains('dim'))
      || markers.find((m) => m.g.classList.contains('active') && !m.g.classList.contains('dim'));

    if (focused) {
      map3d.setFocusEntity(focused.idx, focused.roleColor);
      focusGroup.setAttribute('opacity', '1');
      focusGroup.setAttribute('transform', `translate(${focused.sx.toFixed(1)} ${focused.sy.toFixed(1)})`);
      focusRing.setAttribute('stroke', focused.roleColor);
      focusName.textContent = focused.f.name;
      focusSub.setAttribute('x', 15 + focused.f.name.length * 16.5 + 5);
      focusSub.textContent = focused.isSite ? focused.f.role : focused.f.dynasty.split(/[·（(]/)[0];
    } else {
      map3d.setFocusEntity(-1);
      focusGroup.setAttribute('opacity', '0');
    }

    // 聚合与标签避让每 2 帧或脏标记时刷新一次，保持丝滑 60fps
    frameSkip++;
    if (layoutDirty || frameSkip >= 2) {
      frameSkip = 0;
      layoutDirty = false;

      const padX = zoomRatio < 1.5 ? 24 : zoomRatio < 2.6 ? 12 : 4;
      const padY = zoomRatio < 1.5 ? 11 : zoomRatio < 2.6 ? 6 : 2;
      const boxes = [];
      const CLUSTER_R = 24;
      const clusters = [];
      const clustered = new Set();

      if (zoomRatio < 4.5) {
        const cand = markers.filter((m) => !m.g.classList.contains('dim') && !m.hovered && !m.g.classList.contains('active') && m.sx > -30 && m.sx < vw + 30 && m.sy > -30 && m.sy < vh + 30);
        for (const m of cand) {
          if (clustered.has(m)) continue;
          const members = cand.filter((o) => !clustered.has(o) && Math.abs(o.sx - m.sx) < CLUSTER_R && Math.abs(o.sy - m.sy) < CLUSTER_R && Math.hypot(o.sx - m.sx, o.sy - m.sy) < CLUSTER_R);
          if (members.length >= 3) {
            members.forEach((o) => clustered.add(o));
            clusters.push(members);
          }
        }
      }
      const centroid = (ms) => [ms.reduce((a, m) => a + m.sx, 0) / ms.length, ms.reduce((a, m) => a + m.sy, 0) / ms.length];
      for (let merged = true; merged;) {
        merged = false;
        outer: for (let i = 0; i < clusters.length; i++) {
          for (let j = i + 1; j < clusters.length; j++) {
            const [ax, ay] = centroid(clusters[i]), [bx, by] = centroid(clusters[j]);
            if (Math.hypot(ax - bx, ay - by) < 32) {
              clusters[i] = clusters[i].concat(clusters[j]);
              clusters.splice(j, 1);
              merged = true;
              break outer;
            }
          }
        }
      }
      markers.forEach((m) => m.g.classList.toggle('clustered', clustered.has(m)));
      clusters.forEach((members, i) => {
        const c = clusterEl(i);
        const [cx, cy] = centroid(members);
        c.g._members = members;
        c.g.style.display = '';
        c.g.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)})`);
        c.t.textContent = members.length;
        const names = members.slice(0, 6).map((m) => m.f.name).join('、');
        c.title.textContent = `${names}${members.length > 6 ? ' 等' : ''} ${members.length} 处 · 点击展开`;
        c.g.setAttribute('aria-label', c.title.textContent);
        boxes.push([cx - 19, cy - 19, cx + 19, cy + 19]);
      });
      for (let i = clusters.length; i < clusterPool.length; i++) {
        clusterPool[i].g.style.display = 'none';
        clusterPool[i].g._members = null;
      }

      const order = [...markers].sort((a, b) => {
        const aPri = (a.hovered || a.g.classList.contains('active')) ? 2 : a.g.classList.contains('dim') ? 0 : 1;
        const bPri = (b.hovered || b.g.classList.contains('active')) ? 2 : b.g.classList.contains('dim') ? 0 : 1;
        return bPri - aPri;
      });

      for (const m of order) {
        const isDim = m.g.classList.contains('dim');
        const isFocus = m.hovered || m.g.classList.contains('active');
        if ((isDim && !isFocus) || clustered.has(m) || m.sx < -40 || m.sx > vw + 40 || m.sy < -40 || m.sy > vh + 40) {
          m.label.style.opacity = 0;
          m.sub.style.opacity = 0;
          continue;
        }
        const w = m.f.name.length * 14.5 + 32;
        const box = [m.sx + 7 - padX, m.sy - 10 - padY, m.sx + 7 + w + padX, m.sy + 8 + padY];
        const hit = boxes.some((b) => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]));
        const show = isFocus || !hit;
        m.label.style.opacity = show ? 1 : 0;
        m.sub.style.opacity = show && (isFocus || zoomRatio > 1.35) ? 0.85 : 0;
        if (show) boxes.push(box);
      }

      for (const m of markers) {
        const reachable = m.sx > 0 && m.sx < vw && m.sy > 0 && m.sy < vh && !clustered.has(m) && !m.g.classList.contains('dim');
        const ti = reachable ? '0' : '-1';
        if (m.g.getAttribute('tabindex') !== ti) m.g.setAttribute('tabindex', ti);
      }
    }

    if (pop && pop._m) placePop(pop._m);
  }

  // 加载中国地理轮廓并初始化 3D 浮雕地图
  const loadingEl = view.querySelector('.map-loading');
  const finishLoading = () => {
    view.classList.add('map-ready');
    loadingEl.classList.add('done');
    setTimeout(() => loadingEl.remove(), 750);
  };

  const viewModeBtn = view.querySelector('.view-mode-btn');
  const syncModeBtn = (is3D) => {
    viewModeBtn.setAttribute('aria-pressed', String(is3D));
    viewModeBtn.querySelector('.vm-char').textContent = is3D ? '山' : '卷';
    viewModeBtn.title = is3D ? '当前：立体山水（点击切换平展舆图）' : '当前：平展舆图（点击切换立体山水）';
  };

  loadGeoJson().then((geoJson) => {
    if (destroyed) return;
    map3d = createMap3D(stage, {
      geoJson,
      rivers: RIVERS,
      canals: CANALS,
      lakes: LAKES,
      entities: ENTITIES,
      roleMeta: ROLE_META,
      onFrame: ({ zoomRatio }) => syncOverlay(zoomRatio),
    });
    if (saved3D) {
      map3d.setState(saved3D);
      syncModeBtn(map3d.isMode3D());
    }
    syncPinsWithFilters();
    layoutDirty = true;
    finishLoading();
  }).catch((err) => {
    console.error('[map3d] init failed:', err);
    loadingEl.querySelector('.ml-text').textContent = '舆图展卷失败 · 请刷新重试';
    view.classList.add('map-ready');
  });

  const rightInset = () => {
    const d = view.querySelector('.roster-drawer');
    return d && d.classList.contains('open') && window.innerWidth > 760 ? d.offsetWidth : 0;
  };

  function flyToFigure(f) {
    const m = markers.find((item) => item.f.id === f.id);
    if (!m || !map3d) return;
    const [wx, wz] = geoToXZ(f.lon, f.lat);
    // 抽屉开启时略向西偏移目标点，避免被右侧抽屉遮挡
    const insetShift = rightInset() > 0 ? 0.55 : 0;
    map3d.animateTo({ tx: wx + insetShift, tz: wz, dist: 3.4 }, 720, () => {
      openPop(f, m.g);
    });
  }

  // ============ 交互控制：左键拖拽平移、右键/Shift 环视俯仰、滚轮缩放、双指缩放 ============
  svg.addEventListener('contextmenu', (e) => e.preventDefault());
  svg.addEventListener('wheel', (e) => {
    if (!map3d) return;
    e.preventDefault();
    const factor = Math.exp(-e.deltaY * 0.0014);
    map3d.zoomBy(factor, e.clientX, e.clientY);
  }, { passive: false });

  const pointers = new Map();
  let moved = false;
  let drag = null;
  let pinch = null;

  svg.addEventListener('pointerdown', (e) => {
    if (!map3d) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = false;
    map3d.setInteracting(true);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: map3d.getState().dist };
      drag = null;
      return;
    }
    const isOrbit = e.button === 2 || e.shiftKey;
    const st = map3d.getState();
    const gStart = isOrbit ? null : map3d.screenToGround(e.clientX, e.clientY);
    drag = {
      id: e.pointerId,
      isOrbit,
      x: e.clientX,
      y: e.clientY,
      gStart,
      st,
    };
  });

  function onMove(e) {
    if (map3d && !drag && pointers.size === 0) {
      const r = svg.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        map3d.setPointerNdc(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
      }
    }
    if (!map3d || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.d > 4) {
        map3d.setTarget({ dist: pinch.dist * (pinch.d / Math.max(10, d)) });
      }
      moved = true;
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) > 5) {
      moved = true;
      svg.classList.add('dragging');
    }
    if (!moved) return;

    if (drag.isOrbit) {
      map3d.setTarget({
        yaw: drag.st.yaw - dx * 0.0045,
        pitch: drag.st.pitch + dy * 0.0042,
      });
    } else if (drag.gStart) {
      const gNow = map3d.screenToGround(e.clientX, e.clientY);
      if (gNow) {
        // 复用起始状态叠加屏幕映射的世界偏移，保证跟手不飘移
        const cur = map3d.getState();
        const scale = cur.dist * 0.00145;
        const cosY = Math.cos(cur.yaw), sinY = Math.sin(cur.yaw);
        const wx = (-dx * cosY - dy * sinY) * scale;
        const wz = (dx * sinY - dy * cosY) * scale / Math.max(0.55, Math.sin(cur.pitch));
        map3d.setTarget({ tx: drag.st.tx + wx, tz: drag.st.tz + wz });
      }
    }
  }

  function onUp(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (drag && e.pointerId === drag.id) drag = null;
    if (pointers.size === 0 && map3d) map3d.setInteracting(false);
    svg.classList.remove('dragging');
    setTimeout(() => (moved = false), 0);
  }
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  svg.addEventListener('dblclick', (e) => {
    if (!map3d) return;
    map3d.zoomBy(1.75, e.clientX, e.clientY);
  });
  svg.addEventListener('click', () => !moved && closePop());

  // 工具栏：立体/平展、声律、缩放、复位
  const soundBtn = view.querySelector('.sound-toggle');
  if (soundBtn) {
    soundBtn.onclick = () => {
      const on = toggleSound();
      soundBtn.querySelector('.sound-icon').textContent = on ? '🎵' : '🔇';
      soundBtn.title = on ? '金石声律已开' : '金石声律已静音';
      soundBtn.setAttribute('aria-pressed', String(on));
    };
  }

  view.querySelector('.map-tools').addEventListener('click', (e) => {
    if (!map3d) return;
    const z = e.target.closest('button')?.dataset.z;
    if (z === 'in') map3d.zoomBy(1.45);
    if (z === 'out') map3d.zoomBy(1 / 1.45);
    if (z === 'reset') map3d.resetView(true);
    if (z === 'tilt') syncModeBtn(map3d.toggleMode3D());
  });

  // 顶部图层切换与筛选
  const kindSwitch = view.querySelector('.kind-switch');
  const eraBar = view.querySelector('.era-bar');
  const roleBar = view.querySelector('.role-bar');
  const visibleCountEl = view.querySelector('.visible-count');
  const dimToggle = view.querySelector('.dim-toggle');
  const syncDimToggle = () => {
    dimToggle.setAttribute('aria-pressed', String(savedHideDim));
    dimToggle.textContent = savedHideDim ? '淡显未选' : '隐去未选';
  };
  syncDimToggle();
  dimToggle.onclick = () => {
    savedHideDim = !savedHideDim;
    syncDimToggle();
    view.classList.toggle('hide-dim', savedHideDim);
    syncPinsWithFilters();
  };

  kindSwitch.querySelectorAll('button').forEach((btn) => {
    btn.onclick = () => {
      savedKind = btn.dataset.kind;
      if (savedKind === 'figure' && SITE_ROLES.includes(savedRole)) savedRole = '全部';
      if (savedKind === 'site' && FIGURE_ROLES.includes(savedRole)) savedRole = '全部';
      rebuildRoleBar();
      applyFilters();
    };
  });

  ['全部', ...ERAS].forEach((era) => {
    const b = html(`<button type="button" data-era="${era}">${era}</button>`);
    b.onclick = () => { savedEra = era; applyFilters(); };
    eraBar.appendChild(b);
  });

  function rebuildRoleBar() {
    roleBar.innerHTML = '';
    const activeRoles = savedKind === 'figure'
      ? ['全部', ...FIGURE_ROLES]
      : savedKind === 'site'
        ? ['全部', ...SITE_ROLES]
        : ['全部', ...FIGURE_ROLES, '|', ...SITE_ROLES];

    activeRoles.forEach((role) => {
      if (role === '|') {
        roleBar.appendChild(html(`<span class="role-sep"></span>`));
        return;
      }
      const isSiteRole = SITE_ROLES.includes(role);
      const dot = role === '全部'
        ? ''
        : `<i class="role-dot ${isSiteRole ? 'is-diamond' : ''}" style="background:${ROLE_META[role]?.color || '#a8322d'}"></i>`;
      const b = html(`<button type="button" data-role="${role}">${dot}${role}</button>`);
      b.onclick = () => { savedRole = role; applyFilters(); };
      roleBar.appendChild(b);
    });
  }

  function syncPinsWithFilters() {
    if (!map3d) return;
    const filtering = savedKind !== 'all' || savedEra !== '全部' || savedRole !== '全部';
    const vis = new Uint8Array(markers.length);
    const dim = new Uint8Array(markers.length);
    for (let i = 0; i < markers.length; i++) {
      const isDim = markers[i].g.classList.contains('dim');
      dim[i] = isDim ? 1 : 0;
      vis[i] = (isDim && filtering && savedHideDim) ? 0 : 1;
    }
    map3d.updatePins(vis, dim);
  }

  function applyFilters() {
    kindSwitch.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.kind === savedKind));
    requestAnimationFrame(updateFades);
    [...eraBar.children].forEach((b) => b.classList.toggle('on', b.dataset.era === savedEra));
    roleBar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.role === savedRole));

    let shown = 0;
    markers.forEach((m) => {
      const matchKind = savedKind === 'all' || m.f.kind === savedKind;
      const matchEra = savedEra === '全部' || m.f.era === savedEra;
      const matchRole = savedRole === '全部' || m.f.role === savedRole;
      const ok = matchKind && matchEra && matchRole;
      if (ok) shown++;
      m.g.classList.toggle('dim', !ok);
    });
    visibleCountEl.textContent = shown;
    const filtering = savedKind !== 'all' || savedEra !== '全部' || savedRole !== '全部';
    dimToggle.hidden = !filtering;
    const nActive = (savedEra !== '全部') + (savedRole !== '全部');
    fabBadge.hidden = !nActive;
    fabBadge.textContent = nActive ? `${shown}` : '';
    fab.classList.toggle('on', !!nActive);
    view.classList.toggle('hide-dim', filtering && savedHideDim);
    view.classList.toggle('few-shown', filtering && shown <= 30);
    closePop();
    syncPinsWithFilters();
    layoutDirty = true;
    if (drawer.classList.contains('open')) renderRosterList();
  }

  // 名录抽屉与全文检索
  const drawer = view.querySelector('.roster-drawer');
  const searchInput = view.querySelector('.rd-search');
  const listEl = view.querySelector('.rd-list');
  const rosterTrigger = view.querySelector('.roster-trigger');

  const openDrawer = () => {
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    renderRosterList();
    setTimeout(() => searchInput.focus({ preventScroll: true }), 60);
  };
  const closeDrawer = () => {
    if (!drawer.classList.contains('open')) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    if (drawer.contains(document.activeElement)) rosterTrigger.focus();
  };
  rosterTrigger.onclick = () => (drawer.classList.contains('open') ? closeDrawer() : openDrawer());
  view.querySelector('.rd-close').onclick = closeDrawer;
  searchInput.addEventListener('input', () => { kbIndex = -1; renderRosterList(); });

  let kbIndex = -1;
  const setKb = (i) => {
    const items = [...listEl.querySelectorAll('.rd-item')];
    if (!items.length) return;
    kbIndex = Math.max(0, Math.min(items.length - 1, i));
    items.forEach((b, j) => b.classList.toggle('kb', j === kbIndex));
    items[kbIndex].scrollIntoView({ block: 'nearest' });
  };
  drawer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setKb(kbIndex + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setKb(kbIndex - 1); }
    else if (e.key === 'Enter' && e.target === searchInput) {
      e.preventDefault();
      const items = listEl.querySelectorAll('.rd-item');
      (items[kbIndex >= 0 ? kbIndex : 0])?.click();
    } else if (e.key === 'Escape') { e.stopPropagation(); closeDrawer(); }
  });

  const onGlobalKey = (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !document.querySelector('.modal-backdrop')) {
      e.preventDefault();
      openDrawer();
    } else if (e.key === 'Escape' && !typing) {
      if (view.classList.contains('sheet-open')) setSheet(false);
      else if (pop) closePop();
    }
  };
  document.addEventListener('keydown', onGlobalKey);

  // 手机端底部筛选面板
  const fab = view.querySelector('.filter-fab');
  const fabBadge = view.querySelector('.ff-badge');
  const sheetBackdrop = view.querySelector('.sheet-backdrop');
  function setSheet(open) {
    view.classList.toggle('sheet-open', open);
    sheetBackdrop.hidden = !open;
    fab.setAttribute('aria-expanded', String(open));
    if (open) { closePop(); requestAnimationFrame(updateFades); }
  }
  fab.onclick = () => setSheet(!view.classList.contains('sheet-open'));
  sheetBackdrop.onclick = () => setSheet(false);
  view.querySelector('.sheet-done').onclick = () => setSheet(false);
  view.querySelector('.sheet-reset').onclick = () => {
    savedEra = '全部'; savedRole = '全部';
    applyFilters();
  };

  function renderRosterList() {
    const q = searchInput.value.trim().toLowerCase();
    const filtered = ENTITIES.filter((f) => {
      const matchKind = savedKind === 'all' || f.kind === savedKind;
      const matchEra = savedEra === '全部' || f.era === savedEra;
      const matchRole = savedRole === '全部' || f.role === savedRole;
      if (!matchKind || !matchEra || !matchRole) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        (f.zi && f.zi.toLowerCase().includes(q)) ||
        (f.dynasty && f.dynasty.toLowerCase().includes(q)) ||
        (f.role && f.role.toLowerCase().includes(q)) ||
        (f.title && f.title.toLowerCase().includes(q)) ||
        (f.place && f.place.toLowerCase().includes(q))
      );
    });

    if (!filtered.length) {
      kbIndex = -1;
      listEl.innerHTML = `<div class="rd-empty">未寻得匹配的先贤或古迹，可尝试调整筛选条件。</div>`;
      return;
    }

    const groups = ERAS.map((era) => ({
      era,
      items: filtered.filter((f) => f.era === era),
    })).filter((g) => g.items.length > 0);

    listEl.innerHTML = groups.map((g) => `
      <div class="rd-group">
        <div class="rd-group-title"><span>${esc(g.era)}</span><em>${g.items.length} 处</em></div>
        <div class="rd-items">
          ${g.items.map((f) => `
            <button type="button" class="rd-item" data-fid="${esc(f.id)}">
              ${renderPortraitHtml(f, 'sm')}
              <div class="rd-info">
                <div class="rd-name">${esc(f.name)} <small>${esc(f.dynasty)} · ${esc(f.title || f.role)}</small></div>
                <div class="rd-place">${esc(f.place)}</div>
              </div>
            </button>
          `).join('')}
        </div>
      </div>
    `).join('');

    listEl.querySelectorAll('.rd-item').forEach((btn) => {
      btn.onclick = () => {
        const fig = ENTITIES.find((f) => f.id === btn.dataset.fid);
        if (!fig) return;
        playZither('jiao');
        if (window.innerWidth <= 760) closeDrawer();
        flyToFigure(fig);
      };
    });
  }

  // 筛选栏横滑渐隐遮罩
  const updateFade = (bar) => {
    const max = bar.scrollWidth - bar.clientWidth;
    bar.classList.toggle('fade-l', max > 2 && bar.scrollLeft > 2);
    bar.classList.toggle('fade-r', max > 2 && bar.scrollLeft < max - 2);
  };
  const updateFades = () => { updateFade(roleBar); updateFade(eraBar); };
  [roleBar, eraBar].forEach((bar) => {
    bar.addEventListener('scroll', () => updateFade(bar), { passive: true });
    bar.addEventListener('wheel', (e) => {
      if (bar.scrollWidth <= bar.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      bar.scrollLeft += e.deltaY;
    }, { passive: false });
  });
  const barRo = new ResizeObserver(updateFades);
  barRo.observe(roleBar);
  barRo.observe(eraBar);

  rebuildRoleBar();
  applyFilters();

  // 人物画像 / 古迹胜迹浮卡
  function openPop(f, g) {
    closePop();
    playChime(f.kind === 'site' ? 440 : 523.25);
    markers.forEach((m) => m.g.classList.toggle('active', m.g === g));
    layoutDirty = true;
    const roleColor = ROLE_META[f.role]?.color || '#a8322d';
    const isSite = f.kind === 'site';

    pop = html(`
      <div class="figure-pop">
        <button class="fp-close" aria-label="关闭">×</button>
        <div class="fp-top">
          <div class="fp-avatar-col">
            ${renderPortraitHtml(f, 'md')}
          </div>
          <div class="fp-meta-col">
            <div class="fp-tags">
              <span class="seal fp-title" style="background:${roleColor}">${esc(f.role || f.title)}</span>
              <span class="fp-dynasty-badge">${esc(f.dynasty)}</span>
            </div>
            <div class="fp-name">${esc(f.name)}</div>
            ${f.zi ? `<div class="fp-zi">${esc(f.zi)}</div>` : ''}
            <div class="fp-years">${esc(f.years)}</div>
          </div>
        </div>
        <blockquote class="fp-motto">“${esc(f.motto)}”</blockquote>
        <div class="fp-place">${isSite ? '◆' : '◉'} ${esc(f.place)} <span class="fp-count"></span></div>
        <div class="fp-actions">
          <a class="btn zhu" href="#/tomb/${f.id}">${isSite ? '凭吊遗址' : '拜谒墓园'}</a>
          <a class="btn" href="#/life/${f.id}">${isSite ? '遗址考略' : '生平事迹'}</a>
          <a class="btn fp-talk-btn" href="#/talk/${f.id}">${isSite ? '时空回响' : '古今对话'}</a>
        </div>
      </div>`);

    pop._m = markers.find((m) => m.g === g);
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', `${f.name} · ${isSite ? '古迹' : '先贤'}简介`);
    pop._return = document.activeElement === g ? g : null;
    pop.querySelector('.fp-close').onclick = closePop;
    pop.addEventListener('pointerdown', (e) => e.stopPropagation());
    view.appendChild(pop);
    placePop(pop._m);
    if (pop._return) pop.querySelector('.fp-actions a')?.focus({ preventScroll: true });

    api.counts().then(({ counts, offeringCounts }) => {
      const nc = counts?.[f.id] || 0;
      const no = offeringCounts?.[f.id] || 0;
      const parts = [];
      if (nc) parts.push(`${nc} 张${isSite ? '凭吊卡' : '缅怀卡'}`);
      if (no) parts.push(`${no} 件${isSite ? '信物' : '供品'}`);
      if (pop && parts.length) pop.querySelector('.fp-count').textContent = ` · ${parts.join(' · ')}`;
    }).catch(() => {});
  }

  function placePop(m) {
    if (window.innerWidth <= 760) return;
    const pw = 336, ph = pop.offsetHeight || 265;
    let left = m.sx + 26, top = m.sy - ph / 2;
    const maxRight = W() - rightInset() - 18;
    if (left + pw > maxRight) left = m.sx - pw - 26;
    left = Math.max(16, left);
    top = Math.max(16, Math.min(H() - ph - 115, top));
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function closePop() {
    if (!pop) return;
    const ret = pop._return;
    const hadFocus = pop.contains(document.activeElement);
    pop.remove();
    if (ret && hadFocus && ret.isConnected) ret.focus({ preventScroll: true });
    pop = null;
    markers.forEach((m) => m.g.classList.remove('active'));
    layoutDirty = true;
  }

  const ro = new ResizeObserver(() => {
    const w = W(), h = H();
    if (map3d && w > 0 && h > 0) {
      map3d.resize(w, h);
      layoutDirty = true;
    }
  });
  ro.observe(stage);

  return () => {
    destroyed = true;
    if (map3d) {
      saved3D = map3d.getState();
      map3d.destroy();
      map3d = null;
    }
    ro.disconnect();
    barRo.disconnect();
    document.removeEventListener('keydown', onGlobalKey);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };
}
