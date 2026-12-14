/* IS Performance · tienda completa */
(() => {
  'use strict';
  const { $, $$, esc, sinTilde, techo, catalogo, ordenar, calce, selectores, tarjeta, animarNumero, vehiculo, wa } = window.ISC;
  techo($('#hexTienda'), { horizonte: .5, encender: 1100, intensidad: .85 });

  const grid = $('#grid'), bTexto = $('#bTexto'), orden = $('#orden');
  const url = new URLSearchParams(location.search);
  let productos = [], cat = url.get('cat') || '', sel;
  bTexto.value = url.get('q') || '';
  if (url.get('orden')) orden.value = url.get('orden');

  const coincide = (p, q) => !q || q.split(/\s+/).every((w) => sinTilde([p.nombre, p.cat, p.sec, p.marca, p.tipo, p.desc].join(' ')).includes(w));
  function filtrar(ignorarCat) {
    const q = sinTilde(bTexto.value.trim());
    let l = productos.filter((p) => (ignorarCat || !cat || p.cat === cat) && calce(p) !== 'no' && coincide(p, q));
    const o = orden.value;
    if (o === 'precio-asc') l.sort((a, b) => (a.precio || 1e12) - (b.precio || 1e12));
    else if (o === 'precio-desc') l.sort((a, b) => (b.precio || 0) - (a.precio || 0));
    else if (o === 'nombre') l.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    else l.sort((a, b) => (calce(a) === 'si' ? 0 : 1) - (calce(b) === 'si' ? 0 : 1) || (b.fotos.length ? 1 : 0) - (a.fotos.length ? 1 : 0));
    return l;
  }
  function recordarUrl() {
    const u = new URLSearchParams();
    if (cat) u.set('cat', cat);
    if (bTexto.value.trim()) u.set('q', bTexto.value.trim());
    if (orden.value) u.set('orden', orden.value);
    history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : ''));
  }
  function pintar() {
    const base = filtrar(true), cats = ordenar(base.map((p) => p.cat));
    if (cat && !cats.includes(cat) && productos.length) cat = '';
    $('#chips').innerHTML = `<button class="chip${cat ? '' : ' activo'}" data-c="">Todo<i>${base.length}</i></button>` +
      cats.map((c) => `<button class="chip${c === cat ? ' activo' : ''}" data-c="${esc(c)}">${esc(c)}<i>${base.filter((p) => p.cat === c).length}</i></button>`).join('');
    const l = filtrar(false);
    animarNumero($('#bTotal'), l.length);
    const v = vehiculo.get(), vt = vehiculo.texto();
    const tVeh = $('#tVeh');
    tVeh.hidden = !v.marca;
    if (v.marca) {
      const si = l.filter((p) => calce(p) === 'si').length;
      tVeh.innerHTML = `<span><b>${esc(vt)}</b> · ${si} producto${si === 1 ? '' : 's'} que le quedan${l.length > si ? ` y ${l.length - si} universales para consultar` : ''}</span><button type="button" id="quitarVeh">Quitar camioneta</button>`;
      $('#quitarVeh').onclick = () => sel.poner({});
    }
    grid.innerHTML = l.length ? l.map((p, i) => tarjeta(p, i, !!v.marca)).join('')
      : `<div class="t-vacio"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><h3>Nada por aquí todavía</h3><p>No tenemos ${esc(bTexto.value.trim() || 'productos')} cargados${vt ? ' para ' + esc(vt) : ''}. Escríbenos y lo buscamos.</p><a class="bt bt-naranja" href="${wa(`Hola IS Performance, busco ${bTexto.value.trim() || 'equipamiento'}${vt ? ' para mi ' + vt : ''}. ¿Lo tienen o lo pueden conseguir?`)}" target="_blank" rel="noopener">Preguntar por WhatsApp</a></div>`;
    $('#bandaWa').href = wa(`Hola IS Performance, busco equipamiento${vt ? ' para mi ' + vt : ''}: `);
    recordarUrl();
  }
  $('#chips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; cat = b.dataset.c; pintar(); });
  let tq; bTexto.addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(pintar, 160); });
  orden.addEventListener('change', pintar);

  catalogo().then((p) => {
    productos = p;
    sel = selectores({ marca: $('#bMarca'), modelo: $('#bModelo'), ano: $('#bAno') }, productos, pintar);
    pintar();
  }).catch(() => {
    grid.innerHTML = `<div class="t-vacio"><h3>No pudimos cargar la tienda</h3><p>Revisa tu conexión e inténtalo de nuevo, o escríbenos por WhatsApp.</p><button class="bt bt-naranja" type="button" onclick="location.reload()">Reintentar</button></div>`;
  });
})();
