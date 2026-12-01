/* MODO ADMINISTRADOR - RECONSTRUCCIÓN V5 CON DETALLES DE IMAGEN, ANIMACIÓN 3D FLUIDA Y GALERÍA EN COLUMNA DERECHA */
(function (T) {
'use strict';
const { $, h, clamp, toast, modal, closeModals, safeUrl, nextTick, hex, unhex, hashPw } = T;
let bar = null;

function enterAdmin() { T.admin = true; try { localStorage.setItem(T.SS, '1'); } catch(e){} buildBar(); T.render(); }
function exitAdmin() { T.admin = false; try { localStorage.removeItem(T.SS); } catch(e){} if(bar) bar.remove(); bar = null; document.body.classList.remove('is-admin'); closeModals(); T.render(); }

function bindPreviewTilt(stage, card) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let tx = 0, ty = 0, x = 0, y = 0, vx = 0, vy = 0;
  let hovering = false, raf = 0, previous = 0;
  const animate = now => {
    const dt = Math.min(0.05, Math.max(0.001, (now - previous) / 1000));
    previous = now;
    vx += (90 * (tx - x) - 12 * vx) * dt;
    vy += (90 * (ty - y) - 12 * vy) * dt;
    x += vx * dt;
    y += vy * dt;

    if (!hovering && Math.abs(x) < 0.004 && Math.abs(y) < 0.004 && Math.abs(vx) < 0.01 && Math.abs(vy) < 0.01) {
      card.style.transform = '';
      card.style.boxShadow = '';
      raf = 0;
      return;
    }

    card.style.transform = `rotateX(${(-y * 14).toFixed(2)}deg) rotateY(${(x * 14).toFixed(2)}deg) scale(${(1 + .04 * (hovering ? 1 : Math.abs(x) + Math.abs(y) > .05 ? 1 : 0)).toFixed(3)})`;
    card.style.boxShadow = `${(-x * 18).toFixed(1)}px ${(22 - y * 14).toFixed(1)}px 44px var(--sh2), 0 0 0 1px rgba(var(--acc-rgb),.5)`;
    raf = requestAnimationFrame(animate);
  };
  const start = () => {
    if (!raf) {
      previous = performance.now();
      raf = requestAnimationFrame(animate);
    }
  };
  const move = event => {
    if (event.pointerType === 'touch' && !hovering && event.buttons === 0) return;
    const rect = stage.getBoundingClientRect();
    tx = clamp(((event.clientX - rect.left) / rect.width - .5) * 2, -1, 1);
    ty = clamp(((event.clientY - rect.top) / rect.height - .5) * 2, -1, 1);
    hovering = true;
    start();
  };
  const leave = () => {
    tx = 0;
    ty = 0;
    hovering = false;
    start();
  };

  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerdown', move);
  stage.addEventListener('pointerleave', leave);
  stage.addEventListener('pointercancel', leave);
  stage.addEventListener('pointerup', event => { if (event.pointerType === 'touch') leave(); });
}

async function resetPassword() {
  if (!T.admin) return;
  const confirmRes = confirm('¿Estás seguro de querer restablecer el administrador?\n\nEsto generará un nuevo token de administración.');
  if (!confirmRes) return;

  try {
    const res = await fetch(window.location.origin + '/api/auth/reset');
    const tokenData = await res.text();

    const download = (name, text) => {
      const blob = new Blob([text], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      a.remove();
      // return blob.size para mostrar tamaño en toast
      return blob.size;
    };

    toast('Token listo para descarga');
    await new Promise(r => setTimeout(r, 300));
    const size = download('admin-reset-token.txt', tokenData);
    toast(`Token descargado (${(size / 1024).toFixed(1)} KB). Guárdalo en .env en la variable ADMIN_TOKEN para usarlo como contraseña.`);

    // También descargar el JSON con las obras para que se pueda publicar
    try {
      const anotherRes = await fetch(window.location.origin + '/api/exportWorks');
      const jsonBlob = await anotherRes.blob();
      const a2 = document.createElement('a');
      a2.href = URL.createObjectURL(jsonBlob);
      a2.download = 'obras-f.json';
      a2.click();
      a2.remove();
      toast('Obras sincronizadas descargadas como base de publicación');
    } catch (e2) {
      console.error('Error al descargar obras.json:', e2);
    }
  } catch (e) {
    toast('Error al generar token. Verifica que el servidor esté ejecutándose.');
    console.error(e);
  }
}

function buildBar() {
  if (bar) bar.remove();
  document.body.classList.add('is-admin');
  bar = h('div', { class: 'abar' },
    h('span', { class: 'lbl' }, h('em', null, 'MODO ADMINISTRADOR')),
    h('button', { class: 'btn main', onclick: () => editor(null) }, 'SUBIR OBRA'),
    h('button', { class: 'btn', onclick: () => exitAdmin() }, 'SALIR'));
  document.body.append(bar);
}

async function promptLogin() {
  closeModals();
  const pw = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Contraseña', style: 'width: 100%; box-sizing: border-box;' });
  const msg = h('p', { class: 'msg' });
  const go = h('button', { class: 'btn main' }, 'ENTRAR');
  const run = async () => {
    msg.className = 'msg'; msg.textContent = 'Verificando…';
    try {
      const apiRes = await fetch(window.location.origin + '/api/auth/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw.value })
      });
      const res = await apiRes.json();
      if (apiRes.ok && res.ok) { m.close(); enterAdmin(); toast('¡Bienvenido!'); }
      else msg.textContent = res.error || 'Contraseña incorrecta.';
    } catch (e) { msg.textContent = 'Error de conexión.'; }
    go.disabled = false;
  };
  go.onclick = run; pw.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  const m = modal({ title: 'Acceso Administrador', body: [h('div', { class: 'fld' }, pw), msg], actions: [go] });
  setTimeout(() => pw.focus(), 50);
}

function editor(orig) {
  if (!T.admin) return;
  const isNew = !orig;

  let m = orig ? JSON.parse(JSON.stringify(orig)) : {
    title: '', desc: '', img: '', gallery: '', category: '',
    paper: '', state: '', premium: false, holoEffect: 'none', framePattern: 'none', techs: [],
    cats: [],
    materials: [], history: '', palette: []
  };
  if (!T.HOLO_EFFECTS.some(effect => effect.value === m.holoEffect)) {
    m.holoEffect = m.premium ? 'classic' : 'none';
  }
  if (!T.FRAME_PATTERNS.some(pattern => pattern.value === m.framePattern)) m.framePattern = 'none';
  if (!Array.isArray(m.cats)) {
    m.cats = m.category ? [m.category] : [];
  }

  let selectedColorSub = {};
  let md = null;
  let syncBackPreview = () => {};

  const normMat = s => String(s || '').trim().toUpperCase();

  const refresh = () => {
    if (md && md.el) {
      const bodyEl = md.el.querySelector('.modal-body-content');
      const bodyScroll = bodyEl ? bodyEl.scrollTop : 0;
      const modalScroll = md.el.scrollTop;
      const newLayout = renderLayout();
      if (bodyEl) {
        bodyEl.replaceWith(newLayout);
        const updatedBody = md.el.querySelector('.modal-body-content');
        if (updatedBody) updatedBody.scrollTop = bodyScroll;
        md.el.scrollTop = modalScroll;
      }
    }
  };

  const renderLayout = () => {
    const categoriesList = [
      "Grafito y Lápices",
      "Lápices de Colores",
      "Carboncillos",
      "Bolígrafos",
      "Estilógrafos",
      "Marcadores",
      "Técnica mixta"
    ];
    const svgNode = (tag, attrs) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      Object.entries(attrs).forEach(([name, value]) => node.setAttribute(name, value));
      return node;
    };
    const makeIconSvg = (...shapes) => {
      const icon = svgNode('svg', {
      viewBox: '0 0 24 24',
      class: 'category-icon-svg',
      'aria-hidden': 'true',
      focusable: 'false'
      });
      const stroke = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      icon.append(...shapes.map(([tag, attrs]) => svgNode(tag, { ...stroke, ...attrs })));
      return icon;
    };
    const categoryIcons = {
      "Grafito y Lápices": makeIconSvg(
        ['path', { d: 'm5 19 1.2-4.2L17.4 3.6a2.1 2.1 0 0 1 3 3L9.2 17.8 5 19Z' }],
        ['path', { d: 'm15.8 5.2 3 3' }],
        ['path', { d: 'M6.2 14.8 9.2 17.8' }]
      ),
      "Lápices de Colores": makeIconSvg(
        ['path', { d: 'm8 5 3 3-1 12H6L5 8l3-3Z' }],
        ['path', { d: 'M5.2 8h5.6M6.3 17h3.4' }],
        ['path', { d: 'm17 4 3 3-1 13h-4L14 7l3-3Z' }],
        ['path', { d: 'M14.2 7h5.6M15.3 17h3.4' }]
      ),
      "Carboncillos": makeIconSvg(
        ['path', { d: 'M8 4h5v12l-2.5 5L8 16V4Z' }],
        ['path', { d: 'M8 7h5M8 10h5' }],
        ['path', { d: 'M17 5h3v11l-1.5 4L17 16V5Z' }],
        ['path', { d: 'M17 8h3' }]
      ),
      "Bolígrafos": makeIconSvg(
        ['path', { d: 'm8 4 9 9-8.5 8.5L4 22l.5-4.5L13 9' }],
        ['path', { d: 'm11 7 6-6 6 6-6 6' }],
        ['path', { d: 'm4.5 17.5 4 4' }]
      ),
      "Estilógrafos": makeIconSvg(
        ['path', { d: 'M12 3 20 11 12 21 4 11l8-8Z' }],
        ['path', { d: 'M4 11h16M9 11l3 10 3-10' }],
        ['path', { d: 'M10 5 7 8M14 5l3 3' }]
      ),
      "Marcadores": makeIconSvg(
        ['path', { d: 'm8 4 4 4-7 11-2 1 1-3L8 4Z' }],
        ['path', { d: 'm8 4 3-3 4 4-3 3' }],
        ['path', { d: 'm17 7 4 4-7 9-3-3 6-10Z' }],
        ['path', { d: 'm17 7 2-3 4 4-2 3' }]
      ),
      "Técnica mixta": makeIconSvg(
        ['path', { d: 'M20.5 13.5A8.5 8.5 0 1 1 12 3.5c4.7 0 8.5 3.8 8.5 8.5 0 1.1-.9 2-2 2H17a2 2 0 0 0-2 2c0 1.1.9 2 2 2' }],
        ['circle', { cx: 8, cy: 10, r: 1 }],
        ['circle', { cx: 12, cy: 7, r: 1 }],
        ['circle', { cx: 16, cy: 10, r: 1 }],
        ['path', { d: 'm17 19 3-3 3 3-3 3-3-3Z' }]
      )
    };

    const paperSizes = [
      {
        value: "Canson XL Bristol - A4 (21 x 297 mm 160 g)",
        short: "A4",
        tooltip: "Canson XL Bristol · A4\n210 × 297 mm · 160 g",
        width: 26,
        height: 37,
        matches: value => /\bA4\b|210\s*x\s*297|21\s*x\s*29,7\s*cm/i.test(value || '')
      },
      {
        value: "Canson XL Mix Media - (178 x 254 mm 160 g)",
        short: "MIX",
        tooltip: "Canson XL Mix Media\n178 × 254 mm · 160 g",
        width: 24,
        height: 34,
        matches: value => /Mix Media|178\s*x\s*254/i.test(value || '')
      },
      {
        value: "Genérico - A5 148 x 210 mm 160g)",
        short: "A5",
        tooltip: "Papel genérico · A5\n148 × 210 mm · 160 g",
        width: 21,
        height: 30,
        matches: value => /\bA5\b|148\s*x\s*210/i.test(value || '')
      },
      {
        value: "Genérico - B5 - (176 x 250 mm  160g)",
        short: "B5",
        tooltip: "Papel genérico · B5\n176 × 250 mm · 160 g",
        width: 23,
        height: 33,
        matches: value => /\bB5\b|176\s*x\s*250/i.test(value || '')
      },
      {
        value: "Facia Opalina (216 x 279 mm  160g)",
        short: "OPALINA",
        tooltip: "Facia Opalina\n216 × 279 mm · 160 g",
        width: 28,
        height: 36,
        matches: value => /Opalina|216\s*x\s*279/i.test(value || '')
      }
    ];

    const statesList = [
      "Disponible",
      "Reservado",
      "En colección privada",
      "Sólo archivo digital"
    ];

    const galleriesList = ["GALERÍA I", "GALERÍA II", "GALERÍA III", "GALERÍA IV", "GALERÍA V", "GALERÍA VI", "GALERÍA VII"];

    // Helper for Image metadata format detection
    const getFormat = (url) => {
      const u = String(url || '').toLowerCase();
      if (u.includes('.png') || u.startsWith('data:image/png')) return 'PNG (.png)';
      if (u.includes('.webp') || u.startsWith('data:image/webp')) return 'WEBP (.webp)';
      if (u.includes('.gif') || u.startsWith('data:image/gif')) return 'GIF (.gif)';
      if (u.includes('.avif') || u.startsWith('data:image/avif')) return 'AVIF (.avif)';
      return 'JPEG (.jpg)';
    };

    // -------------------------------------------------------------
    // 1. COLUMNA IZQUIERDA: Título, URL Imagen, Miniatura Doble con Animación 3D e Info Detallada
    // -------------------------------------------------------------
    const titleInp = h('input', { 
      type: 'text', 
      value: m.title || '', 
      placeholder: 'Nombre / Título de la obra',
      oninput: e => { m.title = e.target.value; syncBackPreview(); }
    });

    const urlInp = h('input', { 
      type: 'text', 
      value: m.img || '', 
      placeholder: 'https://... o img/mi-obra.jpg',
      oninput: e => { m.img = e.target.value; refresh(); } 
    });

    // Miniaturas para el frente y el reverso
    const hasImg = !!m.img && safeUrl(m.img);
    const thumbCard = T.cardEl({ ...m, fit: 'contain' }, true);
    const thumbWrapper = h('div', { class: 'mini-thumb-wrapper' }, thumbCard.persp);

    const backPreviewTitle = h('strong', { class: 'back-preview-title' });
    const backPreviewState = h('span', { class: 'back-preview-state' });
    const backPreviewCardRows = h('div', { class: 'back-preview-card-rows' });
    const backPreviewPalette = h('div', { class: 'back-preview-palette' });
    const backCardMock = h('div', { class: 'back-preview-card' },
      h('span', { class: 'back-preview-label' }, 'VISTA TRASERA'),
      backPreviewTitle,
      backPreviewState,
      backPreviewCardRows,
      backPreviewPalette
    );
    const backPerspective = h('div', { class: 'persp back-preview-persp' }, backCardMock);
    const backThumbWrapper = h('div', { class: 'mini-thumb-wrapper', style: 'margin-top: 10px;' }, backPerspective);
    bindPreviewTilt(backPerspective, backCardMock);
    const backPreviewDetails = h('div', { class: 'imginfo-details back-preview-details' });

    // Detailed image info fields as requested
    const imgInfoBox = h('div', { class: 'imginfo-box-pro' },
      h('div', { style: 'display: flex; gap: 12px; align-items: center;' },
        thumbWrapper,
        h('div', { class: 'imginfo-details' },
          h('div', { class: 'tag-row-pro' },
            h('span', { class: 'tag-blue-pro' }, 'IMG'),
            h('span', { class: 'tag-blue-pro' }, 'FRENTE'),
            h('span', { class: hasImg ? 'status-green-pro' : 'sub-info-text' }, hasImg ? '• Activo' : '• Vacío')
          ),
          h('p', { class: 'info-txt-pro' }, h('b', null, 'Dimensiones: '), hasImg ? (m.dim || '473 x 640 px') : 'Sin datos'),
          h('p', { class: 'info-txt-pro' }, h('b', null, 'Kbyte: '), hasImg ? ((m.kb || 142) + ' KB') : '0 KB'),
          h('p', { class: 'info-txt-pro' }, h('b', null, 'Formato: '), hasImg ? getFormat(m.img) : 'Desconocido')
        )
      ),
      h('div', { style: 'display: flex; gap: 12px; align-items: center; margin-top: 10px; border-top: 1px solid rgba(0,0,0,0.06); padding-top: 10px;' },
        backThumbWrapper,
        backPreviewDetails
      )
    );

    const colLeftFields = h('div', { class: 'editor-left-fields' },
      h('div', { class: 'fld' }, h('label', null, 'TÍTULO'), titleInp),
      h('div', { class: 'fld' }, h('label', null, 'IMAGEN DE LA OBRA (URL)'), urlInp)
    );
    const colLeft = h('div', { class: 'col-left' },
      colLeftFields,
      imgInfoBox
    );

    // -------------------------------------------------------------
    // 2. COLUMNA DERECHA: Categorías (Múltiples), Papel, Estado, GALERÍA, Holográfico
    // -------------------------------------------------------------
    if (!Array.isArray(m.cats)) {
      m.cats = m.category ? [m.category] : [];
    }
    const catPillsRow = h('div', { class: 'mat-sub-pills-row', style: 'display:flex; flex-wrap:wrap; gap:6px;' },
      ...categoriesList.map(c => {
        const isSel = m.cats.includes(c);
        return h('button', {
          type: 'button',
          class: 'sub-option-pill category-icon-button' + (isSel ? ' active' : ''),
          'aria-label': c,
          'aria-pressed': isSel ? 'true' : 'false',
          'data-tooltip': c,
          onclick: (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (m.cats.includes(c)) {
              m.cats = m.cats.filter(x => x !== c);
            } else {
              m.cats.push(c);
            }
            m.category = m.cats[0] || '';
            refresh();
          }
        }, categoryIcons[c]);
      })
    );

    const paperButtons = [];
    const updatePaperSelection = () => paperButtons.forEach(({ button, paper }) => {
      const selected = paper.matches(m.paper);
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    const paperSelect = h('div', {
      class: 'paper-size-options',
      role: 'group',
      'aria-label': 'Tamaño de papel'
    }, ...paperSizes.map(paper => {
      const button = h('button', {
        type: 'button',
        class: 'paper-size-option',
        'aria-label': paper.tooltip.replace('\n', ', '),
        'aria-pressed': 'false',
        'data-tooltip': paper.tooltip,
        onclick: () => {
          m.paper = paper.value;
          updatePaperSelection();
          syncBackPreview();
        }
      },
        h('span', {
          class: 'paper-sheet-icon',
          style: `--sheet-width:${paper.width}px; --sheet-height:${paper.height}px;`
        }),
        h('span', { class: 'paper-size-caption' }, paper.short)
      );
      paperButtons.push({ button, paper });
      return button;
    }));
    updatePaperSelection();

    const createIconChoiceGroup = (values, label, iconFor, getSelected, onSelect, buttonClass) => {
      const choices = [];
      const updateSelection = () => choices.forEach(({ button, value }) => {
        const selected = getSelected() === value;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      const group = h('div', {
        class: 'icon-choice-row',
        role: 'group',
        'aria-label': label
      }, ...values.map((value, index) => {
        const selected = getSelected() === value;
        const button = h('button', {
          type: 'button',
          class: `sub-option-pill category-icon-button ${buttonClass}` + (selected ? ' active' : ''),
          'aria-label': value,
          'aria-pressed': String(selected),
          'data-tooltip': value,
          onclick: e => {
            e.preventDefault();
            e.stopPropagation();
            onSelect(value);
            updateSelection();
          }
        }, iconFor(value, index));
        choices.push({ button, value });
        return button;
      }));
      updateSelection();
      return group;
    };

    const stateIcons = ['🟢', '🔒', '🏛️', '🗄️'];
    const stateSelect = createIconChoiceGroup(
      statesList,
      'Estado',
      (value, index) => stateIcons[index],
      () => m.state,
      value => { m.state = value; syncBackPreview(); },
      'state-icon-button'
    );
    stateSelect.classList.add('state-icon-choice-row');

    const gallerySpineColors = ['#985e59', '#7790a3', '#758b76', '#a88a5b', '#8476a1', '#588b8c', '#9a6f80'];
    const galleryIcons = galleriesList.map((_, index) => {
      const icon = svgNode('svg', {
        viewBox: '0 0 48 112',
        class: 'gallery-spine-svg',
        'aria-hidden': 'true',
        focusable: 'false'
      });
      icon.append(
        svgNode('rect', { x: 6, y: 3, width: 36, height: 106, rx: 2, fill: '#151719', stroke: '#050607', 'stroke-width': 1.5 }),
        svgNode('path', { d: 'M8 5h3v102H8z', fill: gallerySpineColors[index], opacity: 0.72 }),
        svgNode('path', { d: 'M13 5v102M16 5v102', stroke: '#52575a', 'stroke-width': 0.7, opacity: 0.42 }),
        svgNode('path', { d: 'M6 19h36v4H6zM6 89h36v4H6z', fill: '#3b4043', stroke: '#08090a', 'stroke-width': 0.8 }),
        svgNode('path', { d: 'M18 7v100', stroke: '#ffffff', 'stroke-width': 0.5, opacity: 0.06 })
      );
      const volumeTitle = svgNode('text', {
        x: 24,
        y: 58,
        fill: '#e8e0d6',
        'font-family': 'Georgia, serif',
        'font-size': 11,
        'font-weight': 700,
        'letter-spacing': 0.8,
        'text-anchor': 'middle'
      });
      const romanNumeral = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][index];
      volumeTitle.textContent = romanNumeral;
      icon.append(volumeTitle);
      return icon;
    });
    const galSelect = createIconChoiceGroup(
      galleriesList,
      'Galería',
      (value, index) => galleryIcons[index],
      () => m.gallery,
      value => { m.gallery = value; syncBackPreview(); },
      'gallery-icon-button'
    );
    galSelect.classList.add('gallery-icon-choice-row');

    const holoOptions = T.HOLO_EFFECTS.map(effect =>
      h('option', { value: effect.value, selected: m.holoEffect === effect.value }, effect.label)
    );
    const holoSelect = h('select', {
      onchange: e => {
        m.holoEffect = e.target.value;
        m.premium = m.holoEffect !== 'none';
        refresh();
      }
    }, ...holoOptions);

    const framePatternOptions = T.FRAME_PATTERNS.map(pattern =>
      h('option', { value: pattern.value, selected: m.framePattern === pattern.value }, pattern.label)
    );
    const framePatternSelect = h('select', {
      onchange: e => { m.framePattern = e.target.value; refresh(); }
    }, ...framePatternOptions);

    // Switch style helper for patterns
    const createSwitch = (label, id, checked, onToggle) => {
      const sw = h('label', { class: 'sw' },
        h('input', { type: 'checkbox', checked: checked, onchange: e => onToggle(e.target.checked) }),
        h('div', { class: 'tr' }),
        h('span', { class: 't' }, label)
      );
      return sw;
    };

    const delanteSwitch = createSwitch('DELANTE', 'delante', m.framePatternPos === 'front', val => {
        m.framePatternPos = val ? 'front' : (m.framePatternPos === 'front' ? 'none' : m.framePatternPos);
        refresh();
    });

    const detrasSwitch = createSwitch('DETRÁS', 'detras', m.framePatternPos === 'back', val => {
        m.framePatternPos = val ? 'back' : (m.framePatternPos === 'back' ? 'none' : m.framePatternPos);
        refresh();
    });

    const statusGalleryFields = h('div', { class: 'editor-status-gallery-grid' },
      h('div', { class: 'fld' }, h('label', null, 'ESTADO'), stateSelect),
      h('div', { class: 'fld' }, h('label', null, 'GALERÍA'), galSelect)
    );
    const effectPatternFields = h('div', { class: 'editor-lower-options-grid' },
      h('div', { class: 'fld' },
        h('label', null, 'EFECTOS HOLOGRÁFICOS'),
        holoSelect
      ),
      h('div', { class: 'fld' },
        h('label', null, 'DISEÑO DE PATRÓN'),
        framePatternSelect
      )
    );
    const optionFields = h('div', { class: 'editor-right-option-groups' },
      statusGalleryFields,
      effectPatternFields
    );

    const colRight = h('div', { class: 'col-right' },
      h('div', { class: 'fld' }, h('label', null, 'CATEGORÍAS (SELECCIÓN MÚLTIPLE)'), catPillsRow),
      h('div', { class: 'fld' }, h('label', null, 'TAMAÑO DE PAPEL'), paperSelect),
      optionFields
    );

    // -------------------------------------------------------------
    // 3. SECCIÓN TÉCNICAS (CON PERSPECTIVA Y NODOS)
    // -------------------------------------------------------------
    const defaultTechs = ['Circulismo', 'Puntillismo', 'Rayado', 'Superposición', 'Achurado', 'Esfumado', 'Trama', 'Garabateo', 'Difumado', 'Escalonado', 'Esgrafiado', 'PERSPECTIVA'];
    const allTechList = [...new Set([...defaultTechs, ...(m.techs || [])])];
    const totalNodes = allTechList.length;

    const ns = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
    const svgLines = ns('svg');
    svgLines.setAttribute('class', 'tech-lines-svg');

    const nodesWrap = h('div', { class: 'tech-nodes-wrap' });

    const centerNode = h('div', { class: 'tech-center-node' },
      h('span', { class: 'tech-center-star' }, '✦'),
      h('span', { class: 'tech-center-label' }, 'TÉCNICA')
    );

    allTechList.forEach((techName, idx) => {
      const angle = (-90 + (idx * 360 / totalNodes)) * (Math.PI / 180);
      const xPct = 50 + 38 * Math.cos(angle);
      const yPct = 50 + 35 * Math.sin(angle);

      const isActive = (m.techs || []).includes(techName);

      if (isActive) {
        const line = ns('line');
        line.setAttribute('x1', '50%');
        line.setAttribute('y1', '50%');
        line.setAttribute('x2', xPct + '%');
        line.setAttribute('y2', yPct + '%');
        line.setAttribute('stroke', '#0284c7');
        line.setAttribute('stroke-width', '2.5');
        line.setAttribute('stroke-dasharray', '4 4');
        svgLines.append(line);
      }

      const nodeBtn = h('button', {
        type: 'button',
        class: 'radial-node-btn' + (isActive ? ' active' : ''),
        style: `left:${xPct.toFixed(1)}%; top:${yPct.toFixed(1)}%;`,
        onclick: () => {
          m.techs = isActive ? m.techs.filter(x => x !== techName) : [...(m.techs || []), techName];
          refresh();
        }
      }, h('span', { class: 'port-dot' }), techName);

      nodesWrap.append(nodeBtn);
    });

    const radialCanvas = h('div', { class: 'tech-radial-container' },
      svgLines,
      centerNode,
      nodesWrap
    );

    const customTechInp = h('input', {
      type: 'text',
      class: 'custom-tech-input',
      placeholder: '+ Añadir nuevo nodo personalizado... (presiona Enter)'
    });

    const addCustomTech = () => {
      const val = customTechInp.value.trim();
      if (val && !m.techs.includes(val)) {
        m.techs.push(val);
        customTechInp.value = '';
        refresh();
      }
    };

    customTechInp.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); addCustomTech(); }
    };

    const addTechBtn = h('button', {
      type: 'button',
      class: 'btn-add-circle',
      title: 'Añadir nodo personalizado',
      onclick: addCustomTech
    }, '+');

    const customTechRow = h('div', { class: 'custom-tech-row' },
      customTechInp,
      addTechBtn
    );

    const techSection = h('div', { class: 'col-full' },
      h('div', { class: 'tech-box-pro' },
        h('div', { class: 'tech-header-pro' },
          h('label', { class: 'sec-title-pro' }, 'TÉCNICAS'),
          h('div', { style: 'display:flex; gap:12px; align-items:center;' },
            h('span', { class: 'badge-cyan-pro' }, (m.techs || []).length + ' nodos conectados'),
            h('button', { 
              type: 'button', 
              class: 'btn-link-pro', 
              onclick: () => { m.techs = []; refresh(); } 
            }, 'Desconectar todos')
          )
        ),
        radialCanvas,
        h('p', { class: 'graph-sub-pro' }, 'Arrastra el conector de la orilla para unir con línea imantada · Arrastra la etiqueta para mover'),
        customTechRow
      )
    );

    // -------------------------------------------------------------
    // 4. SECCIÓN TONALIDADES | FAMILIAS DE COLOR | CÓDIGOS DE COLOR | VALORES HEX
    // -------------------------------------------------------------
    const materialData = {
      "Grafito y Lápices": {
        presetName: "LÁPIZ",
        icon: "✏️",
        options: ["2H", "H", "HB", "B", "2B", "4B", "6B", "8B", "10B", "12B"]
      },
      "Carboncillos": {
        presetName: "CARBONCILLO",
        icon: "🖤",
        options: ["2-4 mm", "3-6 mm", "5-7 mm", "7-9 mm", "10-12 mm", "12-14 mm"]
      },
      "Estilógrafos": {
        presetName: "ESTILÓGRAFO",
        icon: "🖊️",
        options: [
          "003: 0.15 mm", "005: 0.20 mm", "01: 0.25 mm", "02: 0.30 mm", 
          "03: 0.35 mm", "04: 0.40 mm", "05: 0.45 mm", "08: 0.50 mm", 
          "10: 0.60 mm", "12: 0.70 mm"
        ]
      },
      "Lápices de Colores": {
        presetName: "COLORES",
        icon: "🎨",
        colors: ["NEGRO", "BLANCO", "ROJO", "VERDE", "AZUL", "ROSA", "AMARILLO", "CAFE", "NARANJA", "MAGENTA"],
        shades: {
          "NEGRO": ["NEGRO (Base)", "Negro carbón", "Negro humo", "Negro intenso"],
          "BLANCO": ["BLANCO (Base)", "Blanco puro", "Blanco tiza", "Blanco titanio"],
          "ROJO": ["ROJO (Base)", "Rojo carmín", "Rojo escarlata", "Rojo bermellón"],
          "VERDE": ["VERDE (Base)", "Verde esmeralda", "Verde oliva", "Verde bosque"],
          "AZUL": ["AZUL (Base)", "Azul cobalto", "Azul ultramar", "Azul marino"],
          "ROSA": ["ROSA (Base)", "Rosa chicle", "Rosa pastel", "Rosa magenta"],
          "AMARILLO": ["AMARILLO (Base)", "Amarillo limón", "Amarillo oro", "Amarillo ocre"],
          "CAFE": ["CAFE (Base)", "Siena tostada", "Sombra tostada", "Marrón chocolate"],
          "NARANJA": ["NARANJA (Base)", "Naranja neón", "Naranja calabaza", "Naranja coral"],
          "MAGENTA": ["MAGENTA (Base)", "Magenta puro", "Magenta violáceo", "Magenta fucsia"]
        }
      },
      "Bolígrafos": {
        presetName: "BOLÍGRAFO",
        icon: "✒️",
        colors: ["NEGRO", "BLANCO", "ROJO", "VERDE", "AZUL", "ROSA", "AMARILLO", "CAFE", "NARANJA", "MAGENTA"],
        shades: {
          "NEGRO": ["NEGRO (Base)", "Negro carbón", "Negro humo", "Negro intenso"],
          "BLANCO": ["BLANCO (Base)", "Blanco puro", "Blanco tiza", "Blanco titanio"],
          "ROJO": ["ROJO (Base)", "Rojo carmín", "Rojo escarlata", "Rojo bermellón"],
          "VERDE": ["VERDE (Base)", "Verde esmeralda", "Verde oliva", "Verde bosque"],
          "AZUL": ["AZUL (Base)", "Azul cobalto", "Azul ultramar", "Azul marino"],
          "ROSA": ["ROSA (Base)", "Rosa chicle", "Rosa pastel", "Rosa magenta"],
          "AMARILLO": ["AMARILLO (Base)", "Amarillo limón", "Amarillo oro", "Amarillo ocre"],
          "CAFE": ["CAFE (Base)", "Siena tostada", "Sombra tostada", "Marrón chocolate"],
          "NARANJA": ["NARANJA (Base)", "Naranja neón", "Naranja calabaza", "Naranja coral"],
          "MAGENTA": ["MAGENTA (Base)", "Magenta puro", "Magenta violáceo", "Magenta fucsia"]
        }
      },
      "Marcadores": {
        presetName: "MARCADORES",
        icon: "🖍️",
        colors: ["NEGRO", "BLANCO", "ROJO", "VERDE", "AZUL", "ROSA", "AMARILLO", "CAFE", "NARANJA", "MAGENTA"],
        shades: {
          "NEGRO": ["NEGRO (Base)", "Negro carbón", "Negro humo", "Negro intenso"],
          "BLANCO": ["BLANCO (Base)", "Blanco puro", "Blanco tiza", "Blanco titanio"],
          "ROJO": ["ROJO (Base)", "Rojo carmín", "Rojo escarlata", "Rojo bermellón"],
          "VERDE": ["VERDE (Base)", "Verde esmeralda", "Verde oliva", "Verde bosque"],
          "AZUL": ["AZUL (Base)", "Azul cobalto", "Azul ultramar", "Azul marino"],
          "ROSA": ["ROSA (Base)", "Rosa chicle", "Rosa pastel", "Rosa magenta"],
          "AMARILLO": ["AMARILLO (Base)", "Amarillo limón", "Amarillo oro", "Amarillo ocre"],
          "CAFE": ["CAFE (Base)", "Siena tostada", "Sombra tostada", "Marrón chocolate"],
          "NARANJA": ["NARANJA (Base)", "Naranja neón", "Naranja calabaza", "Naranja coral"],
          "MAGENTA": ["MAGENTA (Base)", "Magenta puro", "Magenta violáceo", "Magenta fucsia"]
        }
      },
      "Técnica mixta": {
        presetName: "TÉCNICA MIXTA",
        icon: "🎨",
        options: ["Acuarela", "Acrílico", "Óleo", "Tinta china", "Pastel", "Gouache"]
      }
    };

    const getCatConfig = (catName) => {
      if (!catName) return null;
      const target = normMat(catName);
      for (const key in materialData) {
        if (normMat(key) === target) return materialData[key];
      }
      return null;
    };

    const activeCats = m.cats && m.cats.length ? m.cats : (m.category ? [m.category] : []);
    let subOptionsSections = [];

    activeCats.forEach(catName => {
      const catConfig = getCatConfig(catName);
      if (!catConfig) return;

      if (catConfig.options) {
        subOptionsSections.push(
          h('div', { class: 'mat-sub-options-box', style: 'margin-bottom:12px; border-bottom:1px solid rgba(255,255,255,0.08); padding-bottom:10px;' },
            h('div', { class: 'mat-sub-title' }, (catName || '').toUpperCase() + ' · OPCIONES / MEDIDAS'),
            h('div', { class: 'mat-sub-pills-row' },
              ...catConfig.options.map(opt => {
                const isActive = (m.materials || []).some(x => normMat(x) === normMat(opt));
                return h('button', {
                  type: 'button',
                  class: 'sub-option-pill' + (isActive ? ' active' : ''),
                  onclick: (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!Array.isArray(m.materials)) m.materials = [];
                    const idx = m.materials.findIndex(x => normMat(x) === normMat(opt));
                    if (idx >= 0) {
                      m.materials.splice(idx, 1);
                    } else {
                      m.materials.push(opt);
                    }
                    refresh();
                  }
                }, opt);
              })
            )
          )
        );
      } else if (catConfig.colors) {
        if (!selectedColorSub[catName]) selectedColorSub[catName] = catConfig.colors[0];
        const activeColSub = selectedColorSub[catName];

        const colorPills = catConfig.colors.map(col => {
          const isColSelected = activeColSub === col;
          const hasInMat = (m.materials || []).some(x => normMat(x).includes(normMat(col)));
          return h('button', {
            type: 'button',
            class: 'sub-option-pill' + (isColSelected ? ' active' : '') + (hasInMat ? ' selected' : ''),
            onclick: (e) => {
              e.preventDefault();
              e.stopPropagation();
              selectedColorSub[catName] = col;
              refresh();
            }
          }, col + ' •');
        });

        const currentShades = (catConfig.shades && catConfig.shades[activeColSub]) ? catConfig.shades[activeColSub] : [activeColSub];

        const shadePills = currentShades.map(sh => {
          const isActive = (m.materials || []).some(x => normMat(x) === normMat(sh));
          return h('button', {
            type: 'button',
            class: 'sub-option-pill' + (isActive ? ' active' : ''),
            onclick: (e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!Array.isArray(m.materials)) m.materials = [];
              const idx = m.materials.findIndex(x => normMat(x) === normMat(sh));
              if (idx >= 0) {
                m.materials.splice(idx, 1);
              } else {
                m.materials.push(sh);
              }
              refresh();
            }
          }, sh);
        });

        subOptionsSections.push(
          h('div', { class: 'mat-sub-options-box', style: 'margin-bottom:12px; border-bottom:1px solid rgba(255,255,255,0.08); padding-bottom:10px;' },
            h('div', { class: 'mat-sub-title' }, (catName || '').toUpperCase() + ' · COLORES'),
            h('div', { class: 'mat-sub-pills-row' }, ...colorPills),
            h('div', { class: 'mat-sub-title', style: 'margin-top:8px;' }, activeColSub + ' · TONALIDADES'),
            h('div', { class: 'mat-sub-pills-row' }, ...shadePills)
          )
        );
      }
    });

    const activeTagsBox = h('div', { class: 'mat-active-tags-box' },
      (m.materials && m.materials.length)
        ? m.materials.map(mat => h('span', { class: 'chip-mat-pro' },
            mat,
            h('b', { 
              onclick: e => { 
                e.stopPropagation(); 
                m.materials = m.materials.filter(x => normMat(x) !== normMat(mat)); 
                refresh(); 
              } 
            }, '×')
          ))
        : h('span', { style: 'font-size:12px; color:#94a3b8; font-style:italic;' }, 'Sin elementos seleccionados')
    );

    const matInput = h('input', {
      type: 'text',
      placeholder: 'Otro material personalizado... (Enter o botón)'
    });

    const addMat = () => {
      const val = matInput.value.trim();
      if (val && !m.materials.some(x => normMat(x) === normMat(val))) {
        m.materials.push(val);
        matInput.value = '';
        refresh();
      }
    };

    matInput.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); addMat(); }
    };

    const addMatBtn = h('button', {
      type: 'button',
      class: 'btn-add-pro',
      onclick: (e) => {
        e.preventDefault();
        addMat();
      }
    }, '+ Agregar');

    const matSection = h('div', { class: 'col-full' },
      h('div', { class: 'mat-box-pro' },
        h('label', { class: 'sec-title-pro' }, 'TONALIDADES | FAMILIAS DE COLOR | CÓDIGOS DE COLOR | VALORES HEX'),
        (subOptionsSections && subOptionsSections.length) ? h('div', null, ...subOptionsSections) : h('div', { style: 'font-size:12px; color:#64748b; font-style:italic; padding:6px 0;' }, 'Selecciona una o más CATEGORÍAS arriba para desplegar sus tonalidades u opciones correspondientes.'),
        activeTagsBox,
        h('div', { class: 'add-mat-row-pro' }, matInput, addMatBtn)
      )
    );

    // -------------------------------------------------------------
    // 5. SECCIÓN HISTORIA
    // -------------------------------------------------------------
    const historySection = null;

    // -------------------------------------------------------------
    // 6. SECCIÓN PALETA DE COLORES
    // -------------------------------------------------------------
    const palContainer = h('div', { class: 'pal-swatches-grid' });
    const renderPal = () => {
      const swatches = (m.palette || []).map((c, i) => {
        const hexVal = typeof c === 'string' ? c : (c.c || '#ffffff');
        return h('div', { class: 'swatch-box-pro' },
          h('span', { class: 'swatch-color-pro', style: 'background:' + hexVal }),
          h('input', { 
            type: 'text', 
            value: hexVal, 
            oninput: e => {
              const val = e.target.value;
              if (typeof m.palette[i] === 'string') m.palette[i] = val; 
              else m.palette[i].c = val;
              syncBackPreview();
            } 
          }),
          h('b', { onclick: () => { m.palette.splice(i, 1); refresh(); } }, '×')
        );
      });

      swatches.push(h('button', { 
        type: 'button', 
        class: 'btn-add-color-pro', 
        onclick: () => { m.palette.push('#ffffff'); refresh(); } 
      }, '+ Color'));

      palContainer.replaceChildren(...swatches);
    };
    renderPal();

    const presetsRowCol = h('div', { class: 'presets-row-pro' },
      h('span', null, 'Presets:'),
      ...[
        { name: 'Cyan Neon', palette: ['#0ea5e9', '#06b6d4', '#38bdf8', '#0284c7'] },
        { name: 'Matrix', palette: ['#15803d', '#22c55e', '#4ade80', '#166534'] },
        { name: 'Synthwave', palette: ['#ec4899', '#8b5cf6', '#06b6d4', '#f43f5e'] },
        { name: 'Solar', palette: ['#f59e0b', '#d97706', '#fef08a', '#ea580c'] },
        { name: 'Void', palette: ['#0f172a', '#334155', '#475569', '#64748b'] }
      ].map(p => h('button', {
        type: 'button',
        class: 'btn-preset-pro',
        onclick: () => { m.palette = [...p.palette]; refresh(); }
      }, p.name)),
      h('button', {
        type: 'button',
        class: 'btn-extract-pro',
        onclick: async (e) => {
          if (!m.img) { toast('Introduce primero la URL de la imagen.'); return; }
          e.target.textContent = 'Extrayendo...';
          const extracted = await T.extraerPaleta(m.img);
          if (extracted && extracted.length) {
            m.palette = extracted.map(x => typeof x === 'string' ? x : x.c);
            refresh();
          } else {
            toast('No se pudo extraer paleta de esta URL.');
          }
          e.target.textContent = '⚡ Extraer de imagen';
        }
      }, '⚡ Extraer de imagen')
    );

    const paletteSection = h('div', { class: 'col-full' },
      h('div', { class: 'fld' },
        h('label', null, 'PALETA DE COLORES'),
        palContainer,
        presetsRowCol,
        h('small', { class: 'sub-info-text' }, 'Haz clic en los colores para editar o añade nuevos tonos.')
      )
    );

    // Helper para secciones colapsables
    const createCollapsibleSection = (title, content, defaultOpen = true) => {
      let isOpen = defaultOpen;
      const contentHost = h('div', { class: 'collapsible-content', style: isOpen ? '' : 'display: none;' }, content);
      const icon = h('span', { style: 'font-size: 10px; transition: transform 0.2s;' }, isOpen ? '▼' : '►');
      const header = h('div', { 
        class: 'collapsible-header', 
        style: 'display: flex; justify-content: space-between; align-items: center; cursor: pointer; padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.1); margin-bottom: 10px; user-select: none;',
        onclick: () => {
          isOpen = !isOpen;
          contentHost.style.display = isOpen ? 'block' : 'none';
          icon.textContent = isOpen ? '▼' : '►';
        }
      }, h('label', { class: 'sec-title-pro', style: 'margin:0; cursor:pointer;' }, title), icon);

      return h('div', { class: 'collapsible-section' }, header, contentHost);
    };

    syncBackPreview = () => {
      const categories = m.cats && m.cats.length ? m.cats : (m.category ? [m.category] : []);
      const techniques = Array.isArray(m.techs) ? m.techs : [];
      const materials = Array.isArray(m.materials) ? m.materials : [];
      const palette = Array.isArray(m.palette) ? m.palette : [];
      const paletteColors = palette.map(color => {
        const value = typeof color === 'string' ? color : (color && color.c) || '';
        return /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value) ? value : '#ffffff';
      });
      const concise = values => values.length > 2
        ? values.slice(0, 2).join(', ') + ' +' + (values.length - 2)
        : values.join(', ') || 'Sin seleccionar';
      const cardRows = [
        ['CATEGORÍA', categories],
        ['TÉCNICAS', techniques],
        ['MATERIALES', materials],
        ['PAPEL', m.paper ? [m.paper] : []]
      ];
      const detailRows = [
        ['Título', m.title || 'Sin título'],
        ['Estado', m.state || 'Sin definir'],
        ['Categorías', categories.join(' · ') || 'Sin seleccionar'],
        ['Técnicas', techniques.join(' · ') || 'Sin seleccionar'],
        ['Materiales', materials.join(' · ') || 'Sin seleccionar'],
        ['Tipo de papel', m.paper || 'Sin seleccionar'],
        ['Galería', m.gallery || 'Sin seleccionar'],
        ['Paleta', paletteColors.join(' · ') || 'Sin colores']
      ];

      backPreviewTitle.textContent = m.title || 'Sin título';
      backPreviewState.textContent = m.state || 'Estado sin definir';
      backPreviewCardRows.replaceChildren(...cardRows.map(([label, values]) =>
        h('div', { class: 'back-preview-card-row' },
          h('b', null, label),
          h('span', null, concise(values))
        )
      ));
      backPreviewPalette.replaceChildren(
        h('b', null, 'PALETA'),
        ...paletteColors.slice(0, 8).map(color =>
          h('i', { class: 'back-preview-swatch', style: 'background-color:' + color })
        ),
        ...(paletteColors.length > 8
          ? [h('span', { class: 'back-preview-more' }, '+' + (paletteColors.length - 8))]
          : [])
      );
      backPreviewDetails.replaceChildren(
        h('div', { class: 'tag-row-pro' },
          h('span', { class: 'tag-blue-pro' }, 'CONTENIDO'),
          h('span', { class: 'status-green-pro' }, '• Vista previa dinámica')
        ),
        ...detailRows.map(([label, value]) =>
          h('p', { class: 'back-info-item' }, h('b', null, label), h('span', null, value))
        )
      );
    };
    syncBackPreview();

    return h('div', { class: 'modal-body-content' },
      h('div', { class: 'editor-grid-top' }, colLeft, colRight),
      techSection,
      matSection,
      paletteSection
    );
  };

  const saveBtn = h('button', { 
    type: 'button', 
    class: 'btn main', 
    onclick: () => {
      if (!m.title.trim()) { toast('Por favor introduce el título de la obra.'); return; }
      if (orig) {
        const idx = T.DB.works.findIndex(x => x.id === orig.id);
        if (idx >= 0) T.DB.works[idx] = m;
      } else {
        m.id = 'work-' + Date.now();
        T.DB.works.unshift(m);
      }
      T.persist();
      md.close();
      T.render();
      toast('Obra guardada correctamente.');
    } 
  }, 'GUARDAR');

  const cancelBtn = h('button', { 
    type: 'button', 
    class: 'btn', 
    onclick: () => md.close() 
  }, 'CANCELAR');

  const delBtn = orig ? h('button', { 
    type: 'button', 
    class: 'btn danger', 
    onclick: () => {
      T.DB.works = T.DB.works.filter(x => x.id !== orig.id);
      T.persist();
      md.close();
      T.render();
      toast('Obra eliminada.');
    } 
  }, 'ELIMINAR') : null;

  const resetPwBtn = orig ? h('button', { 
    type: 'button', 
    class: 'btn danger', 
    onclick: () => {
      resetPassword();
      md.close();
    } 
  }, 'RESET ADMIN') : null;

  md = modal({
    title: isNew ? 'SUBIR OBRA' : 'EDITAR OBRA',
    wide: true,
    body: [renderLayout()],
    actions: [delBtn, resetPwBtn, cancelBtn, saveBtn].filter(Boolean)
  });
}

T.editor = editor;
window.openAdminLogin = promptLogin;

document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem(T.SS) === '1') enterAdmin();
  const yr = document.getElementById('yr');
  if (yr) {
    yr.style.cursor = 'pointer';
    yr.style.userSelect = 'none';
    yr.title = 'Acceso Administrador';
    yr.addEventListener('click', (e) => {
      e.preventDefault();
      promptLogin();
    });
  }
});

addEventListener('keydown', e => {
  // Cambio a Alt + A para evitar conflictos con busqueda del sistema
  if (e.altKey && e.code === 'KeyA') {
    e.preventDefault();
    T.admin ? exitAdmin() : promptLogin();
  }
}, true);

})(window.TCG);
