<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Layers,
  SearchX,
  Users
} from 'lucide-vue-next'
import { useCatalogStore } from '@/stores/catalog'
import { CatalogApiError, type ServicePricing, type ServiceType } from '@/types/catalog'
import { getServiceMedia, getServicePresentation } from '@/composables/useServiceMeta'
import ServiceArtwork from '@/components/ServiceArtwork.vue'
import BeforeAfterSlider from '@/components/BeforeAfterSlider.vue'
import FloorplanVisualizer from '@/components/FloorplanVisualizer.vue'
import BookingPrototypeCard from '@/components/BookingPrototypeCard.vue'
import BackendOfflinePanel from '@/components/BackendOfflinePanel.vue'

const route = useRoute()
const catalogStore = useCatalogStore()

const service = ref<ServiceType | null>(null)
const pricing = ref<ServicePricing | null>(null)
const pricingLoading = ref(false)
const pricingError = ref<CatalogApiError | null>(null)
const loading = ref(true)
const error = ref<CatalogApiError | null>(null)
const liveAreaSqm = ref(90)
const selectedRooms = ref<string[]>([])
const roomNotes = ref<Record<string, string>>({})

function clearPriority() {
  selectedRooms.value = []
  roomNotes.value = {}
}

let activeController: AbortController | null = null

const currentCode = computed(() => String(route.params.code ?? ''))
const meta = computed(() => (service.value ? getServicePresentation(service.value) : null))
const media = computed(() => (service.value ? getServiceMedia(service.value.code) : null))

const billingIcon = computed(() => {
  if (!service.value) return Clock
  if (service.value.code === 'MOVE_IN') return Users
  return service.value.billingMode === 'TIME_PACKAGE' ? Clock : Layers
})

async function fetchPricingOnly(code: string, signal?: AbortSignal) {
  pricingLoading.value = true
  pricingError.value = null
  pricing.value = null
  try {
    pricing.value = await catalogStore.loadServicePricing(code, signal)
  } catch (err) {
    if (err instanceof CatalogApiError) {
      if (err.kind === 'ABORTED') return
      pricingError.value = err
    } else {
      pricingError.value = new CatalogApiError({
        kind: 'SERVER_ERROR',
        message: err instanceof Error ? err.message : '价格规则加载失败',
        endpoint: `/api/v1/services/${code}/pricing`
      })
    }
  } finally {
    pricingLoading.value = false
  }
}

async function fetchCurrentService() {
  if (activeController) {
    activeController.abort()
  }
  const controller = new AbortController()
  activeController = controller

  loading.value = true
  error.value = null
  service.value = null
  pricing.value = null
  pricingError.value = null
  liveAreaSqm.value = 90
  clearPriority()

  try {
    const detail = await catalogStore.loadServiceByCode(currentCode.value, controller.signal)
    service.value = detail
    void fetchPricingOnly(detail.code, controller.signal)
  } catch (err) {
    if (err instanceof CatalogApiError) {
      if (err.kind === 'ABORTED') return
      error.value = err
    } else {
      error.value = new CatalogApiError({
        kind: 'SERVER_ERROR',
        message: err instanceof Error ? err.message : '加载失败',
        endpoint: `/api/v1/services/${currentCode.value}`
      })
    }
  } finally {
    if (activeController === controller) {
      loading.value = false
      activeController = null
    }
  }
}

watch(currentCode, () => {
  void fetchCurrentService()
}, { immediate: true })

onBeforeUnmount(() => {
  activeController?.abort()
})
</script>

<template>
  <div class="detail-page">
    <div class="container">
      <div class="detail-topbar">
        <RouterLink to="/" class="back-link">
          <ArrowLeft :size="15" />
          <span>返回服务目录</span>
        </RouterLink>

        <div class="sibling-nav">
          <RouterLink
            v-for="item in [
              { code: 'DAILY', label: '日常保洁' },
              { code: 'DEEP', label: '深度保洁' },
              { code: 'MOVE_IN', label: '新房开荒' }
            ]"
            :key="item.code"
            :to="{ name: 'service-detail', params: { code: item.code } }"
            class="sibling-pill"
            :class="{ active: currentCode === item.code }"
          >
            {{ item.label }}
          </RouterLink>
        </div>
      </div>

      <div v-if="loading" class="detail-grid">
        <div class="skeleton-col">
          <div class="skeleton sk-hero" />
          <div class="skeleton sk-h1" />
          <div class="skeleton sk-p" />
        </div>
        <div class="skeleton sk-side" />
      </div>

      <section
        v-else-if="error && error.kind === 'NOT_FOUND'"
        class="notfound-panel reveal"
        role="alert"
      >
        <div class="nf-icon">
          <SearchX :size="26" />
        </div>
        <div class="nf-body">
          <div class="nf-badges">
            <span class="tag tag-warn mono">404</span>
            <span class="code-chip">{{ error.backendCode || 'SERVICE_NOT_FOUND' }}</span>
          </div>
          <h1 class="serif nf-title">{{ error.message || '没有这个服务项目' }}</h1>
          <p class="nf-desc">编码 <code>{{ currentCode }}</code> 未匹配到对应服务。</p>
          <div class="nf-actions">
            <RouterLink to="/" class="btn btn-primary">返回目录</RouterLink>
          </div>
        </div>
      </section>

      <BackendOfflinePanel
        v-else-if="error && error.kind === 'NETWORK_UNREACHABLE'"
        :error="error"
        :retrying="loading"
        @retry="fetchCurrentService"
      />

      <section v-else-if="error" class="generic-err">
        <AlertCircle :size="20" />
        <span>{{ error.message }}</span>
        <button type="button" class="btn btn-secondary" @click="fetchCurrentService">重试</button>
      </section>

      <div v-else-if="service && meta" class="detail-grid reveal">
        <div class="detail-main">
          <div class="hero-card">
            <BeforeAfterSlider
              v-if="media"
              :key="service.code"
              :before-src="media.before"
              :after-src="media.cover"
              :alt="service.name"
              aspect-ratio="4 / 3"
            />
            <ServiceArtwork v-else :code="service.code" />

            <div class="hero-card-content">
              <div class="badge-row">
                <span class="tag" :class="`tag-${meta.accent}`">
                  <component :is="billingIcon" :size="13" />
                  {{ meta.billingLabel }}
                </span>
                <span class="tag tag-neutral">{{ meta.dispatchBadge }}</span>
              </div>

              <h1 class="detail-title serif">{{ service.name }}</h1>
              <p class="detail-desc">{{ service.description }}</p>
            </div>
          </div>

          <FloorplanVisualizer
            v-if="pricing"
            v-model:selected-rooms="selectedRooms"
            v-model:room-notes="roomNotes"
            :code="service.code"
            :billing-mode="service.billingMode"
            :area-sqm="liveAreaSqm"
            :allowed-room-codes="pricing.priorityRoomCodes"
            :priority-instruction="pricing.priorityInstruction"
          />

          <section class="info-section">
            <h2 class="serif info-title">服务说明</h2>
            <ul class="highlight-list">
              <li v-for="point in meta.highlights" :key="point">
                <CheckCircle2 :size="16" class="check-icon" />
                <span>{{ point }}</span>
              </li>
            </ul>

            <div class="workflow-bar">
              <span class="wf-text">{{ meta.workflowNote }}</span>
            </div>
          </section>
        </div>

        <aside class="detail-aside">
          <BookingPrototypeCard
            v-model:area-sqm="liveAreaSqm"
            :pricing="pricing"
            :pricing-loading="pricingLoading"
            :pricing-error="pricingError"
            :selected-rooms="selectedRooms"
            :room-notes="roomNotes"
            :service="service"
            @clear-priority="clearPriority"
            @retry-pricing="fetchPricingOnly(service.code)"
          />
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.detail-page {
  padding: 28px 0 36px;
}

