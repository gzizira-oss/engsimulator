// Logic-level pneumatic engine: each net is supplied, exhausted or trapped.
const P = (name, ports, w, h, params) => ({ name, ports, w, h, params: params || {} });
const DEFS = {
  supply: P("Air supply", { 1: [0, -30] }, 50, 60),
  pb32: P("3/2 push button", { 2: [-10, -30], 1: [-10, 30] }, 110, 60),
  lv32: P("3/2 limit valve", { 2: [-10, -30], 1: [-10, 30] }, 110, 60, { cyl: ["Senses cylinder", "A"], end: ["At position", 0] }),
  v32s: P("3/2 solenoid valve", { 2: [-10, -30], 1: [-10, 30] }, 110, 60),
  v52s: P("5/2 solenoid valve", { 4: [-20, -30], 2: [10, -30], 1: [-5, 30] }, 140, 60),
  v52d: P("5/2 double solenoid valve", { 4: [-20, -30], 2: [10, -30], 1: [-5, 30] }, 140, 60, { y14: ["Coil for A side (port 4)", "Y1"], y12: ["Coil for B side (port 2)", "Y2"] }),
  v52p: P("5/2 double pilot valve", { 4: [-20, -30], 2: [10, -30], 1: [-5, 30], 14: [-70, 0], 12: [70, 0] }, 130, 60),
  v53s: P("5/3 solenoid valve", { 4: [-10, -30], 2: [10, -30], 1: [0, 30] }, 170, 60),
  sac: P("Single-acting cylinder", { A: [-60, 30] }, 170, 60, { speed: ["Full stroke time (s)", 1] }),
  dac: P("Double-acting cylinder", { A: [-60, 30], B: [60, 30] }, 170, 60, { speed: ["Full stroke time (s)", 1] }),
  owfc: P("One-way flow control", { 2: [0, -30], 1: [0, 30] }, 70, 60, { open: ["Opening (%)", 30] }),
  shuttle: P("Shuttle valve (OR)", { A: [0, -30], X: [-40, 10], Y: [40, 10] }, 70, 50),
  andv: P("Two-pressure valve (AND)", { A: [0, -30], X: [-40, 10], Y: [40, 10] }, 70, 50),
  gauge: P("Pressure gauge", { 1: [0, 30] }, 50, 60)
};
const isCyl = c => c.type === "sac" || c.type === "dac";
function initState(c) { c.s = { x: 0, on: false, pos: c.type === "v53s" ? 0 : 1 }; }
function newComp(type, x, y, id) { const p = {}; for (const k in DEFS[type].params) p[k] = DEFS[type].params[k][1]; const c = { id, type, x, y, p }; initState(c); return c; }
const tags = comps => { let n = 0; const m = {}; comps.forEach(c => { if (isCyl(c)) m[c.id] = String.fromCharCode(65 + n++); }); return m; };

// internal paths [from, to, restrictionFromTo, restrictionToFrom]; "S" = supply, "E" = exhaust
function paths(c, state) {
  const K = k => c.id + "." + k, both = (a, b) => [[a, b, 1, 1]];
  switch (c.type) {
    case "supply": return both("S", K(1));
    case "pb32": case "lv32": case "v32s": return c.s.on ? both(K(1), K(2)) : both(K(2), "E");
    case "v52s": case "v52p": case "v52d": return c.s.pos === 4 ? both(K(1), K(4)).concat(both(K(2), "E")) : both(K(1), K(2)).concat(both(K(4), "E"));
    case "v53s": return c.s.pos === 4 ? both(K(1), K(4)).concat(both(K(2), "E")) : c.s.pos === 2 ? both(K(1), K(2)).concat(both(K(4), "E")) : [];
    case "owfc": return [[K(1), K(2), 1, Math.max(.02, c.p.open / 100)]];
    case "shuttle": { const src = state[K("X")] === 1 ? "X" : state[K("Y")] === 1 ? "Y" : "X"; return both(K(src), K("A")); }
    case "andv": { const x = state[K("X")] === 1, y = state[K("Y")] === 1; return both(K(x && !y ? "Y" : "X"), K("A")); }
    default: return [];
  }
}

// widest path from a source: best[port] = largest opening reachable (air flows away from "S", toward "E")
function reach(adj, src, reverse) {
  const best = { [src]: 2 }, todo = [src];
  while (todo.length) {
    const u = todo.pop();
    (adj[u] || []).forEach(([v, fwd, back]) => { const w = Math.min(best[u], reverse ? back : fwd); if (w > (best[v] || 0)) { best[v] = w; todo.push(v); } });
  }
  return best;
}
function solve(comps, lines, prev) {
  let state = Object.assign({}, prev), sup, exh;
  for (let it = 0; it < 4; it++) {
    const adj = {}, add = (a, b, f, r) => { (adj[a] = adj[a] || []).push([b, f, r]); (adj[b] = adj[b] || []).push([a, r, f]); };
    lines.forEach(([a, b]) => add(a, b, 1, 1));
    comps.forEach(c => paths(c, state).forEach(p => add(...p)));
    sup = reach(adj, "S", false); exh = reach(adj, "E", true);
    const next = {};
    comps.forEach(c => Object.keys(DEFS[c.type].ports).forEach(k => { const id = c.id + "." + k; next[id] = sup[id] ? 1 : exh[id] ? 0 : (state[id] || 0); }));
    state = next;
  }
  return { state, sup, exh };
}

function step(comps, lines, mem, h) {
  const name = tags(comps);
  comps.forEach(c => {
    if (c.type !== "lv32") return;
    const cy = comps.find(k => isCyl(k) && name[k.id] === c.p.cyl);
    c.s.on = !!cy && (+c.p.end ? cy.s.x >= .999 : cy.s.x <= .001);
  });
  const r = solve(comps, lines, mem);
  comps.forEach(c => {
    const at = k => r.state[c.id + "." + k] || 0;
    if (c.type === "v52p") { if (at(14) && !at(12)) c.s.pos = 4; else if (at(12) && !at(14)) c.s.pos = 2; }
    if (!isCyl(c)) return;
    const A = c.id + ".A", B = c.id + ".B", T = Math.max(.05, +c.p.speed);
    let v = 0;
    if (c.type === "sac") v = r.sup[A] ? r.sup[A] : r.exh[A] ? -r.exh[A] : 0;
    else if (r.sup[A] && !r.sup[B] && r.exh[B]) v = Math.min(r.sup[A], r.exh[B]);
    else if (r.sup[B] && !r.sup[A] && r.exh[A]) v = -Math.min(r.sup[B], r.exh[A]);
    c.s.x = Math.min(1, Math.max(0, c.s.x + Math.min(1, Math.max(-1, v)) * h / T));
  });
  return r.state;
}
if (typeof module !== "undefined") module.exports = { DEFS, newComp, initState, step, solve, tags };
