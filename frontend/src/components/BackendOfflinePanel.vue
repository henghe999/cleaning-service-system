<script setup lang="ts">
import { RefreshCw, ServerOff, Settings2 } from 'lucide-vue-next'
import type { CatalogApiError } from '@/types/catalog'
import { useCatalogStore } from '@/stores/catalog'

defineProps<{
  error: CatalogApiError
  retrying?: boolean
}>()

defineEmits<{
  retry: []
}>()

const catalogStore = useCatalogStore()
</script>

<template>
  <section class="offline-card reveal" role="alert">
    <div class="offline-icon">
      <ServerOff :size="24" />
    </div>

    <div class="offline-content">
      <h3 class="serif offline-title">无法连接到后端服务</h3>
      <p class="offline-desc">
        请确认已启动 <code>backend/start.cmd</code>，若更换了端口可在接口设置中切换。
      </p>

      <div class="offline-actions">
        <button type="button" class="btn btn-primary" :disabled="retrying" @click="$emit('retry')">
          <RefreshCw :size="15" :class="{ spin: retrying }" />
          <span>{{ retrying ? '重试中...' : '重新连接' }}</span>
        </button>
        <button
          type="button"
          class="btn btn-secondary"
          @click="catalogStore.toggleInspector(true)"
        >
          <Settings2 :size="15" />
          <span>端口设置</span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.offline-card {
  display: flex;
  align-items: center;
  gap: 20px;
  background: var(--bg-surface);
  border: 1px solid rgba(194, 59, 51, 0.22);
  border-radius: var(--radius-lg);
  padding: 26px 28px;
  box-shadow: var(--shadow-sm);
}

.offline-icon {
  width: 50px;
  height: 50px;
  border-radius: 15px;
  background: var(--status-err-bg);
  color: var(--status-err);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.offline-title {
  margin: 0 0 4px;
  font-size: 1.24rem;
}

.offline-desc {
  margin: 0;
  color: var(--ink-secondary);
  font-size: 0.9rem;
}

.offline-desc code {
  background: var(--bg-surface-subtle);
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 0.82rem;
}

.offline-actions {
  margin-top: 16px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.spin {
  animation: rotate 900ms linear infinite;
}

@keyframes rotate {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 640px) {
  .offline-card {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
