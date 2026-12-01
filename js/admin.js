/* MODO ADMINISTRADOR - RECONSTRUCCIÓN V5 CON DETALLES DE IMAGEN, ANIMACIÓN 3D FLUIDA Y GALERÍA EN COLUMNA DERECHA */
(function (T) {
'use strict';
const { $, h, clamp, toast, modal, closeModals, safeUrl, nextTick, hex, unhex, hashPw } = T;
let bar = null;

function enterAdmin() { T.admin = true; try { localStorage.setItem(T.SS, '1'); } catch(e){} buildBar(); T.render(); }
function exitAdmin() { T.admin = false; try { localStorage.removeItem(T.SS); } catch(e){} if(bar) bar.remove(); bar = null; document.body.classList.remove('is-admin'); closeModals(); T.render(); }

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

    const paperTypesList = [
      "Canson XL Bristol - A4 (21 x 297 mm 160 g)",
      "Canson XL Mix Media - (178 x 254 mm 160 g)",
      "Genérico - A5 148 x 210 mm 160g)",
      "Genérico - B5 - (176 x 250 mm  160g)",
      "Facia Opalina (216 x 279 mm  160g)"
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
      oninput: e => { m.title = e.target.value; } 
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

    // Miniatura simulada del reverso (Ficha técnica)
    const backCardMock = h('div', { class: 'card prem bback', style: 'width: 130px; height: 180px; position: relative; border-radius: 10px; overflow: hidden; background: #1a1a1e; border: 1px solid rgba(255,255,255,0.2); display: flex; flex-direction: column; justify-content: space-between; padding: 12px; box-sizing: border-box;' },
      h('div', { style: 'font-size: 8px; color: #d97706; font-family: var(--disp); letter-spacing: 0.1em;' }, '✦ FICHA ✦'),
      h('div', { style: 'font-size: 11px; font-weight: bold; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;' }, m.title || 'Sin título'),
      h('div', { style: 'font-size: 8px; color: #94a3b8;' }, m.year || '2026'),
      h('div', { style: 'font-size: 8px; color: #0284c7; text-align: center; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 4px;' }, m.gallery || 'GALERÍA I')
    );
    const backThumbWrapper = h('div', { class: 'mini-thumb-wrapper', style: 'margin-top: 10px;' }, backCardMock);

    // Detailed image info fields as requested
    const imgInfoBox = h('div', { class: 'imginfo-box-pro', style: 'flex-direction: column; align-items: stretch;' },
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
        h('div', { class: 'imginfo-details' },
          h('div', { class: 'tag-row-pro' },
            h('span', { class: 'tag-blue-pro' }, 'FICHA'),
            h('span', { class: 'tag-blue-pro' }, 'REVERSO'),
            h('span', { class: 'status-green-pro' }, '• Vista previa reverso')
          ),
          h('p', { class: 'info-txt-pro' }, h('b', null, 'Título: '), m.title || 'Sin título'),
          h('p', { class: 'info-txt-pro' }, h('b', null, 'Galería: '), m.gallery || 'GALERÍA I'),
          h('p', { class: 'info-txt-pro' }, h('b', null, 'Estado: '), m.state || 'Disponible')
        )
      )
    );

    const colLeft = h('div', { class: 'col-left' },
      h('div', { class: 'fld' }, h('label', null, 'TÍTULO'), titleInp),
      h('div', { class: 'fld' }, h('label', null, 'IMAGEN DE LA OBRA (URL)'), urlInp),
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
          class: 'sub-option-pill' + (isSel ? ' active' : ''),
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
        }, (isSel ? '✓ ' : '+ ') + c);
      })
    );

    const paperOptions = [
      h('option', { value: '', disabled: true, selected: !m.paper }, 'Seleccionar tipo de papel...'),
      ...paperTypesList.map(p => h('option', { value: p, selected: m.paper === p }, p))
    ];
    const paperSelect = h('select', { onchange: e => m.paper = e.target.value }, ...paperOptions);

    const stateOptions = [
      h('option', { value: '', disabled: true, selected: !m.state }, 'Seleccionar estado...'),
      ...statesList.map(s => h('option', { value: s, selected: m.state === s }, s))
    ];
    const stateSelect = h('select', { onchange: e => m.state = e.target.value }, ...stateOptions);

    const galOptions = [
      h('option', { value: '', disabled: true, selected: !m.gallery }, 'Seleccionar galería...'),
      ...galleriesList.map(g => h('option', { value: g, selected: m.gallery === g }, g))
    ];
    const galSelect = h('select', { onchange: e => m.gallery = e.target.value }, ...galOptions);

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

    const colRight = h('div', { class: 'col-right' },
      h('div', { class: 'fld' }, h('label', null, 'CATEGORÍAS (SELECCIÓN MÚLTIPLE)'), catPillsRow),
      h('div', { class: 'fld' }, h('label', null, 'TIPO DE PAPEL'), paperSelect),
      h('div', { class: 'fld' }, h('label', null, 'ESTADO'), stateSelect),
      h('div', { class: 'fld' }, h('label', null, 'GALERÍA'), galSelect),
      h('div', { class: 'fld' },
        h('label', null, 'EFECTOS HOLOGRÁFICOS'),
        holoSelect,
        h('small', { class: 'sub-info-text' }, 'Selecciona un efecto holográfico para la obra')
      ),
      h('div', { class: 'fld' },
        h('label', null, 'DISEÑO DE PATRÓN'),
        framePatternSelect,
        h('div', { style: 'display:flex; justify-content:space-between; margin-top:8px;' }, 
            h('div', { style: 'width:48%' }, delanteSwitch),
            h('div', { style: 'width:48%' }, detrasSwitch)
        ),
        h('small', { class: 'sub-info-text' }, 'El patrón se limita al marco de la carta')
      )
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
    const historySection = h('div', { class: 'col-full' },
      h('div', { class: 'fld' },
        h('label', null, 'HISTORIA'),
        h('textarea', { 
          class: 'hist-input-pro', 
          rows: '3',
          placeholder: 'Escribe la historia o contexto de la obra...',
          oninput: e => m.history = e.target.value 
        }, m.history || '')
      )
    );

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

    // ... (dentro de editor)
    const refreshPreview = () => {
      const backCard = md.el.querySelector('.back-card-mock');
      if (backCard) {
        // Actualizamos dinámicamente la ficha técnica en la vista previa trasera
        backCard.querySelector('.ficha-tech-list').innerHTML = (m.techs || []).map(t => `<span class="tag">${t}</span>`).join(' ');
        backCard.querySelector('.ficha-mat-list').innerHTML = (m.materials || []).map(mat => `<li>${mat}</li>`).join('');
      }
    };

    // Al refrescar el layout, redibujamos el componente de vista previa
    const refresh = () => {
       // ... lógica existente ...
       refreshPreview();
    };

    // Función auxiliar para secciones colapsables (corregida)
    const createCollapsibleSection = (title, content, defaultOpen = true) => {
      const contentHost = h('div', { class: 'collapsible-content', style: defaultOpen ? '' : 'display: none;' }, content);
      const header = h('div', { 
        class: 'collapsible-header',
        style: 'cursor: pointer; padding: 10px 0; border-bottom: 1px solid #ddd;',
        onclick: (e) => {
            const isHidden = contentHost.style.display === 'none';
            contentHost.style.display = isHidden ? 'block' : 'none';
            e.currentTarget.querySelector('.icon').textContent = isHidden ? '▼' : '▶';
        }
      }, h('label', { style: 'font-weight:bold' }, title), h('span', { class: 'icon' }, defaultOpen ? '▼' : '▶'));
      return h('div', null, header, contentHost);
    };

    return h('div', { class: 'modal-body-content' },
      h('div', { class: 'editor-grid-top' }, colLeft, colRight),
      techSection,
      matSection,
      historySection,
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
