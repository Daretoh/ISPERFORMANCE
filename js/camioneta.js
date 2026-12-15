/* IS Performance · páginas por camioneta (camionetas/…): al entrar queda elegida esa camioneta en toda la tienda */
(() => {
  'use strict';
  const { $, techo, vehiculo } = window.ISC;
  techo($('#hexTienda'), { horizonte: .5, encender: 1100, intensidad: .85 });
  const d = $('.t-cuerpo')?.dataset, v = vehiculo.get();
  if (d?.marca && (v.marca !== d.marca || v.modelo !== d.modelo)) vehiculo.set({ marca: d.marca, modelo: d.modelo });
})();
