const fs = require('fs');
let code = fs.readFileSync('js/admin.js', 'utf8');

const materialsPatch = \`
  const matContainer = h('div', { class: 'chips' });
  const matInput = h('input', { type: 'text', placeholder: 'Nuevo material...' });
  const addMat = () => {
    if (matInput.value.trim() && !m.materials.includes(matInput.value.trim())) {
      m.materials.push(matInput.value.trim());
      matInput.value = '';
      renderMats();
    }
  };
  matInput.onkeydown = e => { if (e.key === 'Enter') addMat(); };
  
  function renderMats() {
    matContainer.replaceChildren(...m.materials.map(mat => {
      const chip = h('button', { class: 'chip on', onclick: () => {
        m.materials = m.materials.filter(x => x !== mat);
        renderMats();
      } }, mat, ' ×');
      return chip;
    }));
  }
  renderMats();
  const matSection = h('div', { class: 'fld' }, h('label', null, 'MATERIALES'), matContainer, h('div', { class: 'inl' }, matInput, h('button', { class: 'btn', onclick: addMat }, '+ Agregar')));
\`;

// Insertar tras la historia en el editor
code = code.replace("h('div', { class: 'fld' }, h('label', null, 'HISTORIA'), hist)", 
                    "h('div', { class: 'fld' }, h('label', null, 'HISTORIA'), hist), matSection");

fs.writeFileSync('js/admin.js', code, 'utf8');
console.log('Visualización de materiales implementada.');
