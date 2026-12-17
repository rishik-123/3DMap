// Small HTTP helpers shared by the API modules.

export const MAX_MODEL = Number(process.env.MAX_MODEL_BYTES) || 150 * 1024 * 1024;
export const MAX_VIDEO = Number(process.env.MAX_VIDEO_BYTES) || 500 * 1024 * 1024;
export const MIME = { '.glb': 'model/gltf-binary', '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.json': 'application/json' };

export const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://server.arcgisonline.com https://*.tile.openstreetmap.org",
  "connect-src 'self' blob: data: https://server.arcgisonline.com https://overpass-api.de https://overpass.private.coffee https://overpass.kumi.systems",
  "worker-src 'self' blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "frame-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');

export function applySecurityHeaders(req, res) {
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
  res.setHeader('permissions-policy', 'camera=(self), geolocation=(self), microphone=()');
  res.setHeader('content-security-policy', CSP_HEADER);
  if (req?.headers?.['x-forwarded-proto'] === 'https' || req?.socket?.encrypted) {
    res.setHeader('strict-transport-security', 'max-age=31536000; includeSubDomains');
  }
}

export function getClientIp(req) {
  const trustProxy = process.env.TRUST_PROXY === 'true' || process.env.TRUST_PROXY === '1';
  if (trustProxy) {
    const cfIp = req.headers['cf-connecting-ip'];
    if (typeof cfIp === 'string' && cfIp.trim()) return cfIp.trim();
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  }
  return req.socket?.remoteAddress ?? 'unknown';
}

export function send(res, status, body) {
  const data = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(data);
}

export function fail(res, status, message, extra = {}) {
  send(res, status, { error: message, ...extra });
}

export async function readJson(req, limit = 1_000_000) {
  const chunks = [];
  let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw Object.assign(new Error('Request body too large.'), { status: 413 });
    chunks.push(c);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    throw Object.assign(new Error('Request body is not valid JSON.'), { status: 400 });
  }
}

export const cleanName = (s, max = 80) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);

/** Normalises user-entered rooms (name, optional 3D marker position, optional video timestamp). */
export function cleanRooms(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 60).map((r, i) => ({
    id: cleanName(r?.id || `room-${i + 1}`, 40),
    name: cleanName(r?.name || `Room ${i + 1}`, 60),
    position: Array.isArray(r?.position) && r.position.length === 3 && r.position.every(Number.isFinite) ? r.position : null,
    videoStartSec: Number.isFinite(r?.videoStartSec) && r.videoStartSec >= 0 ? r.videoStartSec : null,
  }));
}
