// Productos de la tienda: catalogo.json, una foto del Catálogo de ISgestión (marca/performance/web/tienda/traer-catalogo.mjs)
// + compatibilidad.csv (qué camionetas le sirven a cada producto). Sin Shopify: se cotiza por WhatsApp.
const CAT_MAP = { 'Tapas y lonas': 'Tapas', 'Pisaderas': 'Pisaderas', 'Barras y racks': 'Barras', 'Accesorios': 'Accesorios' };
const CATEGORIAS = ['Tapas', 'Pisaderas', 'Barras', 'Accesorios'];
// Producto del catálogo → nombre en compatibilidad.csv (solo los que son el mismo producto)
const COMPAT = {
  'retrax-one-xr': 'RETRAX ONE XR', 'retrax-one-mx': 'RETRAX ONE MX', 'shark-heavy-duty': 'Pisadera Shark Heavy Duty Texturado',
  'heavy-duty-trd': 'Pisadera Heavy Duty TRD', 'infinity': 'Pisadera Infinity de Brasil — Aluminio Negro',
  'enganche-americano': 'Enganche Americano de Remolque', 'caja-multiuso': 'Caja Multiuso Pickup con Llave',
  'du-ha-box': 'Organizador DUHA bajo Asiento Trasero', 'amortiguador-portalon': 'Amortiguador de Portalón Pickup',
  'extension-tapabarro': 'Extensión de Tapabarro (varios modelos)', 'bota-agua': 'Aleta Bota Agua (Extensión Tapabarro Exterior)',
  'guardabarro': 'Guarda Barro para Camioneta (varios modelos)', 'deflectores': 'Deflector de Capot (varios modelos)',
  'toma-de-aire-capot': 'Toma Aire para Capot (varios modelos)',
};
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].replace(/^\ufeff/, '').split(',').map(h => h.trim());
  return lines.slice(1).map(line => {
    const vals = [];
    let field = '', quoted = false;
    for (const ch of line) {
      if (ch === '"') { quoted = !quoted; continue; }
      if (ch === ',' && !quoted) { vals.push(field); field = ''; continue; }
      field += ch;
    }
    vals.push(field);
    return Object.fromEntries(headers.map((h, i) => [h, (vals[i] || '').trim()]));
  });
}

function vehiculo(marca, modelo, desde, hasta) {
  const fin = parseInt(hasta) || new Date().getFullYear();
  const años = [];
  for (let a = parseInt(desde) || fin; a <= fin; a++) años.push(a);
  return { marca, modelo, años };
}

// Si el producto calza con el filtro: 'si', 'consultar' (no tenemos la lista de sus camionetas) o 'no'
function calza(p, marca, modelo, año) {
  if (!marca && !modelo && !año) return 'si';
  if (!p.vehiculos.length) return 'consultar';
  return p.vehiculos.some(v => (!marca || v.marca === marca) && (!modelo || v.modelo === modelo) && (!año || v.años.includes(parseInt(año)))) ? 'si' : 'no';
}

async function cargarProductos() {
  try {
    const [resP, resC] = await Promise.all([fetch('catalogo.json', { cache: 'no-cache' }), fetch('compatibilidad.csv').catch(() => null)]);
    if (!resP.ok) throw new Error('catalogo.json: ' + resP.status);
    const { productos } = await resP.json();
    const compat = {};
    for (const r of resC?.ok ? parseCSV(await resC.text()) : []) {
      if (r['Producto']) (compat[r['Producto']] ??= []).push(vehiculo(r['Marca Vehículo'], r['Modelo Vehículo'], r['Año Desde'], r['Año Hasta']));
    }
    return productos.map(p => ({
      id: p.id, nombre: p.nombre, categoria: CAT_MAP[p.categoria] || p.categoria, seccion: p.seccion || '',
      vendor: p.marca === 'IS Performance' ? '' : (p.marca || ''),
      imagen: p.imagenes[0] || 'assets/images/ISperformanceLogo.svg',
      imagenes: p.imagenes,
      descripcion: esc(p.descripcion || ''),
      material: esc(p.material || ''), procedencia: esc(p.procedencia || ''), garantia: esc(p.garantia || ''), ficha: p.ficha || [],
      precio: 0,        // precios por cotización (la web aún no los publica)
      stock: null,
      vehiculos: [...(compat[COMPAT[p.id]] || []), ...p.vehiculos.map(v => vehiculo(v.marca, v.modelo, v.desde, v.hasta))],
    }));
  } catch (e) {
    console.error('Error cargando productos:', e);
    return [];
  }
}
