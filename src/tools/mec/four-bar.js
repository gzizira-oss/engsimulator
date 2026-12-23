TOOLS.push({ id: "four-bar", cat: "mec", title: "Four-Bar Linkage", desc: "Grashof criterion and coupler midpoint path.",
  inputs: [N("d", "Ground link (between fixed pivots)", "mm", 200, 10, 1000), N("a", "Crank", "mm", 80, 10, 1000), N("b", "Coupler", "mm", 180, 10, 1000), N("c", "Rocker", "mm", 140, 10, 1000)],
  compute(v) {
    const L = [v.d, v.a, v.b, v.c].sort((x, y) => x - y);
    if (L[3] >= L[0] + L[1] + L[2]) return { err: "Cannot assemble: one link is longer than the other three combined." };
    const gr = L[0] + L[3] <= L[1] + L[2];
    const pos = th => { const Bx = v.a * Math.cos(th), By = v.a * Math.sin(th), dx = v.d - Bx, dy = -By, e = Math.hypot(dx, dy); if (e > v.b + v.c || e < Math.abs(v.b - v.c) || e === 0) return null; const l = (v.b ** 2 - v.c ** 2 + e * e) / (2 * e), h = Math.sqrt(Math.max(0, v.b ** 2 - l * l)); return { B: [Bx, By], C: [Bx + l * dx / e - h * dy / e, By + l * dy / e + h * dx / e] }; };
    const ok = []; for (let i = 0; i < 720; i++) if (pos(i * PI / 360)) ok.push(i * PI / 360);
    if (!ok.length) return { err: "No valid position with these lengths." };
    const full = ok.length === 720; let seq = ok;
    if (!full) { let s = ok.findIndex((a, i) => i > 0 && a - ok[i - 1] > PI / 300); if (s > 0) seq = ok.slice(s).concat(ok.slice(0, s)); seq = seq.concat(seq.slice().reverse()); }
    const type = !gr ? "triple rocker (non-Grashof)" : L[0] === v.d ? "double crank" : L[0] === v.a ? "crank-rocker" : L[0] === v.c ? "rocker-crank" : "double rocker";
    return { pos, seq, out: [["Grashof condition", gr ? "satisfied" : "not satisfied", ""], ["Linkage type", type, ""], ["Crank makes full rotation", full ? "yes" : "no", ""]] };
  },
  draw(g, v, r, t) {
    const k = Math.min(300 / v.d, 170 / Math.max(v.a, v.c, (v.b + v.c) / 2)), P = p => [400 - v.d * k / 2 + p[0] * k, 250 - p[1] * k], O = P([0, 0]), Q = P([v.d, 0]);
    const trace = r.seq.map(a => { const s = r.pos(a); return P([(s.B[0] + s.C[0]) / 2, (s.B[1] + s.C[1]) / 2]); }); D.poly(g, trace, RED, 1.5);
    const s = r.pos(r.seq[Math.floor(t * 180) % r.seq.length]), B = P(s.B), C = P(s.C);
    D.line(g, ...O, ...Q, STEEL, 8); D.line(g, ...O, ...B, INK, 7); D.line(g, ...B, ...C, BLUE, 6); D.line(g, ...C, ...Q, GOLD, 7); [O, Q, B, C].forEach(p => D.circle(g, p[0], p[1], 7, "#0b1022"));
    D.circle(g, (B[0] + C[0]) / 2, (B[1] + C[1]) / 2, 5, RED);
  } });
