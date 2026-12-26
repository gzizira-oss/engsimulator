const q = s => document.querySelector(s), el = q("#bed"), g = el.getContext("2d");
let job = null, at = Infinity, raf = 0;
const S = 6, X = x => 100 + x * S, Y = y => 540 - y * S;
const segments = () => job.moves.flatMap(m => m.points.slice(1).map((p, i) => ({ a: m.points[i], b: p, m })));
function draw() {
  g.clearRect(0, 0, 800, 600);
  g.fillStyle = "#26335c"; g.fillRect(X(0), Y(80), 100 * S, 80 * S);
  g.strokeStyle = "#8d9ac4"; g.fillStyle = "#8d9ac4"; g.font = "13px system-ui"; g.fillText("Stock 100 × 80 mm, zero at the lower left corner", X(0), Y(80) - 8);
  const segs = segments(), width = +q("#tool").value * S, shown = Math.min(segs.length, at);
  g.lineCap = "round";
  for (let i = 0; i < shown; i++) {
    const { a, b, m } = segs[i], deep = Math.min(a.z, b.z) < 0 && !m.rapid;
    if (deep) { g.strokeStyle = `rgb(${20},${170 - Math.min(10, -b.z) * 9},${210})`; g.lineWidth = width; g.beginPath(); g.moveTo(X(a.x), Y(a.y)); g.lineTo(X(b.x) + .01, Y(b.y)); g.stroke(); }
  }
  for (let i = 0; i < shown; i++) {
    const { a, b, m } = segs[i];
    g.strokeStyle = m.rapid ? "#f2b134" : "#dbe7ff"; g.lineWidth = 1; g.setLineDash(m.rapid ? [6, 5] : []); g.beginPath(); g.moveTo(X(a.x), Y(a.y)); g.lineTo(X(b.x), Y(b.y)); g.stroke();
  }
  g.setLineDash([]);
  const tip = shown ? segs[shown - 1].b : { x: 0, y: 0, z: 5 };
  g.strokeStyle = tip.z < 0 ? "#ff5d73" : "#3ddc97"; g.lineWidth = 2; g.beginPath(); g.arc(X(tip.x), Y(tip.y), width / 2, 0, 7); g.stroke();
  q("#pos").textContent = `X ${tip.x.toFixed(1)}  Y ${tip.y.toFixed(1)}  Z ${tip.z.toFixed(1)}`;
}
function check() {
  cancelAnimationFrame(raf); job = cnParse(q("#code").value); at = Infinity;
  const st = q("#status");
  st.textContent = job.error || job.warnings.join(" ") || "Program is correct."; st.className = job.error ? "bad" : job.warnings.length ? "warn" : "good";
  q("#readings").innerHTML = job.error ? "" : [["Moves", job.moves.length], ["Tool path", Math.round(job.length) + " mm"], ["Cutting", Math.round(job.cutting) + " mm"], ["Machining time", (job.minutes * 60).toFixed(1) + " s"]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
  draw();
}
function run() {
  check(); if (job.error) return;
  const total = segments().length, step = Math.max(.2, total / 360); let k = 0;
  const tick = () => { k += step; at = Math.ceil(k); draw(); if (at < total) raf = requestAnimationFrame(tick); };
  tick();
}
q("#code").addEventListener("input", check);
q("#tool").addEventListener("input", () => { q("#tool-v").textContent = q("#tool").value; draw(); });
q("#preset").addEventListener("change", () => { q("#code").value = CN_PRESETS[q("#preset").value]; check(); });
q("#run").addEventListener("click", run);
q("#code").value = CN_PRESETS.square; check();
