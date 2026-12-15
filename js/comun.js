/* IS Performance · lo común a todas las páginas (barra, menú, techo, catálogo, lista de cotización) */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const finoPuntero = matchMedia('(pointer: fine)').matches;
  const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WA = '56985615636';
  const AGENDA = 'https://innovaservi.cl/isgestion/agenda/?t=26d16ce996fa86cb3906b4c52876706215706f1aee4caa46';
  // Solicitudes de cotización a ISgestión (Cotizaciones → Solicitudes de IS Performance; enlace público de la empresa)
  const SOLICITUD = 'https://qipfzftvojxfsecjqdzh.supabase.co/functions/v1/cot-solicitud';
  const SOLICITUD_T = '524a081342bdbb7496506844f9d9847374c688cbbab697ca';
  /* ============ Visitas (ISgestión → Marketing → Visitas web) ============
     Anónimo: un código al azar que dura lo que dura la pestaña; nunca nombre, teléfono ni IP. No cuenta en local
     (salvo ?medir=1), ni a los robots, ni al equipo: abrir una vez la web con ?equipo=1 en cada equipo (?equipo=0 lo quita). */
  const VISITAS = 'https://qipfzftvojxfsecjqdzh.supabase.co/functions/v1/web-visitas';
  const medir = (() => {
    const q = new URLSearchParams(location.search);
    let activo = true, cola = [], reloj = 0, v = null;
    try {
      if (q.get('equipo') === '1') localStorage.setItem('isp_equipo', '1');
      if (q.get('equipo') === '0') localStorage.removeItem('isp_equipo');
      const local = /^(localhost|127\.|192\.168\.)/.test(location.hostname) && q.get('medir') !== '1';
      activo = !local && !navigator.webdriver && !localStorage.getItem('isp_equipo');
      v = JSON.parse(sessionStorage.getItem('isp_visita') || 'null');
      if (activo && !v) {
        let ref = '';
        try { ref = new URL(document.referrer).hostname; } catch {}
        if (ref === location.hostname) ref = '';
        v = { id: [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join(''), origen: q.get('utm_source') || ref, campana: q.get('utm_campaign') || '' };
        sessionStorage.setItem('isp_visita', JSON.stringify(v));
      }
    } catch { activo = false; }
    const enviar = () => {
      clearTimeout(reloj); reloj = 0;
      if (!activo || !cola.length) return;
      const cuerpo = JSON.stringify({ t: AGENDA.split('t=')[1], visita: v.id, origen: v.origen, campana: v.campana, movil: matchMedia('(pointer: coarse)').matches, eventos: cola.splice(0, 20) });
      try { if (!navigator.sendBeacon(VISITAS, cuerpo)) throw 0; } catch { fetch(VISITAS, { method: 'POST', body: cuerpo, keepalive: true }).catch(() => {}); }
    };
    addEventListener('pagehide', enviar);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') enviar(); });
    return (tipo, d = {}) => {
      if (!activo) return;
      cola.push({ tipo, pagina: location.pathname.replace(/(index)?\.html$/, '') || '/', ...d });
      if (cola.length >= 15) enviar(); else if (!reloj) reloj = setTimeout(enviar, 1500);
    };
  })();
  medir('pagina');
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a) return;
    if (/^https:\/\/wa\.me\//.test(a.href)) medir('whatsapp', { producto: document.body.dataset.uuid || '' });
    else if (a.href.startsWith(AGENDA)) medir('agenda');
  }, true);
  const pesos = (n) => '$' + Math.round(n).toLocaleString('es-CL');
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const slug = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const sinTilde = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const wa = (texto) => `https://wa.me/${WA}?text=${encodeURIComponent(texto)}`;
  const FLECHA = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const MAS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
  const LISTO = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  /* ============ Techo hexagonal en 3D ============ */
  function techo(canvas, op = {}) {
    if (!canvas) return { empujar() {} };
    const ctx = canvas.getContext('2d');
    const R = 1, FILA = Math.sqrt(3) * R, COL = 1.5 * R;
    const ALTO = op.alto ?? 2.1, HORIZ = op.horizonte ?? .5, LEJOS = 19;
    let w = 0, h = 0, f = 1, hy = 0, camZ = 0, camX = 0, camXObj = 0;
    let px = -9999, py = -9999, pxS = -9999, pyS = -9999, visible = true, extraZ = 0;
    const t0 = performance.now(); let ultimo = t0;
    const estado = new Map();
    const encendido = sinMovimiento ? 0 : (op.encender ?? 1600);
    function medir() {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height; canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      f = Math.max(w, h * 1.3) * .62; hy = h * HORIZ;
    }
    function hex(i, j) {
      const k = i + ',' + j;
      let e = estado.get(k);
      if (!e) {
        const ahora = performance.now() - t0;
        e = { on: ahora > encendido + 400 ? -1 : j * 95 + Math.abs(i) * 25 + Math.random() * 380, b: 0, parp: Math.random() < .08 };
        estado.set(k, e);
      }
      return e;
    }
    const proy = (X, Z) => { const zc = Z - camZ; return [w / 2 + f * (X - camX) / zc, hy - f * ALTO / zc]; };
    function dibujar(ahora) {
      const dt = Math.min(64, ahora - ultimo) / 1000; ultimo = ahora;
      const t = ahora - t0;
      if (!sinMovimiento) camZ += dt * (op.velocidad ?? .22) + extraZ;
      extraZ *= .9; camX += (camXObj - camX) * .04;
      pxS += (px - pxS) * .18; pyS += (py - pyS) * .18;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      const j0 = Math.floor(camZ / FILA) - 1, j1 = j0 + Math.ceil(LEJOS / FILA) + 2;
      const i1 = Math.ceil(((w / f) * LEJOS * .55 + 2) / COL), i0 = -i1;
      for (let j = j1; j >= j0; j--) {
        for (let i = i0; i <= i1; i++) {
          const X = i * COL, Z = j * FILA + (i & 1 ? FILA / 2 : 0), zc = Z - camZ;
          if (zc < 1.35 || zc > LEJOS) continue;
          const e = hex(i, j);
          let base;
          if (e.on < 0 || t > e.on + 260) base = 1; else if (t < e.on) base = 0; else base = Math.random() < .5 ? 1 : .15;
          if (e.parp && Math.random() < .004) base = .3;
          const [cx, cy] = proy(X, Z);
          const luz = Math.max(0, 1 - Math.hypot(cx - pxS, cy - pyS) / (op.radio ?? 280));
          e.b += (base * ((op.base ?? .4) + luz * .8) - e.b) * .16;
          const lejos = Math.min(1, Math.max(0, (LEJOS - zc) / (LEJOS * .75)));
          const a = e.b * lejos * lejos * Math.min(1, (zc - 1.35) / 1.4) * (op.intensidad ?? 1);
          if (a < .01) continue;
          const lw = Math.max(.45, (op.grosor ?? 4.2) / zc);
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a1 = Math.PI / 3 * k, a2 = Math.PI / 3 * (k + 1), g = .07;
            const xa = X + Math.cos(a1) * R, za = Z + Math.sin(a1) * R, xb = X + Math.cos(a2) * R, zb = Z + Math.sin(a2) * R;
            const p1 = proy(xa + (xb - xa) * g, za + (zb - za) * g), p2 = proy(xb - (xb - xa) * g, zb - (zb - za) * g);
            ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
          }
          ctx.strokeStyle = `rgba(255,140,40,${a * .07 * (.4 + luz * 2)})`; ctx.lineWidth = lw * 7; ctx.stroke();
          ctx.strokeStyle = `rgba(255,246,236,${a * .16})`; ctx.lineWidth = lw * 2.8; ctx.stroke();
          ctx.strokeStyle = `rgba(255,252,248,${Math.min(1, a * .95)})`; ctx.lineWidth = lw; ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      if (visible) requestAnimationFrame(dibujar);
    }
    medir(); addEventListener('resize', medir);
    const zona = canvas.parentElement;
    if (finoPuntero) {
      zona.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        px = e.clientX - r.left; py = e.clientY - r.top; camXObj = ((e.clientX / innerWidth) - .5) * 1.1;
      });
      zona.addEventListener('pointerleave', () => { px = py = -9999; camXObj = 0; });
    } else {
      const vagar = () => { const s = (performance.now() - t0) / 1000; px = w * (.5 + .38 * Math.sin(s * .45)); py = h * (.22 + .1 * Math.cos(s * .7)); if (visible) requestAnimationFrame(vagar); };
      requestAnimationFrame(vagar);
    }
    new IntersectionObserver(([en]) => {
      const antes = visible; visible = en.isIntersecting;
      if (visible && !antes) { ultimo = performance.now(); requestAnimationFrame(dibujar); }
    }).observe(canvas);
    requestAnimationFrame(dibujar);
    return { empujar: (v) => { extraZ += v; } };
  }

  /* ============ Catálogo en vivo (ISgestión) ============ */
  const CATALOGO = 'https://qipfzftvojxfsecjqdzh.supabase.co/functions/v1/catalogo-web?t=c86e5ffd6b8e09e370fce92fe48d2a6f84fe4138bb42600c';
  const MARCAS = { greatwall: 'Great Wall', 'great wall': 'Great Wall', 'mercedes-benz': 'Mercedes-Benz', 'mercedes benz': 'Mercedes-Benz', mercedes: 'Mercedes-Benz', ssangyong: 'SsangYong', ram: 'RAM', jmc: 'JMC', jac: 'JAC', mg: 'MG', byd: 'BYD', bmw: 'BMW' };
  const marcaUnica = (t) => { const x = String(t || '').trim(); return MARCAS[x.toLowerCase()] || x.charAt(0).toUpperCase() + x.slice(1); };
  const ANO_HOY = new Date().getFullYear() + 1;
  // Modelo base + versión: la lista de Bulder trae "Ranger XLT", "Hilux Revo", "1500 New Body Con Rambox"... como modelos
  // distintos. La tienda elige por modelo base (Ranger, Hilux, 1500) y muestra la versión aparte.
  const BASES = {
    Toyota: ['Hilux', '4 Runner', 'FJ Cruiser', 'Land Cruiser', 'Prado', 'RAV4', 'Tundra', 'Tacoma', 'Yaris Cross'],
    Ford: ['Ranger', 'F-150', 'Bronco Sport', 'Bronco', 'Maverick', 'Explorer', 'Expedition', 'Edge', 'Territory'],
    Chevrolet: ['Silverado 1500', 'Silverado', 'Colorado', 'D-Max', 'Suburban', 'Tahoe', 'Traverse', 'Blazer'],
    RAM: ['1500', '2500', 'Dakota', 'Rampage'],
    Jeep: ['Gladiator', 'Grand Cherokee L', 'Grand Cherokee', 'Wrangler'],
    Mitsubishi: ['L-200', 'Outlander'], Nissan: ['NP300', 'Navara', 'Pathfinder', 'X-Trail'],
    BYD: ['Shark'], Kia: ['Tasman'], Volkswagen: ['Amarok', 'Atlas', 'Tiguan'], Suzuki: ['Jimny', 'Baleno', 'Swift'],
    Mazda: ['BT-50', 'CX-30', 'CX-5', 'CX-60', 'CX-9', 'CX-90', '3'],
  };
  const ALIAS = { 'Mazda|CX5': 'CX-5', 'Mazda|CX9': 'CX-9', 'Porsche|Macann': 'Macan', 'Volkswagen|Tijuan': 'Tiguan', 'Toyota|Fj Cruiser': 'FJ Cruiser' };
  function partirModelo(marca, texto) {
    let t = String(texto || '').replace(/\s+/g, ' ').trim();
    for (const [k, v] of Object.entries(ALIAS)) { const [m, a] = k.split('|'); if (m === marca && (t === a || t.startsWith(a + ' '))) t = v + t.slice(a.length); }
    const base = (BASES[marca] || []).find((b) => t.toLowerCase() === b.toLowerCase() || t.toLowerCase().startsWith(b.toLowerCase() + ' '));
    const r = base ? { modelo: base === 'Silverado' ? 'Silverado 1500' : base, detalle: t.slice(base.length).trim() }
      : (([, a, b]) => (a ? { modelo: a, detalle: b } : { modelo: t, detalle: '' }))(t.match(/^(.+?)\s+((?:Con|Sin|Cabina|No)\b.*)$/) || []);
    // "Revo", "JT", "New Body", "Classic", "JK/JL" son la generación (ya la separa el año): no son otra versión
    r.extra = r.detalle.replace(/\b(Revo|JT|JK|JL|New Body|Classic|2 y 4 Puertas)\b/gi, '').replace(/\s+/g, ' ').trim();
    return r;
  }
  // Versiones de un producto que calzan con la camioneta elegida
  function versionesPara(p, v = vehiculo.get()) {
    if (!v.marca) return [];
    const a = +v.ano;
    return p.veh.filter((x) => x.marca === v.marca && (!v.modelo || x.modelo === v.modelo) && (!a || (a >= x.desde && a <= x.hasta)));
  }
  let promesa = null, listaPacks = [], ordenCat = [];
  const packs = () => catalogo().then(() => listaPacks);
  function catalogo() {
    if (promesa) return promesa;
    promesa = fetch(CATALOGO).then((r) => { if (!r.ok) throw new Error('catálogo ' + r.status); return r.json(); }).then((d) => {
      const cat = Object.fromEntries(d.categorias.map((c) => [c.id, c.nombre]));
      ordenCat = d.categorias.map((c) => c.nombre);   // la base las manda en el orden de ISgestión
      const marca = Object.fromEntries((d.marcas || []).map((m) => [m.id, m]));
      const tipo = Object.fromEntries((d.tipos || []).map((t) => [t.id, t]));   // qué es cada cosa (ISgestión, Catálogo 006)
      const usados = new Set();
      const ps = d.productos.map((p) => {
        let id = slug(p.nombre) || p.id;
        if (usados.has(id)) id += '-' + p.id.slice(0, 4);
        usados.add(id);
        const precios = [p.precio, ...p.versiones.map((v) => v.precio)].filter((x) => x > 0);
        return {
          id, uuid: p.id, nombre: p.nombre, cat: cat[p.categoria_id] || 'Accesorios', sec: p.seccion || '',
          marca: marca[p.marca_id]?.nombre || '', marcaLogo: marca[p.marca_id]?.logo || '',
          tipo: tipo[p.tipo_id]?.nombre || '', tipoInfo: tipo[p.tipo_id] || null,
          desc: p.descripcion || '', ficha: p.ficha || [], garantia: p.garantia || '', material: p.material || '', procedencia: p.procedencia || '',
          fotos: p.fotos || [], videos: p.videos || [], precio: precios.length ? Math.min(...precios) : 0, varia: new Set(precios).size > 1,
          enStock: p.en_stock ?? null,   // marca En stock de ISgestión (Catálogo 010); falso = a pedido
          veh: p.versiones.filter((v) => v.marca).map((v) => { const marca = marcaUnica(v.marca); return { marca, ...partirModelo(marca, v.modelo), variante: v.variante || '', desde: v.desde || 1990, hasta: v.hasta || ANO_HOY, cabina: v.cabina || '', precio: v.precio || 0 }; }),
        };
      });
      // Packs (Catálogo 008): grupos de productos alternativos con descuento
      const porUuid = Object.fromEntries(ps.map((p) => [p.uuid, p]));
      listaPacks = (d.packs || []).map((k) => ({ id: k.id, nombre: k.nombre, resumen: k.resumen || '', desc: k.descripcion || '', descuento: +k.descuento || 0,
        items: (k.items || []).map((i) => ({ grupo: i.grupo, p: porUuid[i.producto_id] })).filter((i) => i.p) })).filter((k) => k.items.length);
      return ps;
    });
    promesa.catch(() => { promesa = null; });
    return promesa;
  }
  const ordenar = (a) => [...new Set(a)].filter(Boolean).sort((x, y) => x.localeCompare(y, 'es'));
  // Categorías en el orden de ISgestión (Catálogo → orden); las que no vienen, al final por nombre
  const pos = (c) => { const i = ordenCat.indexOf(c); return i < 0 ? 1e6 : i; };
  const ordenarCats = (a) => ordenar(a).sort((x, y) => pos(x) - pos(y));

  // Camioneta elegida: se recuerda entre páginas
  const rutaProducto = (id) => (window.ISC_PAGINAS?.has(id) ? `tienda/${id}` : `producto?id=${encodeURIComponent(id)}`);   // js/paginas.js: las que tienen página propia
  const vehiculo = {
    get() { try { return JSON.parse(localStorage.getItem('isp_vehiculo') || '{}'); } catch { return {}; } },
    set(v) {
      localStorage.setItem('isp_vehiculo', JSON.stringify(v || {}));
      if (v?.marca && v.modelo) medir('camioneta', { detalle: `${v.marca} ${v.modelo}` });
    },
    texto(v = vehiculo.get()) { return [v.marca, v.modelo, v.ano].filter(Boolean).join(' '); },
  };
  // 'si' le queda; 'version' le queda solo a una versión (Raptor, Con Rambox…): confirmar; 'consultar' sin camionetas
  // cargadas (universal); 'no' no le queda
  function calce(p, v = vehiculo.get()) {
    if (!v.marca) return 'si';
    if (!p.veh.length) return 'consultar';
    const c = versionesPara(p, v);
    if (!c.length) return 'no';
    if (!v.modelo || c.some((x) => !x.extra)) return 'si';
    // "Con Rambox" y "Sin Rambox" juntos cubren todas las versiones
    const ex = new Set(c.map((x) => x.extra.toLowerCase()));
    return [...ex].some((e) => e.startsWith('con ') && ex.has('sin ' + e.slice(4))) ? 'si' : 'version';
  }
  // Selectores marca → modelo → año que comparten la camioneta recordada
  function selectores({ marca, modelo, ano }, productos, alCambiar) {
    const v = vehiculo.get();
    const llenarMarcas = () => { marca.innerHTML = '<option value="">Todas</option>' + ordenar(productos.flatMap((p) => p.veh.map((x) => x.marca))).map((m) => `<option>${esc(m)}</option>`).join(''); };
    const llenarModelos = () => {
      const m = marca.value; modelo.disabled = !m;
      modelo.innerHTML = m ? '<option value="">Todos</option>' + ordenar(productos.flatMap((p) => p.veh.filter((x) => x.marca === m).map((x) => x.modelo))).map((x) => `<option>${esc(x)}</option>`).join('') : '<option value="">Elige marca</option>';
    };
    const llenarAnos = () => {
      const m = marca.value, mo = modelo.value; ano.disabled = !mo;
      const anos = new Set();
      if (mo) productos.forEach((p) => p.veh.filter((x) => x.marca === m && x.modelo === mo).forEach((x) => { for (let a = Math.max(x.desde, 2000); a <= Math.min(x.hasta, ANO_HOY); a++) anos.add(a); }));
      ano.innerHTML = '<option value="">Cualquiera</option>' + [...anos].sort((a, b) => b - a).map((a) => `<option>${a}</option>`).join('');
    };
    const guardar = () => { vehiculo.set({ marca: marca.value, modelo: modelo.value, ano: ano.value }); alCambiar?.(); };
    llenarMarcas();
    if (v.marca && [...marca.options].some((o) => o.value === v.marca)) {
      marca.value = v.marca; llenarModelos();
      if (v.modelo && [...modelo.options].some((o) => o.value === v.modelo)) { modelo.value = v.modelo; llenarAnos(); if (v.ano) ano.value = v.ano; }
    } else { llenarModelos(); llenarAnos(); }
    marca.addEventListener('change', () => { llenarModelos(); llenarAnos(); guardar(); });
    modelo.addEventListener('change', () => { llenarAnos(); guardar(); });
    ano.addEventListener('change', guardar);
    return { poner(v2) { vehiculo.set(v2); marca.value = v2.marca || ''; llenarModelos(); modelo.value = v2.modelo || ''; llenarAnos(); ano.value = v2.ano || ''; alCambiar?.(); } };
  }

  // Precio de la tarjeta: con camioneta elegida, el de sus versiones (no el más barato de todo el producto)
  function precioPara(p, v = vehiculo.get()) {
    if (!v.marca || !p.veh.length) return { precio: p.precio, varia: p.varia };
    const ps = versionesPara(p, v).map((x) => x.precio).filter((x) => x > 0);
    return ps.length ? { precio: Math.min(...ps), varia: new Set(ps).size > 1 } : { precio: p.precio, varia: p.varia };
  }
  const precioHtml = (p) => p.precio ? `${p.varia ? 'Desde ' : ''}${pesos(p.precio)}<small>+ IVA</small>` : 'Cotizar';
  const stockHtml = (p) => (p.enStock == null ? '' : `<span class="stock${p.enStock ? ' si' : ''}">${p.enStock ? 'En stock' : 'A pedido'}</span>`);
  function tarjeta(p, i = 0, conCalce = false) {
    const c = conCalce ? calce(p) : '';
    const pr = c === 'si' || c === 'version' ? precioPara(p) : p;
    return `<a class="prod" href="${rutaProducto(p.id)}" style="animation-delay:${Math.min(i, 8) * 45}ms">
      <div class="prod-foto">${p.fotos[0] ? `<img src="${esc(p.fotos[0])}" alt="${esc(p.nombre)}" loading="lazy">` : '<div class="prod-sinfoto"></div>'}${p.fotos[1] ? `<img src="${esc(p.fotos[1])}" alt="" loading="lazy">` : ''}${p.sec ? `<span class="prod-sec">${esc(p.sec)}</span>` : ''}${c ? `<span class="prod-calce ${c}">${c === 'si' ? 'Le queda a tu camioneta' : c === 'version' ? 'Según la versión' : 'Consulta si le queda'}</span>` : ''}</div>
      <div class="prod-txt"><small${p.tipoInfo?.resumen ? ` title="${esc(p.tipoInfo.resumen)}"` : ''}>${esc(p.tipo || p.cat)}${p.marca ? ' · ' + esc(p.marca) : ''}</small><h4>${esc(p.nombre)}</h4>${stockHtml(p)}
        <div class="prod-precio"><b>${precioHtml(pr)}</b><button class="prod-mas${lista.tiene(p.id) ? ' en-lista' : ''}" type="button" data-agregar="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} a la cotización">${lista.tiene(p.id) ? LISTO : MAS}</button></div></div>
    </a>`;
  }
  function animarNumero(el, v) {
    if (!el) return;
    if (!window.gsap || sinMovimiento) { el.textContent = v; return; }
    el._o = el._o || { v: +el.textContent || 0 };
    gsap.to(el._o, { v, duration: .5, ease: 'power2.out', overwrite: true, onUpdate: () => { el.textContent = Math.round(el._o.v); } });
  }
  function arrastre(riel) {
    if (!finoPuntero || !riel) return;
    let ini = null;
    riel.addEventListener('pointerdown', (e) => { if (e.button) return; ini = { x: e.clientX, s: riel.scrollLeft, mov: false }; });
    addEventListener('pointermove', (e) => {
      if (!ini) return;
      const dx = e.clientX - ini.x;
      if (Math.abs(dx) > 6) { ini.mov = true; riel.classList.add('arrastrando'); }
      if (ini.mov) riel.scrollLeft = ini.s - dx;
    });
    addEventListener('pointerup', () => { if (ini?.mov) setTimeout(() => riel.classList.remove('arrastrando'), 0); ini = null; });
  }

  /* ============ Lista de cotización (misma clave que la tienda anterior) ============ */
  const lista = {
    get() { try { return JSON.parse(localStorage.getItem('isp_cotizacion') || '[]'); } catch { return []; } },
    guardar(items) { localStorage.setItem('isp_cotizacion', JSON.stringify(items)); pintarLista(); },
    tiene(id) { return lista.get().some((x) => x.id === id); },
    // Pack armado: una línea con lo elegido en cada grupo y el total con su descuento
    agregarPack(k) {
      const items = lista.get(), x = items.find((i) => i.id === k.id);
      if (x) x.qty = (x.qty || 1) + 1; else items.push({ id: k.id, pack: true, nombre: k.nombre, partes: k.partes, imagen: k.imagen || '', precio: k.precio || 0, varia: !!k.varia, qty: 1 });
      lista.guardar(items); aviso(`<b>${esc(k.nombre)}</b> quedó en tu cotización`, true);
      medir('agregar');
    },
    agregar(p) {
      const items = lista.get(), x = items.find((i) => i.id === p.id);
      const pr = p.veh ? precioPara(p) : p;   // con camioneta elegida, su precio
      if (x) x.qty = (x.qty || 1) + 1; else items.push({ id: p.id, nombre: p.nombre, imagen: p.fotos?.[0] || p.imagen || '', precio: pr.precio || 0, varia: !!pr.varia, qty: 1 });
      lista.guardar(items); aviso(`<b>${esc(p.nombre)}</b> quedó en tu cotización`, true);
      medir('agregar', { producto: p.uuid || '' });
    },
    cambiar(id, d) { const items = lista.get(), x = items.find((i) => i.id === id); if (!x) return; x.qty = Math.max(0, (x.qty || 1) + d); lista.guardar(items.filter((i) => i.qty > 0)); },
    quitar(id) { lista.guardar(lista.get().filter((i) => i.id !== id)); },
    cantidad() { return lista.get().reduce((n, i) => n + (i.qty || 1), 0); },
  };
  function pintarLista() {
    const items = lista.get(), n = lista.cantidad();
    $$('.lista-n').forEach((b) => { b.textContent = n; b.hidden = !n; });
    const cuerpo = $('#listaItems');
    if (!cuerpo) return;
    $('#listaVeh').value = $('#listaVeh').value || vehiculo.texto();
    if (!items.length) {
      cuerpo.innerHTML = `<div class="lista-vacia"><svg viewBox="0 0 24 24"><path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><p>Tu cotización está vacía.</p><a class="bt bt-linea" href="productos">Ver la tienda</a></div>`;
      $('#listaPie').hidden = true; return;
    }
    $('#listaPie').hidden = false;
    cuerpo.innerHTML = items.map((i) => `<div class="lista-item">
      <a href="${i.pack ? 'productos#packs' : rutaProducto(i.id)}" class="lista-foto">${i.imagen ? `<img src="${esc(i.imagen)}" alt="">` : ''}</a>
      <div class="lista-txt"><a href="${i.pack ? 'productos#packs' : rutaProducto(i.id)}">${esc(i.nombre)}</a>${i.pack && i.partes?.length ? `<small class="lista-partes">${i.partes.map(esc).join(' · ')}</small>` : ''}<span>${i.precio ? (i.varia === false ? '' : 'Desde ') + pesos(i.precio) + ' + IVA' : 'Precio a cotizar'}</span>
        <div class="lista-cant"><button data-menos="${esc(i.id)}" aria-label="Uno menos">−</button><b>${i.qty || 1}</b><button data-mas="${esc(i.id)}" aria-label="Uno más">+</button><button class="lista-quitar" data-quitar="${esc(i.id)}">Quitar</button></div></div>
    </div>`).join('');
    const total = items.reduce((a, i) => a + (i.precio || 0) * (i.qty || 1), 0);
    $('#listaTotal').textContent = total ? pesos(total) + ' + IVA' : 'A cotizar';
  }
  function abrirLista(abrir = true) {
    document.body.classList.toggle('lista-abierta', abrir);
    document.body.classList.toggle('bloqueado', abrir);
    $('#lista')?.setAttribute('aria-hidden', !abrir);
    if (abrir) {
      pintarLista();
      // las fotos del catálogo vienen con enlace firmado que vence: se refrescan al abrir
      catalogo().then((ps) => {
        let cambio = false;
        const items = lista.get().map((i) => { const f = ps.find((p) => p.id === i.id)?.fotos[0]; if (f && f !== i.imagen) { cambio = true; return { ...i, imagen: f }; } return i; });
        if (cambio) lista.guardar(items);
      }).catch(() => {});
    }
  }
  let avisoT;
  function aviso(html, conBoton) {
    let el = $('#avisoFlota');
    if (!el) { el = document.createElement('div'); el.id = 'avisoFlota'; el.className = 'aviso-flota'; el.setAttribute('role', 'status'); document.body.append(el); }
    el.innerHTML = `<span>${html}</span>${conBoton ? '<button type="button" data-abrir-lista>Ver</button>' : ''}`;
    el.classList.add('visible'); clearTimeout(avisoT);
    avisoT = setTimeout(() => el.classList.remove('visible'), 3200);
  }

  /* ============ Arranque común ============ */
  function iniciar() {
    $$('.ano-actual').forEach((e) => { e.textContent = new Date().getFullYear(); });
    const barra = $('#barra'), cta = $('.movil-cta');
    let yAnt = scrollY;
    addEventListener('scroll', () => {
      const y = scrollY;
      barra?.classList.toggle('solida', y > 40);
      barra?.classList.toggle('oculta', y > 700 && y > yAnt + 2 && !document.body.classList.contains('menu-abierto'));
      if (y < yAnt - 2) barra?.classList.remove('oculta');
      cta?.classList.toggle('visible', y > innerHeight * .6 && (innerHeight + y) < document.body.scrollHeight - 300);
      yAnt = y;
    }, { passive: true });

    const menuBt = $('#menuBt');
    const menu = (abrir) => {
      document.body.classList.toggle('menu-abierto', abrir);
      document.body.classList.toggle('bloqueado', abrir);
      menuBt?.setAttribute('aria-expanded', abrir);
      $('#menu')?.setAttribute('aria-hidden', !abrir);
    };
    menuBt?.addEventListener('click', () => menu(!document.body.classList.contains('menu-abierto')));
    $$('#menu a').forEach((a) => a.addEventListener('click', () => menu(false)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') { menu(false); abrirLista(false); } });

    // enlace activo: página actual o sección visible
    const pagina = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
    $$('.barra-nav a, #menu a').forEach((a) => { if (a.dataset.pagina === pagina) a.classList.add('activo'); });
    const anclas = $$('.barra-nav a[href^="#"]');
    if (anclas.length) {
      const obs = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) anclas.forEach((a) => a.classList.toggle('activo', a.getAttribute('href') === '#' + e.target.id));
      }), { rootMargin: '-45% 0px -50% 0px' });
      anclas.forEach((a) => { const s = $(a.getAttribute('href')); if (s) obs.observe(s); });
    }

    // revelado, videos y botones con imán
    const obsRev = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); obsRev.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    $$('[data-revelar]').forEach((el) => obsRev.observe(el));
    const obsVid = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
    }), { threshold: .25 });
    $$('video[data-auto]').forEach((v) => obsVid.observe(v));
    $$('[data-video]').forEach((p) => {
      const v = $('video', p);
      if (!v) return;
      if (finoPuntero) { p.addEventListener('pointerenter', () => v.play().catch(() => {})); p.addEventListener('pointerleave', () => v.pause()); }
      else obsVid.observe(v);
    });
    if (finoPuntero && !sinMovimiento) $$('[data-iman]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });

    // progreso, franjas y cursor
    const barraProg = $('#progreso'), franjas = $$('.franja-fila');
    let velScroll = 0, ultY = scrollY, despl = 0;
    (function cuadro() {
      const y = scrollY, alto = document.documentElement.scrollHeight - innerHeight;
      if (barraProg) barraProg.style.transform = `scaleX(${alto > 0 ? y / alto : 0})`;
      velScroll += ((y - ultY) - velScroll) * .12; ultY = y;
      if (!sinMovimiento && franjas.length) {
        despl += .6 + Math.min(18, Math.abs(velScroll)) * .9;
        franjas.forEach((f) => { const ancho = f.scrollWidth / 2, x = ((despl * +f.dataset.vel) % ancho + ancho) % ancho; f.style.transform = `translateX(${-x}px)`; });
      }
      requestAnimationFrame(cuadro);
    })();
    if (finoPuntero && !sinMovimiento && $('#cursor')) {
      document.documentElement.classList.add('con-cursor');
      const cur = $('#cursor'), aro = $('.cursor-aro', cur), punto = $('.cursor-punto', cur), txt = $('#cursorTxt');
      let mx = -100, my = -100, ax = -100, ay = -100;
      addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; cur.classList.remove('oculto'); }, { passive: true });
      document.addEventListener('pointerleave', () => cur.classList.add('oculto'));
      (function seguir() {
        ax += (mx - ax) * .2; ay += (my - ay) * .2;
        punto.style.transform = `translate(${mx}px, ${my}px)`; aro.style.transform = `translate(${ax}px, ${ay}px)`;
        requestAnimationFrame(seguir);
      })();
      document.addEventListener('pointerover', (e) => {
        const conTxt = e.target.closest('[data-cursor]'), inter = e.target.closest('a, button, select, input, label, textarea');
        const sobreBoton = inter && conTxt && conTxt.contains(inter) && inter.matches('button');
        cur.classList.toggle('texto', !!conTxt && !sobreBoton);
        cur.classList.toggle('sobre', (!conTxt || sobreBoton) && !!inter);
        if (conTxt) txt.textContent = conTxt.dataset.cursor;
      });
    }

    // lista de cotización
    document.addEventListener('click', async (e) => {
      const ag = e.target.closest('[data-agregar]');
      if (ag) {
        e.preventDefault(); e.stopPropagation();
        const prods = await catalogo().catch(() => []);
        const p = prods.find((x) => x.id === ag.dataset.agregar);
        if (p) { lista.agregar(p); ag.classList.add('en-lista'); if (ag.classList.contains('prod-mas')) ag.innerHTML = LISTO; }
        return;
      }
      if (e.target.closest('[data-abrir-lista]')) { e.preventDefault(); abrirLista(true); return; }
      if (e.target.closest('[data-cerrar-lista]')) { abrirLista(false); return; }
      const m = e.target.closest('[data-mas]'), me = e.target.closest('[data-menos]'), q = e.target.closest('[data-quitar]');
      if (m) lista.cambiar(m.dataset.mas, 1);
      if (me) lista.cambiar(me.dataset.menos, -1);
      if (q) lista.quitar(q.dataset.quitar);
    });
    // Datos de contacto recordados en este navegador (solo para no volver a escribirlos)
    try {
      const c = JSON.parse(localStorage.getItem('isp_contacto') || '{}');
      if ($('#listaNombre') && c.nombre) $('#listaNombre').value = c.nombre;
      if ($('#listaTel') && c.telefono) $('#listaTel').value = c.telefono;
    } catch {}
    $('#listaEnviar')?.addEventListener('click', async () => {
      const bt = $('#listaEnviar'), err = $('#listaError');
      const items = lista.get(), veh = $('#listaVeh').value.trim(), nota = $('#listaNota').value.trim();
      const nombre = $('#listaNombre').value.trim(), telefono = $('#listaTel').value.trim();
      const error = (t) => { err.textContent = t; err.hidden = !t; };
      if (nombre.length < 2) { error('Escribe tu nombre para enviarte la cotización.'); $('#listaNombre').focus(); return; }
      if (telefono.replace(/\D/g, '').length < 8) { error('Escribe tu teléfono (9 dígitos) para contactarte.'); $('#listaTel').focus(); return; }
      if (!$('#listaAcepto').checked) { error('Marca la casilla para que podamos contactarte.'); return; }
      error('');
      try { localStorage.setItem('isp_contacto', JSON.stringify({ nombre, telefono })); } catch {}
      const lineas = items.map((i) => `• ${i.qty > 1 ? i.qty + ' × ' : ''}${i.nombre}${i.pack && i.partes?.length ? `: ${i.partes.join(' + ')}` : ''}${i.precio ? ` (${i.varia === false ? '' : 'desde '}${pesos(i.precio)} + IVA)` : ''}`);
      // WhatsApp se abre ya (si se abre después de esperar, el navegador lo bloquea) y se le pone la dirección al final
      const ventana = open('', '_blank');
      if (ventana) ventana.opener = null;
      bt.disabled = true; const textoBt = bt.textContent; bt.textContent = 'Enviando…';
      let codigo = '';
      try {
        const r = await fetch(SOLICITUD, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            t: SOLICITUD_T, servicio: 'Equipamiento (tienda web)', nombre, telefono, privacidad: true,
            sitio_web: $('#listaWeb').value,
            detalle: `${lineas.join('\n')}${veh ? `\nCamioneta: ${veh}` : ''}${nota ? `\nNota: ${nota}` : ''}\nDesde: ${location.href}`,
          }),
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.codigo) { codigo = j.codigo; medir('solicitud'); }
      } catch { /* sin conexión con ISgestión: igual sigue por WhatsApp */ }
      bt.disabled = false; bt.textContent = textoBt;
      medir('whatsapp');
      const txt = `Hola IS Performance, soy ${nombre} y quiero cotizar${codigo ? ` (solicitud ${codigo})` : ''}:\n${lineas.join('\n')}${veh ? `\nMi camioneta: ${veh}` : ''}${nota ? `\nNota: ${nota}` : ''}`;
      if (ventana) ventana.location.href = wa(txt); else location.href = wa(txt);
    });
    addEventListener('storage', (e) => { if (e.key === 'isp_cotizacion') pintarLista(); });
    pintarLista();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

  // Talla y servicios de detailing elegidos (cotizador del inicio, Detailing y Reservar hora)
  const detailing = {
    get() { try { return JSON.parse(localStorage.getItem('isp_detailing') || '{}'); } catch { return {}; } },
    set(v) { localStorage.setItem('isp_detailing', JSON.stringify(v || {})); },
  };

  window.ISC = { $, $$, finoPuntero, sinMovimiento, WA, AGENDA, pesos, esc, slug, sinTilde, wa, medir, rutaProducto, FLECHA, MAS, LISTO, techo, catalogo, ordenar, ordenarCats, vehiculo, calce, versionesPara, precioPara, packs, selectores, tarjeta, stockHtml, precioHtml, animarNumero, arrastre, lista, aviso, abrirLista, detailing };
})();
