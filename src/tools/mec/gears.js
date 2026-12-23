TOOLS.push({ id: "gears", cat: "mec", title: "Gear Train", desc: "Two-stage reducer: ratio, output speed and torque.",
  inputs: [N("z1", "Z1 (driver, stage 1)", "teeth", 18, 6, 200), N("z2", "Z2 (driven, stage 1)", "teeth", 54, 6, 300), N("z3", "Z3 (driver, stage 2)", "teeth", 20, 6, 200), N("z4", "Z4 (driven, stage 2)", "teeth", 60, 6, 300), N("m", "Module", "mm", 2, .2, 50), N("n", "Input speed", "rpm", 1450, 0, 100000), N("T", "Input torque", "N·m", 10, 0, 100000), N("eta", "Efficiency per stage", "%", 97, 50, 100)],
  compute(v) {
    if (![v.z1, v.z2, v.z3, v.z4].every(Number.isInteger)) return { err: "Tooth counts must be whole numbers." };
    const i1 = v.z2 / v.z1, i2 = v.z4 / v.z3, i = i1 * i2, ns = v.n / i, Ts = v.T * i * (v.eta / 100) ** 2;
    return { i1, i2, ns, out: [["Stage 1 ratio", i1, ": 1"], ["Stage 2 ratio", i2, ": 1"], ["Total reduction ratio", i, ": 1"], ["Output speed", ns, "rpm"], ["Output torque", Ts, "N·m"], ["Input power", v.T * v.n * PI / 30 / 1000, "kW"], ["Stage 1 center distance", v.m * (v.z1 + v.z2) / 2, "mm"], ["Stage 2 center distance", v.m * (v.z3 + v.z4) / 2, "mm"]], warn: Math.min(v.z1, v.z2, v.z3, v.z4) < 17 ? "Fewer than 17 teeth (20° pressure angle): risk of undercut without profile shift." : "" };
  },
  draw(g, v, r, t) {
    const pair = (x, za, zb, a, name) => { const R = 150 / (za + zb), ra = R * za, rb = R * zb, x1 = x, x2 = x + ra + rb; gear(g, x1, 200, ra, za, a, "#14385c"); gear(g, x2, 200, rb, zb, PI - a * za / zb + PI / zb, "#4a3a14"); D.text(g, x + 75, 385, name, INK, 15); };
    const a = t * Math.min(3, v.n / 400);
    pair(100, v.z1, v.z2, a, "Stage 1: Z1 / Z2"); pair(500, v.z3, v.z4, a / r.i1, "Stage 2: Z3 / Z4"); D.text(g, 400, 30, "Gear Z2 and pinion Z3 share the same shaft", MUTED);
  } });
