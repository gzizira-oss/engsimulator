// Ladder editor and electrical state for the electro-pneumatic builder
let rungs = [], preset = { T1: 2, T2: 2 }, est = newElec(), pressed = {}, einput = {}, fault = null, shown = false, pick = null;
const lad = () => document.querySelector("#ladder");
const usedIn = () => rungs.flatMap(r => r.br.flat().concat(r.tail).map(c => c[0]));
function contactHTML(c, path) {
  const sel = pick && pick.join() === path.join();
  return `<button type="button" class="ct${sel ? " sel" : ""}" data-path="${path.join()}" aria-label="${c[0]} ${c[1] ? "normally closed" : "normally open"}"><b>${c[0]}</b><svg viewBox="0 0 44 20"><path d="M0 10H16M28 10H44M16 2V18M28 2V18${c[1] ? "M11 19L33 1" : ""}"/></svg></button>`;
}
const opt = (list, v) => list.map(x => `<option${x === v ? " selected" : ""}>${x}</option>`).join("");
function ladder() {
  const cur = pick && rungs[pick[0]] && (pick[1] === "t" ? rungs[pick[0]].tail : rungs[pick[0]].br[pick[1]]);
  const c = cur && cur[pick[2]]; if (!c) pick = null;
  const bar = c ? `<span>Contact</span><select id="cdev" aria-label="Contact device">${opt(CONTACTS, c[0])}</select><button type="button" id="cnc">${c[1] ? "Normally closed" : "Normally open"}</button><button type="button" id="cser">+ In series</button><button type="button" id="cpar">+ In parallel</button><button type="button" id="cdel" class="danger">Remove</button>` : "<span class='hint'>Click a contact to change it.</span>";
  lad().innerHTML = `<div class="inputs">${INPUTS.map(k => `<button type="button" class="push${pressed[k] ? " on" : ""}" data-in="${k}">${k === "SW1" ? "Switch " : "Button "}${k}</button>`).join("")}<span class="grow"></span><button type="button" id="efault">${fault ? "Reveal fault" : "Mystery fault"}</button><button type="button" id="addr">+ Rung</button></div>
<div id="ewarn" role="status"></div><div class="ebar">${bar}</div><div class="rails">${rungs.map((r, i) => `<div class="rung" data-r="${i}"><span class="num">${i + 1}</span>
<div class="net">${r.br.length ? `<div class="par">${r.br.map((b, j) => `<div class="ser">${b.map((x, k) => contactHTML(x, [i, j, k])).join("")}<i></i></div>`).join("")}</div>` : ""}<div class="ser">${r.tail.map((x, k) => contactHTML(x, [i, "t", k])).join("")}</div><i></i></div>
<div class="coil"><select class="out" aria-label="Output of rung ${i + 1}">${opt(OUTPUTS, r.out)}</select>${TIMERS.includes(r.out) ? `<input class="pre" type="number" min="0.1" max="60" step="any" value="${preset[r.out]}" aria-label="${r.out} delay in seconds"><small>s</small>` : ""}</div>
<div class="rbtn"><button type="button" class="rc" title="Add series contact">+ ┤├</button><button type="button" class="rb" title="Add parallel branch">+ ∥</button><button type="button" class="rd danger" title="Delete rung">✕</button></div></div>`).join("")}</div>
<p class="hint">Left rail 24 V, right rail 0 V. Sensors A0 / A1 close when cylinder A is retracted / extended. Relays K, on-delay timers T, solenoids Y, lamps H.</p>`;
  const changed = () => { save(); ladder(); };
  lad().querySelectorAll(".ct").forEach(b => b.onclick = () => { const p = b.dataset.path.split(",").map((v, n) => v === "t" ? v : +v); pick = p; ladder(); });
  if (c) {
    const set = (id, fn, ev) => { lad().querySelector(id)[ev || "onclick"] = e => { fn(e); changed(); }; };
    set("#cdev", e => { c[0] = e.target.value; }, "onchange");
    set("#cnc", () => { c[1] = c[1] ? 0 : 1; });
    set("#cser", () => { cur.splice(pick[2] + 1, 0, ["S1", 0]); pick[2]++; });
    set("#cpar", () => { const r = rungs[pick[0]]; if (pick[1] === "t") { if (r.br.length) r.br.push([["S1", 0]]); else { r.br = [[c], [["S1", 0]]]; r.tail.splice(pick[2], 1); } } else r.br.push([["S1", 0]]); pick = [pick[0], r.br.length - 1, 0]; });
    set("#cdel", () => { const r = rungs[pick[0]]; cur.splice(pick[2], 1); r.br = r.br.filter(b => b.length); pick = null; });
  }
  lad().querySelectorAll(".rung").forEach(el => {
    const r = rungs[+el.dataset.r];
    el.querySelector(".out").onchange = e => { r.out = e.target.value; changed(); };
    const pre = el.querySelector(".pre"); if (pre) pre.onchange = () => { const n = parseFloat(pre.value); if (Number.isFinite(n)) preset[r.out] = Math.min(60, Math.max(.1, n)); changed(); };
    el.querySelector(".rc").onclick = () => { r.tail.push(["S1", 0]); pick = [+el.dataset.r, "t", r.tail.length - 1]; changed(); };
    el.querySelector(".rb").onclick = () => { if (!r.br.length) { r.br = [r.tail.length ? r.tail : [["S1", 0]], [["S1", 0]]]; r.tail = []; } else r.br.push([["S1", 0]]); pick = [+el.dataset.r, r.br.length - 1, 0]; changed(); };
    el.querySelector(".rd").onclick = () => { rungs.splice(+el.dataset.r, 1); pick = null; changed(); };
  });
  lad().querySelector("#addr").onclick = () => { rungs.push({ out: "Y1", br: [], tail: [["S1", 0]] }); changed(); };
  lad().querySelector("#efault").onclick = () => {
    if (fault) { shown = true; const w = lad().querySelector("#ewarn"); w.textContent = `Fault was: ${fault} ${SENSORS.includes(fault) ? "sensor never closes" : "solenoid coil is open circuit"}. It has now been repaired.`; const msg = w.textContent; fault = null; ladder(); lad().querySelector("#ewarn").textContent = msg; return; }
    const list = [...new Set(usedIn().filter(d => SENSORS.includes(d)).concat(rungs.map(r => r.out).filter(d => COILS.includes(d))))];
    if (!list.length) return;
    fault = list[Math.floor(Math.random() * list.length)]; shown = false; setRun(true); ladder();
  };
  lad().querySelectorAll("[data-in]").forEach(b => {
    const k = b.dataset.in, set = v => { pressed[k] = v; b.classList.toggle("on", v); };
    if (k === "SW1") b.onclick = () => { if (!running) setRun(true); set(!pressed[k]); };
    else {
      b.onpointerdown = () => { if (!running) setRun(true); set(true); };
      b.onpointerup = b.onpointerleave = b.onpointercancel = () => set(false);
      b.onkeydown = e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!running) setRun(true); set(true); } };
      b.onkeyup = () => set(false);
    }
  });
  live();
}
function live() {
  if (!lad().querySelector(".rails")) return;
  lad().querySelectorAll(".rung").forEach(el => {
    const r = rungs[+el.dataset.r]; if (!r) return;
    el.querySelectorAll(".ct").forEach(b => { const [, j, k] = b.dataset.path.split(","), list = j === "t" ? r.tail : r.br[+j], c = list && list[+k]; const closed = !!c && running && contactClosed(c, est, einput); b.classList.toggle("closed", closed); });
    el.classList.toggle("live", running && !!est.on[r.out]);
  });
  const w = lad().querySelector("#ewarn");
  const both = running && comps.find(c => (c.type === "v52d" || c.type === "v53s") && est.on[c.p.y14] && est.on[c.p.y12]);
  if (both) w.textContent = `Both solenoids ${both.p.y14} and ${both.p.y12} are energized: the valve cannot switch.`;
  else if (fault) w.textContent = "A hidden fault is active. Watch the contacts and cylinders, then click Reveal fault.";
  else if (w.textContent.startsWith("Both") || w.textContent.startsWith("A hidden")) w.textContent = "";
}
