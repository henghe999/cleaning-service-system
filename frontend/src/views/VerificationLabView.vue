<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Activity,
  CheckCircle2,
  CircleDashed,
  ExternalLink,
  Play,
  Settings2,
  XCircle
} from 'lucide-vue-next'
import {
  fetchServiceCatalog,
  fetchServiceDetail,
  fetchServicePricing,
  requestServiceQuote
} from '@/api/catalogApi'
import { useCatalogStore } from '@/stores/catalog'
import { CatalogApiError, type ServiceType } from '@/types/catalog'
import DispatchSandbox from '@/components/DispatchSandbox.vue'

interface CheckResult {
  id: string
  title: string
  endpoint: string
  status: 'idle' | 'running' | 'pass' | 'fail'
  detail: string
  durationMs?: number
  linkTo?: string
}

const catalogStore = useCatalogStore()
const running = ref(false)

const checks = ref<CheckResult[]>([
  {
    id: 'catalog-list',
    title: '目录列表与计价模式',
    endpoint: 'GET /api/v1/services',
    status: 'idle',
    detail: '待检测',
    linkTo: '/'
  },
  {
    id: 'detail-consistency',
    title: '三项服务详情一致性',
    endpoint: 'GET /api/v1/services/{code}',
    status: 'idle',
    detail: '待检测',
    linkTo: '/services/DAILY'
  },
  {
    id: 'pricing-rules',
    title: '0.2.0 价格与优先区域/专项规则',
    endpoint: 'GET /api/v1/services/DEEP/pricing',
    status: 'idle',
    detail: '待检测',
    linkTo: '/services/DEEP'
  },
  {
    id: 'quote-daily',
    title: '日常 H3 + 卫浴 + 2床垫 + 1烤箱',
    endpoint: 'POST /api/v1/services/DAILY/quote',
    status: 'idle',
    detail: '待检测',
    linkTo: '/services/DAILY'
  },
  {
    id: 'quote-deep',
    title: '深度 90㎡ + 厨房 + 1空冰箱',
    endpoint: 'POST /api/v1/services/DEEP/quote',
    status: 'idle',
    detail: '待检测',
    linkTo: '/services/DEEP'
  },
  {
    id: 'quote-invalid-area',
    title: '非法面积 400 拦截 (-5㎡)',
    endpoint: 'POST /api/v1/services/DEEP/quote',
    status: 'idle',
    detail: '待检测',
    linkTo: '/services/DEEP'
  },
  {
    id: 'missing-unknown',
    title: '无效服务编码 404 拦截',
    endpoint: 'GET /api/v1/services/UNKNOWN',
    status: 'idle',
    detail: '待检测',
    linkTo: '/services/UNKNOWN'
  }
])

const passedCount = computed(() => checks.value.filter((c) => c.status === 'pass').length)

function updateCheck(id: string, patch: Partial<CheckResult>) {
  const item = checks.value.find((c) => c.id === id)
  if (item) Object.assign(item, patch)
}

function sameService(a: ServiceType, b: ServiceType): boolean {
  return (
    a.code === b.code &&
    a.name === b.name &&
    a.billingMode === b.billingMode &&
    a.description === b.description
  )
}

