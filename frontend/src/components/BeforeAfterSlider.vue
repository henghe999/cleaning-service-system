<script setup lang="ts">
import { ref } from 'vue'
import { MoveHorizontal } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    beforeSrc: string
    afterSrc: string
    alt?: string
    initialPosition?: number
    aspectRatio?: string
  }>(),
  {
    alt: '保洁前后对比',
    initialPosition: 52,
    aspectRatio: '16 / 10'
  }
)

const position = ref(props.initialPosition)
const dragging = ref(false)
const frameEl = ref<HTMLElement | null>(null)

function updateFromClientX(clientX: number) {
  const el = frameEl.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const pct = ((clientX - rect.left) / rect.width) * 100
  position.value = Math.max(4, Math.min(96, pct))
}

function onPointerDown(e: PointerEvent) {
  dragging.value = true
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  updateFromClientX(e.clientX)
}

function onPointerMove(e: PointerEvent) {
  if (!dragging.value) return
  updateFromClientX(e.clientX)
}

function onPointerUp(e: PointerEvent) {
  if (!dragging.value) return
  dragging.value = false
  if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
    ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowLeft') {
    e.preventDefault()
    position.value = Math.max(4, position.value - 5)
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    position.value = Math.min(96, position.value + 5)
  }
}
</script>

<template>
  <div
    ref="frameEl"
    class="ba-frame"
    :class="{ dragging }"
    :style="{ aspectRatio }"
    tabindex="0"
    role="slider"
    :aria-label="alt"
    aria-valuemin="4"
    aria-valuemax="96"
    :aria-valuenow="Math.round(position)"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @keydown="onKeydown"
  >
    <img :src="afterSrc" :alt="`${alt} 清洁后`" class="ba-img" draggable="false" />

    <div
      class="ba-before-layer"
      :style="{ clipPath: `inset(0 ${(100 - position).toFixed(2)}% 0 0)` }"
    >
      <img :src="beforeSrc" :alt="`${alt} 清洁前`" class="ba-img" draggable="false" />
    </div>

    <span class="ba-pill left">清洁前</span>
    <span class="ba-pill right">清洁后</span>

    <div class="ba-divider" :style="{ left: `${position}%` }">
      <span class="ba-knob">
        <MoveHorizontal :size="16" />
      </span>
    </div>
  </div>
</template>

<style scoped>
.ba-frame {
  position: relative;
  width: 100%;
  border-radius: var(--radius-lg);
  overflow: hidden;
  user-select: none;
  touch-action: none;
  cursor: ew-resize;
  background: var(--bg-surface-muted);
  border: 1px solid var(--border-hairline);
}

.ba-frame:focus-visible {
  outline: 2px solid var(--sage-600);
  outline-offset: 2px;
}

.ba-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  pointer-events: none;
}

.ba-before-layer {
  position: absolute;
  inset: 0;
  will-change: clip-path;
}

.ba-pill {
  position: absolute;
  bottom: 14px;
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  font-size: 0.74rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #ffffff;
  background: rgba(20, 24, 27, 0.56);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.16);
  pointer-events: none;
}

.ba-pill.left {
  left: 14px;
}

.ba-pill.right {
  right: 14px;
  background: rgba(27, 94, 80, 0.78);
}

.ba-divider {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  transform: translateX(-50%);
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 0 18px rgba(0, 0, 0, 0.35);
  pointer-events: none;
}

.ba-knob {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.94);
  color: var(--ink-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
  transition: transform 160ms var(--ease-out-expo);
}

.ba-frame.dragging .ba-knob,
.ba-frame:hover .ba-knob {
  transform: translate(-50%, -50%) scale(1.08);
}
</style>
