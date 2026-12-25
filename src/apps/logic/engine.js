/* Logic circuit: nodes {id,type,x,y,on}, wires {from,to,pin}. Values are relaxed until stable, so latches work. */
const LG_TYPES = { IN: { name: "Switch", pins: 0 }, OUT: { name: "Lamp", pins: 1 }, NOT: { name: "NOT", pins: 1 }, AND: { name: "AND", pins: 2 }, OR: { name: "OR", pins: 2 }, NAND: { name: "NAND", pins: 2 }, NOR: { name: "NOR", pins: 2 }, XOR: { name: "XOR", pins: 2 } };
const lgGate = (type, a, b) => type === "NOT" ? !a : type === "AND" ? a && b : type === "OR" ? a || b : type === "NAND" ? !(a && b) : type === "NOR" ? !(a || b) : type === "XOR" ? a !== b : a;

/* values: previous state by node id (kept between calls so that a latch remembers) */
function lgSolve(nodes, wires, values = {}) {
  for (let pass = 0; pass <= nodes.length + 2; pass++) {
    let changed = false;
    for (const n of nodes) {
      const pin = k => { const w = wires.find(w => w.to === n.id && w.pin === k); return w ? !!values[w.from] : false; };
      const v = n.type === "IN" ? !!n.on : !!lgGate(n.type, pin(0), pin(1));
      if (values[n.id] !== v) { values[n.id] = v; changed = true; }
    }
    if (!changed) return { values, stable: true };
  }
  return { values, stable: false };
}
function lgFeedback(nodes, wires) {
  const state = {};
  const visit = id => { if (state[id] === 1) return true; if (state[id] === 2) return false; state[id] = 1; const loop = wires.some(w => w.from === id && visit(w.to)); state[id] = 2; return loop; };
  return nodes.some(n => visit(n.id));
}
/* null when the circuit has no input or output, too many inputs, or a feedback loop */
function lgTable(nodes, wires) {
  const order = (a, b) => a.y - b.y || a.x - b.x;
  const ins = nodes.filter(n => n.type === "IN").sort(order), outs = nodes.filter(n => n.type === "OUT").sort(order);
  if (!ins.length || !outs.length || ins.length > 4 || lgFeedback(nodes, wires)) return null;
  return Array.from({ length: 1 << ins.length }, (_, row) => {
    const bits = ins.map((_, i) => !!(row >> (ins.length - 1 - i) & 1));
    const test = nodes.map(n => n.type === "IN" ? { ...n, on: bits[ins.indexOf(ins.find(x => x.id === n.id))] } : n);
    const { values } = lgSolve(test, wires);
    return { in: bits, out: outs.map(o => values[o.id]) };
  });
}

const lgBuild = (list, links) => ({ nodes: list.map(([type, x, y], i) => ({ id: i + 1, type, x, y, on: false })), wires: links.map(([from, to, pin]) => ({ from, to, pin: pin || 0 })) });
const LG_EXAMPLES = {
  "Half adder": lgBuild([["IN", 40, 80], ["IN", 40, 240], ["XOR", 260, 90], ["AND", 260, 230], ["OUT", 500, 90], ["OUT", 500, 230]], [[1, 3, 0], [2, 3, 1], [1, 4, 0], [2, 4, 1], [3, 5], [4, 6]]),
  "Full adder": lgBuild([["IN", 30, 40], ["IN", 30, 160], ["IN", 30, 300], ["XOR", 180, 90], ["XOR", 350, 130], ["AND", 350, 240], ["AND", 180, 300], ["OR", 500, 270], ["OUT", 620, 130], ["OUT", 620, 270]], [[1, 4, 0], [2, 4, 1], [4, 5, 0], [3, 5, 1], [4, 6, 0], [3, 6, 1], [1, 7, 0], [2, 7, 1], [6, 8, 0], [7, 8, 1], [5, 9], [8, 10]]),
  "SR latch": lgBuild([["IN", 40, 60], ["IN", 40, 280], ["NOR", 260, 80], ["NOR", 260, 260], ["OUT", 500, 80], ["OUT", 500, 260]], [[1, 3, 0], [4, 3, 1], [3, 4, 0], [2, 4, 1], [3, 5], [4, 6]])
};
if (typeof module !== "undefined") module.exports = { lgSolve, lgTable, lgFeedback, LG_EXAMPLES };
