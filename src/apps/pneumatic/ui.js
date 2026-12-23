const $ = s => document.querySelector(s), NS = "http://www.w3.org/2000/svg", EL = !!window.ELECTRO, KEY = EL ? "engsimulator-electro" : "engsimulator-pneumatic", TAG = EL ? "engsim-electro" : "engsim-pneumatic";
if (EL) { DEFS.v32s.params = { coil: ["Coil", "Y1"] }; DEFS.v52s.params = { coil: ["Coil", "Y1"] }; DEFS.v53s.params = { y14: ["Coil for A side", "Y1"], y12: ["Coil for B side", "Y2"] }; }
let comps = [], lines = [], seq = 1, sel = null, pending = null, running = false, mem = {}, mouse = null, drag = null, held = null, trace = [], time = 0;
const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
const path = (g, d, cls) => el("path", { d, class: cls || "sym" }, g), rect = (g, x, y, w, h, cls) => el("rect", { x, y, width: w, height: h, class: cls || "sym" }, g), circle = (g, cx, cy, r, cls) => el("circle", { cx, cy, r, class: cls || "sym" }, g);
const text = (g, x, y, s, cls) => { const t = el("text", { x, y, class: cls || "mid" }, g); t.textContent = s; return t; };
const arrow = (g, x1, y1, x2, y2) => { path(g, `M${x1} ${y1}L${x2} ${y2}`); el("path", { d: "M0 0L-7 -3.5L-7 3.5Z", class: "fill", transform: `translate(${x2} ${y2}) rotate(${Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI})` }, g); };
const spring = (g, x) => path(g, `M${x} 0l4 -8l6 16l6 -16l4 8`);
const stop = (g, x, y) => path(g, `M${x} ${y}v${y < 0 ? 8 : -8}m-4 0h8`);
// 3/2 valve: two boxes, the active one sits over the ports
function v32(g, c) {
  const s = c.s.on ? 40 : 0, b = el("g", { transform: `translate(${s} 0)` }, g);
  rect(b, -20, -18, 40, 36, "sym box"); rect(b, -60, -18, 40, 36, "sym box");
  arrow(b, -10, -18, 4, 18); stop(b, -10, 18);
  arrow(b, -50, 18, -50, -18); stop(b, -36, 18);
  spring(b, 20);
  path(g, "M-10 -30V-18M-10 30V18M4 18v10m-4 0h8l-4 6z");
  const h = el("g", { class: "act" + (c.s.on ? " on" : ""), transform: `translate(${s} 0)` }, g);
  if (c.type === "pb32") { rect(h, -76, -9, 16, 18, "knob"); path(h, "M-78 -12v24"); }
  else if (c.type === "lv32") { circle(h, -70, 0, 9, "knob"); path(h, "M-61 0h1"); text(h, -70, 24, c.p.cyl + (+c.p.end ? "1" : "0")); }
  else { rect(h, -74, -10, 14, 20, "knob"); path(h, "M-74 10l14 -20"); if (EL) text(h, -67, 24, c.p.coil); }
}
function v5(g, c, three) {
  const off = c.s.pos === 4 ? 50 : c.s.pos === 2 ? (three ? -50 : 0) : 0, b = el("g", { transform: `translate(${off} 0)` }, g);
  const box = (x, kind) => { rect(b, x - 25, -18, 50, 36, "sym box");
    if (kind === 4) { arrow(b, x - 5, 18, x - 20, -18); arrow(b, x + 10, -18, x + 7, 18); stop(b, x - 18, 18); }
    else if (kind === 2) { arrow(b, x - 5, 18, x + 10, -18); arrow(b, x - 20, -18, x - 18, 18); stop(b, x + 7, 18); }
    else { stop(b, x - 10, -18); stop(b, x + 10, -18); stop(b, x, 18); } };
  if (three) { box(-50, 4); box(0, 0); box(50, 2); } else { box(-50, 4); box(0, 2); }
  if (three) path(g, "M-10 -30V-18M10 -30V-18M0 30V18"); else path(g, "M-20 -30V-18M10 -30V-18M-5 30V18M-18 18v9m-4 0h8l-4 6zM7 18v9m-4 0h8l-4 6z");
}
const DRAW = {
  supply(g) { circle(g, 0, 12, 14, "sym box"); el("path", { d: "M0 2L7 18H-7Z", class: "fill" }, g); path(g, "M0 -30V-2"); },
  pb32: v32, lv32: v32, v32s: v32,
  v52p(g, c) { v5(g, c); const s = c.s.pos === 4 ? 50 : 0; path(g, `M-70 0H${-75 + s}M70 0H${25 + s}`, "pilot"); },
  v52s(g, c) { v5(g, c); const s = c.s.pos === 4 ? 50 : 0, h = el("g", { class: "act" + (c.s.pos === 4 ? " on" : ""), transform: `translate(${s} 0)` }, g); rect(h, -90, -10, 14, 20, "knob"); path(h, "M-90 10l14 -20"); spring(el("g", { transform: `translate(${s} 0)` }, g), 25); if (EL) text(h, -83, 24, c.p.coil); },
  v53s(g, c) { v5(g, c, true); const s = c.s.pos === 4 ? 50 : c.s.pos === 2 ? -50 : 0; [[4, -90, "Y1"], [2, 76, "Y2"]].forEach(([p, x, n]) => { const h = el("g", { class: "act" + (c.s.pos === p ? " on" : ""), "data-pos": p, transform: `translate(${s} 0)` }, g); rect(h, x, -10, 14, 20, "knob"); path(h, `M${x} 10l14 -20`); text(h, x + 7, 24, n); }); },
  v52d(g, c) { v5(g, c); const s = c.s.pos === 4 ? 50 : 0; [[4, -90, c.p.y14], [2, 26, c.p.y12]].forEach(([p, x, n]) => { const h = el("g", { class: "act" + (c.s.pos === p ? " on" : ""), "data-pos": p, transform: `translate(${s} 0)` }, g); rect(h, x, -10, 14, 20, "knob"); path(h, `M${x} 10l14 -20`); text(h, x + 7, 24, n); }); },
  sac(g, c) { cyl(g, c, true); }, dac(g, c) { cyl(g, c, false); },
  owfc(g) { path(g, "M0 -30V-20H-14V20H0V30M0 -20H14V-7M14 9V20H0M-22 -8Q-12 0 -22 8M-6 -8Q-16 0 -6 8"); arrow(g, -26, 13, -2, -13); circle(g, 14, 3, 5); path(g, "M7 -5l7 -4l7 4"); rect(g, -32, -25, 58, 50, "pilot"); },
  shuttle(g) { rect(g, -26, -8, 52, 36, "sym box"); path(g, "M0 -30V-8M-40 10H-26M40 10H26M-18 2l8 8l-8 8M18 2l-8 8l8 8"); circle(g, -4, 10, 6); text(g, 14, -14, "OR"); },
  andv(g) { rect(g, -26, -8, 52, 36, "sym box"); path(g, "M0 -30V-8M-40 10H-26M40 10H26M-16 10H16M-16 2v16M16 2v16"); text(g, 18, -14, "AND"); },
  gauge(g, c) { circle(g, 0, 0, 16, "sym box"); const on = mem[c.id + ".1"]; path(g, `M0 16V30M0 0L${on ? "10 -8" : "-10 8"}`); text(g, 0, -22, running ? (on ? "6 bar" : "0 bar") : ""); }
};
function cyl(g, c, single) { const px = -68 + c.s.x * 90; rect(g, -75, -18, 120, 36, "sym box"); rect(g, px, -18, 8, 36, "fill"); rect(g, px + 8, -5, 105, 10, "sym rod"); path(g, single ? "M-60 18V30" : "M-60 18V30M38 18V24H60V30"); if (single) path(g, `M${px + 8} 0l${(45 - px - 8) / 5} -13l${(45 - px - 8) / 5} 26l${(45 - px - 8) / 5} -26l${(45 - px - 8) / 5} 26l${(45 - px - 8) / 5} -13`, "pilot"); text(g, -15, -26, "Cylinder " + (tags(comps)[c.id] || "A")); }

