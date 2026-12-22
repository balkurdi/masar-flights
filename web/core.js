// Shared flight-data logic for the web app and the background watcher (GitHub Actions).
// Runs in the browser and in Node 20+ (global fetch). No dependencies.

export const ADSB = 'https://api.adsb.lol/v2';
export const ADSBDB = 'https://api.adsbdb.com/v0';
export const AIRLABS = 'https://airlabs.co/api/v9';

// Common airlines: IATA code -> ICAO code (used to build the radio callsign, e.g. RJ185 -> RJA185).
export const AIRLINES = {
  RJ: ['RJA', 'Royal Jordanian', 'الملكية الأردنية'], EK: ['UAE', 'Emirates', 'طيران الإمارات'],
  QR: ['QTR', 'Qatar Airways', 'القطرية'], EY: ['ETD', 'Etihad', 'الاتحاد'], TK: ['THY', 'Turkish Airlines', 'التركية'],
  SV: ['SVA', 'Saudia', 'السعودية'], MS: ['MSR', 'EgyptAir', 'مصر للطيران'], LH: ['DLH', 'Lufthansa', 'لوفتهانزا'],
  AF: ['AFR', 'Air France', 'إير فرانس'], BA: ['BAW', 'British Airways', 'البريطانية'], KL: ['KLM', 'KLM', 'كي إل إم'],
  AZ: ['ITY', 'ITA Airways', 'إيتا'], FZ: ['FDB', 'flydubai', 'فلاي دبي'], G9: ['ABY', 'Air Arabia', 'العربية للطيران'],
  XY: ['KNE', 'flynas', 'طيران ناس'], F3: ['FAD', 'flyadeal', 'طيران أديل'], W6: ['WZZ', 'Wizz Air', 'ويز إير'],
  W4: ['WMT', 'Wizz Air Malta', 'ويز إير'], '5W': ['WAZ', 'Wizz Air Abu Dhabi', 'ويز إير'], FR: ['RYR', 'Ryanair', 'رايان إير'],
  U2: ['EZY', 'easyJet', 'إيزي جت'], PC: ['PGT', 'Pegasus', 'بيغاسوس'], LX: ['SWR', 'Swiss', 'السويسرية'],
  OS: ['AUA', 'Austrian', 'النمساوية'], SN: ['BEL', 'Brussels Airlines', 'بروكسل'], IB: ['IBE', 'Iberia', 'إيبيريا'],
  VY: ['VLG', 'Vueling', 'فويلنغ'], A3: ['AEE', 'Aegean', 'إيجيان'], ME: ['MEA', 'Middle East Airlines', 'طيران الشرق الأوسط'],
  GF: ['GFA', 'Gulf Air', 'طيران الخليج'], WY: ['OMA', 'Oman Air', 'الطيران العماني'], KU: ['KAC', 'Kuwait Airways', 'الكويتية'],
  J9: ['JZR', 'Jazeera Airways', 'طيران الجزيرة'], IA: ['IAW', 'Iraqi Airways', 'العراقية'], RB: ['SYR', 'Syrian Air', 'السورية'],
  '6E': ['IGO', 'IndiGo', 'إنديغو'], AI: ['AIC', 'Air India', 'طيران الهند'], PK: ['PIA', 'PIA', 'الباكستانية'],
  UA: ['UAL', 'United', 'يونايتد'], AA: ['AAL', 'American', 'أمريكان'], DL: ['DAL', 'Delta', 'دلتا'], AC: ['ACA', 'Air Canada', 'طيران كندا'],
  SQ: ['SIA', 'Singapore Airlines', 'السنغافورية'], CX: ['CPA', 'Cathay Pacific', 'كاثي باسيفيك'], ET: ['ETH', 'Ethiopian', 'الإثيوبية'],
  KQ: ['KQA', 'Kenya Airways', 'الكينية'], AT: ['RAM', 'Royal Air Maroc', 'الملكية المغربية'], TU: ['TAR', 'Tunisair', 'التونسية'],
  AH: ['DAH', 'Air Algérie', 'الجوية الجزائرية'], LO: ['LOT', 'LOT', 'لوت'], JU: ['ASL', 'Air Serbia', 'الصربية'],
  OU: ['CTN', 'Croatia Airlines', 'الكرواتية'], SK: ['SAS', 'SAS', 'إس إيه إس'], AY: ['FIN', 'Finnair', 'فين إير'],
  TP: ['TAP', 'TAP Portugal', 'البرتغالية'], EI: ['EIN', 'Aer Lingus', 'إير لينغوس'], DE: ['CFG', 'Condor', 'كوندور'],
  X3: ['TUI', 'TUIfly', 'توي'], '4Y': ['OCN', 'Discover', 'ديسكفر'], EW: ['EWG', 'Eurowings', 'يورووينغز'],
  NE: ['NMA', 'Nesma Airlines', 'طيران ناسما'], R5: ['JAV', 'Jordan Aviation', 'الأردنية للطيران']
};

const ICAO2IATA = Object.fromEntries(Object.entries(AIRLINES).map(([k, v]) => [v[0], k]));

// Parse what the person typed: "RJ 185", "rj185", "RJA185".
export function parseFlight(input) {
  const s = String(input || '').toUpperCase().replace(/[\s\-]/g, '');
  let m = s.match(/^([A-Z]{3})(\d{1,4}[A-Z]?)$/);
  if (m) {
    const iata = ICAO2IATA[m[1]] || null, num = m[2].replace(/^0+(?=\d)/, '');
    return { icaoAirline: m[1], iataAirline: iata, num, iata: iata ? iata + num : null, icao: m[1] + num };
  }
  m = s.match(/^([A-Z0-9]{2})(\d{1,4}[A-Z]?)$/);
  if (m && /[A-Z]/.test(m[1])) {
    const num = m[2].replace(/^0+(?=\d)/, '');
    const icaoA = AIRLINES[m[1]]?.[0] || null;
    return { iataAirline: m[1], icaoAirline: icaoA, num, iata: m[1] + num, icao: icaoA ? icaoA + num : null };
  }
  return null;
}

