<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Trash2,
  X
} from 'lucide-vue-next'
import { useCatalogStore } from '@/stores/catalog'
import type { TransportMode } from '@/types/catalog'

const catalogStore = useCatalogStore()
const router = useRouter()

const originInput = ref(catalogStore.directOrigin)
const expandedId = ref<string | null>(null)

watch(
  () => catalogStore.directOrigin,
  (val) => {
    originInput.value = val
  }
)

function applyTransport(mode: TransportMode) {
  catalogStore.setTransport(mode)
  if (mode === 'direct') {
    catalogStore.setDirectOrigin(originInput.value)
  }
  void catalogStore.loadServices({ force: true })
}

function applyOrigin() {
  catalogStore.setDirectOrigin(originInput.value)
  catalogStore.setTransport('direct')
  void catalogStore.loadServices({ force: true })
}

function quickJump(path: string) {
  catalogStore.toggleInspector(false)
  void router.push(path)
}

function formatJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer-backdrop">
      <div
        v-if="catalogStore.inspectorOpen"
        class="inspector-backdrop"
        @click.self="catalogStore.toggleInspector(false)"
      >
        <aside class="inspector-drawer" aria-label="接口调试">
          <div class="drawer-header">
            <div class="drawer-title-group">
              <Activity :size="17" class="accent-icon" />
              <h2 class="drawer-title">接口调试</h2>
            </div>
            <button
              type="button"
              class="icon-btn"
              aria-label="关闭"
              @click="catalogStore.toggleInspector(false)"
            >
              <X :size="17" />
            </button>
          </div>

          <div class="drawer-section">
            <div class="section-label">连接方式</div>
            <div class="mode-switch">
              <button
                type="button"
                class="mode-btn"
                :class="{ active: catalogStore.transport === 'proxy' }"
                @click="applyTransport('proxy')"
              >
                Vite 代理 (/api)
              </button>
              <button
                type="button"
                class="mode-btn"
                :class="{ active: catalogStore.transport === 'direct' }"
                @click="applyTransport('direct')"
              >
                CORS 直连
              </button>
            </div>

            <div v-if="catalogStore.transport === 'direct'" class="origin-row">
              <input
                v-model="originInput"
                type="url"
                class="origin-input mono"
                placeholder="http://127.0.0.1:8080"
                @keyup.enter="applyOrigin"
              />
              <button type="button" class="btn btn-dark btn-sm" @click="applyOrigin">
                应用
              </button>
            </div>
          </div>

          <div class="drawer-section">
            <div class="section-label">快捷路由</div>
            <div class="quick-grid">
              <button type="button" class="quick-chip" @click="quickJump('/services/DAILY')">
                <span>DAILY</span>
                <ExternalLink :size="12" />
              </button>
              <button type="button" class="quick-chip" @click="quickJump('/services/DEEP')">
                <span>DEEP</span>
                <ExternalLink :size="12" />
              </button>
              <button type="button" class="quick-chip" @click="quickJump('/services/MOVE_IN')">
                <span>MOVE_IN</span>
                <ExternalLink :size="12" />
              </button>
              <button
                type="button"
                class="quick-chip chip-warn"
                @click="quickJump('/services/UNKNOWN')"
              >
                <span>UNKNOWN (404)</span>
                <ExternalLink :size="12" />
              </button>
            </div>
          </div>

          <div class="drawer-log-section">
            <div class="log-head">
              <span class="section-label">请求日志 ({{ catalogStore.telemetryLog.length }})</span>
              <div class="log-actions">
                <button
                  type="button"
                  class="mini-btn"
                  @click="catalogStore.loadServices({ force: true })"
                >
                  <RefreshCw :size="12" />
                  刷新
                </button>
                <button type="button" class="mini-btn" @click="catalogStore.clearTelemetry()">
                  <Trash2 :size="12" />
                  清空
                </button>
              </div>
            </div>

            <div v-if="catalogStore.telemetryLog.length === 0" class="empty-log">暂无记录</div>

            <div v-else class="log-list">
              <div v-for="item in catalogStore.telemetryLog" :key="item.id" class="log-item">
                <button
                  type="button"
                  class="log-summary"
                  @click="expandedId = expandedId === item.id ? null : item.id"
                >
                  <span
                    class="status-badge mono"
                    :class="
                      item.ok
                        ? 'badge-ok'
                        : item.status === 404
                          ? 'badge-warn'
                          : 'badge-err'
                    "
                  >
                    <CheckCircle2 v-if="item.ok" :size="12" />
                    <AlertTriangle v-else :size="12" />
                    {{ item.status ?? 'ERR' }}
                  </span>
                  <span class="log-path mono">{{ item.path }}</span>
                  <span class="log-meta mono">{{ item.durationMs }}ms</span>
                </button>
                <div v-if="expandedId === item.id" class="log-detail">
                  <pre class="json-viewer mono">{{ formatJson(item.responsePreview) }}</pre>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.inspector-backdrop {
  position: fixed;
  inset: 0;
  z-index: 90;
  background: rgba(20, 24, 27, 0.32);
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: flex-end;
}