const byId = id => comps.find(c => c.id === id);
const portXY = k => { const [id, p] = k.split("."), c = byId(id), o = DEFS[c.type].ports[p]; return [c.x + o[0], c.y + o[1]]; };
function route(a, b) {
  const port = k => { const [id, p] = k.split("."); return DEFS[byId(id).type].ports[p]; }, A = port(a), B = port(b), [x1, y1] = portXY(a), [x2, y2] = portXY(b);
  const s1 = Math.sign(A[1]), s2 = Math.sign(B[1]);
  if (!s1) { const x = x1 + Math.sign(A[0]) * 20; return `M${x1} ${y1}H${x}V${y2 + s2 * 16}H${x2}V${y2}`; }
  if (!s2) { const x = x2 + Math.sign(B[0]) * 20; return `M${x1} ${y1}V${y1 + s1 * 16}H${x}V${y2}H${x2}`; }
  const u = y1 + s1 * 16, v = y2 + s2 * 16; let m = (u + v) / 2; if (s1 === s2) m = s1 < 0 ? Math.min(u, v) : Math.max(u, v); else if (s1 > 0 && u > m) m = u; else if (s1 < 0 && u < m) m = u;
  return `M${x1} ${y1}V${u}V${m}H${x2}V${y2}`;
}
function render() {
  const lw = $("#lines"), lc = $("#comps"); lw.innerHTML = ""; lc.innerHTML = "";
  lines.forEach((l, i) => { const d = route(l[0], l[1]), on = running && mem[l[0]], g = el("g", { class: "line" + (sel && sel.line === i ? " selected" : ""), "data-line": i }, lw); el("path", { d, class: "hit" }, g); el("path", { d, class: "pipe " + (!running ? "" : on ? "press" : "ret") }, g); if (on) el("path", { d, class: "flow", "stroke-dashoffset": (-(time * 45) % 16).toFixed(1) }, g); });
  comps.forEach(c => {
    const d = DEFS[c.type], g = el("g", { class: "comp" + (sel && sel.comp === c.id ? " selected" : ""), "data-id": c.id, transform: `translate(${c.x} ${c.y})` }, lc);
    rect(g, -d.w / 2, -d.h / 2 + 6, d.w, d.h - 12, "halo"); DRAW[c.type](g, c);
    for (const k in d.ports) { const [x, y] = d.ports[k], key = c.id + "." + k, p = el("g", { class: "port" + (pending === key ? " pending" : ""), "data-port": key }, g); circle(p, x, y, 10, "phit"); circle(p, x, y, 3, "dot"); text(p, x + 9, y + (y > 0 ? 9 : y < 0 ? -3 : -6), k, "plbl"); }
  });
  $("#ghost").setAttribute("d", pending && mouse ? `M${portXY(pending)}L${mouse.x} ${mouse.y}` : "");
}
function chart() {
  const cv = $("#chart"), x = cv.getContext("2d"), W = cv.width, H = cv.height, t = tags(comps), ids = Object.keys(t); x.clearRect(0, 0, W, H); x.font = "11px sans-serif";
  const row = H / Math.max(1, ids.length);
  ids.forEach((id, i) => { x.fillStyle = "#8d9ac4"; x.fillText(t[id], 2, row * i + row / 2); x.strokeStyle = ["#22e4ff", "#ffc857", "#b56cff", "#4dffc3"][i % 4]; x.lineWidth = 1.5; x.beginPath(); trace.forEach((s, j) => { const X = 16 + j / 299 * (W - 16), Y = row * (i + 1) - 4 - (s[id] || 0) * (row - 10); j ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); });
}
function panel() {
  const box = $("#props"); box.innerHTML = "";
  const add = h => { const d = document.createElement("div"); d.innerHTML = h; box.appendChild(d); return d; };
  if (!sel) return add("<p class='hint'>Click a component or line to edit it. " + (EL ? "Operate the buttons above the relay diagram." : "Press a push button on the diagram to operate it.") + "</p>");
  if (sel.line !== undefined) add("<h3>Line</h3>");
  else {
    const c = byId(sel.comp), d = DEFS[c.type]; add(`<h3>${d.name}</h3>`);
    for (const k in d.params) {
      let h;
      if (k === "coil" || k === "y14" || k === "y12") h = `<select>${COILS.map(x => `<option${x === c.p[k] ? " selected" : ""}>${x}</option>`).join("")}</select>`;
      else if (k === "cyl") h = `<select>${["A", "B", "C", "D"].map(x => `<option${x === c.p.cyl ? " selected" : ""}>${x}</option>`).join("")}</select>`;
      else if (k === "end") h = `<select><option value="0"${+c.p.end ? "" : " selected"}>Retracted (0)</option><option value="1"${+c.p.end ? " selected" : ""}>Extended (1)</option></select>`;
      else h = `<input type="number" step="any" min="${k === "open" ? 1 : .1}" max="${k === "open" ? 100 : 30}" value="${c.p[k]}">`;
      const f = add(`<label>${d.params[k][0]}${h}</label>`).querySelector("input,select");
      f.onchange = () => { if (k === "cyl" || k === "coil" || k === "y14" || k === "y12") c.p[k] = f.value; else { const n = parseFloat(f.value); if (Number.isFinite(n)) c.p[k] = Math.min(k === "open" ? 100 : 30, Math.max(k === "end" ? 0 : k === "open" ? 1 : .1, n)); } save(); panel(); render(); };
    }
  }
  add("<button class='danger'>Delete</button>").firstChild.onclick = remove;
}
const data = () => Object.assign({ app: TAG, comps: comps.map(({ s, ...c }) => c), lines }, EL ? { rungs, preset } : {});
function save() { try { localStorage.setItem(KEY, JSON.stringify(data())); } catch (e) {} }
function load(d) {
  if (!d || d.app !== TAG || !Array.isArray(d.comps) || !Array.isArray(d.lines)) throw new Error("format");
  const list = d.comps.map(c => { if (!DEFS[c.type] || !/^c\d+$/.test(c.id)) throw new Error("component"); const n = newComp(c.type, +c.x || 0, +c.y || 0, c.id); for (const k in n.p) { const v = c.p && c.p[k]; const re = k === "cyl" ? /^[A-D]$/ : /^(coil|y14|y12)$/.test(k) ? /^Y[1-8]$/ : null; if (re ? re.test(v) : Number.isFinite(+v)) n.p[k] = re ? v : +v; } return n; });
  const ports = new Set(); list.forEach(c => Object.keys(DEFS[c.type].ports).forEach(p => ports.add(c.id + "." + p)));
  comps = list; lines = d.lines.filter(l => ports.has(l[0]) && ports.has(l[1])); seq = Math.max(0, ...comps.map(c => +c.id.slice(1))) + 1; sel = pending = null;
  if (EL) { const ok = x => Array.isArray(x) && x.every(c => Array.isArray(c) && CONTACTS.includes(c[0])); rungs = (d.rungs || []).filter(r => r && OUTPUTS.includes(r.out) && ok(r.tail) && Array.isArray(r.br) && r.br.every(ok)).map(r => JSON.parse(JSON.stringify(r))); preset = { T1: +(d.preset && d.preset.T1) || 2, T2: +(d.preset && d.preset.T2) || 2 }; fault = null; pick = null; pressed = {}; }
  setRun(false); panel(); if (EL) ladder();
}
function setRun(on) { running = on; mem = {}; trace = []; time = 0; comps.forEach(initState); if (EL) { est = newElec(); einput = {}; if (!on) pressed = {}; } $("#run").textContent = on ? "■ Stop" : "▶ Simulate"; $("#run").classList.toggle("stop", on); render(); chart(); if (EL) live(); }
function remove() { if (!sel) return; if (sel.line !== undefined) lines.splice(sel.line, 1); else { comps = comps.filter(c => c.id !== sel.comp); lines = lines.filter(l => !l.some(k => k.split(".")[0] === sel.comp)); } sel = pending = null; mem = {}; save(); panel(); render(); }
function addComp(type, x, y) { const c = newComp(type, Math.round(x / 10) * 10, Math.round(y / 10) * 10, "c" + seq++); comps.push(c); sel = { comp: c.id }; save(); panel(); render(); }
function make(list, links) { const cs = list.map(([t, x, y, p], i) => { const c = newComp(t, x, y, "c" + (i + 1)); Object.assign(c.p, p || {}); return c; }); return { app: "engsim-pneumatic", comps: cs, lines: links.map(l => l.split(" ").map(k => { const [i, p] = k.split("."); return "c" + i + "." + p; })) }; }
const lv = (cyl, end) => ({ cyl, end });
const EXAMPLES = {
  direct: () => make([["supply", 400, 520], ["pb32", 400, 390], ["sac", 440, 180]], ["1.1 2.1", "2.2 3.A"]),
  pilot: () => make([["supply", 500, 580], ["dac", 500, 120], ["v52p", 500, 290], ["pb32", 260, 450], ["pb32", 760, 450]], ["1.1 3.1", "3.4 2.A", "3.2 2.B", "1.1 4.1", "1.1 5.1", "4.2 3.14", "5.2 3.12"]),
  speed: () => make([["supply", 500, 580], ["dac", 500, 100], ["owfc", 440, 240, { open: 20 }], ["owfc", 560, 240, { open: 60 }], ["v52s", 505, 400]], ["1.1 5.1", "5.4 3.1", "3.2 2.A", "5.2 4.1", "4.2 2.B"]),
  auto: () => make([["supply", 500, 640], ["dac", 500, 90], ["v52p", 500, 260], ["lv32", 260, 420, lv("A", 0)], ["lv32", 760, 420, lv("A", 1)], ["pb32", 260, 540]], ["1.1 3.1", "3.4 2.A", "3.2 2.B", "1.1 6.1", "6.2 4.1", "4.2 3.14", "1.1 5.1", "5.2 3.12"]),
  sequence: () => make([["supply", 500, 660], ["dac", 250, 80], ["dac", 750, 80], ["v52p", 255, 230], ["v52p", 755, 230], ["pb32", 120, 560], ["lv32", 190, 420, lv("B", 0)], ["lv32", 430, 420, lv("A", 1)], ["lv32", 650, 420, lv("B", 1)], ["lv32", 880, 420, lv("A", 0)]], ["1.1 4.1", "1.1 5.1", "4.4 2.A", "4.2 2.B", "5.4 3.A", "5.2 3.B", "1.1 6.1", "6.2 7.1", "7.2 4.14", "1.1 8.1", "8.2 5.14", "1.1 9.1", "9.2 4.12", "1.1 10.1", "10.2 5.12"]),
  or: () => make([["supply", 500, 580], ["pb32", 280, 430], ["pb32", 720, 430], ["shuttle", 500, 300], ["sac", 560, 140]], ["1.1 2.1", "1.1 3.1", "2.2 4.X", "3.2 4.Y", "4.A 5.A"]),
  and: () => make([["supply", 500, 580], ["pb32", 280, 430], ["pb32", 720, 430], ["andv", 500, 300], ["sac", 560, 140]], ["1.1 2.1", "1.1 3.1", "2.2 4.X", "3.2 4.Y", "4.A 5.A"])
};
function electroExample(id) {
  const d = EEXAMPLES[id][1]();
  return { app: TAG, comps: d.comps.map((c, i) => { const n = newComp(c.type, c.x, c.y, "c" + (i + 1)); Object.assign(n.p, c.p); return n; }), lines: d.lines, rungs: d.rungs, preset: d.preset };
}
function init() {
  Object.keys(DEFS).filter(t => EL ? !["pb32", "lv32", "v52p", "shuttle", "andv"].includes(t) : t !== "v52d").forEach(type => { const b = document.createElement("button"); b.className = "item"; b.draggable = true; const s = el("svg", { viewBox: DEFS[type].w > 100 ? "-100 -36 200 72" : "-50 -36 100 72" }); DRAW[type](s, newComp(type, 0, 0, "x")); b.appendChild(s); b.appendChild(document.createTextNode(DEFS[type].name)); b.ondragstart = e => e.dataTransfer.setData("text/plain", type); b.onclick = () => { const n = comps.length; addComp(type, 150 + (n % 4) * 230, 100 + (Math.floor(n / 4) % 6) * 100); }; $("#palette").appendChild(b); });
  const board = $("#board"), pt = e => { const p = board.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(board.getScreenCTM().inverse()); };
  board.ondragover = e => e.preventDefault();
  board.ondrop = e => { e.preventDefault(); const t = e.dataTransfer.getData("text/plain"); if (DEFS[t]) { const p = pt(e); addComp(t, p.x, p.y); } };
  board.onpointerdown = e => {
    const port = e.target.closest("[data-port]"), act = e.target.closest(".act"), comp = e.target.closest("[data-id]"), line = e.target.closest("[data-line]"); mouse = pt(e);
    if (port) { const k = port.dataset.port; if (pending && pending !== k) { connect(pending, k); pending = null; } else pending = pending === k ? null : k; }
    else if (act) { const c = byId(comp.dataset.id); if (!running) setRun(true); sel = { comp: c.id };
      if (EL) { c.s.manual = c.type === "v32s" ? true : c.type === "v52s" ? 4 : +act.dataset.pos; held = c; }
      else if (c.type === "pb32") { c.s.on = true; held = c; } else if (c.type === "v32s") c.s.on = !c.s.on; else if (c.type === "v52s") c.s.pos = c.s.pos === 4 ? 2 : 4; else if (c.type === "v53s") c.s.pos = c.s.pos === +act.dataset.pos ? 0 : +act.dataset.pos; panel(); }
    else if (comp) { const c = byId(comp.dataset.id); sel = { comp: c.id }; pending = null; drag = { c, dx: c.x - mouse.x, dy: c.y - mouse.y }; panel(); }
    else { sel = line ? { line: +line.dataset.line } : null; pending = null; panel(); }
    render();
  };
  const connect = (a, b) => { if (a !== b && !lines.some(l => l.includes(a) && l.includes(b))) { lines.push([a, b]); save(); } };
  board.onpointermove = e => { mouse = pt(e); if (drag) { drag.c.x = Math.round((mouse.x + drag.dx) / 10) * 10; drag.c.y = Math.round((mouse.y + drag.dy) / 10) * 10; } if (drag || pending) render(); };
  window.onpointerup = e => { if (held) { if (EL) held.s.manual = null; else held.s.on = false; held = null; } if (drag) { drag = null; save(); } const port = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-port]"); if (pending && port && port.dataset.port !== pending) { connect(pending, port.dataset.port); pending = null; render(); } };
  window.onkeydown = e => { if (/INPUT|SELECT/.test(e.target.tagName)) return; if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(); } };
  $("#run").onclick = () => setRun(!running);
  $("#clear").onclick = () => { if (confirm("Clear the whole circuit?")) { comps = []; lines = []; seq = 1; sel = null; if (EL) { rungs = []; fault = null; pick = null; } setRun(false); save(); panel(); if (EL) ladder(); } };
  $("#export").onclick = () => { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([JSON.stringify(data(), null, 2)], { type: "application/json" })); a.href = u; a.download = EL ? "electro-pneumatic-circuit.json" : "pneumatic-circuit.json"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
  $("#import").onclick = () => $("#file").click();
  $("#file").onchange = async e => { const f = e.target.files[0]; if (!f) return; try { load(JSON.parse(await f.text())); save(); } catch (err) { alert("Unrecognized file."); } e.target.value = ""; };
  $("#example").onchange = e => { if (e.target.value) { load(EL ? electroExample(e.target.value) : EXAMPLES[e.target.value]()); save(); } e.target.value = ""; };
  let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  const first = () => EL ? electroExample("auto") : EXAMPLES.auto();
  try { load(saved && saved.comps.length ? saved : first()); } catch (e) { load(first()); }
  let last = performance.now(), acc = 0, sample = 0, frameN = 0;
  (function loop(now) {
    acc += Math.min((now - last) / 1000 || 0, .05); last = now;
    if (running) { while (acc >= .01) { if (EL) { const r = electroStep({ tags, step }, comps, lines, mem, rungs, est, pressed, preset, fault, .01); mem = r.mem; einput = r.input; } else mem = step(comps, lines, mem, .01); acc -= .01; time += .01; sample += .01; if (sample >= .05) { sample = 0; const s = {}; comps.forEach(c => { if (isCyl(c)) s[c.id] = c.s.x; }); trace.push(s); if (trace.length > 300) trace.shift(); } } if (++frameN % 2 === 0) { render(); chart(); if (EL) live(); } } else acc = 0;
    requestAnimationFrame(loop);
  })(last);
}
init();
