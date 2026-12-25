const q = s => document.querySelector(s), COLORS = ["#f2b134", "#12a9c4", "#3ddc97"];
let t0 = 0, running = true, last = 0;
const signals = [{ wave: "sine", f: 100, a: 3, phase: 0, offset: 0 }, { wave: "square", f: 200, a: 2, phase: 0, offset: 0 }];
const FIELDS = [["f", "Frequency", "Hz", 10, 1000, 5], ["a", "Amplitude (peak)", "V", 0, 8, .5], ["phase", "Phase", "°", 0, 360, 5], ["offset", "Offset", "V", -5, 5, .5]];
const div = id => +q("#" + id).value;
function controls() {
  q("#channels").innerHTML = signals.map((s, i) => `<fieldset><legend style="color:${COLORS[i]}">Channel ${i + 1}</legend><label>Wave<select data-ch="${i}" data-k="wave">${Object.entries(SC_WAVES).map(([k, n]) => `<option value="${k}" ${k === s.wave ? "selected" : ""}>${n}</option>`).join("")}</select></label>${FIELDS.map(([k, n, u, min, max, step]) => `<label>${n}: <b id="v-${k}${i}">${s[k]}</b> ${u}<input type="range" data-ch="${i}" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}"></label>`).join("")}</fieldset>`).join("");
}
function draw() {
  const el = q("#screen"), c = el.getContext("2d"), W = el.width, H = el.height, mode = q("#mode").value;
  c.fillStyle = "#030712"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#1d2a52"; c.lineWidth = 1;
  for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(i * W / 10, 0); c.lineTo(i * W / 10, H); c.stroke(); }
  for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(0, i * H / 8); c.lineTo(W, i * H / 8); c.stroke(); }
  const Y = v => H / 2 - v / div("vdiv") * H / 8, span = div("tdiv") / 1000 * 10;
  const trace = (color, point, n) => { c.strokeStyle = color; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= n; i++) { const p = point(i / n); i ? c.lineTo(...p) : c.moveTo(...p); } c.stroke(); };
  if (mode === "xy") {
    const period = 1 / Math.min(...signals.map(s => s.f));
    trace(COLORS[2], u => [W / 2 + scValue(signals[0], t0 + u * period * 8) / div("vdiv") * H / 8, Y(scValue(signals[1], t0 + u * period * 8))], 4000);
  } else if (mode === "sum") trace(COLORS[2], u => [u * W, Y(scValue(signals[0], t0 + u * span) + scValue(signals[1], t0 + u * span))], 1200);
  else signals.forEach((s, i) => { if (s.wave !== "off") trace(COLORS[i], u => [u * W, Y(scValue(s, t0 + u * span))], 1200); });
  q("#readings").innerHTML = signals.map((s, i) => { const m = scMeasure(s); return `<h3 style="color:${COLORS[i]}">Channel ${i + 1}</h3><dl><dt>Peak to peak</dt><dd>${m.vpp.toFixed(1)} V</dd><dt>RMS</dt><dd>${m.rms.toFixed(2)} V</dd><dt>Mean</dt><dd>${m.mean.toFixed(1)} V</dd><dt>Period</dt><dd>${(m.period * 1000).toFixed(2)} ms</dd></dl>`; }).join("");
}
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (running) { t0 += dt * div("tdiv") / 1000; draw(); }
  requestAnimationFrame(frame);
}
document.addEventListener("input", e => {
  const d = e.target.dataset; if (d.ch === undefined) return draw();
  signals[d.ch][d.k] = d.k === "wave" ? e.target.value : +e.target.value;
  if (d.k !== "wave") q(`#v-${d.k}${d.ch}`).textContent = e.target.value;
  draw();
});
q("#run").addEventListener("click", e => { running = !running; e.target.textContent = running ? "⏸ Hold" : "▶ Run"; });
controls(); draw(); requestAnimationFrame(frame);
