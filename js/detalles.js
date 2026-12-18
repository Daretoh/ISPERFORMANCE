/* IS Performance · Botón "Detalles" en cada servicio y comparaciones lado a lado (18-dic, pedido de Jorge).
   No cambia detailing.js ni app.js: agrega el botón a lo que ya pintan y, para "Agregar", aprieta el botón de la tarjeta. */
(() => {
  'use strict';
  const { $, $$, esc, pesos } = window.ISC;
  const D = window.ISP, DET = window.ISP_DET, COMP = window.ISP_COMP;
  const serv = (id) => D.servicios.find((s) => s.id === id);
  const corto = (s) => s.nombre.split(' · ')[0].replace('Detallado integral', 'Detallado');
  const talla = () => window.ISC.detailing.get().talla || 'L';
  const precio = (s) => s.fijo ?? (s.p ? s.p[talla()] : null);
  // nombres cortos para las columnas de la tabla y sus botones (en el teléfono no caben los largos)
  const COL = { int: 'Interior', full: 'Full', 'cer-1': '1 año', 'cer-2': '2 años', 'cer-3': '3 años' };
  const col = (id) => COL[id] || corto(serv(id));
  const BOTON = { lavados: 'Comparar Core, Advance y Pro', interior: 'Comparar Pro, interior y full', ceramicos: 'Comparar los tres cerámicos' };
  const ICO = {
    ok: '<svg class="dt-ok" viewBox="0 0 24 24"><path d="M4.5 12.5 9.5 17.5 19.5 6.5"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
    comparar: '<svg viewBox="0 0 24 24"><path d="M4 5h7v14H4zM13 5h7v14h-7z"/></svg>',
  };

  // panel
  const panel = document.createElement('div');
  panel.innerHTML = `<div class="dt-velo" data-dt-cerrar></div>
    <aside class="dt" id="dt" role="dialog" aria-modal="true" aria-labelledby="dtTitulo" aria-hidden="true">
      <div class="lista-cab"><div><small id="dtCeja"></small><h2 id="dtTitulo"></h2></div>
        <button class="lista-cerrar" type="button" data-dt-cerrar aria-label="Cerrar">${ICO.cerrar}</button></div>
      <div class="dt-cuerpo" id="dtCuerpo"></div>
      <div class="dt-pie" id="dtPie"></div>
    </aside>`;
  document.body.append(panel);
  let volverA = null, actual = null;
  function abrir(si) {
    document.body.classList.toggle('dt-abierto', si);
    document.body.classList.toggle('bloqueado', si);
    $('#dt').setAttribute('aria-hidden', !si);
    if (si) setTimeout(() => $('#dt .lista-cerrar').focus(), 50);
    else volverA?.focus();
  }
  panel.addEventListener('click', (e) => {
    if (e.target.closest('[data-dt-cerrar]')) return abrir(false);
    const a = e.target.closest('[data-dt-ver]'); if (a) { e.preventDefault(); return verServicio(a.dataset.dtVer); }
    const c = e.target.closest('[data-dt-comp]'); if (c) { e.preventDefault(); return verComparacion(c.dataset.dtComp); }
    const g = e.target.closest('[data-dt-agregar]'); if (g) agregar(g.dataset.dtAgregar);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('dt-abierto')) abrir(false); });

  // "Agregar" aprieta el botón de la página: el total y lo guardado siguen funcionando como siempre
  const botonDe = (id) => $(`.d-serv[data-s="${id}"] .d-agregar`) || $(`.serv[data-s="${id}"]`);
  const elegido = (id) => (window.ISC.detailing.get().elegidos || []).includes(id);
  function agregar(id) {
    let b = botonDe(id);
    if (!b) { $(`.cat[data-c="${serv(id).cat}"]`)?.click(); b = botonDe(id); } // inicio: el servicio es de otra categoría
    b?.click();
    pintarPie();
  }
  function pintarPie() {
    const pie = $('#dtPie');
    if (actual.tipo === 'serv') {
      const s = serv(actual.id), p = precio(s), on = elegido(s.id);
      pie.className = 'dt-pie';
      pie.innerHTML = `<div class="dt-precio"><small>${p ? `Talla ${talla()}` : 'Precio'}</small><b>${p ? pesos(p) : 'Se cotiza'}</b></div>
        <button type="button" class="bt ${on ? 'bt-linea-osc' : 'bt-naranja'}" data-dt-agregar="${s.id}">${on ? 'Quitar de mi cotización' : 'Agregar a mi cotización'}</button>`;
    } else {
      pie.className = 'dt-pie dt-pie-3';
      pie.innerHTML = COMP[actual.id][2].map((id) => { const on = elegido(id); return `<button type="button" class="bt bt-chico ${on ? 'bt-naranja' : 'bt-linea-osc'}" data-dt-agregar="${id}" aria-pressed="${on}">${on ? ICO.ok : '+ '}${esc(col(id))}</button>`; }).join('');
    }
  }

  function verServicio(id) {
    const s = serv(id), d = DET[id]; if (!s || !d) return;
    actual = { tipo: 'serv', id };
    $('#dtCeja').textContent = D.categorias.find((c) => c.id === s.cat).nombre;
    $('#dtTitulo').textContent = s.nombre.replace('Detallado integral', 'Detallado');
    $('#dt').classList.remove('ancho');
    $('#dtCuerpo').innerHTML = `
      <span class="dt-alc">${esc(d.alc)}</span>
      <p class="dt-simple">${esc(d.simple)}</p>
      <section><h3>Te conviene si</h3><ul class="dt-conviene">${d.conviene.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
      <section><h3>Qué incluye</h3><ul class="dt-incluye">${d.incluye.map((x) => `<li>${ICO.ok}<span>${esc(x)}</span></li>`).join('')}</ul></section>
      ${d.ojo ? `<p class="dt-ojo">${ICO.info}<span>${esc(d.ojo)}</span></p>` : ''}
      <section><h3>En qué se diferencia</h3><div class="dt-dif">${d.dif.map(([o, t]) => { const n = corto(serv(o)); return `<a href="#" data-dt-ver="${o}"><b>${esc(n)}</b><span>El ${esc(n)} ${esc(t)}</span></a>`; }).join('')}</div>
        ${d.comparar ? `<button type="button" class="dt-comp-bt" data-dt-comp="${d.comparar}">${ICO.comparar}${BOTON[d.comparar]}</button>` : ''}</section>
      <section class="dt-datos"><div><small>Demora</small><b>${esc(d.demora)}</b></div>
        ${s.p ? `<div class="dt-tallas">${D.tallas.map((t) => `<span class="${t.id === talla() ? 'activa' : ''}"><small>${t.id}</small>${pesos(s.p[t.id])}</span>`).join('')}</div>` : ''}</section>
      <p class="dt-nota">Precio referencial con IVA incluido. Lo confirmamos al ver el vehículo.</p>`;
    $('#dtCuerpo').scrollTop = 0;
    pintarPie();
  }

  function verComparacion(cid) {
    const [titulo, bajada, ids, filas] = COMP[cid];
    actual = { tipo: 'comp', id: cid };
    $('#dtCeja').textContent = 'Comparar';
    $('#dtTitulo').textContent = titulo;
    $('#dt').classList.add('ancho');
    const v = (x) => x === 1 ? ICO.ok : x === 0 ? '<span class="dt-no">—</span>' : `<b>${esc(x)}</b>`;
    const top = (k) => (k === ids.length - 1 ? ' class="top"' : '');
    $('#dtCuerpo').innerHTML = `<p class="dt-simple">${esc(bajada)}</p>
      <table class="dt-tabla"><thead><tr><th></th>${ids.map((i, k) => `<th${top(k)}><a href="#" data-dt-ver="${i}">${esc(col(i))}</a></th>`).join('')}</tr></thead>
      <tbody>${filas.map(([n, ...c]) => `<tr><td>${esc(n)}</td>${c.map((x, k) => `<td${top(k)}>${v(x)}</td>`).join('')}</tr>`).join('')}
      <tr class="dt-fila-precio"><td>Talla ${talla()}</td>${ids.map((i, k) => `<td${top(k)}>${pesos(precio(serv(i)))}</td>`).join('')}</tr></tbody></table>
      <p class="dt-nota">Toca un nombre para ver su detalle. Precio referencial con IVA incluido.</p>`;
    $('#dtCuerpo').scrollTop = 0;
    pintarPie();
  }

  // página de Detailing: "Detalles" en cada tarjeta, qué cubre arriba del nombre y comparar en las categorías
  $$('.d-serv[data-s]').forEach((a) => {
    const d = DET[a.dataset.s]; if (!d) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'd-detalles'; b.innerHTML = `${ICO.info}<span>Detalles</span>`;
    b.addEventListener('click', () => { volverA = b; verServicio(a.dataset.s); abrir(true); });
    $('.d-serv-pie', a).append(b);
    a.insertAdjacentHTML('afterbegin', `<span class="d-alc">${esc(d.alc)}</span>`);
  });
  [['limpieza', 'lavados'], ['interior', 'interior']].forEach(([cat, cid]) => {
    const cab = $(`#cat-${cat} .d-cat-cab > div:last-child`); if (!cab) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'bt bt-linea bt-chico d-comp-bt'; b.innerHTML = `${ICO.comparar}${BOTON[cid]}`;
    b.addEventListener('click', () => { volverA = b; verComparacion(cid); abrir(true); });
    cab.append(b);
  });

  // cotizador del inicio: cada servicio ya es un botón (marcar), así que los detalles van en una fila arriba
  const servs = $('#servs');
  if (servs) {
    const barra = document.createElement('div'); barra.className = 'dt-barra'; servs.before(barra);
    const pintarBarra = () => {
      const cat = $('.cat.activa')?.dataset.c, lista = D.servicios.filter((s) => s.cat === cat && DET[s.id]);
      const cid = { limpieza: 'lavados', interior: 'interior', ceramico: 'ceramicos' }[cat];
      barra.innerHTML = `<span>¿No sabes cuál elegir?</span>${cid ? `<button type="button" class="dt-b-comp" data-c="${cid}">${ICO.comparar}Comparar</button>` : ''}${lista.map((s) => `<button type="button" data-s="${s.id}">${ICO.info}${esc(corto(s))}</button>`).join('')}`;
    };
    barra.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      volverA = b;
      b.dataset.c ? verComparacion(b.dataset.c) : verServicio(b.dataset.s);
      abrir(true);
    });
    new MutationObserver(pintarBarra).observe($('#cats'), { childList: true });
    pintarBarra();
  }
})();
