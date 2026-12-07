// ── Página de detalle ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async function () {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const container = document.getElementById('detalle-container');

  if (!id) { container.innerHTML = '<div class="detalle-error">Producto no especificado.</div>'; return; }

  const productos = await cargarProductos();
  window._todosProductos = productos;
  const producto = productos.find(p => p.id === id);
  if (!producto) { container.innerHTML = '<div class="detalle-error">Producto no encontrado.</div>'; return; }

  document.title = producto.nombre + ' — ISperformance';

  const specs    = [['Material', producto.material], ['Procedencia', producto.procedencia], ['Garantía', producto.garantia], ...producto.ficha.map(f => Array.isArray(f) ? f : [f.etiqueta, f.valor]).map(([a, b]) => [esc(a), esc(b)])].filter(([, v]) => v);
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
            <span class="detalle-precio">${producto.precio ? formatCLP(producto.precio) : 'Precio a cotizar'}</span>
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

  document.querySelectorAll('.detalle-thumb').forEach(el => {
    el.addEventListener('click', function () {
      document.getElementById('detalle-img-principal').src = this.dataset.img;
      document.querySelector('.detalle-thumb.active')?.classList.remove('active');
      this.classList.add('active');
    });
  });

  document.getElementById('btn-add-carrito')?.addEventListener('click', () => {
    Carrito.add(producto);
    mostrarToast(producto.nombre, false);
  });

});
