/* IS Performance · tienda completa */
(() => {
  'use strict';
  const { $, $$, esc, sinTilde, techo, catalogo, packs, ordenar, ordenarCats, calce, precioPara, pesos, selectores, tarjeta, animarNumero, vehiculo, wa, lista, medir, rutaProducto } = window.ISC;
  techo($('#hexTienda'), { horizonte: .5, encender: 1100, intensidad: .85 });

  const grid = $('#grid'), bTexto = $('#bTexto'), orden = $('#orden');
  const url = new URLSearchParams(location.search);
  let productos = [], listaPacks = [], cat = url.get('cat') || '', sel;
  const elegidos = {};   // pack → grupo → producto que eligió el cliente (si no, el más barato para su camioneta)
  bTexto.value = url.get('q') || '';
  if (url.get('marca')) vehiculo.set({ marca: url.get('marca'), modelo: url.get('modelo') || '' });   // desde las páginas por camioneta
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
    const base = filtrar(true), cats = ordenarCats(base.map((p) => p.cat));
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
    pintarPacks(!cat && !bTexto.value.trim());
    grid.innerHTML = l.length ? l.map((p, i) => tarjeta(p, i, !!v.marca)).join('')
      : `<div class="t-vacio"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><h3>Nada por aquí todavía</h3><p>No tenemos ${esc(bTexto.value.trim() || 'productos')} cargados${vt ? ' para ' + esc(vt) : ''}. Escríbenos y lo buscamos.</p><a class="bt bt-naranja" href="${wa(`Hola IS Performance, busco ${bTexto.value.trim() || 'equipamiento'}${vt ? ' para mi ' + vt : ''}. ¿Lo tienen o lo pueden conseguir?`)}" target="_blank" rel="noopener">Preguntar por WhatsApp</a></div>`;
    $('#bandaWa').href = wa(`Hola IS Performance, busco equipamiento${vt ? ' para mi ' + vt : ''}: `);
    recordarUrl();
  }
  /* ---- Packs: en cada grupo el cliente elige una opción (solo las que le quedan a su camioneta); total con descuento ---- */
  function armarPack(k) {
    // Cada parte tiene que quedarle a la camioneta: si falta una (una SUV no tiene batea), el pack no se ofrece
    const grupos = [...new Set(k.items.map((i) => i.grupo))].map((g) => ({ g, ops: k.items.filter((i) => i.grupo === g && calce(i.p) !== 'no').map((i) => i.p) }));
    if (grupos.some((x) => !x.ops.length)) return { partes: [], suma: 0, total: 0 };
    const sel = (elegidos[k.id] ||= {});
    const partes = grupos.map((x) => {
      const p = x.ops.find((o) => o.id === sel[x.g]) || x.ops.slice().sort((a, b) => (precioPara(a).precio || 1e12) - (precioPara(b).precio || 1e12))[0];
      return { ...x, p, pr: precioPara(p) };
    });
    const suma = partes.reduce((n, x) => n + (x.pr.precio || 0), 0);
    return { partes, suma, total: Math.round(suma * (1 - k.descuento / 100)), varia: partes.some((x) => x.pr.varia), falta: partes.some((x) => !x.pr.precio) };
  }
  function pintarPacks(mostrar) {
    const caja = $('#packs');
    const ks = listaPacks.map((k) => ({ k, a: armarPack(k) })).filter((x) => x.a.partes.length >= 2);
    caja.hidden = !mostrar || !ks.length;
    if (caja.hidden) return;
    const vt = vehiculo.texto();
    caja.innerHTML = `<div class="packs-cab"><h2>Packs con descuento</h2><p>Elige una opción en cada parte${vt ? `: solo te mostramos lo que le queda a tu <b>${esc(vt)}</b>` : '. Elige tu camioneta arriba para ver solo lo que le queda'}.</p></div>
      <div class="packs-grid">${ks.map(({ k, a }) => `<article class="pack" data-pack="${esc(k.id)}">
        <header>${k.descuento ? `<span class="pack-dcto">${k.descuento} % dcto.</span>` : ''}<h3>${esc(k.nombre)}</h3>${k.resumen ? `<p>${esc(k.resumen)}</p>` : ''}</header>
        <div class="pack-partes">${a.partes.map((x) => `<label class="pack-parte"><span>${esc(x.g)}</span>
          ${x.ops.length > 1 ? `<select data-grupo="${esc(x.g)}">${x.ops.map((o) => `<option value="${esc(o.id)}"${o.id === x.p.id ? ' selected' : ''}>${esc(o.nombre)}</option>`).join('')}</select>` : `<a href="${rutaProducto(x.p.id)}">${esc(x.p.nombre)}</a>`}
          <b>${x.pr.precio ? `${x.pr.varia ? 'desde ' : ''}${pesos(x.pr.precio)}` : 'a cotizar'}</b></label>`).join('')}</div>
        <footer><div class="pack-total">${a.suma ? `${k.descuento ? `<s>${pesos(a.suma)}</s>` : ''}<b>${a.varia ? 'Desde ' : ''}${pesos(a.total)}<small>+ IVA</small></b>${a.falta ? '<small>más las partes a cotizar</small>' : ''}` : '<b>Precio a cotizar</b>'}</div>
          <button class="bt bt-naranja" type="button" data-agregar-pack="${esc(k.id)}">Agregar pack</button></footer>
      </article>`).join('')}</div>`;
  }
  $('#packs').addEventListener('change', (e) => {
    const s = e.target.closest('select[data-grupo]'), k = e.target.closest('[data-pack]');
    if (!s || !k) return;
    (elegidos[k.dataset.pack] ||= {})[s.dataset.grupo] = s.value;
    pintarPacks(true);
  });
  $('#packs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-agregar-pack]');
    if (!b) return;
    const k = listaPacks.find((x) => x.id === b.dataset.agregarPack), a = armarPack(k), vt = vehiculo.texto();
    lista.agregarPack({ id: `pack-${k.id}-${a.partes.map((x) => x.p.id).join('+')}`, nombre: `Pack ${k.nombre}${k.descuento ? ` (${k.descuento} % dcto.)` : ''}${vt ? ` para ${vt}` : ''}`,
      partes: a.partes.map((x) => x.p.nombre), imagen: a.partes[0]?.p.fotos[0] || '', precio: a.suma ? a.total : 0, varia: a.varia || a.falta });
    b.textContent = 'Agregado'; setTimeout(() => { b.textContent = 'Agregar pack'; }, 1600);
  });

  $('#chips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; cat = b.dataset.c; pintar(); });
  let tq, tm; bTexto.addEventListener('input', () => {
    clearTimeout(tq); tq = setTimeout(pintar, 160);
    clearTimeout(tm); tm = setTimeout(() => { const t = bTexto.value.trim(); if (t.length > 2) medir('buscar', { detalle: t }); }, 1800);
  });
  orden.addEventListener('change', pintar);

  Promise.all([catalogo(), packs()]).then(([p, k]) => {
    productos = p; listaPacks = k;
    sel = selectores({ marca: $('#bMarca'), modelo: $('#bModelo'), ano: $('#bAno') }, productos, pintar);
    pintar();
  }).catch(() => {
    grid.innerHTML = `<div class="t-vacio"><h3>No pudimos cargar la tienda</h3><p>Revisa tu conexión e inténtalo de nuevo, o escríbenos por WhatsApp.</p><button class="bt bt-naranja" type="button" onclick="location.reload()">Reintentar</button></div>`;
  });
})();
