<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowDownRight, ArrowUpRight, Clock, Layers } from 'lucide-vue-next'
import { useCatalogStore } from '@/stores/catalog'
import { getServiceMedia } from '@/composables/useServiceMeta'
import ServiceCard from '@/components/ServiceCard.vue'
import BackendOfflinePanel from '@/components/BackendOfflinePanel.vue'
import BeforeAfterSlider from '@/components/BeforeAfterSlider.vue'

const catalogStore = useCatalogStore()
const activeFilter = ref<'ALL' | 'TIME_PACKAGE' | 'AREA'>('ALL')
const activeCompareCode = ref<'DAILY' | 'DEEP' | 'MOVE_IN'>('DEEP')

onMounted(() => {
  void catalogStore.loadServices()
})

const filteredServices = computed(() => {
  if (activeFilter.value === 'ALL') return catalogStore.services
  return catalogStore.services.filter((s) => s.billingMode === activeFilter.value)
})

const compareTabs = [
  { code: 'DAILY' as const, label: '日常保洁', tag: '居室焕新' },
  { code: 'DEEP' as const, label: '深度保洁', tag: '厨卫重油去垢' },
  { code: 'MOVE_IN' as const, label: '新房开荒', tag: '装修粉尘精清' }
]

const currentCompareMedia = computed(() => getServiceMedia(activeCompareCode.value)!)

const steps = [
  { num: '01', title: '选择服务', desc: '按套餐或面积提交期望时段' },
  { num: '02', title: '统一排班', desc: '公司核对人员与时段并确认报价' },
  { num: '03', title: '模拟付款', desc: '确认安排无误后完成模拟支付' },
  { num: '04', title: '上门验收', desc: '完成保洁、提交记录并确认验收' }
]
</script>

<template>
  <div class="home-page">
    <section class="hero-section">
      <div class="container">
        <div class="hero-stage reveal">
          <img
            src="/images/hero-living.webp"
            alt="阳光下的洁净客厅"
            class="hero-photo"
          />
          <div class="hero-scrim" aria-hidden="true" />

          <div class="hero-content">
            <h1 class="hero-title serif">
              让家回到<br />刚交付的样子
            </h1>
            <p class="hero-lead">
              日常按套餐，深度与开荒按面积，公司统一排班上门。
            </p>
            <div class="hero-actions">
              <a href="#services" class="btn btn-light">
                <span>选择服务</span>
                <ArrowDownRight :size="16" />
              </a>
              <RouterLink to="/services/MOVE_IN" class="btn btn-glass">
                <span>新房开荒</span>
                <ArrowUpRight :size="15" />
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="services" class="catalog-section">
      <div class="container">
        <div class="catalog-bar">
          <h2 class="section-title serif">服务项目</h2>

          <div class="filter-bar" role="tablist" aria-label="计价筛选">
            <button
              type="button"
              role="tab"
              :aria-selected="activeFilter === 'ALL'"
              class="filter-pill"
              :class="{ active: activeFilter === 'ALL' }"
              @click="activeFilter = 'ALL'"
            >
              全部
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="activeFilter === 'TIME_PACKAGE'"
              class="filter-pill"
              :class="{ active: activeFilter === 'TIME_PACKAGE' }"
              @click="activeFilter = 'TIME_PACKAGE'"
            >
              <Clock :size="13" />
              按时长套餐
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="activeFilter === 'AREA'"
              class="filter-pill"
              :class="{ active: activeFilter === 'AREA' }"
              @click="activeFilter = 'AREA'"
            >
              <Layers :size="13" />
              按面积
            </button>
          </div>
        </div>

        <div
          v-if="catalogStore.listLoading && catalogStore.services.length === 0"
          class="cards-grid"
        >
          <div v-for="n in 3" :key="n" class="skeleton-card">
            <div class="skeleton sk-media" />
            <div class="skeleton sk-title" />
            <div class="skeleton sk-line" />
          </div>
        </div>

        <BackendOfflinePanel
          v-else-if="catalogStore.listError"
          :error="catalogStore.listError"
          :retrying="catalogStore.listLoading"
          @retry="catalogStore.loadServices({ force: true })"
        />

        <TransitionGroup
          v-else-if="filteredServices.length > 0"
          name="card-flip"
          tag="div"
          class="cards-grid"
        >
          <ServiceCard
            v-for="(service, idx) in filteredServices"
            :key="service.code"
            :service="service"
            :index="idx"
          />
        </TransitionGroup>

        <div v-else class="empty-state">暂无符合条件的服务项目</div>
      </div>
    </section>

    <section class="compare-section">
      <div class="container">
        <div class="compare-shell">
          <div class="compare-header">
            <div>
              <h2 class="section-title serif">实景洁净对比</h2>
              <p class="compare-sub">左右拖动滑杆，查看清洁前后的表面变化</p>
            </div>

            <div class="compare-tabs">
              <button
                v-for="tab in compareTabs"
                :key="tab.code"
                type="button"
                class="compare-tab"
                :class="{ active: activeCompareCode === tab.code }"
                @click="activeCompareCode = tab.code"
              >
                <span class="ct-label">{{ tab.label }}</span>
                <span class="ct-tag">{{ tab.tag }}</span>
              </button>
            </div>
          </div>

          <BeforeAfterSlider
            :key="activeCompareCode"
            :before-src="currentCompareMedia.before"
            :after-src="currentCompareMedia.cover"
            :alt="activeCompareCode"
            aspect-ratio="16 / 9"
          />
        </div>
      </div>
    </section>

    <section class="process-section">
      <div class="container">
        <div class="process-strip">
          <div v-for="item in steps" :key="item.num" class="process-step">
            <span class="step-num mono">{{ item.num }}</span>
            <div>
              <h3 class="step-title">{{ item.title }}</h3>
              <p class="step-desc">{{ item.desc }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hero-section {
  padding: 22px 0 38px;
}

.hero-stage {
  position: relative;
  width: 100%;
  min-height: 490px;
  border-radius: var(--radius-xl);
  overflow: hidden;
  display: flex;
  align-items: flex-end;
  box-shadow: var(--shadow-lg);
  background: #23201b;
}

.hero-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.hero-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    102deg,
    rgba(22, 24, 22, 0.72) 0%,
    rgba(22, 24, 22, 0.42) 44%,
    rgba(22, 24, 22, 0.08) 78%,
    transparent 100%
  );
}

