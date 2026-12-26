/* Nagel–Schreckenberg cellular automaton on a ring road: cells of 7.5 m, one step = 1 s. */
const TF_CELL = 7.5;
function tfRoad(cells, cars, random = Math.random) {
  const n = Math.max(0, Math.min(cells, Math.round(cars)));
  return { cells, random, t: 0, moved: 0, cars: Array.from({ length: n }, (_, i) => ({ x: Math.floor(i * cells / n), v: 0 })) };
}
// light: cell index where a red light stands, or null
function tfStep(road, vmax, brake, light = null) {
  const { cars, cells, random } = road;
  const next = cars.map((car, i) => {
    const ahead = cars[(i + 1) % cars.length];
    let gap = cars.length > 1 ? (ahead.x - car.x - 1 + cells) % cells : cells - 1;
    if (light !== null) gap = Math.min(gap, (light - car.x - 1 + cells) % cells);
    let v = Math.min(car.v + 1, vmax, gap);
    if (v > 0 && random() < brake) v--;
    return { x: (car.x + v) % cells, v };
  });
  road.cars = next; road.t++; road.moved += next.reduce((s, c) => s + c.v, 0);
  return road;
}
const tfSpeed = road => road.cars.length ? road.cars.reduce((s, c) => s + c.v, 0) / road.cars.length : 0;
if (typeof module !== "undefined") module.exports = { TF_CELL, tfRoad, tfStep, tfSpeed };