.detail-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 24px;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.86rem;
  font-weight: 500;
  color: var(--ink-secondary);
  padding: 6px 14px;
  border-radius: var(--radius-pill);
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
}

.back-link:hover {
  color: var(--ink-primary);
  border-color: var(--border-strong);
}

.sibling-nav {
  display: inline-flex;
  gap: 6px;
  flex-wrap: wrap;
}

.sibling-pill {
  padding: 6px 13px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  font-size: 0.8rem;
  color: var(--ink-secondary);
}

.sibling-pill:hover {
  border-color: var(--border-strong);
  color: var(--ink-primary);
}

.sibling-pill.active {
  background: var(--bg-ink-surface);
  color: #ffffff;
  border-color: var(--bg-ink-surface);
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(320px, 0.85fr);
  gap: 28px;
  align-items: start;
}

.detail-main {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.detail-aside {
  position: sticky;
  top: calc(var(--header-height) + 20px);
}

.hero-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  padding: 16px;
  box-shadow: var(--shadow-sm);
}

.hero-card-content {
  padding: 20px 8px 6px;
}

.badge-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-title {
  margin: 14px 0 8px;
  font-size: clamp(1.7rem, 3vw, 2.2rem);
  line-height: 1.2;
}

.detail-desc {
  margin: 0;
  font-size: 0.98rem;
  color: var(--ink-secondary);
  line-height: 1.7;
}

.info-section {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  padding: 22px 24px;
  box-shadow: var(--shadow-xs);
}

.info-title {
  margin: 0;
  font-size: 1.12rem;
}

.highlight-list {
  list-style: none;
  margin: 14px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.highlight-list li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 0.9rem;
  color: var(--ink-secondary);
}

.check-icon {
  color: var(--sage-600);
  flex-shrink: 0;
  margin-top: 3px;
}

.workflow-bar {
  margin-top: 18px;
  padding: 11px 14px;
  border-radius: var(--radius-sm);
  background: var(--bg-canvas-elevated);
  border: 1px solid var(--border-hairline);
}

.wf-text {
  font-size: 0.83rem;
  color: var(--ink-secondary);
}

.notfound-panel {
  display: flex;
  align-items: center;
  gap: 22px;
  background: var(--bg-surface);
  border: 1px solid rgba(166, 99, 27, 0.25);
  border-radius: var(--radius-lg);
  padding: 32px;
  box-shadow: var(--shadow-sm);
}

.nf-icon {
  width: 54px;
  height: 54px;
  border-radius: 16px;
  background: var(--status-warn-bg);
  color: var(--status-warn);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.nf-badges {
  display: flex;
  gap: 8px;
}

.nf-title {
  margin: 10px 0 4px;
  font-size: 1.5rem;
}

.nf-desc {
  margin: 0;
  font-size: 0.9rem;
  color: var(--ink-secondary);
}

.nf-desc code {
  background: var(--status-warn-bg);
  color: var(--status-warn);
  padding: 1px 6px;
  border-radius: 4px;
}

.nf-actions {
  margin-top: 18px;
}

.generic-err {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 20px;
  background: var(--bg-surface);
  border-radius: var(--radius-md);
  border: 1px solid rgba(194, 59, 51, 0.25);
}

.skeleton-col {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sk-hero {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: var(--radius-lg);
}

.sk-h1 {
  width: 45%;
  height: 32px;
}

.sk-p {
  width: 100%;
  height: 18px;
}

.sk-side {
  width: 100%;
  height: 420px;
  border-radius: var(--radius-lg);
}

@media (max-width: 960px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .detail-aside {
    position: static;
  }
}

@media (max-width: 640px) {
  .notfound-panel {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