async function runAllChecks() {
  running.value = true
  const cfg = catalogStore.getClientConfig()

  for (const c of checks.value) {
    c.status = 'running'
    c.detail = '请求中...'
    c.durationMs = undefined
  }

  let catalogMap = new Map<string, ServiceType>()

  try {
    const { data, telemetry } = await fetchServiceCatalog(cfg)
    catalogMap = new Map(data.map((s) => [s.code, s]))
    const ok =
      data.length === 3 &&
      catalogMap.get('DAILY')?.billingMode === 'TIME_PACKAGE' &&
      catalogMap.get('DEEP')?.billingMode === 'AREA' &&
      catalogMap.get('MOVE_IN')?.billingMode === 'AREA'
    updateCheck('catalog-list', {
      status: ok ? 'pass' : 'fail',
      durationMs: telemetry.durationMs,
      detail: ok ? `200 · 3 条记录匹配` : `返回 ${data.length} 条，与预期不符`
    })
  } catch (err) {
    updateCheck('catalog-list', {
      status: 'fail',
      detail: err instanceof Error ? err.message : String(err)
    })
  }

  try {
    const t0 = performance.now()
    const codes = ['DAILY', 'DEEP', 'MOVE_IN']
    let allOk = true
    for (const code of codes) {
      const { data } = await fetchServiceDetail(code, cfg)
      const fromList = catalogMap.get(code)
      if (fromList && !sameService(data, fromList)) allOk = false
    }
    updateCheck('detail-consistency', {
      status: allOk ? 'pass' : 'fail',
      durationMs: Math.max(1, Math.round(performance.now() - t0)),
      detail: allOk ? '200 · DAILY / DEEP / MOVE_IN 全部一致' : '详情字段与列表不一致'
    })
  } catch (err) {
    updateCheck('detail-consistency', {
      status: 'fail',
      detail: err instanceof Error ? err.message : String(err)
    })
  }

  try {
    const { data, telemetry } = await fetchServicePricing('DEEP', cfg)
    const ok = data.priorityRoomCodes.includes('kitchen') && data.extras.length >= 3
    updateCheck('pricing-rules', {
      status: ok ? 'pass' : 'fail',
      durationMs: telemetry.durationMs,
      detail: ok
        ? `200 · ${data.priorityRoomCodes.length} 个优先区域，${data.extras.length} 项专项加做`
        : '缺少 priorityRoomCodes 或 extras'
    })
  } catch (err) {
    updateCheck('pricing-rules', {
      status: 'fail',
      detail: err instanceof Error ? err.message : String(err)
    })
  }

  try {
    const { data, telemetry } = await requestServiceQuote(
      'DAILY',
      {
        packageCode: 'H3',
        priorityRoom: 'bath',
        extras: [
          { code: 'MATTRESS', quantity: 2 },
          { code: 'OVEN', quantity: 1 }
        ]
      },
      cfg
    )
    const ok = data.baseAmount === 120 && data.extrasAmount === 85 && data.total === 205
    updateCheck('quote-daily', {
      status: ok ? 'pass' : 'fail',
      durationMs: telemetry.durationMs,
      detail: `200 · 基础 ¥${data.baseAmount.toFixed(2)} + 加项 ¥${data.extrasAmount.toFixed(2)} = ¥${data.total.toFixed(2)}`
    })
  } catch (err) {
    updateCheck('quote-daily', {
      status: 'fail',
      detail: err instanceof Error ? err.message : String(err)
    })
  }

  try {
    const { data, telemetry } = await requestServiceQuote(
      'DEEP',
      {
        area: 90,
        priorityRoom: 'kitchen',
        priorityNote: '请留意灶台',
        extras: [{ code: 'FRIDGE', quantity: 1 }]
      },
      cfg
    )
    const ok = data.baseAmount === 585 && data.extrasAmount === 30 && data.total === 615
    updateCheck('quote-deep', {
      status: ok ? 'pass' : 'fail',
      durationMs: telemetry.durationMs,
      detail: `200 · 基础 ¥${data.baseAmount.toFixed(2)} + 加项 ¥${data.extrasAmount.toFixed(2)} = ¥${data.total.toFixed(2)}`
    })
  } catch (err) {
    updateCheck('quote-deep', {
      status: 'fail',
      detail: err instanceof Error ? err.message : String(err)
    })
  }

  {
    const t0 = performance.now()
    try {
      await requestServiceQuote('DEEP', { area: -5 }, cfg)
      updateCheck('quote-invalid-area', {
        status: 'fail',
        durationMs: Math.max(1, Math.round(performance.now() - t0)),
        detail: '预期 400 INVALID_AREA，但返回了 200'
      })
    } catch (err) {
      const elapsed = Math.max(1, Math.round(performance.now() - t0))
      if (err instanceof CatalogApiError && err.status === 400 && err.backendCode === 'INVALID_AREA') {
        updateCheck('quote-invalid-area', {
          status: 'pass',
          durationMs: elapsed,
          detail: `400 · ${err.backendCode}`
        })
      } else {
        updateCheck('quote-invalid-area', {
          status: 'fail',
          durationMs: elapsed,
          detail: err instanceof Error ? err.message : String(err)
        })
      }
    }
  }

  {
    const t0 = performance.now()
    try {
      await fetchServiceDetail('UNKNOWN', cfg)
      updateCheck('missing-unknown', {
        status: 'fail',
        durationMs: Math.max(1, Math.round(performance.now() - t0)),
        detail: '返回 200，预期 404'
      })
    } catch (err) {
      const elapsed = Math.max(1, Math.round(performance.now() - t0))
      if (
        err instanceof CatalogApiError &&
        err.kind === 'NOT_FOUND' &&
        err.backendCode === 'SERVICE_NOT_FOUND'
      ) {
        updateCheck('missing-unknown', {
          status: 'pass',
          durationMs: elapsed,
          detail: `404 · ${err.backendCode}`
        })
      } else {
        updateCheck('missing-unknown', {
          status: 'fail',
          durationMs: elapsed,
          detail: err instanceof Error ? err.message : String(err)
        })
      }
    }
  }

  running.value = false
}
</script>

