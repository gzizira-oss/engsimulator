/* ===== MOTEUR DE CALCUL (sans DOM) =====
   Unités SI : pression Pa, débit m3/s, longueur m.
   Modèle : noeuds compressibles + conductances linéaires, Euler implicite. */
const BAR = 1e5, LPM = 1 / 60000, BULK = 1.4e9, V_LINE = 0.3e-3;
const G_VALVE = 2e-9, G_LEAK = 1e-15, P_SAFE = 400 * BAR;

const DEFS = {
  pump:   { name: "Pump", ports: { P: [0, -40] }, w: 70, h: 80, params: { q: ["Flow (L/min)", 30, 0, 300], etav: ["Volumetric efficiency at 200 bar, 40 °C (%)", 100, 50, 100],
                      temp: ["Oil temperature, whole circuit (°C)", 40, 0, 100] } },
  relief: { name: "Relief valve", ports: { P: [0, -40], T: [0, 40] }, w: 60, h: 80, params: { set: ["Setting (bar)", 150, 5, 350] } },
  tank:   { name: "Tank", ports: { T: [0, -20] }, w: 50, h: 40, params: {} },
  dcv43:  { name: "4/3 directional valve", ports: { A: [-10, -40], B: [10, -40], P: [-10, 40], T: [10, 40] }, w: 150, h: 80,
            params: {}, center: "ferme" },
  dcv42:  { name: "4/2 directional valve", ports: { A: [-10, -40], B: [10, -40], P: [-10, 40], T: [10, 40] }, w: 100, h: 80, params: {} },
  cyl:    { name: "Double-acting cylinder", ports: { A: [-70, 40], B: [70, 40] }, w: 180, h: 80,
            params: { bore: ["Bore (mm)", 63, 16, 320], rod: ["Rod (mm)", 36, 8, 250], stroke: ["Stroke (mm)", 500, 20, 5000],
                      load: ["Load against extension (kN)", 10, -500, 500], mass: ["Moving mass (kg)", 200, 1, 50000],
                      leak: ["Piston leakage at 100 bar, 40 °C (L/min)", 0, 0, 20] } },
  motor:  { name: "Hydraulic motor", ports: { A: [0, -40], B: [0, 40] }, w: 70, h: 80,
            params: { disp: ["Displacement (cm³/rev)", 50, 2, 2000], torque: ["Load torque (N·m)", 40, 0, 5000],
            leak: ["Internal leakage at 100 bar, 40 °C (L/min)", 0, 0, 20] } },
  throttle: { name: "Throttle valve", ports: { A: [0, 40], B: [0, -40] }, w: 50, h: 80, params: { open: ["Opening (%)", 30, 0, 100] } },
  owfc:   { name: "One-way flow control", ports: { A: [0, 40], B: [0, -40] }, w: 80, h: 80, params: { open: ["Opening (%)", 25, 0, 100] } },
  check:  { name: "Check valve", ports: { A: [0, 30], B: [0, -30] }, w: 50, h: 60, params: { crack: ["Cracking pressure (bar)", 0.5, 0, 50] } },
  pcheck: { name: "Pilot-operated check valve", ports: { A: [0, 40], B: [0, -40], X: [-40, 0] }, w: 70, h: 80,
            params: { ratio: ["Pilot ratio", 3, 1, 10] } },
  shut:   { name: "Shut-off valve", ports: { A: [0, 30], B: [0, -30] }, w: 50, h: 60, params: {} },
  accum:  { name: "Accumulator", ports: { A: [0, 30] }, w: 50, h: 70, params: { v0: ["Volume (L)", 4, 0.1, 100], p0: ["Precharge (bar)", 60, 1, 300] } },
  seqv:   { name: "Counterbalance valve", ports: { A: [0, 40], B: [0, -40] }, w: 80, h: 80, params: { set: ["Setting (bar)", 100, 5, 350] } },
  seq:    { name: "Sequence valve", ports: { A: [0, 40], B: [0, -40] }, w: 80, h: 80, params: { set: ["Setting (bar)", 100, 5, 350] } },
  fmeter: { name: "Flow meter", ports: { A: [0, 30], B: [0, -30] }, w: 56, h: 60, params: {} },
  gauge:  { name: "Pressure gauge", ports: { P: [0, 30] }, w: 56, h: 60, params: {} }
};

