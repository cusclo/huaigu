// 墓园与古迹画卷：Three.js 三维水墨丹青实景 + 29种历代建筑规制 + 供桌供品 + 古树挂牌 + 触碑穿越
import { html, esc, api, openModal, CARD_COLORS, fmtDate } from './util.js';
import { OFFERINGS, OFFERING_CATS, OFFERING_MAP } from './offerings.js';
import { inkTravel } from './transition.js';
import { createTomb3D } from './renderers/tomb-3d.js';
import { renderPortraitHtml } from './core/portraits.js';
import { openArchiveModal } from './core/archives.js';
import { playOfferingSound, playTravelSound } from './core/sound.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => { const [r, g, b] = hex(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };

export function renderTomb(root, fig) {
  const sc = fig.scene;
  const isSite = fig.kind === 'site';
  const night = lum(sc.sky[0]) < 0.35;
  const treeLabel = isSite ? '题壁' : (sc.tree?.name || '古树');
  const steleLabel = isSite ? '碑铭' : '碑前';
  const steleVariant = isSite
    ? (fig.role === '古战场遗址' ? 'battle' : fig.role === '建筑宫殿遗址' ? 'palace' : 'boundary')
    : (sc.steleType || 'literati');
  const steleHintText = isSite
    ? (steleVariant === 'battle' ? '轻触残碑 · 时空回响' : steleVariant === 'palace' ? '轻触御碑 · 时空回响' : '轻触界石 · 聆听回响')
    : '轻触碑石 · 穿越千年';

  const lbl = (long, short) => `<span class="lbl-long">${long}</span><span class="lbl-short">${short}</span>`;
  const view = html(`
    <section class="view tomb-view ${night ? 'night' : 'day'}">
      <div class="tomb-stage"></div>
      <button type="button" class="stele-float-hint" title="${esc(steleHintText)}">${esc(steleHintText)}</button>
      <header class="top-bar">
        <a class="back-link" href="#/">舆图</a>
        <nav class="top-links">
          <a class="back-link" href="#/life/${fig.id}">${isSite ? lbl('遗址考据 · 诗文', '考据') : lbl('生平 · 作品', '生平')}</a>
          <a class="talk-link" href="#/talk/${fig.id}" data-go-talk><span class="tl-seal" aria-hidden="true">${isSite ? '响' : '语'}</span>${isSite ? lbl('时空回响', '回响') : lbl('古今对话', '对话')}</a>
        </nav>
      </header>
      <div class="tomb-title">
        <div class="tt-heading">
          ${renderPortraitHtml(fig, 'sm', 'tt-avatar')}
          <h1>${esc(fig.name)}</h1>
        </div>
        <p>${esc(fig.dynasty)} · ${esc(fig.years)} · ${esc(fig.role || '')}</p>
        <p class="tt-tree">${esc(fig.place)} · ${esc(sc.archLabel || '历史胜迹')} · ${isSite ? '胜迹题壁抒怀' : '墓旁' + esc(sc.tree.name)}</p>
      </div>
      <div class="scene-pager scene-presets" role="group" aria-label="画境机位切换">
        <button type="button" data-stop="overview" class="on">全景</button>
        <i aria-hidden="true"></i>
        <button type="button" data-stop="stele">${steleLabel}</button>
        <i aria-hidden="true"></i>
        <button type="button" data-stop="tree">${esc(treeLabel)}</button>
      </div>
      <div class="tomb-orbit-tip" aria-hidden="true">拖拽环顾立体画境 · 滚轮拉近细览</div>
      <div class="tomb-count"></div>
      <div class="tomb-actions">
        <button class="btn ${night ? 'ghost-light' : ''}" data-act="incense">${isSite ? lbl('点燃胜迹烽火', '燃烽火') : lbl('上一炷香', '上香')}</button>
        <button class="btn ${night ? 'ghost-light' : ''}" data-act="offering">${isSite ? lbl('敬献信物金石', '献信物') : lbl('摆上供品', '供品')}</button>
        <button class="btn zhu" data-act="card">${isSite ? lbl('题壁抒怀寄语', '题壁') : lbl('挂一张缅怀卡', '缅怀卡')}</button>
        <button class="btn act-secondary ${night ? 'ghost-light' : ''}" data-act="archive" title="${isSite ? '百年旧影 · 金石考据' : '百年旧影 · 神道石像生'}">百年旧影</button>
        <button class="btn act-secondary ${night ? 'ghost-light' : ''}" data-act="all">${isSite ? '千秋题壁胜迹录' : '名录与寄语'}</button>
        <div class="act-more-wrap">
          <button class="btn act-more ${night ? 'ghost-light' : ''}" data-act="more" aria-haspopup="menu" aria-expanded="false">更多</button>
          <div class="act-more-menu" role="menu" hidden>
            <button type="button" role="menuitem" data-act="archive">📷 ${isSite ? '百年旧影 · 金石考据' : '百年旧影 · 石像生'}</button>
            <button type="button" role="menuitem" data-act="all">${isSite ? '千秋题壁胜迹录' : '名录与寄语'}</button>
          </div>
        </div>
      </div>
    </section>`);
  root.appendChild(view);

  const stage = view.querySelector('.tomb-stage');
  const steleHintEl = view.querySelector('.stele-float-hint');
  const pager = view.querySelector('.scene-pager');
  const orbitTip = view.querySelector('.tomb-orbit-tip');

  // 触碑穿越至古今对话空间
  const goTalk = (e) => {
    playTravelSound();
    const x = e?.clientX || window.innerWidth / 2;
    const y = e?.clientY || window.innerHeight / 2;
    inkTravel({ x, y, text: isSite ? '时空回响 · 凭吊古迹' : '穿越千年' }, () => (location.hash = `#/talk/${fig.id}`));
  };
  steleHintEl.addEventListener('click', goTalk);

  // 初始化 Three.js 三维画境
  const tomb3d = createTomb3D(stage, {
    fig,
    night,
    cardColors: CARD_COLORS,
    offeringMap: OFFERING_MAP,
    onSteleClick: goTalk,
    onCardClick: (card) => showCard(card),
    onOfferingClick: (off) => showOffering(off),
    onSteleProject: (sx, sy, isHovered) => {
      steleHintEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
      steleHintEl.classList.toggle('lit', isHovered);
    },
  });

  // 首次交互后悄然淡隐操作提示
  const hideTip = () => orbitTip?.classList.add('faded');
  stage.addEventListener('pointerdown', hideTip, { once: true });

  // 机位切换（全景 / 碑前 / 树下·题壁）
  function switchPreset(stop) {
    tomb3d.focusPreset(stop);
    pager.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.stop === stop));
  }
  if (window.innerWidth < 760) {
    pager.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.stop === 'stele'));
  }
  pager.addEventListener('click', (e) => {
    const stop = e.target.closest('button')?.dataset.stop;
    if (stop) switchPreset(stop);
  });

  const ro = new ResizeObserver(() => {
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    tomb3d.resize(w, h);
  });
  ro.observe(stage);

  // ======== 缅怀卡 & 供桌供品状态与交互 ========
  let cards = [];
  let offerings = [];
  let incenseCount = 0;
  let lit = false;
  const countEl = view.querySelector('.tomb-count');
  const updateCount = () => {
    const parts = [`${isSite ? '题壁诗牌' : '缅怀卡'} ${cards.length} 张`, `${isSite ? '信物' : '供品'} ${offerings.length} 件`];
    if (incenseCount) parts.push(`${isSite ? '烽火' : '香火'} ${incenseCount} 炷`);
    countEl.textContent = parts.join(' · ');
  };

  function showOffering(off) {
    const def = OFFERING_MAP[off.itemId] || OFFERINGS[0];
    openModal(`
      <div style="display:flex;align-items:center;gap:18px;margin-bottom:14px">
        <svg viewBox="-26 -54 52 56" style="width:68px;height:68px;background:rgba(31,28,24,.05);border-radius:50%;padding:6px;flex:none">${def.svg}</svg>
        <div>
          <div class="letter-to">${isSite ? '胜迹敬献' : '供桌敬奉'} · ${esc(def.name)}</div>
          <div style="font-size:12px;color:var(--ink-3);margin-top:4px;font-family:var(--f-kai)">${esc(def.sub)}</div>
        </div>
      </div>
      <div class="letter-body" style="margin:14px 0 22px;font-size:20px">${esc(off.note)}</div>
      <div class="letter-foot">
        <div>—— ${esc(off.name)} ${isSite ? `题奉于 ${esc(fig.name)} 胜迹` : `敬奉于 ${esc(fig.name)} 墓前`}<br/><small style="color:var(--ink-3);font-size:12px">${fmtDate(off.ts)}</small></div>
        <span class="seal">${isSite ? '献' : '奉'}</span>
      </div>`, { className: 'c-xing' });
  }

  function openOfferingForm() {
    let curCat = 'ancient';
    let picked = OFFERINGS[0].id;
    const { modal, close } = openModal(`
      <h3>${isSite ? '敬献信物金石' : '摆上供品'}</h3>
      <p class="sub">${isSite ? `致 ${esc(fig.name)} · 献上文房清供或金石信物凭吊胜迹` : `致 ${esc(fig.name)} · 古风雅物或今世美食皆可奉于案前`}</p>
      <div class="off-tabs">
        ${OFFERING_CATS.map((c) => `<button type="button" data-cat="${c.id}" class="${c.id === curCat ? 'on' : ''}">${c.name}</button>`).join('')}
      </div>
      <div class="off-grid"></div>
      <div class="off-sub"></div>
      <form class="form" style="margin-top:12px;gap:14px">
        <label>${isSite ? '凭吊附言' : '敬奉附言'}<input name="note" maxlength="80" placeholder="${isSite ? '仰千秋胜迹，记后世所思……' : '请先生品尝后世风物……'}" /></label>
        <label>${isSite ? '题款' : '署名'}<input name="name" maxlength="16" placeholder="${isSite ? '怀古游人' : '无名氏'}" /></label>
        <button class="btn zhu" type="submit" style="justify-content:center">${isSite ? '敬献案前' : '摆上供桌'}</button>
      </form>`);
    const grid = modal.querySelector('.off-grid');
    const subEl = modal.querySelector('.off-sub');
    const form = modal.querySelector('form');

    function renderGrid() {
      const items = OFFERINGS.filter((o) => o.cat === curCat);
      if (!items.some((o) => o.id === picked)) picked = items[0].id;
      grid.innerHTML = items.map((o) => `
        <button type="button" class="off-card ${o.id === picked ? 'on' : ''}" data-id="${o.id}">
          <svg viewBox="-26 -54 52 56">${o.svg}</svg>
          <span>${esc(o.name)}</span>
        </button>`).join('');
      const cur = OFFERING_MAP[picked];
      subEl.textContent = cur ? `「${cur.name}」${cur.sub}` : '';
      grid.querySelectorAll('.off-card').forEach((b) => {
        b.onclick = () => { picked = b.dataset.id; renderGrid(); };
      });
    }
    modal.querySelectorAll('.off-tabs button').forEach((b) => {
      b.onclick = () => {
        curCat = b.dataset.cat;
        modal.querySelectorAll('.off-tabs button').forEach((x) => x.classList.toggle('on', x === b));
        renderGrid();
      };
    });
    renderGrid();

    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true; btn.textContent = '正在奉上……';
      try {
        const { offering } = await api.addOffering({
          figureId: fig.id,
          itemId: picked,
          name: form.name.value,
          note: form.note.value,
        });
        offerings.push(offering);
        playOfferingSound();
        close();
        switchPreset('stele');
        tomb3d.setOfferings(offerings);
        updateCount();
      } catch (err) {
        btn.disabled = false; btn.textContent = err.message || '奉上失败';
      }
    };
  }

  function showCard(card) {
    openModal(`
      <div class="letter-to">${isSite ? '题于 ' : '致 '}${esc(fig.name)}：</div>
      <div class="letter-body">${esc(card.text)}</div>
      <div class="letter-foot">
        <div>—— ${esc(card.name)}<br/><small style="color:var(--ink-3);font-size:12px">${fmtDate(card.ts)} · ${isSite ? '题留于胜迹屏风' : `挂于${esc(sc.tree.name)}`}</small></div>
        <span class="seal">${isSite ? '留' : '敬'}</span>
      </div>`, { className: `c-${card.color}` });
  }

  function showAll() {
    const offTitle = isSite ? '案前信物' : '案前供品';
    const cardTitle = isSite ? '题壁诗牌' : '枝头寄语';
    const offList = [...offerings].reverse().map((o) => {
      const def = OFFERING_MAP[o.itemId] || OFFERINGS[0];
      return `
      <button type="button" class="ar-row all-off" data-id="${o.id}">
        <svg class="ar-icon" viewBox="-26 -54 52 56" aria-hidden="true">${def.svg}</svg>
        <span class="ar-text"><b>${esc(def.name)}</b> · ${esc(o.note)}</span>
        <small class="ar-by">${esc(o.name)}</small>
      </button>`;
    }).join('');
    const cardList = [...cards].reverse().map((c) => `
      <button type="button" class="ar-row all-item" data-id="${c.id}">
        <i class="ar-swatch" style="background:${(CARD_COLORS[c.color] || CARD_COLORS.zhu).fill}"></i>
        <span class="ar-text">${esc(c.text)}</span>
        <small class="ar-by">${esc(c.name)}</small>
      </button>`).join('');
    const empty = !cards.length && !offerings.length;
    const { modal, close } = openModal(`
      <h3>${isSite ? '千秋题壁与胜迹留存' : '敬奉与寄语'}</h3>
      <p class="sub">${isSite ? `信物 ${offerings.length} 件 · 题壁诗牌 ${cards.length} 首` : `供品 ${offerings.length} 件 · 缅怀卡 ${cards.length} 张`}</p>
      ${empty ? `
        <div class="ar-empty">
          <div class="seal">${isSite ? '留白' : '虚席'}</div>
          <p>${isSite ? '胜迹题壁尚无人留墨。' : '案前尚空，枝头未挂一纸。'}<br/><small>做第一位${isSite ? '题壁' : '寄语'}的后来人吧。</small></p>
          <div class="ar-empty-actions">
            <button type="button" class="btn zhu" data-empty="card">${isSite ? '题壁抒怀' : '挂一张缅怀卡'}</button>
            <button type="button" class="btn" data-empty="offering">${isSite ? '敬献信物' : '摆上供品'}</button>
          </div>
        </div>` : `
        <div class="ar-list">
          ${offList ? `<div class="ar-section">【${offTitle}】</div>${offList}` : ''}
          ${cardList ? `<div class="ar-section">【${cardTitle}】</div>${cardList}` : ''}
        </div>`}`, { className: 'all-records' });
    const after = (fn) => { close(); setTimeout(fn, 260); };
    modal.querySelectorAll('.all-item').forEach((b) => (b.onclick = () => after(() => showCard(cards.find((c) => c.id === b.dataset.id)))));
    modal.querySelectorAll('.all-off').forEach((b) => (b.onclick = () => after(() => showOffering(offerings.find((o) => o.id === b.dataset.id)))));
    modal.querySelector('[data-empty="card"]')?.addEventListener('click', () => after(openCardForm));
    modal.querySelector('[data-empty="offering"]')?.addEventListener('click', () => after(openOfferingForm));
  }

  function openCardForm() {
    let color = 'zhu';
    const { modal, close } = openModal(`
      <h3>${isSite ? '题壁抒怀寄语' : '寄一纸思念'}</h3>
      <p class="sub">${isSite ? `题于 ${esc(fig.name)} · 诗牌将悬于胜迹题壁屏风` : `致 ${esc(fig.name)} · 将挂于墓旁${esc(sc.tree.name)}`}</p>
      <form class="form">
        <label>${isSite ? '题壁诗词 / 凭吊感怀' : '寄语'}<textarea name="text" maxlength="140" placeholder="${isSite ? `登临${esc(fig.name)}，怀古感赋……` : `想对${esc(fig.name)}说些什么……`}" required></textarea></label>
        <label>${isSite ? '题款署名' : '署名'}<input name="name" maxlength="16" placeholder="${isSite ? '江南过客' : '无名氏'}" /></label>
        <div class="form-foot">
          <div class="swatches">${Object.entries(CARD_COLORS).map(([k, v]) => `<button type="button" data-c="${k}" title="${v.name}" style="background:${v.fill}" class="${k === 'zhu' ? 'on' : ''}"></button>`).join('')}</div>
          <span class="counter">0 / 140</span>
        </div>
        <button class="btn zhu" type="submit" style="justify-content:center">${isSite ? '题上诗壁' : '挂上枝头'}</button>
      </form>`);
    const form = modal.querySelector('form');
    const ta = form.text;
    setTimeout(() => ta.focus(), 100);
    ta.addEventListener('input', () => (modal.querySelector('.counter').textContent = `${ta.value.length} / 140`));
    modal.querySelectorAll('.swatches button').forEach((b) => (b.onclick = () => {
      color = b.dataset.c;
      modal.querySelectorAll('.swatches button').forEach((x) => x.classList.toggle('on', x === b));
    }));
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!ta.value.trim()) return ta.focus();
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true; btn.textContent = isSite ? '正在题壁……' : '正在挂上……';
      try {
        const { card } = await api.addCard({ figureId: fig.id, name: form.name.value, text: ta.value, color });
        cards.push(card);
        playOfferingSound();
        close();
        switchPreset('tree');
        tomb3d.setCards(cards);
        updateCount();
      } catch (err) {
        btn.disabled = false; btn.textContent = err.message || (isSite ? '题留失败，再试一次' : '挂载失败，再试一次');
      }
    };
  }

  // 上香按日计
  const litKey = `huaigu_lit_${fig.id}`;
  const today = new Date().toDateString();
  const markLitToday = () => { try { localStorage.setItem(litKey, today); } catch {} };
  const incenseBtn = view.querySelector('[data-act="incense"]');
  const setIncenseBtn = () => {
    incenseBtn.innerHTML = isSite ? lbl('今日烽火已燃', '已燃') : lbl('今日已敬香', '已敬香');
    incenseBtn.classList.add('done');
  };
  try {
    if (localStorage.getItem(litKey) === today) {
      lit = true;
      setIncenseBtn();
      setTimeout(() => tomb3d.lightIncense(), 320);
    }
  } catch {}

  let flashTimer = 0;
  const flashCount = (text) => {
    clearTimeout(flashTimer);
    countEl.textContent = text;
    countEl.classList.add('flash');
    flashTimer = setTimeout(() => { countEl.classList.remove('flash'); updateCount(); }, 2200);
  };

  view.querySelector('[data-go-talk]').addEventListener('click', (e) => {
    e.preventDefault();
    goTalk(e);
  });

  // 窄屏「更多」菜单
  const moreBtn = view.querySelector('.act-more');
  const moreMenu = view.querySelector('.act-more-menu');
  const setMenu = (open) => {
    moreMenu.hidden = !open;
    moreBtn.setAttribute('aria-expanded', String(open));
    if (open) moreMenu.querySelector('button')?.focus();
  };
  const onDocDown = (e) => { if (!moreMenu.hidden && !e.target.closest('.act-more-wrap')) setMenu(false); };
  const onDocKey = (e) => { if (e.key === 'Escape' && !moreMenu.hidden) { setMenu(false); moreBtn.focus(); } };
  document.addEventListener('pointerdown', onDocDown);
  document.addEventListener('keydown', onDocKey);

  view.querySelector('.tomb-actions').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    const act = btn?.dataset.act;
    if (!act) return;
    if (act === 'more') return setMenu(moreMenu.hidden);
    setMenu(false);
    if (act === 'card') openCardForm();
    if (act === 'offering') openOfferingForm();
    if (act === 'all') showAll();
    if (act === 'archive') openArchiveModal(fig);
    if (act === 'incense') {
      if (lit) return flashCount(isSite ? '今日烽火已燃，明日再来续火' : '今日已敬香，心意已达，明日再来');
      lit = true;
      markLitToday();
      switchPreset('stele');
      tomb3d.lightIncense();
      playOfferingSound();
      setIncenseBtn();
      try { incenseCount = (await api.incense(fig.id)).incense; updateCount(); } catch {}
    }
  });

  api.cards(fig.id).then((d) => {
    cards = d.cards || [];
    offerings = d.offerings || [];
    incenseCount = d.incense || 0;
    tomb3d.setCards(cards);
    tomb3d.setOfferings(offerings);
    updateCount();
  }).catch(() => updateCount());

  return () => {
    ro.disconnect();
    document.removeEventListener('pointerdown', onDocDown);
    document.removeEventListener('keydown', onDocKey);
    tomb3d.destroy();
  };
}
