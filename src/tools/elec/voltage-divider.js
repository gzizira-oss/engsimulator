TOOLS.push({ id: "voltage-divider", cat: "elec", title: "Ohm's Law and Voltage Divider", desc: "Output voltage, current and power, with or without a load.",
  inputs: [N("U", "Supply voltage", "V", 12, -1000, 1000), N("R1", "R1", "Ω", 1000, .1, 1e8), N("R2", "R2", "Ω", 2200, .1, 1e8), N("RL", "Load resistance (0 = none)", "Ω", 0, 0, 1e9)],
  compute(v) { const Rp = v.RL ? v.R2 * v.RL / (v.R2 + v.RL) : v.R2, I = v.U / (v.R1 + Rp), Vs = I * Rp;
    return { I, Vs, out: [["Output voltage", Vs, "V"], ["Supply current", I * 1000, "mA"], ["Power in R1", I * I * v.R1 * 1000, "mW"], ["Power in R2", Vs * Vs / v.R2 * 1000, "mW"], ["Total resistance", v.R1 + Rp, "Ω"]], warn: Math.max(I * I * v.R1, Vs * Vs / v.R2) > .25 ? "More than 0.25 W in a resistor: a 1/4 W part is not enough." : "" }; },
  draw(g, v, r, t) {
    const loop = [[150, 90], [500, 90], [500, 330], [150, 330], [150, 90]]; D.poly(g, loop); flow(g, loop, t, Math.sign(r.I) * Math.min(150, 20 + Math.abs(r.I) * 4000));
    D.circle(g, 150, 210, 30, "#0b1022"); D.text(g, 150, 215, fmt(v.U) + " V"); res_(g, 260, 380, 90, "R1 = " + ohms(v.R1));
    D.rect(g, 486, 150, 28, 110, "#0b1022"); D.text(g, 475, 210, "R2 = " + ohms(v.R2), INK, 14, "right");
    D.line(g, 500, 120, 660, 120, BLUE); D.circle(g, 500, 120, 5, INK); D.text(g, 670, 105, "S = " + fmt(r.Vs) + " V", BLUE, 18);
    if (v.RL) { D.line(g, 620, 120, 620, 330, BLUE); D.line(g, 500, 330, 620, 330); D.rect(g, 606, 170, 28, 80, "#0b1022"); D.text(g, 645, 215, ohms(v.RL), INK, 14, "left"); }
  } });
