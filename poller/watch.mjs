// Background flight watcher. Runs every few minutes on GitHub Actions.
// 1) Reads "watch"/"unwatch" commands that the app posts to the private ntfy commands topic.
// 2) Checks every watched flight and sends alerts (ntfy push + WhatsApp via CallMeBot) when something changes.
// State is kept in .state/state.json, carried between runs by the Actions cache (not committed to the repo).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { getFlight, parseFlight, indexAirports, detectEvents } from '../web/core.js';

const env = k => (process.env[k] || '').trim();
const SERVER = (env('NTFY_SERVER') || 'https://ntfy.sh').replace(/\/+$/, '');
const CMD = env('NTFY_CMD_TOPIC'), ALERT = env('NTFY_ALERT_TOPIC');
const KEY = env('AIRLABS_KEY'), PHONE = env('WHATSAPP_PHONE'), WAKEY = env('CALLMEBOT_APIKEY');
const APP_URL = env('APP_URL');
const STATE = new URL('../.state/state.json', import.meta.url);

if (!CMD || !ALERT) { console.log('NTFY_CMD_TOPIC / NTFY_ALERT_TOPIC secrets are not set yet. Nothing to do.'); process.exit(0); }

const ap = indexAirports(JSON.parse(await readFile(new URL('../web/data/airports.json', import.meta.url), 'utf8')));
let state = { lastCmd: null, watches: {} };
try { state = JSON.parse(await readFile(STATE, 'utf8')); } catch { console.log('No saved state, starting fresh.'); }

// ---- 1. commands ----
const since = state.lastCmd || '12h';
const res = await fetch(`${SERVER}/${encodeURIComponent(CMD)}/json?poll=1&since=${encodeURIComponent(since)}`);
if (res.ok) {
  for (const line of (await res.text()).split('\n')) {
    if (!line.trim()) continue;
    let m; try { m = JSON.parse(line); } catch { continue; }
    if (m.event !== 'message') continue;
    state.lastCmd = m.id;
    let c; try { c = JSON.parse(m.message); } catch { continue; }
    const f = parseFlight(c.flight);
    if (!f) continue;
    const id = f.iata || f.icao;
    if (c.cmd === 'watch' && !state.watches[id]) { state.watches[id] = { since: Date.now(), lang: c.lang === 'en' ? 'en' : 'ar', snap: null }; console.log('watch', id); }
    if (c.cmd === 'unwatch' && state.watches[id]) { delete state.watches[id]; console.log('unwatch', id); await notify(c.lang === 'en' ? `Stopped watching ${id}` : `أُوقفت متابعة رحلة ${id}`, id, 2); }
  }
} else console.log('Could not read commands:', res.status);

// ---- 2. check flights ----
for (const [id, w] of Object.entries(state.watches)) {
  if (Date.now() - w.since > 3 * 24 * 3600e3) { delete state.watches[id]; continue; } // give up after 3 days
  if (w.doneAt) { if (Date.now() - w.doneAt > 45 * 60e3) delete state.watches[id]; continue; } // flight finished: no more alerts
  let cur = null;
  try { cur = await getFlight(id, { key: KEY, ap }); } catch (e) { console.log(id, 'error', e.message); continue; }
  if (!cur) { console.log(id, 'no data yet'); if (!w.announced) { await notify(w.lang === 'en' ? `Watching ${id}. Alerts start once flight data appears.` : `تمت إضافة رحلة ${id} للمتابعة. تبدأ التنبيهات عند ظهور بياناتها.`, id, 2); w.announced = true; } continue; }
  // Keep only what the comparison needs, so the state stays small.
  const snap = { status: cur.status, iata: cur.iata, icao: cur.icao, progress: cur.progress, eta: cur.eta, updated: cur.updated,
    dep: cur.dep && { iata: cur.dep.iata, city: cur.dep.city, ar: cur.dep.ar, tz: cur.dep.tz, delay: cur.dep.delay, gate: cur.dep.gate, est: cur.dep.est },
    arr: cur.arr && { iata: cur.arr.iata, city: cur.arr.city, ar: cur.arr.ar, tz: cur.arr.tz, delay: cur.arr.delay, gate: cur.arr.gate, baggage: cur.arr.baggage } };
  // ADS-B only sees planes that are transmitting: a plane that vanished near its destination has landed.
  if (w.snap?.status === 'en-route' && cur.source === 'adsb' && (cur.status === 'unknown' || !cur.pos) && (w.snap.progress || 0) > 0.9) snap.status = 'landed';
  const evs = detectEvents(w.announced ? w.snap : null, snap);
  w.announced = true;
  for (const e of evs) await notify(w.lang === 'en' ? e.en : e.ar, id, e.priority);
  w.snap = snap;
  if (['landed', 'cancelled'].includes(snap.status)) w.doneAt ??= Date.now();
  if (w.doneAt && Date.now() - w.doneAt > 45 * 60e3) delete state.watches[id];
}

await mkdir(new URL('../.state/', import.meta.url), { recursive: true });
await writeFile(STATE, JSON.stringify(state));
console.log('Watching:', Object.keys(state.watches).join(', ') || 'none');

async function notify(text, id, priority = 3) {
  console.log('ALERT', id, '-', priority);
  const headers = { Title: 'Masar ' + id, Priority: String(priority), Tags: 'airplane' };
  if (APP_URL) headers.Click = `${APP_URL.replace(/\/+$/, '')}/?f=${encodeURIComponent(id)}`;
  try { await fetch(`${SERVER}/${encodeURIComponent(ALERT)}`, { method: 'POST', body: text, headers }); } catch (e) { console.log('ntfy failed', e.message); }
  if (PHONE && WAKEY && priority >= 3) {
    try { await fetch(`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(PHONE)}&apikey=${encodeURIComponent(WAKEY)}&text=${encodeURIComponent(text)}`); } catch (e) { console.log('whatsapp failed', e.message); }
  }
}
