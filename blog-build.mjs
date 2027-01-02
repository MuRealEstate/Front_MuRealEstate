// Genera public/blog/*, public/sitemap.xml y public/robots.txt a partir de blog-articulos.json y blog-articulos-2.json.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname } from 'node:path'

const BASE = 'https://murealestate.com'
const ARTS = ['blog-articulos.json', 'blog-articulos-2.json'].flatMap((f) => JSON.parse(readFileSync(f, 'utf8')))
const MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ')
const E = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const fecha = (f) => { const [y, m, d] = f.split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${y}` }
const CSS = `*{box-sizing:border-box}body{margin:0;background:#fdfaf7;color:#1a1714;font:400 18px/1.7 'DM Sans',system-ui,sans-serif}
a{color:#7d5f30}article a,.cta a{text-decoration:underline;text-underline-offset:3px}h1,h2,h3{font-family:'DM Serif Display',Georgia,serif;font-weight:400;line-height:1.25}
h1{font-size:clamp(30px,5vw,44px);margin:.2em 0 .4em}h2{font-size:28px;margin:1.6em 0 .5em}h3{font-size:21px;margin:1.4em 0 .4em}
header,footer{background:#1a1714;color:#fdfaf7;padding:18px 20px}header a,footer a{color:#fdfaf7;text-decoration:none}
header nav{max-width:1040px;margin:auto;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}header nav b{letter-spacing:.14em}
header nav span{display:flex;gap:18px}main{max-width:760px;margin:auto;padding:32px 20px 56px}main.ancho{max-width:1040px}
.meta{color:#7a7067;font-size:15px}.tabla{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:16px}td{border:1px solid #e8e3dc;padding:8px 10px;vertical-align:top}
.lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:20px;padding:0;list-style:none}
.lista li{border:1px solid #e8e3dc;background:#fff;border-radius:12px;padding:22px}.lista h2{font-size:22px;margin:0 0 .4em}.lista p{margin:0;font-size:16px;color:#4d4640}
.lista a{color:#1a1714;text-decoration:none}.cta{margin-top:40px;border-top:3px solid #b8935a;background:#f5f2ee;border-radius:0 0 12px 12px;padding:20px 24px}
footer{font-size:15px;text-align:center}footer p{margin:4px}
figure{margin:0 0 1.4em}figure img{display:block;width:100%;height:auto;border-radius:12px}figcaption{color:#7a7067;font-size:13px;margin-top:6px}`

const tituloSeo = (a) => { const t = a.seo || a.titulo; return (t + ' | MU Real Estate').length <= 60 ? `${t} | MU Real Estate` : t }

function pagina(title, desc, path, body, ld, ancho, img) {
  const tag = ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''
  return `<!DOCTYPE html>
<html lang="es-MX">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${E(title)}</title>
<meta name="description" content="${E(desc)}">
<link rel="canonical" href="${BASE}${path}">
<link rel="icon" href="/favicon.ico">
<meta property="og:title" content="${E(title)}">
<meta property="og:description" content="${E(desc)}">
<meta property="og:url" content="${BASE}${path}">${img ? `\n<meta property="og:image" content="${BASE}${img}">\n<meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/blog/blog.css">
${tag}
</head>
<body>
<header><nav><a href="/"><b>MU REAL ESTATE</b></a><span><a href="/">Propiedades</a><a href="/blog/">Blog</a><a href="tel:+529984088656">998 408 8656</a></span></nav></header>
<main${ancho ? ' class="ancho"' : ''}>
${body}
</main>
<footer><p>MU Real Estate · Cancún, Puerto Morelos y Playa del Carmen</p><p><a href="/aviso-de-privacidad">Aviso de privacidad</a> · <a href="mailto:contacto@murealestate.com">contacto@murealestate.com</a></p></footer>
</body>
</html>
`
}

function escribir(p, t) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, t) }

escribir('public/blog/blog.css', CSS)
for (const a of ARTS) {
  const path = `/blog/${a.slug}/`
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: a.titulo, description: a.descripcion,
    datePublished: a.fecha, inLanguage: 'es-MX', mainEntityOfPage: BASE + path,
    author: { '@type': 'Organization', name: 'MU Real Estate' } }
  const foto = existsSync(`public/blog-img/${a.slug}.webp`)
  const img = foto ? `/blog-img/${a.slug}.webp` : existsSync(`public/blog-portada/${a.slug}.webp`) ? `/blog-portada/${a.slug}.webp` : null
  if (img) ld.image = BASE + img
  const figura = img ? `<figure><img src="${img}" alt="${foto ? 'Imagen ilustrativa' : 'Portada'}: ${E(a.titulo)}" width="1000" height="667" fetchpriority="high">${foto ? '<figcaption>Imagen ilustrativa</figcaption>' : ''}</figure>\n` : ''
  const body = `<p class="meta"><a href="/blog/">Blog</a> · ${fecha(a.fecha)}</p>
<article>
<h1>${E(a.titulo)}</h1>
${figura}${a.html}
</article>
<aside class="cta"><strong>¿Quiere comprar, vender o rentar en la Riviera Maya?</strong><br>Escríbanos a <a href="mailto:contacto@murealestate.com">contacto@murealestate.com</a> o llame al <a href="tel:+529984088656">+52 998 408 8656</a>.</aside>`
  escribir(`public/blog/${a.slug}/index.html`, pagina(tituloSeo(a), a.descripcion, path, body, ld, false, img))
}

const items = ARTS.map((a) => `<li><h2><a href="/blog/${a.slug}/">${E(a.titulo)}</a></h2><p>${E(a.descripcion)}</p></li>`).join('')
escribir('public/blog/index.html', pagina('Blog inmobiliario de Quintana Roo | MU Real Estate',
  'Guías para comprar, vender y rentar en Cancún, Puerto Morelos y Playa del Carmen, con enfoque legal y fiscal.',
  '/blog/', `<h1>Blog inmobiliario de Quintana Roo</h1><p>Guías para comprar, vender y rentar con los papeles en orden.</p><ul class="lista">${items}</ul>`, null, true))

const urls = ['/', '/blog/', ...ARTS.map((a) => `/blog/${a.slug}/`)]
escribir('public/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `  <url><loc>${BASE}${u}</loc></url>\n`).join('') + '</urlset>\n')
escribir('public/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`)
console.log(ARTS.length, 'artículos generados')
