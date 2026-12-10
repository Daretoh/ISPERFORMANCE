// Productos de la tienda: en vivo desde el Catálogo de ISgestión (Edge Function pública catalogo-web: lo activo y con
// "Web" encendido, sus fotos, camionetas y precio neto de referencia) + compatibilidad.csv. Si ISgestión no responde,
// usa catalogo.json (copia antigua). Sin Shopify: se cotiza por WhatsApp.
const CATALOGO_WEB = 'https://qipfzftvojxfsecjqdzh.supabase.co/functions/v1/catalogo-web?t=c86e5ffd6b8e09e370fce92fe48d2a6f84fe4138bb42600c';
const CAT_MAP = { 'Tapas y lonas': 'Tapas', 'Pisaderas': 'Pisaderas', 'Barras y racks': 'Barras', 'Accesorios': 'Accesorios',
  'Pisos y protección interior': 'Accesorios', 'Baterías y energía': 'Accesorios' };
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

// Identificador legible y estable para producto.html?id= (como los de la copia antigua: "retrax-one-xr")
const slug = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const texto = (t) => esc(t).replace(/\n/g, '<br>');

// Precio neto de referencia: "Desde" si cambia según la camioneta
function precioHtml(p) {
  if (!p.precio) return 'Precio a cotizar';
  return `${p.precioVaria ? '<small>Desde</small> ' : ''}${formatoCLP(p.precio)} <small>+ IVA</small>`;
}
const formatoCLP = (n) => '$' + Math.round(n).toLocaleString('es-CL');

// Una sola escritura por marca (la planilla antigua y la lista del proveedor las escriben distinto)
const MARCAS = { greatwall: 'Great Wall', 'mercedes-benz': 'Mercedes-Benz', 'mercedes benz': 'Mercedes-Benz', mercedes: 'Mercedes-Benz', ssangyong: 'SsangYong', ram: 'RAM', jmc: 'JMC', jac: 'JAC', mg: 'MG', byd: 'BYD', bmw: 'BMW' };
const marcaUnica = (t) => { const x = String(t || '').trim(); return MARCAS[x.toLowerCase()] || MARCAS[x.toLowerCase().replace(/\s+/g, '')] || x; };

function juntarVehiculos(lista) {
  const m = new Map();
  for (const v0 of lista) {
    if (!v0.marca) continue;
    const v = { ...v0, marca: marcaUnica(v0.marca), modelo: String(v0.modelo || '').trim() };
    const k = v.marca.toLowerCase() + '|' + v.modelo.toLowerCase();
    if (!m.has(k)) m.set(k, { marca: v.marca, modelo: v.modelo, años: [] });
    const x = m.get(k);
    for (const a of v.años) if (!x.años.includes(a)) x.años.push(a);
  }
  return [...m.values()].map(v => ({ ...v, años: v.años.sort((a, b) => a - b) }));
}

async function desdeIsgestion() {
  const r = await fetch(CATALOGO_WEB);
  if (!r.ok) throw new Error('catalogo-web: ' + r.status);
  const d = await r.json();
  const cat = Object.fromEntries(d.categorias.map(c => [c.id, c.nombre]));
  const marca = Object.fromEntries(d.marcas.map(m => [m.id, m.nombre]));
  const usados = new Set();
  return d.productos.map(p => {
    let id = slug(p.nombre) || p.id;
    if (usados.has(id)) id += '-' + p.id.slice(0, 4);
    usados.add(id);
    const precios = [p.precio, ...p.versiones.map(v => v.precio)].filter(x => x > 0);
    return {
      id, uuid: p.id, nombre: p.nombre, categoria: cat[p.categoria_id] || 'Accesorios', seccion: p.seccion || '',
      marca: marca[p.marca_id] || '', descripcion: p.descripcion || '', material: p.material, procedencia: p.procedencia,
      garantia: p.garantia, ficha: (p.ficha || []).map(f => ({ etiqueta: f.e, valor: f.v })),
      imagenes: p.fotos, precio: precios.length ? Math.min(...precios) : 0,
      precioVaria: new Set(precios).size > 1,
      vehiculos: p.versiones.map(v => ({ marca: v.marca, modelo: v.modelo, desde: v.desde, hasta: v.hasta })),
    };
  });
}

async function desdeCopia() {
  const r = await fetch('catalogo.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('catalogo.json: ' + r.status);
  return (await r.json()).productos.map(p => ({ ...p, precio: 0, precioVaria: false }));
}

async function cargarProductos() {
  try {
    const resC = fetch('compatibilidad.csv').catch(() => null);
    let productos;
    try { productos = await desdeIsgestion(); }
    catch (e) { console.warn('ISgestión no respondió, uso la copia:', e); productos = await desdeCopia(); }
    const rc = await resC;
    const compat = {};
    for (const r of rc?.ok ? parseCSV(await rc.text()) : []) {
      if (r['Producto']) (compat[r['Producto']] ??= []).push(vehiculo(r['Marca Vehículo'], r['Modelo Vehículo'], r['Año Desde'], r['Año Hasta']));
    }
    return productos.map(p => ({
      id: p.id, uuid: p.uuid, nombre: p.nombre, categoria: CAT_MAP[p.categoria] || 'Accesorios', seccion: p.seccion || '',
      vendor: p.marca === 'IS Performance' ? '' : (p.marca || ''),
      imagen: p.imagenes[0] || 'assets/images/ISperformanceLogo.svg',
      imagenes: p.imagenes,
      descripcion: texto(p.descripcion || ''),
      material: esc(p.material || ''), procedencia: esc(p.procedencia || ''), garantia: esc(p.garantia || ''), ficha: p.ficha || [],
      precio: p.precio || 0,   // neto, referencial: siempre se confirma al cotizar
      precioVaria: p.precioVaria,
      stock: null,
      vehiculos: juntarVehiculos([...(compat[COMPAT[p.id]] || []), ...p.vehiculos.map(v => vehiculo(v.marca, v.modelo, v.desde, v.hasta))]),
    }));
  } catch (e) {
    console.error('Error cargando productos:', e);
    return [];
  }
}
