TOOLS.push({ id: "rectifier", cat: "elec", title: "Rectifier and Filter", desc: "Diode rectifier with capacitor and resistive load.",
  inputs: [S("type", "Circuit", [["pont", "Bridge (full wave)"], ["mono", "Single diode (half wave)"]]), N("U", "Secondary RMS voltage", "V", 12, 1, 1000), N("f", "Mains frequency", "Hz", 50, 10, 1000), N("R", "Load", "Ω", 100, 1, 1e6), N("C", "Capacitor (0 = unfiltered)", "µF", 1000, 0, 1e6)],
  compute(v) { const Um = v.U * Math.SQRT2, Vd = v.type === "pont" ? 1.4 : .7, C = v.C / 1e6, dt = 1 / v.f / 2000, ent = [], sor = []; let vc = 0, sum = 0, min = 1e12, max = 0, n = 0;
    const periods = Math.min(200, Math.max(10, Math.ceil(5 * v.R * C * v.f)));
    for (let k = 0; k <= periods * 2000; k++) { const s = Um * Math.sin(2 * PI * k / 2000), src = Math.max(0, (v.type === "pont" ? Math.abs(s) : s) - Vd); vc = C ? Math.max(src, vc * Math.exp(-dt / (v.R * C))) : src;
      if (k >= (periods - 2) * 2000) { const x = (k - (periods - 2) * 2000) * dt * 1000; if (k % 10 === 0) { ent.push([x, s]); sor.push([x, vc]); } sum += vc; n++; min = Math.min(min, vc); max = Math.max(max, vc); } }
    const moy = sum / n;
    return { ent, sor, out: [["Peak output voltage", max, "V"], ["Minimum voltage", min, "V"], ["Average voltage", moy, "V"], ["Peak-to-peak ripple", max - min, "V"], ["Average load current", moy / v.R * 1000, "mA"], ["Ripple frequency", v.f * (v.type === "pont" ? 2 : 1), "Hz"]], warn: "Each diode modeled with a 0.7 V drop; transformer resistance ignored." }; },
  draw(g, v, r, t) { D.plot(g, 70, 50, 690, 320, [[r.ent, STEEL, "AC input"], [r.sor, RED, "rectified output"]], "time (ms)", "V", (t * r.sor[r.sor.length - 1][0] / 4) % r.sor[r.sor.length - 1][0]); } });
