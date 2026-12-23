TOOLS.push({ id: "cylinder", cat: "hyd", title: "Hydraulic Cylinder", desc: "Forces, speeds, flows and stroke times of a double-acting cylinder.",
  inputs: [N("D", "Bore", "mm", 63, 10, 500), N("d", "Rod diameter", "mm", 36, 5, 450), N("c", "Stroke", "mm", 500, 10, 10000), N("p", "Pressure", "bar", 160, 1, 700), N("Q", "Pump flow", "L/min", 30, .1, 2000), N("eta", "Mechanical efficiency", "%", 90, 50, 100), N("F", "Extension load", "kN", 20, 0, 5000)],
  compute(v) {
    if (v.d >= v.D) return { err: "The rod diameter must be smaller than the bore." };
    const A = PI * (v.D / 1000) ** 2 / 4, a = A - PI * (v.d / 1000) ** 2 / 4, q = v.Q / 60000, e = v.eta / 100;
    const Fs = v.p * 1e5 * A * e, Fr = v.p * 1e5 * a * e, ve = q / A, vr = q / a, pn = v.F * 1000 / (A * e) / 1e5;
    return { ve, vr, c: v.c / 1000, out: [["Extension force", Fs / 1000, "kN"], ["Retraction force", Fr / 1000, "kN"], ["Extension speed", ve * 1000, "mm/s"], ["Retraction speed", vr * 1000, "mm/s"], ["Extension time", v.c / 1000 / ve, "s"], ["Retraction time", v.c / 1000 / vr, "s"], ["Area ratio φ", A / a, ""], ["Return flow while extending", v.Q * a / A, "L/min"], ["Return flow while retracting", v.Q * A / a, "L/min"], ["Pressure required for the load", pn, "bar"]],
      warn: pn > v.p ? "Available pressure is too low to push this load." : "" };
  },
  draw(g, v, r, t) {
    const te = r.c / r.ve, tr = r.c / r.vr, T = te + tr, u = t % T, out = u < te, x = out ? u / te : 1 - (u - te) / tr;
    const X = 90, Y = 130, L = 330, H = Math.min(150, 60 + v.D * .5), h = H * v.d / v.D, p = X + 8 + x * (L - 40);
    D.rect(g, X, Y, p - X, H, out ? OIL : OIL2, null); D.rect(g, p + 18, Y, X + L - p - 18, H, out ? OIL2 : OIL, null);
    D.rect(g, X, Y, L, H); D.rect(g, p, Y, 18, H, INK); D.rect(g, p + 18, Y + (H - h) / 2, L, h, STEEL);
    D.arrow(g, out ? p + L + 30 : p + L + 100, Y + H / 2, out ? p + L + 100 : p + L + 30, Y + H / 2, RED, 4);
    D.text(g, X + 20, Y + H + 45, "A", out ? RED : BLUE, 18); D.text(g, X + L - 20, Y + H + 45, "B", out ? BLUE : RED, 18);
    D.arrow(g, X + 20, out ? Y + H + 28 : Y + H, X + 20, out ? Y + H : Y + H + 28, out ? RED : BLUE);
    D.arrow(g, X + L - 20, out ? Y + H : Y + H + 28, X + L - 20, out ? Y + H + 28 : Y + H, out ? BLUE : RED);
    D.text(g, 400, 50, (out ? "Extending" : "Retracting") + " — x = " + fmt(x * v.c, 0) + " mm", INK, 18);
  } });
