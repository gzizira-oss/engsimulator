TOOLS.push({ id: "belt-drive", cat: "mec", title: "Belt Drive", desc: "Ratio, belt length, belt speed and effective pull.",
  inputs: [N("d1", "Driver pulley diameter", "mm", 100, 10, 2000), N("d2", "Driven pulley diameter", "mm", 250, 10, 4000), N("C", "Center distance", "mm", 500, 20, 10000), N("n", "Driver speed", "rpm", 1450, 1, 30000), N("P", "Transmitted power", "kW", 3, 0, 5000)],
  compute(v) {
    if (v.C <= (v.d1 + v.d2) / 2) return { err: "Center distance must exceed the sum of the radii." };
    const L = 2 * v.C + PI * (v.d1 + v.d2) / 2 + (v.d2 - v.d1) ** 2 / (4 * v.C), s = PI * v.d1 * v.n / 60000, wrap = 180 - 2 * Math.asin(Math.abs(v.d2 - v.d1) / (2 * v.C)) * 180 / PI;
    return { n2: v.n * v.d1 / v.d2, out: [["Transmission ratio", v.d2 / v.d1, ": 1"], ["Driven speed (no slip)", v.n * v.d1 / v.d2, "rpm"], ["Belt length", L, "mm"], ["Belt speed", s, "m/s"], ["Wrap angle on small pulley", wrap, "°"], ["Effective pull (tight − slack)", v.P * 1000 / s, "N"], ["Driver torque", v.P * 30000 / (PI * v.n), "N·m"]], warn: s > 30 ? "High belt speed (> 30 m/s)." : wrap < 120 ? "Wrap angle below 120°: risk of slipping." : "" };
  },
  draw(g, v, r, t) {
    const k = Math.min(600 / (v.C + (v.d1 + v.d2) / 2), 320 / Math.max(v.d1, v.d2)), r1 = v.d1 * k / 2, r2 = v.d2 * k / 2, x1 = 400 - (v.C * k + r2 - r1) / 2, x2 = x1 + v.C * k, b = Math.asin((r2 - r1) / (v.C * k));
    const pts = []; for (let i = 0; i <= 30; i++) { const a = PI / 2 + b + (PI - 2 * b) * i / 30; pts.push([x1 + r1 * Math.cos(a), 210 + r1 * Math.sin(a)]); } for (let i = 0; i <= 30; i++) { const a = -PI / 2 - b + (PI + 2 * b) * i / 30; pts.push([x2 + r2 * Math.cos(a), 210 + r2 * Math.sin(a)]); } pts.push(pts[0]);
    [[x1, r1, t * 3], [x2, r2, t * 3 * r1 / r2]].forEach(([x, R, a]) => { D.circle(g, x, 210, R, "#1b2342"); for (let i = 0; i < 4; i++) D.line(g, x, 210, x + R * .85 * Math.cos(a + i * PI / 2), 210 + R * .85 * Math.sin(a + i * PI / 2), STEEL, 5); D.circle(g, x, 210, 6, INK); });
    D.poly(g, pts, INK, 5); g.lineDashOffset = -t * 120; g.setLineDash([4, 18]); D.line(g, x1 - r1 * Math.sin(b), 210 - r1 * Math.cos(b), x2 - r2 * Math.sin(b), 210 - r2 * Math.cos(b), GOLD, 3); g.setLineDash([]); g.lineDashOffset = 0;
  } });
