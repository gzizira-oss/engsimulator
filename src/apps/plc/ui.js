const q = s => document.querySelector(s), KEY = "engsimulator-plc";
const copy = x => JSON.parse(JSON.stringify(x));
let rungs = copy(PLC_EXAMPLES["Motor start / stop"]), state = plcState(), inputs = {}, running = true, sel = null, last = 0, angle = 0, drawn = "";
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved && saved.every(r => r.out && r.branches)) rungs = saved; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(rungs)); } catch (e) {} };
const options = (list, v) => list.map(a => `<option ${a === v ? "selected" : ""}>${a}</option>`).join("");

function ladder() {
  const cell = 96, cols = Math.max(3, ...rungs.map(r => Math.max(...r.branches.map(b => b.length)))), width = 40 + cols * cell + 180;
  let y = 10, out = "";
  rungs.forEach((r, i) => {
    const p = state.power[i] || { on: false, branches: [] }, h = r.branches.length * 62 + 28, y0 = y + 46, endX = 20 + cols * cell;
    const wire = (x1, y1, x2, y2, on) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${on ? "live" : ""}"/>`;
    out += `<text x="24" y="${y + 9}" class="num">Rung ${i + 1}</text>`;
    r.branches.forEach((b, k) => {
      const by = y0 + k * 62; let x = 20, live = true;
      b.forEach((c, j) => {
        const closed = c.nc ? !state.bit[c.a] : !!state.bit[c.a], after = !!(p.branches[k] || [])[j];
        const chosen = sel && sel.r === i && sel.b === k && sel.c === j;
        out += wire(x, by, x + 34, by, live) + wire(x + 62, by, x + cell, by, after)
          + `<g class="el ${chosen ? "sel" : ""} ${closed ? "closed" : ""}" data-r="${i}" data-b="${k}" data-c="${j}" tabindex="0" role="button" aria-label="${c.nc ? "Normally closed" : "Normally open"} contact ${c.a}"><rect x="${x + 16}" y="${by - 30}" width="64" height="52"/><path d="M${x + 34} ${by - 13}v26M${x + 62} ${by - 13}v26${c.nc ? `M${x + 30} ${by + 13}l36-26` : ""}"/><text x="${x + 48}" y="${by - 18}">${c.a}</text></g>`;
        x += cell; live = after;
      });
      out += wire(x, by, endX, by, live);
      if (k) out += wire(20, y0, 20, by, true) + wire(endX, y0, endX, by, !!(p.branches[k] || [])[b.length - 1]);
    });
    const o = r.out, ox = endX + 60, chosen = sel && sel.r === i && sel.out;
    const info = o.t === "TON" ? `${(state.acc[o.a] || 0).toFixed(1)} / ${o.preset} s` : o.t === "CTU" ? `${state.acc[o.a] || 0} / ${o.preset}` : "";
    out += wire(endX, y0, ox, y0, p.on) + wire(ox + 80, y0, width - 20, y0, false)
      + `<g class="el out ${chosen ? "sel" : ""} ${p.on ? "closed" : ""}" data-r="${i}" data-o="1" tabindex="0" role="button" aria-label="${PLC_KINDS[o.t]} ${o.a}"><rect x="${ox}" y="${y0 - 28}" width="80" height="54"/><text x="${ox + 40}" y="${y0 - 10}">${o.t}</text><text x="${ox + 40}" y="${y0 + 8}">${o.a}</text><text x="${ox + 40}" y="${y0 + 22}" class="small">${info}</text></g>`;
    y += h;
  });
  const rails = `<line x1="20" y1="10" x2="20" y2="${y}" class="rail"/><line x1="${width - 20}" y1="10" x2="${width - 20}" y2="${y}" class="rail"/>`;
  q("#ladder").setAttribute("viewBox", `0 0 ${width} ${y + 10}`); q("#ladder").style.minWidth = Math.min(width, 560) + "px";
  /* redraw only on change, so clicks and keyboard focus are not lost */
  if (rails + out !== drawn) q("#ladder").innerHTML = drawn = rails + out;
}
function panel() {
  if (!sel || !rungs[sel.r] || (!sel.out && !(rungs[sel.r].branches[sel.b] || [])[sel.c])) { sel = null; q("#editor").innerHTML = "<p class='hint'>Click a contact or an output to edit it.</p>"; return; }
  const r = rungs[sel.r];
  if (sel.out) {
    const o = r.out;
    q("#editor").innerHTML = `<h3>Output of rung ${sel.r + 1}</h3><label>Type<select id="kind">${Object.entries(PLC_KINDS).map(([k, n]) => `<option value="${k}" ${k === o.t ? "selected" : ""}>${n}</option>`).join("")}</select></label><label>Address<select id="addr">${options(plcTargets(o.t), o.a)}</select></label>${o.t === "TON" || o.t === "CTU" ? `<label>Preset ${o.t === "TON" ? "(seconds)" : "(counts)"}<input id="preset" type="number" min="${o.t === "TON" ? .1 : 1}" step="${o.t === "TON" ? .5 : 1}" value="${o.preset}"></label>` : ""}`;
  } else {
    const c = r.branches[sel.b][sel.c];
    q("#editor").innerHTML = `<h3>Contact</h3><label>Type<select id="nc"><option value="0">Normally open</option><option value="1" ${c.nc ? "selected" : ""}>Normally closed</option></select></label><label>Address<select id="addr">${options(PLC_CONTACTS, c.a)}</select></label><button type="button" data-do="delc">Delete contact</button>`;
  }
}
const current = () => sel ? sel.r : rungs.length - 1;
const actions = {
  addc() { const r = rungs[current()], k = sel && !sel.out ? sel.b : 0; if (r.branches[k].length < 6) { r.branches[k].push(plcNo("I0.0")); sel = { r: current(), b: k, c: r.branches[k].length - 1 }; } },
  addb() { const i = current(), r = rungs[i]; if (r.branches.length < 4) { r.branches.push([plcNo("I0.1")]); sel = { r: i, b: r.branches.length - 1, c: 0 }; } },
  addr() { rungs.push(plcRung([[plcNo("I0.0")]], "OUT", "Q0.0")); sel = { r: rungs.length - 1, out: true }; },
  delr() { if (rungs.length > 1) { rungs.splice(current(), 1); sel = null; state = plcState(); } },
  delc() { const r = rungs[sel.r]; r.branches[sel.b].splice(sel.c, 1); if (!r.branches[sel.b].length && r.branches.length > 1) r.branches.splice(sel.b, 1); sel = null; },
  run() { running = !running; q("[data-do=run]").textContent = running ? "⏸ Pause" : "▶ Run"; },
  reset() { state = plcState(); inputs = {}; document.querySelectorAll("[data-hold]").forEach(c => c.checked = false); }
};
function devices(dt) {
  PLC_INPUTS.forEach(a => q(`[data-push="${a}"]`).classList.toggle("on", !!inputs[a]));
  PLC_OUTPUTS.forEach(a => q(`[data-lamp="${a}"]`).classList.toggle("on", !!state.bit[a]));
  if (state.bit["Q0.0"] && running) angle = (angle + dt * 360) % 360;
  q("#fan").setAttribute("transform", `rotate(${angle} 30 30)`);
}
function frame(t) {
  const dt = Math.min(.1, (t - last) / 1000 || 0); last = t;
  if (running) plcScan(rungs, state, inputs, dt);
  ladder(); devices(dt); requestAnimationFrame(frame);
}
q("#inputs").innerHTML = PLC_INPUTS.map(a => `<div class="io"><button type="button" data-push="${a}">${a}</button><label><input type="checkbox" data-hold="${a}"> keep on</label></div>`).join("");
q("#outputs").innerHTML = PLC_OUTPUTS.map(a => `<div class="lamp" data-lamp="${a}"><i></i>${a}</div>`).join("");
q("#example").innerHTML = "<option value=''>Load an example…</option>" + Object.keys(PLC_EXAMPLES).map(n => `<option>${n}</option>`).join("");

