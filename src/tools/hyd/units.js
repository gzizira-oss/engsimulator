TOOLS.push({ id: "units", cat: "hyd", title: "Unit Converter", desc: "Pressure, flow, force, torque, power, length.",
  inputs: [S("g", "Quantity", [["pression", "Pressure"], ["debit", "Flow"], ["force", "Force"], ["couple", "Torque"], ["puissance", "Power"], ["longueur", "Length"]]), N("x", "Value", "", 100, -1e12, 1e12), S("u", "From unit", u => UNITS[u.g].map(x => [x[0], x[0]]))],
  compute(v) { const f = UNITS[v.g].find(u => u[0] === v.u)[1]; return { out: UNITS[v.g].map(u => [u[0], v.x * f / u[1], u[0]]) }; } });
