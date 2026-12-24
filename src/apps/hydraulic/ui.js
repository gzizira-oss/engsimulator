/* ===== INTERFACE ===== */
const $ = s => document.querySelector(s), NS = "http://www.w3.org/2000/svg", KEY = "hydrosim-v1";
let imperial = false, mystery = false, log = [];
const IMP = { bar: [14.5038, "psi"], mm: [1 / 25.4, "in"], "mm/s": [1 / 25.4, "in/s"], kN: [224.809, "lbf"], kW: [1.34102, "hp"], "L/min": [0.264172, "gpm"] };
const U = (unit, v, d) => imperial && IMP[unit] ? (v * IMP[unit][0]).toFixed(unit === "mm" || unit === "mm/s" ? d + 2 : d) + " " + IMP[unit][1] : v.toFixed(d) + " " + unit;
let comps = [], lines = [], seq = 1, sel = null, pending = null, running = false, net = null, flows = {}, time = 0, history = [], posHist = [], mouse = null, drag = null;

const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};
const path = (g, d, cls) => el("path", { d, class: cls || "sym" }, g);
const rect = (g, x, y, w, h, cls) => el("rect", { x, y, width: w, height: h, class: cls || "sym" }, g);
const circle = (g, cx, cy, r, cls) => el("circle", { cx, cy, r, class: cls || "sym" }, g);
const text = (g, x, y, s, cls) => { const t = el("text", { x, y, class: cls || "lbl" }, g); t.textContent = s; return t; };
const head = (g, x, y, ang) => el("path", { d: "M0 0L-8 -4L-8 4Z", class: "fill", transform: `translate(${x} ${y}) rotate(${ang})` }, g);
const arrow = (g, x1, y1, x2, y2) => { path(g, `M${x1} ${y1}L${x2} ${y2}`); head(g, x2, y2, Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI); };
const spring = (g, x, y, dir) => path(g, `M${x} ${y}l${5 * dir} -10l${8 * dir} 20l${8 * dir} -20l${5 * dir} 10`);

/* Cases d'un distributeur : centrées sur les ports x=±10, y=±25 */
function box(g, ox, paths, closed) {
  rect(g, ox - 25, -25, 50, 50, "sym box");
  const pt = { A: [ox - 10, -25], B: [ox + 10, -25], P: [ox - 10, 25], T: [ox + 10, 25] };
  paths.forEach(([a, b]) => {
    const u = pt[a], v = pt[b];
    if (u[1] === v[1]) path(g, `M${u[0]} ${u[1]}v${u[1] < 0 ? 12 : -12}H${v[0]}V${v[1]}`);
    else arrow(g, u[0], u[1], v[0], v[1]);
  });
  closed.forEach(k => { const [x, y] = pt[k], d = y < 0 ? 9 : -9; path(g, `M${x} ${y}v${d}m-5 0h10`); });
}
const CENTERS = { ferme: [[], ["A", "B", "P", "T"]], tandem: [[["P", "T"]], ["A", "B"]], ouvert: [[["P", "T"], ["A", "T"], ["B", "T"]], []], flottant: [[["A", "T"], ["B", "T"]], ["P"]] };

