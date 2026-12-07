<script setup lang="ts">
import { computed, ref } from 'vue'
import { AlertTriangle, CheckCircle2, Crown, Users } from 'lucide-vue-next'

interface BusyBlock {
  start: number
  end: number
  label: string
}

interface CleanerRow {
  id: string
  name: string
  role: '负责人' | '组员'
  busy: BusyBlock[]
}

const HOURS = [8, 10, 12, 14, 16, 18]
const START_HOUR = 8
const TOTAL_HOURS = 10

const SLOTS = [
  { id: '09', label: '09:00–12:00', start: 9, end: 12 },
  { id: '11', label: '11:00–14:00', start: 11, end: 14 },
  { id: '13', label: '13:00–16:00', start: 13, end: 16 },
  { id: '15', label: '15:00–18:00', start: 15, end: 18 }
]

const cleaners: CleanerRow[] = [
  {
    id: 'c1',
    name: '林师傅',
    role: '负责人',
    busy: [{ start: 16, end: 18, label: '日常保洁' }]
  },
  {
    id: 'c2',
    name: '陈师傅',
    role: '组员',
    busy: [{ start: 10.5, end: 12.5, label: '深度保洁' }]
  },
  {
    id: 'c3',
    name: '周师傅',
    role: '组员',
    busy: [{ start: 8.5, end: 10.5, label: '日常保洁' }]
  }
]

const selectedTeam = ref<string[]>(['c1', 'c2'])
const selectedSlotId = ref('13')
const flashConflict = ref(false)

const currentSlot = computed(() => SLOTS.find((s) => s.id === selectedSlotId.value) ?? SLOTS[2])

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd
}

const evaluation = computed(() => {
  const slot = currentSlot.value
  const conflicts: string[] = []
  for (const id of selectedTeam.value) {
    const cleaner = cleaners.find((c) => c.id === id)
    if (!cleaner) continue
    if (cleaner.busy.some((b) => overlaps(slot.start, slot.end, b.start, b.end))) {
      conflicts.push(cleaner.name)
    }
  }
  return {
    ok: conflicts.length === 0 && selectedTeam.value.length >= 2,
    conflicts
  }
})

function selectSlot(id: string) {
  selectedSlotId.value = id
  const next = SLOTS.find((s) => s.id === id)
  if (!next) return
  const hasConflict = selectedTeam.value.some((cid) => {
    const cleaner = cleaners.find((c) => c.id === cid)
    return cleaner?.busy.some((b) => overlaps(next.start, next.end, b.start, b.end))
  })
  if (hasConflict) {
    flashConflict.value = true
    setTimeout(() => {
      flashConflict.value = false
    }, 480)
  }
}

function toggleMember(id: string) {
  if (id === 'c1') return
  if (selectedTeam.value.includes(id)) {
    if (selectedTeam.value.length > 2) {
      selectedTeam.value = selectedTeam.value.filter((x) => x !== id)
    }
  } else {
    selectedTeam.value = [...selectedTeam.value, id]
  }
}

function pct(hour: number): string {
  return `${((hour - START_HOUR) / TOTAL_HOURS) * 100}%`
}

function widthPct(start: number, end: number): string {
  return `${((end - start) / TOTAL_HOURS) * 100}%`
}
</script>

<template>
  <section class="sandbox-card" :class="{ shake: flashConflict }">
    <div class="sandbox-head">
      <div class="head-left">
        <Users :size="17" class="head-icon" />
        <h2 class="serif sandbox-title">多人排班原子校验</h2>
        <span class="tag tag-slate">开荒调度演示</span>
      </div>

      <div class="slot-pills">
        <button
          v-for="slot in SLOTS"
          :key="slot.id"
          type="button"
          class="slot-btn mono"
          :class="{ active: selectedSlotId === slot.id }"
          @click="selectSlot(slot.id)"
        >
          {{ slot.label }}
        </button>
      </div>
    </div>

    <div class="timeline-board">
      <div class="axis-row">
        <div class="axis-spacer" />
        <div class="axis-track">
          <span v-for="h in HOURS" :key="h" class="axis-tick mono">{{ h }}:00</span>
        </div>
      </div>

      <div
        v-for="row in cleaners"
        :key="row.id"
        class="cleaner-row"
        :class="{ inactive: !selectedTeam.includes(row.id) }"
      >
        <button
          type="button"
          class="cleaner-meta"
          :class="{ pinned: row.id === 'c1' }"
          @click="toggleMember(row.id)"
        >
          <span class="c-name">
            <Crown v-if="row.role === '负责人'" :size="12" class="crown" />
            {{ row.name }}
          </span>
          <span class="c-role">{{ selectedTeam.includes(row.id) ? row.role : '未入选' }}</span>
        </button>

        <div class="track-lane">
          <div
            v-for="(block, i) in row.busy"
            :key="i"
            class="busy-block"
            :style="{ left: pct(block.start), width: widthPct(block.start, block.end) }"
          >
            <span>{{ block.label }}</span>
          </div>

          <div
            v-if="selectedTeam.includes(row.id)"
            class="candidate-block"
            :class="evaluation.ok ? 'is-ok' : 'is-conflict'"
            :style="{
              left: pct(currentSlot.start),
              width: widthPct(currentSlot.start, currentSlot.end)
            }"
          >
            <span>{{ evaluation.ok ? '整组锁定' : '冲突回滚' }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="sandbox-status" :class="evaluation.ok ? 'ok' : 'err'">
      <CheckCircle2 v-if="evaluation.ok" :size="16" />
      <AlertTriangle v-else :size="16" />
      <span v-if="evaluation.ok">
        {{ selectedTeam.length }} 人共同满足 {{ currentSlot.label }}，整组排班可保存
      </span>
      <span v-else>
        {{ evaluation.conflicts.join('、') }} 时段冲突，全组排班原子回滚（其余成员不单独占用）
      </span>
    </div>
  </section>
</template>

<style scoped>
.sandbox-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-xl);
  padding: 24px 26px;
  box-shadow: var(--shadow-sm);
}

