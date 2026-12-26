const TOOLS = [], CATS = { hyd: "Hydraulics", pne: "Pneumatics", mec: "Mechanics", thm: "Thermal & Fluids", elec: "Electronics", msr: "Measuring Tools", civ: "Construction", nrg: "Solar & Energy", fin: "Finance", aut: "Automotive", man: "Manufacturing", chm: "Chemistry", bio: "Biology & Ecology", trf: "Transport" };
const PI = Math.PI;
const N = (k, label, unit, val, min, max, step) => ({ k, label, unit, val, min, max, step: step || "any" });
const S = (k, label, opts, val) => ({ k, label, opts, val: val === undefined && Array.isArray(opts) ? opts[0][0] : val });
const fmt = (x, d) => { if (!isFinite(x)) return "—"; const a = Math.abs(x); if (d === undefined) d = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : a >= 0.001 ? 4 : 6; if (a && (a < 1e-6 || a >= 1e9)) return x.toExponential(3); return x.toLocaleString("en-US", { maximumFractionDigits: d }); };
const INK = "#dbe7ff", MUTED = "#8492b8", RED = "#ff5d73", BLUE = "#3ec8ff", OIL = "#5a1f36", OIL2 = "#14385c", STEEL = "#3a4668", GOLD = "#ffc857";
const D = {
  line(g, x1, y1, x2, y2, c = INK, w = 2, dash) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); },
  poly(g, pts, c = INK, w = 2, fill) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); } if (c) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); } },
  rect(g, x, y, w, h, fill, c = INK) { if (fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); } if (c) { g.strokeStyle = c; g.lineWidth = 2; g.strokeRect(x, y, w, h); } },
  circle(g, x, y, r, fill, c = INK) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 2 * PI); if (fill) { g.fillStyle = fill; g.fill(); } if (c) { g.strokeStyle = c; g.lineWidth = 2; g.stroke(); } },
  text(g, x, y, s, c = INK, size = 14, al = "center") { g.fillStyle = c; g.font = size + "px system-ui,sans-serif"; g.textAlign = al; g.fillText(s, x, y); },
  arrow(g, x1, y1, x2, y2, c = INK, w = 3) { D.line(g, x1, y1, x2, y2, c, w); const a = Math.atan2(y2 - y1, x2 - x1); D.poly(g, [[x2, y2], [x2 - 11 * Math.cos(a - .4), y2 - 11 * Math.sin(a - .4)], [x2 - 11 * Math.cos(a + .4), y2 - 11 * Math.sin(a + .4)]], null, 0, c); },
  // courbes : series = [[points[x,y], couleur, nom]]
  plot(g, x, y, w, h, series, xl, yl, cursor) {
    const all = series.flatMap(s => s[0]).filter(p => isFinite(p[0]) && isFinite(p[1])); if (!all.length) return;
    let x0 = Math.min(...all.map(p => p[0])), x1 = Math.max(...all.map(p => p[0])), y0 = Math.min(0, ...all.map(p => p[1])), y1 = Math.max(0, ...all.map(p => p[1]));
    if (x1 === x0) x1 = x0 + 1; if (y1 === y0) y1 = y0 + 1; const pad = (y1 - y0) * .08; y1 += pad; if (y0 < 0) y0 -= pad;
    const X = v => x + (v - x0) / (x1 - x0) * w, Y = v => y + h - (v - y0) / (y1 - y0) * h;
    D.rect(g, x, y, w, h, "#0b1022", STEEL); D.line(g, x, Y(0), x + w, Y(0), MUTED, 1);
    series.forEach((s, i) => { D.poly(g, s[0].filter(p => isFinite(p[1])).map(p => [X(p[0]), Y(p[1])]), s[1], 2); if (s[2]) D.text(g, x + 8 + i * 150, y + 16, s[2], s[1], 13, "left"); });
    D.text(g, x + w, y + h + 16, xl, MUTED, 12, "right"); D.text(g, x, y - 6, yl, MUTED, 12, "left");
    D.text(g, x - 4, y + 10, fmt(y1, 2), MUTED, 11, "right"); D.text(g, x - 4, y + h, fmt(y0, 2), MUTED, 11, "right");
    D.text(g, x, y + h + 16, fmt(x0, 3), MUTED, 11, "left");
    if (cursor !== undefined && cursor >= x0 && cursor <= x1) D.line(g, X(cursor), y, X(cursor), y + h, GOLD, 2);
  }
};
