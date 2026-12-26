/* Pin-jointed plane truss, direct stiffness method. Units: m, kN, mm².
   model = { nodes: [[x, y]], members: [[i, j]], supports: {node: "pin" | "roller"}, loads: {node: [Fx, Fy]} }, y upwards. */
const TR_E = 210000; // structural steel, N/mm²
const TR_TUBES = [[42.4, 3.2], [60.3, 4], [88.9, 5], [114.3, 6.3], [168.3, 8]]; // circular hollow sections: outer diameter x wall, mm
function trSection([d, t]) { const di = d - 2 * t; return { name: `${d} × ${t}`, area: Math.PI / 4 * (d * d - di * di), inertia: Math.PI / 64 * (d ** 4 - di ** 4) }; }
function trGauss(K, f) {
  const n = f.length, A = K.map((r, i) => [...r, f[i]]), scale = Math.max(1, ...K.map((r, i) => Math.abs(r[i])));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < scale * 1e-9) return null;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = c + 1; r < n; r++) { const m = A[r][c] / A[c][c]; if (m) for (let k = c; k <= n; k++) A[r][k] -= m * A[c][k]; }
  }
  const x = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = A[r][n]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; }
  return x;
}
function trSolve(model, tube, yield_ = 235) {
  const { nodes, members, supports, loads } = model, sec = trSection(tube), n = nodes.length * 2;
  if (!members.length) return { error: "Add members between the joints." };
  if (!Object.keys(supports).length) return { error: "Add supports: a pin and a roller." };
  const K = Array.from({ length: n }, () => Array(n).fill(0)), F = Array(n).fill(0);
  const geo = members.map(([i, j]) => { const dx = nodes[j][0] - nodes[i][0], dy = nodes[j][1] - nodes[i][1], L = Math.hypot(dx, dy); return { L, c: dx / L, s: dy / L, dof: [2 * i, 2 * i + 1, 2 * j, 2 * j + 1] }; });
  geo.forEach(({ L, c, s, dof }) => {
    const k = TR_E * sec.area / (L * 1000) / 1000, v = [-c, -s, c, s]; // kN per mm
    dof.forEach((a, p) => dof.forEach((b, q) => K[a][b] += k * v[p] * v[q]));
  });
  Object.entries(loads).forEach(([i, [fx, fy]]) => { F[2 * i] += fx; F[2 * i + 1] += fy; });
  const fixed = new Set();
  Object.entries(supports).forEach(([i, type]) => { if (type === "pin") fixed.add(2 * i); fixed.add(2 * i + 1); });
  const free = [...Array(n).keys()].filter(d => !fixed.has(d));
  const u = trGauss(free.map(a => free.map(b => K[a][b])), free.map(a => F[a]));
  if (!u) return { error: "Unstable structure: it can move freely. Triangulate it, or check the supports." };
  const disp = Array(n).fill(0); free.forEach((d, i) => disp[d] = u[i]);
  const reactions = {};
  Object.keys(supports).forEach(i => reactions[i] = [2 * i, 2 * i + 1].map(d => fixed.has(d) ? K[d].reduce((s, k, b) => s + k * disp[b], 0) - F[d] : 0));
  const result = geo.map(({ L, c, s, dof }) => {
    const [a, b, d, e] = dof.map(x => disp[x]), force = TR_E * sec.area / (L * 1000) * ((d - a) * c + (e - b) * s) / 1000;
    const squash = sec.area * yield_ / 1000, euler = Math.PI ** 2 * TR_E * sec.inertia / (L * 1000) ** 2 / 1000;
    const limit = force < 0 ? Math.min(squash, euler) : squash;
    return { force: Math.abs(force) < 1e-7 ? 0 : force, length: L, stress: force * 1000 / sec.area, use: Math.abs(force) / limit, buckling: force < -1e-7 && euler < squash };
  });
  const sag = Math.max(...nodes.map((_, i) => Math.hypot(disp[2 * i], disp[2 * i + 1])));
  const weight = geo.reduce((s, g) => s + g.L, 0) * sec.area * 7850e-6;
  return { members: result, reactions, disp, sag, weight, section: sec };
}
function trPreset(name, load = 20) {
  const model = { nodes: [], members: [], supports: {}, loads: {} }, P = 6, W = 2, H = 2;
  const node = (x, y) => model.nodes.push([x, y]) - 1, bar = (i, j) => model.members.push([i, j]);
  if (name === "blank") return model;
  if (name === "roof") {
    const b = [0, 3, 6, 9, 12].map(x => node(x, 0)), l = node(3, 1.5), apex = node(6, 3), r = node(9, 1.5);
    [[b[0], b[1]], [b[1], b[2]], [b[2], b[3]], [b[3], b[4]], [b[0], l], [l, apex], [apex, r], [r, b[4]], [b[1], l], [l, b[2]], [b[2], apex], [b[2], r], [r, b[3]]].forEach(m => bar(...m));
    model.supports = { [b[0]]: "pin", [b[4]]: "roller" }; [l, apex, r].forEach(i => model.loads[i] = [0, -load]);
    return model;
  }
  const bottom = Array.from({ length: P + 1 }, (_, i) => node(i * W, 0));
  const top = name === "warren" ? Array.from({ length: P }, (_, i) => node(i * W + W / 2, H)) : Array.from({ length: P - 1 }, (_, i) => node((i + 1) * W, H));
  bottom.slice(1).forEach((n, i) => bar(bottom[i], n)); top.slice(1).forEach((n, i) => bar(top[i], n));
  if (name === "warren") top.forEach((t, i) => { bar(bottom[i], t); bar(t, bottom[i + 1]); });
  else {
    bar(bottom[0], top[0]); bar(top[P - 2], bottom[P]);
    top.forEach((t, i) => bar(t, bottom[i + 1]));
    for (let i = 0; i < P - 2; i++) { const left = i < (P - 2) / 2, inward = name === "pratt" ? left : !left; inward ? bar(top[i], bottom[i + 2]) : bar(bottom[i + 1], top[i + 1]); }
  }
  model.supports = { [bottom[0]]: "pin", [bottom[P]]: "roller" };
  bottom.slice(1, -1).forEach(i => model.loads[i] = [0, -load]);
  return model;
}
if (typeof module !== "undefined") module.exports = { trSolve, trPreset, trSection, TR_TUBES, TR_E };
