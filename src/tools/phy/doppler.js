add("doppler", "phy", "Doppler Effect", "Hear how frequency changes when a source moves.",
  [N("f", "Source frequency", "Hz", 440, 1, 100000), N("vs", "Source speed (towards observer)", "m/s", 30, -300, 300), N("c", "Speed of sound", "m/s", 343, 300, 1500)],
  v => { if (Math.abs(v.vs) >= v.c) return { err: "The source must be slower than sound for this formula." }; const a = v.f * v.c / (v.c - v.vs), b = v.f * v.c / (v.c + v.vs);
    return { out: [["Frequency heard in front", a, "Hz"], ["Frequency heard behind", b, "Hz"], ["Shift in front", a - v.f, "Hz"], ["Wavelength in front", (v.c - v.vs) / v.f, "m"]] }; },
  (g, v, r, t) => { const M = v.vs / v.c, sx = 400 + M * 90 * ((t % 4) - 2); for (let i = 0; i < 9; i++) { const age = (t * 2 % 1 + i) / 2, x = sx - M * 90 * age; D.circle(g, x, 210, age * 90, null, "#3ec8ff" + (i > 5 ? "44" : "aa")); } D.circle(g, sx, 210, 12, RED, null); D.circle(g, 730, 210, 14, "#4dffc3", null); D.text(g, 730, 250, "Observer", MUTED); });
