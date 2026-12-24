/* DC circuit solver (nodal analysis). A part joins two grid points "x,y". */
const DC_PARTS = { wire: { name: "Wire" }, battery: { name: "Battery", unit: "V", val: 12 }, resistor: { name: "Resistor", unit: "Ω", val: 100 }, lamp: { name: "Lamp", unit: "Ω", val: 48 }, switch: { name: "Switch" } };
const DC_WIRE = 1e-3, DC_INTERNAL = 0.1;

function dcSolve(parts) {
  const names = [...new Set(parts.flatMap(p => [p.a, p.b]))], n = names.length, at = k => names.indexOf(k);
  const G = names.map((_, i) => names.map((__, j) => (i === j ? 1e-9 : 0))), I = names.map(() => 0);
  const resistance = p => p.type === "wire" ? DC_WIRE : p.type === "switch" ? (p.closed ? DC_WIRE : Infinity) : p.type === "battery" ? DC_INTERNAL : p.val;
  for (const p of parts) {
    const g = 1 / resistance(p), a = at(p.a), b = at(p.b);
    if (!g) continue;
    G[a][a] += g; G[b][b] += g; G[a][b] -= g; G[b][a] -= g;
    /* battery: a is the minus end, b the plus end */
    if (p.type === "battery") { I[b] += p.val * g; I[a] -= p.val * g; }
  }
  for (let c = 0; c < n; c++) {
    let m = c; for (let r = c + 1; r < n; r++) if (Math.abs(G[r][c]) > Math.abs(G[m][c])) m = r;
    [G[c], G[m]] = [G[m], G[c]]; [I[c], I[m]] = [I[m], I[c]];
    for (let r = c + 1; r < n; r++) { const f = G[r][c] / G[c][c]; if (!f) continue; for (let k = c; k < n; k++) G[r][k] -= f * G[c][k]; I[r] -= f * I[c]; }
  }
  const V = names.map(() => 0);
  for (let r = n - 1; r >= 0; r--) { let s = I[r]; for (let k = r + 1; k < n; k++) s -= G[r][k] * V[k]; V[r] = s / G[r][r]; }
  return parts.map(p => {
    const drop = V[at(p.a)] - V[at(p.b)];
    /* current is positive from a to b; in a battery it flows from minus to plus when it supplies */
    const i = p.type === "battery" ? (drop + p.val) / DC_INTERNAL : drop / resistance(p);
    const v = Math.abs(drop), clean = x => Math.abs(x) < 1e-6 ? 0 : x;
    return { i: clean(i), v: clean(v), p: clean(v * Math.abs(i)) };
  });
}

const dcPart = (type, x1, y1, x2, y2, extra) => Object.assign({ type, a: x1 + "," + y1, b: x2 + "," + y2, val: DC_PARTS[type].val, closed: false }, extra);
/* rectangle loop: battery on the left, the given parts along the top, wires elsewhere */
const dcLoop = top => [dcPart("wire", 1, 1, 1, 2), dcPart("battery", 1, 3, 1, 2), ...top.map((t, i) => dcPart(t, 1 + i, 1, 2 + i, 1)), ...Array.from({ length: 5 - top.length }, (_, i) => dcPart("wire", 1 + top.length + i, 1, 2 + top.length + i, 1)), dcPart("wire", 6, 1, 6, 2), dcPart("wire", 6, 2, 6, 3), ...[1, 2, 3, 4, 5].map(x => dcPart("wire", x, 3, x + 1, 3))];
const DC_EXAMPLES = {
  "Lamp and switch": dcLoop(["switch", "lamp"]),
  "Series resistors": dcLoop(["resistor", "resistor", "resistor"]),
  "Parallel lamps": [dcPart("wire", 1, 1, 1, 2), dcPart("battery", 1, 3, 1, 2), dcPart("switch", 1, 1, 2, 1), dcPart("wire", 2, 1, 3, 1), dcPart("wire", 3, 1, 4, 1), dcPart("wire", 4, 1, 5, 1),
    dcPart("lamp", 3, 1, 3, 2), dcPart("wire", 3, 2, 3, 3), dcPart("lamp", 5, 1, 5, 2), dcPart("wire", 5, 2, 5, 3), ...[1, 2, 3, 4].map(x => dcPart("wire", x, 3, x + 1, 3))]
};
if (typeof module !== "undefined") module.exports = { dcSolve, dcPart, DC_EXAMPLES };
