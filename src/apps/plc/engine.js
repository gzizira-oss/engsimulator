/* PLC scan: each rung is a set of parallel branches of series contacts, driving one output. */
const PLC_INPUTS = ["I0.0", "I0.1", "I0.2", "I0.3"], PLC_OUTPUTS = ["Q0.0", "Q0.1", "Q0.2", "Q0.3"];
const PLC_BITS = ["M0", "M1", "M2", "M3"], PLC_TIMERS = ["T0", "T1", "T2", "T3"], PLC_COUNTERS = ["C0", "C1"];
const PLC_CONTACTS = PLC_INPUTS.concat(PLC_OUTPUTS, PLC_BITS, PLC_TIMERS, PLC_COUNTERS);
const PLC_KINDS = { OUT: "Coil", SET: "Set (latch)", RES: "Reset", TON: "On-delay timer", CTU: "Up counter" };
const plcTargets = kind => kind === "TON" ? PLC_TIMERS : kind === "CTU" ? PLC_COUNTERS : kind === "RES" ? PLC_OUTPUTS.concat(PLC_BITS, PLC_TIMERS, PLC_COUNTERS) : PLC_OUTPUTS.concat(PLC_BITS);

function plcState() { return { bit: {}, acc: {}, edge: {}, power: [] }; }

function plcScan(rungs, s, inputs, dt) {
  PLC_INPUTS.forEach(a => s.bit[a] = !!inputs[a]);
  rungs.forEach((rung, i) => {
    const branches = rung.branches.map(b => { let live = true; return b.map(c => (live = live && (c.nc ? !s.bit[c.a] : !!s.bit[c.a]))); });
    const on = rung.branches.some((b, k) => b.length === 0 || branches[k][b.length - 1]);
    s.power[i] = { on, branches };
    const o = rung.out;
    if (o.t === "OUT") s.bit[o.a] = on;
    else if (o.t === "SET") { if (on) s.bit[o.a] = true; }
    else if (o.t === "RES") { if (on) { s.bit[o.a] = false; s.acc[o.a] = 0; } }
    else if (o.t === "TON") { s.acc[o.a] = on ? Math.min(o.preset, (s.acc[o.a] || 0) + dt) : 0; s.bit[o.a] = on && s.acc[o.a] >= o.preset - 1e-9; }
    else if (o.t === "CTU") {
      if (on && !s.edge[i]) s.acc[o.a] = (s.acc[o.a] || 0) + 1;
      s.edge[i] = on;
      s.bit[o.a] = (s.acc[o.a] || 0) >= o.preset;
    }
  });
  return s;
}

const plcNo = a => ({ a, nc: false }), plcNc = a => ({ a, nc: true });
const plcRung = (branches, t, a, preset) => ({ branches, out: { t, a, preset: preset || (t === "CTU" ? 5 : 2) } });
const PLC_EXAMPLES = {
  "Motor start / stop": [plcRung([[plcNo("I0.0"), plcNc("I0.1")], [plcNo("Q0.0"), plcNc("I0.1")]], "OUT", "Q0.0"), plcRung([[plcNc("Q0.0")]], "OUT", "Q0.1")],
  "Delayed start": [plcRung([[plcNo("I0.0")]], "TON", "T0", 3), plcRung([[plcNo("T0")]], "OUT", "Q0.0")],
  "Flashing lamp": [plcRung([[plcNo("I0.0"), plcNc("T1")]], "TON", "T0", 1), plcRung([[plcNo("T0")]], "TON", "T1", 1), plcRung([[plcNo("T0")]], "OUT", "Q0.0")],
  "Parts counter": [plcRung([[plcNo("I0.0")]], "CTU", "C0", 5), plcRung([[plcNo("C0")]], "OUT", "Q0.0"), plcRung([[plcNo("I0.1")]], "RES", "C0")],
  "Traffic light": [plcRung([[plcNo("I0.0"), plcNc("T2")]], "TON", "T0", 4), plcRung([[plcNo("T0")]], "TON", "T1", 1.5), plcRung([[plcNo("T1")]], "TON", "T2", 4),
    plcRung([[plcNo("I0.0"), plcNc("T0")]], "OUT", "Q0.0"), plcRung([[plcNo("T0"), plcNc("T1")]], "OUT", "Q0.1"), plcRung([[plcNo("T1")]], "OUT", "Q0.2")]
};
if (typeof module !== "undefined") module.exports = { plcState, plcScan, plcTargets, PLC_EXAMPLES, PLC_INPUTS };