/* ISO VG 46 oil: Walther equation (ASTM D341) through 46 cSt at 40 °C and 6.8 cSt at 100 °C */
function viscosity(tempC) {
  const w = v => Math.log10(Math.log10(v + 0.7)), t = c => Math.log10(c + 273.15);
  const B = (w(46) - w(6.8)) / (t(100) - t(40)), A = w(46) + B * t(40);
  return Math.pow(10, Math.pow(10, A - B * t(tempC))) - 0.7;
}

function newComp(type, x, y, id) {
  const d = DEFS[type], c = { id, type, x, y, p: {} };
  for (const k in d.params) c.p[k] = d.params[k][1];
  if (type === "dcv43") { c.pos = 0; c.center = "ferme"; c.auto = false; }
  if (type === "dcv42") c.pos = 0;
  if (type === "shut") c.open = true;
  return c;
}
function initState(c) {
  c.s = { x: 0, v: 0, w: 0, angle: 0, flow: 0, open: false };
}
function areas(c) {
  const D = c.p.bore / 1000, d = Math.min(c.p.rod, c.p.bore - 2) / 1000;
  const A = Math.PI * D * D / 4;
  return { A, B: A - Math.PI * d * d / 4 };
}
function valvePaths(c) {
  if (c.type === "dcv42") return c.pos === 1 ? [["P", "B"], ["A", "T"]] : [["P", "A"], ["B", "T"]];
  if (c.pos === -1) return [["P", "A"], ["B", "T"]];
  if (c.pos === 1) return [["P", "B"], ["A", "T"]];
  return { ferme: [], tandem: [["P", "T"]], ouvert: [["P", "T"], ["A", "T"], ["B", "T"]], flottant: [["A", "T"], ["B", "T"]] }[c.center];
}

/* Regroupe les ports reliés par des conduites en noeuds */
function buildNet(comps, lines) {
  const parent = {};
  const find = k => parent[k] === k ? k : (parent[k] = find(parent[k]));
  comps.forEach(c => Object.keys(DEFS[c.type].ports).forEach(p => parent[c.id + "." + p] = c.id + "." + p));
  lines.forEach(([a, b]) => { if (a in parent && b in parent) parent[find(a)] = find(b); });
  const ids = {}, map = {}; let n = 0;
  for (const k in parent) { const r = find(k); if (!(r in ids)) ids[r] = n++; map[k] = ids[r]; }
  const fixed = new Array(n).fill(false);
  comps.forEach(c => {
    if (c.type === "tank") fixed[map[c.id + ".T"]] = true;
  });
  return { n, map, fixed, P: new Array(n).fill(0) };
}

function solveLinear(M, r) {
  const n = r.length;
  for (let k = 0; k < n; k++) {
    let m = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[m][k])) m = i;
    [M[k], M[m]] = [M[m], M[k]]; [r[k], r[m]] = [r[m], r[k]];
    const piv = M[k][k] || 1e-30;
    for (let i = k + 1; i < n; i++) {
      const f = M[i][k] / piv;
      if (!f) continue;
      for (let j = k; j < n; j++) M[i][j] -= f * M[k][j];
      r[i] -= f * r[k];
    }
  }
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = r[i];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = s / (M[i][i] || 1e-30);
  }
  return x;
}