.hero-content {
  position: relative;
  z-index: 2;
  padding: 48px;
  max-width: 560px;
  color: #ffffff;
}

.hero-title {
  margin: 0;
  font-size: clamp(2.2rem, 4.5vw, 3.45rem);
  line-height: 1.15;
  letter-spacing: 0.01em;
  text-shadow: 0 4px 28px rgba(0, 0, 0, 0.28);
}

.hero-lead {
  margin: 16px 0 0;
  font-size: 1rem;
  color: rgba(255, 255, 255, 0.88);
  line-height: 1.65;
}

.hero-actions {
  margin-top: 28px;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.btn-light {
  background: #ffffff;
  color: var(--ink-primary);
  box-shadow: 0 10px 26px -8px rgba(0, 0, 0, 0.35);
}

.btn-light:hover {
  background: #f5f2eb;
  transform: translateY(-1px);
}

.btn-glass {
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.34);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.btn-glass:hover {
  background: rgba(255, 255, 255, 0.26);
}

.catalog-section {
  padding: 12px 0 44px;
}

.catalog-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 24px;
}

.section-title {
  margin: 0;
  font-size: 1.55rem;
}

.filter-bar {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: var(--radius-pill);
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
}

.filter-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 14px;
  border-radius: var(--radius-pill);
  border: 0;
  background: transparent;
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--ink-secondary);
  transition: all var(--duration-fast) ease;
}

.filter-pill:hover {
  color: var(--ink-primary);
}

.filter-pill.active {
  background: var(--sage-600);
  color: #ffffff;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
}

.card-flip-move {
  transition: transform 360ms var(--ease-out-expo);
}

.card-flip-enter-active,
.card-flip-leave-active {
  transition: opacity 240ms ease, transform 280ms var(--ease-out-expo);
}

.card-flip-enter-from,
.card-flip-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.97);
}

.skeleton-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  overflow: hidden;
  padding-bottom: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sk-media {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 0;
}

.sk-title {
  width: 45%;
  height: 24px;
  margin-inline: 18px;
}

.sk-line {
  width: 80%;
  height: 14px;
  margin-inline: 18px;
}

.empty-state {
  padding: 40px;
  text-align: center;
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  border: 1px dashed var(--border-subtle);
  color: var(--ink-muted);
}

/* Before/After Compare Section */
.compare-section {
  padding: 10px 0 44px;
}

.compare-shell {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-xl);
  padding: 28px;
  box-shadow: var(--shadow-sm);
}

.compare-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.compare-sub {
  margin: 4px 0 0;
  font-size: 0.88rem;
  color: var(--ink-muted);
}

.compare-tabs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.compare-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 14px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas-elevated);
  font-size: 0.84rem;
  color: var(--ink-secondary);
  transition: all var(--duration-fast) ease;
}

.compare-tab:hover {
  border-color: var(--border-strong);
  color: var(--ink-primary);
}

.compare-tab.active {
  background: var(--bg-ink-surface);
  border-color: var(--bg-ink-surface);
  color: #ffffff;
}

.ct-label {
  font-weight: 600;
}

.ct-tag {
  font-size: 0.72rem;
  opacity: 0.72;
}

.process-section {
  padding: 6px 0 24px;
}

.process-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  padding: 24px;
  border-radius: var(--radius-xl);
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-xs);
}

.process-step {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.step-num {
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--sage-600);
  background: var(--sage-100);
  padding: 3px 8px;
  border-radius: var(--radius-pill);
  flex-shrink: 0;
  margin-top: 2px;
}

.step-title {
  margin: 0;
  font-size: 0.94rem;
  font-weight: 600;
}

.step-desc {
  margin: 4px 0 0;
  font-size: 0.82rem;
  color: var(--ink-muted);
  line-height: 1.5;
}

@media (max-width: 980px) {
  .cards-grid,
  .process-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .hero-stage {
    min-height: 390px;
    border-radius: var(--radius-lg);
  }

  .hero-content {
    padding: 28px 22px;
  }

  .compare-shell {
    padding: 18px;
  }

  .cards-grid,
  .process-strip {
    grid-template-columns: 1fr;
  }
}
</style>
