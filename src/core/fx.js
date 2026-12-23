// animated perspective grid and drifting particles behind the page
(() => {
  const c = document.getElementById("space"), g = c.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W, H, pts = [], last = 0;
  const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; pts = Array.from({ length: Math.min(90, W / 14) }, () => [Math.random() * W, Math.random() * H, .15 + Math.random() * .5]); draw(0); };
  function draw(t) {
    g.clearRect(0, 0, W, H);
    const hz = H * .62, glow = g.createRadialGradient(W / 2, 0, 0, W / 2, 0, H); glow.addColorStop(0, "#3b1d6e55"); glow.addColorStop(1, "#0000"); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    g.lineWidth = 1; g.strokeStyle = "#22e4ff1c"; g.beginPath();
    for (let i = -14; i <= 14; i++) { g.moveTo(W / 2 + i * 26, hz); g.lineTo(W / 2 + i * W / 7, H); }
    for (let i = 0; i < 12; i++) { const u = ((i + t * .0004) % 12) / 12, y = hz + (H - hz) * u * u; g.moveTo(0, y); g.lineTo(W, y); }
    g.stroke();
    pts.forEach((p, i) => { if (t) { p[1] -= p[2]; if (p[1] < 0) p[1] = H; } g.fillStyle = i % 3 ? "#22e4ff66" : "#b56cff77"; g.fillRect(p[0], p[1], p[2] * 3, p[2] * 3); });
  }
  addEventListener("resize", size); size();
  if (!still) (function loop(t) { if (t - last > 33) { draw(t); last = t; } requestAnimationFrame(loop); })(0);
})();
