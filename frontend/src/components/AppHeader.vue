<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { Search } from 'lucide-vue-next'
import BrandLogo from '@/components/BrandLogo.vue'
import { useCatalogStore } from '@/stores/catalog'

defineEmits<{
  'open-palette': []
}>()

const route = useRoute()
const catalogStore = useCatalogStore()

const statusMeta = computed(() => {
  switch (catalogStore.connectionStatus) {
    case 'connected':
      return {
        dotClass: 'dot-ok',
        label: catalogStore.latestLatencyMs ? `在线 · ${catalogStore.latestLatencyMs}ms` : '在线'
      }
    case 'offline':
      return { dotClass: 'dot-err', label: '未连接' }
    case 'checking':
      return { dotClass: 'dot-warn', label: '连接中' }
    default:
      return { dotClass: 'dot-idle', label: '接口' }
  }
})
</script>

<template>
  <header class="site-header">
    <div class="container header-inner">
      <RouterLink to="/" class="brand">
        <BrandLogo :size="38" />
        <span class="brand-wordmark">
          <span class="brand-name serif">净居清筑</span>
          <span class="brand-en">JINGJU ATELIER</span>
        </span>
      </RouterLink>

      <nav class="main-nav" aria-label="主导航">
        <RouterLink to="/" class="nav-link" :class="{ active: route.name === 'home' }">
          服务目录
        </RouterLink>
        <RouterLink
          to="/verification"
          class="nav-link"
          :class="{ active: route.name === 'verification' }"
        >
          联调自检
        </RouterLink>
      </nav>

      <div class="right-tools">
        <button type="button" class="cmd-trigger" @click="$emit('open-palette')">
          <Search :size="13" />
          <kbd class="mono">Ctrl K</kbd>
        </button>

        <button
          type="button"
          class="telemetry-pill"
          :class="statusMeta.dotClass"
          @click="catalogStore.toggleInspector()"
        >
          <span class="status-dot" />
          <span class="pill-text">{{ statusMeta.label }}</span>
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  height: var(--header-height);
  background: rgba(247, 245, 240, 0.86);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--border-hairline);
}

.header-inner {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
}

.brand:hover :deep(.sun-pearl) {
  transform: scale(1.22) translate(1px, -1px);
}

.brand:hover :deep(.ribbon-arc) {
  transform: translateX(1.5px);
}

.brand-wordmark {
  display: flex;
  flex-direction: column;
  line-height: 1.1;
}

.brand-name {
  font-size: 1.08rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.brand-en {
  margin-top: 2px;
  font-size: 0.58rem;
  font-weight: 600;
  letter-spacing: 0.22em;
  color: var(--ink-muted);
}

.main-nav {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid var(--border-hairline);
}

.nav-link {
  padding: 6px 15px;
  border-radius: var(--radius-pill);
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--ink-secondary);
  transition: all var(--duration-fast) ease;
}

.nav-link:hover {
  color: var(--ink-primary);
}

.nav-link.active {
  color: #ffffff;
  background: var(--bg-ink-surface);
}

.right-tools {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.cmd-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--ink-muted);
  font-size: 0.74rem;
}

.cmd-trigger:hover {
  border-color: var(--border-strong);
  color: var(--ink-primary);
}

.telemetry-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 13px;
  border-radius: var(--radius-pill);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  font-size: 0.78rem;
  font-weight: 500;
  color: var(--ink-secondary);
  transition: border-color var(--duration-fast) ease;
}

.telemetry-pill:hover {
  border-color: var(--border-strong);
  color: var(--ink-primary);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.dot-ok .status-dot {
  background: var(--status-ok);
  box-shadow: 0 0 0 3px rgba(25, 122, 86, 0.16);
}

.dot-err .status-dot {
  background: var(--status-err);
  box-shadow: 0 0 0 3px rgba(194, 59, 51, 0.16);
}

.dot-warn .status-dot {
  background: var(--status-warn);
}

.dot-idle .status-dot {
  background: var(--ink-muted);
}

@media (max-width: 680px) {
  .cmd-trigger {
    display: none;
  }
}

@media (max-width: 520px) {
  .pill-text {
    display: none;
  }

  .telemetry-pill {
    padding: 8px;
  }
}
</style>
