const q = s => document.querySelector(s), KEY = "engsimulator-logic", NS_W = 720, NS_H = 420;
const copy = x => JSON.parse(JSON.stringify(x));
let circuit = copy(LG_EXAMPLES["Half adder"]), values = {}, sel = null, from = null, drag = null;
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.nodes.every(n => LG_TYPES[n.type]) && Array.isArray(s.wires)) circuit = s; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(circuit)); } catch (e) {} };
const node = id => circuit.nodes.find(n => n.id === id);
const outPin = n => [n.x + 72, n.y + 26], inPin = (n, k) => [n.x, n.y + (LG_TYPES[n.type].pins === 1 ? 26 : 14 + 24 * k)];

function draw() {
  const solved = lgSolve(circuit.nodes, circuit.wires, values);
  let out = circuit.wires.map((w, i) => {
    const [x1, y1] = outPin(node(w.from)), [x2, y2] = inPin(node(w.to), w.pin), bend = Math.max(40, Math.abs(x2 - x1) / 2);
    return `<path class="wire ${values[w.from] ? "live" : ""} ${sel && sel.wire === i ? "sel" : ""}" data-wire="${i}" d="M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}"/>`;
  }).join("");
  out += circuit.nodes.map(n => {
    const t = LG_TYPES[n.type], on = values[n.id];
    let pins = "";
    for (let k = 0; k < t.pins; k++) { const [x, y] = inPin(n, k); pins += `<circle class="pin" data-in="${n.id}" data-pin="${k}" cx="${x}" cy="${y}" r="8" tabindex="0" role="button" aria-label="Input ${k + 1} of ${t.name}"/>`; }
    if (n.type !== "OUT") { const [x, y] = outPin(n); pins += `<circle class="pin ${from === n.id ? "from" : ""}" data-out="${n.id}" cx="${x}" cy="${y}" r="8" tabindex="0" role="button" aria-label="Output of ${t.name}"/>`; }
    const label = n.type === "IN" ? (on ? "1" : "0") : n.type === "OUT" ? (on ? "1" : "0") : t.name;
    return `<g class="node ${n.type} ${on ? "on" : ""} ${sel && sel.node === n.id ? "sel" : ""}" data-node="${n.id}" tabindex="0" role="button" aria-label="${t.name} ${on ? "on" : "off"}"><rect x="${n.x}" y="${n.y}" width="72" height="52" rx="${n.type === "OUT" || n.type === "IN" ? 26 : 8}"/><text x="${n.x + 36}" y="${n.y + 32}">${label}</text></g>${pins}`;
  }).join("");
  q("#board").innerHTML = out;
  q("#status").textContent = !solved.stable ? "The circuit oscillates: it has no stable state." : from ? "Now click an input pin to connect the wire." : "";
  const table = lgTable(circuit.nodes, circuit.wires);
  if (!table) { q("#table").innerHTML = `<p class="hint">${lgFeedback(circuit.nodes, circuit.wires) ? "This circuit has feedback: its output depends on the past, so there is no truth table." : "Add up to 4 switches and at least one lamp to see the truth table."}</p>`; return; }
  const names = table[0].in.map((_, i) => "ABCD"[i]), lamps = table[0].out.map((_, i) => "Q" + (i + 1));
  const now = circuit.nodes.filter(n => n.type === "IN").sort((a, b) => a.y - b.y || a.x - b.x).map(n => !!n.on);
  q("#table").innerHTML = `<table><tr>${names.concat(lamps).map(h => `<th>${h}</th>`).join("")}</tr>${table.map(r => `<tr class="${r.in.every((b, i) => b === now[i]) ? "now" : ""}">${r.in.concat(r.out).map(b => `<td>${b ? 1 : 0}</td>`).join("")}</tr>`).join("")}</table><p class="hint">Switches are A, B, C from top to bottom; lamps are Q1, Q2.</p>`;
}
function update() { save(); draw(); }
const point = e => { const m = q("#board").getScreenCTM().inverse(); return new DOMPoint(e.clientX, e.clientY).matrixTransform(m); };
function add(type) {
  const id = Math.max(0, ...circuit.nodes.map(n => n.id)) + 1, k = circuit.nodes.length % 12;
  circuit.nodes.push({ id, type, x: type === "IN" ? 30 : type === "OUT" ? 610 : 200 + (k % 3) * 120, y: 20 + (k % 5) * 76, on: false });
  sel = { node: id }; update();
}
function remove() {
  if (!sel) return;
  if (sel.wire !== undefined) circuit.wires.splice(sel.wire, 1);
  else { circuit.nodes = circuit.nodes.filter(n => n.id !== sel.node); circuit.wires = circuit.wires.filter(w => w.from !== sel.node && w.to !== sel.node); delete values[sel.node]; }
  sel = null; from = null; update();
}
function act(t) {
  const d = t.dataset;
  if (d.out) { from = from === +d.out ? null : +d.out; }
  else if (d.in) {
    const id = +d.in, pin = +d.pin;
    circuit.wires = circuit.wires.filter(w => !(w.to === id && w.pin === pin));
    if (from && from !== id) circuit.wires.push({ from, to: id, pin });
    from = null;
  } else if (d.wire !== undefined) sel = { wire: +d.wire };
  else return false;
  update(); return true;
}
q("#board").addEventListener("pointerdown", e => {
  if (act(e.target)) return;
  const g = e.target.closest("[data-node]");
  if (!g) { sel = null; from = null; return draw(); }
  const n = node(+g.dataset.node), p = point(e);
  sel = { node: n.id }; drag = { n, dx: p.x - n.x, dy: p.y - n.y, moved: false, x: e.clientX, y: e.clientY };
  draw();
});
document.addEventListener("pointermove", e => {
  if (!drag || (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5)) return;
  const p = point(e); drag.moved = true;
  drag.n.x = Math.round(Math.min(NS_W - 72, Math.max(0, p.x - drag.dx))); drag.n.y = Math.round(Math.min(NS_H - 52, Math.max(0, p.y - drag.dy)));
  draw();
});
document.addEventListener("pointerup", () => { if (drag && !drag.moved && drag.n.type === "IN") drag.n.on = !drag.n.on; if (drag) { drag = null; update(); } });
document.addEventListener("pointercancel", () => drag = null);
q("#board").addEventListener("keydown", e => {
  if (e.key === "Delete" || e.key === "Backspace") return remove();
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  if (act(e.target)) return;
  const g = e.target.closest("[data-node]");
  if (g) { const n = node(+g.dataset.node); sel = { node: n.id }; if (n.type === "IN") n.on = !n.on; update(); }
});
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.add) add(b.dataset.add);
  else if (b.dataset.do === "delete") remove();
  else if (b.dataset.do === "clear") { circuit = { nodes: [], wires: [] }; values = {}; sel = from = null; update(); }
});
q("#example").addEventListener("change", e => { if (!e.target.value) return; circuit = copy(LG_EXAMPLES[e.target.value]); values = {}; sel = from = null; e.target.value = ""; update(); });
q("#parts").innerHTML = Object.entries(LG_TYPES).map(([k, t]) => `<button type="button" data-add="${k}">+ ${t.name}</button>`).join("");
q("#example").innerHTML = "<option value=''>Load an example…</option>" + Object.keys(LG_EXAMPLES).map(n => `<option>${n}</option>`).join("");
q("#board").setAttribute("viewBox", `0 0 ${NS_W} ${NS_H}`);
draw();
