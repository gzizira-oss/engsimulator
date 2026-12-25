const q = s => document.querySelector(s), el = q("#space"), c = el.getContext("2d"), COLORS = ["#12a9c4", "#f2b134", "#3ddc97", "#ff5d73", "#b388ff"];
let bodies = [], aim = null, running = true, last = 0, count = 0;
const at = e => { const r = el.getBoundingClientRect(); return { x: (e.clientX - r.left) * el.width / r.width - el.width / 2, y: (e.clientY - r.top) * el.height / r.height - el.height / 2 }; };
function launch(x, y, vx, vy) { bodies.push({ x, y, vx, vy, trail: [], color: COLORS[count++ % COLORS.length], alive: true }); if (bodies.length > 8) bodies.shift(); info(); }
/* launch to the right of the star, at right angles to the radius */
const preset = factor => launch(160, 0, 0, -orbCircular(160) * factor);
function info() {
  const p = bodies[bodies.length - 1];
  if (!p) { q("#readings").innerHTML = "<p class='hint'>No body yet.</p>"; return; }
  const r = Math.hypot(p.x, p.y), v = Math.hypot(p.vx, p.vy);
  q("#readings").innerHTML = [["Latest body", p.alive ? orbKind(p) : "Hit the star"], ["Distance", r.toFixed(0)], ["Speed", v.toFixed(0)], ["Circular speed here", orbCircular(r).toFixed(0)], ["Escape speed here", orbEscape(r).toFixed(0)]].map(([k, val]) => `<dt>${k}</dt><dd>${val}</dd>`).join("");
}
function draw() {
  const cx = el.width / 2, cy = el.height / 2;
  c.fillStyle = "#030712"; c.fillRect(0, 0, el.width, el.height);
  const glow = c.createRadialGradient(cx, cy, 4, cx, cy, 60); glow.addColorStop(0, "#fff3c4"); glow.addColorStop(.4, "#f2b134"); glow.addColorStop(1, "#f2b13400");
  c.fillStyle = glow; c.beginPath(); c.arc(cx, cy, 60, 0, 7); c.fill();
  bodies.forEach(p => {
    c.strokeStyle = p.color; c.lineWidth = 2; c.beginPath(); p.trail.forEach(([x, y], i) => i ? c.lineTo(cx + x, cy + y) : c.moveTo(cx + x, cy + y)); c.stroke();
    if (p.alive) { c.fillStyle = p.color; c.beginPath(); c.arc(cx + p.x, cy + p.y, 7, 0, 7); c.fill(); }
  });
  if (aim) {
    c.strokeStyle = "#dbe7ff"; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(cx + aim.x, cy + aim.y); c.lineTo(cx + aim.tx, cy + aim.ty); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#dbe7ff"; c.font = "14px system-ui"; c.fillText(`speed ${(Math.hypot(aim.tx - aim.x, aim.ty - aim.y) * 1.5).toFixed(0)}, circular ${orbCircular(Math.hypot(aim.x, aim.y)).toFixed(0)}`, cx + aim.x + 12, cy + aim.y - 12);
  }
}
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (running) bodies.forEach(p => { if (!p.alive) return; p.alive = orbStep(p, dt * +q("#speed").value); p.trail.push([p.x, p.y]); if (p.trail.length > 700) p.trail.shift(); });
  draw(); info(); requestAnimationFrame(frame);
}
el.addEventListener("pointerdown", e => { const p = at(e); if (Math.hypot(p.x, p.y) > 34) { aim = { x: p.x, y: p.y, tx: p.x, ty: p.y }; el.setPointerCapture(e.pointerId); } });
el.addEventListener("pointermove", e => { if (aim) { const p = at(e); aim.tx = p.x; aim.ty = p.y; } });
el.addEventListener("pointerup", () => { if (aim) launch(aim.x, aim.y, (aim.tx - aim.x) * 1.5, (aim.ty - aim.y) * 1.5); aim = null; });
el.addEventListener("pointercancel", () => aim = null);
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.factor) preset(+b.dataset.factor);
  else if (b.id === "clear") { bodies = []; info(); }
  else if (b.id === "run") { running = !running; b.textContent = running ? "⏸ Pause" : "▶ Run"; }
});
preset(1); preset(1.2); requestAnimationFrame(frame);
