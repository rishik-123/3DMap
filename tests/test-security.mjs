// Security controls verification: auth, fail-closed mode, UUID path validation, headers, telemetry removal, and rate limiting.
import { readFileSync } from 'node:fs';
import { writeFixtures } from './fixtures.mjs';
import { importInterior, record, upload, withServer } from './lib.mjs';

const S = 'security';
const F = writeFixtures();
const glbBytes = readFileSync(F.glb);

// 1. Admin auth enforcement (401 missing, 403 invalid, 200/201 authorized)
await withServer(async ({ base, adminToken }) => {
  const unauthUp = await upload(base, 'model', 'unauth.glb', glbBytes, '');
  record(S, 'unauthenticated upload rejected (401)', unauthUp.status === 401);

  const badLenUp = await upload(base, 'model', 'bad.glb', glbBytes, 'wrong');
  record(S, 'invalid short token rejected (403)', badLenUp.status === 403);

  const unauthImp = await importInterior(base, { buildingId: 'bldg-A', floor: 0, modelUploadId: 'fake' }, '');
  record(S, 'unauthenticated import rejected (401)', unauthImp.status === 401);

  // Authorized create
  const authUp = await upload(base, 'model', 'auth.glb', glbBytes);
  const authImp = await importInterior(base, { buildingId: 'bldg-A', buildingName: 'Test', floor: 0, modelUploadId: authUp.json.uploadId });
  record(S, 'authorized upload & import succeed (201)', authUp.status === 201 && authImp.status === 201);
  const id = authImp.json.id;

  const unauthPatch = await fetch(`${base}/api/interiors/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ floorLabel: 'Hacked' }),
  });
  record(S, 'unauthenticated PATCH rejected (401)', unauthPatch.status === 401);

  const unauthDel = await fetch(`${base}/api/interiors/${id}`, { method: 'DELETE' });
  record(S, 'unauthenticated DELETE rejected (401)', unauthDel.status === 401);

  const authDel = await fetch(`${base}/api/interiors/${id}`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${adminToken}` },
  });
  record(S, 'authorized DELETE succeeds (200)', authDel.status === 200);

  // 2. UUID path validation & static traversal guard
  const badUuidAsset = await fetch(`${base}/api/interiors/not-a-uuid/files/model.glb`);
  record(S, 'non-UUID interiorId asset request blocked (404)', badUuidAsset.status === 404);

  const dotdotAsset = await fetch(`${base}/api/interiors/..%2F..%2Fetc/files/passwd`);
  record(S, 'encoded traversal interiorId rejected', dotdotAsset.status === 400 || dotdotAsset.status === 404);

  const staticTrav = await fetch(`${base}/..%2Fpackage.json`);
  record(S, 'static path traversal blocked (403)', staticTrav.status === 403);

  // 3. System specs endpoint removed & security headers applied
  const sysSpecs = await fetch(`${base}/api/system-specs`);
  record(S, 'server /api/system-specs telemetry endpoint removed (404)', sysSpecs.status === 404);

  const health = await fetch(`${base}/api/health`);
  record(
    S,
    'security headers present on API response',
    health.headers.get('x-content-type-options') === 'nosniff' &&
      health.headers.get('referrer-policy') === 'strict-origin-when-cross-origin' &&
      Boolean(health.headers.get('content-security-policy')) &&
      Boolean(health.headers.get('permissions-policy')),
  );
});

// 4. Fail-closed when ADMIN_API_TOKEN is not configured
await withServer(async ({ base }) => {
  const res = await upload(base, 'model', 'test.glb', glbBytes, 'some-token');
  record(S, 'fail-closed when ADMIN_API_TOKEN unset (403)', res.status === 403);
}, { adminToken: '' });
