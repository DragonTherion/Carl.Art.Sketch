/* Galería: tarjetas con marco TCG, inclinación, reflejo satinado y foil al pasar el puntero */
(function (T) {
'use strict';
const { $, h, clamp, mkImg } = T;
const act = new Map(); let gridRAF = 0, gprev = 0;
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

    const galGrid = h('div', { class: 'galerias-container', style: 'grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px; width: 100%; max-width: 1100px; margin: 0 auto; padding: 20px 0;' },
      ...listGal.map(gName => {
        const obrasDeGaleria = DB.works.filter(w => (w.gallery || 'GALERÍA I').toUpperCase() === gName);
        const count = obrasDeGaleria.length;
        const primeraObra = obrasDeGaleria[0];
        const coverImg = primeraObra ? primeraObra.img : '';

        return h('div', { 
          class: 'galeria-card-pro',
          style: 'background: #ffffff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 20px; text-align: center; cursor: pointer; box-shadow: 0 10px 25px rgba(0,0,0,0.05); transition: transform 0.3s ease, box-shadow 0.3s ease;',
          onclick: () => { T.galeriaActiva = gName; render(); },
          onmouseenter: e => { e.currentTarget.style.transform = 'translateY(-6px)'; e.currentTarget.style.boxShadow = '0 18px 36px rgba(2, 132, 199, 0.15)'; },
          onmouseleave: e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 10px 25px rgba(0,0,0,0.05)'; }
        },
          coverImg ? h('div', { style: 'height: 180px; overflow: hidden; border-radius: 10px; margin-bottom: 14px; background: #f1f5f9;' }, h('img', { src: coverImg, style: 'width:100%; height:100%; object-fit:cover;' })) : null,
          h('h3', { style: 'font-family: var(--disp); font-size: 16px; font-weight: 800; color: #0f172a; letter-spacing: 0.1em; margin-bottom: 6px;' }, gName),
          h('p', { style: 'font-size: 12px; color: #0284c7; font-weight: 700; text-transform: uppercase;' }, count + (count === 1 ? ' OBRA' : ' OBRAS'))
        );
      })
    );

    grid.append(galGrid);
    return;
  }

  // Si HAY una galería seleccionada en T.galeriaActiva:
  const obrasDeGaleria = lista.filter(w => (w.gallery || 'GALERÍA I').toUpperCase() === T.galeriaActiva.toUpperCase());

  // Botón para regresar al menú de Galerías
  const backBar = h('div', { style: 'grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; background: #f0f9ff; border: 1px solid #bae6fd; padding: 12px 20px; border-radius: 12px; margin-bottom: 16px;' },
    h('button', { 
      class: 'btn', 
      style: 'font-weight: 700; background: #ffffff; border: 1px solid #0284c7; color: #0284c7; padding: 6px 16px; border-radius: 20px; cursor: pointer;',
      onclick: () => { T.galeriaActiva = null; render(); }
    }, '← VOLVER A GALERÍAS'),
    h('h3', { style: 'font-family: var(--disp); font-size: 14px; font-weight: 800; color: #0284c7; margin: 0;' }, T.galeriaActiva + ' (' + obrasDeGaleria.length + ' OBRAS)')
  );

  grid.append(backBar);

  if (!obrasDeGaleria.length) {
    grid.append(h('div', { class: 'empty', style: 'grid-column: 1 / -1;' }, h('b', null, 'SIN OBRAS'), 'Esta galería aún no contiene obras.'));
    return;
  }

  [...obrasDeGaleria].sort((a, b) => (b.created || 0) - (a.created || 0)).forEach((w, i) => {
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
    grid.append(h('article', { class: 'work', style: '--i:' + i }, persp, cap));
  });
}
T.cardEl = cardEl; T.render = render;
})(window.TCG);
