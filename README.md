# RelayHub UI Demo (Cloudflare Workers)

基于原项目 [yaojin-oline/relayhub](https://github.com/yaojin-oline/relayhub) 制作的 **Cloudflare Workers 纯 UI 预览版**。

本项目仅用于在线展示与交互预览 RelayHub（联枢 · 中转站管家）的全部前端界面，**不包含真实后端逻辑、外部请求与持久化存储**。所有 `/api/*` 接口均由 Worker 内置的静态模拟数据驱动。

## 包含的预览页面

- **控制台总览 (`/#/dashboard`)**：总余额、今日/近 7 日消耗 KPI、多站点消耗趋势折线图、模型/站点排行与每日签到概览
- **站点管理 (`/#/sites`)**：多适配器站点卡片（New API / One API / Veloera / Sub2API）、正常与异常状态展示、添加/编辑/批量导入/同步/签到弹窗交互演示
- **模型广场 (`/plaza/`)**：完整的 React + Tailwind 模型广场界面，含多厂商筛选、按站点比价、价格换算、性能指标抽屉与成功率曲线
- **消费日志 (`/#/logs`)**：支持按站点、模型、日期筛选与分页的模拟调用日志
- **消费画像与异常分析 (`/#/analysis`)**：工作日/周末基线、偏离度检测与 30 天消费趋势图
- **系统设置 (`/#/settings/*`)**：网络与代理、同步策略、消费画像阈值、通知设置、域名规则 JSON 编辑器与运行记录

## 项目结构

```text
.
├── public/              # 原项目构建好的前端静态资源
│   ├── index.html       # 主控制台入口
│   ├── static/          # 主控制台静态资源 (JS / CSS / ECharts)
│   └── plaza/           # 模型广场前端构建产物 (React + Vite)
├── src/
│   ├── index.js         # Cloudflare Worker 入口（静态资源路由 + SPA 回退 + Mock API）
│   └── mock-data.js     # 无状态 UI 演示数据生成器
├── test/
│   └── worker.test.mjs  # Worker 接口与路由单元测试
├── wrangler.jsonc       # Cloudflare Workers 部署配置
└── package.json
```

## 部署到 Cloudflare Workers

### 方式一：Cloudflare Dashboard Git 自动部署（推荐）

1. 登录 Cloudflare Dashboard，进入 **Workers & Pages** -> **Create** -> **Workers** -> **Import a repository**。
2. 选择仓库 `yaojin-oline/relayhub-uidemo`。
3. 构建命令留空（静态资源已预构建在 `public/` 目录中），部署命令使用默认的 `npx wrangler deploy`。
4. 点击 **Save and Deploy** 即可生成在线预览地址。

### 方式二：命令行本地预览与部署

```bash
npm install
# 本地启动预览
npm run dev
# 部署到 Cloudflare Workers
npm run deploy
```

## 运行测试

```bash
npm test
```

## License

遵循原项目 [MIT License](./LICENSE)。
