/* Galería: tarjetas con marco TCG, inclinación, reflejo satinado y foil al pasar el puntero */
(function (T) {
'use strict';
const { $, h, clamp, mkImg } = T;
const act = new Map(); let gridRAF = 0, gprev = 0;
const pendingGalleryOrders = new Map();
const frameWorks = new WeakMap(), frameChecked = new WeakSet();
const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
function applyArtworkFrame(card) {
  if (frameChecked.has(card)) return;
  frameChecked.add(card);
  T.detectarMarcoObra(frameWorks.get(card)).then(frame => { if (frame) card.classList.add(frame + '-frame'); });
}
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
  e.target.classList.toggle('vis', e.isIntersecting);
  if (e.isIntersecting) applyArtworkFrame(e.target);
}), { rootMargin: '80px' }) : null;

function cardEl(w, preview) {
  const prem = !!w.premium;
  const effect = w.holoEffect || (prem ? 'classic' : 'none');
  const cssHolo = prem && effect !== 'classic' && effect !== 'none';
  const art = h('div', { class: 'art' }, mkImg(w.img, w.fit));
  const holoLayers = cssHolo ? [h('div', { class: 'card__glitter' }), h('div', { class: 'card__shine' }), h('div', { class: 'card__glare' }), h('div', { class: 'card__glare2' })] : [];
  const effectClasses = cssHolo ? T.holoCardClasses(effect) : [];
  const card = h('div', {
    class: 'card' + (prem ? ' prem' : '') + (cssHolo ? ' holo-effect-active ' + effectClasses.join(' ') : ''),
    ...(cssHolo ? T.holoCardAttrs(effect) : {}),
    tabindex: preview ? -1 : 0,
    role: 'button',
    'aria-label': 'Abrir ' + (w.title || 'obra')
  }, art, ...holoLayers, T.marco(w.framePattern));
  frameWorks.set(card, w);
  let shine = null;
  if (prem && effect === 'classic') { shine = h('div', { class: 'shine' }, ...T.shineKids()); card.append(shine, h('i', { class: 'rim' })); card.style.setProperty('--dl', (-Math.random() * 10).toFixed(2) + 's'); }
  else if (cssHolo) card.append(h('i', { class: 'rim' }));
  /* reflejo satinado: el mismo del visor, sigue la inclinación de la miniatura */
  const gloss = prem ? null : h('i', { class: 'gloss', 'aria-hidden': 'true' }); if (gloss) card.append(gloss);
  const persp = h('div', { class: 'persp' }, card);
  const s = { card, shine, cssHolo, gloss, persp, tx: 0, ty: 0, sx: 0, sy: 0, vx: 0, vy: 0, hover: false, cv: null, ctx: null, gl: prem && !cssHolo ? T.makeGlitter(Math.random() * 1e6 | 0) : null };
  if (cssHolo) T.setHoloVars(card, 0, 0, 0.32);
  const move = e => {
    if (e.pointerType === 'touch' && !s.hover && e.buttons === 0) return;
    const r = persp.getBoundingClientRect();
    s.tx = clamp(((e.clientX - r.left) / r.width - .5) * 2, -1, 1); s.ty = clamp(((e.clientY - r.top) / r.height - .5) * 2, -1, 1);
    if (!s.hover) { s.hover = true; card.classList.add('act'); if (shine && !s.cv) { s.cv = h('canvas'); shine.append(s.cv); s.ctx = s.cv.getContext('2d'); } if (s.cv) T.sizeCanvas(s.cv, shine); }
    act.set(card, s); if (!gridRAF) { gprev = performance.now(); gridRAF = requestAnimationFrame(gridLoop); }
  };
  const leave = () => { s.tx = 0; s.ty = 0; s.hover = false; };
  if (!RM) {
    persp.addEventListener('pointermove', move); persp.addEventListener('pointerdown', move);
    persp.addEventListener('pointerleave', leave); persp.addEventListener('pointercancel', leave);
    persp.addEventListener('pointerup', e => { if (e.pointerType === 'touch') leave(); });
  }
  if (io && !preview) io.observe(card);
  else { card.classList.add('vis'); applyArtworkFrame(card); }
  if (!preview) { const open = () => T.openViewer(w, card); card.addEventListener('click', open); card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }); }
  return { persp, card };
}

