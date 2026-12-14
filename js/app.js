/* IS Performance · inicio "La luz hexagonal" (lo común está en comun.js) */
(() => {
  'use strict';
  const { $, $$, finoPuntero, sinMovimiento, WA, pesos, esc, techo, catalogo, ordenar, ordenarCats, calce, selectores, tarjeta, animarNumero, arrastre, vehiculo } = window.ISC;

  /* ============ Carga e intro ============ */
  const carga = $('#carga'), cargaN = $('#cargaN');
  let n = 0;
  const cont = setInterval(() => { n = Math.min(99, n + Math.ceil(Math.random() * 14)); cargaN.textContent = String(n).padStart(2, '0'); }, 70);
  $$('[data-partir]').forEach((el) => $$(':scope > span', el).forEach((s) => { s.innerHTML = `<i>${s.innerHTML}</i>`; }));
  let techoPortada, arrancado = false;
  function arrancar() {
    if (arrancado) return; arrancado = true;
    clearInterval(cont); cargaN.textContent = '100';
    carga.classList.add('listo');
    techoPortada = techo($('#hexTecho'), { horizonte: .52 });
    if (window.gsap && !sinMovimiento) {
      gsap.from('[data-partir] > span > i', { yPercent: 115, duration: 1.3, ease: 'expo.out', stagger: .1, delay: .25 });
      gsap.from(['.portada .ceja', '.portada-bajada', '.portada-bts', '.portada-datos li'], { y: 24, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08, delay: .6 });
      gsap.from('.portada-video', { clipPath: 'polygon(14% 100%, 100% 100%, 86% 100%, 0 100%)', duration: 1.6, ease: 'expo.inOut', delay: .2 });
    }
  }
  if (document.readyState === 'complete') setTimeout(arrancar, 500);
  else addEventListener('load', () => setTimeout(arrancar, 300));
  setTimeout(arrancar, 2500);
  let yAnt = scrollY;
  addEventListener('scroll', () => { const y = scrollY; if (techoPortada && y < innerHeight) techoPortada.empujar(Math.max(0, y - yAnt) * .0016); yAnt = y; }, { passive: true });
  new IntersectionObserver(([en], ob) => {
    if (en.isIntersecting) { techo($('#hexCierre'), { horizonte: .42, velocidad: .12, intensidad: .8, encender: 900, radio: 320 }); ob.disconnect(); }
  }, { rootMargin: '300px' }).observe($('#hexCierre'));

  /* ============ Antes y después ============ */
  const comp = $('#comparador'), rango = $('.comp-rango', comp);
  const poner = (v) => { comp.style.setProperty('--pos', v + '%'); rango.value = v; };
  rango.addEventListener('input', () => poner(rango.value));
  $$('.selector button').forEach((b) => b.addEventListener('click', () => {
    $$('.selector button').forEach((x) => { x.classList.toggle('activo', x === b); x.setAttribute('aria-selected', x === b); });
    $('.comp-despues', comp).src = b.dataset.despues;
    $('.comp-antes img', comp).src = b.dataset.antes;
    $('#compNota').textContent = b.dataset.nota;
    comp.classList.remove('cambiando'); void comp.offsetWidth; comp.classList.add('cambiando');
    pista();
  }));
  function pista() {
    if (sinMovimiento || !window.gsap) return poner(50);
    const o = { v: 50 };
    gsap.timeline().to(o, { v: 82, duration: .9, ease: 'power3.inOut', onUpdate: () => poner(o.v) })
      .to(o, { v: 22, duration: 1.1, ease: 'power3.inOut', onUpdate: () => poner(o.v) })
      .to(o, { v: 50, duration: .9, ease: 'power3.inOut', onUpdate: () => poner(o.v) });
  }
  new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { pista(); ob.disconnect(); } }, { threshold: .5 }).observe(comp);

  /* ============ Proceso horizontal ============ */
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add('(min-width: 721px)', () => {
      const pista = $('#procesoPista');
      const distancia = () => Math.max(0, pista.scrollWidth - innerWidth);
      const tw = gsap.to(pista, {
        x: () => -distancia(), ease: 'none',
        scrollTrigger: {
          trigger: '.proceso', start: 'top top', end: () => '+=' + distancia(), pin: '.proceso-pin', scrub: .8, invalidateOnRefresh: true,
          onUpdate: (s) => { $('#procesoAvance').style.width = (s.progress * 100) + '%'; },
        },
      });
      $$('.paso-foto img').forEach((img) => {
        gsap.fromTo(img, { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img.parentElement, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
      });
      return () => {};
    });
    // paralaje de la foto del taller
    gsap.to('[data-paralaje]', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.taller-foto', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.emp-f2', { y: 120, ease: 'none', scrollTrigger: { trigger: '.emp-fotos', start: 'top bottom', end: 'bottom center', scrub: true } });
    addEventListener('load', () => ScrollTrigger.refresh());
  }

  if (window.gsap && window.ScrollTrigger && !sinMovimiento) {
    gsap.to('.portada-txt', { y: -120, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.portada', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.portada-video', { y: 80, scale: .92, ease: 'none', scrollTrigger: { trigger: '.portada', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ============ Cotizador ============ */
  const D = window.ISP;
  const silueta = D.silueta;
  const guardado = window.ISC.detailing.get();
  const elegidos = new Set(guardado.elegidos || []);
  let talla = guardado.talla || 'L', catAct = 'limpieza';
  const guardar = () => window.ISC.detailing.set({ talla, elegidos: [...elegidos] });
  const precio = (s) => s.fijo ?? (s.p ? s.p[talla] : null);
  const desde = (t) => Math.min(...D.servicios.filter((s) => s.p).map((s) => s.p[t]));

  $('#tallas').innerHTML = D.tallas.map((t) => `<button class="talla" role="radio" data-t="${t.id}">${silueta(t.ico)}<b>${t.nombre}<em>${t.id}</em></b><small>${t.ej}</small></button>`).join('');
  $$('.talla').forEach((b) => b.addEventListener('click', () => { talla = b.dataset.t; pintar(); }));

  function pintarCats() {
    $('#cats').innerHTML = D.categorias.map((c) => {
      const k = D.servicios.filter((s) => s.cat === c.id && elegidos.has(s.id)).length;
      return `<button class="cat${c.id === catAct ? ' activa' : ''}" role="tab" data-c="${c.id}">${c.nombre}${k ? `<i>${k}</i>` : ''}</button>`;
    }).join('');
    $$('.cat').forEach((b) => b.addEventListener('click', () => { catAct = b.dataset.c; pintarCats(); pintarServs(); }));
  }
  function pintarServs() {
    $('#servs').innerHTML = D.servicios.filter((s) => s.cat === catAct).map((s, i) => {
      const p = precio(s);
      return `<button class="serv${elegidos.has(s.id) ? ' marcado' : ''}" data-s="${s.id}" aria-pressed="${elegidos.has(s.id)}" style="animation-delay:${i * 40}ms">
        <b>${s.nombre}</b><span>${s.txt}</span>${p ? `<em>${pesos(p)}</em>` : '<em class="cotizar">Se cotiza al ver el vehículo</em>'}</button>`;
    }).join('');
    $$('.serv').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.s;
      elegidos.has(id) ? elegidos.delete(id) : elegidos.add(id);
      b.classList.toggle('marcado', elegidos.has(id)); b.setAttribute('aria-pressed', elegidos.has(id));
      pintarCats(); pintarResumen();
    }));
  }
  const contadorTotal = { v: 0 };
  function pintarResumen() {
    guardar();
    const t = D.tallas.find((x) => x.id === talla);
    $('#resVeh').innerHTML = `${silueta(t.ico)}<div><b>${t.nombre} · ${t.id}</b><span>${t.ej}</span></div>`;
    const sel = D.servicios.filter((s) => elegidos.has(s.id));
    $('#resLista').innerHTML = sel.length
      ? sel.map((s) => `<li><span>${s.nombre}</span><b>${precio(s) ? pesos(precio(s)) : 'A cotizar'}</b></li>`).join('')
      : `<li class="res-vacio">Elige uno o más servicios. Desde ${pesos(desde(talla))}.</li>`;
    const total = sel.reduce((a, s) => a + (precio(s) || 0), 0);
    const el = $('#resTotal');
    if (window.gsap && !sinMovimiento) gsap.to(contadorTotal, { v: total, duration: .6, ease: 'power3.out', overwrite: true, onUpdate: () => { el.textContent = pesos(contadorTotal.v); } });
    else el.textContent = pesos(total);
    const msg = sel.length
      ? `Hola IS Performance, quiero cotizar para mi ${t.nombre.toLowerCase()} (talla ${t.id}):\n${sel.map((s) => `• ${s.nombre}${precio(s) ? ' — ' + pesos(precio(s)) : ''}`).join('\n')}\nTotal referencial: ${pesos(total)}\n¿Qué disponibilidad tienen?`
      : `Hola IS Performance, quiero cotizar un detailing para mi ${t.nombre.toLowerCase()} (talla ${t.id}).`;
    $('#resWa').href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
    const ctaCot = $('#ctaCot');
    if (ctaCot) { ctaCot.textContent = total ? `Ver ${pesos(total)}` : 'Cotizar'; ctaCot.href = total ? '#resumen' : '#cotizar'; }
  }
  function pintar() {
    $$('.talla').forEach((b) => { const a = b.dataset.t === talla; b.classList.toggle('activa', a); b.setAttribute('aria-checked', a); });
    pintarCats(); pintarServs(); pintarResumen();
  }
  pintar();

  $('#empWa').href = `https://wa.me/${WA}?text=${encodeURIComponent('Hola IS Performance, quiero conversar un convenio para los vehículos de mi empresa.\nEmpresa:\nCantidad y tipo de vehículos:\nQué necesitamos:')}`;

  /* ============ Equipamiento en vivo ============ */
  let productos = [], catEq = '';
  const riel = $('#riel'), bMarca = $('#bMarca'), bModelo = $('#bModelo'), bAno = $('#bAno');
  function filtrados(ignorarCat) {
    return productos.filter((p) => (ignorarCat || !catEq || p.cat === catEq) && calce(p) !== 'no')
      .sort((x, y) => (calce(x) === 'si' ? 0 : 1) - (calce(y) === 'si' ? 0 : 1));
  }
  function pintarEq() {
    const base = filtrados(true), cats = ordenarCats(base.map((p) => p.cat));
    if (catEq && !cats.includes(catEq)) catEq = '';
    $('#chips').innerHTML = `<button class="chip${catEq ? '' : ' activo'}" data-c="">Todo<i>${base.length}</i></button>` +
      cats.map((c) => `<button class="chip${c === catEq ? ' activo' : ''}" data-c="${esc(c)}">${esc(c)}<i>${base.filter((p) => p.cat === c).length}</i></button>`).join('');
    $$('#chips .chip').forEach((b) => b.addEventListener('click', () => { catEq = b.dataset.c; pintarEq(); }));
    const lista = filtrados(false);
    animarNumero($('#bTotal'), lista.length);
    const veh = vehiculo.texto();
    $('#verTienda').href = 'productos' + (catEq ? '?cat=' + encodeURIComponent(catEq) : '');
    $('#verTienda').textContent = veh ? `Ver todo para ${veh}` : 'Ver toda la tienda';
    riel.innerHTML = lista.length ? lista.map((p, i) => tarjeta(p, i, !!bMarca.value)).join('')
      : `<div class="riel-vacio">Aún no tenemos productos cargados para ${esc(veh || 'esta búsqueda')}. Escríbenos: muchas veces lo conseguimos igual.</div>`;
    riel.scrollLeft = 0;
  }
  async function cargarEq() {
    try {
      productos = await catalogo();
      selectores({ marca: bMarca, modelo: bModelo, ano: bAno }, productos, pintarEq);
      pintarEq();
    } catch {
      riel.innerHTML = '<div class="riel-vacio">No pudimos cargar el catálogo ahora. <a class="naranja" href="productos">Abre la tienda</a> o escríbenos por WhatsApp.</div>';
    }
  }
  new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { cargarEq(); ob.disconnect(); } }, { rootMargin: '800px' }).observe($('#equipamiento'));
  const paso = () => Math.min(riel.clientWidth * .8, 900);
  $('#rielIzq').addEventListener('click', () => riel.scrollBy({ left: -paso(), behavior: 'smooth' }));
  $('#rielDer').addEventListener('click', () => riel.scrollBy({ left: paso(), behavior: 'smooth' }));
  arrastre(riel);

  /* ============ Puntos del taller ============ */
  $$('.punto-info').forEach((p) => p.addEventListener('click', () => {
    const a = !p.classList.contains('abierto');
    $$('.punto-info').forEach((x) => x.classList.remove('abierto'));
    p.classList.toggle('abierto', a);
  }));
})();