const DRAW = {
  pump(g, c) {
    circle(g, 0, 0, 22); el("path", { d: "M0 -22L-8 -9H8Z", class: "fill" }, g);
    path(g, "M0 -40V-22M0 22V30M-12 24v10h24v-10");
    circle(g, -42, 0, 13); text(g, -42, 4, "M", "lbl mid"); path(g, "M-29 0h7");
  },
  relief(g, c) {
    rect(g, -20, -20, 40, 40, c.s && c.s.open ? "sym active" : "sym box");
    path(g, "M0 -40V-20M0 20V40"); arrow(g, c.s && c.s.open ? 0 : 10, -20, c.s && c.s.open ? 0 : 10, 20);
    spring(g, 20, 0, 1); path(g, "M16 13L48 -13", "sym thin"); path(g, "M0 -30H-28V0H-20", "pilot");
  },
  tank(g) { path(g, "M0 -20V4M-20 -4V12H20V-4"); },
  dcv43(g, c) {
    const dx = -c.pos * -50 || 0, s = c.pos * -50;
    const inner = el("g", { transform: `translate(${s} 0)` }, g);
    box(inner, -50, [["P", "A"], ["B", "T"]], []);
    box(inner, 0, CENTERS[c.center][0], CENTERS[c.center][1]);
    box(inner, 50, [["P", "B"], ["A", "T"]], []);
    [[-1, -88], [1, 75]].forEach(([p, x]) => {
      const b = el("g", { class: "sol" + (c.pos === p ? " on" : ""), "data-pos": p, transform: `translate(${s} 0)` }, g);
      rect(b, x, -12, 13, 24, "solbox"); path(b, `M${x} 12l13 -24`, "sym thin");
      text(b, x + 6.5, 26, p < 0 ? "Y1" : "Y2", "lbl mid");
    });
    path(g, "M-10 -40V-25M10 -40V-25M-10 25V40M10 25V40");
  },
  dcv42(g, c) {
    const s = c.pos * -50;
    const inner = el("g", { transform: `translate(${s} 0)` }, g);
    box(inner, 0, [["P", "A"], ["B", "T"]], []); box(inner, 50, [["P", "B"], ["A", "T"]], []);
    const b = el("g", { class: "sol" + (c.pos ? " on" : ""), "data-pos": c.pos ? 0 : 1, transform: `translate(${s} 0)` }, g);
    rect(b, 75, -12, 13, 24, "solbox"); path(b, "M75 12l13 -24", "sym thin"); text(b, 81, 26, "Y1", "lbl mid");
    spring(inner, -25, 0, -1);
    path(g, "M-10 -40V-25M10 -40V-25M-10 25V40M10 25V40");
  },
  cyl(g, c) {
    const L = c.p.stroke / 1000, k = c.s ? c.s.x / L : 0, px = -68 + k * 100;
    rect(g, -80, -22, 130, 34, "sym box");
    rect(g, px, -22, 8, 34, "fill");
    rect(g, px + 8, -11, 118, 12, "sym rod");
    path(g, "M-70 12V40M70 40V26H42V12");
    text(g, 0, -30, `x = ${((c.s ? c.s.x : 0) * 1000).toFixed(0)} mm`, "lbl mid");
  },
  motor(g, c) {
    circle(g, 0, 0, 22); el("path", { d: "M0 -8L-8 -22H8Z M0 8L-8 22H8Z", class: "fill" }, g);
    path(g, "M0 -40V-22M0 22V40M22 -3H38M22 3H38");
    const a = c.s ? c.s.angle : 0;
    circle(g, 50, 0, 12); path(g, `M50 0l${(12 * Math.cos(a)).toFixed(1)} ${(12 * Math.sin(a)).toFixed(1)}`);
  },
  throttle(g) { path(g, "M0 -40V40M-12 -14Q-1 0 -12 14M12 -14Q1 0 12 14"); arrow(g, -18, 18, 18, -18); },
  owfc(g) {
    path(g, "M0 -40V-26H-18V26H0V40M0 -26H18V-10M18 8V26H0");
    path(g, "M-28 -12Q-17 0 -28 12M-8 -12Q-19 0 -8 12"); arrow(g, -32, 15, -4, -15);
    circle(g, 18, 3, 5); path(g, "M10 -6L18 -10L26 -6");
    rect(g, -36, -31, 70, 62, "pilot");
  },
  check(g) { path(g, "M0 -30V-9M0 10V30M-10 -2L0 -10L10 -2"); circle(g, 0, 1, 8); },
  pcheck(g, c) {
    rect(g, -24, -28, 48, 56, c.s && c.s.open ? "sym active" : "sym box");
    path(g, "M0 -40V-9M0 10V40M-10 -2L0 -10L10 -2"); circle(g, 0, 1, 8); path(g, "M-40 0H-24", "pilot");
  },
  shut(g, c) {
    path(g, "M0 -30V-12M0 12V30"); el("path", { d: "M-10 -12H10L-10 12H10Z", class: c.open ? "sym valveopen" : "fill" }, g);
    circle(g, 0, 0, 3, "fill"); text(g, 16, 4, c.open ? "open" : "closed");
  },
  accum(g) { path(g, "M0 30V16M-13 -14v17a13 13 0 0 0 26 0v-17a13 13 0 0 0 -26 0ZM-13 -8H13"); el("path", { d: "M0 -8L-6 -17H6Z", class: "sym" }, g); },
  seqv(g, c) { rect(g, -20, -20, 40, 40, c.s && c.s.open ? "sym active" : "sym box"); path(g, "M0 -40V-20M0 20V40M0 -30H32V30H0"); arrow(g, 9, 20, 9, -20); spring(g, -52, 0, 1); path(g, "M0 30H-12V0", "pilot"); circle(g, 32, 0, 5, "sym box"); },
  seq(g, c) { DRAW.seqv(g, c); text(g, -40, -18, "SEQ", "lbl mid"); },
  fmeter(g, c) { circle(g, 0, 0, 18, "sym box"); path(g, "M0 -30V-18M0 18V30M-9 0l18 0M3 -5l6 5l-6 5"); text(g, 38, 4, Math.abs((flows[c.id + ".B"] || 0) / LPM).toFixed(1) + (imperial ? "" : " L/min"), "lbl mid"); },
  gauge(g, c) {
    circle(g, 0, 0, 18, "sym box"); path(g, "M0 18V30");
    const p = pressure(c, "P") || 0, a = (-225 + Math.min(p / 250, 1) * 270) * Math.PI / 180;
    path(g, `M0 0L${(14 * Math.cos(a)).toFixed(1)} ${(14 * Math.sin(a)).toFixed(1)}`);
    text(g, 0, -24, U("bar", p, 0), "lbl mid");
  }
};

