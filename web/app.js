import { parseFlight, getFlight, airlabsBoard, adsbAround, adsbByCallsign, routeByCallsign, aircraftByHex, indexAirports, interp, distKm, bearing, compass, airlineName, detectEvents, finish, cityName, indexAirlines, searchAirlines, searchAirports, parseQuery, airlabsAirlineFlights, aedbxBoard, localDate, addDays, routeWindows, aedbxDepartures, routeRows, cityAirports } from './core.js';
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PREVIEW = !/github\.io$|^localhost$|^127\./.test(location.hostname);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('masar.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('masar.' + k, JSON.stringify(v)); } catch {} } };

// ---------- text ----------
const T = {
  ar: { app: 'مسار', loadingGlobe: 'جاري تحميل الكرة الأرضية…', toPlane: 'إلى الطائرة', spin: 'تدوير', tFlight: 'رحلة', tAirport: 'مطار', tWatch: 'متابعاتي', tSettings: 'الإعدادات',
    phFlight: 'رقم الرحلة أو اسم الشركة، مثل الملكية 185', track: 'تتبّع', hintFlight: 'اكتب رقم الرحلة، أو اسم شركة الطيران مع الرقم مثل «الملكية 185» أو «Emirates 2». يظهر مسارها وموقعها الحي على الكرة الأرضية، ووقت الوصول والتأخير.', demo: 'جرّب رحلة تجريبية',
    phAirport: 'اسم المطار أو المدينة، مثل عمّان أو AMM', show: 'اعرض', deps: 'المغادرة', arrs: 'القادمة', watchHint: 'الرحلات التي طلبت متابعتها. يصلك تنبيه على الهاتف والواتساب عند التحرك والإقلاع والتأخير وتغيير البوابة والهبوط، حتى لو كان التطبيق مغلقاً.',
    sData: 'بيانات الرحلات', sKey: 'مفتاح AirLabs (اختياري، مجاني)', sKeyHint: 'اختياري. معه تقدر تكتب اسم الشركة لحاله فتظهر كل رحلاتها اللي بالجو الآن. التفاصيل واللوحات تبقى من AeroDataBox.',
    sPush: 'تنبيهات الهاتف (ntfy)', sAlert: 'قناة التنبيهات', sCmd: 'قناة الأوامر', sServer: 'الخادم', gen: 'أنشئ أسماء جديدة', testPush: 'جرّب تنبيه الهاتف',
    sPushHint: 'ثبّت تطبيق ntfy على الهاتف واشترك في قناة التنبيهات بنفس الاسم. أسماء القنوات سرّية، فلا تشاركها.', sWa: 'واتساب (CallMeBot)', sPhone: 'رقم هاتفك مع رمز الدولة', sWaKey: 'مفتاح CallMeBot',
    testWa: 'جرّب رسالة واتساب', sWaHint: 'هذه للتجربة وللتنبيه والتطبيق مفتوح. للتنبيه والتطبيق مغلق، تضاف نفس القيم في إعدادات GitHub كما في دليل التشغيل.', sBrowser: 'تنبيهات المتصفح', allowNotif: 'اسمح بالتنبيهات', save: 'احفظ',
    credit: 'البيانات: adsb.lol و adsbdb و AirLabs. صور الأرض: NASA.',
    st: { scheduled: 'مجدولة', taxi: 'تتحرك على الأرض', 'en-route': 'في الجو', landed: 'هبطت', cancelled: 'ملغاة', diverted: 'تحوّلت', ground: 'على الأرض', unknown: 'غير معروف' },
    dep: 'إقلاع', arr: 'وصول', alt: 'الارتفاع', spd: 'السرعة', hdg: 'الاتجاه', left: 'المسافة الباقية', ac: 'الطائرة', eta: 'الوصول المتوقع', delay: 'تأخير', min: 'د', onTime: 'في الموعد',
    gate: 'البوابة', term: 'المبنى', belt: 'سير الحقائب', localTime: 'بالتوقيت المحلي', watchBtn: 'تابعها بالخلفية', unwatch: 'أوقف المتابعة', copy: 'انسخ الرابط', copied: 'نُسخ الرابط',
    loading: 'جاري البحث…', notFound: 'ما لقيت هذه الرحلة في الجو الآن.', needKey: 'للرحلات المجدولة والتأخير والبوابات أضف مفتاح AeroDataBox من الإعدادات.', badFlight: 'ما فهمت البحث. اكتب رقم الرحلة، أو اسم الشركة مع الرقم مثل «الملكية 185»، أو اسم مطار.', flightsAt: 'رحلات مطار', airlineNow: 'رحلات {a} في الجو الآن', airlineNeedNum: 'اكتب رقم الرحلة بعد اسم الشركة، مثل «{a} 185».', airlineNeedKey: 'لعرض كل رحلات {a} في الجو الآن، أضف مفتاح AirLabs من الإعدادات.', typeNum: 'اكتب الرقم', airlineK: 'شركة طيران', airportK: 'مطار',
    netErr: 'تعذّر الاتصال بمصدر البيانات. جرّب بعد قليل.', keyErr: 'مفتاح AirLabs غير صالح أو انتهى رصيده الشهري.', srcAdsb: 'المصدر: بث ADS-B مباشر من adsb.lol', srcAirlabs: 'المصدر: AirLabs مع بث ADS-B',
    updated: 'آخر تحديث', ago: 'منذ', sec: 'ث', nowLabel: 'الآن', inT: 'بعد', h: 'س', m: 'د',
    around: 'الطائرات حول المطار الآن', aroundHint: 'بدون مفتاح AeroDataBox لا تظهر جداول المطار، فهذه الطائرات القريبة منه الآن. اضغط على أي رحلة لتتبّعها.', noFlights: 'لا رحلات ظاهرة الآن.', badAirport: 'ما لقيت هذا المطار. جرّب اسم المدينة، مثل عمّان أو روما.',
    noWatch: 'لا متابعات بعد. افتح رحلة واضغط «تابعها بالخلفية».', needTopics: 'أضف قناتي ntfy من الإعدادات أولاً، ثم جرّب من جديد.', watchSent: 'طُلبت المتابعة. يصلك تأكيد على الهاتف خلال دقائق.', unwatchSent: 'طُلب إيقاف المتابعة.',
    saved: 'حُفظت الإعدادات.', pushSent: 'أُرسل تنبيه تجريبي. افتح تطبيق ntfy على الهاتف.', pushFail: 'ما وصل التنبيه. تأكد من اسم القناة والخادم.', waSent: 'أُرسل طلب رسالة واتساب. تصلك خلال دقيقة إن كانت البيانات صحيحة.', waNeed: 'أدخل رقمك ومفتاح CallMeBot أولاً.',
    notifOn: 'التنبيهات مفعّلة.', notifOff: 'ما سمح المتصفح بالتنبيهات. على الآيفون أضف التطبيق للشاشة الرئيسية أولاً.', demoName: 'رحلة تجريبية', demoNote: 'بيانات تجريبية للعرض فقط', testMsg: 'تجربة من مسار: التنبيهات تعمل ✅', preview: 'هذه نسخة معاينة لا تصل للبيانات الحية. البحث الحي يعمل في النسخة المنشورة على GitHub. جرّب الرحلة التجريبية هنا.' },
  en: { app: 'Masar', loadingGlobe: 'Loading the globe…', toPlane: 'Go to plane', spin: 'Rotate', tFlight: 'Flight', tAirport: 'Airport', tWatch: 'Watching', tSettings: 'Settings',
    phFlight: 'Flight number or airline, e.g. Royal Jordanian 185', track: 'Track', hintFlight: 'Type the flight number, or the airline name with the number, like “Royal Jordanian 185” or “الملكية 185”, to see its route, live position on the globe, arrival time and delay.', demo: 'Try a demo flight',
    phAirport: 'Airport or city name, e.g. Amman or AMM', show: 'Show', deps: 'Departures', arrs: 'Arrivals', watchHint: 'Flights you asked to watch. Alerts reach your phone and WhatsApp on taxi, takeoff, delays, gate changes and landing, even with the app closed.',
    sData: 'Flight data', sKey: 'AirLabs API key (optional, free)', sKeyHint: 'Optional. With it, typing an airline name alone lists all its flights in the air now. Details and boards still come from AeroDataBox.',
    sPush: 'Phone alerts (ntfy)', sAlert: 'Alerts topic', sCmd: 'Commands topic', sServer: 'Server', gen: 'Generate new names', testPush: 'Test phone alert',
    sPushHint: 'Install the ntfy app and subscribe to the alerts topic with the same name. Keep topic names private.', sWa: 'WhatsApp (CallMeBot)', sPhone: 'Your phone with country code', sWaKey: 'CallMeBot API key',
    testWa: 'Test WhatsApp message', sWaHint: 'Used for tests and alerts while the app is open. For alerts with the app closed, the same values go in GitHub settings, as the setup guide says.', sBrowser: 'Browser alerts', allowNotif: 'Allow notifications', save: 'Save',
    credit: 'Data: adsb.lol, adsbdb and AirLabs. Earth imagery: NASA.',
    st: { scheduled: 'Scheduled', taxi: 'Taxiing', 'en-route': 'In the air', landed: 'Landed', cancelled: 'Cancelled', diverted: 'Diverted', ground: 'On the ground', unknown: 'Unknown' },
    dep: 'Departure', arr: 'Arrival', alt: 'Altitude', spd: 'Speed', hdg: 'Heading', left: 'Distance left', ac: 'Aircraft', eta: 'Expected arrival', delay: 'Delay', min: 'min', onTime: 'On time',
    gate: 'Gate', term: 'Terminal', belt: 'Baggage belt', localTime: 'local time', watchBtn: 'Watch in background', unwatch: 'Stop watching', copy: 'Copy link', copied: 'Link copied',
    loading: 'Searching…', notFound: 'This flight is not in the air right now.', needKey: 'For scheduled flights, delays and gates, add an AeroDataBox key in Settings.', badFlight: 'I could not read that. Type a flight number, an airline with the number like “Royal Jordanian 185”, or an airport name.', flightsAt: 'Flights at', airlineNow: '{a} flights in the air now', airlineNeedNum: 'Type the flight number after the airline, like “{a} 185”.', airlineNeedKey: 'To list every {a} flight in the air now, add an AirLabs key in Settings.', typeNum: 'type the number', airlineK: 'Airline', airportK: 'Airport',
    netErr: 'Could not reach the data source. Try again shortly.', keyErr: 'The AirLabs key is invalid or its monthly quota is used up.', srcAdsb: 'Source: live ADS-B from adsb.lol', srcAirlabs: 'Source: AirLabs with live ADS-B',
    updated: 'Updated', ago: 'ago', sec: 's', nowLabel: 'now', inT: 'in', h: 'h', m: 'm',
    around: 'Planes around the airport now', aroundHint: 'Without an AeroDataBox key there is no timetable, so these are the planes near the airport now. Tap one to track it.', noFlights: 'No flights showing now.', badAirport: 'Airport not found. Try the city name, like Amman or Rome.',
    noWatch: 'Nothing watched yet. Open a flight and tap “Watch in background”.', needTopics: 'Add the two ntfy topics in Settings first.', watchSent: 'Watch requested. A confirmation reaches your phone within minutes.', unwatchSent: 'Stop requested.',
    saved: 'Settings saved.', pushSent: 'Test alert sent. Open the ntfy app on your phone.', pushFail: 'The alert did not go through. Check the topic and server.', waSent: 'WhatsApp request sent. It arrives within a minute if the details are right.', waNeed: 'Enter your number and CallMeBot key first.',
    notifOn: 'Notifications are on.', notifOff: 'The browser did not allow notifications. On iPhone, add the app to the Home Screen first.', demoName: 'Demo flight', demoNote: 'Demo data for display only', testMsg: 'Test from Masar: alerts work ✅', preview: 'This preview cannot reach live data. Live search works in the version published on GitHub. Try the demo flight here.' }
};
Object.assign(T.ar, { tRoute: 'مواعيد خط', rAirline: 'شركة الطيران (اختياري)', phRAl: 'مثل الملكية أو Emirates', rFrom: 'من', rTo: 'إلى', phRFrom: 'عمّان', phRTo: 'روما', rShow: 'اعرض المواعيد',
  rHint: 'اكتب شركة الطيران والمدينتين، فتظهر رحلات الخط من ثلاث أيام قبل إلى ثلاث أيام بعد، بأوقاتها الفعلية والتأخير والبوابة.', rDemo: 'جرّب مثالاً تجريبياً',
  sAdb: 'مفتاح AeroDataBox من API.market', sAdbHint: 'لتفاصيل الرحلات ولوحات المطارات ومواعيد الخط. بحث الخط لسبعة أيام يستهلك حوالي 28 وحدة، ولوحة المطار حوالي وحدتين. الأيام الماضية تُحفظ على جهازك فلا تُحسب مرة ثانية.', adbUsed: 'استهلكت هذا الشهر حوالي {a} وحدة.',
  rNeedKey: 'لعرض مواعيد الخط أضف مفتاح AeroDataBox من الإعدادات.', rNeedFrom: 'اختر مطار المغادرة.', rNeedTo: 'اختر مطار الوصول.', rBadAl: 'ما لقيت شركة الطيران هذه. جرّب اسمها بالإنجليزي أو رمزها مثل RJ، أو اتركها فاضية.',
  rToday: 'اليوم', rAgo: 'قبل {a} أيام', rAgo1: 'أمس', rIn: 'بعد {a} أيام', rIn1: 'بكرا', rNone: 'لا رحلات على هذا الخط في هذا اليوم.', rDayErr: 'تعذّر جلب هذا اليوم.', rOut: 'هذا اليوم خارج المدى الذي تغطيه الخدمة.',
  rAll: 'كل الشركات', rLocal: 'الأوقات بالتوقيت المحلي لكل مطار.', rLoading: 'جاري جلب الأيام السبعة…', rCount: 'جُلب {a} من 14',
  adbKeyErr: 'مفتاح AeroDataBox غير صالح، أو الاشتراك غير مفعّل على API.market.', adbLimit: 'انتهى رصيد AeroDataBox أو تجاوزت عدد الطلبات المسموح. جرّب بعد قليل أو راجع اشتراكك.', adbNet: 'تعذّر الاتصال بـ AeroDataBox من المتصفح.',
  noWebgl: 'المتصفح ما شغّل الكرة الأرضية (WebGL). في كروم: الإعدادات ثم النظام، وفعّل «استخدام تسريع الرسومات»، ثم أعد تشغيل كروم. باقي التطبيق شغّال.', watchSentApp: 'تمت المتابعة. التلفون بيفحص الرحلة كل ربع ساعة تقريباً وبيطلّعلك إشعار حتى لو التطبيق مسكّر.', notifOffApp: 'ما انسمح بالتنبيهات. افتح إعدادات التلفون ثم التطبيقات ثم «مسار» ثم الإشعارات، وفعّلها.', sAlertLang: 'لغة التنبيهات', setupDone: 'انحفظت أسماء قنوات التنبيهات على هذا الجهاز.', srcAedbx: 'المصدر: AeroDataBox مع بث ADS-B', notFoundAny: 'ما لقيت رحلة بهذا الرقم قريبة من اليوم.', airlineUseRoute: 'أو افتح «مواعيد خط» واكتب المدينتين لتشوف كل رحلات {a} على الخط.', adbSub: 'المفتاح شغّال، بس ما في اشتراك فعّال بـ AeroDataBox. افتح صفحة AeroDataBox على API.market واشترك بالخطة المجانية Basic.', rDemoNote: 'بيانات تجريبية للعرض فقط', cs: 'رمز مشترك', arrAt: 'وصول' });
Object.assign(T.ar.st, { checkin: 'تسجيل الركاب', boarding: 'الصعود', gateclosed: 'أُغلقت البوابة', departed: 'أقلعت', delayed: 'متأخرة', approaching: 'تقترب' });
Object.assign(T.en, { tRoute: 'Route times', rAirline: 'Airline (optional)', phRAl: 'e.g. Royal Jordanian', rFrom: 'From', rTo: 'To', phRFrom: 'Amman', phRTo: 'Rome', rShow: 'Show times',
  rHint: "Type the airline and the two cities to see the route's flights from three days ago to three days ahead, with actual times, delays and gates.", rDemo: 'Try an example',
  sAdb: 'AeroDataBox key from API.market', sAdbHint: 'For flight details, airport boards and route times. A 7-day route search uses about 28 units, an airport board about 2. Past days are kept on your device, so they are not counted again.', adbUsed: 'About {a} units used this month.',
  rNeedKey: 'To see route times, add an AeroDataBox key in Settings.', rNeedFrom: 'Choose the departure airport.', rNeedTo: 'Choose the arrival airport.', rBadAl: 'Airline not found. Try its English name or code like RJ, or leave it empty.',
  rToday: 'Today', rAgo: '{a} days ago', rAgo1: 'Yesterday', rIn: 'In {a} days', rIn1: 'Tomorrow', rNone: 'No flights on this route that day.', rDayErr: 'Could not load this day.', rOut: 'This day is outside what the service covers.',
  rAll: 'All airlines', rLocal: 'Times are local at each airport.', rLoading: 'Loading the seven days…', rCount: '{a} of 14 loaded',
  adbKeyErr: 'The AeroDataBox key is invalid, or the subscription is not active on API.market.', adbLimit: 'AeroDataBox units are used up or too many requests were made. Try again shortly or check your subscription.', adbNet: 'Could not reach AeroDataBox from the browser.',
  noWebgl: 'The browser could not start the globe (WebGL). In Chrome: Settings, System, turn on “Use graphics acceleration”, then restart Chrome. The rest of the app works.', watchSentApp: 'Watching. Your phone checks this flight about every 15 minutes and notifies you even with the app closed.', notifOffApp: 'Notifications are not allowed. Open phone Settings, Apps, Masar, Notifications, and turn them on.', sAlertLang: 'Alerts language', setupDone: 'Alert topic names saved on this device.', srcAedbx: 'Source: AeroDataBox with live ADS-B', notFoundAny: 'No flight with this number near today.', airlineUseRoute: 'Or open “Route times” and type the two cities to see every {a} flight on the route.', adbSub: 'The key works, but there is no active AeroDataBox subscription. Open AeroDataBox on API.market and subscribe to the free Basic plan.', rDemoNote: 'Demo data for display only', cs: 'codeshare', arrAt: 'Arrives' });
Object.assign(T.en.st, { checkin: 'Check-in', boarding: 'Boarding', gateclosed: 'Gate closed', departed: 'Departed', delayed: 'Delayed', approaching: 'Approaching' });
let lang = store.get('lang', 'ar');
const t = k => T[lang][k] ?? T.ar[k] ?? k;
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i]').forEach(e => e.textContent = t(e.dataset.i));
  document.querySelectorAll('[data-ph]').forEach(e => e.placeholder = t(e.dataset.ph));
  $('lang').textContent = lang === 'ar' ? 'EN' : 'ع';
  document.title = t('app');
  if (cur) renderFlight(cur);
  renderWatches(); renderRecent(); renderUsed();
  if (lastRoute) renderRoute(lastRoute);
}

