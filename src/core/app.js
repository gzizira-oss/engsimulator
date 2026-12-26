const $ = s => document.querySelector(s), view = $("#view"), home = $("#home");
let cur = null, vals = {}, res = null, t0 = 0, paused = false, tp = 0;
const HS = { id: "hydrosim", cat: "hyd", title: "HydroSim Circuit Builder", desc: "Build a hydraulic circuit from ISO 1219 style symbols and watch it run." };
const PS = { id: "pneusim", cat: "pne", title: "PneuSim Circuit Builder", desc: "Build pneumatic circuits with valves, sensors and cylinders, then run them." };
const ES = { id: "electrosim", cat: "pne", title: "Electro-Pneumatic Builder", desc: "Wire buttons, sensors, relays and timers to solenoid valves and run the sequence." };
const FL = { id: "faultlab", cat: "hyd", title: "Troubleshooting Lab", desc: "Find the hidden fault in a hydraulic circuit with as few measurements as possible." };
const PL = { id: "plc", cat: "elec", title: "PLC Ladder Logic Simulator", desc: "Write ladder rungs with contacts, timers and counters, then run them with live inputs." };
const CB = { id: "circuit", cat: "elec", title: "Electric Circuit Builder", desc: "Place batteries, switches, lamps and resistors and watch the current flow." };
const LS = { id: "logic", cat: "elec", title: "Logic Circuit Simulator", desc: "Wire AND, OR, NOT and XOR gates, flip switches and read the truth table." };
const GS = { id: "gearbox", cat: "mec", title: "Gear Train Simulator", desc: "Animated compound gear train with ratio, speed, torque and power." };
const EN = { id: "engine", cat: "thm", title: "Four-Stroke Engine Simulator", desc: "Watch piston, valves and spark through the four strokes with a live pressure diagram." };
const OS = { id: "scope", cat: "elec", title: "Oscilloscope Simulator", desc: "Two-channel oscilloscope with function generator, sum and XY Lissajous modes." };
const OR = { id: "orbit", cat: "phy", title: "Gravity and Orbit Simulator", desc: "Launch bodies around a star and get circles, ellipses, escapes and crashes." };
const WV = { id: "waves", cat: "phy", title: "Wave Interference Simulator", desc: "A ripple tank with sources and slits showing interference and diffraction." };
const TB = { id: "truss", cat: "str", title: "Truss and Bridge Builder", desc: "Build a bridge or roof truss and see the force in every member, live." };
const PD = { id: "pid", cat: "elec", title: "PID Controller Tuning Lab", desc: "Tune Kp, Ti and Td and watch the response, with Ziegler–Nichols starting values." };
const RB = { id: "robot", cat: "mec", title: "Robot Arm Simulator", desc: "Move a three-joint arm with forward and inverse kinematics, then teach it a program." };
const CN = { id: "cnc", cat: "man", title: "CNC G-code Simulator", desc: "Write G-code and watch the milling tool cut the part, with time and error checks." };
const TI = { id: "titration", cat: "chm", title: "Acid–Base Titration Lab", desc: "Add base drop by drop, watch the indicator change and draw the pH curve." };
const EC = { id: "ecology", cat: "bio", title: "Epidemic and Ecosystem Simulator", desc: "See how outbreaks, vaccination and predator–prey cycles behave." };
const TF = { id: "traffic", cat: "trf", title: "Traffic Flow Simulator", desc: "Watch phantom jams appear, and test speed limits and traffic lights." };
const APPS = { cnc: "CNCSIM", titration: "TITRASIM", ecology: "ECOSIM", traffic: "TRAFFICSIM", truss: "TRUSSSIM", pid: "PIDSIM", robot: "ROBOTSIM", waves: "WAVESIM", orbit: "ORBITSIM", scope: "SCOPESIM", engine: "ENGINESIM", logic: "LOGICSIM", gearbox: "GEARSIM", plc: "PLCSIM", circuit: "CIRCUITSIM", faultlab: "FAULTLAB", hydrosim: "HYDROSIM", pneusim: "PNEUSIM", electrosim: "ELECTROSIM" };
const ALL = () => [CN, TI, EC, TF, TB, PD, RB, HS, PS, ES, FL, PL, CB, LS, GS, EN, OS, OR, WV].concat(TOOLS);
if (typeof OVERRIDES !== "undefined") ALL().forEach(x => Object.assign(x, OVERRIDES[x.id]));
const escText = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const ICONS = {
  str: '<path d="M5 6h22M5 26h22M10 6v4h12V6M10 26v-4h12v4M16 10v12"/>',
  phy: '<circle cx="16" cy="16" r="3"/><ellipse cx="16" cy="16" rx="13" ry="5"/><ellipse cx="16" cy="16" rx="13" ry="5" transform="rotate(60 16 16)"/><ellipse cx="16" cy="16" rx="13" ry="5" transform="rotate(120 16 16)"/>',
  hyd: '<path d="M16 4C16 4 7 14 7 20a9 9 0 0 0 18 0C25 14 16 4 16 4Z"/>',
  mec: '<circle cx="16" cy="16" r="5"/><circle cx="16" cy="16" r="10" stroke-dasharray="4 3.85" stroke-width="5"/>',
  elec: '<path d="M18 3 7 18h8l-2 11 12-16h-8Z"/>',
  pne: '<path d="M3 11h16a4 4 0 1 0-4-4M3 17h22a4 4 0 1 1-4 4M3 23h10"/>',
  thm: '<path d="M13 19V7a3 3 0 0 1 6 0v12a6 6 0 1 1-6 0ZM16 12v11"/>',
  civ: '<path d="M4 27V15l12-9 12 9v12ZM12 27v-8h8v8"/>',
  nrg: '<circle cx="16" cy="16" r="6"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M7 7l3 3M22 22l3 3M25 7l-3 3M10 22l-3 3"/>',
  fin: '<path d="M5 27h22M8 27v-8M14 27V13M20 27v-11M26 27V7"/>',
  man: '<path d="M11 4h10v9l-3 4v8l-2 4-2-4v-8l-3-4Z"/>',
  chm: '<path d="M12 4h8M14 4v8L6 27h20L18 12V4M10 21h12"/>',
  bio: '<path d="M7 25C7 11 14 6 26 6c0 13-6 20-15 19M6 28c3-8 8-12 14-15"/>',
  trf: '<path d="M10 28 14 4M22 28 18 4M16 7v3M16 15v3M16 23v3"/>',
  aut: '<path d="M5 22v-6l3-7h16l3 7v6ZM5 16h22M9 22v4M23 22v4"/>',
  msr: '<path d="M4 22 22 4l6 6-18 18ZM9 19l3 3M13 15l2 2M17 11l3 3"/>'
};
const BLURB = { man: "CNC programming and machining.", chm: "Titrations, acids and bases.", bio: "Epidemics, predators and prey.", trf: "Traffic flow, jams and signals.", str: "Stress, torsion, springs, bearings and welds.", phy: "Optics, waves, motion, decay and pH.", hyd: "Cylinders, pumps, pipes, accumulators and circuits.", mec: "Gears, linkages, beams, vibration and belts.", elec: "Circuits, power, timers and logic.", pne: "Cylinders, compressors and air receivers.", thm: "Flow, gases, heat and engine cycles.", msr: "Practise reading precision instruments.", civ: "Concrete, bricks, paint and floor tiles.", nrg: "Solar panels, electricity cost and battery runtime.", fin: "Loans, savings growth, discount and tax.", aut: "Fuel cost, tire sizes and engine displacement." };
const icon = c => `<svg viewBox="0 0 32 32" aria-hidden="true">${ICONS[c]}</svg>`;
const LINK = id => window.SLUGS ? (id ? window.SLUGS[id] || id : "index") + ".html" : "#" + id;
const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const card = x => `<a class="card" href="${LINK(x.id)}">${x.image ? `<img class="thumb" src="${x.image}" alt="" loading="lazy">` : `<canvas class="thumb" data-t="${x.id}" width="400" height="210" aria-hidden="true"></canvas>`}<span class="body"><b>${x.title}</b><span>${escText(x.desc)}</span><em>Simulate →</em></span></a>`;
const defaults = tool => { const v = {}; tool.inputs.forEach(i => v[i.k] = i.val !== undefined ? i.val : (typeof i.opts === "function" ? i.opts(v) : i.opts)[0][0]); return v; };
const cache = {};
function thumb(id) {
  if (cache[id]) return cache[id];
  const c = document.createElement("canvas"); c.width = 800; c.height = 420; const g = c.getContext("2d");
  g.fillStyle = "#0b1022"; g.fillRect(0, 0, 800, 420);
  const tool = TOOLS.find(x => x.id === id);
  if (tool) { const v = defaults(tool); tool.draw ? tool.draw(g, v, tool.compute(v), 1.3) : tool.id === "units" ? unitsArt(g) : checkArt(g); }
  else id === "cnc" ? cncArt(g) : id === "titration" ? titrationArt(g) : id === "ecology" ? ecologyArt(g) : id === "traffic" ? trafficArt(g) : id === "truss" ? trussArt(g) : id === "pid" ? pidArt(g) : id === "robot" ? robotArt(g) : id === "engine" ? engineArt(g) : id === "scope" ? scopeArt(g) : id === "orbit" ? orbitArt(g) : id === "waves" ? wavesArt(g) : id === "logic" ? logicArt(g) : id === "gearbox" ? gearsArt(g) : id === "plc" ? plcArt(g) : id === "circuit" ? boardArt(g) : id === "faultlab" ? labArt(g) : id === "pneusim" ? pneuArt(g) : id === "electrosim" ? ladderArt(g) : circuitArt(g);
  return cache[id] = c;
}
function unitsArt(g) { [["100 bar", 110], ["1450 psi", 210], ["10 MPa", 310]].forEach(([s, y], i) => D.text(g, 400, y, s, [INK, BLUE, RED][i], 56)); }
function checkArt(g) { [0, 1, 2].forEach(i => { const y = 110 + i * 100; D.rect(g, 200, y - 28, 56, 56, "#14385c", BLUE); D.poly(g, [[212, y], [225, y + 13], [247, y - 14]], GOLD, 6); D.line(g, 290, y, 600 - i * 60, y, STEEL, 14); }); }
function pneuArt(g) { [200, 440].forEach(x => { D.rect(g, x, 60, 180, 60); D.rect(g, x + 60, 60, 16, 60, INK); D.line(g, x + 76, 90, x + 220, 90, INK, 10); D.rect(g, x + 30, 230, 160, 70); D.line(g, x + 110, 230, x + 110, 300); D.arrow(g, x + 50, 295, x + 80, 235); D.arrow(g, x + 130, 235, x + 180, 295); D.line(g, x + 40, 120, x + 40, 230, BLUE, 4); D.line(g, x + 150, 120, x + 150, 230, BLUE, 4); D.line(g, x + 90, 300, x + 90, 370, BLUE, 4); }); D.line(g, 160, 370, 640, 370, BLUE, 6); }
function ladderArt(g) { D.line(g, 150, 40, 150, 380, RED, 8); D.line(g, 650, 40, 650, 380, BLUE, 8); [110, 210, 310].forEach((y, i) => { D.line(g, 150, y, 650, y, STEEL, 4); [260, 380].slice(0, i === 2 ? 1 : 2).forEach(x => { D.rect(g, x - 14, y - 26, 28, 52, "#0b1022", "#0b1022"); D.line(g, x - 14, y - 26, x - 14, y + 26, INK, 6); D.line(g, x + 14, y - 26, x + 14, y + 26, INK, 6); }); D.circle(g, 550, y, 34, "#0b1022", i ? INK : GOLD); D.text(g, 550, y + 9, ["K1", "Y1", "Y2"][i], i ? INK : GOLD, 26); }); }
function labArt(g) { [["150 bar", "?"], ["55 mm/s", "?"], ["30 L/min", "?"]].forEach(([s, m], i) => { const y = 120 + i * 95; D.rect(g, 190, y - 48, 420, 70, "#14385c", BLUE); D.text(g, 350, y, s, INK, 40); D.text(g, 550, y, m, GOLD, 44); }); }
function plcArt(g) { D.line(g, 130, 60, 130, 360, INK, 8); D.line(g, 670, 60, 670, 360, INK, 8); [130, 280].forEach((y, i) => { const c = i ? STEEL : GOLD; D.line(g, 130, y, 670, y, c, 5); [260, 400].forEach(x => { D.rect(g, x - 16, y - 30, 32, 60, "#0b1022", "#0b1022"); D.line(g, x - 16, y - 28, x - 16, y + 28, INK, 6); D.line(g, x + 16, y - 28, x + 16, y + 28, INK, 6); }); D.circle(g, 570, y, 40, "#0b1022", c); D.text(g, 570, y + 10, "Q0." + i, c, 26); }); }
function boardArt(g) { D.poly(g, [[180, 110], [620, 110], [620, 320], [180, 320], [180, 110]], BLUE, 5); D.rect(g, 160, 190, 40, 50, "#0b1022", "#0b1022"); D.line(g, 150, 195, 210, 195, INK, 6); D.line(g, 165, 235, 195, 235, INK, 10); D.circle(g, 400, 110, 46, GOLD, INK); D.line(g, 368, 78, 432, 142, "#0b1022", 4); D.line(g, 432, 78, 368, 142, "#0b1022", 4); D.rect(g, 340, 300, 120, 40, "#14385c", INK); }
function logicArt(g) { [130, 290].forEach(y => { D.line(g, 130, y, 320, y, BLUE, 5); D.circle(g, 130, y, 24, "#14385c", INK); }); D.poly(g, [[320, 100], [420, 100], [480, 140], [500, 210], [480, 280], [420, 320], [320, 320], [320, 100]], INK, 5); D.line(g, 500, 210, 640, 210, GOLD, 5); D.circle(g, 660, 210, 34, GOLD, INK); D.text(g, 400, 225, "AND", INK, 40); }
function gearsArt(g) { [[290, 210, 130, 18, BLUE], [520, 210, 90, 12, GOLD]].forEach(([x, y, r, z, c]) => { const pts = []; for (let k = 0; k <= z * 4; k++) { const a = k / (z * 4) * 2 * PI, rr = r + (k % 4 < 2 ? 10 : -10); pts.push([x + rr * Math.cos(a), y + rr * Math.sin(a)]); } D.poly(g, pts, c, 4); D.circle(g, x, y, 18, "#14385c", INK); }); }
function engineArt(g) { D.line(g, 320, 70, 320, 260, INK, 7); D.line(g, 480, 70, 480, 260, INK, 7); D.line(g, 320, 70, 480, 70, INK, 7); D.rect(g, 326, 130, 148, 60, STEEL, INK); D.line(g, 400, 160, 440, 290, INK, 12); D.line(g, 400, 330, 440, 290, GOLD, 14); D.circle(g, 400, 330, 16, "#0b1022", INK); D.circle(g, 400, 100, 18, GOLD, GOLD); }
function scopeArt(g) { D.rect(g, 130, 60, 540, 300, "#030712", BLUE); const a = [], b = []; for (let i = 0; i <= 100; i++) { const x = 140 + i * 5.2; a.push([x, 170 - 70 * Math.sin(i / 100 * 4 * PI)]); b.push([x, 260 - 45 * Math.sign(Math.sin(i / 100 * 8 * PI + .01))]); } D.poly(g, a, GOLD, 4); D.poly(g, b, BLUE, 4); }
function orbitArt(g) { D.circle(g, 400, 210, 34, GOLD, GOLD); [[120, 120, BLUE], [250, 130, INK]].forEach(([a, b, c], k) => { const p = []; for (let i = 0; i <= 60; i++) { const t = i / 60 * 2 * PI; p.push([400 + k * 70 + a * Math.cos(t), 210 + b * Math.sin(t)]); } D.poly(g, p, c, 3); D.circle(g, 400 + k * 70 + a, 210, 12, c, INK); }); }
function cncArt(g) { D.rect(g, 160, 60, 480, 300, "#26335c", STEEL); D.poly(g, [[240, 120], [560, 120], [560, 300], [240, 300], [240, 120]], BLUE, 30); D.circle(g, 560, 210, 30, null, GOLD); D.line(g, 100, 380, 240, 300, GOLD, 3, [10, 8]); }
function titrationArt(g) { D.rect(g, 190, 30, 36, 190, null, INK); D.rect(g, 190, 90, 36, 130, "#14385c", INK); D.poly(g, [[185, 250], [235, 250], [235, 290], [290, 390], [130, 390], [185, 290], [185, 250]], INK, 5); D.poly(g, [[163, 330], [257, 330], [290, 390], [130, 390]], null, 0, "#c2247c"); const p = []; for (let i = 0; i <= 80; i++) { const t = i / 80; p.push([380 + t * 330, 340 - 60 * t - 190 / (1 + Math.exp(-(t - .55) * 28))]); } D.poly(g, p, BLUE, 7); }
function ecologyArt(g) { const a = [], b = [], c = []; for (let i = 0; i <= 120; i++) { const x = 100 + i * 5; a.push([x, 230 - 110 * Math.sin(i / 16)]); b.push([x, 270 - 80 * Math.sin(i / 16 - 1.6)]); c.push([x, 370 - 250 * Math.exp(-(((i - 55) / 17) ** 2))]); } D.poly(g, a, "#3ddc97", 7); D.poly(g, b, BLUE, 5); D.poly(g, c, RED, 7); }
function trafficArt(g) { D.rect(g, 60, 150, 680, 120, "#18213f", STEEL); D.line(g, 60, 210, 740, 210, INK, 3, [30, 24]); [[110, "#3ddc97"], [250, "#3ddc97"], [400, GOLD], [480, RED], [556, RED], [632, RED]].forEach(([x, c]) => D.rect(g, x, 165, 62, 30, c, c)); [[140, "#3ddc97"], [430, "#3ddc97"]].forEach(([x, c]) => D.rect(g, x, 228, 62, 30, c, c)); D.circle(g, 716, 110, 26, RED, INK); D.line(g, 716, 136, 716, 150, INK, 6); }
function trussArt(g) { const b = [140, 270, 400, 530, 660], t = [270, 400, 530]; b.slice(1).forEach((x, i) => D.line(g, b[i], 290, x, 290, BLUE, 8)); [[140, 270], [660, 530]].forEach(([a, c]) => D.line(g, a, 290, c, 140, RED, 8)); D.line(g, 270, 140, 530, 140, RED, 8); t.forEach(x => D.line(g, x, 140, x, 290, STEEL, 6)); D.line(g, 270, 140, 400, 290, BLUE, 6); D.line(g, 530, 140, 400, 290, BLUE, 6); [...b.map(x => [x, 290]), ...t.map(x => [x, 140])].forEach(([x, y]) => D.circle(g, x, y, 9, INK, INK)); [270, 400, 530].forEach(x => D.arrow(g, x, 305, x, 370)); }
function pidArt(g) { D.line(g, 100, 370, 720, 370, STEEL, 3); D.line(g, 100, 60, 100, 370, STEEL, 3); D.line(g, 100, 160, 720, 160, INK, 3); const p = []; for (let i = 0; i <= 120; i++) { const t = i / 12; p.push([100 + i * 5.1, 370 - 210 * (1 - Math.exp(-t / 1.8) * (Math.cos(1.5 * t) + .55 * Math.sin(1.5 * t)))]); } D.poly(g, p, BLUE, 7); }
function robotArt(g) { D.rect(g, 190, 340, 100, 40, STEEL, INK); D.line(g, 240, 340, 320, 130, BLUE, 30); D.line(g, 320, 130, 530, 160, BLUE, 22); D.line(g, 530, 160, 550, 260, GOLD, 12); [[240, 340], [320, 130], [530, 160]].forEach(([x, y]) => D.circle(g, x, y, 18, "#0b1022", INK)); D.line(g, 450, 380, 660, 380, STEEL, 5); }
function wavesArt(g) { [150, 270].forEach(y => { for (let r = 30; r < 300; r += 45) { const p = []; for (let i = -20; i <= 20; i++) { const t = i / 20 * 1.2; p.push([200 + r * Math.cos(t), y + r * Math.sin(t) * .6]); } D.poly(g, p, r % 90 === 30 ? BLUE : STEEL, 3); } D.circle(g, 200, y, 10, GOLD, GOLD); }); }
function circuitArt(g) {
  D.rect(g, 250, 40, 300, 70); D.rect(g, 370, 40, 18, 70, INK); D.line(g, 388, 75, 620, 75, INK, 14);
  D.rect(g, 270, 180, 260, 80); D.line(g, 357, 180, 357, 260); D.line(g, 443, 180, 443, 260); D.arrow(g, 300, 252, 300, 188); D.arrow(g, 330, 188, 330, 252);
  D.poly(g, [[280, 110], [280, 150], [315, 150], [315, 180]], RED, 5); D.poly(g, [[520, 110], [520, 150], [345, 150], [345, 180]], BLUE, 5);
  D.poly(g, [[315, 260], [315, 300], [240, 300], [240, 320]], RED, 5); D.circle(g, 240, 355, 35, "#0b1022"); D.poly(g, [[240, 322], [228, 342], [252, 342]], null, 0, INK);
  D.poly(g, [[345, 260], [345, 370], [430, 370]], BLUE, 5); D.poly(g, [[430, 350], [430, 390], [490, 390], [490, 350]]);
}
function paint(root) { root.querySelectorAll("canvas.thumb").forEach(c => c.getContext("2d").drawImage(thumb(c.dataset.t), 0, 0, c.width, c.height)); }
const section = (c, list, carousel) => `<section class="cat" aria-labelledby="h-${c}"><div class="head"><h2 id="h-${c}">${icon(c)}${CATS[c]}</h2><a href="${LINK("cat-" + c)}">View all ${ALL().filter(x => x.cat === c).length} →</a></div>${carousel ? `<div class="carousel"><button class="arrow prev" type="button" aria-label="Scroll left">‹</button><div class="track">${list.map(card).join("")}</div><button class="arrow next" type="button" aria-label="Scroll right">›</button></div>` : `<div class="grid">${list.map(card).join("")}</div>`}</section>`;
function renderHome() {
  $("#facts").textContent = `${ALL().length} SIMULATORS · ${Object.keys(CATS).length} SUBJECTS · NO SIGN-UP`;
  $("#sections").innerHTML = Object.keys(CATS).map(c => section(c, ALL().filter(x => x.cat === c), true)).join("");
  $("#tiles").innerHTML = Object.keys(CATS).map(c => `<a class="tile" href="#cat-${c}">${icon(c)}<b>${CATS[c]}</b><span>${BLURB[c]}</span><small>${ALL().filter(x => x.cat === c).length} simulator${ALL().filter(x => x.cat === c).length > 1 ? "s" : ""}</small></a>`).join("") + `<a class="tile" href="#library"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 5h9v9H5zM18 5h9v9h-9zM5 18h9v9H5zM18 18h9v9h-9z"/></svg><b>Simulation Library</b><span>Everything in one list.</span><small>${ALL().length} simulators</small></a>`;
  paint(home);
  $("#sections").querySelectorAll(".carousel").forEach(c => { const t = c.querySelector(".track"); c.querySelector(".prev").onclick = () => t.scrollBy({ left: -t.clientWidth * .85, behavior: "smooth" }); c.querySelector(".next").onclick = () => t.scrollBy({ left: t.clientWidth * .85, behavior: "smooth" }); });
}
function search(q) {
  $("#clear").hidden = !q;
  const r = $("#results"), on = !!q.trim();
  $("#browse").hidden = on; r.hidden = !on; if (!on) return;
  const words = norm(q).split(/\s+/).filter(Boolean), l = ALL().filter(x => words.every(w => norm(x.title + " " + x.desc + " " + CATS[x.cat]).includes(w)));
  r.innerHTML = l.length ? `<p class="count">${l.length} result${l.length > 1 ? "s" : ""}</p><div class="grid">${l.map(card).join("")}</div>` : '<p class="count">No simulator matches your search.</p>';
  paint(r);
}
function route() {
  const id = location.hash.slice(1).split("?")[0], tool = ALL().find(x => x.id === id), cat = id.startsWith("cat-") && CATS[id.slice(4)] ? id.slice(4) : null, list = id === "library" || cat;
  if (Pro.home && !tool && !list) Pro.home();
  cur = null; home.hidden = !!(tool || list); view.hidden = !home.hidden; view.innerHTML = "";
  document.title = (tool ? tool.title : cat ? CATS[cat] : list ? "Simulation Library" : "Interactive engineering simulators") + " | EngSimulator";
  window.scrollTo(0, 0);
  if (list) { view.innerHTML = `<nav class="crumbs"><a href="#">Home</a> / ${cat ? CATS[cat] : "Library"}</nav>` + (cat ? [cat] : Object.keys(CATS)).map(c => section(c, ALL().filter(x => x.cat === c))).join(""); return paint(view); }
  if (!tool) return;
  const crumbs = `<nav class="crumbs"><a href="#">Home</a> / <a href="#cat-${tool.cat}">${CATS[tool.cat]}</a> / ${tool.title}</nav><h1 class="tt">${tool.title}</h1><p class="desc">${escText(tool.desc)}</p>${tool.details ? `<p class="details">${escText(tool.details)}</p>` : ""}`;
  if (APPS[id]) { view.innerHTML = crumbs + `<iframe title="${tool.title}" allow="downloads"></iframe>`; view.querySelector("iframe").srcdoc = window[APPS[id]]; Pro.toolPage(id); return; }
  cur = tool; vals = defaults(tool);
  try { Object.assign(vals, JSON.parse(localStorage.getItem("engsimulator-" + id)) || {}); } catch (e) {}
  Pro.shared(tool, vals);
  view.innerHTML = crumbs + `<div class="tool"><form id="form"></form><div>${tool.draw ? '<canvas id="cv" width="800" height="420"></canvas><div class="bar"><button id="pause" type="button">⏸ Pause</button></div>' : ""}<div id="msg" role="status"></div><table id="out"></table><div id="extra"></div></div></div>` + section(tool.cat, ALL().filter(x => x.cat === tool.cat && x.id !== id).slice(0, 3));
  paint(view); t0 = performance.now(); paused = false;
  if (tool.draw) $("#pause").onclick = e => { paused = !paused; if (paused) tp = performance.now(); else t0 += performance.now() - tp; e.target.textContent = paused ? "▶ Resume" : "⏸ Pause"; };
  form(); update(); Pro.toolPage(id);
}
function form() {
  const f = $("#form");
  f.innerHTML = cur.inputs.map(i => {
    let h;
    if (i.opts) { const o = typeof i.opts === "function" ? i.opts(vals) : i.opts; if (!o.some(x => String(x[0]) === String(vals[i.k]))) vals[i.k] = o[0][0]; h = `<select name="${i.k}">${o.map(x => `<option value="${x[0]}"${String(x[0]) === String(vals[i.k]) ? " selected" : ""}>${x[1]}</option>`).join("")}</select>`; }
    else h = `<input name="${i.k}" type="number" min="${i.min}" max="${i.max}" step="any" value="${vals[i.k]}">`;
    return `<label>${i.label}${i.unit ? ` <small>(${i.unit})</small>` : ""}${h}</label>`;
  }).join("") + '<button type="button" id="reset">Reset to defaults</button>';
  $("#reset").onclick = () => { vals = defaults(cur); form(); update(); };
  f.onsubmit = e => e.preventDefault();
  f.oninput = e => {
    const i = cur.inputs.find(x => x.k === e.target.name); if (!i) return;
    if (i.opts) { const o = typeof i.opts === "function" ? i.opts(vals) : i.opts; vals[i.k] = o.find(x => String(x[0]) === e.target.value)[0]; if (cur.inputs.some(x => typeof x.opts === "function")) form(); }
    else vals[i.k] = e.target.value === "" ? NaN : Number(e.target.value);
    update();
  };
}
function update() {
  const bad = cur.inputs.find(i => !i.opts && !(vals[i.k] >= i.min && vals[i.k] <= i.max));
  res = bad ? { err: `"${bad.label}": enter a value between ${fmt(bad.min)} and ${fmt(bad.max)}.` } : cur.compute(vals);
  const m = $("#msg"); m.textContent = res.err || res.warn || ""; m.className = res.err ? "err" : res.warn ? "warn" : "";
  $("#out").innerHTML = res.err ? "" : res.out.map(([l, v, u]) => `<tr><th>${l}</th><td>${typeof v === "number" ? fmt(v) : v} ${u || ""}</td></tr>`).join("");
  $("#extra").innerHTML = res.err ? "" : res.html || "";
  if (!res.err) try { localStorage.setItem("engsimulator-" + cur.id, JSON.stringify(vals)); } catch (e) {}
  frame();
}
function frame() {
  const c = $("#cv"); if (!c || !cur) return; const g = c.getContext("2d"); g.clearRect(0, 0, 800, 420);
  if (res && !res.err) cur.draw(g, vals, res, ((paused ? tp : performance.now()) - t0) / 1000);
}
if (!window.SLUGS) { const sk = $("#skip"); if (sk) sk.onclick = e => { e.preventDefault(); $("main").focus(); }; }
(function loop() { if (!paused) frame(); requestAnimationFrame(loop); })();
if ($("#q")) $("#q").oninput = e => search(e.target.value);
if ($("#clear")) $("#clear").onclick = () => { $("#q").value = ""; search(""); $("#q").focus(); };