.sandbox-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.head-left {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.head-icon {
  color: var(--slate-600);
}

.sandbox-title {
  margin: 0;
  font-size: 1.2rem;
}

.slot-pills {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.slot-btn {
  padding: 6px 11px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas-elevated);
  font-size: 0.74rem;
  color: var(--ink-secondary);
  transition: all var(--duration-fast) ease;
}

.slot-btn:hover {
  border-color: var(--border-strong);
  color: var(--ink-primary);
}

.slot-btn.active {
  background: var(--bg-ink-surface);
  color: #ffffff;
  border-color: var(--bg-ink-surface);
}

.timeline-board {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.axis-row {
  display: grid;
  grid-template-columns: 112px 1fr;
  gap: 12px;
}

.axis-track {
  display: flex;
  justify-content: space-between;
  padding: 0 2px;
}

.axis-tick {
  font-size: 0.7rem;
  color: var(--ink-muted);
}

.cleaner-row {
  display: grid;
  grid-template-columns: 112px 1fr;
  gap: 12px;
  align-items: center;
  transition: opacity 200ms ease;
}

.cleaner-row.inactive {
  opacity: 0.45;
}

.cleaner-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 7px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background: var(--bg-canvas-elevated);
  text-align: left;
}

.cleaner-meta:not(.pinned):hover {
  border-color: var(--slate-500);
}

.cleaner-meta.pinned {
  cursor: default;
}

.c-name {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--ink-primary);
}

.crown {
  color: var(--terracotta-600);
}

.c-role {
  font-size: 0.7rem;
  color: var(--ink-muted);
}

.track-lane {
  position: relative;
  height: 44px;
  border-radius: var(--radius-sm);
  background:
    repeating-linear-gradient(
      90deg,
      transparent,
      transparent calc(20% - 1px),
      rgba(23, 28, 30, 0.05) calc(20% - 1px),
      rgba(23, 28, 30, 0.05) 20%
    ),
    var(--bg-canvas-elevated);
  border: 1px solid var(--border-hairline);
  overflow: hidden;
}

.busy-block {
  position: absolute;
  top: 6px;
  bottom: 6px;
  border-radius: 7px;
  background: var(--bg-surface-muted);
  border: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.72rem;
  color: var(--ink-secondary);
  white-space: nowrap;
  overflow: hidden;
}

.candidate-block {
  position: absolute;
  top: 5px;
  bottom: 5px;
  border-radius: 7px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.74rem;
  font-weight: 600;
  transition:
    left 320ms var(--ease-out-expo),
    width 320ms var(--ease-out-expo),
    background-color 200ms ease,
    border-color 200ms ease;
}

.candidate-block.is-ok {
  background: rgba(27, 94, 80, 0.16);
  border: 1.5px solid var(--sage-600);
  color: var(--sage-600);
}

.candidate-block.is-conflict {
  background: repeating-linear-gradient(
    -45deg,
    rgba(194, 59, 51, 0.14),
    rgba(194, 59, 51, 0.14) 6px,
    rgba(194, 59, 51, 0.05) 6px,
    rgba(194, 59, 51, 0.05) 12px
  );
  border: 1.5px dashed var(--status-err);
  color: var(--status-err);
}

.sandbox-status {
  margin-top: 16px;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.83rem;
  font-weight: 500;
}

.sandbox-status.ok {
  background: var(--status-ok-bg);
  color: var(--status-ok);
}

.sandbox-status.err {
  background: var(--status-err-bg);
  color: var(--status-err);
}

.shake {
  animation: microShake 360ms ease;
}

@keyframes microShake {
  25% {
    transform: translateX(-3px);
  }
  50% {
    transform: translateX(3px);
  }
  75% {
    transform: translateX(-2px);
  }
}

@media (max-width: 640px) {
  .sandbox-card {
    padding: 18px;
  }

  .axis-row,
  .cleaner-row {
    grid-template-columns: 82px 1fr;
    gap: 8px;
  }
}
</style>