// ---------- settings ----------
let S = { adb: '', alertLang: 'en', ...store.get('settings', { key: '', alert: '', cmd: '', server: 'https://ntfy.sh', phone: '', wakey: '' }) };
const fields = { alertLang: 's-alertLang', adb: 's-adb', key: 's-key', alert: 's-alert', cmd: 's-cmd', server: 's-server', phone: 's-phone', wakey: 's-wakey' };
function loadSettings() { for (const [k, id] of Object.entries(fields)) $(id).value = S[k] || (k === 'server' ? 'https://ntfy.sh' : ''); }
function readSettings() { for (const [k, id] of Object.entries(fields)) S[k] = $(id).value.trim(); S.server = (S.server || 'https://ntfy.sh').replace(/\/+$/, ''); store.set('settings', S); }
const rnd = p => p + '-' + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');

// ---------- airports ----------
let AP = { find: () => null };
let AL = { all: [], get: () => null };
const apReady = Promise.all([
  fetch('data/airports.json').then(r => r.json()).then(l => { AP = indexAirports(l); }),
  fetch('data/airlines.json').then(r => r.json()).then(l => { AL = indexAirlines(l); })
]).catch(() => {});
const alName = c => { const a = AL.get(c); return a ? (lang === 'ar' ? a.ar || a.name : a.name) : airlineName(c, lang); };
const fill = (k, a) => t(k).replace('{a}', a);

