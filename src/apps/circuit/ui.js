const q = s => document.querySelector(s), KEY = "engsimulator-circuit", COLS = 8, ROWS = 5, STEP = 100;
const copy = x => JSON.parse(JSON.stringify(x));
let parts = copy(DC_EXAMPLES["Lamp and switch"]), tool = "select", sel = -1, result = [], phase = [], last = 0;
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(saved) && saved.every(p => DC_PARTS[p.type] && p.a && p.b)) parts = saved; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(parts)); } catch (e) {} };
const xy = k => k.split(",").map(n => +n * STEP + 50);
const num = x => Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 1 ? x.toFixed(2) : x.toFixed(3);

function symbol(p, i, len) {
  const m = len / 2, lead = half => `<path d="M0 0H${m - half}M${m + half} 0H${len}"/>`;
  if (p.type === "wire") return `<path d="M0 0H${len}"/>`;
  if (p.type === "resistor") return lead(24) + `<rect x="${m - 24}" y="-10" width="48" height="20"/>`;
  if (p.type === "battery") return lead(7) + `<path d="M${m - 7} -10v20M${m + 7} -22v44"/>`;
  if (p.type === "switch") return lead(20) + `<circle cx="${m - 20}" cy="0" r="3"/><circle cx="${m + 20}" cy="0" r="3"/><path d="M${m - 20} 0L${p.closed ? m + 20 : m + 15} ${p.closed ? 0 : -20}"/>`;
  const glow = Math.min(1, Math.sqrt((result[i] || { p: 0 }).p / 3));
  return lead(18) + `<circle cx="${m}" cy="0" r="30" class="glow" style="opacity:${glow * .55}"/><circle cx="${m}" cy="0" r="18" class="bulb" style="fill-opacity:${glow}"/><path d="M${m - 13} -13l26 26M${m + 13} -13l-26 26"/>`;
}
function draw() {
  let out = "";
  for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
    const k = x + "," + y, [px, py] = xy(k);
    if (x < COLS - 1) out += `<line class="slot" data-a="${k}" data-b="${x + 1},${y}" x1="${px + 14}" y1="${py}" x2="${px + STEP - 14}" y2="${py}"/>`;
    if (y < ROWS - 1) out += `<line class="slot" data-a="${k}" data-b="${x},${y + 1}" x1="${px}" y1="${py + 14}" x2="${px}" y2="${py + STEP - 14}"/>`;
    out += `<circle class="node" cx="${px}" cy="${py}" r="4"/>`;
  }
  parts.forEach((p, i) => {
    const [x1, y1] = xy(p.a), [x2, y2] = xy(p.b), angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, r = result[i] || { i: 0 };
    const value = DC_PARTS[p.type].unit ? `${p.val} ${DC_PARTS[p.type].unit}` : "";
    const vertical = x1 === x2;
    out += `<g class="part ${i === sel ? "sel" : ""}" data-i="${i}" tabindex="0" role="button" aria-label="${DC_PARTS[p.type].name} ${value}"><g transform="translate(${x1} ${y1}) rotate(${angle})"><rect class="hit" x="12" y="-24" width="${STEP - 24}" height="48"/>${symbol(p, i, STEP)}${r.i ? `<path class="flow" d="M0 0H${STEP}" style="stroke-dashoffset:${-(phase[i] || 0)}"/>` : ""}</g><text x="${(x1 + x2) / 2 + (vertical ? 28 : 0)}" y="${(y1 + y2) / 2 + (vertical ? 4 : 36)}" style="text-anchor:${vertical ? "start" : "middle"}">${value}</text>${p.type === "battery" ? `<text class="plus" x="${x2 + (vertical ? -18 : -12)}" y="${y2 + (vertical ? (y1 > y2 ? 30 : -24) : -14)}">+</text>` : ""}</g>`;
  });
  q("#board").innerHTML = out;
}
function meter() {
  const p = parts[sel], r = result[sel];
  const short = parts.some((x, i) => x.type === "battery" && Math.abs((result[i] || { i: 0 }).i) > 20);
  q("#warn").textContent = short ? "Short circuit: the battery current is very high. Put a load in the loop." : "";
  if (!p) { q("#meter").innerHTML = "<p class='hint'>Choose Select, then click a part to measure it.</p>"; return; }
  if (q("#meter").dataset.for !== String(sel)) {
    q("#meter").dataset.for = sel;
    q("#meter").innerHTML = `<h3>${DC_PARTS[p.type].name}</h3>${DC_PARTS[p.type].unit ? `<label>Value (${DC_PARTS[p.type].unit})<input id="val" type="number" min="0.1" step="any" value="${p.val}"></label>` : ""}${p.type === "switch" ? "<button type='button' data-do='toggle'>Open / close</button>" : ""}${p.type === "battery" ? "<button type='button' data-do='flip'>Reverse polarity</button>" : ""}<dl id="readings"></dl><button type="button" data-do="remove">Remove part</button>`;
  }
  q("#readings").innerHTML = `<dt>Voltage</dt><dd>${num(r.v)} V</dd><dt>Current</dt><dd>${num(Math.abs(r.i))} A</dd><dt>Power</dt><dd>${num(r.p)} W</dd>`;
}
function update() { result = dcSolve(parts); save(); draw(); meter(); }
function select(i) { sel = i; q("#meter").dataset.for = ""; }
function frame(t) {
  const dt = Math.min(.1, (t - last) / 1000 || 0); last = t;
  q("#board").querySelectorAll(".part").forEach(g => {
    const i = +g.dataset.i, f = g.querySelector(".flow"); if (!f) return;
    const a = result[i].i; phase[i] = ((phase[i] || 0) + Math.sign(a) * Math.min(160, 30 + 60 * Math.sqrt(Math.abs(a))) * dt) % 1600;
    f.style.strokeDashoffset = -phase[i];
  });
  requestAnimationFrame(frame);
}
function activate(target) {
  const part = target.closest(".part"), slot = target.closest(".slot");
  if (part) {
    const i = +part.dataset.i;
    if (tool === "erase") { parts.splice(i, 1); phase = []; select(-1); }
    else if (tool === "select") { if (i === sel && parts[i].type === "switch") parts[i].closed = !parts[i].closed; select(i); }
    else { parts[i] = Object.assign(dcPart(tool, 0, 0, 0, 0), { a: parts[i].a, b: parts[i].b }); select(i); }
  } else if (slot && DC_PARTS[tool]) {
    const d = slot.dataset;
    /* vertical batteries start with the plus end on top */
    const flip = tool === "battery" && d.a.split(",")[0] === d.b.split(",")[0];
    parts.push(Object.assign(dcPart(tool, 0, 0, 0, 0), { a: flip ? d.b : d.a, b: flip ? d.a : d.b })); select(parts.length - 1);
  } else return;
  update();
}
q("#tools").innerHTML = [["select", "Select"], ...Object.entries(DC_PARTS).map(([k, v]) => [k, v.name]), ["erase", "Erase"]].map(([k, n]) => `<button type="button" data-tool="${k}" aria-pressed="${k === tool}">${n}</button>`).join("");
q("#example").innerHTML = "<option value=''>Load an example…</option>" + Object.keys(DC_EXAMPLES).map(n => `<option>${n}</option>`).join("");
q("#board").setAttribute("viewBox", `0 0 ${COLS * STEP} ${ROWS * STEP}`);
q("#board").addEventListener("click", e => activate(e.target));
q("#board").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(e.target); } });
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.tool) { tool = b.dataset.tool; document.querySelectorAll("[data-tool]").forEach(x => x.setAttribute("aria-pressed", x === b)); return; }
  const p = parts[sel];
  if (b.dataset.do === "clear") { parts = []; select(-1); }
  else if (b.dataset.do === "toggle") p.closed = !p.closed;
  else if (b.dataset.do === "flip") [p.a, p.b] = [p.b, p.a];
  else if (b.dataset.do === "remove") { parts.splice(sel, 1); phase = []; select(-1); }
  else return;
  update();
});
document.addEventListener("change", e => {
  if (e.target.id === "example" && e.target.value) { parts = copy(DC_EXAMPLES[e.target.value]); phase = []; select(-1); e.target.value = ""; update(); }
  else if (e.target.id === "val") { const v = +e.target.value; if (v > 0) { parts[sel].val = v; update(); } }
});
update(); requestAnimationFrame(frame);