const held = a => q(`[data-hold="${a}"]`).checked;
const press = (e, down) => { const b = e.target.closest && e.target.closest("[data-push]"); if (b) inputs[b.dataset.push] = down || held(b.dataset.push); };
document.addEventListener("pointerdown", e => press(e, true));
["pointerup", "pointercancel"].forEach(ev => document.addEventListener(ev, () => PLC_INPUTS.forEach(a => inputs[a] = held(a))));
document.addEventListener("keydown", e => { if (e.key !== " " && e.key !== "Enter") return; if (e.target.closest("[data-push]")) { e.preventDefault(); press(e, true); } else if (e.target.closest(".el")) { e.preventDefault(); pick(e.target.closest(".el")); } });
document.addEventListener("keyup", e => press(e, false));
function pick(el) { const d = el.dataset; sel = d.o ? { r: +d.r, out: true } : { r: +d.r, b: +d.b, c: +d.c }; panel(); }
/* a running timer redraws the ladder, so selection uses pointerdown */
q("#ladder").addEventListener("pointerdown", e => { const el = e.target.closest(".el"); if (el) pick(el); });
document.addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (!b) return; actions[b.dataset.do](); save(); panel(); });
document.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.hold) return void (inputs[t.dataset.hold] = t.checked);
  if (t.id === "example") { if (t.value) { rungs = copy(PLC_EXAMPLES[t.value]); sel = null; actions.reset(); t.value = ""; } }
  else if (sel) {
    const r = rungs[sel.r], o = r.out, c = sel.out ? null : r.branches[sel.b][sel.c];
    if (t.id === "kind") { o.t = t.value; if (!plcTargets(o.t).includes(o.a)) o.a = plcTargets(o.t)[0]; o.preset = o.t === "CTU" ? 5 : 2; state = plcState(); }
    else if (t.id === "addr") { (c || o).a = t.value; if (!c) state = plcState(); }
    else if (t.id === "nc") c.nc = t.value === "1";
    else if (t.id === "preset") o.preset = Math.max(o.t === "TON" ? .1 : 1, o.t === "CTU" ? Math.round(+t.value || 1) : +t.value || 1);
  }
  save(); panel();
});
panel(); requestAnimationFrame(frame);
