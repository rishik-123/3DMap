// Interior API router. Plain Node http; no framework.
//
//   GET    /api/health
//   GET    /api/interiors[?building=<osmId>]        metadata list
//   GET    /api/interiors/:id
//   GET    /api/interiors/:id/files/:name           asset download (HTTP Range supported for video)
//   POST   /api/uploads?kind=model|video&name=...   raw body (admin auth required)
//   POST   /api/interiors                           JSON import of validated uploads (admin auth required)
//   PATCH  /api/interiors/:id                       JSON { rooms?, floorLabel? } (admin auth required)
//   DELETE /api/interiors/:id                       (admin auth required)

import { createHash, timingSafeEqual } from 'node:crypto';
import { statSync } from 'node:fs';
import { extname } from 'node:path';
import { usdzSupport } from './lib/convert.mjs';
import { MIME, cleanName, cleanRooms, fail, getClientIp, readJson, send } from './lib/http.mjs';
import { SAFE_FILENAME_RE, UUID_RE } from './lib/store.mjs';
import { handleUpload } from './upload.mjs';
import { handleImport } from './importer.mjs';

function digestToken(value) {
  return createHash('sha256').update(String(value ?? ''), 'utf8').digest();
}

function extractAdminToken(req) {
  const auth = req.headers.authorization;
  if (typeof auth === 'string') {
    const m = /^Bearer\s+(.+)$/i.exec(auth.trim());
    if (m && m[1]) return m[1].trim();
  }
  const headerToken = req.headers['x-admin-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }
  return '';
}

function requireAdminAuth(req, res) {
  const configured = (process.env.ADMIN_API_TOKEN || '').trim();
  if (!configured) {
    fail(res, 403, 'Administrator operations are disabled on this server (ADMIN_API_TOKEN is not configured).');
    return false;
  }
  const provided = extractAdminToken(req);
  if (!provided) {
    res.setHeader('www-authenticate', 'Bearer realm="Saifee Park Admin"');
    fail(res, 401, 'Administrator authentication is required.');
    return false;
  }
  if (!timingSafeEqual(digestToken(provided), digestToken(configured))) {
    fail(res, 403, 'Invalid administrator credentials.');
    return false;
  }
  return true;
}

function checkRateLimit(bucketMap, clientKey, maxRequests, windowMs) {
  const now = Date.now();
  if (bucketMap.size > 500) {
    for (const [key, entry] of bucketMap.entries()) {
      if (now - entry.startedAt >= windowMs) bucketMap.delete(key);
    }
  }
  const current = bucketMap.get(clientKey);
  if (current && now - current.startedAt < windowMs) {
    if (current.count >= maxRequests) return false;
    current.count += 1;
    return true;
  }
  bucketMap.set(clientKey, { startedAt: now, count: 1 });
  return true;
}

function serveFile(store, req, res, id, name) {
  const p = store.assetPath(id, name);
  if (!p) return fail(res, 404, 'File not found.');
  const size = statSync(p).size;
  const type = MIME[extname(name).toLowerCase()] ?? 'application/octet-stream';
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (range && (range[1] || range[2])) {
    const start = range[1] ? parseInt(range[1], 10) : size - parseInt(range[2], 10);
    const end = range[1] && range[2] ? parseInt(range[2], 10) : size - 1;
    if (start >= size || start < 0 || end >= size || start > end) {
      res.writeHead(416, { 'content-range': `bytes */${size}`, 'x-content-type-options': 'nosniff' });
      return res.end();
    }
    res.writeHead(206, {
      'content-type': type,
      'accept-ranges': 'bytes',
      'content-range': `bytes ${start}-${end}/${size}`,
      'content-length': end - start + 1,
      'cache-control': 'no-cache',
      'x-content-type-options': 'nosniff',
    });
    return store.readStream(p, { start, end }).pipe(res);
  }
  res.writeHead(200, {
    'content-type': type,
    'accept-ranges': 'bytes',
    'content-length': size,
    'cache-control': 'no-cache',
    'x-content-type-options': 'nosniff',
  });
  return store.readStream(p).pipe(res);
}

async function patchInterior(store, req, res, id) {
  if (!UUID_RE.test(id)) return fail(res, 400, 'Invalid interior ID.');
  const rec = store.get(id);
  if (!rec) return fail(res, 404, 'Interior not found.');
  const body = await readJson(req);
  if (Array.isArray(body.rooms)) rec.rooms = cleanRooms(body.rooms);
  if (typeof body.floorLabel === 'string') rec.floorLabel = cleanName(body.floorLabel, 40) || rec.floorLabel;
  store.put(rec);
  return send(res, 200, rec);
}

/** Returns an async handler: resolves true when the request was an /api request and has been answered. */
export function createApi(store) {
  const routeRequests = new Map();
  const uploadRequests = new Map();

  return async function api(req, res, url) {
    if (!url.pathname.startsWith('/api/')) return false;
    try {
      const parts = url.pathname.split('/').filter(Boolean);
      const m = req.method;
      const [, resource, id, sub, file] = parts;

      if (resource === 'navigation' && id === 'route' && m === 'POST') {
        const client = getClientIp(req);
        if (!checkRateLimit(routeRequests, client, 30, 60_000)) {
          res.setHeader('retry-after', '60');
          fail(res, 429, 'Too many route requests. Wait a minute and try again.');
          return true;
        }
        const key = process.env.GRAPHHOPPER_API_KEY;
        if (!key) { fail(res, 503, 'External walking routes are not configured on this server.'); return true; }
        const body = await readJson(req);
        const validPoint = (p) => p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && Math.abs(p.latitude) <= 85 && Math.abs(p.longitude) <= 180;
        if (!validPoint(body.start) || !validPoint(body.destination)) { fail(res, 400, 'A valid start and destination are required.'); return true; }
        const endpoint = new URL('https://graphhopper.com/api/1/route');
        endpoint.searchParams.set('profile', 'foot');
        endpoint.searchParams.set('points_encoded', 'false');
        endpoint.searchParams.set('instructions', 'true');
        endpoint.searchParams.set('locale', 'en');
        endpoint.searchParams.set('key', key);
        endpoint.searchParams.append('point', `${body.start.latitude},${body.start.longitude}`);
        endpoint.searchParams.append('point', `${body.destination.latitude},${body.destination.longitude}`);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        let upstream;
        try { upstream = await fetch(endpoint, { signal: controller.signal }); }
        finally { clearTimeout(timeout); }
        if (!upstream.ok) { fail(res, upstream.status === 400 ? 422 : 502, 'The walking route provider could not calculate a route.'); return true; }
        const payload = await upstream.json();
        const path = payload.paths?.[0];
        const coordinates = path?.points?.coordinates;
        if (!Array.isArray(coordinates) || coordinates.length < 2 || !Number.isFinite(path.distance) || path.distance < 0) { fail(res, 502, 'The walking route provider returned no usable route.'); return true; }
        const points = coordinates.map((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) ? [p[0], p[1]] : null);
        if (points.some((p) => !p)) { fail(res, 502, 'The walking route provider returned invalid route geometry.'); return true; }
        const steps = (path.instructions ?? []).map((step) => ({
          instruction: typeof step.text === 'string' ? step.text : 'Continue',
          streetName: typeof step.street_name === 'string' ? step.street_name : '',
          distanceMeters: Number.isFinite(step.distance) && step.distance >= 0 ? step.distance : 0,
        }));
        send(res, 200, { points, totalDistanceMeters: path.distance, steps });
        return true;
      } else if (resource === 'health' && m === 'GET') {
        send(res, 200, { ok: true, version: 1, usdz: usdzSupport(), interiors: store.list().length });
      } else if (resource === 'uploads' && m === 'POST') {
        if (!requireAdminAuth(req, res)) return true;
        const client = getClientIp(req);
        if (!checkRateLimit(uploadRequests, client, 20, 10 * 60_000)) {
          res.setHeader('retry-after', '60');
          fail(res, 429, 'Too many upload requests. Please wait before uploading again.');
          return true;
        }
        await handleUpload(store, req, res, url);
      } else if (resource === 'interiors' && !id && m === 'GET') {
        const b = url.searchParams.get('building');
        send(res, 200, { interiors: b ? store.forBuilding(b) : store.list() });
      } else if (resource === 'interiors' && !id && m === 'POST') {
        if (!requireAdminAuth(req, res)) return true;
        await handleImport(store, req, res);
      } else if (resource === 'interiors' && id && !sub && m === 'GET') {
        if (!UUID_RE.test(id)) return fail(res, 400, 'Invalid interior ID.');
        const rec = store.get(id);
        if (rec) send(res, 200, rec); else fail(res, 404, 'Interior not found.');
      } else if (resource === 'interiors' && id && !sub && m === 'PATCH') {
        if (!requireAdminAuth(req, res)) return true;
        await patchInterior(store, req, res, id);
      } else if (resource === 'interiors' && id && !sub && m === 'DELETE') {
        if (!requireAdminAuth(req, res)) return true;
        if (!UUID_RE.test(id)) return fail(res, 400, 'Invalid interior ID.');
        if (store.remove(id)) send(res, 200, { ok: true }); else fail(res, 404, 'Interior not found.');
      } else if (resource === 'interiors' && id && sub === 'files' && file && m === 'GET') {
        serveFile(store, req, res, id, file);
      } else {
        fail(res, 404, 'Unknown API route.');
      }
    } catch (e) {
      const status = Number.isInteger(e?.status) ? e.status : 500;
      if (status >= 500) {
        console.error(`[api-error] ${req.method} ${url.pathname} -> ${status}: ${e?.message || 'Unexpected error'}`);
      }
      if (!res.headersSent) {
        fail(res, status, status >= 500 ? 'Server error.' : (e.message || 'Request failed.'));
      }
    }
    return true;
  };
}