export function airlineName(iata, lang = 'ar') {
  const a = AIRLINES[iata];
  return a ? (lang === 'ar' ? a[2] : a[1]) : iata || '';
}

async function getJSON(url, { timeout = 15000, headers } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

// ---------- geometry ----------
const R = 6371;
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
export function distKm(a, b) {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function interp(a, b, f) { // point a fraction f along the great circle from a to b
  const p1 = [rad(a.lat), rad(a.lon)], p2 = [rad(b.lat), rad(b.lon)];
  const d = distKm(a, b) / R;
  if (d === 0) return { lat: a.lat, lon: a.lon };
  const A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
  const x = A * Math.cos(p1[0]) * Math.cos(p1[1]) + B * Math.cos(p2[0]) * Math.cos(p2[1]);
  const y = A * Math.cos(p1[0]) * Math.sin(p1[1]) + B * Math.cos(p2[0]) * Math.sin(p2[1]);
  const z = A * Math.sin(p1[0]) + B * Math.sin(p2[0]);
  return { lat: deg(Math.atan2(z, Math.sqrt(x * x + y * y))), lon: deg(Math.atan2(y, x)) };
}
export function bearing(a, b) {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}
const COMPASS_AR = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];
const COMPASS_EN = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export function compass(h, lang = 'ar') { if (h == null) return ''; const i = Math.round(h / 45) % 8; return (lang === 'ar' ? COMPASS_AR : COMPASS_EN)[i]; }

// ---------- airports ----------
const CITY_AR = { AMM: 'عمّان', ADJ: 'عمّان (ماركا)', AQJ: 'العقبة', FCO: 'روما', CIA: 'روما', NAP: 'نابولي', MXP: 'ميلانو', LIN: 'ميلانو', BGY: 'ميلانو (برغامو)', VCE: 'البندقية',
  DXB: 'دبي', DWC: 'دبي', AUH: 'أبوظبي', SHJ: 'الشارقة', DOH: 'الدوحة', IST: 'إسطنبول', SAW: 'إسطنبول', AYT: 'أنطاليا', TZX: 'طرابزون', ESB: 'أنقرة', CAI: 'القاهرة', SSH: 'شرم الشيخ', HRG: 'الغردقة',
  JED: 'جدة', RUH: 'الرياض', DMM: 'الدمام', MED: 'المدينة المنورة', TUU: 'تبوك', AHB: 'أبها', KWI: 'الكويت', BAH: 'المنامة', MCT: 'مسقط', BEY: 'بيروت', BGW: 'بغداد', EBL: 'أربيل', BSR: 'البصرة', DAM: 'دمشق',
  LHR: 'لندن', LGW: 'لندن', STN: 'لندن', CDG: 'باريس', ORY: 'باريس', FRA: 'فرانكفورت', MUC: 'ميونخ', BER: 'برلين', AMS: 'أمستردام', BRU: 'بروكسل', GVA: 'جنيف', ZRH: 'زيورخ', VIE: 'فيينا',
  BUD: 'بودابست', PRG: 'براغ', SJJ: 'سراييفو', ATH: 'أثينا', LCA: 'لارنكا', MAD: 'مدريد', BCN: 'برشلونة', LIS: 'لشبونة', WAW: 'وارسو', OTP: 'بوخارست', SOF: 'صوفيا', BEG: 'بلغراد', CPH: 'كوبنهاغن', ARN: 'ستوكهولم',
  TUN: 'تونس', CMN: 'الدار البيضاء', ALG: 'الجزائر', TBS: 'تبليسي', GYD: 'باكو', SVO: 'موسكو', JFK: 'نيويورك', EWR: 'نيويورك', ORD: 'شيكاغو', DTW: 'ديترويت', IAD: 'واشنطن', YUL: 'مونتريال', YYZ: 'تورنتو',
  BKK: 'بانكوك', KUL: 'كوالالمبور', SIN: 'سنغافورة', DEL: 'دلهي', BOM: 'مومباي', KHI: 'كراتشي', ADD: 'أديس أبابا', NBO: 'نيروبي', TLV: 'تل أبيب' };
export const cityName = (a, lang = 'ar') => a ? (lang === 'ar' ? (a.ar || a.city || a.iata) : (a.city || a.iata)) || '' : '';
// airports: array of [iata, icao, name, city, country, lat, lon, tz]
export function indexAirports(list) {
  const byIata = new Map(), byIcao = new Map();
  for (const r of list) {
    const o = { iata: r[0], icao: r[1], name: r[2], city: r[3], country: r[4], lat: r[5], lon: r[6], tz: r[7], ar: CITY_AR[r[0]] };
    byIata.set(o.iata, o); if (o.icao) byIcao.set(o.icao, o);
  }
  return { all: [...byIata.values()], byIata, byIcao, find: c => c ? (byIata.get(c.toUpperCase()) || byIcao.get(c.toUpperCase()) || null) : null };
}

const utc = s => s ? new Date(String(s).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? '' : 'Z')).getTime() : null;

