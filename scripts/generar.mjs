// Páginas de la tienda para Google: una por producto (tienda/<producto>.html) y una por camioneta (camionetas/<modelo>.html),
// más js/paginas.js (qué productos tienen página), robots.txt y sitemap.xml. Los datos salen del mismo catálogo que lee la
// tienda (ISgestión, público) y con el mismo código (js/comun.js corre aquí dentro): nunca se desarman entre sí.
// Las fotos se copian a tienda/fotos/ porque las del catálogo tienen enlaces que vencen y Google no podría guardarlas.
// Uso: npm i sharp && node generar.mjs [carpeta de la web]     (lo corre también .github/workflows/paginas.yml cada noche)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const RAIZ = path.resolve(process.argv[2] ?? '.');
const SITIO = 'https://isperformance.cl';
const MINIMO = 4;   // productos con medida para que un modelo tenga página: menos sería una página vacía
const require = createRequire(path.join(process.env.SHARP_DE ?? RAIZ, 'x.js'));
const sharp = require('sharp');
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8').replace(/\r\n/g, '\n');
const escribir = (f, t) => {
  const r = path.join(RAIZ, f);
  fs.mkdirSync(path.dirname(r), { recursive: true });
  if (!fs.existsSync(r) || fs.readFileSync(r, 'utf8') !== t) fs.writeFileSync(r, t);
};

/* ---- El código de la tienda, sin navegador ---- */
const memoria = new Map();
const caja = {
  console, URL, URLSearchParams, setTimeout, clearTimeout, fetch, crypto,
  localStorage: { getItem: (k) => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v), removeItem: (k) => memoria.delete(k) },
  sessionStorage: { getItem: () => null, setItem() {} },
  location: new URL(SITIO + '/'), navigator: { webdriver: true }, matchMedia: () => ({ matches: false }), addEventListener() {},
  document: { readyState: 'loading', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], body: { dataset: {} } },
};
caja.window = caja;
vm.runInNewContext(leer('js/comun.js'), caja, { filename: 'comun.js' });
const { catalogo, vehiculo, calce, precioPara, versionesPara, tarjeta, stockHtml, ordenarCats, pesos, esc, slug, wa } = caja.ISC;

const todos = await catalogo();
if (todos.length < 50) throw new Error(`El catálogo trae solo ${todos.length} productos: no se toca nada.`);
caja.ISC_PAGINAS = new Set(todos.map((p) => p.id));
const V = leer('productos.html').match(/comun\.js\?v=(\d+)/)[1];

/* ---- Fotos ---- */
fs.mkdirSync(path.join(RAIZ, 'tienda/fotos'), { recursive: true });
const usadas = new Set();
async function foto(p) {
  const url = p.fotos[0];
  if (!url) return '';
  const clave = path.basename(new URL(url).pathname).replace(/\.\w+$/, '').replace(/[^\w-]/g, '').slice(-24);
  const rel = `tienda/fotos/${p.id.slice(0, 60)}-${clave}.jpg`, abs = path.join(RAIZ, rel);
  if (!fs.existsSync(abs)) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${p.nombre}: foto ${r.status}`);
    await sharp(Buffer.from(await r.arrayBuffer())).rotate().flatten({ background: '#fff' }).resize({ width: 900, height: 900, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toFile(abs);
  }
  usadas.add(path.basename(rel));
  return rel;
}
let fallas = 0;
for (let i = 0; i < todos.length; i += 8) await Promise.all(todos.slice(i, i + 8).map(async (p) => {
  p.foto = await foto(p).catch((e) => { fallas += 1; console.error('Sin foto:', e.message); return ''; });
}));
if (fallas > 20) throw new Error(`${fallas} fotos no se pudieron bajar: no se toca nada.`);

/* ---- Piezas comunes ---- */
const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const corta = (t, n) => { const x = limpio(t); return x.length <= n ? x : x.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; };
const json = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const parrafos = (t) => esc(t).split(/\n{2,}/).map((x) => `<p>${x.replace(/\n/g, '<br>')}</p>`).join('');
const migas = (l) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: l.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: `${SITIO}/${u}` })) });
// Parte de una página armada: cambia título, descripción, dirección propia e imagen al compartir
function cabeza(html, { titulo, desc, ruta, imagen, extra = '' }) {
  return html.replace('<head>', '<head>\n<base href="/">')
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(titulo)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}">`)
    .replace(/<!--social-->[\s\S]*?<!--\/social-->/, `<link rel="canonical" href="${SITIO}/${ruta}">
<meta property="og:type" content="website"><meta property="og:site_name" content="IS Performance"><meta property="og:locale" content="es_CL">
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITIO}/${ruta}">
<meta property="og:image" content="${SITIO}/${imagen}"><meta name="twitter:card" content="summary_large_image">
${extra}`)
    .replaceAll('href="#"', `href="${ruta}#"`);
}
const deVeras = (l) => new Set(l).size;
const anos = (xs) => { const d = Math.min(...xs.map((x) => x.desde)), h = Math.max(...xs.map((x) => x.hasta)), y = new Date().getFullYear(); return d < 1995 ? '' : h > y ? `${d} en adelante` : d === h ? `${d}` : `${d} a ${h}`; };