const FAULTS = { pump: "worn pump (internal leakage)", relief: "weak relief spring", cyl: "leaking piston seal", dcv43: "stuck valve spool", dcv42: "stuck valve spool" };
const byId = id => comps.find(c => c.id === id);
const portXY = k => { const [id, p] = k.split("."), c = byId(id), o = DEFS[c.type].ports[p]; return [c.x + o[0], c.y + o[1]]; };
const pressure = (c, p) => net && net.map[c.id + "." + p] !== undefined ? net.P[net.map[c.id + "." + p]] / BAR : null;

function route(a, b) {
  const side = k => { const [id, p] = k.split("."), o = DEFS[byId(id).type].ports[p]; return o[1] < 0 ? -1 : o[1] > 0 ? 1 : 0; };
  const [x1, y1] = portXY(a), [x2, y2] = portXY(b), s1 = side(a), s2 = side(b);
  const u = y1 + s1 * 18, v = y2 + s2 * 18;
  let m = (u + v) / 2;
  if (s1 === s2 && s1) m = s1 < 0 ? Math.min(u, v) : Math.max(u, v);
  else if (s1 > 0 && u > m) m = u; else if (s1 < 0 && u < m) m = u;
  return `M${x1} ${y1}V${u}` + (m !== u ? `V${m}` : "") + `H${x2}V${y2}`;
}

/* Débit dans chaque conduite : somme des débits d'un côté de la liaison */
function lineFlow(i) {
  const seen = new Set([lines[i][0]]), stack = [lines[i][0]];
  while (stack.length) {
    const k = stack.pop();
    lines.forEach((l, j) => {
      if (j === i) return;
      const o = l[0] === k ? l[1] : l[1] === k ? l[0] : null;
      if (o && !seen.has(o)) { seen.add(o); stack.push(o); }
    });
  }
  if (seen.has(lines[i][1])) return 0;
  let q = 0; seen.forEach(k => q += flows[k] || 0);
  return q; // positif : de lines[i][0] vers lines[i][1]
}