.inspector-drawer {
  width: min(440px, 100vw);
  height: 100%;
  background: var(--bg-canvas-elevated);
  border-left: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
}

.drawer-header {
  padding: 18px 20px;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border-hairline);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.drawer-title-group {
  display: flex;
  align-items: center;
  gap: 9px;
}

.accent-icon {
  color: var(--sage-600);
}

.drawer-title {
  margin: 0;
  font-size: 0.98rem;
  font-weight: 700;
}

.icon-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid var(--border-hairline);
  background: var(--bg-canvas-elevated);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-secondary);
}

.drawer-section {
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-hairline);
}

.section-label {
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--ink-muted);
  margin-bottom: 10px;
}

.mode-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.mode-btn {
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  font-size: 0.82rem;
  font-weight: 500;
}

.mode-btn.active {
  border-color: var(--sage-600);
  background: var(--sage-100);
  color: var(--sage-600);
  font-weight: 600;
}

.origin-row {
  margin-top: 10px;
  display: flex;
  gap: 8px;
}

.origin-input {
  flex: 1;
  padding: 7px 11px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  font-size: 0.8rem;
}

.btn-sm {
  padding: 7px 14px;
  font-size: 0.8rem;
}

.quick-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.quick-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  font-family: var(--font-mono);
  font-size: 0.74rem;
}

.quick-chip:hover {
  border-color: var(--sage-600);
  color: var(--sage-600);
}

.chip-warn {
  border-color: rgba(166, 99, 27, 0.3);
  background: var(--status-warn-bg);
  color: var(--status-warn);
}

.drawer-log-section {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 16px 20px 20px;
}

.log-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.log-head .section-label {
  margin-bottom: 0;
}

.log-actions {
  display: flex;
  gap: 6px;
}

.mini-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  font-size: 0.72rem;
  color: var(--ink-secondary);
}

.empty-log {
  padding: 24px;
  text-align: center;
  font-size: 0.8rem;
  color: var(--ink-muted);
  border: 1px dashed var(--border-subtle);
  border-radius: var(--radius-md);
}

.log-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.log-item {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.log-summary {
  width: 100%;
  border: 0;
  background: transparent;
  padding: 9px 11px;
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 0.72rem;
  font-weight: 600;
}

.badge-ok {
  background: var(--status-ok-bg);
  color: var(--status-ok);
}

.badge-warn {
  background: var(--status-warn-bg);
  color: var(--status-warn);
}

.badge-err {
  background: var(--status-err-bg);
  color: var(--status-err);
}

.log-path {
  font-size: 0.78rem;
  color: var(--ink-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.log-meta {
  font-size: 0.72rem;
  color: var(--ink-muted);
}

.log-detail {
  padding: 10px 12px;
  background: #171c1e;
  color: #e6ecea;
}

.json-viewer {
  margin: 0;
  font-size: 0.73rem;
  line-height: 1.5;
  overflow-x: auto;
  max-height: 220px;
}

.drawer-backdrop-enter-active,
.drawer-backdrop-leave-active {
  transition: opacity 200ms ease;
}

.drawer-backdrop-enter-active .inspector-drawer,
.drawer-backdrop-leave-active .inspector-drawer {
  transition: transform 260ms var(--ease-out-expo);
}

.drawer-backdrop-enter-from,
.drawer-backdrop-leave-to {
  opacity: 0;
}

.drawer-backdrop-enter-from .inspector-drawer,
.drawer-backdrop-leave-to .inspector-drawer {
  transform: translateX(100%);
}
</style>