/* ---- Camionetas con productos a su medida ---- */
const modelos = new Map();
for (const p of todos) for (const x of p.veh) { const k = `${x.marca} ${x.modelo}`; if (!modelos.has(k)) modelos.set(k, { marca: x.marca, modelo: x.modelo, nombre: k, slug: slug(k), ps: new Set() }); modelos.get(k).ps.add(p); }
const camionetas = [...modelos.values()].filter((m) => m.ps.size >= MINIMO).sort((a, b) => b.ps.size - a.ps.size || a.nombre.localeCompare(b.nombre, 'es'));
const conPagina = new Map(camionetas.map((m) => [m.nombre, m]));

/* ---- Una página por producto ---- */
const plantilla = leer('producto.html');
memoria.clear();
for (const p of todos) {
  const ruta = `tienda/${p.id}`, que = p.tipo && !limpio(p.nombre).toLowerCase().includes(p.tipo.toLowerCase()) ? ` · ${p.tipo}` : '';
  const titulo = `${corta(p.nombre, 60)}${que} en Puerto Montt | IS Performance`;
  const cuales = [...new Set(p.veh.map((x) => `${x.marca} ${x.modelo}`))].sort((a, b) => (conPagina.get(b)?.ps.size ?? 0) - (conPagina.get(a)?.ps.size ?? 0) || a.localeCompare(b, 'es'));
  const precio = p.precio ? `${p.varia ? 'Desde ' : ''}${pesos(p.precio)} + IVA` : 'Precio a cotizar';
  const desc = corta(`${precio}. ${cuales.length ? `Para ${cuales.slice(0, 4).join(', ')}${cuales.length > 4 ? ' y más' : ''}. ` : ''}${limpio(p.desc) || limpio(p.tipoInfo?.resumen)}`, 158);
  const producto = { '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, sku: p.uuid, category: p.cat, url: `${SITIO}/${ruta}`,
    ...(p.foto ? { image: [`${SITIO}/${p.foto}`] } : {}), ...(limpio(p.desc || p.tipoInfo?.que_es) ? { description: corta(p.desc || p.tipoInfo.que_es, 500) } : {}),
    ...(p.marca ? { brand: { '@type': 'Brand', name: p.marca } } : {}),
    // neto, igual que lo que muestra la página ("+ IVA")
    ...(p.precio ? { offers: { '@type': 'Offer', url: `${SITIO}/${ruta}`, price: p.precio, priceCurrency: 'CLP', itemCondition: 'https://schema.org/NewCondition', ...(p.enStock == null ? {} : { availability: `https://schema.org/${p.enStock ? 'InStock' : 'BackOrder'}` }), seller: { '@type': 'Organization', name: 'IS Performance' },
      priceSpecification: { '@type': 'UnitPriceSpecification', price: p.precio, priceCurrency: 'CLP', valueAddedTaxIncluded: false } } } : {}) };
  const cuerpo = `<main class="ficha" id="ficha">
      <nav class="miga" aria-label="Ruta"><a href="productos">Tienda</a><span>/</span><a href="productos?cat=${encodeURIComponent(p.cat)}">${esc(p.cat)}</a><span>/</span><b>${esc(p.nombre)}</b></nav>
      <div class="f-grid">
        <div class="f-galeria"><figure class="f-foto">${p.foto ? `<img src="${p.foto}" alt="${esc(p.nombre)}">` : '<div class="prod-sinfoto"></div>'}</figure></div>
        <div class="f-info">
          <p class="f-cat">${esc(p.tipo || p.cat)}${p.sec ? ' · ' + esc(p.sec) : ''}</p>
          <h1 class="f-nombre">${esc(p.nombre)}</h1>
          ${p.marca ? `<p class="f-marca">Marca <b>${esc(p.marca)}</b></p>` : ''}
          ${stockHtml(p)}
          <div class="f-precio"><b>${p.precio ? (p.varia ? '<small>Desde</small> ' : '') + pesos(p.precio) : 'Precio a cotizar'}</b>${p.precio ? '<span>+ IVA · neto de referencia</span>' : '<span>Te lo cotizamos según tu camioneta</span>'}</div>
          <div class="f-bts"><a class="bt bt-naranja" href="${esc(wa(`Hola IS Performance, me interesa: ${p.nombre}\n${SITIO}/${ruta}`))}" target="_blank" rel="noopener">Consultar por WhatsApp</a></div>
        </div>
      </div>
      <div class="f-detalle">
        ${p.tipoInfo?.que_es ? `<section class="f-bloque f-quees"><h2>Qué es: ${esc(p.tipo)}</h2><div class="f-texto">${parrafos(p.tipoInfo.que_es)}${p.tipoInfo.conviene ? `<p class="f-conviene"><b>¿A quién le conviene?</b> ${esc(p.tipoInfo.conviene)}</p>` : ''}</div></section>` : ''}
        ${p.desc ? `<section class="f-bloque"><h2>Descripción</h2><div class="f-texto">${parrafos(p.desc)}</div></section>` : ''}
        ${p.ficha.length ? `<section class="f-bloque"><h2>Ficha técnica</h2><dl class="f-tabla">${p.ficha.map((f) => `<div><dt>${esc(f.e)}</dt><dd>${esc(f.v)}</dd></div>`).join('')}</dl></section>` : ''}
        ${cuales.length ? `<section class="f-bloque f-ancho"><h2>Camionetas compatibles</h2><p class="f-texto">${cuales.map((c) => (conPagina.has(c) ? `<a href="camionetas/${conPagina.get(c).slug}">${esc(c)}</a>` : esc(c))).join(' · ')}</p></section>` : ''}
      </div>
</main>`;
  const html = cabeza(plantilla, { titulo, desc, ruta, imagen: p.foto || 'media/compartir.jpg', extra: json(producto) + '\n' + json(migas([['Tienda', 'productos'], [p.nombre, ruta]])) })
    .replace('<body class="pag-producto">', `<body class="pag-producto" data-producto="${p.id}">`)
    .replace(/<main class="ficha"[\s\S]*?<\/main>/, () => cuerpo);
  escribir(`${ruta}.html`, html);
}

