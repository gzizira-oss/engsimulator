// Relay logic: each rung is (branch OR branch...) in series with "tail" contacts, driving one output.
const INPUTS = ["S1", "S2", "S3", "S4", "SW1"], SENSORS = ["A0", "A1", "B0", "B1", "C0", "C1", "D0", "D1"];
const RELAYS = ["K1", "K2", "K3", "K4", "K5", "K6", "K7", "K8"], TIMERS = ["T1", "T2"];
const COILS = ["Y1", "Y2", "Y3", "Y4", "Y5", "Y6", "Y7", "Y8"], LAMPS = ["H1", "H2"];
const CONTACTS = [...INPUTS, ...SENSORS, ...RELAYS, ...TIMERS], OUTPUTS = [...COILS, ...RELAYS, ...TIMERS, ...LAMPS];
const newElec = () => ({ on: {}, t: {}, done: {} });
function contactClosed(c, st, input) {
  const [d, nc] = c;
  const v = RELAYS.includes(d) ? !!st.on[d] : TIMERS.includes(d) ? !!st.done[d] : !!input[d];
  return nc ? !v : v;
}
const rungLive = (r, st, input) => (!r.br.length || r.br.some(b => b.every(c => contactClosed(c, st, input)))) && r.tail.every(c => contactClosed(c, st, input));
// one scan: every rung is read from the previous state, then all outputs switch together
function scan(rungs, st, input, preset, h) {
  const next = {};
  rungs.forEach(r => { next[r.out] = next[r.out] || rungLive(r, st, input); });
  TIMERS.forEach(k => { st.t[k] = next[k] ? (st.t[k] || 0) + h : 0; st.done[k] = !!next[k] && st.t[k] >= (preset[k] || 2) - 1e-9; });
  st.on = next;
}
function sensorValues(comps, tagsOf) {
  const v = {};
  comps.forEach(c => { const n = tagsOf[c.id]; if (!n) return; v[n + "0"] = c.s.x <= .001; v[n + "1"] = c.s.x >= .999; });
  return v;
}
function driveValves(comps, on) {
  comps.forEach(c => {
    const man = c.s.manual, y1 = man === 4 || !!on[c.p.y14], y2 = man === 2 || !!on[c.p.y12];
    if (c.type === "v32s") c.s.on = !!man || !!on[c.p.coil];
    else if (c.type === "v52s") c.s.pos = man === 4 || on[c.p.coil] ? 4 : 2;
    else if (c.type === "v52d") { if (y1 && !y2) c.s.pos = 4; else if (y2 && !y1) c.s.pos = 2; }
    else if (c.type === "v53s") c.s.pos = y1 && !y2 ? 4 : y2 && !y1 ? 2 : 0;
  });
}
// one complete simulation step; fault = {dev} makes a sensor or coil dead
function electroStep(E, comps, lines, mem, rungs, st, pressed, preset, fault, h) {
  const input = Object.assign(sensorValues(comps, E.tags(comps)), pressed);
  if (fault && SENSORS.includes(fault)) input[fault] = false;
  scan(rungs, st, input, preset, h);
  const on = Object.assign({}, st.on);
  if (fault && COILS.includes(fault)) on[fault] = false;
  driveValves(comps, on);
  return { input, mem: E.step(comps, lines, mem, h) };
}
const no = d => [d, 0], nc = d => [d, 1];
const R = (out, br, tail) => ({ out, br: br || [], tail: tail || [] });
function circuit(list, links, rungs, preset) {
  return {
    comps: list.map(([type, x, y, p]) => ({ type, x, y, p: p || {} })),
    lines: links.map(l => l.split(" ").map(k => { const [i, p] = k.split("."); return "c" + i + "." + p; })),
    rungs, preset: preset || { T1: 2, T2: 2 }
  };
}
const ONE = (valve, p, rungs, preset) => circuit([["supply", 500, 560], ["dac", 500, 140], [valve, 505, 340, p]], valve === "v52d" || valve === "v52s" ? ["1.1 3.1", "3.4 2.A", "3.2 2.B"] : [], rungs, preset);
const TWO = rungs => circuit([["supply", 500, 560], ["dac", 250, 140], ["dac", 750, 140], ["v52d", 255, 340, { y14: "Y1", y12: "Y2" }], ["v52d", 755, 340, { y14: "Y3", y12: "Y4" }]], ["1.1 4.1", "1.1 5.1", "4.4 2.A", "4.2 2.B", "5.4 3.A", "5.2 3.B"], rungs);
const D2 = { y14: "Y1", y12: "Y2" };
const EEXAMPLES = {
  direct: ["Direct control: hold S1", () => ONE("v52s", { coil: "Y1" }, [R("Y1", [], [no("S1")])])],
  latch: ["Latching relay: S1 start, S2 stop", () => ONE("v52s", { coil: "Y1" }, [R("K1", [[no("S1")], [no("K1")]], [nc("S2")]), R("Y1", [], [no("K1")]), R("H1", [], [no("K1")])])],
  auto: ["Automatic reciprocation", () => ONE("v52d", D2, [R("K1", [[no("S1")], [no("K1")]], [nc("S2")]), R("Y1", [], [no("K1"), no("A0")]), R("Y2", [], [no("A1")])])],
  timer: ["Timed return (on-delay T1)", () => ONE("v52d", D2, [R("Y1", [], [no("S1"), no("A0")]), R("T1", [], [no("A1")]), R("Y2", [], [no("T1")])], { T1: 2, T2: 2 })],
  seq1: ["Sequence A+ B+ A- B-", () => TWO([R("Y1", [], [no("S1"), no("B0")]), R("Y3", [], [no("A1")]), R("Y2", [], [no("B1")]), R("Y4", [], [no("A0")])])],
  cascade: ["Sequence A+ B+ B- A- (cascade)", () => TWO([R("K1", [[no("S1"), no("A0")], [no("K1")]], [nc("B1")]), R("Y1", [], [no("K1")]), R("Y3", [], [no("K1"), no("A1")]), R("Y4", [], [nc("K1")]), R("Y2", [], [nc("K1"), no("B0")])])]
};
if (typeof module !== "undefined") module.exports = { newElec, scan, electroStep, rungLive, contactClosed, EEXAMPLES, COILS, SENSORS };
