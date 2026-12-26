const q = s => document.querySelector(s), el = q("#chart"), g = el.getContext("2d");
let ghost = null, last = null;
const val = id => +q("#" + id).value;
const read = () => ({ plant: q("#plant").value, kp: val("kp"), ti: val("ti"), td: val("td"), sp: val("sp"), disturbance: val("dist"), noise: val("noise"), windup: q("#windup").checked });
function line(t, v, T, y0, h, colour, dash = []) {
  g.strokeStyle = colour; g.lineWidth = 2; g.setLineDash(dash); g.beginPath();
  v.forEach((x, i) => { const px = 50 + t[i] / T * 730, py = y0 + h - Math.max(-5, Math.min(125, x)) / 125 * h; i ? g.lineTo(px, py) : g.moveTo(px, py); });
  g.stroke(); g.setLineDash([]);
}
function axes(y0, h, T, title) {
  g.strokeStyle = "#26315e"; g.fillStyle = "#8d9ac4"; g.lineWidth = 1; g.font = "12px system-ui"; g.textAlign = "right";
  for (let v = 0; v <= 125; v += 25) { const y = y0 + h - v / 125 * h; g.beginPath(); g.moveTo(50, y); g.lineTo(780, y); g.stroke(); g.fillText(v + " %", 45, y + 4); }
  g.textAlign = "center"; for (let i = 0; i <= 10; i++) g.fillText(Math.round(T * i / 10) + " s", 50 + i * 73, y0 + h + 16);
  g.textAlign = "left"; g.fillStyle = "#dbe7ff"; g.fillText(title, 56, y0 - 6);
}
function draw() {
  const o = read(), r = last = pidRun(o), T = PID_PLANTS[o.plant].time;
  g.clearRect(0, 0, 800, 470);
  axes(22, 260, T, "Process value (blue) and setpoint (dashed)"); axes(330, 110, T, "Controller output");
  line([0, T], [o.sp, o.sp], T, 22, 260, "#dbe7ff", [7, 5]);
  if (ghost && ghost.plant === o.plant) line(ghost.t, ghost.pv, T, 22, 260, "#6b7398", [3, 3]);
  line(r.t, r.pv, T, 22, 260, "#22c7ff"); line(r.t, r.u, T, 330, 110, "#f2b134");
  if (o.disturbance) { g.strokeStyle = "#ff5d73"; g.beginPath(); g.moveTo(415, 22); g.lineTo(415, 440); g.stroke(); g.fillStyle = "#ff5d73"; g.fillText("disturbance", 420, 36); }
  ["kp", "ti", "td", "sp", "dist", "noise"].forEach(id => q(`#${id}-v`).textContent = q("#" + id).value);
  q("#readings").innerHTML = [["Overshoot", r.overshoot.toFixed(1) + " %"], ["Settling time (2 %)", r.settling === null ? "not settled" : r.settling.toFixed(1) + " s"], ["Remaining error", (Math.abs(r.error) < .05 ? 0 : r.error).toFixed(1) + " %"], ["Total error (IAE)", r.iae.toFixed(0)]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
  const zn = !PID_PLANTS[o.plant].T; document.querySelectorAll("[data-zn]").forEach(b => b.disabled = zn);
}
document.querySelectorAll("input,select").forEach(i => i.addEventListener("input", draw));
document.querySelectorAll("[data-zn]").forEach(b => b.addEventListener("click", () => {
  const z = pidZieglerNichols(q("#plant").value, b.dataset.zn); if (!z) return;
  for (const k of ["kp", "ti", "td"]) q("#" + k).value = Math.round(z[k] * 10) / 10;
  draw();
}));
q("#keep").addEventListener("click", () => { ghost = { plant: q("#plant").value, t: last.t, pv: last.pv }; draw(); });
q("#clear").addEventListener("click", () => { ghost = null; draw(); });
draw();
