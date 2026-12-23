TOOLS.push({ id: "slider-crank", cat: "mec", title: "Slider-Crank", desc: "Piston position, velocity and acceleration.",
  inputs: [N("r", "Crank radius", "mm", 40, 1, 2000), N("L", "Connecting rod length", "mm", 140, 2, 8000), N("n", "Rotational speed", "rpm", 1500, 1, 30000)],
  compute(v) {
    if (v.L <= v.r) return { err: "The connecting rod must be longer than the crank." };
    const w = v.n * PI / 30, x = a => v.r * Math.cos(a) + Math.sqrt(v.L ** 2 - (v.r * Math.sin(a)) ** 2), h = 1e-4, pos = [], vit = [], acc = []; let vmax = 0, amax = 0;
    for (let d = 0; d <= 360; d++) { const a = d * PI / 180, s = (x(a + h) - x(a - h)) / (2 * h) * w / 1000, c = (x(a + h) - 2 * x(a) + x(a - h)) / (h * h) * w * w / 1000; pos.push([d, x(a) - (v.L - v.r)]); vit.push([d, s]); acc.push([d, c]); vmax = Math.max(vmax, Math.abs(s)); amax = Math.max(amax, Math.abs(c)); }
    return { x, pos, vit, out: [["Piston stroke", 2 * v.r, "mm"], ["Ratio λ = r / L", v.r / v.L, ""], ["Maximum velocity", vmax, "m/s"], ["Mean velocity", 4 * v.r * v.n / 60000, "m/s"], ["Maximum acceleration", amax, "m/s²"]] };
  },
  draw(g, v, r, t) {
    const d = (t * 90) % 360, a = d * PI / 180, k = 300 / (v.L + 2 * v.r), cx = 90 + v.r * k, cy = 100, px = cx + v.r * k * Math.cos(a), py = cy - v.r * k * Math.sin(a), X = cx + r.x(a) * k;
    D.circle(g, cx, cy, v.r * k, null, STEEL); D.line(g, cx, cy, px, py, INK, 7); D.line(g, px, py, X, cy, BLUE, 6); D.rect(g, X - 6, cy - 32, 48, 64, GOLD); [[cx, cy], [px, py], [X, cy]].forEach(p => D.circle(g, p[0], p[1], 6, "#0b1022"));
    D.plot(g, 60, 230, 310, 160, [[r.pos, BLUE]], "angle (°)", "position (mm)", d); D.plot(g, 450, 230, 320, 160, [[r.vit, RED]], "angle (°)", "velocity (m/s)", d);
  } });
