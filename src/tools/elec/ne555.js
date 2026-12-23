TOOLS.push({ id: "ne555", cat: "elec", title: "NE555 Astable Timer", desc: "Frequency and duty cycle of the oscillator circuit.",
  inputs: [N("R1", "R1", "kΩ", 10, 1, 10000), N("R2", "R2", "kΩ", 47, 1, 10000), N("C", "Capacitor", "µF", 10, .0001, 10000), N("U", "Supply", "V", 9, 4.5, 16)],
  compute(v) { const th = Math.LN2 * (v.R1 + v.R2) * 1000 * v.C / 1e6, tl = Math.LN2 * v.R2 * 1000 * v.C / 1e6, T = th + tl, cap = [], s = [];
    for (let i = 0; i <= 600; i++) { const x = 3 * T * i / 600, u = x % T, h = u < th; s.push([x, h ? v.U : 0]); cap.push([x, h ? v.U - 2 * v.U / 3 * Math.exp(-u / ((v.R1 + v.R2) * 1000 * v.C / 1e6)) : 2 * v.U / 3 * Math.exp(-(u - th) / (v.R2 * 1000 * v.C / 1e6))]); }
    return { th, T, cap, s, out: [["Frequency", 1 / T, "Hz"], ["Period", T, "s"], ["High time", th, "s"], ["Low time", tl, "s"], ["Duty cycle", th / T * 100, "%"]], warn: "Steady state (the first pulse is longer)." }; },
  draw(g, v, r, t) { const u = (t * r.T / 3) % (3 * r.T), on = u % r.T < r.th; D.plot(g, 70, 50, 560, 320, [[r.s, RED, "output (pin 3)"], [r.cap, BLUE, "capacitor"]], "time (s)", "V", u);
    D.circle(g, 710, 200, 42, on ? "#ffd54f" : "#1b2342"); D.text(g, 710, 275, on ? "Output high" : "Output low"); } });
