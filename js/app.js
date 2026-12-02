/* Arranque: carga los datos de la galería y pinta la interfaz */
(function (T) {
'use strict';
(async () => {
  await T.cargar();
  T.render();
})();
})(window.TCG);
