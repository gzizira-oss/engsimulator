const res_ = (g, x1, x2, y, label) => { D.rect(g, x1, y - 14, x2 - x1, 28, "#0b1022"); D.text(g, (x1 + x2) / 2, y - 24, label); };

const flow = (g, pts, t, s) => { const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), L = seg.reduce((a, b) => a + b, 0); for (let d = 0; d < L - 20; d += 40) { let u = (d + t * s) % L, i = 0; while (i < seg.length - 1 && u > seg[i]) u -= seg[i++]; const a = pts[i], b = pts[i + 1], f = seg[i] ? u / seg[i] : 0; D.circle(g, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 4, GOLD, null); } };

const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2, 10];

const e12up = R => { const d = 10 ** Math.floor(Math.log10(R)); return +(E12.find(x => x * d >= R * .999999) * d).toPrecision(2); };

const ohms = R => R >= 1e6 ? fmt(R / 1e6) + " MΩ" : R >= 1000 ? fmt(R / 1000) + " kΩ" : fmt(R) + " Ω";

const COL = [["Black", "#111111"], ["Brown", "#7a4a22"], ["Red", "#d32f2f"], ["Orange", "#f57c00"], ["Yellow", "#f9d71c"], ["Green", "#2e7d32"], ["Blue", "#1e63c4"], ["Violet", "#7b3fa0"], ["Gray", "#8a8a8a"], ["White", "#ffffff"]];

const TOL = { 1: ["Brown ±1%", "#7a4a22"], 2: ["Red ±2%", "#d32f2f"], 5: ["Gold ±5%", "#c9a227"], 10: ["Silver ±10%", "#c0c4c8"] };

const digits = COL.map((c, i) => [i, c[0] + " (" + i + ")"]);

const GATES = { AND: (a, b) => a & b, OR: (a, b) => a | b, "NAND": (a, b) => 1 - (a & b), "NOR": (a, b) => 1 - (a | b), "XOR": (a, b) => a ^ b, "NOT (input A)": a => 1 - a };