// ---------- globe ----------
let G = null, spin = false;
const planeSvg = '<svg viewBox="0 0 24 24" width="26" height="26"><path fill="currentColor" stroke="#0d1b24" stroke-width=".6" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>';
function initGlobe() {
  if (!window.Globe) throw new Error('no globe library');
  const el = $('globe');
  G = Globe({ animateIn: true })(el)
    .globeImageUrl('img/earth-blue-marble.jpg').bumpImageUrl('img/earth-topology.png').backgroundImageUrl('img/night-sky.png')
    .showAtmosphere(true).atmosphereColor('#7cc4ff').atmosphereAltitude(0.18)
    .pathPoints('pts').pathPointLat(p => p[0]).pathPointLng(p => p[1]).pathPointAlt(p => p[2])
    .pathColor(p => p.color).pathStroke(p => p.w).pathDashLength(p => p.dash ? 0.02 : 1).pathDashGap(p => p.dash ? 0.012 : 0).pathDashAnimateTime(p => p.dash ? 60000 : 0).pathTransitionDuration(0)
    .pointLat('lat').pointLng('lon').pointColor(() => '#ffffff').pointAltitude(0.005).pointRadius(0.28)
    .labelLat('lat').labelLng('lon').labelText('iata').labelSize(1.3).labelDotRadius(0).labelColor(() => '#ffffff').labelResolution(2).labelAltitude(0.01)
    .htmlLat('lat').htmlLng('lon').htmlAltitude(d => d.alt ?? 0.02).htmlElement(d => {
      const e = document.createElement('div'); e.className = 'plane' + (d.other ? ' other' : ''); e.innerHTML = planeSvg;
      e.firstChild.style.transform = `rotate(${d.heading || 0}deg)`; e.title = d.label || '';
      if (d.onclick) e.addEventListener('click', d.onclick);
      return e;
    });
  G.controls().enableDamping = true;
  G.pointOfView({ lat: 31.7, lng: 35.99, altitude: 2.2 });
  const size = () => G.width(el.clientWidth).height(el.clientHeight);
  const ro = new ResizeObserver(size); ro.observe(el); size();
  setTimeout(() => $('globeMsg').hidden = true, 1500);
}
function gcPoints(a, b, n = 96, alt = 0.012) { const out = []; for (let i = 0; i <= n; i++) { const p = interp(a, b, i / n); out.push([p.lat, p.lon, alt]); } return out; }
function drawFlight(f, fly = true) {
  if (!G) return;
  const ends = [f.dep, f.arr].filter(a => a?.lat != null);
  G.pointsData(ends).labelsData(ends);
  const paths = [];
  if (f.dep?.lat != null && f.arr?.lat != null) {
    if (f.pos && f.status === 'en-route') {
      paths.push({ pts: gcPoints(f.dep, f.pos, 64), color: '#ff6a3d', w: 0.9 });
      paths.push({ pts: gcPoints(f.pos, f.arr, 64), color: 'rgba(255,255,255,.75)', w: 0.5, dash: true });
    } else paths.push({ pts: gcPoints(f.dep, f.arr), color: f.status === 'landed' ? '#ff6a3d' : 'rgba(255,255,255,.8)', w: 0.6, dash: f.status !== 'landed' });
  }
  if (f.trail?.length > 1) paths.push({ pts: f.trail.map(p => [p.lat, p.lon, 0.013]), color: '#ffd34d', w: 0.5 });
  G.pathsData(paths);
  const hdg = f.pos?.heading ?? (f.dep?.lat != null && f.arr?.lat != null ? bearing(f.pos || f.dep, f.arr) : 0);
  const p = f.pos || (f.status === 'landed' ? f.arr : f.dep);
  G.htmlElementsData(p?.lat != null ? [{ lat: p.lat, lon: p.lon, heading: hdg, alt: 0.02 }] : []);
  if (fly && p?.lat != null) {
    const span = f.totalKm || 1500;
    G.pointOfView({ lat: p.lat, lng: p.lon, altitude: Math.max(0.9, Math.min(2.6, span / 2500)) }, 1200);
  }
}

// ---------- formatting ----------
const fmtT = (ms, tz) => ms ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-JO-u-nu-latn' : 'en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz || undefined }).format(ms) : '—';
const fmtD = (ms, tz) => ms ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-JO-u-nu-latn' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz || undefined }).format(ms) : '';
function rel(ms) {
  if (!ms) return '';
  const d = Math.round((ms - Date.now()) / 60e3); const a = Math.abs(d); const h = Math.floor(a / 60), m = a % 60;
  const s = (h ? h + t('h') + ' ' : '') + m + t('m');
  return a < 1 ? t('nowLabel') : d > 0 ? `${t('inT')} ${s}` : (lang === 'ar' ? `منذ ${s}` : `${s} ago`);
}
const statusClass = f => ({ 'en-route': 'air', landed: 'ok', cancelled: 'bad', diverted: 'bad', taxi: 'warn' }[f.status] || ((f.dep?.delay || 0) >= 15 ? 'warn' : ''));

function timeBlock(end, isArr, f) {
  const sched = end?.sched, est = isArr ? (end?.act || end?.est || f.etaCalc) : (end?.act || end?.est);
  const late = sched && est && est - sched >= 10 * 60e3;
  const main = est || sched;
  return `<div class="time${late ? ' late' : ''}">${late ? `<s>${fmtT(sched, end?.tz)}</s>` : ''}${fmtT(main, end?.tz)}</div>
    <div class="sub">${esc(fmtD(main, end?.tz))}${main ? ' · ' + esc(rel(main)) : ''}</div>
    ${end?.terminal || end?.gate ? `<div class="sub">${end.terminal ? t('term') + ' ' + esc(end.terminal) : ''} ${end.gate ? t('gate') + ' ' + esc(end.gate) : ''}</div>` : ''}
    ${isArr && end?.baggage ? `<div class="sub">${t('belt')} ${esc(end.baggage)}</div>` : ''}`;
}

