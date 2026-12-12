import {
  buildAnalysis,
  buildCfsolveStatus,
  buildDashboard,
  buildExportData,
  buildLogModels,
  buildLogs,
  buildMeta,
  buildModelPlaza,
  buildNotifyBindings,
  buildPerfDetail,
  buildPerfSummary,
  buildPlazaPricing,
  buildProxyNodes,
  buildRules,
  buildSettings,
  buildSiteViews,
  buildSyncRuns,
  buildTelemetryStatus,
  buildUpdateLatest,
  renderSiteAvatarSvg,
} from './mock-data.js';

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function ok(data, status = 200) {
  return jsonResponse({ ok: true, data }, status);
}

function fail(message, status = 400) {
  return jsonResponse({ ok: false, error: message }, status);
}

async function readJsonBody(request) {
  try {
    const text = await request.text();
    if (!text.trim()) return {};
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function handleApi(request, url) {
  const { pathname, searchParams } = url;
  const method = request.method.toUpperCase();

  // Health & Meta
  if (method === 'GET' && pathname === '/api/health') {
    return ok({ status: 'ok', mode: 'ui-demo', time: new Date().toISOString() });
  }
  if (method === 'GET' && pathname === '/api/meta') {
    return ok(buildMeta());
  }
  if (method === 'GET' && pathname === '/api/update/latest') {
    return jsonResponse(buildUpdateLatest());
  }
  if (method === 'GET' && pathname === '/api/telemetry/status') {
    return ok(buildTelemetryStatus());
  }
  if (method === 'POST' && pathname === '/api/telemetry/toggle') {
    const body = await readJsonBody(request);
    if (body === null) return fail('请求格式错误');
    return ok(buildTelemetryStatus({ enabled: Boolean(body.enabled) }));
  }
  if (method === 'POST' && pathname === '/api/telemetry/reset-id') {
    return ok(buildTelemetryStatus({ install_id: 'demo-reset-' + Math.random().toString(16).slice(2, 10) }));
  }

  // Avatars
  const avatarMatch = pathname.match(/^\/api\/avatar\/(\d+)$/);
  if ((method === 'GET' || method === 'HEAD') && avatarMatch) {
    const svg = renderSiteAvatarSvg(Number(avatarMatch[1]));
    return new Response(method === 'HEAD' ? null : svg, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  // Dashboard & Analysis
  if (method === 'GET' && pathname === '/api/dashboard') {
    return ok(
      buildDashboard(
        searchParams.get('days') || 14,
        searchParams.get('top') || 10
      )
    );
  }
  if (method === 'GET' && pathname === '/api/analysis') {
    return ok(buildAnalysis());
  }

  // Plaza & Performance Metrics (upstream raw JSON shapes)
  if (method === 'GET' && pathname === '/api/plaza/pricing') {
    return jsonResponse(buildPlazaPricing());
  }
  if (method === 'GET' && pathname === '/api/perf-metrics/summary') {
    const hours = Number(searchParams.get('hours') || 24);
    const recentModels = searchParams.getAll('recent_model');
    const siteFilter = searchParams.get('site') || '';
    return jsonResponse(buildPerfSummary(hours, recentModels, siteFilter));
  }
  if (method === 'GET' && pathname === '/api/perf-metrics') {
    const model = (searchParams.get('model') || '').trim();
    if (!model) {
      return jsonResponse({ success: false, message: 'model is required' }, 400);
    }
    const hours = Number(searchParams.get('hours') || 24);
    const siteFilter = searchParams.get('site') || '';
    return jsonResponse(buildPerfDetail(model, hours, siteFilter));
  }
  if (method === 'GET' && pathname === '/api/models') {
    return ok(
      buildModelPlaza({
        q: searchParams.get('q') || '',
        tag: searchParams.get('tag') || '',
        site_id: searchParams.get('site_id') || '',
        sort: searchParams.get('sort') || '',
        priced: searchParams.get('priced') || '',
      })
    );
  }

  // Logs
  if (method === 'GET' && pathname === '/api/logs') {
    return ok(
      buildLogs({
        site_id: searchParams.get('site_id'),
        model: searchParams.get('model'),
        from: searchParams.get('from'),
        to: searchParams.get('to'),
        page: searchParams.get('page'),
        size: searchParams.get('size'),
      })
    );
  }
  if (method === 'GET' && pathname === '/api/logs/models') {
    return ok(buildLogModels());
  }

  // Sites list & CRUD (stateless preview)
  if (method === 'GET' && pathname === '/api/sites') {
    return ok(buildSiteViews());
  }
  if (method === 'POST' && pathname === '/api/sites') {
    const body = await readJsonBody(request);
    if (body === null) return fail('请求格式错误');
    const base = buildSiteViews()[0];
    let domain = 'preview-site.demo';
    try {
      domain = new URL(body.base_url || 'https://preview-site.demo').hostname;
    } catch {
      // keep default
    }
    const created = {
      ...base,
      id: 99,
      name: body.remark || domain,
      remark: body.remark || 'UI 演示模式新增站点',
      base_url: body.base_url || `https://${domain}`,
      domain,
      adapter: body.adapter || 'newapi',
      account: body.account || 'demo@example.com',
      currency_rate: Number(body.currency_rate) || 7.2,
    };
    return ok({
      site: created,
      warning: 'UI 预览模式：未连接真实后端，刷新页面后将恢复默认演示数据',
    });
  }
  if (method === 'POST' && pathname === '/api/sites/bulk') {
    const body = await readJsonBody(request);
    if (body === null) return fail('请求格式错误');
    const items = Array.isArray(body.sites) ? body.sites : [];
    const results = items.map((item, idx) => ({
      index: idx,
      base_url: item.base_url || '',
      ok: true,
      warning: 'UI 预览模式：已模拟导入（不持久化）',
    }));
    return ok({
      results,
      created: results.length,
      failed: 0,
      warned: results.length,
    });
  }
  if (method === 'POST' && pathname === '/api/sites/sync-all') {
    const nowSec = Math.floor(Date.now() / 1000);
    const results = buildSiteViews().map((s) => ({
      site_id: s.id,
      ok: s.status !== 'error',
      message:
        s.status === 'error'
          ? 'UI 预览示例：模拟站点异常'
          : 'UI 预览模式：已模拟同步完成',
      logs_inserted: s.status === 'error' ? 0 : 12,
      logs_fetched: s.status === 'error' ? 0 : 20,
      models_updated: s.status === 'error' ? 0 : 15,
      requests: s.latest?.request_count || 0,
      log_requests: 20,
      pages_fetched: 1,
      page_budget: 5,
      range_start: nowSec - 3600,
      range_end: nowSec,
      sync_mode: 'demo',
      pending_slices: 0,
      duration_ms: 120 + s.id * 35,
    }));
    return ok(results);
  }
  if (method === 'POST' && pathname === '/api/sites/checkin-all') {
    const results = buildSiteViews()
      .filter((s) => s.checkin_enabled && !s.checked_in_today)
      .map((s) => ({
        site_id: s.id,
        site_name: s.name,
        ok: true,
        message: 'UI 预览模式：模拟签到成功 (+0.50 USD)',
        quota: 250000,
      }));
    return ok(results);
  }
  if (method === 'POST' && pathname === '/api/sites/password-change') {
    const body = await readJsonBody(request);
    if (body === null) return fail('请求格式错误');
    const ids = Array.isArray(body.site_ids) ? body.site_ids : [];
    const results = ids.map((id) => ({
      site_id: id,
      ok: true,
      dry_run: Boolean(body.dry_run),
      message: body.dry_run
        ? 'UI 预览模式：模拟演练通过'
        : 'UI 预览模式：已模拟修改密码（未执行真实变更）',
    }));
    return ok(results);
  }

  // Single site routes
  const siteIdMatch = pathname.match(/^\/api\/sites\/(\d+)$/);
  if (siteIdMatch) {
    const id = Number(siteIdMatch[1]);
    const sites = buildSiteViews();
    const site = sites.find((s) => s.id === id);
    if (!site) return fail('站点不存在', 404);

    if (method === 'GET') return ok(site);
    if (method === 'PUT') {
      const body = await readJsonBody(request);
      if (body === null) return fail('请求格式错误');
      return ok({
        ...site,
        remark: body.remark !== undefined ? body.remark : site.remark,
        currency_rate:
          body.currency_rate !== undefined
            ? Number(body.currency_rate) || site.currency_rate
            : site.currency_rate,
        use_proxy:
          body.use_proxy !== undefined ? Boolean(body.use_proxy) : site.use_proxy,
        updated_at: new Date().toISOString(),
      });
    }
    if (method === 'DELETE') {
      return ok({ deleted: id });
    }
  }

  const siteActionMatch = pathname.match(
    /^\/api\/sites\/(\d+)\/(login|sync|checkin|models)$/
  );
  if (method === 'POST' && siteActionMatch) {
    const id = Number(siteActionMatch[1]);
    const action = siteActionMatch[2];
    const site = buildSiteViews().find((s) => s.id === id);
    if (!site) return fail('站点不存在', 404);

    if (action === 'login') {
      return ok({ ...site, status: 'ok', last_error: '', last_login_at: new Date().toISOString() });
    }
    if (action === 'sync') {
      const nowSec = Math.floor(Date.now() / 1000);
      return ok({
        site_id: id,
        ok: true,
        message: 'UI 预览模式：已模拟同步站点数据',
        logs_inserted: 8,
        logs_fetched: 15,
        models_updated: 15,
        requests: site.latest?.request_count || 0,
        log_requests: 15,
        pages_fetched: 1,
        page_budget: 5,
        range_start: nowSec - 3600,
        range_end: nowSec,
        sync_mode: 'demo',
        pending_slices: 0,
        duration_ms: 145,
      });
    }
    if (action === 'checkin') {
      return ok({
        success: true,
        already: site.checked_in_today,
        message: site.checked_in_today
          ? '今日已签到（演示数据）'
          : 'UI 预览模式：模拟签到成功 (+0.50 USD)',
        quota: 250000,
      });
    }
    if (action === 'models') {
      return ok({ models: 15 });
    }
  }

  // Settings, Rules, Proxy, Sync Runs, Export
  if (method === 'GET' && pathname === '/api/settings') {
    return ok(buildSettings());
  }
  if (method === 'PUT' && pathname === '/api/settings') {
    const body = await readJsonBody(request);
    if (body === null) return fail('请求格式错误');
    return ok({
      ...buildSettings(),
      ...body,
      captcha_api_key: undefined,
      captcha_api_key_configured: true,
    });
  }
  if (method === 'GET' && pathname === '/api/rules') {
    return ok(buildRules());
  }
  if (method === 'PUT' && pathname === '/api/rules') {
    const body = await readJsonBody(request);
    if (body === null) return fail('请求格式错误');
    try {
      JSON.parse(body.json || '{}');
    } catch (err) {
      return fail('JSON 格式错误: ' + err.message);
    }
    return ok({ saved: true });
  }
  if (method === 'GET' && pathname === '/api/proxy/nodes') {
    return ok(buildProxyNodes());
  }
  if (method === 'POST' && pathname === '/api/proxy/refresh') {
    return ok({ usable: 3, unsupported: 0 });
  }
  if (method === 'GET' && pathname === '/api/sync-runs') {
    return ok(buildSyncRuns(searchParams.get('limit') || 30));
  }
  if (method === 'GET' && pathname === '/api/export') {
    return ok(buildExportData());
  }

  // Cfsolve tool status
  if (method === 'GET' && pathname === '/api/tools/cfsolve') {
    return jsonResponse(buildCfsolveStatus());
  }
  if (method === 'POST' && pathname === '/api/tools/cfsolve/download') {
    return jsonResponse({
      ok: true,
      version: 'v0.4.2-demo',
      sha256: 'demo000000000000000000000000000000000000000000000000000000000000',
      size: 14820352,
      source: 'ui-demo',
      elapsedMs: 180,
    });
  }

  // Notifications
  if (method === 'GET' && pathname === '/api/notifications/bindings') {
    return ok(buildNotifyBindings());
  }
  if (method === 'POST' && pathname === '/api/notifications/bind') {
    const body = await readJsonBody(request);
    if (body === null) return fail('请求格式错误');
    return ok({
      id: 'demo-bind-1',
      channel: body.channel || 'email',
      address: body.address || 'demo@example.com',
      message: 'UI 预览模式：已模拟发起绑定验证',
    });
  }
  if (method === 'POST' && pathname === '/api/notifications/verify') {
    return ok({ verified: true });
  }
  if (method === 'DELETE' && pathname.startsWith('/api/notifications/bindings/')) {
    return ok({ ok: true });
  }

  return fail('接口不存在', 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    // 1. Mock API routes
    if (pathname.startsWith('/api/')) {
      return handleApi(request, url);
    }

    // 2. Plaza redirect (/plaza -> /plaza/)
    if (pathname === '/plaza') {
      const target = new URL(request.url);
      target.pathname = '/plaza/';
      return Response.redirect(target.toString(), 302);
    }

    // 3. Static assets + SPA fallbacks via Cloudflare Workers Assets binding
    if (env && env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status !== 404) {
        return assetRes;
      }

      // SPA fallback for /plaza/*
      if (pathname.startsWith('/plaza/')) {
        return env.ASSETS.fetch(new Request(new URL('/plaza/index.html', request.url), request));
      }

      // SPA fallback for root app (do not swallow missing /static/* files)
      if (!pathname.startsWith('/static/')) {
        return env.ASSETS.fetch(new Request(new URL('/index.html', request.url), request));
      }

      return assetRes;
    }

    return new Response('Assets binding not configured', { status: 500 });
  },
};