// static multi-page site: the HTML is already there, only bring it to life
function boot() {
  paint(document);
  document.querySelectorAll(".carousel").forEach(c => { const t = c.querySelector(".track"); c.querySelector(".prev").onclick = () => t.scrollBy({ left: -t.clientWidth * .85, behavior: "smooth" }); c.querySelector(".next").onclick = () => t.scrollBy({ left: t.clientWidth * .85, behavior: "smooth" }); });
  const tool = TOOLS.find(x => x.id === window.PAGE);
  if (!tool) { Pro.home(); if (ALL().some(x => x.id === window.APPID)) Pro.toolPage(window.APPID); return; }
  cur = tool; vals = defaults(tool);
  try { Object.assign(vals, JSON.parse(localStorage.getItem("engsimulator-" + tool.id)) || {}); } catch (e) {}
  Pro.shared(tool, vals);
  $("#toolroot").innerHTML = `<div class="tool"><form id="form"></form><div>${tool.draw ? '<canvas id="cv" width="800" height="420"></canvas><div class="bar"><button id="pause" type="button">⏸ Pause</button></div>' : ""}<div id="msg" role="status"></div><table id="out"></table><div id="extra"></div></div></div>`;
  t0 = performance.now();
  if (tool.draw) $("#pause").onclick = e => { paused = !paused; if (paused) tp = performance.now(); else t0 += performance.now() - tp; e.target.textContent = paused ? "▶ Resume" : "⏸ Pause"; };
  form(); update(); Pro.toolPage(tool.id);
}
if (window.SLUGS) { if ($("#skip")) $("#skip").onclick = e => { e.preventDefault(); $("main").focus(); }; boot(); }
else { window.addEventListener("hashchange", route); renderHome(); route(); }
