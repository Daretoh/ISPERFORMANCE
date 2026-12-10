// ── Carrito (localStorage) ──────────────────────────────────────────
const Carrito = {
  get() {
    try { return JSON.parse(localStorage.getItem('isp_cotizacion') || '[]'); } catch { return []; }
  },
  save(items) {
    localStorage.setItem('isp_cotizacion', JSON.stringify(items));
    Carrito.updateBadge();
  },
  add(producto) {
    const items = Carrito.get();
    const existe = items.find(i => i.id === producto.id);
    if (existe) {
      existe.qty       = (existe.qty || 1) + 1;
      existe.precio    = existe.precio    || producto.precio;
    } else {
      items.push({ id: producto.id, nombre: producto.nombre,
                   imagen: producto.imagen, precio: producto.precio, qty: 1 });
    }
    Carrito.save(items);
  },
  remove(id) {
    Carrito.save(Carrito.get().filter(i => i.id !== id));
  },
  clear() { Carrito.save([]); },
  count() { return Carrito.get().reduce((n, i) => n + (i.qty || 1), 0); },
  updateBadge() {
    const c = Carrito.count();
    document.querySelectorAll('.cart-badge').forEach(el => {
      el.textContent = c;
      el.style.display = c > 0 ? 'flex' : 'none';
    });
  }
};

// ── Utilidades ───────────────────────────────────────────────────────
function formatCLP(n) {
  return '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// ── Compatibilidad en carrito ────────────────────────────────────────
function actualizarCompatCarrito() {
  const marca  = document.getElementById('sol-marca')?.value.trim() || '';
  const modelo = document.getElementById('sol-modelo')?.value.trim() || '';
  const año    = parseInt(document.getElementById('sol-año')?.value) || 0;

  document.querySelectorAll('.cart-item-compat').forEach(el => {
    if (!marca) { el.textContent = ''; el.className = 'cart-item-compat'; return; }
    const prod = (window._todosProductos || []).find(p => p.nombre === el.dataset.nombre);
    if (!prod || !prod.vehiculos.length) { el.textContent = ''; return; }
    const ok = prod.vehiculos.some(v => {
      if (marca && v.marca !== marca) return false;
      if (modelo && v.modelo !== modelo) return false;
      if (año && !v.años.includes(año)) return false;
      return true;
    });
    el.textContent = ok ? '✓ Compatible' : '✗ No compatible con tu vehículo';
    el.className = 'cart-item-compat ' + (ok ? 'compat-ok' : 'compat-no');
  });
}

// ── Modal carrito ────────────────────────────────────────────────────
function cerrarCarrito() {
  const overlay = document.getElementById('cart-overlay');
  if (!overlay) return;
  overlay.classList.remove('visible');
  setTimeout(() => overlay.remove(), 250);
}

function abrirModalCarrito() {
  document.getElementById('cart-overlay')?.remove();

  const items = Carrito.get();
  const total = items.reduce((s, i) => s + (i.precio || 0) * (i.qty || 1), 0);

  const overlay = document.createElement('div');
  overlay.id = 'cart-overlay';
  overlay.innerHTML = `
    <div class="cart-modal">
      <div class="cart-modal-header">
        <h3>Tu selección</h3>
        <button class="cart-close" id="cart-close">✕</button>
      </div>
      <div class="cart-modal-items">
        ${items.length === 0
          ? '<p class="cart-empty">No has seleccionado productos.</p>'
          : items.map(i => `
            <div class="cart-item">
              <img src="${i.imagen}" alt="${i.nombre}" onerror="this.style.display='none'" />
              <div class="cart-item-info">
                <span class="cart-item-name">${i.nombre}</span>
                <span class="cart-item-qty">x${i.qty}${i.precio ? ' · ' + formatCLP(i.precio * i.qty) : ''}</span>
                <span class="cart-item-compat" data-nombre="${i.nombre}"></span>
              </div>
              <button class="cart-item-remove" data-id="${i.id}">✕</button>
            </div>`).join('')}
      </div>
      ${items.length > 0 ? `
        ${total > 0 ? `<div class="cart-total">Total referencial: <strong>${formatCLP(total)}</strong> + IVA<br><small>Te confirmamos el precio al cotizar.</small></div>` : ''}
        <div class="cart-modal-footer">
          <button class="btn btn-secondary" id="cart-seguir">← Seguir eligiendo</button>
          <div class="cart-footer-ctas">
            <button class="btn btn-primary" id="cart-solicitar-toggle">
              <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.108.55 4.086 1.512 5.802L0 24l6.389-1.674A11.94 11.94 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.007-1.371l-.36-.213-3.724.976.994-3.622-.234-.373A9.818 9.818 0 012.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z"/></svg>
              Pedir cotización
            </button>
          </div>
        </div>
        <div class="cart-instalacion-form" id="cart-instalacion-form">
          <p class="cart-solicitud-info">Cuéntanos qué camioneta tienes y te respondemos por WhatsApp con el precio.</p>
          <div class="cart-form">
            <input id="sol-nombre" type="text" placeholder="Tu nombre *" autocomplete="name" />
            <input id="sol-telefono" type="tel" placeholder="Teléfono / WhatsApp *" autocomplete="tel" />
            <div class="cart-form-vehiculo">
              <input id="sol-marca" type="text" placeholder="Marca (ej: Toyota)" />
              <input id="sol-modelo" type="text" placeholder="Modelo (ej: Hilux)" />
              <input id="sol-año" type="number" placeholder="Año" min="1990" max="2030" />
            </div>
            <textarea id="sol-nota" placeholder="¿Alguna consulta adicional? (opcional)" rows="2"></textarea>
          </div>
          <button class="btn btn-primary btn-enviar-consulta" id="cart-solicitar">
            <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.108.55 4.086 1.512 5.802L0 24l6.389-1.674A11.94 11.94 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.007-1.371l-.36-.213-3.724.976.994-3.622-.234-.373A9.818 9.818 0 012.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z"/></svg>
            Enviar por WhatsApp
          </button>
        </div>` : ''}
    </div>`;

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));

  document.getElementById('cart-close')?.addEventListener('click', cerrarCarrito);
  document.getElementById('cart-seguir')?.addEventListener('click', cerrarCarrito);
  overlay.addEventListener('click', e => { if (e.target === overlay) cerrarCarrito(); });

  document.getElementById('cart-solicitar-toggle')?.addEventListener('click', () => {
    const form = document.getElementById('cart-instalacion-form');
    if (!form) return;
    const open = form.classList.toggle('open');
    document.getElementById('cart-solicitar-toggle').textContent = open ? '✕ Cancelar' : '';
    if (open) {
      document.getElementById('cart-solicitar-toggle').innerHTML = '✕ Cancelar';
      form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      document.getElementById('cart-solicitar-toggle').innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.108.55 4.086 1.512 5.802L0 24l6.389-1.674A11.94 11.94 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.007-1.371l-.36-.213-3.724.976.994-3.622-.234-.373A9.818 9.818 0 012.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z"/></svg> Pedir cotización`;
    }
  });

  ['sol-marca', 'sol-modelo', 'sol-año'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', actualizarCompatCarrito);
  });

  overlay.querySelectorAll('.cart-item-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      Carrito.remove(btn.dataset.id);
      abrirModalCarrito();
    });
  });

  document.getElementById('cart-solicitar')?.addEventListener('click', () => {
    const nombre   = document.getElementById('sol-nombre').value.trim();
    const telefono = document.getElementById('sol-telefono').value.trim();
    const marca    = document.getElementById('sol-marca').value.trim();
    const modelo   = document.getElementById('sol-modelo').value.trim();
    const año      = document.getElementById('sol-año').value.trim();
    const nota     = document.getElementById('sol-nota').value.trim();

    if (!nombre || !telefono) {
      document.getElementById('sol-nombre').style.borderColor   = nombre   ? '' : '#f87171';
      document.getElementById('sol-telefono').style.borderColor = telefono ? '' : '#f87171';
      return;
    }

    const vehiculo = [marca, modelo, año].filter(Boolean).join(' ') || 'No especificado';
    const its  = Carrito.get();
    const prod = its.map(i => `- ${i.nombre} x${i.qty}${i.precio ? ' (' + formatCLP(i.precio * i.qty) + ')' : ''}`).join('\n');
    const tot  = its.reduce((s, i) => s + (i.precio || 0) * (i.qty || 1), 0);

    const msg = encodeURIComponent(
      `*Solicitud de cotización — ISperformance*\n\n` +
      `*Nombre:* ${nombre}\n` +
      `*Teléfono:* ${telefono}\n` +
      `*Vehículo:* ${vehiculo}\n\n` +
      `*Productos:*\n${prod}\n\n` +
      (tot ? `*Total referencial:* ${formatCLP(tot)} + IVA` : '') +
      (nota ? `\n\n*Consulta:* ${nota}` : '')
    );

    window.open(`https://wa.me/56985615636?text=${msg}`, '_blank');
    Carrito.clear();
    cerrarCarrito();
    mostrarToast('Listo: envía el mensaje que se abrió en WhatsApp.', true);
  });
}

