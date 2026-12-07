// Shared calculations for driver + office pages.
const Calc = (() => {
  // shortcut: trips with a gap of up to 30 min count as one continuous shift; make it a setting if the office wants another rule.
  const GAP = 30;
  const toMin = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
  const fmt = m => { m = Math.round(m); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const valid = t => /^\d{1,2}:\d{2}$/.test(t || '');

  // trips: [{dep,end}] -> {blocks:[{s,e}] (max 3, minutes), rest, total}
  function dayHours(trips) {
    const iv = (trips || []).filter(t => valid(t.dep) && valid(t.end)).map(t => {
      const s = toMin(t.dep); let e = toMin(t.end);
      if (e < s) e += 1440; // trip past midnight
      return { s, e };
    }).sort((a, b) => a.s - b.s);
    const merged = [];
    for (const x of iv) {
      const last = merged[merged.length - 1];
      if (last && x.s - last.e <= GAP) last.e = Math.max(last.e, x.e);
      else merged.push({ ...x });
    }
    const total = merged.reduce((a, b) => a + (b.e - b.s), 0);
    const rest = merged.length ? merged[merged.length - 1].e - merged[0].s - total : 0;
    // paper form has 3 start/end pairs: fold any extra blocks into the third
    const blocks = merged.slice(0, 3);
    if (merged.length > 3) blocks[2] = { s: merged[2].s, e: merged[merged.length - 1].e };
    return { blocks, rest, total };
  }

  return { GAP, toMin, fmt, valid, dayHours };
})();
if (typeof module !== 'undefined') module.exports = Calc;
