const fs = require("fs"), path = require("path");
const { ROOT, load } = require("../lib/sources");
const { settings, pages } = require("../lib/content");

module.exports = function buildSite({ single, apps, script, base, out }) {
const BASE = (base || "https://www.example.com").replace(/\/+$/, ""), OUT = out, DATE = new Date().toISOString().slice(0, 10);
if (!base) console.warn("WARNING: no domain given. Do not publish: pages point to www.example.com.");
const PAGES = pages(), SITE = settings();
const { TOOLS, CATS, ALL, ICONS, BLURB, INFO, defaults, fmt } = load({ images: true });
const css = single.split("<style>")[1].split("</style>")[0], logo = single.match(/<a class="brand" href="#">(<svg.*?<\/svg>)/)[1];
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const slug = s => s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const SLUGS = {}; ALL().forEach(x => SLUGS[x.id] = slug(x.title)); Object.keys(CATS).forEach(c => SLUGS["cat-" + c] = slug(CATS[c]) + "-simulators"); SLUGS.library = "all-simulators";
for (const p of PAGES) if (Object.values(SLUGS).includes(p.id)) throw new Error("content/pages.json: a simulator already uses the address " + p.id);
if (new Set(Object.values(SLUGS)).size !== Object.keys(SLUGS).length) throw new Error("duplicate page name");
const file = id => SLUGS[id] + ".html", url = id => BASE + "/" + (id ? file(id) : "");
const icon = c => `<svg viewBox="0 0 32 32" aria-hidden="true">${ICONS[c]}</svg>`;
const paras = t => String(t || "").split(/\n+/).filter(l => l.trim()).map(l => `<p>${esc(l.trim())}</p>`).join("");
const card = x => `<a class="card" href="${file(x.id)}">${x.image ? `<img class="thumb" src="${x.image}" alt="" loading="lazy">` : `<canvas class="thumb" data-t="${x.id}" width="400" height="210" aria-hidden="true"></canvas>`}<span class="body"><b>${esc(x.title)}</b><span>${esc(x.desc)}</span><em>Simulate →</em></span></a>`;
const inCat = c => ALL().filter(x => x.cat === c);
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const crumbsLd = items => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });
function page({ name, title, desc, canonical, body, json, tool, app, root, image }) {
  const share = BASE + "/" + (image || SITE.shareImage || "assets/share.png");
  const r = root || "";
  fs.writeFileSync(path.join(OUT, name), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">${canonical ? `<link rel="canonical" href="${canonical}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="EngSimulator"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">${canonical ? `<meta property="og:url" content="${canonical}">` : ""}<meta property="og:image" content="${share}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#05060f"><link rel="manifest" href="${r}manifest.webmanifest"><link rel="apple-touch-icon" href="${r}assets/icon-192.png"><link rel="icon" href="${r}assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${r}assets/style.css">${(json || []).map(ld).join("")}</head><body>
<canvas id="space" aria-hidden="true"></canvas><a id="skip" href="#content">Skip to content</a><header class="top"><div><a class="brand" href="${r}index.html">${logo}EngSimulator</a><nav><a href="${r}${file("library")}">Library</a></nav></div></header>
<main id="content" tabindex="-1">${body}</main>
<footer><div><p><b>EngSimulator</b>Your inputs stay in your browser.</p><p><b>Explore</b><a href="${r}index.html">Home</a><a href="${r}${file("library")}">All simulators</a></p><p><b>Information</b>${PAGES.map(p => `<a href="${r}${p.id}.html">${esc(p.title.replace(" EngSimulator", ""))}</a>`).join("\n")}${SITE.contactEmail ? `<a href="mailto:${esc(SITE.contactEmail)}">Email us</a>` : ""}</p><p><b>Subjects</b>${Object.keys(CATS).map(c => `<a href="${r}${file("cat-" + c)}">${esc(CATS[c])}</a>`).join("\n")}</p></div></footer>
<script>window.SLUGS=${JSON.stringify(SLUGS)};window.PAGE=${JSON.stringify(tool || null)};window.APPID=${JSON.stringify(app || null)};</script><script src="${r}assets/app.js"></script></body></html>`);
}
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, "assets"), { recursive: true }); fs.mkdirSync(path.join(OUT, "apps"));
fs.writeFileSync(path.join(OUT, "assets/style.css"), css + "\n.about h3{margin-top:22px}.about table{margin:8px 0}.tool-about{max-width:860px}");
fs.writeFileSync(path.join(OUT, "assets/app.js"), script);
fs.writeFileSync(path.join(OUT, "assets/favicon.svg"), logo.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '));
for (const [id, html] of Object.entries(apps)) fs.writeFileSync(path.join(OUT, "apps", id + ".html"), html.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="robots" content="noindex">'));

for (const x of ALL()) {
  const tool = TOOLS.find(t => t.id === x.id), info = INFO[x.id]; if (!info) throw new Error("no text for " + x.id);
  let pre = "", ref = "";
  if (tool) {
    const v = defaults(tool), res = tool.compute(v);
    pre = `<table>${(res.out || []).map(([l, val, u]) => `<tr><th>${esc(l)}</th><td>${esc(typeof val === "number" ? fmt(val) : val)} ${esc(u || "")}</td></tr>`).join("")}</table><noscript><p>Enable JavaScript to use the interactive simulator.</p></noscript>`;
    const nums = tool.inputs.filter(i => !i.opts);
    if (nums.length) ref = `<h3>Inputs you can change</h3><ul>${nums.map(i => `<li>${esc(i.label)}${i.unit ? ` (${esc(i.unit)})` : ""}, from ${fmt(i.min)} to ${fmt(i.max)}</li>`).join("")}</ul>`;
  } else pre = `<p><a href="apps/${x.id}.html">Open the builder full screen</a></p><iframe src="apps/${x.id}.html" title="${esc(x.title)}" allow="downloads"></iframe>`;
  const related = inCat(x.cat).filter(y => y.id !== x.id), at = inCat(x.cat).findIndex(y => y.id === x.id), near = related.slice(at).concat(related.slice(0, at)), rel = near.concat(ALL().filter(y => y.cat !== x.cat)).slice(0, 3); // a new subject may have few neighbours
  let title = `${x.title} – Free Online Simulator | EngSimulator`; if (title.length > 62) title = `${x.title} – Free Online Simulator`;
  let desc = `${x.desc} Free interactive simulator that runs in your browser, no sign-up.`; if (desc.length > 160) desc = x.desc.length > 160 ? x.desc.slice(0, 157).replace(/\s+\S*$/, "") + "…" : x.desc;
  const picture = x.image ? `<img class="shot" src="${x.image}" alt="${esc(x.imageAlt || x.title)}">` : "";
  page({ name: file(x.id), image: x.image, title, desc, canonical: url(x.id), tool: tool ? x.id : null, app: tool ? null : x.id,
    json: [{ "@context": "https://schema.org", "@type": "WebApplication", name: x.title + " Simulator", url: url(x.id), description: x.desc, applicationCategory: "EducationalApplication", operatingSystem: "Any", inLanguage: "en", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }, crumbsLd([["Home", url()], [CATS[x.cat], url("cat-" + x.cat)], [x.title, url(x.id)]])],
    body: `<nav class="crumbs"><a href="index.html">Home</a> / <a href="${file("cat-" + x.cat)}">${esc(CATS[x.cat])}</a> / ${esc(x.title)}</nav><h1 class="tt">${esc(x.title)}</h1><p class="desc">${esc(x.desc)}</p><div id="toolroot">${pre}</div>
${picture || x.details ? `<section class="about tool-about"><h2>About this simulator</h2>${picture}${paras(x.details)}</section>` : ""}
<section class="about tool-about"><h2>How it works</h2><p>${esc(info[0])}</p><h3>Key relation</h3><p>${esc(info[1])}</p><h3>Try this</h3><p>${esc(info[2])}</p>${ref}<p><small>Simplified model for learning. Check manufacturer data and applicable standards before designing real equipment.</small></p></section>
<section class="cat"><div class="head"><h2>Related simulators</h2></div><div class="grid">${rel.map(card).join("")}</div></section>` });
}
const list = (c, carousel) => `<section class="cat" aria-labelledby="h-${c}"><div class="head"><h2 id="h-${c}">${icon(c)}${esc(CATS[c])}</h2><a href="${file("cat-" + c)}">View all ${inCat(c).length} →</a></div>${carousel ? `<div class="carousel"><button class="arrow prev" type="button" aria-label="Scroll left">‹</button><div class="track">${inCat(c).map(card).join("")}</div><button class="arrow next" type="button" aria-label="Scroll right">›</button></div>` : `<div class="grid">${inCat(c).map(card).join("")}</div>`}</section>`;
for (const c of Object.keys(CATS)) page({ name: file("cat-" + c), title: `${CATS[c]} Simulators – Free Online | EngSimulator`, desc: `${inCat(c).length} free ${CATS[c].toLowerCase()} simulator${inCat(c).length > 1 ? "s" : ""}. ${BLURB[c]} Runs in your browser, no sign-up.`, canonical: url("cat-" + c),
  json: [crumbsLd([["Home", url()], [CATS[c], url("cat-" + c)]])],
  body: `<nav class="crumbs"><a href="index.html">Home</a> / ${esc(CATS[c])}</nav><h1 class="tt">${esc(CATS[c])} simulators</h1><p class="desc">${esc(BLURB[c])} Change the values and watch the drawing and results update.</p>${list(c)}<section class="about"><h2>What you can explore</h2><ul>${inCat(c).map(x => `<li><a href="${file(x.id)}">${esc(x.title)}</a>: ${esc(INFO[x.id][0])}</li>`).join("")}</ul></section>` });
page({ name: file("library"), title: `All ${ALL().length} Engineering Simulators | EngSimulator`, desc: "The complete list of EngSimulator tools: hydraulics, pneumatics, mechanics, electronics, construction, solar energy, finance, automotive, manufacturing, chemistry, biology and transport.", canonical: url("library"),
  body: `<nav class="crumbs"><a href="index.html">Home</a> / Library</nav><h1 class="tt">All simulators</h1>${Object.keys(CATS).map(c => list(c)).join("")}` });
page({ name: "index.html", title: "EngSimulator – Free Online Engineering Simulators", desc: `${ALL().length} free interactive simulators for engineering, construction, solar, finance and cars. Learn by changing values. No sign-up.`, canonical: url(),
  json: [{ "@context": "https://schema.org", "@type": "WebSite", name: "EngSimulator", url: url(), inLanguage: "en" }],
  body: `<div id="home"><section class="hero"><div class="holo">${logo}</div><h1>Eng<i>Simulator</i></h1><p>${esc(SITE.heroText)}</p>${SITE.heroImage ? `<img class="shot hero-shot" src="${SITE.heroImage}" alt="${esc(SITE.heroImageAlt)}">` : ""}
<div class="search"><input id="q" type="search" placeholder="Search simulators…" aria-label="Search simulators"><button id="clear" type="button" aria-label="Clear search" hidden>✕</button></div><div class="facts">${ALL().length} SIMULATORS · ${Object.keys(CATS).length} SUBJECTS · NO SIGN-UP</div></section>
<div id="results" hidden></div><div id="browse">${Object.keys(CATS).map(c => list(c, true)).join("")}
<div class="head"><h2>Explore by category</h2></div><div class="tiles">${Object.keys(CATS).map(c => `<a class="tile" href="${file("cat-" + c)}">${icon(c)}<b>${esc(CATS[c])}</b><span>${esc(BLURB[c])}</span><small>${inCat(c).length} simulator${inCat(c).length > 1 ? "s" : ""}</small></a>`).join("")}</div>
<section class="about"><h2>${esc(SITE.homeHeading)}</h2>${paras(SITE.homeText)}<p>Start with the <a href="${file("hydrosim")}">hydraulic circuit builder</a>, the <a href="${file("pneusim")}">pneumatic circuit builder</a> or the <a href="${file("electrosim")}">electro-pneumatic builder</a>.</p></section></div></div>` });
page({ name: "404.html", title: "Page not found | EngSimulator", desc: "This page does not exist.", root: "/", body: `<h1 class="tt">Page not found</h1><p class="desc"><a href="/index.html">Go to the home page</a></p>` });
for (const { id: n, title: t, description: d, sections } of PAGES) page({ name: n + ".html", title: /EngSimulator/.test(t) ? t : `${t} | EngSimulator`, desc: d || t, canonical: `${BASE}/${n}.html`, body: `<nav class="crumbs"><a href="index.html">Home</a> / ${esc(t)}</nav><h1 class="tt">${esc(t)}</h1><section class="about tool-about">${(sections || []).map(s => `<h2>${esc(s.heading || "")}</h2>${paras(s.text)}`).join("")}</section>` });
const urls = [...PAGES.map(p => `${BASE}/${p.id}.html`), url(), url("library"), ...Object.keys(CATS).map(c => url("cat-" + c)), ...ALL().map(x => url(x.id))];
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${u}</loc><lastmod>${DATE}</lastmod></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, "README-FR.txt"), `EngSimulator - mise en ligne

Domaine utilisé dans ces fichiers : ${BASE}
NE PAS publier tant que ce domaine n'est pas le vôtre : il est écrit dans chaque page, le sitemap et robots.txt.

1. Acheter un nom de domaine.
2. Me donner ce domaine pour que je régénère le site avec la bonne adresse.
3. Héberger le contenu de ce dossier sur un hébergeur de sites statiques (Netlify, Cloudflare Pages, ou un hébergement classique), à la racine du domaine, en HTTPS.
4. Créer la propriété dans Google Search Console et Bing Webmaster Tools, puis soumettre ${BASE}/sitemap.xml.
5. Obtenir de vrais liens entrants : écoles, centres de formation, forums techniques, vidéos de démonstration.
6. Suivre dans Search Console les requêtes qui affichent le site, puis enrichir les pages concernées.

Aucun réglage ne garantit une position sur Google. L'indexation peut prendre de quelques jours à plusieurs semaines.
`);
fs.copyFileSync(path.join(ROOT, "assets/share.png"), path.join(OUT, "assets/share.png"));
fs.cpSync(path.join(ROOT, "content/uploads"), path.join(OUT, "uploads"), { recursive: true, filter: f => !f.endsWith(".gitkeep") });
for (const f of fs.readdirSync(path.join(OUT, "uploads"))) if (fs.statSync(path.join(OUT, "uploads", f)).size > 1e6) console.warn(`WARNING: uploads/${f} is over 1 MB and will slow the page down`);
for (const s of [192, 512]) fs.copyFileSync(path.join(ROOT, `assets/icon-${s}.png`), path.join(OUT, `assets/icon-${s}.png`));
fs.writeFileSync(path.join(OUT, "manifest.webmanifest"), JSON.stringify({ name: "EngSimulator", short_name: "EngSimulator", description: "Interactive engineering simulators", start_url: "index.html", scope: "./", display: "standalone", background_color: "#05060f", theme_color: "#05060f", icons: [192, 512].map(s => ({ src: `assets/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose: "any maskable" })) }, null, 1));
const all = []; (function walk(d) { fs.readdirSync(path.join(OUT, d), { withFileTypes: true }).forEach(e => e.isDirectory() ? walk(d + e.name + "/") : all.push(d + e.name)); })("");
const cached = all.filter(f => !/^(404\.html|sitemap\.xml|robots\.txt|README-FR\.txt|assets\/share\.png)$|^uploads\//.test(f)).sort();
const version = require("crypto").createHash("sha1").update(cached.map(f => fs.readFileSync(path.join(OUT, f))).join("")).digest("hex").slice(0, 10);
// network first so updates show at once; the cache only serves when offline
fs.writeFileSync(path.join(OUT, "sw.js"), `const C="engsim-${version}",F=${JSON.stringify(cached)};
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("engsim-")&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(u.pathname.endsWith("/")?caches.match("index.html"):Response.error()))))});
`);
console.log(urls.length + " pages in sitemap, base " + BASE);
};
