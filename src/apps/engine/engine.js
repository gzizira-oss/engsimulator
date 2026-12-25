/* Ideal four-stroke petrol cycle. Crank angle 0-720°, 0 = top dead centre at the start of intake. */
const ENG_ROD = 3.5, ENG_GAMMA = 1.4, ENG_BURN = 3.5;
const ENG_STROKES = ["Intake", "Compression", "Power", "Exhaust"];
/* piston travel from top dead centre, as a fraction of the stroke */
function engTravel(angle) { const a = angle * Math.PI / 180; return (1 + ENG_ROD - Math.cos(a) - Math.sqrt(ENG_ROD ** 2 - Math.sin(a) ** 2)) / 2; }
/* cylinder volume divided by the clearance volume */
const engVolume = (angle, cr) => 1 + (cr - 1) * engTravel(angle);
function engState(angle, cr) {
  const a = ((angle % 720) + 720) % 720, stroke = Math.floor(a / 180), v = engVolume(a, cr);
  const pressure = stroke === 0 ? 1 : stroke === 1 ? (cr / v) ** ENG_GAMMA : stroke === 2 ? ENG_BURN * (cr / v) ** ENG_GAMMA : 1.1;
  return { angle: a, stroke, name: ENG_STROKES[stroke], volume: v, pressure, intake: stroke === 0, exhaust: stroke === 3, spark: a >= 345 && a <= 372 };
}
const engEfficiency = cr => 1 - cr ** (1 - ENG_GAMMA);
if (typeof module !== "undefined") module.exports = { engState, engTravel, engVolume, engEfficiency };