function render() {
  const lw = $("#lines"), lc = $("#comps"); lw.innerHTML = "";
  lines.forEach((l, i) => {
    const d = route(l[0], l[1]), g = el("g", { class: "line" + (sel && sel.line === i ? " selected" : ""), "data-line": i }, lw);
    const p = net ? net.P[net.map[l[0]]] / BAR : 0;
    el("path", { d, class: "hit" }, g);
    el("path", { d, class: "pipe " + (!net ? "" : p > 10 ? "press" : "ret") }, g);
    const q = net ? lineFlow(i) / LPM : 0;
    if (Math.abs(q) > 0.3) el("path", { d, class: "flow", "stroke-dashoffset": (-Math.sign(q) * (time * 45) % 16).toFixed(1) }, g);
  });
  const degree = {}; lines.forEach(l => l.forEach(k => degree[k] = (degree[k] || 0) + 1));
  const alive = new Set(comps.map(c => c.id));
  [...lc.children].forEach(n => { if (!alive.has(n.dataset.id)) n.remove(); });
  comps.forEach(c => {
    const d = DEFS[c.type];
    /* ne redessiner un composant que si son apparence change */
    const sig = JSON.stringify([c.type, c.pos, c.center, c.open, c.p, sel && sel.comp === c.id,
      pending && pending.startsWith(c.id + ".") ? pending : 0, Object.keys(d.ports).map(k => (degree[c.id + "." + k] || 0) > 1),
      c.s && [Math.round(c.s.x * 2000), Math.round(c.s.angle * 10), c.s.open], c.fault && !mystery, c.type === "fmeter" ? Math.round((flows[c.id + ".B"] || 0) / LPM * 10) : 0, imperial, c.type === "gauge" ? Math.round(pressure(c, "P") || 0) : 0]);
    let g = lc.querySelector(`[data-id="${c.id}"]`);
    if (!g) g = el("g", { "data-id": c.id }, lc);
    g.setAttribute("transform", `translate(${c.x} ${c.y})`);
    if (g.dataset.sig === sig) return;
    g.dataset.sig = sig; g.innerHTML = "";
    g.setAttribute("class", "comp" + (sel && sel.comp === c.id ? " selected" : ""));
    rect(g, -d.w / 2 - 4, -d.h / 2 + 4, d.w + 8, d.h - 8, "halo");
    DRAW[c.type](g, c);
    for (const k in d.ports) {
      const [x, y] = d.ports[k], key = c.id + "." + k;
      const port = el("g", { class: "port" + (pending === key ? " pending" : ""), "data-port": key }, g);
      circle(port, x, y, 11, "phit"); circle(port, x, y, degree[key] > 1 ? 4.5 : 3, "dot");
      text(port, x + 5, y + (y > 0 ? 11 : -4), k, "plbl");
    }
  });
  const gh = $("#ghost");
  if (pending && mouse) { const [x, y] = portXY(pending); gh.setAttribute("d", `M${x} ${y}L${mouse.x} ${mouse.y}`); } else gh.setAttribute("d", "");
}

function changed() { net = null; flows = {}; history = []; posHist = []; log = []; time = 0; comps.forEach(initState); if (running) net = buildNet(comps, lines); save(); render(); readouts(); }
/* Conserve positions et pressions quand on modifie le circuit */
function rebuild() {
  if (!net) return;
  const old = net, next = buildNet(comps, lines);
  for (const k in next.map) if (k in old.map) next.P[next.map[k]] = old.P[old.map[k]];
  net = next; flows = {};
}
const data = () => ({ app: "hydrosim", version: 1, comps: comps.map(({ s, ...c }) => c), lines, seq });
function save() { try { localStorage.setItem(KEY, JSON.stringify(data())); } catch (e) {} }
function load(d) {
  if (!d || d.app !== "hydrosim" || !Array.isArray(d.comps) || !Array.isArray(d.lines)) throw new Error("format");
  const list = d.comps.map(c => {
    if (!DEFS[c.type] || !/^c\d+$/.test(c.id)) throw new Error("composant");
    const n = newComp(c.type, +c.x || 0, +c.y || 0, c.id);
    for (const k in n.p) if (Number.isFinite(c.p && c.p[k])) n.p[k] = c.p[k];
    if (c.type === "dcv43") { n.center = CENTERS[c.center] ? c.center : "ferme"; n.auto = !!c.auto; }
    if (c.type === "shut") n.open = c.open !== false;
    n.fault = !!c.fault;
    return n;
  });
  const ports = new Set(); list.forEach(c => Object.keys(DEFS[c.type].ports).forEach(p => ports.add(c.id + "." + p)));
  comps = list; lines = d.lines.filter(l => ports.has(l[0]) && ports.has(l[1]));
  seq = Math.max(0, ...comps.map(c => +c.id.slice(1))) + 1;
  comps.forEach(initState); sel = null; pending = null; mystery = false; if ($("#fault")) $("#fault").textContent = "Mystery fault"; $("#comps").innerHTML = ""; setRun(false); panel();
}

function setRun(on) {
  running = on;
  if (on && !net) net = buildNet(comps, lines);
  if (!on) { net = null; flows = {}; history = []; posHist = []; log = []; time = 0; comps.forEach(c => { initState(c); if (c.type === "dcv43" || c.type === "dcv42") c.pos = 0; }); }
  $("#run").textContent = on ? "■ Stop" : "▶ Simulate";
  $("#run").classList.toggle("stop", on);
  render(); readouts();
}