// ---------- providers ----------
// AirLabs (needs a free API key): schedules, delays, gates, live position.
export async function airlabsFlight(f, key, ap) {
  const q = f.iata ? 'flight_iata=' + f.iata : 'flight_icao=' + f.icao;
  const j = await getJSON(`${AIRLABS}/flight?${q}&api_key=${encodeURIComponent(key)}`);
  if (j?.error) throw new Error(j.error.message || 'AirLabs error');
  const r = j?.response;
  if (!r || !r.dep_iata) return null;
  const dep = ap.find(r.dep_iata) || { iata: r.dep_iata }, arr = ap.find(r.arr_iata) || { iata: r.arr_iata };
  const st = { 'en-route': 'en-route', active: 'en-route', landed: 'landed', scheduled: 'scheduled', cancelled: 'cancelled', diverted: 'diverted', incident: 'diverted' }[r.status] || 'unknown';
  const out = {
    source: 'airlabs', iata: r.flight_iata || f.iata, icao: r.flight_icao || f.icao, callsign: r.flight_icao || f.icao,
    airline: r.airline_iata || f.iataAirline,
    dep: { ...dep, sched: utc(r.dep_time_utc), est: utc(r.dep_estimated_utc), act: utc(r.dep_actual_utc), terminal: r.dep_terminal, gate: r.dep_gate, delay: r.dep_delayed ?? null },
    arr: { ...arr, sched: utc(r.arr_time_utc), est: utc(r.arr_estimated_utc), act: utc(r.arr_actual_utc), terminal: r.arr_terminal, gate: r.arr_gate, baggage: r.arr_baggage, delay: r.arr_delayed ?? r.delayed ?? null },
    status: st,
    aircraft: { reg: r.reg_number, type: r.aircraft_icao, hex: r.hex },
    pos: r.lat != null ? { lat: r.lat, lon: r.lng, heading: r.dir, altM: r.alt, speedKmh: r.speed, vs: r.v_speed, onGround: st !== 'en-route', ts: (r.updated || 0) * 1000 } : null,
    updated: Date.now()
  };
  finish(out);
  return out;
}

export async function airlabsBoard(airport, dir, key, ap) {
  const p = dir === 'arr' ? 'arr_iata' : 'dep_iata';
  const j = await getJSON(`${AIRLABS}/schedules?${p}=${airport}&api_key=${encodeURIComponent(key)}`);
  if (j?.error) throw new Error(j.error.message || 'AirLabs error');
  const now = Date.now();
  return (j?.response || []).map(r => {
    const t = utc(dir === 'arr' ? (r.arr_time_utc) : (r.dep_time_utc));
    const est = utc(dir === 'arr' ? r.arr_estimated_utc : r.dep_estimated_utc);
    const other = ap.find(dir === 'arr' ? r.dep_iata : r.arr_iata);
    return { flight: r.flight_iata || r.flight_icao, airline: r.airline_iata, other: other || { iata: dir === 'arr' ? r.dep_iata : r.arr_iata }, time: t, est, delay: (dir === 'arr' ? r.arr_delayed : r.dep_delayed) ?? r.delayed ?? null, status: r.status, gate: dir === 'arr' ? r.arr_gate : r.dep_gate, terminal: dir === 'arr' ? r.arr_terminal : r.dep_terminal, codeshare: !!r.cs_flight_iata };
  }).filter(x => !x.codeshare && x.time && x.time > now - 3 * 3600e3).sort((a, b) => a.time - b.time).slice(0, 80);
}

// Keyless: live ADS-B position (adsb.lol) + route (adsbdb).
export async function adsbByCallsign(cs) {
  const j = await getJSON(`${ADSB}/callsign/${cs}`);
  const list = (j?.ac || []).filter(a => a.lat != null);
  list.sort((a, b) => (a.seen_pos ?? 99) - (b.seen_pos ?? 99));
  return list[0] || null;
}
export async function adsbAround(lat, lon, nm = 40) {
  const j = await getJSON(`${ADSB}/point/${lat}/${lon}/${nm}`);
  return (j?.ac || []).filter(a => a.lat != null && a.flight);
}
export async function routeByCallsign(cs, ap) {
  const j = await getJSON(`${ADSBDB}/callsign/${cs}`);
  const fr = j?.response?.flightroute;
  if (!fr) return null;
  const pick = x => x ? (ap.find(x.iata_code) || ap.find(x.icao_code) || { iata: x.iata_code, icao: x.icao_code, name: x.name, city: x.municipality, lat: x.latitude, lon: x.longitude }) : null;
  return { origin: pick(fr.origin), destination: pick(fr.destination), airline: fr.airline?.iata, airlineName: fr.airline?.name, iata: fr.callsign_iata };
}
export async function aircraftByHex(hex) {
  const j = await getJSON(`${ADSBDB}/aircraft/${hex}`);
  const a = j?.response?.aircraft;
  return a ? { reg: a.registration, type: a.icao_type, model: [a.manufacturer, a.type].filter(Boolean).join(' '), owner: a.registered_owner, photo: a.url_photo_thumbnail } : null;
}
export async function airlineIcao(iata) {
  if (AIRLINES[iata]) return AIRLINES[iata][0];
  const j = await getJSON(`${ADSBDB}/airline/${iata}`);
  const r = Array.isArray(j?.response) ? j.response[0] : null;
  return r?.icao || null;
}

export async function keylessFlight(f, ap) {
  let icao = f.icao;
  if (!icao && f.iataAirline) { const a = await airlineIcao(f.iataAirline); if (a) icao = a + f.num; }
  if (!icao) return null;
  const [ac, route] = await Promise.all([adsbByCallsign(icao).catch(() => null), routeByCallsign(icao, ap).catch(() => null)]);
  if (!ac && !route) return null;
  const out = {
    source: 'adsb', iata: route?.iata || f.iata, icao, callsign: icao, airline: route?.airline || f.iataAirline,
    dep: route?.origin ? { ...route.origin } : null, arr: route?.destination ? { ...route.destination } : null,
    status: 'unknown', aircraft: ac ? { hex: ac.hex, reg: ac.r, type: ac.t } : {},
    pos: ac ? { lat: ac.lat, lon: ac.lon, heading: ac.track ?? ac.true_heading ?? null, altM: ac.alt_baro === 'ground' ? 0 : Math.round((ac.alt_geom ?? ac.alt_baro ?? 0) * 0.3048), speedKmh: ac.gs != null ? Math.round(ac.gs * 1.852) : null, vs: ac.baro_rate != null ? +(ac.baro_rate * 0.00508).toFixed(1) : null, onGround: ac.alt_baro === 'ground', ts: Date.now() - (ac.seen_pos || 0) * 1000 } : null,
    updated: Date.now()
  };
  if (out.pos) out.status = out.pos.onGround ? ((out.pos.speedKmh || 0) > 9 ? 'taxi' : (out.arr && distKm(out.pos, out.arr) < 15 ? 'landed' : 'ground')) : 'en-route';
  finish(out);
  return out;
}

