/* Titration of a monoprotic acid with sodium hydroxide at 25 °C. pH from the charge balance, solved by bisection:
   [H+] + [Na+] = [OH-] + Ca·Ka / (Ka + [H+]); a strong acid is fully dissociated. */
const TI_ACIDS = { hcl: { name: "Hydrochloric acid (strong)", ka: Infinity }, formic: { name: "Formic acid (pKa 3.75)", ka: 10 ** -3.75 }, acetic: { name: "Acetic acid (pKa 4.76)", ka: 10 ** -4.76 }, hocl: { name: "Hypochlorous acid (pKa 7.53)", ka: 10 ** -7.53 } };
const TI_INDICATORS = { phenol: { name: "Phenolphthalein", lo: 8.2, hi: 10, a: [225, 235, 255], b: [233, 30, 140] }, btb: { name: "Bromothymol blue", lo: 6, hi: 7.6, a: [240, 205, 40], b: [35, 110, 230] }, orange: { name: "Methyl orange", lo: 3.1, hi: 4.4, a: [225, 55, 45], b: [240, 200, 40] } };
function tiPH({ acid, ca, va, cb }, vb) {
  const total = va + vb, A = ca * va / total, Na = cb * vb / total, ka = TI_ACIDS[acid].ka;
  const balance = H => H + Na - 1e-14 / H - (ka === Infinity ? A : A * ka / (ka + H));
  let lo = -15, hi = 1;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; balance(10 ** mid) > 0 ? hi = mid : lo = mid; }
  return -(lo + hi) / 2;
}
const tiEquivalence = ({ ca, va, cb }) => ca * va / cb;
if (typeof module !== "undefined") module.exports = { tiPH, tiEquivalence, TI_ACIDS, TI_INDICATORS };
