// Public IRIS modules are loaded only when the corresponding channel is opened.
// Numbers are in degrees, km and UTC milliseconds unless specified otherwise.
const iris = name => import('https://alexanderr1991.github.io/IRIS/js/' + name + '.js');
const index = 'https://raw.githubusercontent.com/AlexanderR1991/IRIS/weltnews/news.json';
const deg = Math.PI / 180, minute = 60_000, hour = 60 * minute, day = 24 * hour;
const within = (value, a, b) => Number.isFinite(value) && value >= a && value <= b;
const valid = p => within(p?.lat, -90, 90) && within(p?.lon, -180, 180);
const fresh = (at, now, maxAge) => Number.isSafeInteger(at) && within(at, now - maxAge, now + 5 * minute);

function distance(a, b) {
  const h = Math.sin((b.lat-a.lat)*deg/2)**2 +
    Math.cos(a.lat*deg)*Math.cos(b.lat*deg)*Math.sin((b.lon-a.lon)*deg/2)**2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}

// Dynamic imports cannot themselves be aborted. Stop waiting on timeout, and
// check the signal again before any data request after a late import.
async function bounded(signal, timeout, work) {
  signal?.throwIfAborted();
  const controller = new AbortController();
  const relay = () => controller.abort(signal.reason);
  const timer = setTimeout(() => controller.abort(new DOMException('IRIS timeout', 'TimeoutError')), timeout);
  signal?.addEventListener('abort', relay, {once:true});
  const stop = controller.signal;
  try {
    const cancelled = new Promise((_, reject) => {
      stop.addEventListener('abort', () => reject(stop.reason), {once:true});
    });
    return await Promise.race([work(stop), cancelled]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', relay);
  }
}

async function json(url, signal) {
  signal.throwIfAborted();
  const response = await fetch(url, {signal, credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store'});
  if (!response.ok) throw Error('HTTP ' + response.status);
  return response.json();
}

// A headline is a lead. Require both a Giza-specific anchor and a research
// subject. Neither the country nor a publisher's location establishes a find.
const normalize = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const giza = /\b(?:gi[zs](?:ah?|eh)|cheops(?:pyramide)?|khufu|chephren|khafr[ae]|menkaure|mykerinos|grand egyptian museum|gro(?:ss|ß)es agyptisches museum)\b|الجيزة|خوفو|خفرع|منقرع|المتحف المصري الكبير/u;
const topic = /\b(?:archaeolog|archaolog|archeolog|egyptolog|agyptolog|excavat|ausgrab|museum|conservat|konservier|restaur|restor|discover|entdeck|artifact|artefa[kc]t|tomb|grabkammer|burial|sarcophag|sarkophag|inschrift|inscription|hieroglyph|antiquit|architectur|architektur|ausstell|exhibit|vermess|erforsch|scan|muon|myon|radar|lidar|photogrammetr|geoarch|tomograph|sphinx|chamber|funde?\b|kammer|corridor|hohlraum|erosion|preserv|denkmalschutz)|اثار|حفريات|اكتشاف|متحف|ترميم|مقبرة/u;
function relevant(item, target) {
  const title = normalize(item.title);
  if (/\bpyramid (?:scheme|scam)|\bschneeballsystem|\bpyramidensystem/.test(title)) return false;
  const place = item.scope === 'place' && valid(item) && typeof item.place === 'string' &&
    giza.test(normalize(item.place)) && distance(item,target) <= 25;
  return (giza.test(title) || place) && topic.test(title);
}
function publicLink(value) {
  if (typeof value !== 'string' || value.length > 4096 || /[\u0000-\u001f]/.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !url.hostname.includes('.') || /(?:\.localhost|\.local|\.internal|\.\d+)\.?$/i.test(url.hostname)) return null;
    return url.href;
  } catch { return null; }
}

function solar(target, point, at) {
  const phi = target.lat * deg, delta = point.lat * deg, dl = (point.lon-target.lon) * deg;
  // Resolve the unit vector towards the subsolar point on local east, north, up.
  const east = Math.cos(delta)*Math.sin(dl);
  const north = Math.cos(phi)*Math.sin(delta) - Math.sin(phi)*Math.cos(delta)*Math.cos(dl);
  const up = Math.sin(phi)*Math.sin(delta) + Math.cos(phi)*Math.cos(delta)*Math.cos(dl);
  const horizontal = Math.hypot(east, north);
  return {at, elevation:Math.atan2(up, horizontal)/deg,
    azimuth:(Math.atan2(east, north)/deg + 360) % 360,
    shadow:up > 1e-12 ? horizontal / up : null};
}

// Injectable boundaries let the contract tests run entirely offline.
export function createChannels({load=iris, read=json, now=Date.now, timeout=12_000}={}) {
  const run = (name, action) => (target, signal) => bounded(signal, timeout, async stop => {
    if (!valid(target)) throw Error('Invalid target');
    const api = await load(name);
    stop.throwIfAborted();
    return action(api, target, stop);
  });

  const weather = run('weather', async (api, target, signal) => {
    const id = api.weatherPlaces.findIndex(p => p.id === 'weather-giza');
    const place = api.weatherPlaces[id];
    if (!valid(place)) throw Error('Missing IRIS weather point');
    // Request just one cell. IRIS's parser uses the index in its full catalogue.
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.search = new URLSearchParams({latitude:place.lat, longitude:place.lon, timeformat:'unixtime',
      current:'temperature_2m,wind_speed_10m,precipitation,relative_humidity_2m'});
    const record = await read(url.href, signal);
    const clock = now();
    if (record?.location_id != null && record.location_id !== 0) throw Error('Unexpected weather id');
    const [point] = api.parseWeather([{...record, location_id:id}], clock).points;
    const {current:c, current_units:u, latitude:gridLat, longitude:gridLon} = record;
    if (point?.id !== place.id || !fresh(point.time,clock,45*minute) ||
        !valid({lat:gridLat,lon:gridLon}) || Math.abs(gridLat-place.lat)>.5 || Math.abs(gridLon-place.lon)>.5 ||
        u?.temperature_2m !== '°C' || !within(c?.temperature_2m,-100,70)) throw Error('Invalid weather');
    const rain = u.precipitation === 'mm' && within(c.precipitation,0,1000) &&
      u.interval === 'seconds' && within(c.interval,60,3600) && c.interval % 60 === 0;
    return {at:point.time, lat:place.lat, lon:place.lon, km:distance(target,place),
      gridLat, gridLon, gridKm:distance(target,{lat:gridLat,lon:gridLon}), temp:c.temperature_2m,
      wind:u.wind_speed_10m === 'km/h' && within(c.wind_speed_10m,0,500) ? c.wind_speed_10m : null,
      precip:rain ? c.precipitation : null, minutes:rain ? c.interval/60 : null,
      humidity:u.relative_humidity_2m === '%' && within(c.relative_humidity_2m,0,100) ? c.relative_humidity_2m : null};
  });

  const quakes = run('feeds', async (api, target, signal) => {
    const {updated:at,points} = await api.fetchQuakes({signal});
    if (!fresh(at,now(),hour) || !Array.isArray(points)) throw Error('Invalid quake feed');
    const radius = 300, items = [];
    for (const p of points) {
      if (!valid(p) || !within(p.mag,2.5,10) || !Number.isFinite(p.depth) ||
          !Number.isSafeInteger(p.time) || !within(p.time,at-day,at) ||
          !/^https:\/\/earthquake\.usgs\.gov\/earthquakes\/eventpage\/[\w-]{1,64}$/.test(p.url)) continue;
      const km = distance(target,p);
      if (km <= radius) items.push({time:p.time, km, mag:p.mag, depth:p.depth, url:p.url});
    }
    return {at,radius,items:items.sort((a,b) => a.km-b.km)};
  });

  const news = run('news', async (api, target, signal) => {
    if (api.indexURL !== index) throw Error('Unexpected IRIS news URL');
    const raw = await read(api.indexURL,signal), clock = now();
    const snapshot = api.sanitize(raw,clock);
    const at = Date.parse(snapshot.generatedAt);
    if (!fresh(at,clock,day)) throw Error('Stale news index');
    const seen = new Set(), items = [];
    for (const p of snapshot.items) {
      const url = publicLink(p.url), time = Date.parse(p.date), source = snapshot.feeds.get(p.source)?.name;
      if (!url || seen.has(url) || !source || !fresh(time,clock,31*day) ||
          typeof p.title !== 'string' || !relevant(p,target)) continue;
      seen.add(url);
      items.push({time,title:p.title.trim(),url,source});
    }
    return {at,items:items.sort((a,b) => b.time-a.time)};
  });

  const sun = (target, at=now()) => bounded(undefined,timeout,async () => {
    if (!valid(target) || !Number.isSafeInteger(at)) throw Error('Invalid place or time');
    const point = (await load('space')).sunPosition(at);
    if (!valid(point)) throw Error('Invalid subsolar point');
    return solar(target,point,at);
  });
  return {weather,quakes,news,sun};
}

export const {weather,quakes,news,sun} = createChannels();
