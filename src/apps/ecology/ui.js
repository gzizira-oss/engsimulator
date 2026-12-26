const q = s => document.querySelector(s), el = q("#plot"), g = el.getContext("2d");
const v = id => +q("#" + id).value;
function chart(series, T, unit, max) {
  g.clearRect(0, 0, 800, 440); g.font = "12px system-ui"; g.lineWidth = 1; g.strokeStyle = "#26315e"; g.fillStyle = "#8d9ac4";
  const X = i => 56 + i * 720, Y = n => 400 - n / max * 370;
  g.textAlign = "right"; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(56, Y(max * k / 4)); g.lineTo(776, Y(max * k / 4)); g.stroke(); g.fillText(Math.round(max * k / 4), 50, Y(max * k / 4) + 4); }
  g.textAlign = "center"; for (let k = 0; k <= 5; k++) g.fillText(Math.round(T * k / 5) + " " + unit, X(k / 5), 420);
  series.forEach(([data, colour, name], n) => { g.strokeStyle = colour; g.lineWidth = 2.5; g.beginPath(); data.forEach((val, i) => i ? g.lineTo(X(i / (data.length - 1)), Y(val)) : g.moveTo(X(0), Y(val))); g.stroke(); g.fillStyle = colour; g.textAlign = "left"; g.fillText("■ " + name, 66 + n * 130, 16); });
}
const list = rows => q("#readings").innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
function draw() {
  const mode = q("#mode").value; q("#epi").hidden = mode !== "sir"; q("#eco").hidden = mode !== "lv";
  document.querySelectorAll("input[type=range]").forEach(i => q(`#${i.id}-v`).textContent = i.value);
  if (mode === "sir") {
    const p = { r0: v("r0"), period: v("period"), vaccinated: v("vac") / 100 }, r = ecSIR(p), col = i => r.map(x => x[i] * 100);
    chart([[col(0), "#4aa8ff", "Susceptible %"], [col(1), "#ff5d73", "Infected %"], [col(2), "#3ddc97", "Immune %"]], 200, "d", 100);
    const peak = r.reduce((m, x, i) => x[1] > m[0] ? [x[1], i] : m, [0, 0]), last = r[r.length - 1];
    list([["Peak infected", (peak[0] * 100).toFixed(1) + " %"], ["Peak on day", Math.round(peak[1] * .1)], ["Caught it in total", (Math.max(0, last[2] - p.vaccinated) * 100).toFixed(1) + " %"], ["Herd immunity needs", (ecHerd(p.r0) * 100).toFixed(0) + " % immune"]]);
    const stops = p.vaccinated >= ecHerd(p.r0);
    q("#status").textContent = stops ? "Enough people are immune: the outbreak cannot grow." : "The outbreak grows."; q("#status").className = stops ? "good" : "warn";
  } else {
    const p = { a: v("a"), b: v("b"), c: v("c"), d: v("d"), x: v("x"), y: v("y") }, r = ecLV(p), prey = r.map(z => z[0]), pred = r.map(z => z[1]);
    chart([[prey, "#3ddc97", "Prey"], [pred, "#ff5d73", "Predators"]], 100, "", Math.ceil(Math.max(...prey, ...pred) * 1.1 / 20) * 20);
    list([["Prey range", `${Math.min(...prey).toFixed(1)} to ${Math.max(...prey).toFixed(1)}`], ["Predator range", `${Math.min(...pred).toFixed(1)} to ${Math.max(...pred).toFixed(1)}`], ["Balance point", `${(p.c / p.d).toFixed(0)} prey, ${(p.a / p.b).toFixed(0)} predators`]]);
    q("#status").textContent = "The two populations rise and fall in turn: predators peak after their prey."; q("#status").className = "good";
  }
}
document.querySelectorAll("input,select").forEach(i => i.addEventListener("input", draw));
draw();
