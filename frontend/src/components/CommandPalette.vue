<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  Activity,
  ArrowRight,
  FlaskConical,
  Home,
  Search,
  Sparkles,
  TriangleAlert
} from 'lucide-vue-next'
import { useCatalogStore } from '@/stores/catalog'

const router = useRouter()
const catalogStore = useCatalogStore()

const open = ref(false)
const query = ref('')
const activeIndex = ref(0)
const inputEl = ref<HTMLInputElement | null>(null)

interface PaletteItem {
  id: string
  title: string
  meta: string
  group: string
  icon: typeof Home
  run: () => void
}

const items = computed<PaletteItem[]>(() => {
  const serviceItems: PaletteItem[] = catalogStore.services.map((s) => ({
    id: `svc-${s.code}`,
    title: s.name,
    meta: `${s.code} · ${s.billingMode === 'TIME_PACKAGE' ? '按时长套餐' : '按面积'}`,
    group: '服务项目',
    icon: Sparkles,
    run: () => void router.push(`/services/${s.code}`)
  }))

  return [
    ...serviceItems,
    {
      id: 'nav-home',
      title: '服务目录首页',
      meta: '/',
      group: '导航',
      icon: Home,
      run: () => void router.push('/')
    },
    {
      id: 'nav-lab',
      title: '联调自检',
      meta: '/verification',
      group: '调试',
      icon: FlaskConical,
      run: () => void router.push('/verification')
    },
    {
      id: 'test-404',
      title: '测试无效编码 UNKNOWN',
      meta: '404 SERVICE_NOT_FOUND',
      group: '调试',
      icon: TriangleAlert,
      run: () => void router.push('/services/UNKNOWN')
    },
    {
      id: 'open-inspector',
      title: '打开接口调试抽屉',
      meta: catalogStore.activeEndpointLabel,
      group: '调试',
      icon: Activity,
      run: () => catalogStore.toggleInspector(true)
    }
  ]
})

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return items.value
  return items.value.filter(
    (item) => item.title.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q)
  )
})

watch(filtered, () => {
  activeIndex.value = 0
})

watch(open, async (val) => {
  if (val) {
    query.value = ''
    activeIndex.value = 0
    await nextTick()
    inputEl.value?.focus()
  }
})

function execute(item: PaletteItem) {
  open.value = false
  item.run()
}

function onKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    open.value = !open.value
    return
  }
  if (!open.value) return
  if (e.key === 'Escape') {
    open.value = false
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    activeIndex.value = (activeIndex.value + 1) % Math.max(1, filtered.value.length)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    activeIndex.value =
      (activeIndex.value - 1 + Math.max(1, filtered.value.length)) %
      Math.max(1, filtered.value.length)
  } else if (e.key === 'Enter' && filtered.value[activeIndex.value]) {
    e.preventDefault()
    execute(filtered.value[activeIndex.value])
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

defineExpose({
  openPalette: () => {
    open.value = true
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition name="page-fade">
      <div v-if="open" class="palette-backdrop" @click.self="open = false">
        <div class="palette-box" role="dialog" aria-label="快捷命令面板">
          <div class="search-row">
            <Search :size="16" class="search-icon" />
            <input
              ref="inputEl"
              v-model="query"
              type="text"
              class="search-input"
              placeholder="搜索服务、路由或联调操作..."
            />
            <kbd class="kbd">ESC</kbd>
          </div>

          <div class="results-list">
            <button
              v-for="(item, idx) in filtered"
              :key="item.id"
              type="button"
              class="result-row"
              :class="{ active: idx === activeIndex }"
              @mouseenter="activeIndex = idx"
              @click="execute(item)"
            >
              <component :is="item.icon" :size="15" class="row-icon" />
              <span class="row-title">{{ item.title }}</span>
              <span class="row-meta mono">{{ item.meta }}</span>
              <ArrowRight :size="14" class="row-arrow" />
            </button>

            <div v-if="filtered.length === 0" class="no-match">无匹配项</div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.palette-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(20, 24, 27, 0.38);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 12vh 16px 24px;
}

.palette-box {
  width: min(540px, 100%);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.search-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-hairline);
}

.search-icon {
  color: var(--ink-muted);
}

.search-input {
  flex: 1;
  border: 0;
  background: transparent;
  font-size: 0.94rem;
  outline: none;
}

.kbd {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  padding: 2px 6px;
  border-radius: 5px;
  background: var(--bg-surface-subtle);
  color: var(--ink-muted);
  border: 1px solid var(--border-hairline);
}

.results-list {
  padding: 8px;
  max-height: 340px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.result-row {
  width: 100%;
  border: 0;
  background: transparent;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
}

.result-row.active {
  background: var(--sage-100);
}

.row-icon {
  color: var(--sage-600);
  flex-shrink: 0;
}

.row-title {
  font-size: 0.88rem;
  font-weight: 500;
  color: var(--ink-primary);
}

.row-meta {
  margin-left: auto;
  font-size: 0.72rem;
  color: var(--ink-muted);
}

.row-arrow {
  color: var(--sage-600);
  opacity: 0;
  transition: opacity 140ms ease;
}

.result-row.active .row-arrow {
  opacity: 1;
}

.no-match {
  padding: 24px;
  text-align: center;
  font-size: 0.84rem;
  color: var(--ink-muted);
}
</style>
