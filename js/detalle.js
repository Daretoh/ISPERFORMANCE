// ── Página de detalle ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async function () {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const container = document.getElementById('detalle-container');

  if (!id) { container.innerHTML = '<div class="detalle-error">Producto no especificado.</div>'; return; }

  const productos = await cargarProductos();
  window._todosProductos = productos;
  const producto = productos.find(p => p.id === id || p.uuid === id);
  if (!producto) { container.innerHTML = '<div class="detalle-error">Producto no encontrado.</div>'; return; }

  document.title = producto.nombre + ' — ISperformance';

  const specs    = [['Material', producto.material], ['Procedencia', producto.procedencia], ['Garantía', producto.garantia], ...producto.ficha.map(f => Array.isArray(f) ? f : [f.etiqueta ?? f.e, f.valor ?? f.v]).map(([a, b]) => [esc(a), esc(b)])].filter(([, v]) => v);
  const waLink   = 'https://wa.me/56985615636?text=' + encodeURIComponent('Hola, quiero cotizar: ' + producto.nombre + '. Mi camioneta es: ');
  const imgs     = producto.imagenes?.length ? producto.imagenes : [producto.imagen];
  const vehiculos = (producto.vehiculos || []).filter(v => v.marca);

  container.innerHTML = `
    <div class="detalle-grid">

      <!-- IMÁGENES -->
      <div class="detalle-imagenes">
        <div class="detalle-img-main">
          <img id="detalle-img-principal"
               src="${imgs[0]}"
               alt="${producto.nombre}"
               onerror="this.src='https://placehold.co/600x420/1A1A1A/FF6B00?text=${encodeURIComponent(producto.nombre)}'" />
          ${imgs.length > 1 ? `
          <button class="detalle-flecha detalle-flecha-ant" type="button" aria-label="Foto anterior"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
          <button class="detalle-flecha detalle-flecha-sig" type="button" aria-label="Foto siguiente"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></button>
          <span class="detalle-contador"><span id="detalle-foto-n">1</span> / ${imgs.length}</span>` : ''}
        </div>
        ${imgs.length > 1 ? `
        <div class="detalle-thumbs">
          ${imgs.map((url, i) => `
            <div class="detalle-thumb${i === 0 ? ' active' : ''}" data-img="${url}">
              <img src="${url}" alt="${producto.nombre}" loading="lazy"
                   onerror="this.parentElement.style.display='none'" />
            </div>`).join('')}
        </div>` : ''}
      </div>

      <!-- INFO -->
      <div class="detalle-info">
        <div class="detalle-breadcrumb">
          <a href="productos.html">Tienda</a>
          <span>›</span>
          <span>${producto.categoria}</span>
        </div>

        <span class="detalle-cat">${producto.categoria}</span>
        <h1 class="detalle-title">${producto.nombre}</h1>
        ${producto.vendor ? `<p class="detalle-vendor">Marca: <strong>${producto.vendor}</strong></p>` : ''}

        <div class="detalle-desc-html">${producto.descripcion}</div>

        <div class="detalle-specs">
          ${specs.map(([a, b]) => `<div class="detalle-spec"><div class="detalle-spec-label">${a}</div><div class="detalle-spec-value">${b}</div></div>`).join('')}
        </div>

        ${vehiculos.length ? `
        <div class="detalle-vehiculos">
          <div class="detalle-vehiculos-titulo">Compatible con (${vehiculos.length})</div>
          <div class="detalle-vehiculos-lista">
            ${vehiculos.map(v => {
              const rango = v.años.length ? `${Math.min(...v.años)}-${Math.max(...v.años)}` : '';
              return `<span class="compat-tag">${v.marca} ${v.modelo}${rango ? ' ' + rango : ''}</span>`;
            }).join('')}
          </div>
        </div>` : '<p class="detalle-acciones-hint">Dinos qué camioneta tienes y confirmamos si calza.</p>'}

        <div class="detalle-footer">
          <div class="detalle-precio-bloque">
            <span class="detalle-precio">${precioHtml(producto)}</span>
            ${producto.precio ? `<p class="detalle-precio-nota">Precio neto referencial${producto.precioVaria ? ', cambia según la camioneta' : ''}. Siempre cotiza antes de comprar: confirmamos precio, disponibilidad e instalación para tu camioneta.</p>` : ''}
            ${producto.stock === null ? '' :
              producto.stock > 0
                ? `<span class="stock-badge stock-in">En stock (${producto.stock})</span>`
                : `<span class="stock-badge stock-out">Sin stock</span>`
            }
          </div>
          <div class="detalle-acciones">
            <div class="detalle-acciones-compra">
              <a class="btn btn-primary" href="${waLink}" target="_blank" rel="noopener">Cotizar por WhatsApp</a>
              <button class="btn btn-outline" id="btn-add-carrito">Agregar a mi cotización</button>
            </div>
            <p class="detalle-acciones-hint">¿Quieres varios productos? Agrégalos a tu cotización y envíalos juntos.</p>
          </div>
        </div>
      </div>
    </div>`;

  // Carrusel: miniaturas, flechas, teclado y deslizar en el teléfono
  let actual = 0;
  const thumbs = [...document.querySelectorAll('.detalle-thumb')];
  function mostrar(i) {
    actual = (i + imgs.length) % imgs.length;
    document.getElementById('detalle-img-principal').src = imgs[actual];
    thumbs.forEach((t, k) => t.classList.toggle('active', k === actual));
    thumbs[actual]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const n = document.getElementById('detalle-foto-n'); if (n) n.textContent = actual + 1;
  }
  thumbs.forEach((el, k) => el.addEventListener('click', () => mostrar(k)));
  if (imgs.length > 1) {
    document.querySelector('.detalle-flecha-ant').addEventListener('click', () => mostrar(actual - 1));
    document.querySelector('.detalle-flecha-sig').addEventListener('click', () => mostrar(actual + 1));
    document.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') mostrar(actual - 1); if (e.key === 'ArrowRight') mostrar(actual + 1); });
    const marco = document.querySelector('.detalle-img-main');
    let x0 = null;
    marco.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    marco.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) mostrar(actual + (dx < 0 ? 1 : -1));
    });
  }

  document.getElementById('btn-add-carrito')?.addEventListener('click', () => {
    Carrito.add(producto);
    mostrarToast(producto.nombre, false);
  });

});