// ---------- flight view ----------
let cur = null, timer = null, lastFull = 0, prevSnap = null;
function renderFlight(f) {
  const st = T[lang].st[f.status] || f.status;
  const delay = f.status === 'scheduled' ? f.dep?.delay : f.arr?.delay;
  const isWatched = watches().some(w => w.flight === (f.iata || f.icao));
  const pct = Math.round((f.progress || 0) * 100);
  const ac = f.aircraft || {};
  const stats = [];
  if (f.pos && f.status === 'en-route') {
    stats.push([t('alt'), f.pos.altM != null ? (f.pos.altM).toLocaleString('en') + ' m' : '—']);
    stats.push([t('spd'), f.pos.speedKmh != null ? f.pos.speedKmh + ' km/h' : '—']);
    stats.push([t('hdg'), f.pos.heading != null ? Math.round(f.pos.heading) + '° ' + compass(f.pos.heading, lang) : '—']);
    stats.push([t('left'), f.leftKm != null ? f.leftKm.toLocaleString('en') + ' km' : '—']);
  }
  if (delay != null) stats.push([t('delay'), delay > 0 ? delay + ' ' + t('min') : t('onTime')]);
  if (ac.type || ac.reg || ac.model) stats.push([t('ac'), [ac.model || ac.type, ac.reg].filter(Boolean).join(' · ')]);
  $('fOut').innerHTML = `<article class="card">
    <div class="fhead"><div><div class="fno">${esc(f.iata || f.icao)}</div><div class="fair">${esc(f.demo ? t('demoName') : alName(f.airline) || f.airlineName || '')}${f.callsign && f.callsign !== f.iata ? ' · ' + esc(f.callsign) : ''}</div></div>
      <span class="badge ${statusClass(f)}">${esc(st)}</span></div>
    <div class="route">
      <div class="end"><div class="code">${esc(f.dep?.iata || '—')}</div><div class="city">${esc(cityName(f.dep, lang))}</div>${timeBlock(f.dep, false, f)}</div>
      <svg width="28" height="28" viewBox="0 0 24 24" style="transform:rotate(${lang === 'ar' ? -90 : 90}deg);color:var(--accent)"><path fill="currentColor" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>
      <div class="end"><div class="code">${esc(f.arr?.iata || '—')}</div><div class="city">${esc(cityName(f.arr, lang))}</div>${timeBlock(f.arr, true, f)}</div>
    </div>
    <div class="bar" aria-label="${pct}%"><i style="width:${pct}%"></i><b style="inset-inline-start:${pct}%"><svg width="20" height="20" viewBox="0 0 24 24" style="transform:rotate(${lang === 'ar' ? -90 : 90}deg)"><path fill="currentColor" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg></b></div>
    <div class="sub">${f.totalKm ? f.totalKm.toLocaleString('en') + ' km · ' : ''}${t('localTime')}</div>
    ${stats.length ? `<dl class="grid">${stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd dir="auto">${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${ac.photo ? `<img class="photo" alt="" src="${esc(ac.photo)}" loading="lazy" onerror="this.remove()">` : ''}
    <div class="actions">
      ${f.demo ? '' : `<button class="primary" id="watchBtn">${isWatched ? t('unwatch') : t('watchBtn')}</button>`}
      <button class="ghost" id="copyBtn">${t('copy')}</button>
    </div>
    <p class="muted small">${f.demo ? t('demoNote') : (f.source === 'aedbx' ? t('srcAedbx') : f.source === 'airlabs' ? t('srcAirlabs') : t('srcAdsb')) + ' · ' + t('updated') + ' ' + fmtT(f.updated)}${!S.key && !S.adb && !f.demo ? '<br>' + esc(t('needKey')) : ''}</p>
  </article>`;
  $('watchBtn')?.addEventListener('click', () => toggleWatch(f));
  $('copyBtn').addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname + '?f=' + (f.iata || f.icao)); toast(t('copied')); } catch {} });
}

async function track(input, { quiet = false } = {}) {
  await apReady;
  const f = typeof input === 'object' ? input : parseFlight(input);
  if (!f) { $('fOut').innerHTML = `<p class="empty">${esc(t('badFlight'))}</p>`; return; }
  stopDemo();
  if (!quiet) $('fOut').innerHTML = `<p class="empty">${esc(t('loading'))}</p>`;
  try {
    const r = await getFlight(f, { key: S.key, adb: S.adb, ap: AP });
    if (!r && quiet && cur && !cur.demo && [f.iata, f.icao].includes(cur.iata || cur.icao)) {
      // The plane stopped broadcasting. Close to its destination that means it landed: keep the flight on screen and say so.
      if (cur.status === 'en-route' && ((cur.progress || 0) > 0.85 || (cur.eta && Date.now() > cur.eta - 20 * 60e3))) {
        const before = structuredClone(cur);
        cur.status = 'landed'; if (cur.arr) cur.arr.act ??= Date.now(); cur.updated = Date.now(); finish(cur);
        alertLocal(detectEvents(before, cur)); renderFlight(cur); drawFlight(cur, false); saveLast();
      }
      schedule(); return;
    }
    if (!r) { $('fOut').innerHTML = PREVIEW ? `<p class="empty">${esc(t('preview'))}</p>` : `<p class="empty">${esc(S.adb ? t('notFoundAny') : t('notFound'))}<br>${S.adb || S.key ? '' : esc(t('needKey'))}</p>`; return; }
    if (r.aircraft?.hex && !r.aircraft.photo) aircraftByHex(r.aircraft.hex).then(a => { if (a && cur && cur.aircraft?.hex === r.aircraft.hex) { Object.assign(cur.aircraft, a, { reg: cur.aircraft.reg || a.reg }); renderFlight(cur); } }).catch(() => {});
    r.trail = cur && (cur.iata || cur.icao) === (r.iata || r.icao) ? (cur.trail || []) : [];
    if (r.pos && r.status === 'en-route') r.trail.push({ lat: r.pos.lat, lon: r.pos.lon });
    const same = cur && (cur.iata || cur.icao) === (r.iata || r.icao);
    if (same) alertLocal(detectEvents(prevSnap, r));
    prevSnap = r; cur = r; lastFull = Date.now();
    renderFlight(r); drawFlight(r, !same); saveLast();
    addRecent(r.iata || r.icao);
    history.replaceState(null, '', '?f=' + encodeURIComponent(r.iata || r.icao));
    schedule();
  } catch (e) {
    if (quiet && cur && !cur.demo) { schedule(); return; } // a failed refresh keeps what is on screen and tries again
    $('fOut').innerHTML = `<p class="empty">${esc(errText(e))}</p>`;
  }
}
// The last flight opened stays on the device, so it is still there (landed, with its times) when the app is opened again.
function saveLast() { if (cur && !cur.demo) { try { const { trail, ...rest } = cur; store.set('lastFlight', { at: Date.now(), f: rest }); } catch {} } }
async function restoreLast() {
  const l = store.get('lastFlight', null);
  if (!l || Date.now() - l.at > 24 * 3600e3) return;
  await apReady;
  cur = prevSnap = { ...l.f, trail: [] };
  $('q').value = cur.iata || cur.icao || '';
  renderFlight(cur); drawFlight(cur, true);
  if (!['landed', 'cancelled'].includes(cur.status)) track(cur.iata || cur.icao, { quiet: true });
}
function errText(e) { return e.code === 'sub' ? t('adbSub') : e.code === 'key' ? (S.adb ? t('adbKeyErr') : t('keyErr')) : e.code === 'limit' ? t('adbLimit') : /key|401|403|limit/i.test(e.message) ? t('keyErr') : PREVIEW ? t('preview') : t('netErr'); }
function schedule() {
  clearTimeout(timer);
  if (!cur || cur.demo || ['landed', 'cancelled'].includes(cur.status)) return;
  timer = setTimeout(async () => {
    if (document.hidden) return schedule();
    // Paid sources have a quota: full refresh every 3 min (AirLabs) or 10 min (AeroDataBox); live position every 20 s from ADS-B.
    const fullEvery = cur.source === 'aedbx' ? 600e3 : 180e3;
    if (!['airlabs', 'aedbx'].includes(cur.source) || Date.now() - lastFull > fullEvery) return track(cur.iata || cur.icao, { quiet: true });
    const ac = await adsbByCallsign(cur.icao).catch(() => null);
    if (ac) {
      const before = structuredClone(cur);
      cur.pos = { lat: ac.lat, lon: ac.lon, heading: ac.track, altM: ac.alt_baro === 'ground' ? 0 : Math.round((ac.alt_geom ?? ac.alt_baro ?? 0) * 0.3048), speedKmh: Math.round((ac.gs || 0) * 1.852), onGround: ac.alt_baro === 'ground', ts: Date.now() };
      if (!cur.pos.onGround) { cur.status = 'en-route'; cur.trail.push({ lat: ac.lat, lon: ac.lon }); }
      cur.updated = Date.now(); finish(cur);
      alertLocal(detectEvents(before, cur));
      renderFlight(cur); drawFlight(cur, false);
    }
    schedule();
  }, 20000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && cur && !cur.demo) schedule(); });

// ---------- demo ----------
let demoTimer = null;
async function demo() {
  await apReady;
  clearTimeout(timer); stopDemo();
  const dep = AP.find('AMM') || { iata: 'AMM', city: 'Amman', lat: 31.72, lon: 35.99, tz: 'Asia/Amman' };
  const arr = AP.find('FCO') || { iata: 'FCO', city: 'Rome', lat: 41.80, lon: 12.24, tz: 'Europe/Rome' };
  const start = Date.now(), dur = 150e3; // 2.5 minutes for the whole flight
  const total = distKm(dep, arr);
  let prev = null;
  const step = () => {
    const k = Math.min(1, (Date.now() - start) / dur);
    const phase = k < 0.08 ? 'taxi' : k < 0.98 ? 'en-route' : 'landed';
    const fk = Math.max(0, Math.min(1, (k - 0.08) / 0.9));
    const p = phase === 'taxi' ? { lat: dep.lat, lon: dep.lon } : interp(dep, arr, fk);
    const sched = start - 20 * 60e3;
    const f = { demo: true, source: 'demo', iata: 'DEMO1', icao: 'DEMO1', airline: 'RJ', status: phase,
      dep: { ...dep, sched, act: start + dur * 0.06, terminal: '1', gate: 'B4', delay: 25 },
      arr: { ...arr, sched: sched + 3.6 * 3600e3, est: start + 3.9 * 3600e3 * (1 - fk) + (Date.now() - start), terminal: '3', gate: 'E12', baggage: '7', delay: 18 },
      pos: { ...p, heading: bearing(p, arr), altM: phase === 'en-route' ? Math.round(11000 * Math.min(1, fk * 8, (1 - fk) * 8)) : 0, speedKmh: phase === 'en-route' ? 860 : phase === 'taxi' ? 25 : 0, onGround: phase !== 'en-route' },
      aircraft: { type: 'A320', reg: 'JY-DMO', model: 'Airbus A320' }, updated: Date.now() };
    finish(f);
    if (phase === 'en-route') f.arr.est = Date.now() + (distKm(p, arr) / 860) * 3600e3 + 10 * 60e3;
    f.eta = f.arr.est;
    alertLocal(detectEvents(prev || { ...f, status: 'scheduled' }, f));
    prev = f; cur = f;
    renderFlight(f); drawFlight(f, !demoTimer);
    if (k < 1) demoTimer = setTimeout(step, 1500); else demoTimer = null;
  };
  step();
}
function stopDemo() { clearTimeout(demoTimer); demoTimer = null; }

// ---------- local alerts ----------
async function alertLocal(evs) {
  for (const e of evs) {
    if (e.kind === 'watch') continue;
    const msg = (S.alertLang || 'en') === 'ar' ? e.ar : e.en;
    toast(lang === 'ar' ? e.ar : e.en);
    try {
      if (LN()) { await LN().schedule({ notifications: [{ id: Math.floor(Date.now() / 1000) % 2147483647, title: t('app'), body: msg }] }); }
      else if ('Notification' in window && Notification.permission === 'granted') {
        const reg = await navigator.serviceWorker?.getRegistration();
        if (reg) reg.showNotification(t('app'), { body: msg, icon: 'icon-180.png', tag: e.kind });
        else new Notification(t('app'), { body: msg });
      }
    } catch {}
    if (!cur?.demo && S.phone && S.wakey && !watches().some(w => w.flight === (cur?.iata || cur?.icao))) sendWa(msg); // background watcher already sends for watched flights
  }
}
let toastT = null;
function toast(m) { const e = $('toast'); e.textContent = m; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 5000); }

// ---------- background watch (via ntfy commands to the GitHub watcher) ----------
const watches = () => store.get('watches', []);
// ntfy.sh does not let a web page read its reply, so the message is sent without waiting for one (title and tags go in the address).
function ntfyPublish(topic, body, title) {
  const q = title ? `?title=${encodeURIComponent(title)}&tags=airplane` : '';
  return fetch(`${S.server}/${encodeURIComponent(topic)}${q}`, { method: 'POST', mode: 'no-cors', body });
}
async function sendCmd(obj) { await ntfyPublish(S.cmd, JSON.stringify(obj)); }
let APP_BUILD = 0;
// In the Android app, Android itself checks watched flights about every 15 minutes, even with the app closed.
const BR = () => window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.BackgroundRunner : null;
function syncRunner() {
  if (!BR()) return;
  const list = watches().map(w => ({ id: w.flight, cs: w.cs || parseFlight(w.flight)?.icao || w.flight }));
  BR().dispatchEvent({ label: 'com.balkurdi.masar.check', event: 'setState', details: { watches: list, lang: S.alertLang || 'en', build: APP_BUILD } }).catch(() => {});
}
async function toggleWatch(f) {
  if (!BR() && (!S.cmd || !S.alert)) { toast(t('needTopics')); return; }
  const id = f.iata || f.icao, list = watches(), on = list.some(w => w.flight === id);
  try {
    if (S.cmd) await sendCmd({ cmd: on ? 'unwatch' : 'watch', flight: id, lang: S.alertLang || 'en', at: Date.now() }).catch(() => {});
    store.set('watches', on ? list.filter(w => w.flight !== id) : [...list, { flight: id, cs: f.icao || f.callsign || null, route: `${f.dep?.iata || ''}-${f.arr?.iata || ''}`, at: Date.now() }]);
    syncRunner();
    if (!on && BR()) LN()?.requestPermissions?.().catch(() => {});
    toast(on ? t('unwatchSent') : (BR() ? t('watchSentApp') : t('watchSent')));
    renderFlight(f); renderWatches();
  } catch { toast(t('pushFail')); }
}
function renderWatches() {
  const l = watches();
  $('wOut').innerHTML = l.length ? l.map(w => `<div class="witem"><span><b>${esc(w.flight)}</b> <span class="muted">${esc(w.route || '')}</span></span>
    <span class="row" style="margin:0"><button class="ghost" data-open="${esc(w.flight)}">${t('track')}</button><button class="ghost" data-stop="${esc(w.flight)}">${t('unwatch')}</button></span></div>`).join('') : `<p class="empty">${esc(t('noWatch'))}</p>`;
}
$('wOut').addEventListener('click', async e => {
  const o = e.target.closest('[data-open]'), s = e.target.closest('[data-stop]');
  if (o) { showTab('flight'); $('q').value = o.dataset.open; track(o.dataset.open); }
  if (s) { try { if (S.cmd) await sendCmd({ cmd: 'unwatch', flight: s.dataset.stop, lang: S.alertLang || 'en', at: Date.now() }); } catch {} store.set('watches', watches().filter(w => w.flight !== s.dataset.stop)); syncRunner(); renderWatches(); toast(t('unwatchSent')); }
});

// ---------- airport board ----------
let dir = 'dep';
async function board(code) {
  await apReady; stopDemo(); clearTimeout(timer);
  const a = AP.find(code);
  if (!a) { $('aOut').innerHTML = `<p class="empty">${esc(t('badAirport'))}</p>`; return; }
  $('aOut').innerHTML = `<p class="empty">${esc(t('loading'))}</p>`;
  G?.pointsData([a]).labelsData([a]).pathsData([]).htmlElementsData([]);
  G?.pointOfView({ lat: a.lat, lng: a.lon, altitude: S.adb || S.key ? 1.4 : 0.8 }, 1200);
  try {
    if (S.adb || S.key) {
      const rows = S.adb ? await boardCached(a.iata, dir) : await airlabsBoard(a.iata, dir, S.key, AP);
      $('aOut').innerHTML = `<p class="muted small">${esc(a.name)} · ${t('localTime')}</p>` + (rows.length ? `<table class="board"><tbody>${rows.map(r => {
        const late = r.delay >= 10, st = T[lang].st[{ active: 'en-route', 'en-route': 'en-route' }[r.status] || r.status] || r.status || '';
        return `<tr data-f="${esc(r.flight)}"><td class="t">${late ? `<s class="muted">${fmtT(r.time, a.tz)}</s><br>${fmtT(r.est, a.tz)}` : fmtT(r.time, a.tz)}</td>
        <td><span class="f">${esc(r.flight)}</span> <span class="muted small">${esc(alName(r.airline))}</span><br><span class="muted small">${esc(cityName(r.other, lang))}</span></td>
        <td class="st"><span class="badge ${r.status === 'cancelled' ? 'bad' : late ? 'warn' : ['landed', 'active', 'en-route'].includes(r.status) ? 'ok' : ''}">${esc(late ? '+' + r.delay + ' ' + t('min') : st)}</span>${r.gate ? `<br><span class="muted small">${t('gate')} ${esc(r.gate)}</span>` : ''}</td></tr>`;
      }).join('')}</tbody></table>` : `<p class="empty">${esc(t('noFlights'))}</p>`);
      // Draw the routes on the globe.
      const others = [...new Map(rows.filter(r => r.other.lat != null).map(r => [r.other.iata, r.other])).values()].slice(0, 40);
      G?.pointsData([a, ...others]).labelsData([a, ...others]).pathsData(others.map(o => ({ pts: dir === 'dep' ? gcPoints(a, o, 48) : gcPoints(o, a, 48), color: 'rgba(255,106,61,.7)', w: 0.35, dash: true })));
    } else {
      const ac = (await adsbAround(a.lat, a.lon, 60)).slice(0, 40);
      const routes = await Promise.all(ac.slice(0, 20).map(x => routeByCallsign(x.flight.trim(), AP).catch(() => null)));
      const rows = ac.map((x, i) => ({ cs: x.flight.trim(), r: routes[i], x }));
      $('aOut').innerHTML = `<h3>${esc(t('around'))}</h3><p class="muted small">${esc(t('aroundHint'))}</p>` + (rows.length ? `<table class="board"><tbody>${rows.map(({ cs, r, x }) =>
        `<tr data-f="${esc(r?.iata || cs)}"><td class="f">${esc(r?.iata || cs)}</td><td>${esc(r ? `${cityName(r.origin, lang)} ${lang === 'ar' ? '←' : '→'} ${cityName(r.destination, lang)}` : '')}</td><td class="st" dir="auto">${x.alt_baro === 'ground' ? esc(T[lang].st.ground) : esc(Math.round((x.alt_baro || 0) * 0.3048).toLocaleString('en') + ' m')}</td></tr>`).join('')}</tbody></table>` : `<p class="empty">${esc(t('noFlights'))}</p>`);
      G?.htmlElementsData(rows.map(({ cs, r, x }) => ({ lat: x.lat, lon: x.lon, heading: x.track, other: true, alt: 0.005, label: r?.iata || cs, onclick: () => { showTab('flight'); $('q').value = r?.iata || cs; track(r?.iata || cs); } })));
    }
    store.set('lastAirport', a.iata);
  } catch (e) {
    $('aOut').innerHTML = `<p class="empty">${esc(errText(e))}</p>`;
  }
}
// The board is kept for 10 minutes, so switching tabs or directions doesn't spend units again.
async function boardCached(iata, d) {
  const k = `board.${iata}.${d}`, c = store.get(k, null);
  if (c && Date.now() < c.exp) return c.rows;
  const rows = await aedbxBoard(iata, d, S.adb, AP); addUsed(2);
  try { store.set(k, { exp: Date.now() + 10 * 60e3, rows }); } catch {}
  return rows;
}
$('aOut').addEventListener('click', e => { const r = e.target.closest('tr[data-f]'); if (r) { showTab('flight'); $('q').value = r.dataset.f; track(r.dataset.f); } });

// ---------- search by name ----------
async function search(text) {
  await apReady;
  const p = parseQuery(text, AP, AL);
  if (!p) { $('fOut').innerHTML = `<p class="empty">${esc(t('badFlight'))}</p>`; return; }
  if (p.kind === 'flight') { $('q').value = p.flight.iata || p.flight.icao; return track(p.flight); }
  if (p.kind === 'airport') { goAirport(p.airports[0]); return; }
  airlineView(p.airline, p.near);
}
async function boardSearch(text) {
  await apReady;
  const a = AP.find(String(text).trim()) || searchAirports(AP, text, 1)[0];
  if (!a) { $('aOut').innerHTML = `<p class="empty">${esc(t('badAirport'))}</p>`; return; }
  $('aq').value = `${cityName(a, lang)} (${a.iata})`;
  board(a.iata);
}
function goAirport(a) { showTab('airport'); $('aq').value = `${cityName(a, lang)} (${a.iata})`; board(a.iata); }
async function airlineView(al, near = []) {
  stopDemo(); clearTimeout(timer);
  const name = lang === 'ar' ? al.ar || al.name : al.name;
  if (!S.key) {
    $('fOut').innerHTML = `<div class="empty"><p>${esc(fill('airlineNeedNum', name))}</p><p class="small">${esc(fill('airlineUseRoute', name))}</p><button type="button" class="ghost" id="toRoute">${esc(t('tRoute'))}</button></div>`;
    $('toRoute').onclick = () => { showTab('route'); rSel.al = al; $('rAl').value = name; if (near[0]) { rSel.to = near[0]; $('rTo').value = `${cityName(near[0], lang)} (${near[0].iata})`; } $('rFrom').focus(); };
    $('q').value = name + ' ';
    return;
  }
  $('fOut').innerHTML = `<p class="empty">${esc(t('loading'))}</p>`;
  try {
    let rows = await airlabsAirlineFlights(al.iata, S.key, AP);
    const codes = new Set(near.map(a => a.iata));
    if (codes.size) rows = rows.filter(r => codes.has(r.dep.iata) || codes.has(r.arr.iata));
    rows = rows.slice(0, 120);
    $('fOut').innerHTML = `<h3>${esc(fill('airlineNow', name))}</h3>` + (rows.length ? `<table class="board"><tbody>${rows.map(r => `<tr data-f="${esc(r.flight)}"><td class="f">${esc(r.flight)}</td><td>${esc(cityName(r.dep, lang))} ${lang === 'ar' ? '←' : '→'} ${esc(cityName(r.arr, lang))}</td><td class="st" dir="auto">${esc(r.altM != null ? Math.round(r.altM).toLocaleString('en') + ' m' : '')}</td></tr>`).join('')}</tbody></table>` : `<p class="empty">${esc(t('noFlights'))}</p>`);
    G?.pointsData(near).labelsData(near).pathsData([]).htmlElementsData(rows.map(r => ({ lat: r.lat, lon: r.lon, heading: r.heading, other: true, alt: 0.01, label: r.flight, onclick: () => { $('q').value = r.flight; track(r.flight); } })));
    if (rows[0]) G?.pointOfView({ lat: rows[0].lat, lng: rows[0].lon, altitude: 2.4 }, 1200);
  } catch (e) {
    $('fOut').innerHTML = `<p class="empty">${esc(/key|401|403|limit/i.test(e.message) ? t('keyErr') : PREVIEW ? t('preview') : t('netErr'))}</p>`;
  }
}
$('fOut').addEventListener('click', e => { const r = e.target.closest('tr[data-f]'); if (r) { $('q').value = r.dataset.f; track(r.dataset.f); } });

// ---------- route times: one airline (or all) between two cities, 3 days before to 3 days after (AeroDataBox) ----------
let rSel = { al: null, from: null, to: null }, lastRoute = null, routeRun = 0;
let lastAdbCall = 0; const sleep = ms => new Promise(r => setTimeout(r, ms));
const month = () => new Date().toISOString().slice(0, 7);
function addUsed(n) { const u = store.get('adbUsed', { m: month(), n: 0 }); if (u.m !== month()) { u.m = month(); u.n = 0; } u.n += n; store.set('adbUsed', u); renderUsed(); }
function renderUsed() { const u = store.get('adbUsed', null); const el = $('adbUsed'); if (el) el.textContent = u && u.m === month() && u.n ? fill('adbUsed', u.n) : ''; }

// Keep only what the screen needs from each departure, so the saved copy stays small.
const slimT = x => x ? { utc: x.utc || null } : undefined;
const slimMove = m => m && { scheduledTime: slimT(m.scheduledTime) || (m.scheduledTimeUtc ? { utc: m.scheduledTimeUtc } : undefined), revisedTime: slimT(m.revisedTime) || (m.revisedTimeUtc ? { utc: m.revisedTimeUtc } : undefined),
  runwayTime: slimT(m.runwayTime) || (m.runwayTimeUtc ? { utc: m.runwayTimeUtc } : undefined), terminal: m.terminal, gate: m.gate, airport: m.airport && { iata: m.airport.iata, icao: m.airport.icao } };
const slim = list => list.map(it => ({ number: it.number, status: it.status, codeshareStatus: it.codeshareStatus, airline: it.airline && { iata: it.airline.iata, name: it.airline.name },
  aircraft: it.aircraft && { model: it.aircraft.model, reg: it.aircraft.reg }, departure: slimMove(it.departure), arrival: slimMove(it.arrival), movement: slimMove(it.movement) }));

// One 12-hour window, from the saved copy when it is still fresh. Days that are over are kept for a day; today and later for 15 minutes.
async function windowDeps(iata, w, tz, today) {
  const k = `adb.${iata}.${w.from}`;
  const c = store.get(k, null);
  if (c && Date.now() < c.exp) return c.list;
  // The free plan allows about one request a second: wait between calls, and wait longer and try again when told to slow down.
  let list;
  for (let tryN = 0; ; tryN++) {
    const gap = Date.now() - lastAdbCall; if (gap < 1200) await sleep(1200 - gap);
    lastAdbCall = Date.now();
    try { list = await aedbxDepartures(iata, w.from, w.to, S.adb); break; }
    catch (e) { if (e.code !== 'limit' || tryN >= 3) throw e; await sleep(2000 * 2 ** tryN); }
  }
  addUsed(2);
  if (list) {
    const exp = Date.now() + (w.day < today ? 24 * 3600e3 : 15 * 60e3);
    try { store.set(k, { exp, list: slim(list) }); } catch {}
  }
  return list && slim(list);
}
// Drop saved windows for days more than 4 days back.
function pruneCache() {
  const limit = addDays(new Date().toISOString().slice(0, 10), -5);
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    const m = k && k.match(/^masar\.adb\.[A-Z0-9]+\.(\d{4}-\d\d-\d\d)T/);
    if (m && m[1] < limit) localStorage.removeItem(k);
  }
}

async function routeSearch() {
  await apReady; hideSug(); stopDemo(); clearTimeout(timer);
  const alTxt = $('rAl').value.trim();
  let al = rSel.al;
  if (!al && alTxt) { al = AL.get(alTxt.toUpperCase()) || searchAirlines(AL, alTxt, 1).find(x => x.score >= 60) || null; if (!al) { $('rOut').innerHTML = `<p class="empty">${esc(t('rBadAl'))}</p>`; return; } }
  const pick = (sel, txt) => sel || AP.find(txt.replace(/.*\(([A-Z]{3})\)\s*$/, '$1').trim()) || searchAirports(AP, txt, 1)[0] || null;
  const from = pick(rSel.from, $('rFrom').value.trim()), to = pick(rSel.to, $('rTo').value.trim());
  if (!from) { $('rOut').innerHTML = `<p class="empty">${esc(t('rNeedFrom'))}</p>`; return; }
  if (!to) { $('rOut').innerHTML = `<p class="empty">${esc(t('rNeedTo'))}</p>`; return; }
  $('rAl').value = al ? (lang === 'ar' ? al.ar || al.name : al.name) : '';
  $('rFrom').value = `${cityName(from, lang)} (${from.iata})`; $('rTo').value = `${cityName(to, lang)} (${to.iata})`;
  store.set('lastRouteQ', { al: al?.iata || '', from: from.iata, to: to.iata });
  G?.pointsData([from, to]).labelsData([from, to]).htmlElementsData([]).pathsData([{ pts: gcPoints(from, to, 96), color: 'rgba(255,106,61,.85)', w: 0.5, dash: true }]);
  const mid = interp(from, to, 0.5); G?.pointOfView({ lat: mid.lat, lng: mid.lon, altitude: Math.min(2.6, 0.6 + distKm(from, to) / 4000) }, 1200);
  if (!S.adb) { $('rOut').innerHTML = `<div class="empty"><p>${esc(PREVIEW ? t('preview') : t('rNeedKey'))}</p><button id="rDemo2" type="button" class="ghost">${esc(t('rDemo'))}</button></div>`; $('rDemo2').onclick = routeDemo; return; }
  const run = ++routeRun;
  const today = localDate(Date.now(), from.tz);
  const wins = routeWindows(today, 3, 3);
  const dests = cityAirports(AP, to);
  const res = new Array(wins.length);
  let done = 0, fatal = null;
  $('rOut').innerHTML = `<p class="empty">${esc(t('rLoading'))} <span id="rProg"></span></p>`;
  const queue = wins.map((w, i) => i);
  async function worker() {
    while (queue.length && !fatal && run === routeRun) {
      const i = queue.shift();
      try { res[i] = { list: await windowDeps(from.iata, wins[i], from.tz, today) }; }
      catch (e) { if (e.code === 'key' || e.code === 'limit' || e.code === 'sub') fatal = e; res[i] = { err: e }; }
      done++; const p = $('rProg'); if (p) p.textContent = fill('rCount', done);
    }
  }
  await worker();
  if (run !== routeRun) return;
  if (fatal) { $('rOut').innerHTML = `<p class="empty">${esc(fatal.code === 'key' ? t('adbKeyErr') : fatal.code === 'sub' ? t('adbSub') : t('adbLimit'))}</p>`; return; }
  if (res.every(r => r?.err)) { $('rOut').innerHTML = `<p class="empty">${esc(PREVIEW ? t('preview') : t('adbNet'))}</p>`; return; }
  const days = [];
  for (let i = 0; i < wins.length; i += 2) {
    const a = res[i], b = res[i + 1];
    const err = a?.err || b?.err, out = a?.list === null && b?.list === null;
    const rows = routeRows([...(a?.list || []), ...(b?.list || [])], { dests, airline: al?.iata || '' }, AP);
    days.push({ day: wins[i].day, offset: wins[i].offset, rows, state: out ? 'out' : err && !rows.length ? 'err' : 'ok' });
  }
  lastRoute = { from, to, al, days, demo: false };
  renderRoute(lastRoute);
  pruneCache();
}

function dayLabel(o) {
  if (o === 0) return t('rToday');
  if (o === -1) return t('rAgo1');
  if (o === 1) return t('rIn1');
  return fill(o < 0 ? 'rAgo' : 'rIn', Math.abs(o));
}
function renderRoute(r) {
  const { from, to, al, days } = r;
  const tzOf = c => AP.find(c)?.tz || to.tz;
  const head = `<h3>${esc(cityName(from, lang))} (${from.iata}) ${lang === 'ar' ? '←' : '→'} ${esc(cityName(to, lang))} (${to.iata})</h3>
    <p class="muted small">${esc(al ? (lang === 'ar' ? al.ar || al.name : al.name) : t('rAll'))} · ${esc(t('rLocal'))}${r.demo ? ' · ' + esc(t('rDemoNote')) : ''}</p>`;
  const body = days.map(d => {
    const noon = Date.parse(d.day + 'T12:00:00Z');
    const h = `<div class="dayh${d.offset === 0 ? ' today' : ''}"><b>${esc(dayLabel(d.offset))}</b><span class="muted">${esc(fmtD(noon, 'UTC'))}</span></div>`;
    if (d.state === 'out') return h + `<p class="muted small">${esc(t('rOut'))}</p>`;
    if (d.state === 'err') return h + `<p class="muted small">${esc(t('rDayErr'))}</p>`;
    if (!d.rows.length) return h + `<p class="muted small">${esc(t('rNone'))}</p>`;
    return h + `<table class="board"><tbody>${d.rows.map(x => {
      const late = (x.delay || 0) >= 15, newT = x.dep.runway || x.dep.rev;
      const st = T[lang].st[x.status] || x.rawStatus || '';
      const cls = x.status === 'cancelled' || x.status === 'diverted' ? 'bad' : late ? 'warn' : ['departed', 'en-route', 'landed', 'approaching'].includes(x.status) ? 'ok' : '';
      const arrMs = x.arr.runway || x.arr.rev || x.arr.sched;
      return `<tr data-f="${esc(x.number)}"><td class="t">${late && newT ? `<s class="muted">${fmtT(x.dep.sched, from.tz)}</s><br>${fmtT(newT, from.tz)}` : fmtT(x.dep.sched, from.tz)}</td>
        <td><span class="f">${esc(x.number)}</span> <span class="muted small">${esc(alName(x.airline) || x.airlineName)}</span>${x.codeshare ? ` <span class="cs">${esc(t('cs'))}</span>` : ''}
          <br><span class="arrt">${arrMs ? `${esc(t('arrAt'))} ${fmtT(arrMs, tzOf(x.arr.iata))}` : ''}${x.arr.iata && x.arr.iata !== to.iata ? ' · ' + esc(x.arr.iata) : ''}</span>${x.aircraft ? `<br><span class="muted small">${esc(x.aircraft)}</span>` : ''}</td>
        <td class="st"><span class="badge ${cls}">${esc(late ? '+' + x.delay + ' ' + t('min') : st)}</span>${x.dep.gate ? `<br><span class="muted small">${t('gate')} ${esc(x.dep.gate)}</span>` : ''}${x.dep.terminal ? `<br><span class="muted small">${t('term')} ${esc(x.dep.terminal)}</span>` : ''}</td></tr>`;
    }).join('')}</tbody></table>`;
  }).join('');
  $('rOut').innerHTML = head + body;
}
$('rOut').addEventListener('click', e => { const r = e.target.closest('tr[data-f]'); if (r && !lastRoute?.demo) { showTab('flight'); $('q').value = r.dataset.f; track(r.dataset.f); } });

// Demo: Royal Jordanian, Amman to Rome, made-up times, so the screen can be seen without a key.
async function routeDemo() {
  await apReady; stopDemo();
  const from = AP.find('AMM'), to = AP.find('FCO'), al = AL.get('RJ');
  const today = localDate(Date.now(), from.tz);
  const at = (day, hm) => Date.parse(`${day}T${hm}:00+03:00`);
  const days = [];
  for (let o = -3; o <= 3; o++) {
    const day = addDays(today, o), rows = [];
    const mk = (num, dep, arr, delay, status, gate) => {
      const s = at(day, dep), a = at(day, arr); // both written in Amman time; shown in each airport's local time
      rows.push({ number: num, airline: 'RJ', status, rawStatus: status, codeshare: false, aircraft: 'Airbus A320',
        dep: { sched: s, rev: delay ? s + delay * 60e3 : null, runway: o < 0 ? s + (delay + 12) * 60e3 : null, gate, terminal: '1' },
        arr: { iata: 'FCO', sched: a, rev: delay ? a + delay * 60e3 : null }, delay: o < 0 ? delay + 12 : delay || null });
    };
    mk('RJ101', '09:40', '12:55', o === -2 ? 45 : 0, o < 0 ? 'landed' : o === 0 ? 'boarding' : 'scheduled', o <= 0 ? 'B4' : null);
    if (o % 2 === 0) mk('RJ103', '17:20', '20:35', o === 0 ? 25 : 0, o < 0 ? 'landed' : o === 0 ? 'delayed' : 'scheduled', o <= 0 ? 'A2' : null);
    if (o === 1) rows[0].status = 'cancelled';
    days.push({ day, offset: o, rows, state: 'ok' });
  }
  lastRoute = { from, to, al, days, demo: true };
  $('rAl').value = lang === 'ar' ? al.ar : al.name; $('rFrom').value = `${cityName(from, lang)} (AMM)`; $('rTo').value = `${cityName(to, lang)} (FCO)`;
  G?.pointsData([from, to]).labelsData([from, to]).htmlElementsData([]).pathsData([{ pts: gcPoints(from, to, 96), color: 'rgba(255,106,61,.85)', w: 0.5, dash: true }]);
  renderRoute(lastRoute);
}

// Suggestions for the three route fields.
function routeSugg(id, box, kind) {
  $(id).addEventListener('input', () => { rSel[kind] = null; clearTimeout(sugT); sugT = setTimeout(async () => {
    await apReady;
    const v = $(id).value.trim(); if (v.length < 2) return sugItems(box, []);
    if (kind === 'al') sugItems(box, searchAirlines(AL, v, 6).map(a => { const nm = lang === 'ar' ? a.ar || a.name : a.name; return { label: nm, kind: t('airlineK'), code: a.iata, go: () => { rSel.al = a; $(id).value = nm; } }; }));
    else sugItems(box, searchAirports(AP, v, 7).map(a => ({ label: `${cityName(a, lang)} · ${a.name}`, kind: a.country || t('airportK'), code: a.iata, go: () => { rSel[kind] = a; $(id).value = `${cityName(a, lang)} (${a.iata})`; } })));
  }, 120); });
}

// ---------- suggestions while typing ----------
function sugItems(box, items) {
  const el = $(box);
  if (!items.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.innerHTML = items.map((it, i) => `<button type="button" role="option" data-i="${i}"><span>${esc(it.label)}<br><span class="k">${esc(it.kind)}</span></span><span class="c">${esc(it.code)}</span></button>`).join('');
  el._items = items; el.hidden = false;
}
const SUGS = ['qSug', 'aSug', 'rAlSug', 'rFromSug', 'rToSug'];
function hideSug() { for (const id of SUGS) { $(id).hidden = true; } }
for (const id of SUGS) $(id).addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const it = $(id)._items[+b.dataset.i]; hideSug(); it.go(); });
let sugT = null;
$('q').addEventListener('input', () => { clearTimeout(sugT); sugT = setTimeout(async () => {
  await apReady;
  const v = $('q').value.trim(); if (v.length < 2) return sugItems('qSug', []);
  const numM = v.match(/(\d{1,4}[a-zA-Z]?)\s*$/), num = numM ? numM[1].toUpperCase() : '';
  const text = num ? v.slice(0, numM.index).trim() : v;
  const items = [];
  const direct = parseFlight(v);
  if (direct && /\d/.test(v)) items.push({ label: (alName(direct.iataAirline) || '') + ' ' + (direct.iata || direct.icao), kind: t('track'), code: direct.iata || direct.icao, go: () => { $('q').value = direct.iata || direct.icao; track(direct); } });
  if (text) for (const al of searchAirlines(AL, text, 4)) {
    const nm = lang === 'ar' ? al.ar || al.name : al.name;
    if (num) { const f = parseFlight(al.iata + num); if (f && !items.some(x => x.code === f.iata)) items.push({ label: nm + ' ' + num, kind: t('airlineK'), code: f.iata, go: () => { $('q').value = f.iata; track(f); } }); }
    else items.push({ label: nm, kind: t('airlineK') + (S.key ? '' : ' · ' + t('typeNum')), code: al.iata, go: () => airlineView(al) });
  }
  if (!num && text) for (const a of searchAirports(AP, text, 3)) items.push({ label: `${t('flightsAt')} ${cityName(a, lang)}`, kind: a.name, code: a.iata, go: () => goAirport(a) });
  sugItems('qSug', items.slice(0, 7));
}, 120); });
$('aq').addEventListener('input', () => { clearTimeout(sugT); sugT = setTimeout(async () => {
  await apReady;
  const v = $('aq').value.trim(); if (v.length < 2) return sugItems('aSug', []);
  sugItems('aSug', searchAirports(AP, v, 7).map(a => ({ label: `${cityName(a, lang)} · ${a.name}`, kind: a.country || t('airportK'), code: a.iata, go: () => { $('aq').value = `${cityName(a, lang)} (${a.iata})`; board(a.iata); } })));
}, 120); });
document.addEventListener('click', e => { if (!e.target.closest('.sugg,#q,#aq,#rAl,#rFrom,#rTo')) hideSug(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') hideSug(); });
// Arrow keys move through the suggestions under a field, Enter picks the highlighted one.
const SUG_OF = { q: 'qSug', aq: 'aSug', rAl: 'rAlSug', rFrom: 'rFromSug', rTo: 'rToSug' };
for (const [inp, box] of Object.entries(SUG_OF)) $(inp).addEventListener('keydown', e => {
  const el = $(box); if (el.hidden || !el._items?.length) return;
  const btns = [...el.querySelectorAll('[data-i]')];
  let i = btns.findIndex(b => b.classList.contains('act'));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    i = e.key === 'ArrowDown' ? (i + 1) % btns.length : (i <= 0 ? btns.length - 1 : i - 1);
    btns.forEach((b, j) => { b.classList.toggle('act', j === i); b.setAttribute('aria-selected', j === i); });
    btns[i].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter' && i >= 0) {
    e.preventDefault(); e.stopPropagation();
    const it = el._items[+btns[i].dataset.i]; hideSug(); it.go();
  }
});

// ---------- recent ----------
function addRecent(id) { store.set('recent', [id, ...store.get('recent', []).filter(x => x !== id)].slice(0, 6)); renderRecent(); }
function renderRecent() { $('recent').innerHTML = store.get('recent', []).map(r => `<button type="button" data-r="${esc(r)}">${esc(r)}</button>`).join(''); }
$('recent').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { $('q').value = b.dataset.r; track(b.dataset.r); } });

// ---------- WhatsApp via CallMeBot (fire-and-forget; the API does not allow reading the reply from a page) ----------
function sendWa(text) {
  const u = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(S.phone)}&apikey=${encodeURIComponent(S.wakey)}&text=${encodeURIComponent(text)}`;
  return fetch(u, { mode: 'no-cors' }).catch(() => {});
}

// ---------- tabs & events ----------
function showTab(name) {
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  document.querySelectorAll('.tab').forEach(s => s.hidden = s.id !== 'tab-' + name);
}
document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) showTab(b.dataset.tab); });
$('fForm').addEventListener('submit', e => { e.preventDefault(); hideSug(); search($('q').value); });
$('aForm').addEventListener('submit', e => { e.preventDefault(); hideSug(); boardSearch($('aq').value); });
document.querySelector('.seg').addEventListener('click', e => { const b = e.target.closest('[data-dir]'); if (!b) return; dir = b.dataset.dir; document.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b)); if ($('aq').value.trim()) boardSearch($('aq').value); });
$('demo').addEventListener('click', demo);
$('rForm').addEventListener('submit', e => { e.preventDefault(); routeSearch(); });
$('rDemo').addEventListener('click', routeDemo);
$('rSwap').addEventListener('click', () => { const a = $('rFrom').value, b = rSel.from; $('rFrom').value = $('rTo').value; rSel.from = rSel.to; $('rTo').value = a; rSel.to = b; });
routeSugg('rAl', 'rAlSug', 'al'); routeSugg('rFrom', 'rFromSug', 'from'); routeSugg('rTo', 'rToSug', 'to');
$('lang').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; store.set('lang', lang); applyLang(); });
$('zoomPlane').addEventListener('click', () => { if (cur) drawFlight(cur, true); });
$('spin').addEventListener('click', () => { if (!G) return; spin = !spin; G.controls().autoRotate = spin; G.controls().autoRotateSpeed = 0.6; });
$('sForm').addEventListener('submit', e => { e.preventDefault(); readSettings(); syncRunner(); $('sMsg').textContent = t('saved'); });
$('gen').addEventListener('click', () => { $('s-alert').value = rnd('masar-alerts'); $('s-cmd').value = rnd('masar-cmd'); });
$('testPush').addEventListener('click', async () => {
  readSettings();
  if (!S.alert) { $('sMsg').textContent = t('needTopics'); return; }
  try { const L2 = S.alertLang || 'en'; await ntfyPublish(S.alert, T[L2].testMsg, T[L2].app); $('sMsg').textContent = t('pushSent'); }
  catch { $('sMsg').textContent = t('pushFail'); }
});
$('testWa').addEventListener('click', () => { readSettings(); if (!S.phone || !S.wakey) { $('sMsg').textContent = t('waNeed'); return; } sendWa(t('testMsg')); $('sMsg').textContent = t('waSent'); });
// In the Android app, notifications go through Android itself; in a browser, through the web.
const LN = () => window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.LocalNotifications : null;
$('notif').addEventListener('click', async () => {
  try {
    if (LN()) { const p = await LN().requestPermissions(); $('sMsg').textContent = p.display === 'granted' ? t('notifOn') : t('notifOffApp'); if (p.display === 'granted') LN().schedule({ notifications: [{ id: 1, title: t('app'), body: t('notifOn') }] }); return; }
    const p = await Notification.requestPermission(); $('sMsg').textContent = p === 'granted' ? t('notifOn') : t('notifOff');
  } catch { $('sMsg').textContent = LN() ? t('notifOffApp') : t('notifOff'); }
});