function gridLoop(now) {
  const dt = Math.min(.05, Math.max(.001, (now - gprev) / 1000)); gprev = now; const t = now / 1000;
  for (const [card, s] of act) {
    const k = 90, c = 12; s.vx += (k * (s.tx - s.sx) - c * s.vx) * dt; s.sx += s.vx * dt; s.vy += (k * (s.ty - s.sy) - c * s.vy) * dt; s.sy += s.vy * dt;
    const nx = s.sx, ny = s.sy;
    if (!s.hover && Math.abs(s.sx) < .004 && Math.abs(s.sy) < .004 && Math.abs(s.vx) < .01 && Math.abs(s.vy) < .01) {
      card.style.transform = ''; card.style.boxShadow = ''; card.classList.remove('act'); if (s.cv) s.ctx.clearRect(0, 0, s.cv.width, s.cv.height);
      if (s.gloss) s.gloss.removeAttribute('style');
      if (s.cssHolo) T.setHoloVars(card, 0, 0, 0.32);
      act.delete(card); continue;
    }
    card.style.transform = `rotateX(${(-ny * 14).toFixed(2)}deg) rotateY(${(nx * 14).toFixed(2)}deg) scale(${(1 + .04 * (s.hover ? 1 : Math.abs(nx) + Math.abs(ny) > .05 ? 1 : 0)).toFixed(3)})`;
    card.style.boxShadow = `${(-nx * 18).toFixed(1)}px ${(22 - ny * 14).toFixed(1)}px 44px var(--sh2),0 0 0 1px rgba(var(--acc-rgb),.5)`;
    const int = clamp(Math.hypot(nx, ny), 0, 1) * .65 + .35;
    if (s.shine) T.setVars(s.shine, 50 + nx * 48, 50 + ny * 48, nx * 140 + ny * 90 + t * 9, int, 50 + nx * 40 - ny * 10, 50 + ny * 40);
    if (s.cssHolo) T.setHoloVars(card, nx, ny, s.hover ? 0.72 : 0.32);
    if (s.cv) T.drawGlitter(s.ctx, s.cv, s.gl, nx, ny, int, t);
    if (s.gloss) { const g = s.gloss.style; g.setProperty('--gx', (50 + nx * 46).toFixed(1) + '%'); g.setProperty('--gy', (50 + ny * 46).toFixed(1) + '%'); g.setProperty('--gb', (50 + nx * 60).toFixed(1) + '%'); g.setProperty('--gi', (.4 + clamp(Math.hypot(nx, ny), 0, 1) * .6).toFixed(3)); }
  }
  gridRAF = act.size ? requestAnimationFrame(gridLoop) : 0;
}

function gallerySetting(gallery) {
  return T.DB.galleryOrdering[gallery] || { mode: 'recent', order: [] };
}

function sortGalleryWorks(works, setting) {
  const sorted = [...works];
  if (setting.mode === 'oldest') return sorted.sort((a, b) => (a.created || 0) - (b.created || 0));
  if (setting.mode !== 'manual') return sorted.sort((a, b) => (b.created || 0) - (a.created || 0));

  const positions = new Map((setting.order || []).map((id, index) => [id, index]));
  return sorted.sort((a, b) => {
    const aPosition = positions.has(a.id) ? positions.get(a.id) : Infinity;
    const bPosition = positions.has(b.id) ? positions.get(b.id) : Infinity;
    return aPosition - bPosition || (b.created || 0) - (a.created || 0);
  });
}

