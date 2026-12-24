const list = a => "<ol class='causes'>" + a.map(([c, h]) => `<li><b>${c}</b><span>${h}</span></li>`).join("") + "</ol>";

const DASH = [[-4, 6.4], [-6, 9.5], [-8, 12.7], [-10, 15.9], [-12, 19], [-16, 25.4], [-20, 31.8], [-24, 38.1], [-32, 50.8]];

// Festo LFR filter regulators, D series, 0.5-12 bar: [series, port, qnN with 40 µm, qnN with 5 µm] in L/min
const PORTS = [["Mini", "G1/8", 750, 650], ["Mini", "G1/4", 1400, 1200], ["Mini", "G3/8", 1600, 1350], ["Midi", "G1/4", 2000, 1600], ["Midi", "G3/8", 3100, 2400], ["Midi", "G1/2", 3400, 2600], ["Midi", "G3/4", 3400, 2600], ["Maxi", "G1/2", 9400, 7500], ["Maxi", "G3/4", 9700, 7600], ["Maxi", "G1", 10000, 8000]];

const dumpGeo = (v, th) => { const c = Math.cos(th), s = Math.sin(th), rot = (x, y) => [x * c - y * s, x * s + y * c], P = rot(v.a, 0), C = rot(v.c, v.h), B = [v.bx, -v.by], dx = P[0] - B[0], dy = P[1] - B[1], L = Math.hypot(dx, dy), arm = (P[0] * dy - P[1] * dx) / L; return { P, C, B, L, F: v.m * 9.81 * Math.max(0, C[0]) / arm, arm }; };

const HT = {
  "Cylinder moves too slowly": [["Worn pump or low drive speed", "Measure pump flow under load and compare with rated flow."], ["Flow control set too low", "Check the throttle setting on the line."], ["Relief valve opening early", "Read pump pressure while moving; compare with relief setting."], ["Internal cylinder leakage", "Cap the far port and watch for flow past the piston, using the maker's procedure."]],
  "Cylinder does not move": [["No pump flow", "Check motor rotation direction, coupling, oil level and suction valve."], ["Directional valve not shifting", "Check solenoid voltage and use the manual override."], ["Relief valve stuck open or set too low", "Watch pressure: it stays low if oil returns over the relief."], ["Load above available force", "Compare required force with pressure × piston area."]],
  "No pressure": [["Oil level low or suction blocked", "Check tank level and suction strainer."], ["Relief valve contaminated or spring broken", "Inspect and clean the cartridge."], ["Open-center or tandem valve in neutral", "This is normal: pressure builds only when a function is selected."], ["Pump or coupling failure", "Listen for noise and check that the shaft turns the pump."]],
  "Oil overheats": [["Flow passing continuously over relief valve", "Check the cycle: unload the pump at standstill."], ["Cooler dirty or fan stopped", "Clean the cooler and check the fan."], ["Wrong oil viscosity", "Compare oil grade with the manufacturer's specification."], ["Excessive internal leakage", "Feel for hot components after running."]],
  "Pump is noisy": [["Cavitation", "Check suction strainer, viscosity and suction line size."], ["Air entering the suction line", "Tighten fittings; foam in the tank is a clue."], ["Misaligned coupling", "Check alignment and coupling insert."], ["Worn bearings", "Vibration increases with pressure."]],
  "Cylinder drifts under load": [["Leaking valve spool", "Spool valves always leak a little: add a pilot-operated check or counterbalance valve."], ["Leaking piston seal", "Test the cylinder on its own, with the load secured."], ["Check valve not seating", "Look for dirt on the seat."], ["External leak", "Inspect hoses, fittings and rod seal."]] };

const PT = {
  "Cylinder moves too slowly": [["Flow control nearly closed", "Open the one-way flow control step by step."], ["Supply pressure drops during movement", "Watch the gauge at the FRL while cycling."], ["Blocked silencer", "Remove and clean or replace the exhaust silencer."], ["Tube or fittings too small", "Check the tube size against the cylinder bore and speed."]],
  "Cylinder does not move": [["No air supply", "Check shut-off valve, compressor and regulator setting."], ["Valve not switching", "Use the manual override; check pilot pressure or coil voltage."], ["Signal overlap on a double-pilot valve", "Check that the opposite pilot is exhausted."], ["Mechanical jam", "Vent the circuit, then move the load by hand."]],
  "Cylinder moves jerkily": [["Meter-in control on a light load", "Use meter-out (exhaust) speed control."], ["Lack of lubrication or worn seals", "Check the lubricator and seals."], ["Load not guided", "Check alignment and add a guide."], ["Unstable supply", "Add a local air receiver."]],
  "Air leaks": [["Damaged tube end", "Cut the tube square and reconnect."], ["Worn cylinder or valve seals", "Listen at exhaust ports when at rest."], ["Loose threaded fitting", "Reseal and tighten."], ["Leaking drain on the filter", "Clean or replace the drain."]],
  "Water in the system": [["Filter bowl full", "Drain it and check the automatic drain."], ["Receiver not drained", "Drain the receiver regularly."], ["No air dryer", "Consider a refrigerated dryer."], ["Branch lines taken from below", "Take drops from the top of the main line."]] };

const trouble = (id, cat, title, data, safety) => TOOLS.push({ id, cat, title, desc: `Pick a ${cat === "hyd" ? "hydraulic" : "pneumatic"} fault symptom to get likely causes and the checks to make.`,
  inputs: [S("s", "Symptom", Object.keys(data).map(k => [k, k]))],
  compute(v) { return { out: [["Symptom", v.s, ""]], html: list(data[v.s]), warn: safety }; } });