/* Un pas de temps h. Met à jour net.P et les états ; renvoie les débits aux ports. */
function step(comps, net, h) {
  const { n, map, fixed } = net, old = net.P;
  const movers = comps.filter(c => c.type === "cyl" || c.type === "motor");
  const N = n + movers.length, at = (c, p) => map[c.id + "." + p];
  const guess = old.slice(), flags = {};
  movers.forEach(c => flags[c.id] = { lim: null, dir: Math.sign(c.type === "cyl" ? 0 : c.s.w), hold: false });
  let x, links;
  /* les fuites laminaires varient comme l'inverse de la viscosité */
  const pump = comps.find(c => c.type === "pump"), hot = pump ? viscosity(40) / viscosity(pump.p.temp ?? 40) : 1;

  for (let it = 0; it < 25; it++) {
    const M = Array.from({ length: N }, () => new Array(N).fill(0)), r = new Array(N).fill(0);
    links = [];
    const cap = new Array(n).fill(V_LINE / BULK);
    comps.forEach(c => {
      if (c.type !== "cyl") return;
      const a = areas(c), L = c.p.stroke / 1000;
      cap[at(c, "A")] += a.A * (c.s.x + 0.01) / BULK;
      cap[at(c, "B")] += a.B * (L - c.s.x + 0.01) / BULK;
    });
    comps.forEach(c => {
      if (c.type !== "accum") return;
      const P0 = c.p.p0 * BAR + 101325, P = old[at(c, "A")] + 101325;
      if (P >= P0 - BAR) cap[at(c, "A")] += c.p.v0 / 1000 * P0 / (Math.max(P, P0) ** 2);
    });
    for (let i = 0; i < n; i++) { M[i][i] += cap[i] / h; r[i] += cap[i] / h * old[i]; }

    /* débit de a vers b = G*(pa - pb - seuil) ; a = -1 : bâche à 0 bar */
    const link = (a, b, G, off, owner, pa, pb) => {
      off = off || 0;
      if (a >= 0) { M[a][a] += G; if (b >= 0) M[a][b] -= G; r[a] += G * off; }
      if (b >= 0) { M[b][b] += G; if (a >= 0) M[b][a] -= G; r[b] -= G * off; }
      if (owner) links.push({ a, b, G, off, owner, pa, pb });
    };
    const oneWay = (a, b, crack, owner, pa, pb, G) => {
      const open = (a < 0 ? 0 : guess[a]) - (b < 0 ? 0 : guess[b]) > crack;
      link(a, b, open ? (G || G_VALVE) : G_LEAK, open ? crack : 0, owner, pa, pb);
      return open;
    };

    comps.forEach(c => {
      const t = c.type;
      if (t === "pump") {
        const o = at(c, "P");
        r[o] += c.p.q * LPM * (c.fault ? 0.7 : 1);
        if (c.fault) link(o, -1, 2e-11);
        const slip = c.p.q * LPM * (1 - (c.p.etav ?? 100) / 100) / (200 * BAR) * hot;
        if (slip) link(o, -1, slip, 0, c, "P", "drain");
        oneWay(o, -1, P_SAFE);
        oneWay(-1, o, 0.8 * BAR);
      } else if (t === "relief") {
        c.s.open = oneWay(at(c, "P"), at(c, "T"), c.p.set * BAR * (c.fault ? 0.35 : 1), c, "P", "T");
      } else if (t === "dcv43" || t === "dcv42") {
        valvePaths(c.fault ? Object.assign({}, c, { pos: 0 }) : c).forEach(([p, q]) => link(at(c, p), at(c, q), G_VALVE, 0, c, p, q));
      } else if (t === "throttle" || t === "owfc") {
        const G = Math.max(G_VALVE * Math.pow(c.p.open / 100, 2), G_LEAK);
        link(at(c, "A"), at(c, "B"), G, 0, c, "A", "B");
        if (t === "owfc") oneWay(at(c, "A"), at(c, "B"), 0.5 * BAR, c, "A", "B");
      } else if (t === "seqv") {
        c.s.open = oneWay(at(c, "A"), at(c, "B"), c.p.set * BAR, c, "A", "B");
        oneWay(at(c, "B"), at(c, "A"), 0.5 * BAR, c, "B", "A");
      } else if (t === "seq") {
        const a = at(c, "A"), b = at(c, "B");
        c.s.open = oneWay(a, b, Math.max(0, c.p.set * BAR - guess[b]), c, "A", "B");
        oneWay(b, a, 0.5 * BAR, c, "B", "A");
      } else if (t === "fmeter") {
        link(at(c, "A"), at(c, "B"), 4 * G_VALVE, 0, c, "A", "B");
      } else if (t === "cyl" && c.fault) {
        link(at(c, "A"), at(c, "B"), 3e-11);
      } else if (t === "check") {
        oneWay(at(c, "A"), at(c, "B"), c.p.crack * BAR, c, "A", "B");
      } else if (t === "pcheck") {
        const a = at(c, "A"), b = at(c, "B"), X = at(c, "X");
        const piloted = guess[X] * c.p.ratio > Math.max(guess[b], 0) + 5 * BAR;
        c.s.open = piloted;
        if (piloted) link(a, b, G_VALVE, 0, c, "A", "B");
        else oneWay(a, b, 0.5 * BAR, c, "A", "B");
      } else if (t === "shut") {
        link(at(c, "A"), at(c, "B"), c.open ? 4 * G_VALVE : G_LEAK, 0, c, "A", "B");
      }
    });
    comps.forEach(c => {
      if ((c.type === "cyl" || c.type === "motor") && c.p.leak) link(at(c, "A"), at(c, "B"), c.p.leak * LPM / (100 * BAR) * hot, 0, c, "A", "B");
    });
    /* anti-cavitation : aspiration depuis la bâche sous -0,8 bar */
    for (let i = 0; i < n; i++) if (!fixed[i]) oneWay(-1, i, 0.8 * BAR);

    movers.forEach((c, k) => {
      const j = n + k, f = flags[c.id];
      if (c.type === "cyl") {
        const a = at(c, "A"), b = at(c, "B"), S = areas(c), m = c.p.mass, damp = 4000;
        M[a][j] += S.A; M[b][j] -= S.B;
        if (f.lim !== null) { M[j][j] = 1; r[j] = (f.lim - c.s.x) / h; }
        else {
          M[j][j] = m / h + damp; M[j][a] -= S.A; M[j][b] += S.B;
          r[j] = m / h * c.s.v - c.p.load * 1000;
        }
      } else {
        const a = at(c, "A"), b = at(c, "B"), D = c.p.disp * 1e-6 / (2 * Math.PI), J = 0.2, damp = 0.05;
        M[a][j] += D; M[b][j] -= D;
        if (f.hold) { M[j][j] = 1; r[j] = 0; }
        else {
          M[j][j] = J / h + damp; M[j][a] -= D; M[j][b] += D;
          r[j] = J / h * c.s.w - f.dir * c.p.torque;
        }
      }
    });

    /* noeuds de réservoir : pression imposée nulle */
    for (let i = 0; i < n; i++) if (fixed[i]) { M[i].fill(0); M[i][i] = 1; r[i] = 0; }
    x = solveLinear(M, r);

    let changed = false;
    for (let i = 0; i < n; i++) {
      if (Math.abs(x[i] - guess[i]) > 0.2 * BAR) changed = true;
      guess[i] = x[i];
    }
    movers.forEach((c, k) => {
      const f = flags[c.id], v = x[n + k];
      if (c.type === "cyl") {
        const L = c.p.stroke / 1000, nx = c.s.x + h * v;
        if (f.lim === null && (nx > L + 1e-12 || nx < -1e-12)) { f.lim = nx > L ? L : 0; changed = true; }
      } else {
        const drive = (x[at(c, "A")] - x[at(c, "B")]) * c.p.disp * 1e-6 / (2 * Math.PI);
        if (Math.abs(c.s.w) < 1e-6) {
          if (!f.dir && !f.hold) {
            if (Math.abs(drive) <= c.p.torque) f.hold = true; else f.dir = Math.sign(drive);
            changed = true;
          }
        } else if (!f.hold && f.dir && v * f.dir < 0) { f.hold = true; changed = true; }
      }
    });
    if (!changed && it > 0) break;
  }

  net.P = x.slice(0, n);
  const flows = {};
  const add = (k, q) => flows[k] = (flows[k] || 0) + q; // débit sortant du composant vers la conduite
  links.forEach(l => {
    const Q = l.G * ((l.a < 0 ? 0 : x[l.a]) - (l.b < 0 ? 0 : x[l.b]) - l.off);
    add(l.owner.id + "." + l.pa, -Q); add(l.owner.id + "." + l.pb, Q);
  });
  comps.forEach(c => { if (c.type === "pump") add(c.id + ".P", c.p.q * LPM); });
  movers.forEach((c, k) => {
    const v = x[n + k];
    if (c.type === "cyl") {
      const S = areas(c), L = c.p.stroke / 1000;
      c.s.x = Math.min(L, Math.max(0, c.s.x + h * v));
      c.s.v = flags[c.id].lim !== null ? 0 : v;
      add(c.id + ".A", -S.A * v); add(c.id + ".B", S.B * v);
    } else {
      const D = c.p.disp * 1e-6 / (2 * Math.PI);
      c.s.w = v; c.s.angle += v * h;
      add(c.id + ".A", -D * v); add(c.id + ".B", D * v);
    }
  });
  /* distributeur en cycle automatique : inversion aux fins de course */
  comps.forEach(c => {
    if (c.type !== "dcv43" || !c.auto) return;
    const cy = comps.find(k => k.type === "cyl");
    if (!cy) return;
    if (c.pos === 0) c.pos = -1;
    if (cy.s.x >= cy.p.stroke / 1000 - 1e-6) c.pos = 1;
    else if (cy.s.x <= 1e-6) c.pos = -1;
  });
  return flows;
}
if (typeof module !== "undefined") module.exports = { DEFS, newComp, initState, areas, buildNet, step, viscosity, BAR, LPM };
