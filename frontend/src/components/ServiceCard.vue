<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowUpRight, Clock, Layers, Users } from 'lucide-vue-next'
import type { ServiceType } from '@/types/catalog'
import { getServiceMedia, getServicePresentation } from '@/composables/useServiceMeta'
import ServiceArtwork from './ServiceArtwork.vue'

const props = defineProps<{
  service: ServiceType
  index?: number
}>()

const meta = computed(() => getServicePresentation(props.service))
const media = computed(() => getServiceMedia(props.service.code))

const billingIcon = computed(() => {
  if (props.service.code === 'MOVE_IN') return Users
  if (props.service.billingMode === 'TIME_PACKAGE') return Clock
  return Layers
})

const cardEl = ref<HTMLElement | null>(null)
const tiltStyle = ref<Record<string, string>>({})

function onPointerMove(e: PointerEvent) {
  const el = cardEl.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const px = (e.clientX - rect.left) / rect.width
  const py = (e.clientY - rect.top) / rect.height
  const rx = (0.5 - py) * 4.5
  const ry = (px - 0.5) * 5.5
  tiltStyle.value = {
    '--mx': `${(px * 100).toFixed(1)}%`,
    '--my': `${(py * 100).toFixed(1)}%`,
    transform: `perspective(960px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-5px)`
  }
}

function onPointerLeave() {
  tiltStyle.value = {}
}
</script>

<template>
  <RouterLink
    :to="{ name: 'service-detail', params: { code: service.code } }"
    class="service-card reveal"
    :class="`accent-${meta.accent}`"
    :style="[{ animationDelay: `${(index ?? 0) * 80}ms` }, tiltStyle]"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
  >
    <div ref="cardEl" class="card-surface">
      <div class="card-media">
        <img
          v-if="media"
          :src="media.cover"
          :alt="service.name"
          class="cover-photo"
          loading="lazy"
        />
        <ServiceArtwork v-else :code="service.code" />

        <div class="media-scrim" aria-hidden="true" />

        <span class="glass-badge">
          <component :is="billingIcon" :size="13" />
          {{ meta.billingLabel }}
        </span>

        <span class="media-arrow" aria-hidden="true">
          <ArrowUpRight :size="17" />
        </span>
      </div>

      <div class="card-body">
        <div class="card-heading">
          <h3 class="card-title serif">{{ service.name }}</h3>
          <span class="code-text mono">{{ service.code }}</span>
        </div>

        <p class="card-desc">{{ service.description }}</p>

        <div class="card-footer">
          <span class="dispatch-tag">{{ meta.dispatchBadge }}</span>
          <span class="cta-text">
            查看详情
            <ArrowUpRight :size="14" />
          </span>
        </div>
      </div>
    </div>
  </RouterLink>
</template>

<style scoped>
.service-card {
  display: block;
  border-radius: var(--radius-lg);
  transition: transform 260ms var(--ease-out-expo);
  will-change: transform;
}

.card-surface {
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  transition:
    box-shadow var(--duration-base) var(--ease-out-expo),
    border-color var(--duration-base) ease;
}

.service-card:hover .card-surface {
  box-shadow: var(--shadow-lg);
  border-color: var(--border-subtle);
}

.card-media {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: var(--bg-surface-muted);
}

.cover-photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 700ms var(--ease-out-expo);
}

.service-card:hover .cover-photo {
  transform: scale(1.06);
}

.media-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    rgba(20, 24, 27, 0.24) 0%,
    transparent 38%,
    rgba(20, 24, 27, 0.14) 100%
  );
  pointer-events: none;
}

.glass-badge {
  position: absolute;
  top: 14px;
  left: 14px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  font-size: 0.75rem;
  font-weight: 600;
  color: #ffffff;
  background: rgba(20, 24, 27, 0.52);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.18);
}

.media-arrow {
  position: absolute;
  top: 14px;
  right: 14px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(8px);
  color: var(--ink-primary);
  transition:
    transform 240ms var(--ease-out-expo),
    background-color 200ms ease,
    color 200ms ease;
}

.accent-sage:hover .media-arrow {
  background: var(--sage-600);
  color: #ffffff;
  transform: scale(1.06);
}

.accent-terracotta:hover .media-arrow {
  background: var(--terracotta-600);
  color: #ffffff;
  transform: scale(1.06);
}

.accent-slate:hover .media-arrow {
  background: var(--slate-600);
  color: #ffffff;
  transform: scale(1.06);
}

.card-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 20px 20px 18px;
  gap: 10px;
}

.card-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.card-title {
  margin: 0;
  font-size: 1.32rem;
  font-weight: 700;
  color: var(--ink-primary);
}

.code-text {
  font-size: 0.72rem;
  color: var(--ink-muted);
}

.card-desc {
  margin: 0;
  font-size: 0.91rem;
  color: var(--ink-secondary);
  line-height: 1.65;
  min-height: 3.1em;
}

.card-footer {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid var(--border-hairline);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.dispatch-tag {
  font-size: 0.78rem;
  color: var(--ink-muted);
}

.cta-text {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--sage-600);
}

.accent-terracotta .cta-text {
  color: var(--terracotta-600);
}

.accent-slate .cta-text {
  color: var(--slate-600);
}
</style>
