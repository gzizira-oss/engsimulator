TOOLS.push({ id: "led", cat: "elec", title: "LED Resistor", desc: "Series resistor for one or more LEDs.",
  inputs: [N("U", "Supply voltage", "V", 12, .5, 400), S("vf", "LED color (typical forward voltage)", [[2, "Red (2.0 V)"], [2.1, "Yellow (2.1 V)"], [2.2, "Green (2.2 V)"], [3, "White / blue (3.0 V)"]]), N("k", "Number of LEDs in series", "", 1, 1, 100), N("I", "Target current", "mA", 15, .1, 1000)],
  compute(v) {
    if (!Number.isInteger(v.k)) return { err: "The number of LEDs must be a whole number." };
    const ur = v.U - v.k * v.vf; if (ur <= 0) return { err: "The supply voltage is too low for these LEDs." };
    const R = ur / (v.I / 1000), Rn = e12up(R), Ir = ur / Rn, P = Ir * Ir * Rn;
    return { Ir, Rn, out: [["Calculated resistance", ohms(R), ""], ["Next standard E12 value", ohms(Rn), ""], ["Actual current", Ir * 1000, "mA"], ["Power in resistor", P * 1000, "mW"], ["Recommended power rating", [.25, .5, 1, 2, 5, 10, 25, 50].find(x => x >= 2 * P) || "over 50", "W"]], warn: v.I > 30 ? "Above 20–30 mA you need a power LED and often a constant-current driver." : "" };
  },
  draw(g, v, r, t) {
    const loop = [[150, 100], [600, 100], [600, 320], [150, 320], [150, 100]]; D.poly(g, loop); flow(g, loop, t, 80);
    D.circle(g, 150, 210, 30, "#0b1022"); D.text(g, 150, 215, fmt(v.U) + " V"); res_(g, 260, 380, 100, ohms(r.Rn));
    const c = { 2: "#e53935", 2.1: "#fdd835", 2.2: "#43a047", 3: "#90caf9" }[v.vf]; D.circle(g, 600, 210, 34, c); D.poly(g, [[584, 196], [616, 196], [600, 222]], INK, 2, "#0b1022"); D.line(g, 584, 224, 616, 224, INK, 3); D.arrow(g, 640, 195, 675, 170, INK, 2); D.arrow(g, 642, 220, 677, 195, INK, 2); D.text(g, 600, 270, v.k > 1 ? "× " + v.k + " in series" : "");
  } });
