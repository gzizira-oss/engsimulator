/* Two classic population models, integrated with fourth order Runge–Kutta. */
function ecRun(f, y0, days, dt = .1) {
  const rows = [y0.slice()]; let y = y0.slice();
  const add = (a, k, h) => a.map((v, i) => v + h * k[i]);
  for (let i = 1; i <= Math.round(days / dt); i++) {
    const k1 = f(y), k2 = f(add(y, k1, dt / 2)), k3 = f(add(y, k2, dt / 2)), k4 = f(add(y, k3, dt));
    y = y.map((v, j) => v + dt / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j])); rows.push(y);
  }
  return rows;
}
/* SIR: susceptible, infected, recovered, as fractions of the population */
function ecSIR({ r0, period, vaccinated, start = .001, days = 200 }) {
  const gamma = 1 / period, beta = r0 * gamma;
  return ecRun(([s, i]) => [-beta * s * i, beta * s * i - gamma * i, gamma * i], [Math.max(0, 1 - vaccinated - start), start, vaccinated], days);
}
/* Lotka–Volterra: x prey, y predators */
function ecLV({ a, b, c, d, x, y, time = 100 }) {
  return ecRun(([p, q]) => [a * p - b * p * q, d * p * q - c * q], [x, y], time, .02);
}
const ecHerd = r0 => r0 > 1 ? 1 - 1 / r0 : 0;
if (typeof module !== "undefined") module.exports = { ecRun, ecSIR, ecLV, ecHerd };
