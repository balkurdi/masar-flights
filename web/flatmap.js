// Flat map for browsers that cannot draw the 3D globe (no WebGL).
// It offers the small part of the globe.gl API that the app uses, so the rest of the app does not change.
const CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

function load(tag, attrs) {
  return new Promise((ok, bad) => { const e = document.createElement(tag); Object.assign(e, attrs); e.onload = ok; e.onerror = bad; document.head.appendChild(e); });
}

export async function makeFlatMap(el, planeSvg) {
  if (!window.L) { await load('link', { rel: 'stylesheet', href: CSS }); await load('script', { src: JS }); }
  const L = window.L;
  el.innerHTML = '';
  const map = L.map(el, { worldCopyJump: true, zoomControl: true, attributionControl: true, minZoom: 2 }).setView([31.7, 35.99], 4);
  // OpenStreetMap tiles, darkened with CSS to match the app.
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 12,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  const layers = { points: L.layerGroup().addTo(map), labels: L.layerGroup().addTo(map), paths: L.layerGroup().addTo(map), html: L.layerGroup().addTo(map) };
  const zoomFor = alt => Math.max(2, Math.min(9, Math.round(8.5 - 2.2 * (alt ?? 2))));
  const api = {
    flat: true,
    pointsData(arr = []) { layers.points.clearLayers(); for (const p of arr) if (p?.lat != null) L.circleMarker([p.lat, p.lon], { radius: 4, color: '#fff', weight: 1, fillColor: '#fff', fillOpacity: 1 }).addTo(layers.points); return api; },
    labelsData(arr = []) { layers.labels.clearLayers(); for (const p of arr) if (p?.lat != null && p.iata) L.marker([p.lat, p.lon], { interactive: false, icon: L.divIcon({ className: 'map-label', html: p.iata, iconSize: null, iconAnchor: [-6, 8] }) }).addTo(layers.labels); return api; },
    pathsData(arr = []) {
      layers.paths.clearLayers();
      for (const p of arr) {
        // Unwrap longitudes so a route over the date line draws as one line.
        const pts = []; let prev = null;
        for (const q of p.pts || []) { let lng = q[1]; if (prev != null) { while (lng - prev > 180) lng -= 360; while (lng - prev < -180) lng += 360; } pts.push([q[0], lng]); prev = lng; }
        L.polyline(pts, { color: p.color || '#ff6a3d', weight: Math.max(2, (p.w || 0.4) * 6), dashArray: p.dash ? '6 6' : null, opacity: 0.9 }).addTo(layers.paths);
      }
      return api;
    },
    htmlElementsData(arr = []) {
      layers.html.clearLayers();
      for (const d of arr) {
        if (d?.lat == null) continue;
        const html = `<div class="plane${d.other ? ' other' : ''}" title="${(d.label || '').replace(/"/g, '')}"><div style="transform:rotate(${d.heading || 0}deg)">${planeSvg}</div></div>`;
        const m = L.marker([d.lat, d.lon], { icon: L.divIcon({ className: 'map-plane', html, iconSize: [26, 26], iconAnchor: [13, 13] }) }).addTo(layers.html);
        if (d.onclick) m.on('click', d.onclick);
      }
      return api;
    },
    pointOfView(v, ms) {
      // With a route on the map, show all of it; otherwise go to the spot asked for.
      const lines = layers.paths.getLayers();
      if (lines.length && (v?.altitude ?? 2) >= 0.9) { map.flyToBounds(L.featureGroup(lines).getBounds(), { padding: [30, 30], duration: ms ? ms / 1000 : 0, maxZoom: 7 }); return api; }
      if (v?.lat != null) map.flyTo([v.lat, v.lng], zoomFor(v.altitude), { duration: ms ? ms / 1000 : 0 });
      return api;
    },
    controls() { return {}; },
    width() { map.invalidateSize(); return api; },
    height() { map.invalidateSize(); return api; }
  };
  new ResizeObserver(() => map.invalidateSize()).observe(el);
  return api;
}
