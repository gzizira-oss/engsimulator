TOOLS.push({ id: "beam", cat: "mec", title: "Beam Bending", desc: "Maximum moment, stress and deflection (solid rectangular section).",
  inputs: [S("cas", "Load case", [["pt", "Simply supported, point load"], ["rep", "Simply supported, uniform load"], ["enc", "Cantilever, end load"]]), N("L", "Span", "m", 3, .1, 50), N("P", "Total load", "kN", 10, 0, 10000), N("x", "Point load position (% of L)", "%", 50, 1, 99), N("b", "Section width", "mm", 60, 1, 2000), N("h", "Section height", "mm", 120, 1, 2000), S("E", "Material", [[210, "Steel (E = 210 GPa)"], [70, "Aluminum (70 GPa)"], [11, "Softwood (11 GPa)"]]), N("Re", "Yield / allowable strength", "MPa", 235, 1, 3000)],
  compute(v) {
    const L = v.L, P = v.P * 1000, I = (v.b / 1000) * (v.h / 1000) ** 3 / 12, E = v.E * 1e9, EI = E * I; let M, f, M_, y_, reac;
    if (v.cas === "pt") { const a = L * v.x / 100, b = L - a, s = Math.min(a, b); M = P * a * b / L; f = P * s * (L * L - s * s) ** 1.5 / (9 * Math.sqrt(3) * L * EI); reac = [P * b / L, P * a / L];
      M_ = x => x < a ? P * b * x / L : P * a * (L - x) / L; y_ = x => x <= a ? P * b * x * (L * L - b * b - x * x) / (6 * L * EI) : P * a * (L - x) * (L * L - a * a - (L - x) ** 2) / (6 * L * EI); }
    else if (v.cas === "rep") { const q = P / L; M = q * L * L / 8; f = 5 * q * L ** 4 / (384 * EI); reac = [P / 2, P / 2]; M_ = x => q * x * (L - x) / 2; y_ = x => q * x * (L ** 3 - 2 * L * x * x + x ** 3) / (24 * EI); }
    else { M = P * L; f = P * L ** 3 / (3 * EI); reac = [P]; M_ = x => -P * (L - x); y_ = x => P * x * x * (3 * L - x) / (6 * EI); }
    const sig = M * (v.h / 2000) / I / 1e6, mom = [], def = []; for (let i = 0; i <= 100; i++) { const x = L * i / 100; mom.push([x, M_(x) / 1000]); def.push([x, -y_(x) * 1000]); }
    const out = [["Maximum bending moment", M / 1000, "kN·m"], ["Maximum stress", sig, "MPa"], ["Maximum deflection", f * 1000, "mm"], ["Safety factor", sig ? v.Re / sig : "—", ""], ["Second moment of area I", I * 1e8, "cm⁴"]];
    reac.forEach((x, i) => out.push([reac.length > 1 ? "Support reaction " + "AB"[i] : "Fixed-end reaction", x / 1000, "kN"]));
    return { y_, f, mom, def, out, warn: sig > v.Re ? "Stress exceeds the material strength." : f > L / 250 ? "Deflection above L/250: often considered excessive." : "Self-weight and lateral buckling are not included." };
  },
  draw(g, v, r, t) {
    const X = x => 100 + x / v.L * 600, u = (1 - Math.cos(t * 2)) / 2, k = r.f ? 40 / r.f * u : 0, pts = [];
    for (let i = 0; i <= 80; i++) { const x = v.L * i / 80; pts.push([X(x), 80 + r.y_(x) * k]); } D.poly(g, pts, BLUE, 8);
    if (v.cas === "enc") { D.rect(g, 75, 40, 25, 90, STEEL); D.arrow(g, 700, 15 + r.f * k, 700, 75 + r.f * k, RED, 4); }
    else { [100, 700].forEach(x => D.poly(g, [[x, 84], [x - 14, 108], [x + 14, 108]], INK, 2, STEEL));
      if (v.cas === "pt") { const a = v.L * v.x / 100, y = r.y_(a) * k; D.arrow(g, X(a), 15 + y, X(a), 74 + y, RED, 4); } else for (let i = 0; i <= 12; i++) { const y = r.y_(v.L * i / 12) * k; D.arrow(g, 100 + i * 50, 40 + y, 100 + i * 50, 74 + y, RED, 2); } }
    D.text(g, 400, 150, "Exaggerated deflection (not to scale)", MUTED, 12);
    D.plot(g, 70, 195, 300, 190, [[r.mom, RED]], "x (m)", "moment (kN·m)"); D.plot(g, 450, 195, 320, 190, [[r.def, BLUE]], "x (m)", "deflection (mm)");
  } });
