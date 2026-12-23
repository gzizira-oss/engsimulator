TOOLS.push({ id: "pascal", cat: "hyd", title: "Pascal's Law", desc: "Force multiplication between two connected pistons.",
  inputs: [N("d1", "Small piston diameter", "mm", 20, 5, 500), N("d2", "Large piston diameter", "mm", 100, 5, 1000), N("F1", "Applied force", "N", 200, 1, 100000), N("s1", "Small piston stroke", "mm", 100, 1, 1000)],
  compute(v) { const A1 = PI * v.d1 ** 2 / 4, A2 = PI * v.d2 ** 2 / 4, p = v.F1 / A1, F2 = p * A2, s2 = v.s1 * A1 / A2;
    return { k: A2 / A1, out: [["Fluid pressure", p * 10, "bar"], ["Force on large piston", F2, "N"], ["Equivalent mass lifted", F2 / 9.81, "kg"], ["Force multiplication", A2 / A1, "×"], ["Large piston stroke", s2, "mm"], ["Work in = work out", v.F1 * v.s1 / 1000, "J"]] }; },
  draw(g, v, r, t) {
    const u = (1 - Math.cos(t * 1.6)) / 2, big = Math.max(v.d1, v.d2), w1 = 40 + 200 * v.d1 / big, w2 = 40 + 200 * v.d2 / big, m = 90, k = (w1 * w1) / (w2 * w2) || 1, down = u * m * Math.min(1, 1 / k), up = down * k;
    const x1 = 210 - w1 / 2, x2 = 560 - w2 / 2, y1 = 160 + down, y2 = 250 - up;
    D.rect(g, x1, y1, w1, 340 - y1, OIL, null); D.rect(g, x2, y2, w2, 340 - y2, OIL, null); D.rect(g, x1, 340, x2 + w2 - x1, 45, OIL, null);
    D.poly(g, [[x1, 110], [x1, 385], [x2 + w2, 385], [x2 + w2, 110]]); D.poly(g, [[x1 + w1, 110], [x1 + w1, 340], [x2, 340], [x2, 110]]);
    D.rect(g, x1, y1 - 16, w1, 16, STEEL); D.rect(g, x2, y2 - 16, w2, 16, STEEL);
    D.arrow(g, 210, y1 - 80, 210, y1 - 20, RED, 4); D.arrow(g, 560, y2 - 20, 560, y2 - 80, BLUE, 4);
    D.text(g, 210, y1 - 90, fmt(v.F1) + " N", RED, 16); D.text(g, 560, y2 - 90, fmt(v.F1 * (v.d2 / v.d1) ** 2) + " N", BLUE, 16);
  } });
