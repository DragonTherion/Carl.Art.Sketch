const fs = require('fs');

const fullCode = \`(function (T) {
'use strict';
const { $, h, modal, closeModals, toast, nextTick } = T;
let bar = null;

function buildBar() {
  if (bar) bar.remove();
  bar = h('div', { class: 'abar' },
    h('button', { class: 'btn main', onclick: () => editor(null) }, 'SUBIR OBRA'),
    h('button', { class: 'btn', onclick: () => { T.admin = false; localStorage.removeItem(T.SS); bar.remove(); T.render(); } }, 'SALIR'));
  document.body.append(bar);
}

function editor(orig) {
  let m = orig ? JSON.parse(JSON.stringify(orig)) : { 
    title: '', img: 'https://live.staticflickr.com/65535/55616518550_fa5c9c0', 
    gallery: 'GALERÍA I', category: 'Estilógrafo', paper: 'Genérico A5 (148 x 210 mm) 160g', 
    state: 'En colección privada', premium: false, techs: ['Puntillismo'], materials: ['LÁPIZ'], history: '', palette: [] 
  };
  
  const refresh = () => { if(md) md.body[0].replaceChildren(formLayout()); };
  
  const formLayout = () => h('div', { class: 'modal-body', style: 'padding:20px; display:flex; flex-direction:column; gap:20px; font-family:sans-serif;' },
    h('div', { style: 'display:grid; grid-template-columns: 1fr 1fr; gap:20px;' },
        h('div', null, 
            h('label', null, 'IMAGEN DE LA OBRA (URL)'), h('input', { type: 'text', value: m.img, style: 'width:100%;', oninput: e => m.img = e.target.value }),
            h('div', { style: 'border:1px solid #ccc; padding:10px; margin-top:10px;' }, 'INFO DE IMAGEN...'),
            h('label', { style: 'display:block; margin-top:10px;' }, 'GALERÍA'),
            h('select', { style: 'width:100%;' }, h('option', null, 'GALERÍA I'))
        ),
        h('div', null, 
            h('label', null, 'CATEGORÍA'), h('select', { style: 'width:100%;' }, h('option', null, 'Estilógrafo')),
            h('label', { style: 'display:block; margin-top:10px;' }, 'TIPO DE PAPEL'), h('select', { style: 'width:100%;' }, h('option', null, 'Genérico A5')),
            h('label', { style: 'display:block; margin-top:10px;' }, 'ESTADO'), h('select', { style: 'width:100%;' }, h('option', null, 'En colección privada')),
            h('label', { style: 'display:flex; align-items:center; margin-top:10px;' }, h('input', { type: 'checkbox' }), ' Efecto Holográfico')
        )
    ),
    h('div', { style: 'border:1px dashed #ccc; padding:15px;' }, 'TÉCNICAS (Área de nodos)'),
    h('div', null, h('label', null, 'MATERIALES UTILIZADOS'), h('input', { style: 'width:100%;', placeholder: 'Otro material...' })),
    h('div', null, h('label', null, 'HISTORIA'), h('textarea', { style: 'width:100%; height:80px;' })),
    h('button', { class: 'btn', style: 'width:100%;' }, '⚡ EXTRAER DE IMAGEN'),
    h('div', { style: 'display:flex; gap:5px; padding:10px; background:#e0e0e0;' }, ...Array(5).fill(0).map(() => h('div', { style: 'width:40px; height:40px; background:white; border:1px solid #000;' })))
  );

  const md = modal({ title: 'EDITAR OBRA', wide: true, body: [formLayout()], actions: [h('button', { onclick: () => md.close() }, 'GUARDAR')] });
}

T.editor = editor;
})(window.TCG);
