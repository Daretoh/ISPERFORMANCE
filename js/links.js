/* IS Performance · página de enlaces (para la biografía de Instagram y TikTok) */
(() => {
  'use strict';
  const { $, techo, catalogo, esc, pesos, sinMovimiento } = window.ISC;
  techo($('#enlTecho'), { horizonte: .3, velocidad: .16, intensidad: .9, radio: 240 });

  // Productos de la tienda en vivo (los que tienen foto)
  catalogo().then((ps) => {
    const con = ps.filter((p) => p.fotos[0]);
    if (!con.length) return;
    const elegidos = [...con.filter((p) => p.precio), ...con.filter((p) => !p.precio)].slice(0, 10);
    $('#enlRiel').innerHTML = elegidos.map((p) => `<a class="enl-prod" href="producto.html?id=${encodeURIComponent(p.id)}">
      <span class="enl-prod-f"><img src="${esc(p.fotos[0])}" alt="" loading="lazy"></span>
      <b>${esc(p.nombre)}</b><small>${p.precio ? 'Desde ' + pesos(p.precio) + ' + IVA' : 'A cotizar'}</small></a>`).join('');
    $('#enlNuevo').hidden = false;
  }).catch(() => {});

  // Entrada escalonada
  if (!sinMovimiento) document.querySelectorAll('.enl-cab, .enl-bt, .enl-nuevo, .enl-dos, .enl-pie').forEach((el, i) => {
    el.style.animationDelay = (120 + i * 70) + 'ms'; el.classList.add('enl-entra');
  });
})();