export function finish(o) {
  if (o.dep?.lat != null && o.arr?.lat != null) {
    o.totalKm = Math.round(distKm(o.dep, o.arr));
    if (o.pos && o.status === 'en-route') {
      const done = distKm(o.dep, o.pos), left = distKm(o.pos, o.arr);
      o.progress = Math.max(0, Math.min(1, done / (done + left)));
      o.leftKm = Math.round(left);
      if (!o.arr.est && o.pos.speedKmh > 150) o.etaCalc = Date.now() + (left / o.pos.speedKmh) * 3600e3 + 10 * 60e3;
    } else if (o.status === 'landed') o.progress = 1;
    else o.progress = o.progress ?? 0;
  }
  o.eta = o.arr?.act || o.arr?.est || o.etaCalc || o.arr?.sched || null;
}

// One call that picks the best source.
export async function getFlight(input, { key, adb, ap } = {}) {
  const f = typeof input === 'string' ? parseFlight(input) : input;
  if (!f) throw new Error('bad-flight');
  let base = null;
  if (adb) base = await aedbxFlight(f, adb, ap).catch(e => { if (['key', 'limit', 'sub'].includes(e.code)) throw e; return null; });
  if (!base && key) base = await airlabsFlight(f, key, ap).catch(e => { if (/key|401|limit|403/i.test(e.message)) throw e; return null; });
  if (base && !base.pos?.lat) { // add live position from ADS-B if AirLabs has none
    const ac = await adsbByCallsign(base.icao || f.icao).catch(() => null);
    if (ac) {
      base.pos = { lat: ac.lat, lon: ac.lon, heading: ac.track, altM: ac.alt_baro === 'ground' ? 0 : Math.round((ac.alt_geom ?? ac.alt_baro ?? 0) * 0.3048), speedKmh: Math.round((ac.gs || 0) * 1.852), onGround: ac.alt_baro === 'ground', ts: Date.now() };
      if (['scheduled', 'unknown'].includes(base.status)) base.status = base.pos.onGround ? (base.pos.speedKmh > 9 && distKm(base.pos, base.dep || base.pos) < 8 ? 'taxi' : base.status) : 'en-route';
      finish(base);
    }
  }
  return base || await keylessFlight(f, ap);
}

// ---------- alerts: compare two snapshots of the same flight ----------
// Returns a list of {kind, ar, en, priority}.
export function detectEvents(prev, cur, opts = {}) {
  const ev = [], id = cur.iata || cur.icao;
  const tz = a => a?.tz;
  const fmt = (t, z) => t ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: z || 'UTC' }).format(t) : '';
  const push = (kind, ar, en, priority = 3) => ev.push({ kind, ar, en, priority });
  const ca = a => cityName(a, 'ar'), ce = a => cityName(a, 'en');
  if (!prev) {
    push('watch', `بدأت متابعة رحلة ${id}: من ${ca(cur.dep)} إلى ${ca(cur.arr)}`, `Now watching ${id}: ${cur.dep?.iata || ''} → ${cur.arr?.iata || ''}`, 2);
    return ev;
  }
  const st = cur.status, ps = prev.status;
  if (st === 'cancelled' && ps !== 'cancelled') push('cancel', `⚠️ أُلغيت رحلة ${id}`, `Flight ${id} cancelled`, 5);
  if (st === 'diverted' && ps !== 'diverted') push('divert', `⚠️ رحلة ${id} تحوّلت إلى مطار آخر غير ${ca(cur.arr)}`, `Flight ${id} diverted`, 5);
  if (st === 'taxi' && !['taxi', 'en-route', 'landed'].includes(ps)) push('taxi', `الطائرة ${id} بدأت التحرك على الأرض في ${ca(cur.dep)}`, `${id} is taxiing at ${ce(cur.dep)}`, 3);
  if (st === 'en-route' && !['en-route', 'landed'].includes(ps)) push('takeoff', `🛫 أقلعت رحلة ${id} من ${ca(cur.dep)}. الوصول المتوقع ${fmt(cur.eta, tz(cur.arr))} بتوقيت ${ca(cur.arr)}`, `${id} took off from ${ce(cur.dep)}. ETA ${fmt(cur.eta, tz(cur.arr))} ${ce(cur.arr)} time`, 4);
  if (st === 'landed' && ps !== 'landed') push('landed', `🛬 هبطت رحلة ${id} في ${ca(cur.arr)}${cur.arr?.gate ? '، البوابة ' + cur.arr.gate : ''}${cur.arr?.baggage ? '، سير الحقائب ' + cur.arr.baggage : ''}`, `${id} landed in ${ce(cur.arr)}${cur.arr?.gate ? ', gate ' + cur.arr.gate : ''}${cur.arr?.baggage ? ', belt ' + cur.arr.baggage : ''}`, 4);
  const d0 = prev.dep?.delay || 0, d1 = cur.dep?.delay || 0;
  if (st === 'scheduled' && Math.abs(d1 - d0) >= 10) push('delay', d1 > 0 ? `⏱️ تأخير رحلة ${id}: الإقلاع المتوقع ${fmt(cur.dep?.est, tz(cur.dep))} (${d1} دقيقة تأخير)` : `رحلة ${id} عادت لموعدها`, d1 > 0 ? `${id} delayed ${d1} min, now departing ${fmt(cur.dep?.est, tz(cur.dep))}` : `${id} back on time`, 4);
  const a0 = prev.arr?.delay || 0, a1 = cur.arr?.delay || 0;
  if (st === 'en-route' && Math.abs(a1 - a0) >= 15) push('arrdelay', `⏱️ تغيّر وقت وصول ${id}: ${fmt(cur.eta, tz(cur.arr))} (${a1 > 0 ? a1 + ' دقيقة تأخير' : 'في الموعد'})`, `${id} new arrival time ${fmt(cur.eta, tz(cur.arr))}`, 3);
  if (cur.dep?.gate && prev.dep?.gate && cur.dep.gate !== prev.dep.gate && st === 'scheduled') push('gate', `🚪 تغيّرت بوابة إقلاع ${id} إلى ${cur.dep.gate}`, `${id} gate changed to ${cur.dep.gate}`, 4);
  if (st === 'en-route' && cur.progress >= 0.5 && (prev.progress || 0) < 0.5) push('half', `✈️ رحلة ${id} قطعت نصف الطريق إلى ${ca(cur.arr)}`, `${id} is halfway to ${ce(cur.arr)}`, 2);
  if (st === 'en-route' && cur.eta && prev.eta) {
    const m = (cur.eta - Date.now()) / 60e3, pm = (prev.eta - (prev.updated || Date.now())) / 60e3;
    if (m <= 30 && pm > 30) push('near', `🛬 باقي نحو 30 دقيقة على هبوط ${id} في ${ca(cur.arr)}`, `${id} lands in ~30 min`, 4);
  }
  return ev;
}