// ── Toast ────────────────────────────────────────────────────────────
function mostrarToast(mensaje, esConfirmacion = false) {
  document.getElementById('isp-toast')?.remove();
  const toast = document.createElement('div');
  toast.id = 'isp-toast';
  if (esConfirmacion) {
    toast.innerHTML = `<span>✓ ${mensaje}</span>`;
  } else {
    toast.innerHTML = `
      <span>✓ <strong>${mensaje}</strong> agregado</span>
      <div class="toast-btns">
        <button id="toast-seguir">Seguir eligiendo</button>
        <button id="toast-carrito" class="toast-primary">Ver selección</button>
      </div>`;
  }
  document.body.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('visible'));

  const hide = () => { toast.classList.remove('visible'); setTimeout(() => toast.remove(), 300); };
  document.getElementById('toast-seguir')?.addEventListener('click', hide);
  document.getElementById('toast-carrito')?.addEventListener('click', () => { hide(); abrirModalCarrito(); });
  setTimeout(hide, esConfirmacion ? 4000 : 5000);
}

// ── Inicializar badge y botón de carrito en navbar ───────────────────
document.addEventListener('DOMContentLoaded', () => {
  Carrito.updateBadge();
  document.getElementById('nav-cart-btn')?.addEventListener('click', abrirModalCarrito);
});