<template>
  <div class="lab-page">
    <div class="container">
      <header class="lab-hero reveal">
        <div>
          <h1 class="serif lab-title">联调自检</h1>
          <p class="lab-meta mono">
            {{ catalogStore.activeEndpointLabel }} · {{ passedCount }} / {{ checks.length }}
          </p>
        </div>

        <div class="lab-actions">
          <button type="button" class="btn btn-primary" :disabled="running" @click="runAllChecks">
            <Play :size="15" />
            <span>{{ running ? '检测中...' : `运行 ${checks.length} 项检测` }}</span>
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            @click="catalogStore.toggleInspector(true)"
          >
            <Settings2 :size="15" />
            <span>端口与报文</span>
          </button>
        </div>
      </header>

      <section class="checks-container">
        <article
          v-for="item in checks"
          :key="item.id"
          class="check-card"
          :class="`state-${item.status}`"
        >
          <div class="check-status-icon">
            <CheckCircle2 v-if="item.status === 'pass'" :size="18" />
            <XCircle v-else-if="item.status === 'fail'" :size="18" />
            <Activity v-else-if="item.status === 'running'" :size="18" class="pulse" />
            <CircleDashed v-else :size="18" />
          </div>

          <div class="check-body">
            <div class="check-head">
              <h3 class="check-title">{{ item.title }}</h3>
              <code class="check-endpoint">{{ item.endpoint }}</code>
              <span v-if="item.durationMs" class="check-time mono">{{ item.durationMs }}ms</span>
            </div>
            <p class="check-result">{{ item.detail }}</p>
          </div>

          <RouterLink v-if="item.linkTo" :to="item.linkTo" class="visit-btn">
            <span>查看</span>
            <ExternalLink :size="13" />
          </RouterLink>
        </article>
      </section>

      <div class="sandbox-wrap">
        <DispatchSandbox />
      </div>
    </div>
  </div>
</template>

<style scoped>
.lab-page {
  padding: 36px 0 48px;
}

.lab-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}

.lab-title {
  margin: 0;
  font-size: 1.9rem;
}

.lab-meta {
  margin: 6px 0 0;
  font-size: 0.82rem;
  color: var(--ink-muted);
}

.lab-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.checks-container {
  margin-top: 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sandbox-wrap {
  margin-top: 28px;
}

.check-card {
  display: flex;
  align-items: center;
  gap: 14px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 16px 18px;
  box-shadow: var(--shadow-xs);
}

.check-card.state-pass {
  border-color: rgba(25, 122, 86, 0.34);
}

.check-card.state-fail {
  border-color: rgba(194, 59, 51, 0.34);
}

.check-status-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: var(--bg-surface-subtle);
  color: var(--ink-muted);
}

.state-pass .check-status-icon {
  background: var(--status-ok-bg);
  color: var(--status-ok);
}

.state-fail .check-status-icon {
  background: var(--status-err-bg);
  color: var(--status-err);
}

.state-running .check-status-icon {
  background: var(--status-warn-bg);
  color: var(--status-warn);
}

.check-body {
  flex: 1;
  min-width: 0;
}

.check-head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.check-title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
}

.check-endpoint {
  font-size: 0.74rem;
  background: var(--bg-canvas-elevated);
  border: 1px solid var(--border-hairline);
  padding: 2px 7px;
  border-radius: 5px;
  color: var(--ink-secondary);
}

.check-time {
  font-size: 0.74rem;
  color: var(--sage-600);
}

.check-result {
  margin: 4px 0 0;
  font-size: 0.82rem;
  color: var(--ink-muted);
}

.state-pass .check-result {
  color: var(--status-ok);
}

.state-fail .check-result {
  color: var(--status-err);
}

.visit-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-hairline);
  background: var(--bg-canvas-elevated);
  font-size: 0.78rem;
  color: var(--ink-secondary);
  flex-shrink: 0;
}

.visit-btn:hover {
  border-color: var(--sage-600);
  color: var(--sage-600);
}

.pulse {
  animation: pulseAnim 1s ease-in-out infinite;
}

@keyframes pulseAnim {
  50% {
    opacity: 0.45;
  }
}

@media (max-width: 640px) {
  .check-card {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
