// professional features: calculation report, share link, CSV, favorites, recent tools, offline install
const Pro = (() => {
  const get = k => { try { return JSON.parse(localStorage.getItem("engsimulator-" + k)) || []; } catch (e) { return []; } };
  const set = (k, v) => { try { localStorage.setItem("engsimulator-" + k, JSON.stringify(v)); } catch (e) {} };
  const known = l => l.filter(id => ALL().some(x => x.id === id));
  // values carried by a shared link are applied only to inputs that exist, with valid values
  function shared(tool, v) {
    const q = window.SLUGS ? location.search.slice(1) : location.hash.split("?")[1] || "", p = new URLSearchParams(q);
    tool.inputs.forEach(i => {
      if (!p.has(i.k)) return;
      if (i.opts) { const o = (typeof i.opts === "function" ? i.opts(v) : i.opts).find(x => String(x[0]) === p.get(i.k)); if (o) v[i.k] = o[0]; }
      else { const n = parseFloat(p.get(i.k)); if (Number.isFinite(n)) v[i.k] = n; }
    });
  }
  function link() {
    const p = new URLSearchParams(cur.inputs.map(i => [i.k, vals[i.k]])), base = location.href.split("#")[0].split("?")[0];
    return window.SLUGS ? base + "?" + p : base + "#" + cur.id + "?" + p;
  }
  const inputRows = () => cur.inputs.map(i => [i.label, i.opts ? (typeof i.opts === "function" ? i.opts(vals) : i.opts).find(x => String(x[0]) === String(vals[i.k]))[1] : vals[i.k], i.unit || ""]);
  const outRows = () => (res && res.out ? res.out : []).map(([l, v, u]) => [l, typeof v === "number" ? fmt(v) : v, u || ""]);
  // quote every cell and neutralise leading formula characters for spreadsheets
  const cell = s => { s = String(s); if (/^[=+\-@]/.test(s) && !Number.isFinite(Number(s.replace(/,/g, "")))) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const csv = () => [["Section", "Name", "Value", "Unit"], ...inputRows().map(r => ["Input", ...r]), ...outRows().map(r => ["Result", ...r])].map(r => r.map(cell).join(",")).join("\r\n");
  const text = () => [$("h1.tt").textContent, "", ...inputRows().map(r => r.join(" ").trim().replace(r[0], r[0] + ":")), "", ...outRows().map(r => (r[0] + ": " + r[1] + " " + r[2]).trim()), "", link()].join("\n");
  function toast(msg) { let t = $("#toast"); if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); } t.textContent = msg; t.className = "show"; clearTimeout(t.timer); t.timer = setTimeout(() => t.className = "", 2200); }
  async function copy(s, done) { try { await navigator.clipboard.writeText(s); toast(done); } catch (e) { window.prompt("Copy this text:", s); } }
  function report() {
    let r = $("#report"); if (r) r.remove(); r = document.createElement("div"); r.id = "report";
    const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const table = rows => `<table>${rows.map(([l, v, u]) => `<tr><th>${esc(l)}</th><td>${esc(v)} ${esc(u)}</td></tr>`).join("")}</table>`;
    const cv = $("#cv"), info = typeof INFO !== "undefined" && INFO[cur.id];
    // the diagram is drawn with light lines: give it its dark background on paper
    let shot = ""; if (cv) { const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; const g = c.getContext("2d"); g.fillStyle = "#0b1022"; g.fillRect(0, 0, c.width, c.height); g.drawImage(cv, 0, 0); shot = c.toDataURL("image/png"); }
    r.innerHTML = `<header><b>EngSimulator</b><span>Calculation sheet · ${new Date().toLocaleDateString("en-GB")}</span></header><h1>${esc(cur.title)}</h1><p>${esc(cur.desc)}</p><h2>Inputs</h2>${table(inputRows())}<h2>Results</h2>${res.err ? `<p>${esc(res.err)}</p>` : table(outRows())}${res.warn ? `<p class="note">${esc(res.warn)}</p>` : ""}${shot ? `<img alt="Diagram" src="${shot}">` : ""}${info ? `<h2>Method</h2><p>${esc(info[1])}</p>` : ""}<p class="note">Simplified model for learning. Verify independently before any design or safety decision.</p><div class="sign"><span>Project:</span><span>Prepared by:</span><span>Checked by:</span></div>`;
    document.body.appendChild(r);
    const img = r.querySelector("img"), go = () => window.print(); if (img && !img.complete) img.onload = go; else go();
  }
  function favButton(id) {
    const b = document.createElement("button"); b.type = "button"; b.id = "fav";
    const paintFav = () => { const on = get("fav").includes(id); b.textContent = on ? "★ In favorites" : "☆ Add to favorites"; b.setAttribute("aria-pressed", on); };
    b.onclick = () => { const f = get("fav"); set("fav", f.includes(id) ? f.filter(x => x !== id) : [id, ...f].slice(0, 30)); paintFav(); }; paintFav(); return b;
  }
  function toolPage(id) {
    set("recent", [id, ...get("recent").filter(x => x !== id)].slice(0, 6));
    const h = $(window.SLUGS ? "h1.tt" : "#view h1.tt"); if (!h || $("#toolbar")) return;
    const bar = document.createElement("div"); bar.id = "toolbar"; bar.appendChild(favButton(id));
    if (cur && cur.id === id) [["Copy link", () => copy(link(), "Link copied")], ["Copy results", () => copy(text(), "Results copied")], ["Export CSV", () => { const a = document.createElement("a"), u = URL.createObjectURL(new Blob(["\ufeff" + csv()], { type: "text/csv" })); a.href = u; a.download = id + ".csv"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); toast("CSV downloaded"); }], ["Print / PDF report", report]].forEach(([label, fn]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.onclick = fn; bar.appendChild(b); });
    h.insertAdjacentElement("afterend", bar);
  }
  function home() {
    const host = $("#browse"); if (!host) return;
    let box = $("#mine"); if (!box) { box = document.createElement("div"); box.id = "mine"; host.prepend(box); }
    const fav = known(get("fav")), recent = known(get("recent")).filter(x => !fav.includes(x)), pick = l => l.map(id => ALL().find(x => x.id === id));
    box.innerHTML = [["★ Your favorites", fav], ["Recently used", recent]].filter(x => x[1].length).map(([t, l]) => `<section class="cat"><div class="head"><h2>${t}</h2></div><div class="grid">${pick(l).map(card).join("")}</div></section>`).join("");
    paint(box);
  }
  addEventListener("keydown", e => { const q = $("#q"); if (e.key === "/" && q && q.offsetParent && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); } });
  addEventListener("pageshow", e => { if (e.persisted) home(); });
  if (window.SLUGS && "serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  return { shared, toolPage, home, link, csv };
})();
