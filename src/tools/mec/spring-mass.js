TOOLS.push({ id: "spring-mass", cat: "mec", title: "Mass-Spring-Damper", desc: "Free oscillation after an initial displacement.",
  inputs: [N("m", "Mass", "kg", 5, .01, 10000), N("k", "Stiffness", "N/m", 800, 1, 1e7), N("c", "Damping", "N·s/m", 8, 0, 1e6), N("x0", "Initial displacement", "mm", 100, -1000, 1000)],
  compute(v) {
    const w = Math.sqrt(v.k / v.m), z = v.c / (2 * Math.sqrt(v.k * v.m)), wd = w * Math.sqrt(Math.max(0, 1 - z * z));
    const x = t => { if (z < 1 - 1e-6) return v.x0 * Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)); if (z <= 1 + 1e-6) return v.x0 * (1 + w * t) * Math.exp(-w * t); const q = w * Math.sqrt(z * z - 1), s1 = -z * w + q, s2 = -z * w - q; return v.x0 * (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s2 - s1); };
    const slow = z > 1 ? w * (z - Math.sqrt(z * z - 1)) : z * w, T = Math.max(3 * 2 * PI / w, Math.min(slow ? 4.6 / slow : 1e9, 12 * 2 * PI / w)), pts = []; for (let i = 0; i <= 500; i++) pts.push([T * i / 500, x(T * i / 500)]);
    return { x, T, pts, out: [["Natural angular frequency ω₀", w, "rad/s"], ["Natural frequency f₀", w / 2 / PI, "Hz"], ["Damping ratio ζ", z, ""], ["Critical damping", 2 * Math.sqrt(v.k * v.m), "N·s/m"], ["Response", z === 0 ? "undamped" : z < 1 - 1e-6 ? "underdamped" : z <= 1 + 1e-6 ? "critically damped" : "overdamped", ""], ["Damped frequency", wd / 2 / PI, "Hz"]] };
  },
  draw(g, v, r, t) {
    const u = t % r.T, y = 180 + (v.x0 ? r.x(u) / Math.abs(v.x0) * 90 : 0), pts = [[120, 30]]; for (let i = 1; i < 16; i++) pts.push([120 + (i % 2 ? 22 : -22), 30 + (y - 30) * i / 16]); pts.push([120, y]);
    D.line(g, 60, 30, 180, 30, INK, 6); D.poly(g, pts, INK, 2); D.rect(g, 75, y, 90, 50, GOLD); D.text(g, 120, y + 30, fmt(v.m) + " kg", "#111");
    D.line(g, 60, 205, 210, 205, MUTED, 1, [5, 5]); D.plot(g, 290, 60, 470, 300, [[r.pts, BLUE]], "time (s)", "displacement (mm)", u);
  } });
