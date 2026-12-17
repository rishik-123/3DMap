// Tiny test harness (no dependencies).
import { randomUUID } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from '../server/index.mjs';

const results = [];
let activeTestAdminToken = '';

export const record = (suite, name, ok, detail = '') => {
  results.push({ suite, name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${suite}] ${name}${detail ? '  - ' + detail : ''}`);
};
export const summary = () => ({ total: results.length, failed: results.filter((r) => !r.ok).length, results });

export async function withServer(fn, opts = {}) {
  const dataDir = opts.dataDir ?? mkdtempSync(join(tmpdir(), 'saifee-interiors-'));
  const prevToken = process.env.ADMIN_API_TOKEN;
  const adminToken = opts.adminToken !== undefined ? opts.adminToken : randomUUID();
  process.env.ADMIN_API_TOKEN = adminToken;
  activeTestAdminToken = adminToken;

  const srv = await startServer({ port: 0, host: '127.0.0.1', dataDir, dist: opts.dist });
  const base = `http://127.0.0.1:${srv.port}`;
  try {
    return await fn({ base, dataDir, store: srv.store, adminToken });
  } finally {
    await new Promise((r) => srv.server.close(r));
    activeTestAdminToken = prevToken ?? '';
    if (prevToken === undefined) delete process.env.ADMIN_API_TOKEN;
    else process.env.ADMIN_API_TOKEN = prevToken;
  }
}

export async function upload(base, kind, name, body, token = activeTestAdminToken) {
  const headers = { 'content-type': 'application/octet-stream' };
  if (token) headers.authorization = `Bearer ${token}`;
  const r = await fetch(`${base}/api/uploads?kind=${kind}&name=${encodeURIComponent(name)}`, { method: 'POST', body, headers });
  return { status: r.status, json: await r.json() };
}

export async function importInterior(base, payload, token = activeTestAdminToken) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  const r = await fetch(`${base}/api/interiors`, { method: 'POST', body: JSON.stringify(payload), headers });
  return { status: r.status, json: await r.json() };
}