// ---------- start ----------
if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|claudeusercontent/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
// A setup link (#setup=alerts-topic,commands-topic) copies the ntfy topic names to this device. It stays in the address bar only, never sent to a server.
{ const m = location.hash.match(/^#setup=([\w-]+),([\w-]+)$/); if (m) { S.alert = m[1]; S.cmd = m[2]; store.set('settings', S); history.replaceState(null, '', location.pathname + location.search); setTimeout(() => toast(t('setupDone')), 500); } }
loadSettings(); applyLang(); setTimeout(syncRunner, 1500);
try { initGlobe(); } catch (e) { G = null; useFlatMap(); }
async function useFlatMap() {
  try {
    const { makeFlatMap } = await import('./flatmap.js');
    G = await makeFlatMap($('globe'), planeSvg);
    $('globeMsg').hidden = true; $('spin').hidden = true;
    if (cur) drawFlight(cur, true); else if (lastRoute) { const { from, to } = lastRoute; G.pointsData([from, to]).labelsData([from, to]).pathsData([{ pts: gcPoints(from, to, 96), color: 'rgba(255,106,61,.85)', w: 0.5, dash: true }]); }
  } catch { $('globeMsg').textContent = t('noWebgl'); }
}
const qs = new URLSearchParams(location.search);
if (qs.get('f')) { const l = store.get('lastFlight', null), id = qs.get('f').toUpperCase(); if (l && [l.f.iata, l.f.icao].includes(id) && Date.now() - l.at < 24 * 3600e3) restoreLast(); else { $('q').value = qs.get('f'); track(qs.get('f')); } }
else if (qs.has('demo')) demo();
else if (qs.get('a')) { showTab('airport'); $('aq').value = qs.get('a'); boardSearch(qs.get('a')); }
else if (qs.has('route')) { showTab('route'); routeDemo(); }
else { $('aq').value = store.get('lastAirport', 'AMM'); restoreLast(); }
{ const lr = store.get('lastRouteQ', null); apReady.then(() => { if ($('rFrom').value) return;
  const f = AP.find(lr?.from || 'AMM'), to = lr?.to && AP.find(lr.to), al = lr?.al && AL.get(lr.al);
  if (f) { rSel.from = f; $('rFrom').value = `${cityName(f, lang)} (${f.iata})`; }
  if (to) { rSel.to = to; $('rTo').value = `${cityName(to, lang)} (${to.iata})`; }
  if (al) { rSel.al = al; $('rAl').value = lang === 'ar' ? al.ar || al.name : al.name; } }); }
}

// ---------- updates (Android app only) ----------
// The app reads the newest build number from the GitHub release, and if it is newer, offers to download
// and install it from inside the app. Android still shows its own "Install" screen, which only the person can press.
Object.assign(T.ar, { updNew: 'في نسخة جديدة من «مسار».', updNow: 'حدّث الآن', updLater: 'لاحقاً', updGet: 'جاري تنزيل التحديث…',
  updOpen: 'اكبس «تثبيت» بالشاشة اللي طلعت.', updFail: 'ما قدرت أنزّل التحديث هلأ. جرّب بعد شوي.', updNone: 'عندك آخر نسخة.',
  updCheck: 'ابحث عن تحديث', updAllow: 'أول مرة بس: اسمح لـ«مسار» يثبّت تطبيقات، ثم ارجع واكبس «حدّث الآن» مرة ثانية.', updVer: 'النسخة' });
Object.assign(T.en, { updNew: 'A new version of Masar is ready.', updNow: 'Update now', updLater: 'Later', updGet: 'Downloading the update…',
  updOpen: 'Tap "Install" on the screen that opened.', updFail: "Couldn't download the update right now. Try again shortly.", updNone: 'You have the latest version.',
  updCheck: 'Check for update', updAllow: 'First time only: allow Masar to install apps, then come back and tap "Update now" again.', updVer: 'Version' });
const NATIVE = () => !!window.Capacitor?.isNativePlatform?.();
const CP = n => window.Capacitor?.Plugins?.[n];
const REL_API = 'https://api.github.com/repos/balkurdi/masar-flights/releases/tags/latest';
const APK_URL = 'https://github.com/balkurdi/masar-flights/releases/download/latest/masar.apk';
let newBuild = 0;
async function checkUpdate(manual) {
  if (!NATIVE()) return;
  try {
    if (!APP_BUILD) APP_BUILD = Number((await CP('App').getInfo()).build) || 0;
    $('appVer').textContent = `${t('updVer')} ${APP_BUILD}`;
    const r = await fetch(REL_API, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const rel = await r.json(), m = String(rel.name || '').match(/(\d+)\s*$/);
    newBuild = m ? Number(m[1]) : 0;
    const has = (rel.assets || []).some(a => a.name === 'masar.apk');
    if (has && newBuild > APP_BUILD) { if (manual || store.get('updLater') !== newBuild) $('updBar').hidden = false; }
    else if (manual) toast(t('updNone'));
  } catch { if (manual) toast(t('updFail')); }
}
async function installUpdate() {
  const btn = $('updNow'); btn.disabled = true; $('updMsg').textContent = t('updGet');
  try {
    const FS = CP('Filesystem'), FO = CP('FileOpener');
    const res = await FS.downloadFile({ url: APK_URL, path: 'masar-update.apk', directory: 'CACHE', recursive: true });
    const uri = res.path || (await FS.getUri({ path: 'masar-update.apk', directory: 'CACHE' })).uri;
    try { await FO.openFile({ path: uri, mimeType: 'application/vnd.android.package-archive' }); $('updMsg').textContent = t('updOpen'); }
    catch { $('updMsg').textContent = t('updAllow'); }
  } catch { $('updMsg').textContent = t('updFail'); }
  btn.disabled = false;
}
$('updNow').addEventListener('click', installUpdate);
$('updLater').addEventListener('click', () => { store.set('updLater', newBuild); $('updBar').hidden = true; });
$('updCheckBtn').addEventListener('click', () => checkUpdate(true));
if (NATIVE()) {
  $('updRow').hidden = false;
  setTimeout(() => checkUpdate(false), 2500);
  CP('App')?.addListener?.('resume', () => checkUpdate(false));
}
applyLang();
