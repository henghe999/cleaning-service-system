# 净居清筑 · 家政保洁服务系统前端（Vue 3 + TypeScript）

本前端工程严格依据 `backend/README.md` 与 `doc/后端第1至2周.md` 的联调契约设计与实现，当前覆盖第 1—2 周公开服务目录只读联调、404 与离线状态区分、非落库预约交互原型以及浏览器端自动化联调验收台。

## 技术栈与工程结构

- **核心框架**：Vue 3 (`<script setup>`) + TypeScript 5 + Vite 6
- **路由与状态**：Vue Router 4 + Pinia 2
- **测试框架**：Vitest 2（契约解析、404 与断连分类、计价映射单元测试）
- **请求层设计**：
  - `src/api/httpClient.ts`：基于 `Fetch + AbortController` 实现路由切换防竞态取消、超时保护、响应结构运行时校验与实时请求遥测（Telemetry）
  - `src/stores/catalog.ts`：支持 **Vite 开发代理 (`/api`)** 与 **CORS 直连 (`http://127.0.0.1:8080` 或自定义端口 `8081`)** 热切换
  - `vite.config.ts`：开发代理内置 `error` 拦截器，后端未启动时返回 `503 + X-Proxy-Error: BACKEND_UNREACHABLE`，确保前端精确区分「404 服务不存在」与「后端未连接」

## 快速启动

1. **启动后端**（保持窗口打开）：
   进入 `../backend` 目录，双击 `start.cmd`（或执行 `java -jar target/cleaning-backend-0.1.0.jar`）。
2. **启动前端**：
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. 浏览器打开 `http://127.0.0.1:5173`（或 `http://localhost:5173`）。

> 若后端因 8080 端口占用而改用 `--server.port=8081`，可点击页面右上角状态胶囊打开「API 联调监视器」，切换为「CORS 直连后端」并填入 `http://127.0.0.1:8081` 立即生效；也可复制 `.env.example` 为 `.env` 修改 `VITE_BACKEND_TARGET`。

## 页面说明

- `/` **服务目录首页**：实时读取 `GET /api/v1/services`，支持按计价模式筛选、展示公司统一派单流程、三类角色权限边界与待定稿参数清单。
- `/services/:code` **服务详情页**：每次进入均向 `GET /api/v1/services/{code}` 发起真实请求；针对 `DAILY / DEEP / MOVE_IN` 动态切换预约原型形态（明确标注演示数据，不显示「订单已创建」或「支付成功」）；访问 `/services/UNKNOWN` 时展示后端真实 `404 SERVICE_NOT_FOUND` 响应体。
- `/verification` **联调验收台**：一键执行 6 项实时联调断言（列表数组与计价模式、三项详情一致性、UNKNOWN 404、小写 `daily` 大小写敏感 404）。

## 构建与测试

```bash
npm test         # 运行契约与错误分类单元测试
npm run build    # TypeScript 全量类型检查 + 生产构建
```
