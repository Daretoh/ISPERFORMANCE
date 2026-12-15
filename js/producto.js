/* IS Performance · ficha de producto */
(() => {
  'use strict';
  const { $, $$, esc, pesos, catalogo, calce, versionesPara, selectores, tarjeta, vehiculo, wa, arrastre, lista, finoPuntero, FLECHA, medir, stockHtml } = window.ISC;
  const ficha = $('#ficha');
  const propia = document.body.dataset.producto || '';   // página propia del producto (tienda/<producto>, hecha por generar.mjs)
  const id = propia || new URLSearchParams(location.search).get('id') || '';
  const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const ALERTA = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg>';
  const parrafos = (t) => esc(t).split(/\n{2,}/).map((x) => `<p>${x.replace(/\n/g, '<br>')}</p>`).join('');
  const anos = (v) => v.desde >= new Date().getFullYear() + 1 ? '' : `${v.desde}${v.hasta > new Date().getFullYear() ? ' en adelante' : v.hasta !== v.desde ? '–' + v.hasta : ''}`;
  function video(u) {
    const yt = String(u).match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,})/);
    if (yt) return `<div class="f-video"><iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" title="Video del producto" loading="lazy" allowfullscreen></iframe></div>`;
    if (/\.(mp4|webm)(\?|$)/i.test(u)) return `<div class="f-video"><video src="${esc(u)}" controls playsinline preload="metadata"></video></div>`;
    return `<a class="f-enlace" href="${esc(u)}" target="_blank" rel="noopener">Ver video ${FLECHA}</a>`;
  }

  catalogo().then((todos) => {
    const p = todos.find((x) => x.id === id) || todos.find((x) => x.uuid === id);
    if (!p) {
      ficha.removeAttribute('aria-busy');
      ficha.innerHTML = `<div class="t-vacio f-noesta"><h1 class="titulo-l">No encontramos ese producto</h1><p>Puede que ya no esté en el catálogo. Revisa la tienda o escríbenos.</p><a class="bt bt-naranja" href="productos">Ir a la tienda</a></div>`;
      return;
    }
    document.body.dataset.uuid = p.uuid;
    medir('producto', { producto: p.uuid });
    if (!propia) document.title = `${p.nombre} · IS Performance`;
    if (!propia && window.ISC_PAGINAS?.has(p.id)) document.head.insertAdjacentHTML('beforeend', `<link rel="canonical" href="https://isperformance.cl/tienda/${p.id}">`);
    if (!propia) $('meta[name="description"]').content = (p.desc || `${p.nombre}: ${p.cat} para tu camioneta.`).slice(0, 155);
    const fotos = p.fotos.length ? p.fotos : [];
    const datos = [['Garantía', p.garantia], ['Material', p.material], ['Procedencia', p.procedencia]].filter((d) => d[1]);
    ficha.removeAttribute('aria-busy');
    ficha.innerHTML = `
      <nav class="miga" aria-label="Ruta"><a href="productos">Tienda</a><span>/</span><a href="productos?cat=${encodeURIComponent(p.cat)}">${esc(p.cat)}</a><span>/</span><b>${esc(p.nombre)}</b></nav>
      <div class="f-grid">
        <div class="f-galeria">
          <figure class="f-foto" ${fotos.length ? 'data-cursor="Ampliar"' : ''}>
            ${fotos.length ? `<img id="fFoto" src="${esc(fotos[0])}" alt="${esc(p.nombre)}">` : '<div class="prod-sinfoto"></div>'}
            ${fotos.length > 1 ? `<button class="f-flecha f-ant" type="button" aria-label="Foto anterior"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button class="f-flecha f-sig" type="button" aria-label="Foto siguiente"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button><span class="f-n" id="fN">1 / ${fotos.length}</span>` : ''}
          </figure>
          ${fotos.length > 1 ? `<div class="f-miniaturas">${fotos.map((f, i) => `<button type="button" class="${i ? '' : 'activa'}" data-i="${i}" aria-label="Foto ${i + 1}"><img src="${esc(f)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
        </div>
        <div class="f-info">
          <p class="f-cat">${esc(p.tipo || p.cat)}${p.sec ? ' · ' + esc(p.sec) : ''}</p>
          <h1 class="f-nombre">${esc(p.nombre)}</h1>
          ${p.marca ? `<p class="f-marca">Marca <b>${esc(p.marca)}</b></p>` : ''}
          ${stockHtml(p)}
          <div class="f-precio"><b id="fPrecio">${p.precio ? (p.varia ? '<small>Desde</small> ' : '') + pesos(p.precio) : 'Precio a cotizar'}</b>${p.precio ? '<span>+ IVA · neto de referencia</span>' : '<span>Te lo cotizamos según tu camioneta</span>'}</div>

          <div class="f-calce">
            <h2>¿Le queda a tu camioneta?</h2>
            <div class="f-sel">
              <label class="campo campo-claro"><span>Marca</span><select id="cMarca"></select></label>
              <label class="campo campo-claro"><span>Modelo</span><select id="cModelo"></select></label>
              <label class="campo campo-claro"><span>Año</span><select id="cAno"></select></label>
            </div>
            <div class="f-resultado" id="fRes" aria-live="polite"></div>
          </div>

          <div class="f-bts">
            <button class="bt bt-naranja" type="button" id="fAgregar" data-agregar="${esc(p.id)}">Agregar a mi cotización</button>
            <a class="bt bt-linea-osc" id="fWa" href="#" target="_blank" rel="noopener">Consultar por WhatsApp</a>
          </div>
          ${datos.length ? `<ul class="f-datos">${datos.map(([k, v]) => `<li><small>${k}</small><b>${esc(v)}</b></li>`).join('')}</ul>` : ''}
        </div>
      </div>

      <div class="f-detalle">
        ${p.tipoInfo && (p.tipoInfo.que_es || p.tipoInfo.conviene) ? `<section class="f-bloque f-quees"><h2>Qué es: ${esc(p.tipo)}</h2><div class="f-texto">${p.tipoInfo.que_es ? parrafos(p.tipoInfo.que_es) : ''}${p.tipoInfo.conviene ? `<p class="f-conviene"><b>¿A quién le conviene?</b> ${esc(p.tipoInfo.conviene)}</p>` : ''}</div></section>` : ''}
        ${p.desc ? `<section class="f-bloque"><h2>Descripción</h2><div class="f-texto">${parrafos(p.desc)}</div></section>` : ''}
        ${p.ficha.length ? `<section class="f-bloque"><h2>Ficha técnica</h2><dl class="f-tabla">${p.ficha.map((f) => `<div><dt>${esc(f.e)}</dt><dd>${esc(f.v)}</dd></div>`).join('')}</dl></section>` : ''}
        ${p.videos.length ? `<section class="f-bloque f-ancho"><h2>Videos</h2>${p.videos.map((v) => video(v.url || v)).join('')}</section>` : ''}
        ${p.veh.length ? `<section class="f-bloque f-ancho"><div class="f-ver-cab"><h2>Camionetas compatibles <i>${p.veh.length}</i></h2><input id="fFiltro" type="search" placeholder="Filtrar por marca o modelo" autocomplete="off"></div>
          <div class="f-versiones"><table><thead><tr><th>Marca</th><th>Modelo</th><th>Años</th><th>Versión</th><th>Precio neto</th></tr></thead><tbody id="fVer"></tbody></table></div></section>` : ''}
      </div>`;

    // galería
    let actual = 0;
    const ir = (i) => {
      if (!fotos.length) return;
      actual = (i + fotos.length) % fotos.length;
      const img = $('#fFoto');
      img.classList.remove('entra'); void img.offsetWidth; img.classList.add('entra');
      img.src = fotos[actual];
      if ($('#fN')) $('#fN').textContent = `${actual + 1} / ${fotos.length}`;
      $$('.f-miniaturas button').forEach((b, k) => b.classList.toggle('activa', k === actual));
      if (caja.classList.contains('abierta')) pintarCaja();
    };
    $('.f-ant')?.addEventListener('click', (e) => { e.stopPropagation(); ir(actual - 1); });
    $('.f-sig')?.addEventListener('click', (e) => { e.stopPropagation(); ir(actual + 1); });
    $$('.f-miniaturas button').forEach((b) => b.addEventListener('click', () => ir(+b.dataset.i)));
    // deslizar en el teléfono
    let x0 = null;
    $('.f-foto').addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    $('.f-foto').addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) ir(actual + (dx < 0 ? 1 : -1)); x0 = null; });
    // zoom al pasar el mouse
    const foto = $('.f-foto'), img = $('#fFoto');
    if (finoPuntero && img) {
      foto.addEventListener('pointermove', (e) => { const r = foto.getBoundingClientRect(); img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; foto.classList.add('zoom'); });
      foto.addEventListener('pointerleave', () => foto.classList.remove('zoom'));
    }
    // caja de luz
    const caja = $('#cajaLuz');
    const pintarCaja = () => { $('img', caja).src = fotos[actual]; $('.cl-n', caja).textContent = `${actual + 1} / ${fotos.length}`; };
    const abrirCaja = (a) => { caja.classList.toggle('abierta', a); caja.setAttribute('aria-hidden', !a); document.body.classList.toggle('bloqueado', a); if (a) pintarCaja(); };
    if (img) foto.addEventListener('click', (e) => { if (!e.target.closest('.f-flecha')) abrirCaja(true); });
    $('.cl-cerrar', caja).onclick = () => abrirCaja(false);
    caja.addEventListener('click', (e) => { if (e.target === caja) abrirCaja(false); });
    $('.cl-ant', caja).onclick = () => ir(actual - 1);
    $('.cl-sig', caja).onclick = () => ir(actual + 1);
    $$('.cl-ant, .cl-sig', caja).forEach((b) => { b.hidden = fotos.length < 2; });
    addEventListener('keydown', (e) => {
      if (!caja.classList.contains('abierta')) return;
      if (e.key === 'Escape') abrirCaja(false);
      if (e.key === 'ArrowLeft') ir(actual - 1);
      if (e.key === 'ArrowRight') ir(actual + 1);
    });

    // ¿le queda?
    function pintarCalce() {
      const v = vehiculo.get(), vt = vehiculo.texto(), c = calce(p);
      const res = $('#fRes');
      const coinc = versionesPara(p, v);
      // qué versión es cada opción: "XLT", "Con piso de 3.ª fila"…
      const cual = (x) => [x.detalle, x.cabina, x.variante].filter(Boolean).join(' · ');
      const opciones = [...new Set(coinc.map(cual).filter(Boolean))];
      if (!v.marca) res.innerHTML = `<p class="f-res-neutro">Elige tu camioneta y te decimos si este producto le queda.</p>`;
      else if (c === 'si') res.innerHTML = `<p class="f-res si">${CHECK}<span><b>Sí, le queda a tu ${esc(vt)}.</b>${v.modelo && opciones.length ? ` ${opciones.length > 1 ? 'Opciones' : 'Versión'}: ${esc(opciones.join(' / '))}.` : ''}${coinc.length > 1 && v.modelo ? ' Te confirmamos cuál corresponde a la tuya.' : ''}</span></p>`;
      else if (c === 'version') res.innerHTML = `<p class="f-res consultar">${ALERTA}<span><b>Le queda solo a esta versión de ${esc(v.marca + ' ' + v.modelo)}: ${esc(opciones.join(' / '))}.</b> Si la tuya es otra, pregúntanos.</span></p>`;
      else if (c === 'consultar') res.innerHTML = `<p class="f-res consultar">${ALERTA}<span><b>Producto sin modelos cargados.</b> Escríbenos y confirmamos si calza en tu ${esc(vt)}.</span></p>`;
      else res.innerHTML = `<p class="f-res no">${ALERTA}<span><b>No tenemos versión cargada para tu ${esc(vt)}.</b> Pregúntanos: a veces existe una equivalente.</span></p>`;
      // precio de la versión que le queda
      const conPrecio = coinc.filter((x) => x.precio > 0);
      if (v.modelo && conPrecio.length) {
        const min = Math.min(...conPrecio.map((x) => x.precio)), varia = new Set(conPrecio.map((x) => x.precio)).size > 1;
        $('#fPrecio').innerHTML = (varia ? '<small>Desde</small> ' : '') + pesos(min);
      } else $('#fPrecio').innerHTML = p.precio ? (p.varia ? '<small>Desde</small> ' : '') + pesos(p.precio) : 'Precio a cotizar';
      const msg = `Hola IS Performance, me interesa: ${p.nombre}${vt ? `\nMi camioneta: ${vt}` : ''}\n${p.enStock ? '¿Cuál sería el precio con instalación?' : '¿Cuánto demora y cuál sería el precio con instalación?'}\n${propia ? location.origin + location.pathname : location.href}`;
      $('#fWa').href = wa(msg); $('#ctaWa').href = wa(msg);
      // tabla de versiones
      const f = (($('#fFiltro') || {}).value || '').toLowerCase();
      const filas = p.veh.filter((x) => !f || (x.marca + ' ' + x.modelo + ' ' + x.detalle).toLowerCase().includes(f))
        .sort((a, b) => a.marca.localeCompare(b.marca, 'es') || a.modelo.localeCompare(b.modelo, 'es') || a.desde - b.desde || a.detalle.localeCompare(b.detalle, 'es') || a.precio - b.precio);
      if ($('#fVer')) $('#fVer').innerHTML = filas.map((x) => `<tr class="${coinc.includes(x) ? 'tuya' : ''}"><td>${esc(x.marca)}</td><td>${esc(x.modelo)}</td><td>${anos(x)}</td><td>${esc(cual(x))}</td><td>${x.precio ? pesos(x.precio) : '—'}</td></tr>`).join('') || '<tr><td colspan="5">Sin resultados</td></tr>';
    }
    selectores({ marca: $('#cMarca'), modelo: $('#cModelo'), ano: $('#cAno') }, todos, pintarCalce);
    $('#fFiltro')?.addEventListener('input', pintarCalce);
    pintarCalce();
    const marcarBoton = () => { if (lista.tiene(p.id)) { $('#fAgregar').textContent = 'En tu cotización · agregar otra'; $('#ctaAgregar').textContent = 'En tu cotización'; } };
    marcarBoton();
    $('#fAgregar').addEventListener('click', () => setTimeout(marcarBoton, 50));
    $('#ctaAgregar').addEventListener('click', () => { lista.agregar(p); marcarBoton(); });

    // relacionados
    const rel = todos.filter((x) => x.id !== p.id && x.cat === p.cat && calce(x) !== 'no').slice(0, 12);
    if (rel.length) {
      $('#relacionados').hidden = false;
      $('#relTitulo').textContent = `Más ${p.cat.toLowerCase()}`;
      $('#relRiel').innerHTML = rel.map((x, i) => tarjeta(x, i, !!vehiculo.get().marca)).join('');
      arrastre($('#relRiel'));
    }
    if (window.gsap && !window.ISC.sinMovimiento) gsap.from(['.miga', '.f-galeria', '.f-info > *'], { y: 24, opacity: 0, duration: .9, ease: 'expo.out', stagger: .05 });
  }).catch(() => {
    ficha.removeAttribute('aria-busy');
    if (propia) return;   // queda lo que ya trae la página
    ficha.innerHTML = `<div class="t-vacio f-noesta"><h1 class="titulo-l">No pudimos cargar el producto</h1><p>Revisa tu conexión e inténtalo de nuevo.</p><button class="bt bt-naranja" type="button" onclick="location.reload()">Reintentar</button></div>`;
  });
})();