// ---------- search by name (Arabic or English) ----------
// Arabic text is compared without diacritics, hamza forms, taa marbuta or the definite article,
// so "الملكية" finds "الملكية الأردنية" and "عمّان" finds "عمان".
export function norm(s) {
  return String(s || '').toLowerCase()
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .normalize('NFD').replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    .split(' ').map(w => w.length > 3 && w.startsWith('ال') ? w.slice(2) : w).join(' ');
}

// Extra Arabic names for airports, beyond the city names above.
const AIRPORT_AR = {
  AMM: ['مطار الملكة علياء', 'الملكة علياء', 'عمان الدولي'], ADJ: ['مطار ماركا', 'ماركا'], AQJ: ['مطار الملك حسين'],
  JED: ['مطار الملك عبدالعزيز'], RUH: ['مطار الملك خالد'], DMM: ['مطار الملك فهد'], MED: ['مطار الأمير محمد بن عبدالعزيز'],
  CAI: ['مطار القاهرة الدولي'], BEY: ['مطار رفيق الحريري'], DXB: ['مطار دبي الدولي'], DWC: ['مطار آل مكتوم'], AUH: ['مطار زايد'],
  DOH: ['مطار حمد'], KWI: ['مطار الكويت الدولي'], BAH: ['مطار البحرين', 'البحرين'], MCT: ['مطار مسقط', 'سلطنة عمان'],
  IST: ['مطار إسطنبول'], SAW: ['مطار صبيحة', 'صبيحة كوكجن'], FCO: ['فيوميتشينو', 'ليوناردو دافنشي'], CIA: ['تشامبينو'],
  MXP: ['مالبينسا'], LIN: ['ليناتي'], LHR: ['هيثرو'], LGW: ['غاتويك'], STN: ['ستانستد'], CDG: ['شارل ديغول'], ORY: ['أورلي'],
  BGW: ['مطار بغداد'], DAM: ['مطار دمشق'], TUN: ['قرطاج'], CMN: ['محمد الخامس'], ALG: ['هواري بومدين'], JFK: ['جون كينيدي'],
  SHJ: ['مطار الشارقة'], TLV: ['بن غوريون'], ATH: ['مطار أثينا'], VIE: ['مطار فيينا'], FRA: ['مطار فرانكفورت'], MUC: ['مطار ميونخ']
};
// Extra Arabic and English names for airlines.
const AIRLINE_ALIASES = {
  RJ: ['الملكية', 'الملكية الأردنية', 'الخطوط الملكية الأردنية', 'رويال جوردانيان', 'royal jordanian'], EK: ['الإمارات', 'طيران الإمارات', 'الاماراتية'],
  QR: ['القطرية', 'الخطوط القطرية', 'الخطوط الجوية القطرية'], EY: ['الاتحاد', 'طيران الاتحاد'], TK: ['التركية', 'الخطوط التركية', 'الخطوط الجوية التركية'],
  SV: ['السعودية', 'الخطوط السعودية', 'الخطوط الجوية العربية السعودية'], MS: ['مصر للطيران'], ME: ['طيران الشرق الأوسط', 'الميدل ايست', 'mea'],
  FZ: ['فلاي دبي', 'فلاي دبى'], G9: ['العربية للطيران', 'العربية', 'ايرعربية'], XY: ['طيران ناس', 'فلاي ناس', 'ناس'], F3: ['طيران أديل', 'فلاي أديل'],
  W6: ['ويز', 'ويز إير', 'wizz'], FR: ['رايان', 'رايان إير'], U2: ['إيزي جت'], PC: ['بيغاسوس', 'بيجاسوس'], LH: ['لوفتهانزا'], AF: ['إير فرانس', 'الفرنسية'],
  BA: ['البريطانية', 'الخطوط البريطانية'], KL: ['الهولندية'], AZ: ['إيتا', 'الإيطالية', 'اليطاليا', 'alitalia'], GF: ['طيران الخليج'], WY: ['الطيران العماني', 'العمانية'],
  KU: ['الكويتية', 'الخطوط الكويتية'], J9: ['طيران الجزيرة', 'الجزيرة'], IA: ['العراقية', 'الخطوط العراقية'], RB: ['السورية', 'السورية للطيران'],
  AT: ['الملكية المغربية', 'المغربية'], TU: ['التونسية', 'الخطوط التونسية'], AH: ['الجوية الجزائرية', 'الجزائرية'], ET: ['الإثيوبية'], A3: ['إيجيان'],
  R5: ['الأردنية للطيران', 'الطيران الأردني'], NE: ['ناسما']
};

