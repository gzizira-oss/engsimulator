TOOLS.push({ id: "micrometer", cat: "msr", title: "Micrometer", desc: "Read a 0.01 mm outside micrometer: sleeve plus thimble.",
  inputs: [N("x", "Measured size", "mm", 7.83, 0, 25)],
  compute(v) { const n = Math.round(v.x * 100), s = Math.floor(n / 50) / 2, th = n % 50; return { n, s, th, out: [["Sleeve reading", s.toFixed(2), "mm"], ["Thimble division", th, ""], ["Total reading", (n / 100).toFixed(2), "mm"]] }; },
  draw(g, v, r) { const X = m => 90 + m * 16, edge = X(r.n / 100); D.rect(g, 60, 150, 560, 110, "#151c36", STEEL); D.line(g, 70, 205, edge, 205, INK, 2);
    for (let i = 0; i <= r.s * 2; i++) { const half = i % 2; tick(g, X(i / 2), half ? 205 : 180, 25); if (!half && i % 10 === 0) D.text(g, X(i / 2), 170, i / 2, INK, 14); }
    D.rect(g, edge, 100, 170, 210, "#102c3d", BLUE); for (let d = -8; d <= 8; d++) { const n = (r.th + d + 50) % 50, y = 205 - d * 12; D.line(g, edge, y, edge + (n % 5 ? 18 : 34), y, d ? BLUE : GOLD, d ? 1.5 : 3); if (n % 5 === 0) D.text(g, edge + 50, y + 5, n, d ? BLUE : GOLD, 14); }
    D.text(g, 400, 370, (r.n / 100).toFixed(2) + " mm", INK, 44); } });
