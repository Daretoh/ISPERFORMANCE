/* IS Performance · Detailing con precios por talla */
(() => {
  'use strict';
  const { $, $$, pesos, esc, techo, wa, sinMovimiento } = window.ISC;
  const D = window.ISP;
  techo($('#hexDet'), { horizonte: .42, intensidad: .7, encender: 1200 });
  new IntersectionObserver(([en], ob) => {
    if (en.isIntersecting) { techo($('#hexCierre'), { horizonte: .42, velocidad: .12, intensidad: .8, encender: 900, radio: 320 }); ob.disconnect(); }
  }, { rootMargin: '300px' }).observe($('#hexCierre'));

  const FOTO = { limpieza: 'lavado-espuma', pulido: 'pulido-capo', ceramico: 'ppf-hexagonos-vertical', interior: 'interior-vapor-03', especial: 'ranger-frente-reflejos' };
  const BAJADA = {
    limpieza: 'Del lavado de mantención a la limpieza avanzada con protección cerámica de meses.',
    pulido: 'Corrección del barniz por etapas: menos rayas, más profundidad y brillo.',
    ceramico: 'Recubrimiento que repele agua y suciedad y protege la pintura por años.',
    interior: 'Tapiz, asientos, alfombras y cielo: limpio, sin manchas y sin olores.',
    especial: 'Vidrios con mejor visibilidad bajo la lluvia y vehículos listos para vender.',
  };
  const guardado = (() => { try { return JSON.parse(sessionStorage.getItem('isp_detailing') || '{}'); } catch { return {}; } })();
  let talla = guardado.talla || 'L';
  const elegidos = new Set(guardado.elegidos || []);
  const precio = (s) => s.fijo ?? (s.p ? s.p[talla] : null);
  const tallaAct = () => D.tallas.find((t) => t.id === talla);

  // tallas
  $('#dTallas').innerHTML = `<span class="d-tallas-lbl">Tu vehículo</span>` + D.tallas.map((t) => `<button type="button" role="radio" class="d-talla" data-t="${t.id}">${D.silueta(t.ico)}<b>${t.id}</b><span>${t.nombre}</span></button>`).join('');
  $$('.d-talla').forEach((b) => b.addEventListener('click', () => { talla = b.dataset.t; pintar(true); }));

  // categorías y servicios
  $('#dIndice').innerHTML = D.categorias.map((c, i) => `<a href="#cat-${c.id}"><small>0${i + 1}</small>${c.nombre}</a>`).join('');
  $('#dCats').innerHTML = D.categorias.map((c, i) => `
    <section class="d-cat" id="cat-${c.id}">
      <div class="d-cat-cab">
        <div class="d-cat-foto"><img src="media/${FOTO[c.id]}.webp" alt="" loading="lazy"></div>
        <div><span class="d-cat-n">0${i + 1}</span><h2 class="titulo-l">${c.nombre}</h2><p>${BAJADA[c.id]}</p></div>
      </div>
      <div class="d-grid">${D.servicios.filter((s) => s.cat === c.id).map((s) => `
        <article class="d-serv" data-s="${s.id}">
          <h3>${esc(s.nombre)}</h3>
          <p>${esc(s.txt)}</p>
          ${s.p ? `<div class="d-escala">${D.tallas.map((t) => `<span data-t="${t.id}"><small>${t.id}</small>${pesos(s.p[t.id]).replace('.000', 'k')}</span>`).join('')}</div>` : ''}
          <div class="d-serv-pie">
            <b class="d-precio" data-precio>${''}</b>
            <button type="button" class="d-agregar" aria-pressed="false"><span>Agregar</span></button>
          </div>
        </article>`).join('')}</div>
    </section>`).join('');
  $$('.d-serv').forEach((a) => $('.d-agregar', a).addEventListener('click', () => {
    const id = a.dataset.s;
    elegidos.has(id) ? elegidos.delete(id) : elegidos.add(id);
    pintar();
  }));

  // comparación de cerámicos
  const cer = ['cer-1', 'cer-2', 'cer-3'].map((id) => D.servicios.find((s) => s.id === id));
  const FILAS = [
    ['Duración de la protección', ['1 año', '2 años', '3 años']],
    ['Preparación de la pintura', ['Pulido de preparación', 'Pulido estándar', 'Pulido técnico avanzado']],
    ['Incluye además', ['Cerámico en vidrios', 'Limpieza de motor y tapiz', 'Mayor corrección estética']],
    ['Tiempo en el taller', ['2 a 3 días', '2 a 3 días', '3 a 4 días']],
  ];
  function pintarTabla() {
    $('#dTabla').innerHTML = `<div class="d-tabla-grid">
      <div class="d-tc d-tc-lbl"></div>${cer.map((s, i) => `<div class="d-tc d-tc-cab${i === 2 ? ' top' : ''}">${i === 2 ? '<em>Máxima protección</em>' : ''}<b>${esc(s.nombre)}</b><span>${pesos(s.p[talla])}</span><small>talla ${talla}</small></div>`).join('')}
      ${FILAS.map(([k, v]) => `<div class="d-tc d-tc-lbl">${k}</div>${v.map((x, i) => `<div class="d-tc${i === 2 ? ' top' : ''}">${x}</div>`).join('')}`).join('')}
      <div class="d-tc d-tc-lbl"></div>${cer.map((s, i) => `<div class="d-tc d-tc-pie${i === 2 ? ' top' : ''}"><button type="button" class="bt ${elegidos.has(s.id) ? 'bt-linea-osc' : 'bt-naranja'} bt-chico" data-cer="${s.id}">${elegidos.has(s.id) ? 'Elegido' : 'Elegir'}</button></div>`).join('')}
    </div>`;
    $$('[data-cer]').forEach((b) => b.addEventListener('click', () => {
      cer.forEach((s) => { if (s.id !== b.dataset.cer) elegidos.delete(s.id); });
      elegidos.has(b.dataset.cer) ? elegidos.delete(b.dataset.cer) : elegidos.add(b.dataset.cer);
      pintar();
    }));
  }

  const contador = { v: 0 };
  function pintar(animarPrecios) {
    sessionStorage.setItem('isp_detailing', JSON.stringify({ talla, elegidos: [...elegidos] }));
    $$('.d-talla').forEach((b) => { const a = b.dataset.t === talla; b.classList.toggle('activa', a); b.setAttribute('aria-checked', a); });
    $$('.d-serv').forEach((a) => {
      const s = D.servicios.find((x) => x.id === a.dataset.s), p = precio(s), el = $('[data-precio]', a);
      el.innerHTML = p ? pesos(p) : '<span>Se cotiza</span>';
      if (animarPrecios && p && !sinMovimiento) { el.classList.remove('salta'); void el.offsetWidth; el.classList.add('salta'); }
      $$('.d-escala span', a).forEach((x) => x.classList.toggle('activa', x.dataset.t === talla));
      const on = elegidos.has(s.id);
      a.classList.toggle('elegido', on);
      const b = $('.d-agregar', a); b.setAttribute('aria-pressed', on); $('span', b).textContent = on ? 'Agregado' : 'Agregar';
    });
    pintarTabla();
    const sel = D.servicios.filter((s) => elegidos.has(s.id)), total = sel.reduce((a, s) => a + (precio(s) || 0), 0);
    $('#dResumen').classList.toggle('visible', sel.length > 0);
    $('#dResN').textContent = `${sel.length} servicio${sel.length === 1 ? '' : 's'} · talla ${talla}`;
    const el = $('#dResTotal');
    if (window.gsap && !sinMovimiento) gsap.to(contador, { v: total, duration: .5, ease: 'power3.out', overwrite: true, onUpdate: () => { el.textContent = pesos(contador.v); } });
    else el.textContent = pesos(total);
    const t = tallaAct();
    $('#dResWa').href = wa(`Hola IS Performance, quiero cotizar para mi ${t.nombre.toLowerCase()} (talla ${t.id}):\n${sel.map((s) => `• ${s.nombre}${precio(s) ? ' — ' + pesos(precio(s)) : ''}`).join('\n')}\nTotal referencial: ${pesos(total)}\n¿Qué disponibilidad tienen?`);
  }
  $('#dResLimpiar').addEventListener('click', () => { elegidos.clear(); pintar(); });
  pintar();

  // índice: categoría visible
  const enlaces = $$('#dIndice a');
  const obs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) enlaces.forEach((a) => a.classList.toggle('activo', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-40% 0px -55% 0px' });
  $$('.d-cat').forEach((s) => obs.observe(s));

  if (window.gsap && window.ScrollTrigger && !sinMovimiento) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.to('[data-paralaje]', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.d-cab', start: 'top top', end: 'bottom top', scrub: true } });
    $$('.d-cat-foto img').forEach((img) => gsap.fromTo(img, { yPercent: -8, scale: 1.15 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  }
})();