export function indexAirlines(list) {
  // list: [iata, icao, name, country]
  const rows = new Map();
  for (const [iata, icao, name, country] of list) if (!rows.has(iata)) rows.set(iata, { iata, icao, name, country, ar: AIRLINES[iata]?.[2] || '' });
  for (const [iata, v] of Object.entries(AIRLINES)) rows.set(iata, { ...(rows.get(iata) || {}), iata, icao: v[0], name: rows.get(iata)?.name || v[1], ar: v[2] });
  const all = [...rows.values()].map(r => ({ ...r, keys: [r.name, r.ar, ...(AIRLINE_ALIASES[r.iata] || [])].filter(Boolean).map(norm) }));
  return { all, get: c => rows.get(c) || null };
}

const score = (keys, q) => {
  let best = 0;
  for (const k of keys) {
    if (!k) continue;
    if (k === q) best = Math.max(best, 100);
    else if (k.startsWith(q)) best = Math.max(best, 85 - Math.min(20, k.length - q.length));
    else if ((' ' + k).includes(' ' + q)) best = Math.max(best, 60);
    else if (q.length >= 4 && k.includes(q)) best = Math.max(best, 40);
  }
  return best;
};

export function searchAirlines(al, text, n = 6) {
  const q = norm(text); if (!q) return [];
  const Q = q.toUpperCase();
  return al.all.map(r => ({ r, s: (r.iata === Q || r.icao === Q) ? 110 : score(r.keys, q) }))
    .map(x => ({ ...x, s: x.s && AIRLINES[x.r.iata] ? x.s + 10 + (x.r.iata === 'RJ' ? 3 : 0) : x.s })) // airlines common in the region first
    .filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, n).map(x => ({ ...x.r, score: x.s }));
}

const MAIN = new Set(['AMM', 'FCO', 'MXP', 'LHR', 'CDG', 'IST', 'DXB', 'JED', 'RUH', 'CAI', 'JFK', 'ORD', 'FRA', 'MUC', 'BER', 'AMS', 'VIE', 'BUD', 'PRG', 'ATH', 'MAD', 'BCN', 'DOH', 'KWI', 'BAH', 'MCT', 'BEY', 'BGW', 'TUN', 'CMN', 'SVO', 'BKK', 'KUL', 'SIN', 'DEL', 'BOM', 'NAP', 'VCE', 'GVA', 'ZRH', 'BRU', 'CPH', 'ARN', 'LIS', 'WAW']);
export function searchAirports(ap, text, n = 8) {
  const q = norm(text); if (!q) return [];
  const Q = q.toUpperCase().replace(/\s/g, '');
  const out = [];
  for (const a of ap.all) {
    let s = (a.iata === Q || a.icao === Q) ? 120 : 0;
    if (!s) {
      a.keys ??= [a.ar, ...(AIRPORT_AR[a.iata] || []), a.city, a.name].filter(Boolean).map(norm);
      s = score(a.keys, q);
      if (s && CITY_AR[a.iata]) s += 8; // well-known airports first
      if (s && MAIN.has(a.iata)) s += 6; // the main airport of its city
      if (s && /international|intl/i.test(a.name)) s += 4;
    }
    if (s) out.push({ a, s });
  }
  return out.sort((x, y) => y.s - x.s).slice(0, n).map(x => ({ ...x.a, score: x.s }));
}

// Understand free text: "RJ185", "الملكية 185", "royal jordanian 185", "الملكية روما", "عمان".
export function parseQuery(text, ap, al) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  const direct = parseFlight(raw);
  if (direct && /\d/.test(raw)) return { kind: 'flight', flight: direct };
  const numM = raw.match(/(\d{1,4}[a-zA-Z]?)\s*$/) || raw.match(/^\s*(\d{1,4})\b/);
  const num = numM ? numM[1].toUpperCase() : null;
  const words = (num ? raw.replace(numM[0], ' ') : raw).trim().split(/\s+/).filter(Boolean);
  // A city or airport name that fits at least as well as an airline name wins ("عمان" is Amman, not Oman Air).
  const aps0 = num ? [] : searchAirports(ap, raw, 6);
  const al0 = num ? null : searchAirlines(al, raw, 1)[0];
  if (aps0.length && (!al0 || aps0[0].score >= al0.score)) return { kind: 'airport', airports: aps0 };
  // Try the longest run of leading words as the airline, the rest as a city.
  for (let k = words.length; k >= 1; k--) {
    const name = words.slice(0, k).join(' '), rest = words.slice(k).join(' ');
    const hit = searchAirlines(al, name, 1)[0];
    if (hit && hit.score >= 60) {
      if (num) { const f = parseFlight(hit.iata + num); if (f) return { kind: 'flight', flight: f, airline: hit }; }
      return { kind: 'airline', airline: hit, near: rest ? searchAirports(ap, rest, 3) : [] };
    }
  }
  const aps = searchAirports(ap, raw, 6);
  if (aps.length) return { kind: 'airport', airports: aps };
  return null;
}

// AirLabs: flights of one airline in the air now.
export async function airlabsAirlineFlights(airline, key, ap) {
  const j = await getJSON(`${AIRLABS}/flights?airline_iata=${encodeURIComponent(airline)}&api_key=${encodeURIComponent(key)}`);
  if (j?.error) throw new Error(j.error.message || 'AirLabs error');
  return (j?.response || []).filter(r => r.flight_iata && r.lat != null).map(r => ({
    flight: r.flight_iata, dep: ap.find(r.dep_iata) || { iata: r.dep_iata }, arr: ap.find(r.arr_iata) || { iata: r.arr_iata },
    lat: r.lat, lon: r.lng, heading: r.dir, altM: r.alt, status: r.status
  }));
}

// ---------- AeroDataBox (API.market): a route's flights over several days ----------
// The person subscribes on API.market and puts the key in Settings. Each 12-hour airport window costs about 2 units.
export const AEDBX = 'https://prod.api.market/api/v1/aedbx/aerodatabox';