function readouts() {
  const out = [], warn = [];
  if (net) {
    comps.forEach((c, i) => {
      const n = DEFS[c.type].name;
      if (c.type === "pump") {
        const p = pressure(c, "P");
        const q = (flows[c.id + ".P"] ?? c.p.q * LPM) / LPM;
        out.push([`${n}: pressure`, U("bar", p, 1)], ["Delivered flow (L/min)", q.toFixed(1)], ["Hydraulic power", U("kW", p * q / 600, 2)]);
        if (!comps.some(k => k.type === "relief" && net.map[k.id + ".P"] === net.map[c.id + ".P"])) warn.push("No relief valve on the pump outlet.");
      }
      if (c.type === "cyl") {
        const a = areas(c), pa = pressure(c, "A"), pb = pressure(c, "B");
        out.push(["Cylinder position", U("mm", c.s.x * 1000, 0)], ["Cylinder speed", U("mm/s", c.s.v * 1000, 1)],
          ["Pressure A / B", U("bar", pa, 0) + " / " + U("bar", pb, 0)], ["Hydraulic force", U("kN", (pa * a.A - pb * a.B) * 100, 1)]);
      }
      if (c.type === "motor") out.push(["Motor speed", (c.s.w * 30 / Math.PI).toFixed(0) + " rpm"]);
      if (c.type === "relief" && c.s.open) warn.push("Relief valve open: flow returns to tank and heats the oil.");
    });
    const bad = comps.filter(c => c.fault);
    if (bad.length && !mystery) warn.push("Injected fault: " + bad.map(c => FAULTS[c.type]).join("; "));
    if (mystery) warn.push("A hidden fault is active. Watch pressures and speeds, then click Reveal fault.");
  }
  $("#values").innerHTML = out.length ? out.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("") : "<p class='hint'>Start the simulation to see values.</p>";
  $("#warn").innerHTML = [...new Set(warn)].map(w => `<p>⚠ ${w}</p>`).join("");
  chart();
}
function chart() {
  const cv = $("#chart"), x = cv.getContext("2d"), W = cv.width, H = cv.height;
  x.clearRect(0, 0, W, H);
  const max = Math.max(50, ...history) * 1.15;
  x.strokeStyle = "#8886"; x.fillStyle = "#888"; x.font = "11px sans-serif";
  x.beginPath(); x.moveTo(0, H - 1); x.lineTo(W, H - 1); x.stroke();
  x.fillText(`Pump pressure (10 s), max ${max.toFixed(0)} bar`, 4, 12);
  x.strokeStyle = "#d6453d"; x.lineWidth = 1.5; x.beginPath();
  history.forEach((p, i) => { const X = i / 299 * W, Y = H - p / max * (H - 18); i ? x.lineTo(X, Y) : x.moveTo(X, Y); });
  x.stroke();
  x.strokeStyle = "#22e4ff"; x.beginPath(); posHist.forEach((p, i) => { const X = i / 299 * W, Y = H - p * (H - 18); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke();
  x.fillStyle = "#22e4ff"; x.fillText("cylinder position", W - 92, H - 4); x.lineWidth = 1;
}

function panel() {
  const box = $("#props"); box.innerHTML = "";
  const add = html => { const d = document.createElement("div"); d.innerHTML = html; box.appendChild(d); return d; };
  if (!sel) return add("<p class='hint'>Click a component or line to edit it.</p>");
  if (sel.line !== undefined) add("<h3>Line</h3>");
  else {
    const c = byId(sel.comp), d = DEFS[c.type];
    add(`<h3>${d.name}</h3>`);
    for (const k in d.params) {
      const [label, , min, max] = d.params[k];
      const row = add(`<label>${label}<input type="number" min="${min}" max="${max}" step="any" value="${c.p[k]}"></label>`);
      row.querySelector("input").onchange = e => {
        const v = parseFloat(e.target.value);
        if (Number.isFinite(v)) c.p[k] = Math.min(max, Math.max(min, v));
        if (c.type === "cyl") { c.p.rod = Math.min(c.p.rod, c.p.bore - 2); c.s.x = Math.min(c.s.x, c.p.stroke / 1000); }
        save(); panel(); render();
      };
    }
    if (FAULTS[c.type] && !mystery) {
      const f = add(`<label><input type="checkbox" ${c.fault ? "checked" : ""}> Inject fault: ${FAULTS[c.type]}</label>`);
      f.querySelector("input").onchange = e => { c.fault = e.target.checked; save(); render(); readouts(); };
    }
    if (c.type === "dcv43") {
      const row = add(`<label>Center position<select><option value="ferme">Closed</option><option value="tandem">Tandem (P→T)</option><option value="ouvert">Open</option><option value="flottant">Float (A,B→T)</option></select></label>`);
      const s = row.querySelector("select"); s.value = c.center;
      s.onchange = () => { c.center = s.value; save(); render(); };
      const a = add(`<label class="check"><input type="checkbox" ${c.auto ? "checked" : ""}> Auto cycle (first cylinder)</label>`);
      a.querySelector("input").onchange = e => { c.auto = e.target.checked; if (!c.auto) c.pos = 0; save(); render(); };
    }
    if (c.type === "dcv43" || c.type === "dcv42") add("<p class='hint'>Click Y1 or Y2 in the diagram to switch.</p>");
    if (c.type === "shut") add(`<button>${c.open ? "Close" : "Open"} valve</button>`).firstChild.onclick = () => { c.open = !c.open; save(); panel(); render(); };
  }
  add("<button class='danger'>Delete</button>").firstChild.onclick = remove;
}
function remove() {
  if (!sel) return;
  if (sel.line !== undefined) lines.splice(sel.line, 1);
  else { comps = comps.filter(c => c.id !== sel.comp); lines = lines.filter(l => !l.some(k => k.split(".")[0] === sel.comp)); }
  sel = null; pending = null; rebuild(); save(); panel(); render(); readouts();
}

const svg = () => $("#board");
function toSvg(e) { const p = svg().createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg().getScreenCTM().inverse()); }
const snap = v => Math.round(v / 10) * 10;
function addComp(type, x, y) {
  const c = newComp(type, snap(x), snap(y), "c" + seq++); initState(c); comps.push(c);
  sel = { comp: c.id }; rebuild(); save(); panel(); render(); readouts();
}
function connect(a, b) {
  if (a === b || lines.some(l => (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a))) return;
  lines.push([a, b]); rebuild(); save();
}

function init() {
  const pal = $("#palette");
  Object.keys(DEFS).forEach(type => {
    const b = document.createElement("button"); b.className = "item"; b.draggable = true;
    const s = el("svg", { viewBox: type === "dcv43" ? "-95 -45 190 90" : type === "cyl" ? "-90 -45 220 90" : type === "dcv42" ? "-60 -45 155 90" : "-60 -45 120 90" });
    const c = newComp(type, 0, 0, "x"); initState(c); DRAW[type](s, c);
    b.appendChild(s); b.appendChild(document.createTextNode(DEFS[type].name));
    b.ondragstart = e => e.dataTransfer.setData("text/plain", type);
    b.onclick = () => { const n = comps.length; addComp(type, 140 + (n % 5) * 180, 110 + (Math.floor(n / 5) % 5) * 120); };
    pal.appendChild(b);
  });
  const board = svg();
  board.ondragover = e => e.preventDefault();
  board.ondrop = e => { e.preventDefault(); const t = e.dataTransfer.getData("text/plain"); if (DEFS[t]) { const p = toSvg(e); addComp(t, p.x, p.y); } };
  board.onpointerdown = e => {
    const port = e.target.closest("[data-port]"), sol = e.target.closest(".sol"), comp = e.target.closest("[data-id]"), line = e.target.closest("[data-line]");
    mouse = toSvg(e);
    if (port) {
      const k = port.dataset.port;
      if (pending && pending !== k) { connect(pending, k); pending = null; }
      else pending = pending === k ? null : k;
    } else if (sol) {
      const c = byId(comp.dataset.id), p = +sol.dataset.pos;
      if (!running) setRun(true);
      c.pos = c.pos === p ? 0 : p; c.auto = false; sel = { comp: c.id }; panel();
    } else if (comp) {
      const c = byId(comp.dataset.id); sel = { comp: c.id }; pending = null;
      drag = { c, dx: c.x - mouse.x, dy: c.y - mouse.y }; panel();
    } else if (line) { sel = { line: +line.dataset.line }; pending = null; panel(); }
    else { sel = null; pending = null; panel(); }
    render(); readouts();
  };
  board.onpointermove = e => {
    mouse = toSvg(e);
    if (drag) { drag.c.x = snap(mouse.x + drag.dx); drag.c.y = snap(mouse.y + drag.dy); }
    if (drag || pending) render();
  };
  window.onpointerup = e => {
    if (drag) { drag = null; save(); }
    const port = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-port]");
    if (pending && port && port.dataset.port !== pending) { connect(pending, port.dataset.port); pending = null; render(); }
  };
  window.onkeydown = e => {
    if (/INPUT|SELECT/.test(e.target.tagName)) return;
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(); }
    if (e.key === "Escape") { pending = null; sel = null; panel(); render(); }
  };
  $("#run").onclick = () => setRun(!running);
  $("#clear").onclick = () => { mystery = false; $("#fault").textContent = "Mystery fault"; if (confirm("Clear the whole circuit?")) { comps = []; lines = []; seq = 1; sel = null; $("#comps").innerHTML = ""; setRun(false); save(); panel(); } };
  $("#export").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data(), null, 2)], { type: "application/json" }));
    a.download = "hydraulic-circuit.json"; a.click(); URL.revokeObjectURL(a.href);
  };
  $("#import").onclick = () => $("#file").click();
  $("#file").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { load(JSON.parse(await f.text())); save(); } catch (err) { alert("Unrecognized file."); }
    e.target.value = "";
  };
  $("#units").onclick = () => { imperial = !imperial; $("#units").textContent = imperial ? "Imperial" : "Metric"; render(); readouts(); };
  $("#fault").onclick = () => {
    if (mystery) { const c = comps.find(k => k.fault); mystery = false; $("#fault").textContent = "Mystery fault"; if (c) { sel = { comp: c.id }; alert("The fault was: " + DEFS[c.type].name + ", " + FAULTS[c.type] + "."); } panel(); render(); readouts(); return; }
    const l = comps.filter(c => FAULTS[c.type]); if (!l.length) return;
    comps.forEach(c => c.fault = false); l[Math.floor(Math.random() * l.length)].fault = true; mystery = true; $("#fault").textContent = "Reveal fault"; sel = null; panel(); render(); readouts();
  };
  const download = (href, name) => { const a = document.createElement("a"); a.href = href; a.download = name; a.click(); };
  $("#csv").onclick = () => {
    if (!log.length) return alert("Run the simulation first: there is no data yet.");
    const url = URL.createObjectURL(new Blob(["time_s,pump_bar,cylinder_mm,cylinder_mm_s,A_bar,B_bar\n" + log.map(r => r.join(",")).join("\n")], { type: "text/csv" }));
    download(url, "hydraulic-data.csv"); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $("#png").onclick = () => {
    const s = $("#board").cloneNode(true); s.setAttribute("xmlns", NS); s.setAttribute("width", 2000); s.setAttribute("height", 1380);
    const st = document.createElementNS(NS, "style"); st.textContent = document.querySelector("style").textContent; s.insertBefore(st, s.firstChild);
    const bg = document.createElementNS(NS, "rect"); [["width", 1000], ["height", 690], ["style", "fill:#070a18"]].forEach(([k, v]) => bg.setAttribute(k, v)); s.insertBefore(bg, st.nextSibling);
    const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = 2000; c.height = 1380; c.getContext("2d").drawImage(im, 0, 0, 2000, 1380); download(c.toDataURL("image/png"), "hydraulic-circuit.png"); };
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(s));
  };
  $("#example").onchange = e => { if (e.target.value) { load(EXAMPLES[e.target.value]()); save(); } e.target.value = ""; };

  let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  try { load(saved && saved.comps.length ? saved : EXAMPLES.verin()); } catch (e) { load(EXAMPLES.verin()); }

  let last = performance.now(), acc = 0, sample = 0;
  const frame = now => {
    acc += Math.min((now - last) / 1000, 0.05); last = now;
    if (running && net) {
      while (acc >= 0.002) {
        flows = step(comps, net, 0.002); acc -= 0.002; time += 0.002; sample += 0.002;
        if (sample >= 1 / 30) {
          sample = 0; const pm = comps.find(c => c.type === "pump");
          const cy = comps.find(c => c.type === "cyl");
          if (pm) { history.push(pressure(pm, "P")); if (history.length > 300) history.shift(); }
          posHist.push(cy ? cy.s.x * 1000 / cy.p.stroke : 0); if (posHist.length > 300) posHist.shift();
          if (log.length < 18000) log.push([time.toFixed(3), pm ? pressure(pm, "P").toFixed(2) : "", cy ? (cy.s.x * 1000).toFixed(1) : "", cy ? (cy.s.v * 1000).toFixed(1) : "", cy ? pressure(cy, "A").toFixed(2) : "", cy ? pressure(cy, "B").toFixed(2) : ""]);
        }
      }
      render(); readouts();
    } else acc = 0;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* ===== EXAMPLES ===== */
function make(list, links) {
  const cs = list.map(([type, x, y, extra], i) => { const c = newComp(type, x, y, "c" + (i + 1)); if (extra) { Object.assign(c.p, extra.p || {}); if (extra.center) c.center = extra.center; } return c; });
  return { app: "hydrosim", comps: cs, lines: links.map(([a, b]) => [a, b].map(k => { const [i, p] = k.split("."); return "c" + i + "." + p; })) };
}
const BASE = () => [["pump", 260, 560], ["relief", 420, 560], ["tank", 640, 640], ["dcv43", 560, 430]];
const SUP = [["1.P", "4.P"], ["1.P", "2.P"], ["2.T", "3.T"], ["4.T", "3.T"]];
const EXAMPLES = {
  meterin: () => make(BASE().concat([["cyl", 560, 110], ["owfc", 490, 260, { p: { open: 12 } }]]), SUP.concat([["4.A", "6.B"], ["6.A", "5.A"], ["4.B", "5.B"]])),
  meterout: () => make(BASE().concat([["cyl", 560, 110], ["owfc", 660, 260, { p: { open: 9 } }]]), SUP.concat([["4.A", "5.A"], ["5.B", "6.B"], ["6.A", "4.B"]])),
  regen: () => make([["pump", 260, 560], ["relief", 420, 560], ["tank", 640, 640], ["dcv42", 560, 400], ["cyl", 560, 140]], [["1.P", "4.P"], ["1.P", "2.P"], ["2.T", "3.T"], ["4.T", "3.T"], ["4.A", "5.A"], ["1.P", "5.B"]]),
  counterbalance: () => make(BASE().concat([["cyl", 560, 110, { p: { load: -20 } }], ["seqv", 680, 260, { p: { set: 120 } }]]), SUP.concat([["4.A", "5.A"], ["5.B", "6.A"], ["6.B", "4.B"]])),
  sequence: () => make(BASE().concat([["cyl", 340, 110], ["cyl", 760, 110], ["seq", 700, 270, { p: { set: 100 } }]]), SUP.concat([["4.A", "5.A"], ["4.A", "7.A"], ["7.B", "6.A"], ["4.B", "5.B"], ["4.B", "6.B"]])),
  accumulator: () => make(BASE().concat([["cyl", 560, 140], ["check", 260, 430], ["accum", 340, 350], ["fmeter", 180, 350]]), [["1.P", "6.A"], ["6.B", "4.P"], ["6.B", "7.A"], ["1.P", "2.P"], ["2.T", "3.T"], ["4.T", "3.T"], ["4.A", "5.A"], ["4.B", "5.B"]]),
  verin: () => make([["pump", 260, 520], ["relief", 420, 520], ["tank", 620, 610], ["dcv43", 560, 370], ["cyl", 560, 140], ["gauge", 180, 390]],
    [["1.P", "4.P"], ["1.P", "2.P"], ["2.T", "3.T"], ["4.T", "3.T"], ["4.A", "5.A"], ["4.B", "5.B"], ["1.P", "6.P"]]),
  levage: () => make([["pump", 260, 560], ["relief", 420, 560], ["tank", 640, 640], ["dcv43", 560, 440], ["cyl", 560, 110, { p: { load: 25 } }], ["pcheck", 490, 340], ["owfc", 490, 230, { p: { open: 15 } }]],
    [["1.P", "4.P"], ["1.P", "2.P"], ["2.T", "3.T"], ["4.T", "3.T"], ["4.A", "6.A"], ["6.B", "7.A"], ["7.B", "5.A"], ["4.B", "5.B"], ["6.X", "4.B"]]),
  moteur: () => make([["pump", 260, 500], ["relief", 420, 500], ["tank", 640, 590], ["dcv43", 560, 350, { center: "tandem" }], ["motor", 460, 130], ["throttle", 720, 230, { p: { open: 60 } }]],
    [["1.P", "4.P"], ["1.P", "2.P"], ["2.T", "3.T"], ["4.T", "3.T"], ["4.A", "5.A"], ["5.B", "6.B"], ["6.A", "4.B"]])
};
init();