/* ---- Una página por camioneta ---- */
const base = leer('productos.html');
const pagina = (ruta, cab, main) => cabeza(base, { ...cab, ruta })
  .replace('<body class="pag-tienda">', '<body class="pag-tienda pag-camioneta">')
  .replace(/<main>[\s\S]*?<\/main>/, () => `<main>${main}</main>`)
  .replace(/<script src="js\/tienda\.js[^>]*><\/script>/, `<script src="js/camioneta.js?v=${V}"></script>`);
const cabecera = (ceja, h1, bajada, bts) => `
<section class="t-cab" id="inicio">
  <canvas class="hex-techo" id="hexTienda" aria-hidden="true"></canvas>
  <div class="t-cab-txt"><p class="ceja">${ceja}</p><h1 class="titulo-xl">${h1}</h1><p class="t-bajada">${bajada}</p>${bts ? `<div class="cam-bts">${bts}</div>` : ''}</div>
</section>`;
for (const m of camionetas) {
  const v = { marca: m.marca, modelo: m.modelo }, ruta = `camionetas/${m.slug}`;
  memoria.set('isp_vehiculo', JSON.stringify(v));
  const ps = [...m.ps].filter((p) => calce(p) !== 'no');
  const cats = ordenarCats(ps.map((p) => p.cat));
  const xs = ps.flatMap((p) => versionesPara(p, v)), rango = anos(xs);
  const precios = ps.map((p) => precioPara(p, v).precio).filter(Boolean);
  const desc = corta(`${ps.length} productos para ${m.nombre}${rango ? ` (${rango})` : ''}: ${cats.map((c) => c.toLowerCase()).join(', ')}. ${precios.length ? `Desde ${pesos(Math.min(...precios))} + IVA. ` : ''}Revisa si le queda a la tuya y cotiza en Puerto Montt.`, 158);
  const q = `productos?marca=${encodeURIComponent(m.marca)}&modelo=${encodeURIComponent(m.modelo)}`;
  const main = cabecera(`Equipamiento · ${esc(m.marca)}`, `Equipa tu<br><span class="gris">${esc(m.nombre)}.</span>`,
    `${ps.length} productos con medida para ${esc(m.nombre)}${rango ? `, ${esc(rango)}` : ''}. Confirmamos que le quede a tu versión antes de comprar.`,
    `<a class="bt bt-naranja" href="${esc(q)}">Elegir mi año y ver todo</a><a class="bt bt-linea" href="${esc(wa(`Hola IS Performance, busco equipamiento para mi ${m.nombre}: `))}" target="_blank" rel="noopener">Preguntar por WhatsApp</a>`) + `
<section class="t-cuerpo" data-marca="${esc(m.marca)}" data-modelo="${esc(m.modelo)}">
${cats.map((c) => {
    const l = ps.filter((p) => p.cat === c), tipos = [...new Map(l.filter((p) => p.tipoInfo?.resumen).map((p) => [p.tipo, p.tipoInfo.resumen]))];
    return `<div class="cam-cat"><h2>${esc(c)} para ${esc(m.nombre)}</h2>${tipos.length ? `<ul class="cam-tipos">${tipos.map(([t, r]) => `<li><b>${esc(t)}:</b> ${esc(r)}</li>`).join('')}</ul>` : ''}
<div class="t-grid">${l.map((p) => tarjeta({ ...p, fotos: p.foto ? [p.foto] : [] }, 0, true)).join('')}</div></div>`;
  }).join('\n')}
<p class="cam-mas">También tenemos productos que sirven para casi cualquier camioneta, como enganches, rescate y organizadores: <a href="productos">ver toda la tienda</a> o <a href="camionetas/">elegir otra camioneta</a>.</p>
</section>`;
  escribir(`${ruta}.html`, pagina(ruta, { titulo: `Equipamiento para ${m.nombre} en Puerto Montt | IS Performance`, desc, imagen: ps.find((p) => p.foto)?.foto || 'media/compartir.jpg',
    extra: json({ '@context': 'https://schema.org', '@type': 'ItemList', name: `Equipamiento para ${m.nombre}`, numberOfItems: ps.length, itemListElement: ps.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITIO}/tienda/${p.id}`, name: p.nombre })) })
      + '\n' + json(migas([['Tienda', 'productos'], ['Camionetas', 'camionetas/'], [m.nombre, ruta]])) }, main));
}
memoria.clear();
const marcas = [...new Set(camionetas.map((m) => m.marca))].sort((a, b) => a.localeCompare(b, 'es'));
escribir('camionetas/index.html', pagina('camionetas/', { titulo: 'Equipamiento por camioneta en Puerto Montt | IS Performance', imagen: 'media/compartir.jpg',
  desc: corta(`Elige tu camioneta y mira qué le queda: ${camionetas.slice(0, 6).map((m) => m.nombre).join(', ')} y más. Tapas, pisaderas, barras y accesorios.`, 158) },
cabecera('Equipamiento 4x4', 'Elige tu<br><span class="gris">camioneta.</span>', 'Estos son los modelos con productos a su medida. Si la tuya no aparece, pregúntanos: muchas veces lo conseguimos igual.', '')
  + `\n<section class="t-cuerpo"><div class="cam-marcas">${marcas.map((x) => `<div><h2>${esc(x)}</h2><ul>${camionetas.filter((m) => m.marca === x).map((m) => `<li><a href="camionetas/${m.slug}">${esc(m.modelo)}<small>${m.ps.size} productos</small></a></li>`).join('')}</ul></div>`).join('')}</div></section>`));

/* ---- Lista, limpieza, robots y mapa del sitio ---- */
escribir('js/paginas.js', `/* Hecho por generar.mjs: productos con página propia en tienda/ */\nwindow.ISC_PAGINAS = new Set(${JSON.stringify(todos.map((p) => p.id))});\n`);
const sobran = (dir, vivos) => { for (const f of fs.readdirSync(path.join(RAIZ, dir), { withFileTypes: true })) if (f.isFile() && !vivos.has(f.name)) fs.unlinkSync(path.join(RAIZ, dir, f.name)); };
sobran('tienda', new Set(todos.map((p) => `${p.id}.html`)));
sobran('camionetas', new Set(['index.html', ...camionetas.map((m) => `${m.slug}.html`)]));
if (!fallas) sobran('tienda/fotos', usadas);
const urls = ['', 'detailing', 'productos', 'camionetas/', ...camionetas.map((m) => `camionetas/${m.slug}`), ...todos.map((p) => `tienda/${p.id}`)];
escribir('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITIO}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
escribir('robots.txt', `User-agent: *\nAllow: /\nDisallow: /os/\n\nSitemap: ${SITIO}/sitemap.xml\n`);
console.log(`Productos ${todos.length} · camionetas ${camionetas.length} · sin foto ${todos.filter((p) => !p.foto).length} · direcciones ${urls.length} · ids repetidos ${todos.length - deVeras(todos.map((p) => p.id))}`);
