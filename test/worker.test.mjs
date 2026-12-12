import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/index.js';

function createMockEnv() {
  const files = new Set([
    '/',
    '/index.html',
    '/static/app.js',
    '/plaza/',
    '/plaza/index.html',
  ]);
  return {
    ASSETS: {
      async fetch(input) {
        const url = new URL(typeof input === 'string' ? input : input.url);
        if (files.has(url.pathname)) {
          return new Response(`ASSET:${url.pathname}`, { status: 200 });
        }
        return new Response('Not Found', { status: 404 });
      },
    },
  };
}

async function req(path, init = {}) {
  const request = new Request(`https://relayhub-uidemo.workers.dev${path}`, init);
  return worker.fetch(request, createMockEnv());
}

test('GET /api/dashboard returns complete dashboard payload', async () => {
  const res = await req('/api/dashboard?days=14&top=10');
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.data.days.length, 14);
  assert.ok(body.data.series.length >= 4);
  assert.ok(body.data.top_models.length > 0);
  assert.ok(body.data.top_sites.length > 0);
  assert.ok(body.data.profile && Array.isArray(body.data.profile.events));
});

test('GET /api/sites & GET /api/avatar/:id work properly', async () => {
  const res = await req('/api/sites');
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.data.length, 6);

  const avatarRes = await req('/api/avatar/1');
  assert.equal(avatarRes.status, 200);
  assert.match(avatarRes.headers.get('content-type') || '', /image\/svg\+xml/);
  const svg = await avatarRes.text();
  assert.match(svg, /<svg/);
});

test('Plaza pricing & performance metrics endpoints match upstream shapes', async () => {
  const pricingRes = await req('/api/plaza/pricing');
  assert.equal(pricingRes.status, 200);
  const pricing = await pricingRes.json();
  assert.equal(pricing.success, true);
  assert.ok(pricing.data.length >= 10);
  assert.ok(pricing.vendors.length >= 5);
  assert.ok(Object.keys(pricing.group_ratio).length >= 4);

  const summaryRes = await req('/api/perf-metrics/summary?hours=24&recent_model=gpt-4.1');
  assert.equal(summaryRes.status, 200);
  const summary = await summaryRes.json();
  assert.equal(summary.success, true);
  assert.ok(summary.data.models.length >= 10);
  assert.ok(summary.data.recent_success_series['gpt-4.1']);

  const detailRes = await req('/api/perf-metrics?model=gpt-4.1&hours=24');
  assert.equal(detailRes.status, 200);
  const detail = await detailRes.json();
  assert.equal(detail.success, true);
  assert.equal(detail.data.model_name, 'gpt-4.1');
  assert.ok(detail.data.series.length === 24);
  assert.ok(detail.data.groups.length >= 1);
});

test('Logs, analysis, settings, rules, meta, and sync-runs return valid payloads', async () => {
  const endpoints = [
    '/api/analysis',
    '/api/logs?page=1&size=20',
    '/api/logs/models',
    '/api/settings',
    '/api/rules',
    '/api/meta',
    '/api/sync-runs?limit=30',
    '/api/proxy/nodes',
    '/api/notifications/bindings',
    '/api/export',
    '/api/models?q=gpt',
    '/api/telemetry/status',
  ];

  for (const ep of endpoints) {
    const res = await req(ep);
    assert.equal(res.status, 200, `Expected 200 for ${ep}`);
    const body = await res.json();
    assert.equal(body.ok, true, `Expected ok=true for ${ep}`);
  }

  const cfRes = await req('/api/tools/cfsolve');
  assert.equal(cfRes.status, 200);
  const cf = await cfRes.json();
  assert.equal(cf.installed, true);
});

test('Interactive write endpoints return stateless demo responses', async () => {
  const syncAll = await req('/api/sites/sync-all', { method: 'POST' });
  assert.equal(syncAll.status, 200);
  assert.equal((await syncAll.json()).ok, true);

  const checkin = await req('/api/sites/2/checkin', { method: 'POST' });
  assert.equal(checkin.status, 200);
  assert.equal((await checkin.json()).data.success, true);

  const updateSite = await req('/api/sites/1', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ remark: '新备注' }),
  });
  assert.equal(updateSite.status, 200);
  assert.equal((await updateSite.json()).data.remark, '新备注');
});

test('Static assets & Plaza routing / SPA fallbacks work', async () => {
  const redirectRes = await req('/plaza');
  assert.equal(redirectRes.status, 302);
  assert.match(redirectRes.headers.get('location') || '', /\/plaza\/$/);

  const plazaFallback = await req('/plaza/models');
  assert.equal(plazaFallback.status, 200);
  assert.equal(await plazaFallback.text(), 'ASSET:/plaza/index.html');

  const rootFallback = await req('/dashboard');
  assert.equal(rootFallback.status, 200);
  assert.equal(await rootFallback.text(), 'ASSET:/index.html');

  const missingStatic = await req('/static/missing.js');
  assert.equal(missingStatic.status, 404);
});

test('Update check and telemetry mutation endpoints work in demo mode', async () => {
  const upd = await req('/api/update/latest');
  assert.equal(upd.status, 200);
  const updBody = await upd.json();
  assert.equal(updBody.tag_name, 'v1.1.0');

  const tog = await req('/api/telemetry/toggle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled: false }),
  });
  assert.equal(tog.status, 200);
  assert.equal((await tog.json()).data.enabled, false);
});
