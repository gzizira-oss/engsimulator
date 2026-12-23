TOOLS.push({ id: "pipes", cat: "hyd", title: "Pipe Sizing", desc: "Velocity, flow regime, pressure loss and recommended diameter.",
  inputs: [N("Q", "Flow", "L/min", 30, .1, 2000), N("D", "Inner diameter", "mm", 12, 2, 300), N("L", "Length", "m", 5, .1, 1000), N("nu", "Kinematic viscosity", "mm²/s (cSt)", 46, 1, 1000), N("rho", "Density", "kg/m³", 870, 600, 1400), N("z", "Sum of local loss coefficients ζ", "", 3, 0, 500), S("type", "Line type", [["p", "Pressure (≤ 5 m/s)"], ["r", "Return (≤ 3 m/s)"], ["a", "Suction (≤ 1.2 m/s)"]])],
  compute(v) {
    const q = v.Q / 60000, d = v.D / 1000, A = PI * d * d / 4, w = q / A, Re = w * d / (v.nu * 1e-6), lam = Re < 2300 ? 64 / Re : .3164 * Re ** -.25, dp = (lam * v.L / d + v.z) * v.rho * w * w / 2, lim = { p: 5, r: 3, a: 1.2 }[v.type], dr = Math.sqrt(4 * q / (PI * lim)) * 1000;
    return { w, Re, lim, out: [["Flow velocity", w, "m/s"], ["Reynolds number", Re, ""], ["Regime", Re < 2300 ? "laminar" : Re < 4000 ? "transitional" : "turbulent", ""], ["Friction factor λ", lam, ""], ["Total pressure loss", dp / 1e5, "bar"], ["Power lost", dp * q, "W"], ["Recommended minimum inner diameter", dr, "mm"]], warn: w > lim ? "Velocity above the usual limit: increase the diameter." : (Re >= 2300 && Re < 4000 ? "Transitional regime: λ is uncertain." : "") };
  },
  draw(g, v, r, t) {
    D.rect(g, 60, 130, 680, 120, r.w > r.lim ? OIL : OIL2); const lam = r.Re < 2300;
    for (let j = 0; j < 7; j++) { const y = 142 + j * 16, s = (j - 3) / 3.3, prof = lam ? 1 - s * s : Math.pow(1 - Math.abs(s), 1 / 7);
      for (let i = 0; i < 9; i++) D.circle(g, 66 + ((i * 76 + t * r.w * 90 * prof + j * 23) % 668), y + (lam ? 0 : 5 * Math.sin(t * 9 + i * 2 + j)), 3, INK, null);
      D.arrow(g, 300, y + 160, 300 + 160 * prof, y + 160, BLUE, 2); }
    D.text(g, 400, 90, (lam ? "Laminar" : "Turbulent / transitional") + " flow" + " — " + fmt(r.w) + " m/s", INK, 18); D.text(g, 200, 345, "Velocity profile", MUTED);
  } });
