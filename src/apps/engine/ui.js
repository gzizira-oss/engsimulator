const q = s => document.querySelector(s);
let angle = 30, running = true, last = 0;
const cr = () => +q("#cr").value;
function canvas(el) { const c = el.getContext("2d"); c.clearRect(0, 0, el.width, el.height); c.lineJoin = c.lineCap = "round"; return c; }
const line = (c, pts, color, w) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); };
const disc = (c, x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

function engineView(s) {
  const c = canvas(q("#engine")), a = angle * Math.PI / 180;
  const R = 62, top = 96, clear = 2 * R / (cr() - 1) + 8, crown = top + clear + 2 * R * engTravel(angle), pin = crown + 34, cy = top + clear + 34 + R * (1 + 3.5);
  const hot = s.stroke === 2 ? Math.max(0, 1 - (s.angle - 360) / 130) : 0;
  c.fillStyle = s.stroke === 0 ? "#12a9c433" : s.stroke === 1 ? "#8d9ac455" : s.stroke === 2 ? `rgba(255,${120 + 100 * hot},40,${.35 + .55 * hot})` : "#6b4f4f88";
  c.fillRect(102, top, 156, crown - top);
  line(c, [[98, top + 2 * R + clear + 60], [98, top], [262, top], [262, top + 2 * R + clear + 60]], "#8d9ac4", 7);
  /* valves */
  [[135, s.intake, "#12a9c4"], [225, s.exhaust, "#ff5d73"]].forEach(([x, open, color]) => { const y = top + (open ? 18 : 0); line(c, [[x, top - 50 + (open ? 18 : 0)], [x, y]], color, 6); line(c, [[x - 24, y], [x + 24, y]], color, 8); });
  line(c, [[180, top - 40], [180, top + 4]], "#dbe7ff", 8);
  if (s.spark) for (let k = 0; k < 7; k++) { const t = k / 6 * Math.PI; line(c, [[180, top + 10], [180 + 24 * Math.cos(t), top + 10 + 24 * Math.sin(t)]], "#f2b134", 3); }
  c.fillStyle = "#c3cdf0"; c.fillRect(104, crown, 152, 52);
  line(c, [[104, crown + 12], [256, crown + 12]], "#44508a", 3);
  const px = 180 + R * Math.sin(a), py = cy - R * Math.cos(a);
  disc(c, 180, cy, R + 12, "#1b2347");
  line(c, [[180, pin], [px, py]], "#dbe7ff", 14); line(c, [[180, cy], [px, py]], "#f2b134", 16);
  disc(c, 180, pin, 8, "#44508a"); disc(c, px, py, 10, "#070a18"); disc(c, 180, cy, 12, "#070a18");
  c.fillStyle = "#12a9c4"; c.font = "13px system-ui"; c.textAlign = "center"; c.fillText("intake", 135, 30); c.fillStyle = "#ff5d73"; c.fillText("exhaust", 225, 30);
}
function chart(s) {
  const c = canvas(q("#pv")), W = 360, H = 240, k = cr(), peak = 3.5 * k ** 1.4;
  const at = (v, p) => [40 + (v - 1) / (k - 1) * (W - 55), H - 28 - p / peak * (H - 45)];
  line(c, [[40, 12], [40, H - 28], [W - 8, H - 28]], "#8d9ac4", 2);
  [["#8d9ac4", 180, 360], ["#f2b134", 360, 540], ["#ff5d73", 540, 719], ["#12a9c4", 0, 180]].forEach(([color, from, to]) => {
    const pts = []; for (let d = from; d <= to; d += 2) { const st = engState(Math.min(d, from + 179.99), k); pts.push(at(st.volume, st.pressure)); } line(c, pts, color, 2.5);
  });
  line(c, [at(1, k ** 1.4), at(1, peak)], "#f2b134", 2.5); line(c, [at(k, 3.5), at(k, 1.1)], "#ff5d73", 2.5);
  disc(c, ...at(s.volume, s.pressure), 6, "#fff");
  c.fillStyle = "#8d9ac4"; c.font = "12px system-ui"; c.textAlign = "left"; c.fillText("Pressure", 46, 20); c.textAlign = "right"; c.fillText("Volume", W - 10, H - 10);
}
function render() {
  const s = engState(angle, cr());
  engineView(s); chart(s);
  q("#stroke").textContent = s.name;
  q("#angle").value = Math.round(s.angle);
  q("#readings").innerHTML = [["Crank angle", `${Math.round(s.angle)}°`], ["Cylinder pressure", `${s.pressure.toFixed(1)} bar`], ["Intake valve", s.intake ? "open" : "closed"], ["Exhaust valve", s.exhaust ? "open" : "closed"], ["Ideal efficiency", `${(engEfficiency(cr()) * 100).toFixed(1)} %`]].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
  q("#cr-v").textContent = cr(); q("#speed-v").textContent = q("#speed").value;
}
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (running) { angle = (angle + dt * +q("#speed").value) % 720; render(); }
  requestAnimationFrame(frame);
}
const pause = on => { running = !on; q("#run").textContent = running ? "⏸ Pause" : "▶ Run"; };
q("#run").addEventListener("click", () => pause(running));
q("#angle").addEventListener("input", e => { pause(true); angle = +e.target.value; render(); });
["cr", "speed"].forEach(id => q("#" + id).addEventListener("input", render));
render(); requestAnimationFrame(frame);
