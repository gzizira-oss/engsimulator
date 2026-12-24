const LAB_KEY = "engsimulator-faultlab";
let current, lastFault, record = { solved: 0, points: 0 };
try { record = Object.assign(record, JSON.parse(localStorage.getItem(LAB_KEY))); } catch (e) {}
const q = s => document.querySelector(s);

function show() {
  const c = current;
  q("#symptom").textContent = labSymptom(c);
  q("#checks").innerHTML = LAB_CHECKS.map(([k, label, unit]) => {
    const open = c.solved || c.seen.includes(k);
    return `<tr><th scope="row">${label}</th><td>${open ? `${c.readings[k]} ${unit}` : `<button type="button" data-check="${k}">Measure</button>`}</td><td>${open ? `${c.healthy[k]} ${unit}` : "—"}</td></tr>`;
  }).join("");
  q("#answers").innerHTML = Object.entries(LAB_FAULTS).map(([k, f]) => `<button type="button" data-fault="${k}" ${c.solved || c.wrong.includes(k) ? "disabled" : ""} class="${c.solved && k === c.fault ? "right" : c.wrong.includes(k) ? "wrong" : ""}">${f.name}</button>`).join("");
  q("#score").textContent = labScore(c);
  q("#result").innerHTML = c.solved ? `<h2>Correct: ${LAB_FAULTS[c.fault].name}</h2><p>${LAB_FAULTS[c.fault].why}</p><p>Your score: <b>${labScore(c)} / 100</b> with ${c.seen.length} measurement${c.seen.length === 1 ? "" : "s"}.</p>`
    : c.wrong.length ? `<p>Not that one. Take another measurement and compare it with the healthy value.</p>` : "";
  q("#record").textContent = record.solved ? `${record.solved} solved · average ${Math.round(record.points / record.solved)} / 100` : "No case solved yet";
}
function next() {
  const pool = Object.keys(LAB_FAULTS).filter(k => k !== lastFault);
  lastFault = pool[Math.floor(Math.random() * pool.length)];
  current = labCase(lastFault); show();
}
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.check) labCheck(current, b.dataset.check);
  else if (b.dataset.fault && !current.solved) {
    if (labAnswer(current, b.dataset.fault)) {
      record.solved++; record.points += labScore(current);
      try { localStorage.setItem(LAB_KEY, JSON.stringify(record)); } catch (err) {}
    }
  } else if (b.id === "next") return next();
  else return;
  show();
});
next();