// Today's date at a place, as YYYY-MM-DD.
export function localDate(ms, tz) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);
}
export function addDays(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
// Two 12-hour windows per day (the API allows at most 12 hours per call), from `before` days ago to `after` days ahead.
export function routeWindows(today, before = 3, after = 3) {
  const out = [];
  for (let i = -before; i <= after; i++) {
    const day = addDays(today, i);
    out.push({ day, offset: i, from: `${day}T00:00`, to: `${day}T11:59` }, { day, offset: i, from: `${day}T12:00`, to: `${day}T23:59` });
  }
  return out;
}

// One 12-hour window of departures from an airport. Returns [] when the airport has none (HTTP 204).
export async function aedbxDepartures(iata, from, to, key, { timeout = 20000 } = {}) {
  const q = 'withLeg=true&direction=Departure&withCancelled=true&withCodeshared=true&withCargo=false&withPrivate=false&withLocation=false';
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(`${AEDBX}/flights/airports/iata/${encodeURIComponent(iata)}/${from}/${to}?${q}`, { signal: ctl.signal, headers: { 'x-api-market-key': key, Accept: 'application/json' } });
    if (r.status === 204) return [];
    if (r.status === 401 || r.status === 403) throw Object.assign(new Error('key'), { code: 'key' });
    if (r.status === 429) throw Object.assign(new Error('limit'), { code: 'limit' });
    if (r.status === 400 || r.status === 404) {
      const body = await r.text().catch(() => '');
      if (/subscription/i.test(body)) throw Object.assign(new Error('sub'), { code: 'sub' }); // key works but AeroDataBox is not subscribed
      return null; // date outside what the service covers
    }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const txt = await r.text();
    if (!txt.trim()) return [];
    const j = JSON.parse(txt);
    return j.departures || [];
  } finally { clearTimeout(tm); }
}

// AeroDataBox times come as {utc: "2026-12-22 10:05Z", local: "2026-12-22 13:05+03:00"} (newer) or as *Utc/*Local fields (older).
const adbT = (m, k) => utc(m?.[k]?.utc || m?.[k + 'Utc'] || null);
function adbMove(m) {
  if (!m) return null;
  return { sched: adbT(m, 'scheduledTime'), rev: adbT(m, 'revisedTime') || adbT(m, 'predictedTime'), runway: adbT(m, 'runwayTime'), terminal: m.terminal || null, gate: m.gate || null, airport: m.airport || null };
}
const ADB_STATUS = { Unknown: 'unknown', Expected: 'scheduled', CheckIn: 'checkin', Boarding: 'boarding', GateClosed: 'gateclosed', Departed: 'departed', EnRoute: 'en-route', Delayed: 'delayed', Approaching: 'approaching', Arrived: 'landed', Canceled: 'cancelled', CanceledUncertain: 'cancelled', Diverted: 'diverted' };

// Turn raw departures into rows for one route. `dests` is a Set of IATA codes counted as the destination (all airports of the city).
// `airline` is an IATA airline code or ''. Without an airline, codeshare copies are dropped so each plane shows once.
export function routeRows(raw, { dests, airline = '' }, ap) {
  const rows = [];
  for (const it of raw || []) {
    const leg = !!(it.departure || it.arrival);
    const dep = adbMove(leg ? it.departure : it.movement);
    const arr = leg ? adbMove(it.arrival) : null;
    const destAp = (leg ? it.arrival?.airport : it.movement?.airport) || {};
    const destIata = destAp.iata || (destAp.icao && ap?.byIcao.get(destAp.icao)?.iata) || '';
    if (!dests.has(destIata)) continue;
    const number = String(it.number || '').replace(/\s+/g, '');
    const alCode = (number.match(/^([A-Z0-9]{2})\d/) || [])[1] || it.airline?.iata || '';
    if (airline) { if (alCode !== airline && it.airline?.iata !== airline) continue; }
    else if (it.codeshareStatus === 'IsCodeshared') continue;
    const sched = dep?.sched, actual = dep?.runway || dep?.rev;
    const delay = sched && actual ? Math.round((actual - sched) / 60000) : null;
    rows.push({
      number, airline: alCode, airlineName: it.airline?.name || '', codeshare: it.codeshareStatus === 'IsCodeshared',
      status: (ADB_STATUS[it.status] || 'unknown') === 'unknown' && sched > Date.now() ? 'scheduled' : ADB_STATUS[it.status] || 'unknown', rawStatus: it.status || '',
      dep: { sched, rev: dep?.rev || null, runway: dep?.runway || null, terminal: dep?.terminal, gate: dep?.gate },
      arr: { iata: destIata, sched: arr?.sched || null, rev: arr?.rev || null, runway: arr?.runway || null, terminal: arr?.terminal || null, gate: arr?.gate || null },
      delay: delay != null && Math.abs(delay) < 24 * 60 ? delay : null,
      aircraft: it.aircraft?.model || '', reg: it.aircraft?.reg || ''
    });
  }
  const seen = new Set();
  return rows.filter(r => { const k = r.number + '|' + r.dep.sched; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => (a.dep.sched || 0) - (b.dep.sched || 0));
}

// All airports in the same city (so "Rome" covers FCO and CIA, "London" covers LHR, LGW, STN…).
export function cityAirports(ap, a) {
  if (!a) return new Set();
  const s = new Set([a.iata]);
  for (const x of ap.all) if (x.city && x.city === a.city && x.country === a.country && x.iata) s.add(x.iata);
  return s;
}

// ---------- AeroDataBox in place of AirLabs: one flight's status, and an airport's board ----------
const ADB_SIMPLE = { Unknown: 'scheduled', Expected: 'scheduled', CheckIn: 'scheduled', Boarding: 'scheduled', GateClosed: 'scheduled', Delayed: 'scheduled',
  Departed: 'en-route', EnRoute: 'en-route', Approaching: 'en-route', Arrived: 'landed', Canceled: 'cancelled', CanceledUncertain: 'cancelled', Diverted: 'diverted' };
async function adbGet(path, key, { timeout = 20000 } = {}) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(`${AEDBX}${path}`, { signal: ctl.signal, headers: { 'x-api-market-key': key, Accept: 'application/json' } });
    if (r.status === 204) return null;
    const txt = await r.text();
    if (r.status === 401 || r.status === 403) throw Object.assign(new Error('key'), { code: 'key' });
    if (r.status === 429) throw Object.assign(new Error('limit'), { code: 'limit' });
    if (/subscription/i.test(txt) && r.status >= 400) throw Object.assign(new Error('sub'), { code: 'sub' });
    if (r.status === 400 || r.status === 404) return null;
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return txt.trim() ? JSON.parse(txt) : null;
  } finally { clearTimeout(tm); }
}
const adbAirport = (a, ap) => { const x = a && ((a.iata && ap.find(a.iata)) || (a.icao && ap.find(a.icao))); return x ? { ...x } : a ? { iata: a.iata || a.icao || '', city: a.name && a.name !== 'Unknown' ? a.name : '', lat: a.location?.lat, lon: a.location?.lon, tz: a.timeZone } : null; };
const mins = (a, b) => a && b ? Math.round((a - b) / 60000) : null;

