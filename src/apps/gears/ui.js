const q = s => document.querySelector(s), COLORS = ["#12a9c4", "#f2b134", "#3ddc97"], TAU = Math.PI * 2;
const PRESETS = { "Single reduction": [[15, 45]], "Two stage reducer": [[15, 45], [18, 54]], "Speed increaser": [[60, 20], [48, 16]], "Three stage gearbox": [[14, 42], [16, 48], [18, 36]] };
let stages = [[15, 45], [18, 54]], theta = 0, running = true, last = 0, result;
const value = id => +q("#" + id).value;
const fmt = x => Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 1 ? x.toFixed(2) : x.toFixed(3);

function outline(z, r) {
  const points = [], tooth = TAU / z, h = 5;
  for (let k = 0; k < z; k++) for (const [at, rad] of [[-.32, r - h], [-.16, r + h], [.16, r + h], [.32, r - h]]) { const a = (k + at) * tooth; points.push((rad * Math.cos(a)).toFixed(1) + " " + (rad * Math.sin(a)).toFixed(1)); }
  return "M" + points.join("L") + "Z";
}
function build() {
  /* one module for all gears, so meshing pitches match */
  const m = 3.2, R = z => z * m / 2;
  let x = 0, gears = "", left = 0, right = 0, top = 0;
  stages.forEach(([z1, z2], i) => {
    const x1 = x, x2 = x + R(z1) + R(z2);
    [[x1, z1, "a"], [x2, z2, "b"]].forEach(([cx, z, side]) => {
      gears += `<g transform="translate(${cx} 0)"><g id="g${i}${side}"><path d="${outline(z, R(z))}" style="stroke:${COLORS[i]};fill:${COLORS[i]}22"/><path class="spoke" d="M0 0H${R(z) - 9}M0 0L${-(R(z) - 9) / 2} ${(R(z) - 9) * .87}M0 0L${-(R(z) - 9) / 2} ${-(R(z) - 9) * .87}"/></g><circle r="5"/></g><text x="${cx}" y="${R(z) + 24 + (side === "a" && i ? 18 : 0)}" style="fill:${COLORS[i]}">${z} T</text>`;
      left = Math.min(left, cx - R(z)); right = Math.max(right, cx + R(z)); top = Math.max(top, R(z));
    });
    x = x2;
  });
  q("#view").setAttribute("viewBox", `${left - 20} ${-top - 20} ${right - left + 40} ${2 * top + 70}`);
  q("#view").innerHTML = gears;
}
function compute() {
  result = gearTrain(stages, value("rpm"), value("torque"), value("eta"));
  ["rpm", "torque", "eta"].forEach(k => q(`#${k}-v`).textContent = value(k));
  const same = result.rpm >= 0;
  q("#readings").innerHTML = [["Total ratio", fmt(result.ratio) + " : 1"], ["Output speed", fmt(Math.abs(result.rpm)) + " rpm"], ["Output direction", same ? "Same as input" : "Opposite to input"], ["Output torque", fmt(result.torque) + " N·m"], ["Input power", fmt(result.powerIn / 1000) + " kW"], ["Output power", fmt(result.powerOut / 1000) + " kW"]].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
}
function fields() {
  q("#stages").innerHTML = stages.map(([a, b], i) => `<fieldset><legend style="color:${COLORS[i]}">Stage ${i + 1}</legend><label>Driver teeth<input type="number" data-s="${i}" data-g="0" min="8" max="80" value="${a}"></label><label>Driven teeth<input type="number" data-s="${i}" data-g="1" min="8" max="80" value="${b}"></label></fieldset>`).join("");
  q("[data-do=add]").disabled = stages.length >= 3; q("[data-do=remove]").disabled = stages.length <= 1;
}
function turn() {
  /* slowed down so that the motion stays visible; the speed ratios are exact */
  let a = theta;
  stages.forEach(([z1, z2], i) => {
    const b = gearPhase(a, z1, z2);
    q(`#g${i}a`).setAttribute("transform", `rotate(${a * 180 / Math.PI})`);
    q(`#g${i}b`).setAttribute("transform", `rotate(${b * 180 / Math.PI})`);
    a = b;
  });
}
function frame(t) {
  const dt = Math.min(.1, (t - last) / 1000 || 0); last = t;
  if (running) theta += dt * value("rpm") / 1500 * 1.6;
  turn(); requestAnimationFrame(frame);
}
function all() { fields(); build(); compute(); }
document.addEventListener("input", e => { if (e.target.type === "range") compute(); });
document.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "preset" && t.value) { stages = PRESETS[t.value].map(s => s.slice()); t.value = ""; all(); }
  else if (t.dataset.s !== undefined) { stages[+t.dataset.s][+t.dataset.g] = Math.min(80, Math.max(8, Math.round(+t.value || 8))); all(); }
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-do]"); if (!b) return;
  if (b.dataset.do === "add") stages.push([16, 32]);
  else if (b.dataset.do === "remove") stages.pop();
  else { running = !running; b.textContent = running ? "⏸ Pause" : "▶ Run"; return; }
  all();
});
q("#preset").innerHTML = "<option value=''>Load a preset…</option>" + Object.keys(PRESETS).map(n => `<option>${n}</option>`).join("");
all(); requestAnimationFrame(frame);
