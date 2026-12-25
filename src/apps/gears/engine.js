/* Compound gear train: each stage is a driver meshing a driven gear; a driven gear shares its shaft with the next driver. */
function gearTrain(stages, rpm, torque, eta) {
  const shafts = [{ rpm, torque }];
  for (const [z1, z2] of stages) {
    const s = shafts[shafts.length - 1];
    shafts.push({ rpm: -s.rpm * z1 / z2, torque: -s.torque * z2 / z1 * eta / 100 });
  }
  const out = shafts[shafts.length - 1];
  return { shafts, ratio: stages.reduce((r, [a, b]) => r * b / a, 1), rpm: out.rpm, torque: Math.abs(out.torque), powerIn: Math.abs(torque * rpm) * Math.PI / 30, powerOut: Math.abs(out.torque * out.rpm) * Math.PI / 30 };
}
/* angle of the driven gear so that its gap faces a tooth of the driver, centres on a horizontal line */
const gearPhase = (theta1, z1, z2) => Math.PI - Math.PI / z2 - theta1 * z1 / z2;
if (typeof module !== "undefined") module.exports = { gearTrain, gearPhase };