function saveGallerySetting(gallery, setting) {
  T.DB.galleryOrdering[gallery] = setting;
  T.persist();
  render();
}

function setGallerySortMode(gallery, mode) {
  const previous = gallerySetting(gallery);
  let order = previous.order || [];
  if (mode === 'manual' && !order.length) {
    order = sortGalleryWorks(
      T.DB.works.filter(work => (work.gallery || 'GALERÍA I').toUpperCase() === gallery),
      previous
    ).map(work => work.id);
  }
  saveGallerySetting(gallery, { mode, order });
}

function moveGalleryWork(gallery, workId, direction) {
  const setting = gallerySetting(gallery);
  const grid = $('#grid');
  const cards = Array.from(grid.querySelectorAll('.work[data-work-id]'));
  const visibleIds = cards.map(card => card.dataset.workId);
  const visibleIndex = visibleIds.indexOf(workId);
  const targetVisibleIndex = visibleIndex + direction;
  if (visibleIndex < 0 || targetVisibleIndex < 0 || targetVisibleIndex >= visibleIds.length) return;

  const works = T.DB.works.filter(work => (work.gallery || 'GALERÍA I').toUpperCase() === gallery);
  const order = pendingGalleryOrders.get(gallery) || sortGalleryWorks(
    works,
    { ...setting, mode: 'manual' }
  ).map(work => work.id);
  const currentIndex = order.indexOf(workId);
  const targetIndex = order.indexOf(visibleIds[targetVisibleIndex]);
  if (currentIndex < 0 || targetIndex < 0) return;
  [order[currentIndex], order[targetIndex]] = [order[targetIndex], order[currentIndex]];
  pendingGalleryOrders.set(gallery, order);

  const currentCard = cards[visibleIndex];
  const targetCard = cards[targetVisibleIndex];
  if (direction < 0) grid.insertBefore(currentCard, targetCard);
  else grid.insertBefore(targetCard, currentCard);

  const reorderedCards = Array.from(grid.querySelectorAll('.work[data-work-id]'));
  reorderedCards.forEach((card, index) => {
    card.querySelector('[aria-label="Mover hacia arriba"]').disabled = index === 0;
    card.querySelector('[aria-label="Mover hacia abajo"]').disabled = index === reorderedCards.length - 1;
  });
  grid.querySelector('.gallery-apply-order').disabled = !hasPendingGalleryOrder(gallery);
}

function hasPendingGalleryOrder(gallery) {
  const pending = pendingGalleryOrders.get(gallery);
  if (!pending) return false;
  const saved = gallerySetting(gallery).order || [];
  return pending.length !== saved.length || pending.some((id, index) => id !== saved[index]);
}

function applyGalleryOrder(gallery) {
  if (!hasPendingGalleryOrder(gallery)) return;
  const setting = gallerySetting(gallery);
  const order = pendingGalleryOrders.get(gallery);
  pendingGalleryOrders.delete(gallery);
  saveGallerySetting(gallery, { ...setting, mode: 'manual', order });
}

function orderArrowIcon(direction) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'work-order-icon');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', direction < 0 ? 'M12 19V5M5 12l7-7 7 7' : 'M12 5v14M19 12l-7 7-7-7');
  svg.append(path);
  return svg;
}

function sortIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  [
    ['path', { d: 'M4 6h16M7 12h10M10 18h4' }],
    ['circle', { cx: 8, cy: 6, r: 1.5 }],
    ['circle', { cx: 15, cy: 12, r: 1.5 }],
    ['circle', { cx: 12, cy: 18, r: 1.5 }]
  ].forEach(([tag, attrs]) => {
    const shape = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([name, value]) => shape.setAttribute(name, value));
    svg.append(shape);
  });
  return svg;
}