// The flight nearest to now with this number (yesterday's late flight, today's, or tomorrow's early one).
export async function aedbxFlight(f, key, ap) {
  const num = f.iata || f.icao;
  const list = await adbGet(`/flights/number/${encodeURIComponent(num)}?withAircraftImage=false&withLocation=true`, key);
  const arr = Array.isArray(list) ? list : list ? [list] : [];
  if (!arr.length) return null;
  const now = Date.now();
  const when = x => adbT(x.departure, 'scheduledTime') || adbT(x.arrival, 'scheduledTime') || now;
  // Prefer a flight that is under way or still to come; otherwise the latest one.
  const live = arr.filter(x => !['Arrived', 'Canceled', 'CanceledUncertain'].includes(x.status) || when(x) > now - 6 * 3600e3);
  const pick = (live.length ? live : arr).sort((a, b) => Math.abs(when(a) - now) - Math.abs(when(b) - now))[0];
  const d = adbMove(pick.departure), a = adbMove(pick.arrival);
  const dep = adbAirport(pick.departure?.airport, ap), arrA = adbAirport(pick.arrival?.airport, ap);
  const loc = pick.location;
  const out = {
    source: 'aedbx', iata: String(pick.number || num).replace(/\s+/g, ''), icao: f.icao || null, callsign: pick.callSign || f.icao || null,
    airline: pick.airline?.iata || f.iataAirline,
    dep: dep && { ...dep, sched: d?.sched, est: d?.rev || null, act: d?.runway || null, terminal: d?.terminal, gate: d?.gate, delay: mins(d?.runway || d?.rev, d?.sched) },
    arr: arrA && { ...arrA, sched: a?.sched, est: a?.rev || null, act: a?.runway || null, terminal: a?.terminal, gate: a?.gate, baggage: pick.arrival?.baggageBelt || null, delay: mins(a?.runway || a?.rev, a?.sched) },
    status: ADB_SIMPLE[pick.status] || 'unknown',
    aircraft: { reg: pick.aircraft?.reg, type: pick.aircraft?.model, hex: pick.aircraft?.modeS ? pick.aircraft.modeS.toLowerCase() : undefined },
    pos: loc?.lat != null ? { lat: loc.lat, lon: loc.lon, heading: loc.trueTrack?.deg ?? null, altM: loc.altitude?.meter != null ? Math.round(loc.altitude.meter) : null, speedKmh: loc.groundSpeed?.kmPerHour != null ? Math.round(loc.groundSpeed.kmPerHour) : null, onGround: false, ts: utc(loc.reportedAtUtc) || now } : null,
    updated: now
  };
  if (out.status === 'en-route' && out.dep && out.dep.delay == null) out.dep.delay = 0;
  finish(out);
  return out;
}

// An airport's departures or arrivals from an hour ago to 11 hours ahead (one 12-hour window, about 2 units).
export async function aedbxBoard(airport, dir, key, ap) {
  const a = ap.find(airport); if (!a) return [];
  const now = Date.now();
  const loc = ms => new Intl.DateTimeFormat('sv-SE', { timeZone: a.tz || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ms).replace(' ', 'T');
  const q = `withLeg=true&direction=${dir === 'arr' ? 'Arrival' : 'Departure'}&withCancelled=true&withCodeshared=false&withCargo=false&withPrivate=false&withLocation=false`;
  const j = await adbGet(`/flights/airports/iata/${a.iata}/${loc(now - 3600e3)}/${loc(now + 11 * 3600e3 - 60e3)}?${q}`, key);
  const list = (dir === 'arr' ? j?.arrivals : j?.departures) || [];
  return list.map(it => {
    const here = adbMove(dir === 'arr' ? it.arrival || it.movement : it.departure || it.movement);
    const otherA = (it.departure || it.arrival) ? (dir === 'arr' ? it.departure?.airport : it.arrival?.airport) : it.movement?.airport;
    const delay = mins(here?.runway || here?.rev, here?.sched);
    let st = ADB_STATUS[it.status] || 'unknown';
    if (st === 'unknown' && here?.sched > now) st = 'scheduled';
    return { flight: String(it.number || '').replace(/\s+/g, ''), airline: it.airline?.iata, other: adbAirport(otherA, ap) || {}, time: here?.sched, est: here?.rev || here?.runway, delay: delay != null && delay > 0 ? delay : 0,
      status: st === 'departed' || st === 'approaching' ? 'en-route' : st, gate: here?.gate, terminal: here?.terminal };
  }).filter(x => x.time).sort((x, y) => x.time - y.time).slice(0, 120);
}
