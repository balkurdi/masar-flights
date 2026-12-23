// Masar background check for the Android app (Capacitor Background Runner).
// Android runs 'checkFlights' about every 15 minutes, even when the app is closed.
// It looks at each watched flight's live position (free ADS-B data) and shows a notification
// when the plane takes off, passes halfway, is about 30 minutes from landing, or has landed.
// The app sends the watch list with 'setState'. Nothing here costs AeroDataBox units.

const R = 6371, rad = d => d * Math.PI / 180;
function distKm(a, b) {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function kvGet(k, d) { try { const v = CapacitorKV.get(k); return v && v.value ? JSON.parse(v.value) : d; } catch (e) { return d; } }
function kvSet(k, v) { CapacitorKV.set(k, JSON.stringify(v)); }
async function getJSON(url) {
  const r = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
let nid = Math.floor(Date.now() / 1000) % 2000000000;
function notify(title, body) {
  CapacitorNotifications.schedule([{ id: nid++, title, body, scheduleAt: new Date(Date.now() + 1000) }]);
}
const TXT = {
  en: {
    takeoff: (id, d, a) => `🛫 ${id} took off from ${d}, heading to ${a}.`,
    half: (id, a) => `✈️ ${id} is halfway to ${a}.`,
    near: (id, a) => `🛬 ${id} lands in ${a} in about 30 minutes.`,
    landed: (id, a) => `🛬 ${id} has landed in ${a}.`,
    done: id => `Stopped watching ${id}.`
  },
  ar: {
    takeoff: (id, d, a) => `🛫 أقلعت رحلة ${id} من ${d} متجهة إلى ${a}.`,
    half: (id, a) => `✈️ رحلة ${id} قطعت نصف الطريق إلى ${a}.`,
    near: (id, a) => `🛬 باقي نحو 30 دقيقة على هبوط ${id} في ${a}.`,
    landed: (id, a) => `🛬 هبطت رحلة ${id} في ${a}.`,
    done: id => `أُوقفت متابعة رحلة ${id}.`
  }
};

async function checkOne(w, L) {
  const cs = w.cs || w.id;
  let ac = null, route = w.route || null;
  try { const j = await getJSON(`https://api.adsb.lol/v2/callsign/${encodeURIComponent(cs)}`); ac = j && j.ac && j.ac[0] || null; } catch (e) { console.log('adsb ' + e); }
  if (!route) {
    try {
      const j = await getJSON(`https://api.adsbdb.com/v0/callsign/${encodeURIComponent(cs)}`);
      const fr = j && j.response && j.response.flightroute;
      if (fr) route = { from: fr.origin.municipality || fr.origin.iata_code, to: fr.destination.municipality || fr.destination.iata_code,
        dep: { lat: fr.origin.latitude, lon: fr.origin.longitude }, arr: { lat: fr.destination.latitude, lon: fr.destination.longitude } };
      w.route = route;
    } catch (e) { console.log('route ' + e); }
  }
  const from = route ? route.from : '', to = route ? route.to : '';
  const prev = w.st || 'unknown';
  let st = prev, progress = w.progress || 0, mins = null;
  if (ac && ac.lat != null) {
    const ground = ac.alt_baro === 'ground';
    if (!ground) st = 'air';
    else if (route && distKm({ lat: ac.lat, lon: ac.lon }, route.arr) < 15) st = 'landed';
    else st = 'ground';
    if (route && st === 'air') {
      const done = distKm(route.dep, { lat: ac.lat, lon: ac.lon }), left = distKm({ lat: ac.lat, lon: ac.lon }, route.arr);
      progress = done / (done + left);
      const kmh = (ac.gs || 0) * 1.852;
      if (kmh > 150) mins = left / kmh * 60;
    }
  } else if (prev === 'air' && progress > 0.85) {
    st = 'landed'; // the plane stopped broadcasting close to its destination
  }
  if (st === 'air' && prev !== 'air') notify('Masar ' + w.id, L.takeoff(w.id, from, to));
  if (st === 'air' && progress >= 0.5 && (w.progress || 0) < 0.5 && prev === 'air') notify('Masar ' + w.id, L.half(w.id, to));
  if (st === 'air' && mins != null && mins <= 40 && !w.nearSent) { notify('Masar ' + w.id, L.near(w.id, to)); w.nearSent = true; }
  if (st === 'landed' && prev !== 'landed') { notify('Masar ' + w.id, L.landed(w.id, to)); w.doneAt = Date.now(); }
  w.st = st; w.progress = progress; w.checked = Date.now();
}

addEventListener('setState', (resolve, reject, args) => {
  try {
    const old = kvGet('watches', []);
    const keep = {};
    for (const o of old) keep[o.id] = o;
    const list = ((args && args.watches) || []).map(x => Object.assign({ since: Date.now() }, keep[x.id] || {}, x));
    kvSet('watches', list);
    kvSet('lang', (args && args.lang) || 'en');
    if (args && args.build) kvSet('build', args.build);
    resolve();
  } catch (e) { reject(e); }
});

addEventListener('checkFlights', async (resolve, reject, args) => {
  try {
    const L = TXT[kvGet('lang', 'en')] || TXT.en;
    let list = kvGet('watches', []);
    for (const w of list) {
      if (w.doneAt) continue;
      try { await checkOne(w, L); } catch (e) { console.log('check ' + w.id + ' ' + e); }
    }
    // Forget flights that landed over an hour ago, or that were watched more than 3 days ago.
    list = list.filter(w => !(w.doneAt && Date.now() - w.doneAt > 3600e3) && Date.now() - (w.since || Date.now()) < 3 * 24 * 3600e3);
    kvSet('watches', list);
    try { await checkUpdate(); } catch (e) { console.log('update ' + e); }
    resolve();
  } catch (e) { console.log('checkFlights ' + e); resolve(); }
});

// About twice a day, see whether a newer Masar build is on GitHub and say so once per build.
async function checkUpdate() {
  const mine = Number(kvGet('build', 0)), last = Number(kvGet('updAt', 0));
  if (!mine || Date.now() - last < 12 * 3600e3) return;
  kvSet('updAt', Date.now());
  const r = await fetch('https://api.github.com/repos/balkurdi/masar-flights/releases/tags/latest', { headers: { Accept: 'application/vnd.github+json' } });
  if (!r.ok) return;
  const rel = await r.json(), m = String(rel.name || '').match(/(\d+)\s*$/), nb = m ? Number(m[1]) : 0;
  if (nb > mine && Number(kvGet('updTold', 0)) !== nb) {
    kvSet('updTold', nb);
    const ar = kvGet('lang', 'en') === 'ar';
    CapacitorNotifications.schedule([{ id: 900000 + (nb % 1000), title: ar ? 'مسار' : 'Masar',
      body: ar ? 'في نسخة جديدة من مسار. افتح التطبيق واكبس «حدّث الآن».' : 'A new version of Masar is ready. Open the app and tap "Update now".',
      scheduleAt: new Date(Date.now() + 1000) }]);
  }
}
