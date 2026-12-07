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

  // sum of the 3 start/end pairs on the hours form: p = [s1,e1,s2,e2,s3,e3]
  function sumPairs(p) {
    let t = 0;
    for (let i = 0; i < 6; i += 2) if (valid(p[i]) && valid(p[i + 1])) {
      let d = toMin(p[i + 1]) - toMin(p[i]); if (d < 0) d += 1440; t += d;
    }
    return t;
  }

  // one row of the hours report: manual override from the driver wins, else computed from the work card rows of that date
  function hoursRow(cards, hours, date) {
    const o = hours && hours[date];
    if (o) return { p: o.p.slice(0, 6), rest: o.rest || '', total: sumPairs(o.p), manual: true };
    const rows = Object.values(cards || {}).flatMap(c => c.rows).filter(r => r.date === date);
    const h = dayHours(rows);
    const p = [0, 1, 2].flatMap(k => h.blocks[k] ? [fmt(h.blocks[k].s % 1440), fmt(h.blocks[k].e % 1440)] : ['', '']);
    return { p, rest: h.total && h.rest ? fmt(h.rest) : '', total: h.total, manual: false };
  }

  // Sunday of the week (paper card is weekly)
  function weekStart(iso) {
    const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() - d.getDay());
    return d.toISOString().slice(0, 10);
  }
  function addDays(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  // does the week starting at ws touch month m ('YYYY-MM')?
  const weekInMonth = (ws, m) => ws.slice(0, 7) === m || addDays(ws, 6).slice(0, 7) === m;

  return { GAP, toMin, fmt, valid, dayHours, sumPairs, hoursRow, weekStart, addDays, weekInMonth };
})();
if (typeof module !== 'undefined') module.exports = Calc;
