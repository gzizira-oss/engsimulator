TOOLS.push({ id: "pump-motor", cat: "hyd", title: "Pump and Motor", desc: "Flow, torque and power of a pump driving a hydraulic motor.",
  inputs: [N("Vp", "Pump displacement", "cm³/rev", 22, .1, 1000), N("n", "Drive speed", "rpm", 1450, 10, 6000), N("p", "Working pressure", "bar", 180, 1, 700), N("Vm", "Motor displacement", "cm³/rev", 100, .5, 20000), N("ev", "Volumetric efficiency (each)", "%", 95, 50, 100), N("em", "Mechanical efficiency (each)", "%", 92, 50, 100)],
  compute(v) {
    const ev = v.ev / 100, em = v.em / 100, Q = v.Vp * v.n * ev / 1000, Tp = v.p * v.Vp / (20 * PI * em), Pin = Tp * 2 * PI * v.n / 60 / 1000, nm = Q * 1000 * ev / v.Vm, Tm = v.p * v.Vm * em / (20 * PI), Pm = Tm * 2 * PI * nm / 60 / 1000;
    return { nm, out: [["Pump flow", Q, "L/min"], ["Drive torque", Tp, "N·m"], ["Input power (electric motor)", Pin, "kW"], ["Hydraulic motor speed", nm, "rpm"], ["Hydraulic motor torque", Tm, "N·m"], ["Mechanical output power", Pm, "kW"], ["Overall efficiency", Pm / Pin * 100, "%"]], warn: "Assumption: the full pressure drop is across the motor (line losses ignored)." };
  },
  draw(g, v, r, t) {
    const unit = (x, rpm, name) => { D.circle(g, x, 200, 75, "#0b1022"); const a = t * Math.max(.5, Math.min(12, rpm / 100)); for (let i = 0; i < 6; i++) D.line(g, x, 200, x + 62 * Math.cos(a + i * PI / 3), 200 + 62 * Math.sin(a + i * PI / 3), STEEL, 7); D.circle(g, x, 200, 14, INK); D.text(g, x, 310, name, INK, 16); D.text(g, x, 332, fmt(rpm, 0) + " rpm", MUTED); };
    D.line(g, 200, 125, 200, 70, RED, 6); D.line(g, 200, 70, 600, 70, RED, 6); D.line(g, 600, 70, 600, 125, RED, 6);
    D.line(g, 200, 275, 200, 290, BLUE, 1); D.line(g, 200, 360, 600, 360, BLUE, 6); D.line(g, 600, 345, 600, 360, BLUE, 6); D.line(g, 200, 345, 200, 360, BLUE, 6);
    for (let i = 0; i < 5; i++) D.circle(g, 210 + ((t * 120 + i * 80) % 380), 70, 4, "#0b1022", null);
    unit(200, v.n, "Pump"); unit(600, r.nm, "Motor"); D.text(g, 400, 55, fmt(v.p) + " bar", RED, 16);
  } });
