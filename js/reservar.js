/* IS Performance · Reservar hora dentro del sitio (agenda en línea de ISgestión, función pública mkt-agenda)
   Todo enlace a la agenda (isgestion/agenda) abre este panel con lo elegido en el cotizador o en Detailing.
   Si la agenda no responde, el enlace abre la página de la agenda como antes. */
(() => {
  'use strict';
  const { $, $$, esc, pesos, sinTilde, vehiculo, wa } = window.ISC;
  const TOKEN = '26d16ce996fa86cb3906b4c52876706215706f1aee4caa46';
  const API = 'https://qipfzftvojxfsecjqdzh.supabase.co/functions/v1/mkt-agenda';
  // servicio de la web → texto que lleva el nombre del servicio en ISgestión
  const CLAVE = {
    core: 'limpieza basica', advance: 'limpieza intermedia', pro: 'limpieza avanzada', motor: 'motor',
    'pul-std': 'pulido estandar', 'pul-pre': 'pulido premium', 'cer-1': 'ceramico 1 ano', 'cer-2': 'ceramico 2 anos',
    'cer-3': 'ceramico 3 anos', 'cer-m': 'mantencion ceramica', int: 'integral interior', full: 'integral full',
    asientos: 'asientos', techo: 'techo', 'techo-p': 'techo', parabrisas: 'vidrios', laterales: 'vidrios', venta: 'venta',
  };
  const norma = (t) => sinTilde(t).replace(/[^a-z0-9]+/g, ' ').trim();
  const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fechaDe = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const fechaLarga = (s) => { const f = fechaDe(s); return `${['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]}`; };

  let datos = null, panel, estado = { fecha: '', hora: '' };

  function eleccion() {
    const D = window.ISP, d = window.ISC.detailing.get();
    if (!D) return { talla: null, sel: [], total: 0 };
    const talla = D.tallas.find((t) => t.id === d.talla) || null;
    const precio = (s) => s.fijo ?? (s.p && talla ? s.p[talla.id] : null);
    const sel = D.servicios.filter((s) => (d.elegidos || []).includes(s.id)).map((s) => ({ ...s, precio: precio(s) }));
    return { talla, sel, total: sel.reduce((a, s) => a + (s.precio || 0), 0) };
  }
  function servicioPrincipal(sel) {
    if (!datos) return '';
    const ordenados = [...sel].sort((a, b) => (b.precio || 0) - (a.precio || 0));
    for (const s of ordenados) {
      const c = CLAVE[s.id], x = c && datos.servicios.find((a) => norma(a.nombre).includes(c));
      if (x) return x.id;
    }
    return '';
  }

  function crearPanel() {
    panel = document.createElement('div');
    panel.innerHTML = `<div class="res-velo" data-cerrar-res></div>
      <aside class="reserva" id="reserva" role="dialog" aria-modal="true" aria-labelledby="resTitulo" aria-hidden="true">
        <div class="lista-cab"><div><small>Agenda en línea</small><h2 id="resTitulo">Reservar hora</h2></div>
          <button class="lista-cerrar" type="button" data-cerrar-res aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
        <div class="res-cuerpo" id="resCuerpo"></div>
      </aside>`;
    document.body.append(panel);
    panel.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar-res]')) abrir(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('reserva-abierta')) abrir(false); });
  }
  function abrir(si) {
    document.body.classList.toggle('reserva-abierta', si);
    document.body.classList.toggle('bloqueado', si);
    $('#reserva').setAttribute('aria-hidden', !si);
    if (si) setTimeout(() => $('#reserva .lista-cerrar')?.focus(), 50);
  }

  function pintar() {
    const c = $('#resCuerpo'), el = eleccion(), v = vehiculo.get();
    if (!datos.dias.length) {
      c.innerHTML = `<div class="lista-vacia"><p>No quedan horas libres en la agenda en línea por ahora.</p><a class="bt bt-naranja" href="${wa('Hola IS Performance, quiero agendar una hora.')}" target="_blank" rel="noopener">Agendar por WhatsApp</a></div>`;
      return;
    }
    if (!estado.fecha || !datos.dias.some((d) => d.fecha === estado.fecha)) estado.fecha = datos.dias[0].fecha;
    const dia = datos.dias.find((d) => d.fecha === estado.fecha);
    if (!dia.horas.includes(estado.hora)) estado.hora = '';
    const principal = servicioPrincipal(el.sel);
    const grupos = [...new Set(datos.servicios.map((s) => s.categoria || 'Servicios'))];
    c.innerHTML = `
      ${el.sel.length ? `<div class="res-eleccion">
        <div class="res-el-cab"><b>Lo que elegiste</b>${el.talla ? `<span>${esc(el.talla.nombre)} · talla ${el.talla.id}</span>` : ''}</div>
        <ul>${el.sel.map((s) => `<li><span>${esc(s.nombre)}</span><b>${s.precio ? pesos(s.precio) : 'A cotizar'}</b></li>`).join('')}</ul>
        ${el.total ? `<div class="res-el-total"><span>Total referencial</span><b>${pesos(el.total)}</b></div>` : ''}
        <a class="res-cambiar" href="${location.pathname.endsWith('detailing.html') ? '#servicios' : 'index.html#cotizar'}" data-cerrar-res>Cambiar servicios</a>
      </div>` : `<p class="res-intro">Elige el servicio, el día y la hora. Te confirmamos por WhatsApp.</p>`}
      <form id="resForm" novalidate>
        <label class="lista-campo"><span>Servicio principal</span>
          <select name="servicio_id" data-nativo>
            <option value="">No sé cuál elegir (evaluación sin compromiso)</option>
            ${grupos.map((g) => `<optgroup label="${esc(g)}">${datos.servicios.filter((s) => (s.categoria || 'Servicios') === g).map((s) => `<option value="${s.id}"${s.id === principal ? ' selected' : ''}>${esc(s.nombre)}${s.duracion ? ` · ${esc(s.duracion)}` : ''}</option>`).join('')}</optgroup>`).join('')}
          </select></label>
        <div class="res-paso"><span>Día</span>
          <div class="res-dias" role="radiogroup" aria-label="Día">${datos.dias.map((d) => { const f = fechaDe(d.fecha); return `<button type="button" role="radio" aria-checked="${d.fecha === estado.fecha}" class="res-dia${d.fecha === estado.fecha ? ' activo' : ''}" data-fecha="${d.fecha}"><small>${DIAS[f.getDay()]}</small><b>${f.getDate()}</b><small>${MESES[f.getMonth()]}</small></button>`; }).join('')}</div></div>
        <div class="res-paso"><span>Hora · ${fechaLarga(estado.fecha)}</span>
          <div class="res-horas" role="radiogroup" aria-label="Hora">${dia.horas.map((h) => `<button type="button" role="radio" aria-checked="${h === estado.hora}" class="res-hora${h === estado.hora ? ' activo' : ''}" data-hora="${h}">${h}</button>`).join('')}</div></div>
        <div class="res-fila">
          <label class="lista-campo"><span>Nombre y apellido *</span><input name="nombre" autocomplete="name" required maxlength="80"></label>
          <label class="lista-campo"><span>WhatsApp *</span><input name="telefono" type="tel" autocomplete="tel" inputmode="tel" placeholder="+56 9 1234 5678" required maxlength="25"></label>
        </div>
        <label class="lista-campo"><span>Correo</span><input name="correo" type="email" autocomplete="email" maxlength="120"></label>
        <div class="res-fila res-fila-3">
          <label class="lista-campo"><span>Marca</span><input name="marca" value="${esc(v.marca || '')}" maxlength="40"></label>
          <label class="lista-campo"><span>Modelo</span><input name="modelo" value="${esc(v.modelo || '')}" maxlength="60"></label>
          <label class="lista-campo"><span>Año</span><input name="anio" inputmode="numeric" value="${esc(v.ano || '')}" maxlength="4"></label>
        </div>
        <div class="res-fila">
          <label class="lista-campo"><span>Patente</span><input name="patente" maxlength="12" autocapitalize="characters"></label>
          <label class="lista-campo"><span>Comentario</span><input name="nota" maxlength="200" placeholder="Algo que debamos saber"></label>
        </div>
        <input class="res-trampa" name="sitio_web" tabindex="-1" autocomplete="off" aria-hidden="true">
        <label class="res-check"><input type="checkbox" name="inscribirse" checked><span>Inscribirme como cliente: guardamos tu historial y tu vehículo para atenderte más rápido.</span></label>
        <label class="res-check"><input type="checkbox" name="promociones"><span>Quiero recibir promociones y novedades por WhatsApp o correo.</span></label>
        <label class="res-check"><input type="checkbox" name="privacidad" required><span>Autorizo a Innovación y Servicios Performance a usar mis datos para agendar y atenderme (Ley 19.628 y Ley 21.719). *</span></label>
        <p class="res-error" id="resError" role="alert" hidden></p>
        <button class="bt bt-naranja bt-ancho" type="submit" id="resEnviar">Pedir hora</button>
        <p class="lista-nota">La hora queda pedida: el taller la confirma por WhatsApp.</p>
      </form>`;
    $$('.res-dia', c).forEach((b) => b.addEventListener('click', () => { guardarForm(); estado.fecha = b.dataset.fecha; estado.hora = ''; pintar(); $(`.res-dia[data-fecha="${estado.fecha}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' }); }));
    $$('.res-hora', c).forEach((b) => b.addEventListener('click', () => { estado.hora = b.dataset.hora; $$('.res-hora', c).forEach((x) => { const a = x === b; x.classList.toggle('activo', a); x.setAttribute('aria-checked', a); }); $('#resError').hidden = true; }));
    restaurarForm();
    $('#resForm').addEventListener('submit', enviar);
  }
  // lo escrito se mantiene al cambiar de día
  let escrito = {};
  function guardarForm() { const f = $('#resForm'); if (!f) return; escrito = Object.fromEntries([...f.elements].filter((x) => x.name).map((x) => [x.name, x.type === 'checkbox' ? x.checked : x.value])); }
  function restaurarForm() { const f = $('#resForm'); for (const [k, val] of Object.entries(escrito)) { const x = f.elements[k]; if (!x) continue; if (x.type === 'checkbox') x.checked = val; else x.value = val; } }

  async function enviar(e) {
    e.preventDefault();
    const f = e.target, err = $('#resError'), bt = $('#resEnviar');
    const falta = (m) => { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    if (!estado.hora) return falta('Elige una hora.');
    if (f.nombre.value.trim().length < 2) return falta('Escribe tu nombre.');
    if (f.telefono.value.replace(/\D/g, '').length < 8) return falta('Escribe un WhatsApp válido.');
    if (!f.privacidad.checked) return falta('Debes aceptar el uso de tus datos para agendar.');
    const el = eleccion();
    const detalle = el.sel.length ? `Desde la web${el.talla ? ` (talla ${el.talla.id})` : ''}: ${el.sel.map((s) => s.nombre + (s.precio ? ' ' + pesos(s.precio) : '')).join(', ')}${el.total ? `. Total referencial ${pesos(el.total)}` : ''}.` : '';
    const nota = [detalle, f.nota.value.trim()].filter(Boolean).join(' ').slice(0, 600);
    bt.disabled = true; bt.textContent = 'Enviando…'; err.hidden = true;
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        t: TOKEN, nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), correo: f.correo.value.trim(),
        marca: f.marca.value.trim(), modelo: f.modelo.value.trim(), anio: f.anio.value.trim(), patente: f.patente.value.trim(),
        servicio_id: f.servicio_id.value || null, fecha: estado.fecha, hora: estado.hora, nota,
        inscribirse: f.inscribirse.checked, promociones: f.promociones.checked, privacidad: true, sitio_web: f.sitio_web.value,
      }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.error) throw new Error(j.error || 'No se pudo agendar.');
      const servicio = datos.servicios.find((s) => s.id === f.servicio_id.value);
      $('#resCuerpo').innerHTML = `<div class="res-listo">
        <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
        <h3>¡Hora pedida!</h3>
        <p><b>${fechaLarga(estado.fecha)} a las ${estado.hora}</b>${servicio ? `<br>${esc(servicio.nombre)}` : ''}</p>
        <p>Te escribiremos por WhatsApp para confirmarla. Si necesitas cambiarla, escríbenos.</p>
        <a class="bt bt-linea-osc" href="${wa(`Hola IS Performance, pedí hora para el ${fechaLarga(estado.fecha)} a las ${estado.hora}.`)}" target="_blank" rel="noopener">Escribir por WhatsApp</a>
        ${j.tarjeta ? `<a class="res-cambiar" href="https://innovaservi.cl/isgestion/tarjeta/?t=${encodeURIComponent(j.tarjeta)}" target="_blank" rel="noopener">Ver mi tarjeta de cliente</a>` : ''}
      </div>`;
      datos = null; escrito = {};
    } catch (x) {
      bt.disabled = false; bt.textContent = 'Pedir hora';
      falta(x.message);
      if (/disponible/.test(x.message)) { datos = null; cargar(true); }
    }
  }

  async function cargar(repintar) {
    const r = await fetch(`${API}?t=${TOKEN}`);
    if (!r.ok) throw new Error('agenda');
    datos = await r.json();
    if (repintar) { guardarForm(); pintar(); }
  }

  document.addEventListener('click', async (e) => {
    const a = e.target.closest('a[href*="isgestion/agenda"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (!panel) crearPanel();
    document.body.classList.remove('menu-abierto', 'lista-abierta');
    $('#resCuerpo').innerHTML = '<div class="res-cargando"><span></span><span></span><span></span></div>';
    abrir(true);
    try { if (!datos) await cargar(); pintar(); }
    catch { abrir(false); open(a.href, '_blank', 'noopener'); }
  });
})();
