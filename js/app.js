/* Arranque: carga los datos de la galería y pinta la interfaz */
(function (T) {
'use strict';
const preloader = document.getElementById('preloader');
const message = document.getElementById('preloaderMessage');

function finishLoading() {
  if (!preloader) return;
  preloader.classList.add('is-hidden');
  setTimeout(() => preloader.remove(), 400);
}

(async () => {
  try {
    await T.cargar();
    T.render();
    finishLoading();
  } catch (error) {
    console.error('No se pudo iniciar la galería:', error);
    if (message) {
      message.textContent = 'No se pudo cargar la galería. Recarga la página para intentarlo de nuevo.';
      message.classList.add('preloader-error');
    }
    const spinner = preloader && preloader.querySelector('.preloader-spinner');
    if (spinner) spinner.remove();
  }
})();
})(window.TCG);
