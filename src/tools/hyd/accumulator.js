TOOLS.push({ id: "accumulator", cat: "hyd", title: "Accumulator", desc: "Oil volume delivered by a gas accumulator between two pressures.",
  inputs: [N("V0", "Nominal volume", "L", 10, .05, 1000), N("p0", "Nitrogen precharge (gauge)", "bar", 90, 0, 400), N("p1", "Minimum working pressure", "bar", 100, 1, 500), N("p2", "Maximum working pressure", "bar", 180, 2, 600), S("n", "Transformation", [[1, "Isothermal (slow)"], [1.4, "Adiabatic (fast)"]])],
  compute(v) {
    if (!(v.p0 < v.p1 && v.p1 < v.p2)) return { err: "Required: precharge < minimum pressure < maximum pressure." };
    const b = 1.013, P0 = v.p0 + b, P1 = v.p1 + b, P2 = v.p2 + b, gas = P => v.V0 * (P0 / P) ** (1 / v.n), V1 = gas(P1), V2 = gas(P2);
    return { gas, P0, b, out: [["Oil volume delivered", V1 - V2, "L"], ["Gas volume at minimum pressure", V1, "L"], ["Gas volume at maximum pressure", V2, "L"], ["Ratio p2 / p0 (absolute)", P2 / P0, ""], ["Usual precharge (0.9 × min pressure)", .9 * v.p1, "bar"]], warn: P2 / P0 > 4 ? "p2/p0 ratio above 4: check the manufacturer's limit (bladder type)." : (v.p0 > .9 * v.p1 + .001 ? "Precharge is close to the minimum pressure: the usual rule is ≤ 0.9 × minimum." : "Ideal gas model; confirm with the manufacturer.") };
  },
  draw(g, v, r, t) {
    const u = (1 - Math.cos(t * 1.4)) / 2, p = v.p1 + (v.p2 - v.p1) * u, Vg = r.gas(p + r.b), y = 60 + 280 * Vg / v.V0;
    D.rect(g, 80, 60, 150, 280, OIL, null); D.rect(g, 80, 60, 150, y - 60, "#123f38", null); D.rect(g, 80, 60, 150, 280); D.rect(g, 80, y - 6, 150, 12, INK);
    D.text(g, 155, 90, "N₂"); D.text(g, 155, 325, "Oil"); D.line(g, 155, 340, 155, 385, RED, 6); D.text(g, 155, 40, fmt(p, 0) + " bar", RED, 18);
    const pts = []; for (let i = 0; i <= 60; i++) { const q = v.p1 + (v.p2 - v.p1) * i / 60; pts.push([q, r.gas(v.p1 + r.b) - r.gas(q + r.b)]); }
    D.plot(g, 330, 80, 420, 260, [[pts, BLUE]], "pressure (bar)", "oil stored (L)", p);
  } });