function render() {
  const DB = T.DB, grid = $('#grid');
  T.setTitle(DB.site.title || ''); $('#siteSub').textContent = DB.site.sub || ''; $('#yr').textContent = new Date().getFullYear();
  document.title = (DB.site.title || 'Galería') + ' · Galería';
  act.clear(); grid.replaceChildren();

  const lista = T.filtrar ? T.filtrar(DB.works) : DB.works;

  if (!DB.works.length) { grid.append(h('div', { class: 'empty' }, h('b', null, T.admin ? 'GALERÍA VACÍA' : 'PRÓXIMAMENTE'), T.admin ? 'Pulsa «SUBIR OBRA» para añadir tu primer boceto.' : 'La colección está en preparación.')); return; }

  // Si no se ha seleccionado ninguna galería específica (T.galeriaActiva es null), mostramos las tarjetas de las Galerías
  if (!T.galeriaActiva) {
    const galeriasNombres = ['GALERÍA I', 'GALERÍA II', 'GALERÍA III', 'GALERÍA IV', 'GALERÍA V', 'GALERÍA VI', 'GALERÍA VII', 'GALERÍA VIII', 'GALERÍA IX'];
    const galeriasVisibles = []; // Siempre mostraremos todas las galerías
    
    // Si hay galerías asociadas a obras las mostramos, de lo contrario mostramos todas
    const listGal = galeriasNombres;

    const galGrid = h('div', { class: 'galerias-container' },
      ...listGal.map(gName => {
        const obrasDeGaleria = DB.works.filter(w => (w.gallery || 'GALERÍA I').toUpperCase() === gName);
        const count = obrasDeGaleria.length;
        const portada = obrasDeGaleria.find(w => w.galleryCover) || obrasDeGaleria[0];
        const coverImg = portada ? portada.img : '';

        // Preparar cartas para el mazo en abanico (portada centrada)
        let fanController = null;
        if (coverImg && portada) {
          const fanWorks = [portada, ...obrasDeGaleria.filter(w => w !== portada)];
          const N = fanWorks.length;
          const angleStep = 55;
          const R = 250;
          const MAX_WINDOW = 3;
          let sel = 0;
          let targetSel = 0;
          let raf = 0;
          let spinVelocity = 0;
          let glareEl = null;
          let prevFront = -1;

          const cards = fanWorks.map((w, j) => {
            let cp = 0;
            if (j > 0) {
              const half = Math.ceil(j / 2);
              cp = (j % 2 === 1) ? Math.min(half, 2) : Math.max(-half, -2);
            }
            const prem = !!w.premium;
            const effect = w.holoEffect || (prem ? 'classic' : 'none');
            const cssHolo = prem && effect !== 'classic' && effect !== 'none';
            const holoLayers = cssHolo ? [h('div', { class: 'card__glitter' }), h('div', { class: 'card__shine' }), h('div', { class: 'card__glare' }), h('div', { class: 'card__glare2' })] : [];
            const effectClasses = cssHolo ? T.holoCardClasses(effect) : [];

            const card = h('div', {
              class: 'deck-card' + (w === portada ? ' card-front' : '') + (cssHolo ? ' card holo-effect-active ' + effectClasses.join(' ') : ''),
              ...(cssHolo ? T.holoCardAttrs(effect) : {}),
              style: `--i:${cp};z-index:${10 - Math.abs(cp)};`,
              title: w.title || 'Ver obra',
              onclick: (ev) => {
                ev.stopPropagation();
                if (T.openViewer) T.openViewer(w, ev.currentTarget);
              }
            }, h('img', { src: w.img, alt: w.title || '' }), ...holoLayers, T.marco(w.framePattern));
            card.dataset.idx = String(j);
            card.dataset.clamp = String(cp);
            return card;
          });

          const applyFan = () => {
            let frontIdx = -1;
            cards.forEach(card => {
              const k = Number(card.dataset.idx);
              const d = k - sel;
              if (Math.abs(d) > MAX_WINDOW) {
                card.style.opacity = '0';
                card.style.pointerEvents = 'none';
                return;
              }
              const ang = d * angleStep;
              card.style.transformOrigin = '50% 50%';
              card.style.transform = `rotateY(${ang.toFixed(2)}deg) translateZ(${R}px)`;
              card.style.zIndex = String(Math.round(100 - Math.abs(d) * 10));
              card.style.opacity = String(Math.max(0, 1 - Math.abs(d) * 0.18));
              card.style.pointerEvents = 'auto';
              card.classList.toggle('card-front', Math.abs(d) < 0.5);
              if (Math.abs(d) < 0.5) frontIdx = k;
            });
            prevFront = frontIdx;
          };

          const step = () => {
            sel += (targetSel - sel) * 0.16 + spinVelocity;
            spinVelocity *= 0.86;
            if (sel < 0) { sel = 0; spinVelocity = 0; }
            if (sel > N - 1) { sel = N - 1; spinVelocity = 0; }
            applyFan();
            if (Math.abs(targetSel - sel) > 0.0006 || Math.abs(spinVelocity) > 0.0001) {
              raf = requestAnimationFrame(step);
            } else {
              sel = targetSel;
              applyFan();
              raf = 0;
            }
          };

          const kick = () => { if (!raf) raf = requestAnimationFrame(step); };

          const collapseFan = () => {
            if (raf) { cancelAnimationFrame(raf); raf = 0; }
            spinVelocity = 0;
            prevFront = -1;
            cards.forEach(card => {
              card.style.transition = '';
              card.style.transform = '';
              card.style.transformOrigin = '';
              card.style.opacity = '';
              card.style.pointerEvents = '';
              const cp = Number(card.dataset.clamp);
              card.style.zIndex = String(10 - Math.abs(cp));
              card.classList.toggle('card-front', cp === 0);
            });
          };

          fanController = {
            build: () => {
              const cover = h('div', { class: 'galeria-card-cover' }, ...cards);
              cover.addEventListener('wheel', (e) => {
                if (!cover.classList.contains('is-fanned')) return;
                e.preventDefault();
                targetSel += e.deltaY * 0.015;
                targetSel = Math.max(0, Math.min(N - 1, targetSel));
                spinVelocity += e.deltaY * 0.0005;
                kick();
              }, { passive: false });
              return cover;
            },
            toggle: (fanned) => {
              if (fanned) {
                cards.forEach(c => { c.style.transition = 'none'; c.style.transformOrigin = '50% 50%'; });
                applyFan();
              } else {
                collapseFan();
              }
            }
          };
        }

        const coverEl = fanController ? fanController.build() : null;

        return h('div', {
          class: 'galeria-card-pro',
          title: 'Clic derecho: desplegar/colapsar · Rueda: girar el mazo',
          onclick: () => { T.galeriaActiva = gName; render(); },
          oncontextmenu: (ev) => {
            ev.preventDefault();
            const card = ev.currentTarget;
            const cover = card.querySelector('.galeria-card-cover');
            if (!cover || !fanController) return;
            const fanned = cover.classList.toggle('is-fanned');
            card.classList.toggle('is-fanned', fanned);
            fanController.toggle(fanned);
          }
        },
          coverEl,
          h('h3', null, gName),
          h('p', null, count + (count === 1 ? ' OBRA' : ' OBRAS'))
        );
      })
    );

    grid.append(galGrid);
    return;
  }

  // Si HAY una galería seleccionada en T.galeriaActiva:
  const gallery = T.galeriaActiva.toUpperCase();
  const setting = gallerySetting(gallery);
  const pendingOrder = pendingGalleryOrders.get(gallery);
  const displaySetting = setting.mode === 'manual' && pendingOrder ? { ...setting, order: pendingOrder } : setting;
  const obrasDeGaleria = sortGalleryWorks(
    lista.filter(w => (w.gallery || 'GALERÍA I').toUpperCase() === gallery),
    displaySetting
  );

  // Botón para regresar al menú de Galerías
  const backButton = h('button', {
    type: 'button',
    class: 'btn gallery-back-button',
    onclick: () => { T.galeriaActiva = null; render(); }
  }, '← VOLVER A GALERÍAS');
  const sortMenu = T.admin ? h('details', { class: 'gallery-sort-wrap' },
    h('summary', {
      class: 'btn gallery-sort-button',
      title: 'Organizar obras',
      'aria-label': 'Opciones para organizar las obras'
    }, sortIcon()),
    h('div', { class: 'gallery-sort-menu', role: 'radiogroup', 'aria-label': 'Orden de las obras' },
      ...[
        ['recent', 'Fecha más reciente'],
        ['oldest', 'Fecha más antigua'],
        ['manual', 'Organización manual']
      ].map(([mode, label]) => h('button', {
        type: 'button',
        class: 'gallery-sort-option',
        role: 'radio',
        'aria-checked': String(setting.mode === mode),
        onclick: () => setGallerySortMode(gallery, mode)
      }, label))
    )
  ) : null;
  const backBar = h('div', { class: 'gallery-toolbar' },
    h('div', { class: 'gallery-toolbar-actions' }, backButton, sortMenu),
    h('h3', { class: 'gallery-toolbar-title' }, T.galeriaActiva + ' (' + obrasDeGaleria.length + ' OBRAS)')
  );

  grid.append(backBar);

  if (!obrasDeGaleria.length) {
    grid.append(h('div', { class: 'empty', style: 'grid-column: 1 / -1;' }, h('b', null, 'SIN OBRAS'), 'Esta galería aún no contiene obras.'));
    return;
  }

  const manualOrdering = T.admin && setting.mode === 'manual';
  obrasDeGaleria.forEach((w, i) => {
    const { persp } = cardEl(w, false);
    const cap = h('div', { class: 'cap' },
      h('h3', {
        class: T.admin ? 'work-title-editable' : '',
        title: T.admin ? 'Editar obra' : null,
        'data-edit-work-id': T.admin ? w.id : null
      }, w.title || 'Sin título'),
      [w.year, ...(w.cats || [])].filter(Boolean).length ? h('div', { class: 'meta' }, [w.year, ...(w.cats || [])].filter(Boolean).join(' · ')) : null,
      w.desc ? h('p', null, w.desc) : null,
      w.premium ? h('span', { class: 'tag' }, '◆ HOLOGRÁFICA') : null
    );
    if (T.admin) cap.append(h('button', {
      type: 'button',
      class: 'btn mini',
      'data-edit-work-id': w.id
    }, 'EDITAR'));
    if (manualOrdering) {
      const currentIndex = obrasDeGaleria.findIndex(work => work.id === w.id);
      cap.append(h('div', { class: 'work-order-actions' },
        h('button', {
          type: 'button',
          class: 'btn mini',
          'aria-label': 'Mover hacia arriba',
          title: 'Mover hacia arriba',
          disabled: currentIndex === 0,
          onclick: () => moveGalleryWork(gallery, w.id, -1)
        }, orderArrowIcon(-1)),
        h('button', {
          type: 'button',
          class: 'btn mini',
          'aria-label': 'Mover hacia abajo',
          title: 'Mover hacia abajo',
          disabled: currentIndex === obrasDeGaleria.length - 1,
          onclick: () => moveGalleryWork(gallery, w.id, 1)
        }, orderArrowIcon(1))
      ));
    }
    grid.append(h('article', {
      class: 'work' + (manualOrdering ? ' work-manual-order' : ''),
      style: '--i:' + i,
      'data-work-id': w.id
    }, persp, cap));
  });
  if (manualOrdering) grid.append(h('button', {
    type: 'button',
    class: 'btn main gallery-apply-order',
    disabled: !hasPendingGalleryOrder(gallery),
    onclick: () => applyGalleryOrder(gallery)
  }, 'APLICAR CAMBIOS'));
}
T.cardEl = cardEl; T.render = render;
})(window.TCG);
