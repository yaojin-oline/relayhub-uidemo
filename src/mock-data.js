// Stateless mock data generator for RelayHub UI Preview on Cloudflare Workers.
// No real backend, external requests, or persistent storage is used.

const DEFAULT_RULES_JSON = `{
  "_comment": "按域名覆盖站点接口规则。键为域名（支持后缀匹配），enabled=true 时才生效。",
  "example-relay.com": {
    "enabled": false,
    "adapter": "newapi",
    "login_path": "/api/user/login",
    "self_path": "/api/user/self",
    "pricing_path": "/api/pricing",
    "logs_path": "/api/log/self",
    "stat_path": "/api/log/self/stat",
    "checkin_path": "/api/user/checkin",
    "checkin_do_path": "/api/user/checkin",
    "password_path": "/api/user/self",
    "quota_per_unit": 500000,
    "price_mode": "ratio",
    "price_multiplier": 1,
    "login_extra": {},
    "headers": {},
    "note": "二改站点示例：启用后只覆盖这里声明的字段"
  }
}`;

function round2(n) {
  return Math.round(n * 100) / 100;
}

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

function formatDay(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysAgoDate(daysAgo) {
  const now = new Date();
  // Shift to Asia/Shanghai (+08:00) for consistent Chinese UI display
  const shanghaiMs = now.getTime() + 8 * 3600 * 1000 - daysAgo * 86400 * 1000;
  return new Date(shanghaiMs);
}

function isoAgo(minutesAgo) {
  return new Date(Date.now() - minutesAgo * 60 * 1000).toISOString();
}

function deterministic(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const SITE_SEEDS = [
  {
    id: 1,
    name: '星云中转',
    remark: '主力官转 · 稳定低延迟',
    domain: 'nebula-relay.demo',
    base_url: 'https://nebula-relay.demo',
    adapter: 'newapi',
    detected_type: 'newapi',
    account: 'demo_nebula@example.com',
    currency_rate: 7.2,
    quota_per_unit: 500000,
    token_type: 'session',
    use_proxy: false,
    status: 'ok',
    last_error: '',
    checkin_enabled: true,
    checked_in_today: true,
    balance_usd: 186.42,
    today_used_usd: 6.84,
    week_used_usd: 41.25,
    total_used_usd: 328.9,
    request_count: 14820,
    daily_base_cny: 46.5,
    group_ratio: 1.0,
    colorA: '#3B82F6',
    colorB: '#1D4ED8',
    glyph: 'N',
  },
  {
    id: 2,
    name: '极光 API',
    remark: 'Claude 专线 · 折扣渠道',
    domain: 'aurora-api.demo',
    base_url: 'https://aurora-api.demo',
    adapter: 'newapi',
    detected_type: 'newapi',
    account: 'demo_aurora@example.com',
    currency_rate: 5.5,
    quota_per_unit: 500000,
    token_type: 'session',
    use_proxy: true,
    status: 'ok',
    last_error: '',
    checkin_enabled: true,
    checked_in_today: false,
    balance_usd: 112.8,
    today_used_usd: 5.12,
    week_used_usd: 34.6,
    total_used_usd: 215.4,
    request_count: 9640,
    daily_base_cny: 31.2,
    group_ratio: 0.85,
    colorA: '#8B5CF6',
    colorB: '#6D28D9',
    glyph: 'A',
  },
  {
    id: 3,
    name: '青鸾聚合',
    remark: 'Gemini / DeepSeek 性价比站',
    domain: 'qingluan-hub.demo',
    base_url: 'https://qingluan-hub.demo',
    adapter: 'veloera',
    detected_type: 'veloera',
    account: 'demo_ql@example.com',
    currency_rate: 3.8,
    quota_per_unit: 500000,
    token_type: 'session',
    use_proxy: false,
    status: 'ok',
    last_error: '',
    checkin_enabled: true,
    checked_in_today: true,
    balance_usd: 245.15,
    today_used_usd: 4.35,
    week_used_usd: 26.8,
    total_used_usd: 184.7,
    request_count: 11230,
    daily_base_cny: 18.6,
    group_ratio: 0.75,
    colorA: '#10B981',
    colorB: '#047857',
    glyph: 'Q',
  },
  {
    id: 4,
    name: 'Sub2Cloud',
    remark: '订阅制镜像站 · 高并发',
    domain: 'sub2cloud.demo',
    base_url: 'https://sub2cloud.demo',
    adapter: 'sub2api',
    detected_type: 'sub2api',
    account: 'demo_sub2@example.com',
    currency_rate: 7.0,
    quota_per_unit: 500000,
    token_type: 'jwt',
    use_proxy: true,
    status: 'ok',
    last_error: '',
    checkin_enabled: false,
    checked_in_today: false,
    balance_usd: 64.5,
    today_used_usd: 2.95,
    week_used_usd: 19.4,
    total_used_usd: 142.3,
    request_count: 5890,
    daily_base_cny: 21.4,
    group_ratio: 1.0,
    colorA: '#F59E0B',
    colorB: '#D97706',
    glyph: 'S',
  },
  {
    id: 5,
    name: '灵犀中转',
    remark: '备用公益站 · 每日签到',
    domain: 'lingxi-relay.demo',
    base_url: 'https://lingxi-relay.demo',
    adapter: 'oneapi',
    detected_type: 'oneapi',
    account: 'demo_lingxi@example.com',
    currency_rate: 2.5,
    quota_per_unit: 500000,
    token_type: 'session',
    use_proxy: false,
    status: 'ok',
    last_error: '',
    checkin_enabled: true,
    checked_in_today: false,
    balance_usd: 52.3,
    today_used_usd: 1.48,
    week_used_usd: 9.15,
    total_used_usd: 78.6,
    request_count: 4120,
    daily_base_cny: 7.8,
    group_ratio: 0.6,
    colorA: '#06B6D4',
    colorB: '#0E7490',
    glyph: 'L',
  },
  {
    id: 6,
    name: '测试节点 · 异常示例',
    remark: '演示错误状态卡片样式',
    domain: 'sandbox-err.demo',
    base_url: 'https://sandbox-err.demo',
    adapter: 'newapi',
    detected_type: 'newapi',
    account: 'demo_test@example.com',
    currency_rate: 7.2,
    quota_per_unit: 500000,
    token_type: 'session',
    use_proxy: true,
    status: 'error',
    last_error: 'UI 预览示例：上游返回 403 Cloudflare 验证超时',
    checkin_enabled: false,
    checked_in_today: false,
    balance_usd: 12.0,
    today_used_usd: 0,
    week_used_usd: 1.2,
    total_used_usd: 29.4,
    request_count: 860,
    daily_base_cny: 0.9,
    group_ratio: 1.0,
    colorA: '#F43F5E',
    colorB: '#BE123C',
    glyph: 'T',
  },
];

const MODEL_CATALOG = [
  {
    id: 1,
    model_name: 'claude-sonnet-4-20250514',
    vendor: 'Anthropic',
    vendor_icon: 'Claude',
    owner_by: 'anthropic',
    description: 'Anthropic 旗舰全能模型，在代码工程、长上下文推理与工具调用上表现卓越',
    tags: '主力,编程,推理',
    endpoints: ['anthropic', 'openai'],
    quota_type: 0,
    input_usd: 3.0,
    output_usd: 15.0,
    cache_ratio: 0.1,
    sites: [1, 2, 4],
    req30d: 4820,
    latency: 920,
    ttft: 410,
    tps: 68.4,
    success_rate: 99.6,
  },
  {
    id: 2,
    model_name: 'claude-3-7-sonnet-20250219',
    vendor: 'Anthropic',
    vendor_icon: 'Claude',
    owner_by: 'anthropic',
    description: '支持混合思考模式的 Claude 3.7 Sonnet，适合复杂架构设计与调试',
    tags: '编程,深度思考',
    endpoints: ['anthropic', 'openai'],
    quota_type: 0,
    input_usd: 3.0,
    output_usd: 15.0,
    cache_ratio: 0.1,
    sites: [1, 2, 3, 4],
    req30d: 3650,
    latency: 1080,
    ttft: 490,
    tps: 61.2,
    success_rate: 99.3,
  },
  {
    id: 3,
    model_name: 'claude-3-5-haiku-20241022',
    vendor: 'Anthropic',
    vendor_icon: 'Claude',
    owner_by: 'anthropic',
    description: '高性价比轻量快速模型，低延迟响应日常问答与文本处理',
    tags: '轻量,低延迟',
    endpoints: ['anthropic', 'openai'],
    quota_type: 0,
    input_usd: 0.8,
    output_usd: 4.0,
    cache_ratio: 0.1,
    sites: [1, 2, 5],
    req30d: 2940,
    latency: 460,
    ttft: 210,
    tps: 104.5,
    success_rate: 99.8,
  },
  {
    id: 4,
    model_name: 'gpt-4.1',
    vendor: 'OpenAI',
    vendor_icon: 'OpenAI',
    owner_by: 'openai',
    description: 'OpenAI 1M 上下文主力模型，指令遵循与代码修改精准稳定',
    tags: '主力,长上下文,编程',
    endpoints: ['openai', 'openai-response'],
    quota_type: 0,
    input_usd: 2.0,
    output_usd: 8.0,
    cache_ratio: 0.25,
    sites: [1, 2, 3, 4],
    req30d: 4210,
    latency: 780,
    ttft: 340,
    tps: 79.6,
    success_rate: 99.7,
  },
  {
    id: 5,
    model_name: 'gpt-4o',
    vendor: 'OpenAI',
    vendor_icon: 'OpenAI',
    owner_by: 'openai',
    description: '多模态旗舰模型，兼顾视觉理解、文本生成与函数调用',
    tags: '多模态,通用',
    endpoints: ['openai', 'openai-response'],
    quota_type: 0,
    input_usd: 2.5,
    output_usd: 10.0,
    cache_ratio: 0.5,
    sites: [1, 2, 3, 4, 5],
    req30d: 3980,
    latency: 810,
    ttft: 360,
    tps: 74.8,
    success_rate: 99.5,
  },
  {
    id: 6,
    model_name: 'gpt-4.1-mini',
    vendor: 'OpenAI',
    vendor_icon: 'OpenAI',
    owner_by: 'openai',
    description: '极速高性价比小模型，适合高并发自动化任务与摘要提取',
    tags: '轻量,高性价比',
    endpoints: ['openai', 'openai-response'],
    quota_type: 0,
    input_usd: 0.4,
    output_usd: 1.6,
    cache_ratio: 0.25,
    sites: [1, 3, 4, 5],
    req30d: 5120,
    latency: 390,
    ttft: 180,
    tps: 118.2,
    success_rate: 99.9,
  },
  {
    id: 7,
    model_name: 'o3-mini',
    vendor: 'OpenAI',
    vendor_icon: 'OpenAI',
    owner_by: 'openai',
    description: 'STEM 与算法推理专用模型，兼顾速度与深度逻辑推演',
    tags: '推理,数学',
    endpoints: ['openai', 'openai-response'],
    quota_type: 0,
    input_usd: 1.1,
    output_usd: 4.4,
    cache_ratio: 0.5,
    sites: [1, 2, 4],
    req30d: 1840,
    latency: 1620,
    ttft: 890,
    tps: 86.3,
    success_rate: 99.1,
  },
  {
    id: 8,
    model_name: 'gemini-2.5-pro',
    vendor: 'Google',
    vendor_icon: 'Gemini',
    owner_by: 'google',
    description: 'Google 旗舰推理模型，超大上下文窗口与多模态分析能力出众',
    tags: '主力,长上下文,推理',
    endpoints: ['gemini', 'openai'],
    quota_type: 0,
    input_usd: 1.25,
    output_usd: 10.0,
    cache_ratio: 0.25,
    sites: [1, 2, 3, 5],
    req30d: 4490,
    latency: 1150,
    ttft: 540,
    tps: 82.1,
    success_rate: 98.9,
  },
  {
    id: 9,
    model_name: 'gemini-2.5-flash',
    vendor: 'Google',
    vendor_icon: 'Gemini',
    owner_by: 'google',
    description: '极速低成本多模态模型，适合批量处理与实时交互场景',
    tags: '极速,高性价比,多模态',
    endpoints: ['gemini', 'openai'],
    quota_type: 0,
    input_usd: 0.15,
    output_usd: 0.6,
    cache_ratio: 0.25,
    sites: [1, 3, 4, 5],
    req30d: 6180,
    latency: 360,
    ttft: 165,
    tps: 142.7,
    success_rate: 99.4,
  },
  {
    id: 10,
    model_name: 'deepseek-r1',
    vendor: 'DeepSeek',
    vendor_icon: 'DeepSeek',
    owner_by: 'deepseek',
    description: '开源深度推理旗舰，中文逻辑与数学代码能力极具性价比',
    tags: '推理,中文,开源',
    endpoints: ['openai'],
    quota_type: 0,
    input_usd: 0.55,
    output_usd: 2.19,
    cache_ratio: 0.25,
    sites: [1, 2, 3, 5],
    req30d: 3760,
    latency: 1480,
    ttft: 720,
    tps: 52.6,
    success_rate: 98.4,
  },
  {
    id: 11,
    model_name: 'deepseek-v3',
    vendor: 'DeepSeek',
    vendor_icon: 'DeepSeek',
    owner_by: 'deepseek',
    description: '高吞吐 MoE 通用对话与代码模型，价格极为亲民',
    tags: '中文,高性价比,开源',
    endpoints: ['openai'],
    quota_type: 0,
    input_usd: 0.27,
    output_usd: 1.1,
    cache_ratio: 0.25,
    sites: [1, 3, 4, 5],
    req30d: 4950,
    latency: 640,
    ttft: 290,
    tps: 71.4,
    success_rate: 99.2,
  },
  {
    id: 12,
    model_name: 'qwen3-235b-a22b',
    vendor: 'Alibaba',
    vendor_icon: 'Qwen',
    owner_by: 'alibaba',
    description: '通义千问新一代旗舰 MoE 模型，中英双语与工具调用能力突出',
    tags: '中文,开源,推理',
    endpoints: ['openai'],
    quota_type: 0,
    input_usd: 0.35,
    output_usd: 1.4,
    cache_ratio: 0.2,
    sites: [3, 5],
    req30d: 1620,
    latency: 710,
    ttft: 320,
    tps: 78.9,
    success_rate: 99.0,
  },
  {
    id: 13,
    model_name: 'grok-3',
    vendor: 'xAI',
    vendor_icon: 'Grok',
    owner_by: 'xai',
    description: 'xAI 旗舰对话与推理模型，擅长开放式分析与技术写作',
    tags: '推理,通用',
    endpoints: ['openai'],
    quota_type: 0,
    input_usd: 3.0,
    output_usd: 15.0,
    cache_ratio: 0.25,
    sites: [1, 4],
    req30d: 940,
    latency: 990,
    ttft: 440,
    tps: 65.0,
    success_rate: 98.7,
  },
  {
    id: 14,
    model_name: 'text-embedding-3-large',
    vendor: 'OpenAI',
    vendor_icon: 'OpenAI',
    owner_by: 'openai',
    description: '高精度向量嵌入模型，适用于 RAG 检索与语义相似度计算',
    tags: '向量,检索',
    endpoints: ['embeddings'],
    quota_type: 0,
    input_usd: 0.13,
    output_usd: 0.13,
    cache_ratio: null,
    sites: [1, 3, 5],
    req30d: 2810,
    latency: 220,
    ttft: 110,
    tps: 180.0,
    success_rate: 99.9,
  },
  {
    id: 15,
    model_name: 'gpt-image-1',
    vendor: 'OpenAI',
    vendor_icon: 'OpenAI',
    owner_by: 'openai',
    description: '按次计费的图像生成与编辑模型，支持文字排版与高精度风格控制',
    tags: '图像,按次计费',
    endpoints: ['openai'],
    quota_type: 1,
    input_usd: 0,
    output_usd: 0,
    per_call_usd: 0.04,
    cache_ratio: null,
    sites: [1, 2, 4],
    req30d: 620,
    latency: 4200,
    ttft: 4200,
    tps: 12.0,
    success_rate: 98.2,
  },
];

export function renderSiteAvatarSvg(siteId) {
  const site = SITE_SEEDS.find((s) => s.id === siteId) || SITE_SEEDS[0];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="g${site.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${site.colorA}"/>
      <stop offset="100%" stop-color="${site.colorB}"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="16" fill="url(#g${site.id})"/>
  <text x="32" y="42" text-anchor="middle" fill="#FFFFFF" font-family="Inter,system-ui,sans-serif" font-size="30" font-weight="700">${site.glyph}</text>
</svg>`;
}

export function buildSiteViews() {
  const today = formatDay(daysAgoDate(0));
  const nowIso = isoAgo(2);
  return SITE_SEEDS.map((s) => {
    const balanceCNY = round2(s.balance_usd * s.currency_rate);
    const todayUsedCNY = round2(s.today_used_usd * s.currency_rate);
    const weekUsedCNY = round2(s.week_used_usd * s.currency_rate);
    const totalUsedCNY = round2(s.total_used_usd * s.currency_rate);
    const avatar = `/api/avatar/${s.id}`;
    return {
      id: s.id,
      name: s.name,
      remark: s.remark,
      avatar,
      base_url: s.base_url,
      domain: s.domain,
      adapter: s.adapter,
      account: s.account,
      currency_rate: s.currency_rate,
      quota_per_unit: s.quota_per_unit,
      token_type: s.token_type,
      use_proxy: s.use_proxy,
      status: s.status,
      last_error: s.last_error,
      checkin_enabled: s.checkin_enabled,
      checked_in_today: s.checked_in_today,
      last_checkin_date: s.checked_in_today ? today : formatDay(daysAgoDate(1)),
      last_login_at: isoAgo(180 + s.id * 17),
      last_sync_at: s.status === 'error' ? isoAgo(42) : isoAgo(s.id * 2),
      last_log_ts: Math.floor(Date.now() / 1000) - s.id * 120,
      created_at: isoAgo(60 * 24 * (25 - s.id)),
      updated_at: nowIso,
      latest: {
        id: s.id * 100,
        site_id: s.id,
        ts: nowIso,
        balance: s.balance_usd,
        balance_cny: balanceCNY,
        quota: Math.round(s.balance_usd * s.quota_per_unit),
        used_quota: Math.round(s.total_used_usd * s.quota_per_unit),
        today_used: s.today_used_usd,
        today_used_cny: todayUsedCNY,
        week_used: s.week_used_usd,
        week_used_cny: weekUsedCNY,
        total_used: s.total_used_usd,
        total_used_cny: totalUsedCNY,
        request_count: s.request_count,
        checkin_enabled: s.checkin_enabled,
        checked_in_today: s.checked_in_today,
      },
      balance_cny: balanceCNY,
      today_used_cny: todayUsedCNY,
      week_used_cny: weekUsedCNY,
      total_used_cny: totalUsedCNY,
      has_password: true,
      has_session: s.status !== 'error',
      detected_type: s.detected_type,
    };
  });
}

function buildDailySeries(daysCount) {
  const days = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    days.push(formatDay(daysAgoDate(i)));
  }

  const series = SITE_SEEDS.filter((s) => s.status !== 'error').map((site) => {
    const data = days.map((day, idx) => {
      const dt = daysAgoDate(daysCount - 1 - idx);
      const dow = dt.getUTCDay();
      const isWeekend = dow === 0 || dow === 6;
      const factor = (isWeekend ? 0.68 : 1.0) * (0.78 + deterministic(site.id * 100 + idx) * 0.48);
      // Add a visible mild spike 2 days ago for anomaly profile demonstration
      const spike = idx === daysCount - 3 && site.id === 1 ? 1.85 : 1.0;
      return round2(site.daily_base_cny * factor * spike);
    });
    return {
      site_id: site.id,
      name: site.name,
      avatar: `/api/avatar/${site.id}`,
      data,
    };
  });

  return { days, series };
}

function buildProfileState(days, series) {
  const totals = days.map((day, idx) => {
    const cost = round2(series.reduce((acc, s) => acc + (s.data[idx] || 0), 0));
    const dt = daysAgoDate(days.length - 1 - idx);
    const dow = dt.getUTCDay();
    return { day, cost, weekend: dow === 0 || dow === 6 };
  });

  const weekdayBaseline = 122.4;
  const weekendBaseline = 82.6;
  const threshold = 2.0;
  const warningThreshold = 1.3;

  const daily = totals.map((row, idx) => {
    const expected = row.weekend ? weekendBaseline : weekdayBaseline;
    const ratio = expected > 0 ? round2(row.cost / expected) : 1;
    const isBaseline = idx < Math.min(7, totals.length);
    return {
      day: row.day,
      cost: row.cost,
      expected,
      ratio,
      weekend: row.weekend,
      accepted: ratio <= threshold,
      baseline: isBaseline,
      no_data: false,
    };
  });

  const events = daily
    .filter((d) => !d.baseline && d.ratio >= warningThreshold)
    .map((d) => ({
      day: d.day,
      actual: d.cost,
      expected: d.expected,
      ratio: d.ratio,
      weekend: d.weekend,
      accepted: d.accepted,
      level: d.ratio >= threshold ? 'critical' : 'warning',
      category: d.ratio >= threshold ? 'spike' : 'elevated',
    }));

  const recent7 = daily.slice(-7);
  const recent7Actual = round2(recent7.reduce((a, b) => a + b.cost, 0));
  const recent7Expected = round2(recent7.reduce((a, b) => a + b.expected, 0));

  const profile = {
    version: 2,
    baseline_start: days[0] || '',
    baseline_end: days[Math.min(6, days.length - 1)] || '',
    baseline_weekday: weekdayBaseline,
    baseline_weekend: weekendBaseline,
    baseline_std_dev: 14.8,
    baseline_volatile: false,
    weekday_avg: 128.6,
    weekend_avg: 85.4,
    weekday_samples: 18,
    weekend_samples: 8,
    warming_up: false,
    accepted_days: daily.filter((d) => d.accepted).length,
    rejected_days: daily.filter((d) => !d.accepted).length,
    warning_days: events.filter((e) => e.level === 'warning').length,
    updated_at: isoAgo(3),
    events,
    recent_7_actual: recent7Actual,
    recent_7_expected: recent7Expected,
    threshold,
    warning_threshold: warningThreshold,
    trend_detected: false,
    trend_direction: 'stable',
    consecutive_trend_up: 1,
    consecutive_trend_dn: 0,
  };

  return { profile, daily };
}

function buildTopModels(topN = 10) {
  return MODEL_CATALOG.slice(0, topN).map((m, idx) => ({
    model: m.model_name,
    cost: round2((m.req30d * (m.input_usd + m.output_usd) * 0.0085) + (15 - idx) * 6.4),
    requests: m.req30d,
    tokens: m.req30d * (1450 + idx * 120),
  })).sort((a, b) => b.cost - a.cost);
}

export function buildDashboard(daysParam = 14, topParam = 10) {
  const daysCount = Math.max(7, Math.min(90, Number(daysParam) || 14));
  const topN = Math.max(3, Math.min(30, Number(topParam) || 10));
  const sites = buildSiteViews();
  const { days, series } = buildDailySeries(daysCount);
  const { profile } = buildProfileState(days, series);

  const todayCost = round2(sites.reduce((a, s) => a + s.today_used_cny, 0));
  const weekCost = round2(sites.reduce((a, s) => a + s.week_used_cny, 0));
  const totalBalance = round2(sites.reduce((a, s) => a + s.balance_cny, 0));
  const totalUsed = round2(sites.reduce((a, s) => a + s.total_used_cny, 0));
  const healthySites = sites.filter((s) => s.status === 'ok').length;
  const errorSites = sites.filter((s) => s.status === 'error').length;

  const topSites = sites
    .map((s) => ({
      site_id: s.id,
      name: s.name,
      avatar: s.avatar,
      domain: s.domain,
      cost: s.week_used_cny,
      requests: s.latest.request_count,
      balance: s.balance_cny,
    }))
    .sort((a, b) => b.cost - a.cost);

  const checkinAvailable = sites.filter((s) => s.checkin_enabled && s.status !== 'disabled').length;
  const checkinDone = sites.filter((s) => s.checkin_enabled && s.checked_in_today).length;

  return {
    today_cost: todayCost,
    week_cost: weekCost,
    total_balance: totalBalance,
    total_used: totalUsed,
    site_count: sites.length,
    healthy_sites: healthySites,
    error_sites: errorSites,
    days,
    series,
    top_models: buildTopModels(topN),
    top_sites: topSites,
    profile,
    checkin: {
      available: checkinAvailable,
      done: checkinDone,
    },
    updated_at: isoAgo(1),
  };
}

export function buildAnalysis() {
  const sites = buildSiteViews();
  const { days, series } = buildDailySeries(30);
  const { profile, daily } = buildProfileState(days, series);

  const siteShare = sites
    .map((s) => ({
      site_id: s.id,
      name: s.name,
      avatar: s.avatar,
      domain: s.domain,
      cost: s.total_used_cny,
      requests: s.latest.request_count,
      balance: s.balance_cny,
    }))
    .sort((a, b) => b.cost - a.cost);

  return {
    profile,
    daily,
    top_models: buildTopModels(12),
    site_share: siteShare,
    weekday_avg: profile.weekday_avg,
    weekend_avg: profile.weekend_avg,
    weekday_baseline: profile.baseline_weekday,
    weekend_baseline: profile.baseline_weekend,
    deviation: round2((profile.weekday_avg - profile.baseline_weekday) / profile.baseline_weekday),
  };
}

function buildModelOffers(item) {
  const nowIso = isoAgo(5);
  return item.sites
    .map((siteId, idx) => {
      const site = SITE_SEEDS.find((s) => s.id === siteId);
      if (!site) return null;
      const mult = site.group_ratio * (0.94 + idx * 0.07);
      const inputRaw = round4(item.input_usd * mult);
      const outputRaw = round4(item.output_usd * mult);
      const perCallRaw = round4((item.per_call_usd || 0) * mult);
      const inputCNY = round4(inputRaw * site.currency_rate);
      const outputCNY = round4(outputRaw * site.currency_rate);
      const perCallCNY = round4(perCallRaw * site.currency_rate);
      const lat = Math.round(item.latency * (0.9 + idx * 0.11));
      const tps = round2(item.tps * (1.06 - idx * 0.08));
      return {
        site_id: site.id,
        site_name: site.name,
        site_avatar: `/api/avatar/${site.id}`,
        site_domain: site.domain,
        input_cny: inputCNY,
        output_cny: outputCNY,
        per_call_cny: perCallCNY,
        input_raw: inputRaw,
        output_raw: outputRaw,
        per_call_raw: perCallRaw,
        currency_rate: site.currency_rate,
        quota_type: item.quota_type,
        group_ratio: site.group_ratio,
        requests_30d: Math.round(item.req30d / item.sites.length),
        avg_output_tokens: 680 + idx * 140,
        avg_latency_ms: lat,
        avg_tps: tps,
        avg_latency_ms_24h: Math.round(lat * 0.96),
        avg_tps_24h: round2(tps * 1.03),
        last_used_at: Math.floor(Date.now() / 1000) - (idx + 1) * 420,
        updated_at: nowIso,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (a.input_cny || a.per_call_cny) - (b.input_cny || b.per_call_cny));
}

export function buildPlazaPricing() {
  const vendorMap = new Map();
  const vendors = [];
  const groupRatio = {};
  const usableGroup = {};

  for (const s of SITE_SEEDS.filter((x) => x.status !== 'error')) {
    groupRatio[s.name] = s.group_ratio;
    usableGroup[s.name] = { desc: s.domain, ratio: s.group_ratio };
  }

  const data = MODEL_CATALOG.map((item) => {
    if (!vendorMap.has(item.vendor)) {
      const id = vendors.length + 1;
      vendorMap.set(item.vendor, id);
      vendors.push({
        id,
        name: item.vendor,
        icon: item.vendor_icon,
        description: `${item.vendor} 模型系列`,
      });
    }
    const vendorId = vendorMap.get(item.vendor);
    const offers = buildModelOffers(item);
    const best = offers[0];
    const minInput = best ? best.input_cny : 0;
    const minOutput = best ? best.output_cny : 0;
    const minCall = best ? best.per_call_cny : 0;
    const modelRatio = item.quota_type === 0 ? round4(minInput / 2) : 0;
    const completionRatio =
      item.quota_type === 0 && minInput > 0 ? round4(minOutput / minInput) : 1;

    return {
      id: item.id,
      model_name: item.model_name,
      description: item.description,
      icon: item.vendor_icon,
      vendor_id: vendorId,
      vendor_name: item.vendor,
      vendor_icon: item.vendor_icon,
      vendor_description: `${item.vendor} 模型系列`,
      quota_type: item.quota_type,
      model_ratio: modelRatio,
      completion_ratio: completionRatio,
      model_price: item.quota_type === 1 ? minCall : 0,
      ...(item.cache_ratio != null ? { cache_ratio: item.cache_ratio } : {}),
      enable_groups: offers.map((o) => o.site_name),
      tags: item.tags,
      supported_endpoint_types: item.endpoints,
      owner_by: item.owner_by,
      site_offers: offers,
      site_count: offers.length,
      min_input: minInput,
      min_output: minOutput,
      min_call: minCall,
      perf: {
        requests_30d: item.req30d,
        avg_output_tokens: 740,
        active_sites: offers.length,
        last_used_at: Math.floor(Date.now() / 1000) - 180,
        avg_latency_ms: item.latency,
        avg_tps: item.tps,
        avg_latency_ms_24h: Math.round(item.latency * 0.96),
        avg_tps_24h: round2(item.tps * 1.02),
        p50_latency_ms: Math.round(item.latency * 0.85),
        p95_latency_ms: Math.round(item.latency * 1.55),
        best_site: best ? best.site_id : null,
      },
    };
  });

  return {
    success: true,
    data,
    vendors,
    group_ratio: groupRatio,
    usable_group: usableGroup,
    supported_endpoint: {
      openai: '/v1/chat/completions',
      'openai-response': '/v1/responses',
      anthropic: '/v1/messages',
      gemini: '/v1beta/models/{model}:generateContent',
      embeddings: '/v1/embeddings',
    },
    auto_groups: Object.keys(groupRatio),
  };
}

export function buildModelPlaza(query = {}) {
  const q = (query.q || '').trim().toLowerCase();
  const tag = (query.tag || '').trim().toLowerCase();
  const siteId = Number(query.site_id || 0);
  const priced = query.priced === '1';

  const allTags = new Set();
  let totalOffers = 0;

  let groups = MODEL_CATALOG.map((item) => {
    const itemTags = item.tags.split(',').map((t) => t.trim()).filter(Boolean);
    itemTags.forEach((t) => allTags.add(t));
    let offers = buildModelOffers(item);
    if (siteId > 0) {
      offers = offers.filter((o) => o.site_id === siteId);
    }
    if (priced) {
      offers = offers.filter((o) => o.input_cny > 0 || o.per_call_cny > 0);
    }
    const best = offers[0];
    return {
      base_name: item.model_name,
      display_name: item.model_name,
      tag: itemTags[0] || '',
      tags: itemTags,
      site_count: offers.length,
      min_input: best ? best.input_cny : 0,
      min_output: best ? best.output_cny : 0,
      offers,
    };
  }).filter((g) => {
    if (g.offers.length === 0) return false;
    if (q && !g.base_name.toLowerCase().includes(q)) return false;
    if (tag && !g.tags.some((t) => t.toLowerCase() === tag)) return false;
    return true;
  });

  totalOffers = groups.reduce((acc, g) => acc + g.offers.length, 0);

  return {
    groups,
    tags: Array.from(allTags),
    total_models: groups.length,
    total_offers: totalOffers,
    site_count: SITE_SEEDS.filter((s) => s.status !== 'error').length,
  };
}

export function buildPerfSummary(hours = 24, recentModels = [], siteFilter = '') {
  const nowSec = Math.floor(Date.now() / 1000);
  const clampedHours = Math.max(1, Math.min(168, Number(hours) || 24));
  const windowStart = nowSec - clampedHours * 3600;
  const step = Math.max(900, Math.floor((clampedHours * 3600) / 16));

  const recentSet = new Set(recentModels);
  const recentSuccessSeries = {};

  const models = MODEL_CATALOG.filter((item) => {
    if (!siteFilter) return true;
    return item.sites.some((sid) => {
      const s = SITE_SEEDS.find((x) => x.id === sid);
      return s && (s.name === siteFilter || s.domain === siteFilter || String(s.id) === siteFilter);
    });
  }).map((item) => {
    const series = [];
    for (let i = 0; i < 12; i++) {
      const ts = windowStart + Math.floor(((i + 1) * (clampedHours * 3600)) / 12);
      const jitter = (deterministic(item.id * 31 + i) - 0.5) * 2.2;
      const rate = round2(Math.max(92, Math.min(100, item.success_rate + jitter)));
      series.push({ ts, success_rate: rate });
    }
    if (recentSet.size === 0 || recentSet.has(item.model_name)) {
      recentSuccessSeries[item.model_name] = series;
    }
    return {
      model_name: item.model_name,
      avg_latency_ms: item.latency,
      success_rate: item.success_rate,
      avg_tps: item.tps,
      recent_success_series: series,
      source: 'demo',
      window_label: `近 ${clampedHours} 小时`,
    };
  });

  const avgLatency = models.length
    ? Math.round(models.reduce((a, m) => a + m.avg_latency_ms, 0) / models.length)
    : 0;
  const avgTps = models.length
    ? round2(models.reduce((a, m) => a + m.avg_tps, 0) / models.length)
    : 0;
  const avgSuccess = models.length
    ? round2(models.reduce((a, m) => a + m.success_rate, 0) / models.length)
    : 99.5;

  return {
    success: true,
    data: {
      summary: {
        avg_latency_ms: avgLatency,
        success_rate: avgSuccess,
        avg_tps: avgTps,
      },
      window_start: windowStart,
      window_end: nowSec,
      models,
      recent_success_series: recentSuccessSeries,
    },
  };
}

export function buildPerfDetail(modelName, hours = 24, siteFilter = '') {
  const item =
    MODEL_CATALOG.find((m) => m.model_name === modelName) || MODEL_CATALOG[0];
  const nowSec = Math.floor(Date.now() / 1000);
  const clampedHours = Math.max(1, Math.min(168, Number(hours) || 24));
  const windowStart = nowSec - clampedHours * 3600;
  const points = 24;

  const makeSeries = (seedOffset, latScale = 1, tpsScale = 1) => {
    const arr = [];
    for (let i = 0; i < points; i++) {
      const ts = windowStart + Math.floor(((i + 1) * (clampedHours * 3600)) / points);
      const r1 = deterministic(item.id * 97 + seedOffset * 13 + i);
      const r2 = deterministic(item.id * 53 + seedOffset * 19 + i);
      const latency = Math.round(item.latency * latScale * (0.82 + r1 * 0.36));
      const ttft = Math.round(item.ttft * latScale * (0.8 + r2 * 0.4));
      const tps = round2(item.tps * tpsScale * (0.88 + r1 * 0.24));
      const sr = round2(Math.max(93, Math.min(100, item.success_rate + (r2 - 0.5) * 2.0)));
      arr.push({
        ts,
        avg_ttft_ms: ttft,
        avg_latency_ms: latency,
        success_rate: sr,
        avg_tps: tps,
      });
    }
    return arr;
  };

  const groups = item.sites
    .map((sid, idx) => {
      const site = SITE_SEEDS.find((s) => s.id === sid);
      if (!site) return null;
      if (siteFilter && site.name !== siteFilter && site.domain !== siteFilter) {
        return null;
      }
      const latScale = 0.92 + idx * 0.09;
      const tpsScale = 1.05 - idx * 0.07;
      return {
        group: site.name,
        avg_ttft_ms: Math.round(item.ttft * latScale),
        avg_latency_ms: Math.round(item.latency * latScale),
        success_rate: round2(Math.min(100, item.success_rate - idx * 0.15)),
        avg_tps: round2(item.tps * tpsScale),
        series: makeSeries(idx + 1, latScale, tpsScale),
      };
    })
    .filter(Boolean);

  return {
    success: true,
    data: {
      summary: {
        avg_latency_ms: item.latency,
        success_rate: item.success_rate,
        avg_tps: item.tps,
      },
      series: makeSeries(0, 1, 1),
      window_start: windowStart,
      window_end: nowSec,
      model_name: modelName,
      series_schema: 'v2',
      groups,
      source: 'demo',
    },
  };
}

export function buildLogs(params = {}) {
  const siteIdFilter = Number(params.site_id || 0);
  const modelFilter = (params.model || '').trim();
  const fromFilter = (params.from || '').trim();
  const toFilter = (params.to || '').trim();
  const page = Math.max(1, Number(params.page || 1));
  const size = Math.max(1, Math.min(200, Number(params.size || 50)));

  const tokenNames = ['cursor-main', 'claude-code', 'open-webui', 'agent-prod', 'cli-dev'];
  const activeSites = SITE_SEEDS.filter((s) => s.status !== 'error');
  const nowSec = Math.floor(Date.now() / 1000);

  const all = [];
  for (let i = 0; i < 120; i++) {
    const site = activeSites[i % activeSites.length];
    const model = MODEL_CATALOG[(i * 3 + Math.floor(i / 5)) % MODEL_CATALOG.length];
    const ts = nowSec - i * 420 - Math.floor(deterministic(i + 7) * 300);
    const day = formatDay(new Date((ts + 8 * 3600) * 1000));
    const promptTokens = 600 + Math.floor(deterministic(i * 11) * 18000);
    const completionTokens = 180 + Math.floor(deterministic(i * 17) * 2800);
    const costUSD =
      model.quota_type === 1
        ? model.per_call_usd || 0.04
        : (promptTokens / 1e6) * model.input_usd + (completionTokens / 1e6) * model.output_usd;
    const costCNY = round4(costUSD * site.currency_rate * site.group_ratio);

    all.push({
      id: 10000 - i,
      site_id: site.id,
      site_name: site.name,
      site_avatar: `/api/avatar/${site.id}`,
      ts,
      day,
      model: model.model_name,
      cost: costCNY,
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      token_name: tokenNames[i % tokenNames.length],
      request_id: `req_demo_${String(100000 + i * 37).slice(-6)}`,
    });
  }

  const filtered = all.filter((row) => {
    if (siteIdFilter > 0 && row.site_id !== siteIdFilter) return false;
    if (modelFilter && row.model !== modelFilter) return false;
    if (fromFilter && row.day < fromFilter) return false;
    if (toFilter && row.day > toFilter) return false;
    return true;
  });

  const start = (page - 1) * size;
  return {
    items: filtered.slice(start, start + size),
    total: filtered.length,
    page,
    size,
  };
}

export function buildLogModels() {
  return MODEL_CATALOG.map((m) => m.model_name);
}

export function buildSettings() {
  return {
    notify_enabled: true,
    smtp_enabled: false,
    smtp_host: 'smtp.example.com',
    smtp_port: 587,
    smtp_username: 'alerts@example.com',
    smtp_password: '',
    smtp_from: 'RelayHub <alerts@example.com>',
    smtp_tls_mode: 'starttls',
    smtp_timeout_seconds: 15,
    qq_bot_enabled: false,
    qq_bot_appid: '',
    qq_bot_secret: '',
    qq_bot_ws_url: '',
    qq_bot_sandbox: false,
    qq_bot_timeout_seconds: 15,
    notify_min_level: 'warning',
    notify_dedupe_minutes: 1440,
    notify_daily_limit: 10,
    notify_retry_count: 3,

    cf_impersonate: 'chrome_131',
    proxy: 'http://127.0.0.1:7890',
    proxy_subscription: '',
    proxy_nodes: 'http://127.0.0.1:7890\nsocks5://127.0.0.1:1080',
    proxy_sub_content: '',
    proxy_sub_fetched_at: isoAgo(35),
    proxy_sub_error: '',
    proxy_sub_node_count: 3,
    flaresolverr_url: '',
    captcha_provider: '2captcha',
    captcha_base_url: '',
    captcha_api_key_configured: true,
    captcha_timeout: 120,
    request_timeout: 30,
    verify_tls: true,
    sync_concurrency: 4,
    auto_checkin: true,
    password_change_enabled: false,
    model_tag_regex: '^\\s*\\[([^\\]]+)\\]\\s*(.+?)\\s*$',
    profile_threshold: 2.0,
    profile_warning_threshold: 1.3,
    profile_min_samples: 3,
    profile_baseline_days: 7,
    profile_trend_window_days: 3,
    log_backfill_days: 30,
    log_page_size: 100,
    max_pages_per_sync: 5,
    sync_interval_minutes: 5,
    model_square_interval_minutes: 5,
    model_sync_hour: 1,
  };
}

export function buildMeta() {
  return {
    version: '1.1.0-uidemo',
    data_dir: '/demo/ephemeral',
    db_counts: {
      sites: SITE_SEEDS.length,
      snapshots: 420,
      usage_records: 18640,
      models: MODEL_CATALOG.length * 3,
      sync_runs: 128,
    },
    settings: buildSettings(),
  };
}

export function buildRules() {
  return { json: DEFAULT_RULES_JSON };
}

export function buildProxyNodes() {
  return {
    entries: [
      {
        scheme: 'http',
        name: '香港 HK-01 (演示节点)',
        usable: true,
        reason: '',
        endpoint: 'http://hk01.proxy.demo:7890',
      },
      {
        scheme: 'socks5',
        name: '日本 JP-02 (演示节点)',
        usable: true,
        reason: '',
        endpoint: 'socks5://jp02.proxy.demo:1080',
      },
      {
        scheme: 'http',
        name: '新加坡 SG-03 (演示节点)',
        usable: true,
        reason: '',
        endpoint: 'http://sg03.proxy.demo:7890',
      },
    ],
    usable: 3,
    total: 3,
  };
}

export function buildSyncRuns(limit = 30) {
  const runs = [];
  const kinds = ['sync', 'models', 'checkin', 'sync-all'];
  const count = Math.max(1, Math.min(50, Number(limit) || 30));
  for (let i = 0; i < Math.min(count, 18); i++) {
    const site = SITE_SEEDS[i % SITE_SEEDS.length];
    const isErr = site.status === 'error' && i % 3 === 0;
    const kind = kinds[i % kinds.length];
    runs.push({
      id: 500 - i,
      site_id: kind === 'sync-all' ? null : site.id,
      kind,
      status: isErr ? 'error' : 'ok',
      message: isErr
        ? `${site.name}: UI 演示模式 · 模拟 403 验证失败`
        : `${site.name}: 同步成功，拉取 ${12 + (i % 9) * 3} 条日志`,
      started_at: isoAgo(i * 15 + 2),
      finished_at: isoAgo(i * 15 + 1),
    });
  }
  return runs;
}

export function buildCfsolveStatus() {
  return {
    installed: true,
    path: '/demo/bin/cfsolve',
    size: 14820352,
    sha256: 'demo000000000000000000000000000000000000000000000000000000000000',
    version: 'v0.4.2-demo',
    downloadable: true,
    assetName: 'cfsolve-linux-amd64',
    source: 'ui-demo',
  };
}

export function buildNotifyBindings() {
  const nowSec = Math.floor(Date.now() / 1000);
  return [
    {
      user_id: 1,
      channel: 'email',
      address: 'demo@example.com',
      verified_at: nowSec - 86400 * 5,
      created_at: nowSec - 86400 * 5,
    },
  ];
}

export function buildExportData() {
  const { days, series } = buildDailySeries(14);
  const daily = days.map((day, idx) => ({
    day,
    cost: round2(series.reduce((a, s) => a + (s.data[idx] || 0), 0)),
    requests: 600 + idx * 35,
    prompt_tokens: 950000 + idx * 42000,
    completion_tokens: 210000 + idx * 12000,
  }));
  return {
    exported_at: new Date().toISOString(),
    sites: buildSiteViews(),
    daily,
    models: MODEL_CATALOG.map((m) => ({
      site_id: m.sites[0],
      model_name: m.model_name,
      base_name: m.model_name,
      tag: m.tags.split(',')[0] || '',
      quota_type: m.quota_type,
      input_price: m.input_usd,
      output_price: m.output_usd,
      per_call_price: m.per_call_usd || 0,
      ratio: round4(m.input_usd / 2),
      completion_ratio: m.input_usd > 0 ? round4(m.output_usd / m.input_usd) : 1,
      group_ratio: 1,
      updated_at: isoAgo(5),
    })),
    settings: buildSettings(),
    rules: DEFAULT_RULES_JSON,
  };
}

export function buildTelemetryStatus(overrides = {}) {
  return {
    enabled: true,
    install_id: 'demo-0000-4000-8000-relayhubdemo',
    endpoint: 'https://relayhub-telemetry.workers.dev',
    latest_version: '1.1.0',
    min_version: '1.0.0',
    update_required: false,
    update_url: 'https://github.com/yaojin-oline/relayhub/releases/tag/v1.1.0',
    domain_rules_version: 1,
    last_beat_at: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    ...overrides,
  };
}

export function buildUpdateLatest() {
  return {
    tag_name: 'v1.1.0',
    name: 'v1.1.0',
    html_url: 'https://github.com/yaojin-oline/relayhub/releases/tag/v1.1.0',
    published_at: new Date().toISOString(),
    body: 'UI 预览模式：当前已是最新演示版本 v1.1.0。',
  };
}
