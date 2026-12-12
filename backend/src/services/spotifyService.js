// Metadata of a Spotify link (title, cover and the main colour of the cover) so the board can show a soft,
// Notion-style card tinted with the colours of the album instead of a black box. Uses Spotify's public oEmbed
// endpoint (no key needed). Everything is cached in memory; if Spotify cannot be reached the card simply falls back.
const jpeg = require('jpeg-js');
const HttpError = require('../utils/httpError');

const SPOTIFY = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist)\/([A-Za-z0-9]+)/;
const CDN = /^https:\/\/[a-z0-9.-]+\.(?:scdn\.co|spotifycdn\.com)\//; // only Spotify's image servers are ever fetched
const cache = new Map(); // canonical link -> { at, ttl, data }
const DAY = 24 * 60 * 60 * 1000;

// ---- the main colour of a picture ----
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hslToHex(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return '#' + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

// RGBA pixels -> a pleasant accent colour: the strongest hue of the picture, neither too dark nor too pale.
function pickAccent(data, width, height) {
  const buckets = Array.from({ length: 12 }, () => ({ w: 0, h: 0, s: 0, l: 0, x: 0, y: 0 })); // x, y: hue as a vector (hues wrap around)
  let grey = { w: 0, l: 0 };
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 4000)));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      if (l < 0.1 || l > 0.93) continue;
      if (s < 0.12) { grey.w += 1; grey.l += l; continue; }
      const w = s * (1 - Math.abs(2 * l - 1) * 0.6) + 0.02;
      const b = buckets[Math.min(11, Math.floor(h / 30))];
      b.w += w; b.s += s * w; b.l += l * w; b.x += Math.cos((h * Math.PI) / 180) * w; b.y += Math.sin((h * Math.PI) / 180) * w;
    }
  }
  const best = buckets.reduce((a, b) => (b.w > a.w ? b : a));
  if (best.w < 0.5) { // a black-and-white cover
    if (!grey.w) return null;
    return hslToHex(0, 0, Math.min(0.5, Math.max(0.3, grey.l / grey.w)));
  }
  const hue = ((Math.atan2(best.y, best.x) * 180) / Math.PI + 360) % 360;
  const s = Math.min(0.8, Math.max(0.35, best.s / best.w));
  const l = Math.min(0.52, Math.max(0.36, best.l / best.w));
  return hslToHex(hue, s, l);
}

async function dominantColor(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 3_000_000) return null;
  const img = jpeg.decode(buf, { useTArray: true, maxMemoryUsageInMB: 96 });
  return pickAccent(img.data, img.width, img.height);
}

// ---- the metadata of one link ----
async function getMeta(link) {
  const m = typeof link === 'string' ? link.trim().match(SPOTIFY) : null;
  if (!m) throw new HttpError(400, 'This is not a Spotify track, album or playlist link');
  const canonical = `https://open.spotify.com/${m[1]}/${m[2]}`;
  const hit = cache.get(canonical);
  if (hit && Date.now() - hit.at < hit.ttl) return hit.data;

  let data = { type: m[1], title: null, thumbnailUrl: null, accent: null };
  let ttl = DAY;
  try {
    const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(canonical)}`, { signal: AbortSignal.timeout(5000), headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`oEmbed answered ${res.status}`);
    const j = await res.json();
    const thumb = typeof j.thumbnail_url === 'string' && CDN.test(j.thumbnail_url) ? j.thumbnail_url : null;
    let accent = null;
    if (thumb) { try { accent = await dominantColor(thumb); } catch { /* not a jpeg, or Spotify is slow: no accent, the card falls back */ } }
    data = { type: m[1], title: typeof j.title === 'string' ? j.title.slice(0, 200) : null, thumbnailUrl: thumb, accent };
  } catch (e) {
    ttl = 10 * 60 * 1000; // try again in 10 minutes
  }
  if (cache.size > 500) cache.delete(cache.keys().next().value);
  cache.set(canonical, { at: Date.now(), ttl, data });
  return data;
}

module.exports = { getMeta, pickAccent };
