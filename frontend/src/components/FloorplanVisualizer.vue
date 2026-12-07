<script setup lang="ts">
import { computed, watch } from 'vue'
import { Info, X } from 'lucide-vue-next'

const props = defineProps<{
  code: string
  billingMode: string
  areaSqm?: number
  allowedRoomCodes: string[]
  priorityInstruction?: string
  selectedRooms: string[]
  roomNotes: Record<string, string>
}>()

const emit = defineEmits<{
  'update:selectedRooms': [roomIds: string[]]
  'update:roomNotes': [notes: Record<string, string>]
}>()

const area = computed(() => props.areaSqm ?? 90)
const isAreaService = computed(() => props.billingMode === 'AREA')

const sectionTitle = computed(() =>
  isAreaService.value ? '区域备注（免费，可多选）' : '优先区域（免费，可不选）'
)
const emptyStatusText = computed(() =>
  isAreaService.value ? '当前：暂无区域备注' : '当前：无特别偏好'
)

interface RoomRect {
  id: string
  name: string
  x: number
  y: number
  w: number
  h: number
}

const layoutTier = computed(() => {
  if (props.billingMode === 'TIME_PACKAGE') return '常见居家户型'
  if (area.value < 75) return '1 室 1 厅'
  if (area.value < 120) return '2 室 2 厅'
  if (area.value < 170) return '3 室 2 厅'
  return '4 室大平层'
})

const rooms = computed<RoomRect[]>(() => {
  if (props.billingMode === 'TIME_PACKAGE') {
    return [
      { id: 'living', name: '客餐厅', x: 24, y: 24, w: 162, h: 112 },
      { id: 'balcony', name: '阳台', x: 24, y: 140, w: 162, h: 36 },
      { id: 'bed1', name: '主卧', x: 192, y: 24, w: 144, h: 74 },
      { id: 'bed2', name: '次卧', x: 192, y: 102, w: 72, h: 74 },
      { id: 'kitchen', name: '厨房', x: 268, y: 102, w: 68, h: 36 },
      { id: 'bath', name: '卫浴', x: 268, y: 142, w: 68, h: 34 }
    ]
  }

  if (area.value < 75) {
    return [
      { id: 'living', name: '客餐厅', x: 24, y: 24, w: 184, h: 152 },
      { id: 'bed1', name: '主卧', x: 214, y: 24, w: 122, h: 92 },
      { id: 'kitchen', name: '厨房', x: 214, y: 122, w: 60, h: 54 },
      { id: 'bath', name: '卫浴', x: 278, y: 122, w: 58, h: 54 }
    ]
  }
  if (area.value < 120) {
    return [
      { id: 'living', name: '客餐厅', x: 24, y: 24, w: 162, h: 112 },
      { id: 'balcony', name: '阳台', x: 24, y: 140, w: 162, h: 36 },
      { id: 'bed1', name: '主卧', x: 192, y: 24, w: 144, h: 74 },
      { id: 'bed2', name: '次卧', x: 192, y: 102, w: 72, h: 74 },
      { id: 'kitchen', name: '厨房', x: 268, y: 102, w: 68, h: 36 },
      { id: 'bath', name: '卫浴', x: 268, y: 142, w: 68, h: 34 }
    ]
  }
  if (area.value < 170) {
    return [
      { id: 'living', name: '横厅', x: 24, y: 24, w: 156, h: 110 },
      { id: 'balcony', name: '景观阳台', x: 24, y: 138, w: 156, h: 38 },
      { id: 'bed1', name: '主卧套间', x: 186, y: 24, w: 150, h: 60 },
      { id: 'bed2', name: '次卧', x: 186, y: 88, w: 74, h: 46 },
      { id: 'study', name: '书房', x: 264, y: 88, w: 72, h: 46 },
      { id: 'kitchen', name: '厨房', x: 186, y: 138, w: 74, h: 38 },
      { id: 'bath', name: '双卫', x: 264, y: 138, w: 72, h: 38 }
    ]
  }
  return [
    { id: 'living', name: '大横厅', x: 24, y: 24, w: 144, h: 108 },
    { id: 'balcony', name: '双阳台', x: 24, y: 136, w: 144, h: 40 },
    { id: 'bed1', name: '主卧', x: 174, y: 24, w: 80, h: 66 },
    { id: 'bed2', name: '次卧 A', x: 258, y: 24, w: 78, h: 66 },
    { id: 'bed3', name: '次卧 B', x: 174, y: 94, w: 80, h: 42 },
    { id: 'study', name: '书房', x: 258, y: 94, w: 78, h: 42 },
    { id: 'kitchen', name: '中西厨', x: 174, y: 140, w: 80, h: 36 },
    { id: 'bath', name: '双卫', x: 258, y: 140, w: 78, h: 36 }
  ]
})

const allowedSet = computed(() => new Set(props.allowedRoomCodes))

const selectableRoomIds = computed(
  () => new Set(rooms.value.filter((r) => allowedSet.value.has(r.id)).map((r) => r.id))
)

const selectedSet = computed(() => new Set(props.selectedRooms))

const selectedRoomObjects = computed(() =>
  props.selectedRooms
    .map((id) => rooms.value.find((r) => r.id === id))
    .filter((r): r is RoomRect => Boolean(r))
)

const accentColor = computed(() => {
  if (props.code === 'DEEP') return '#AD5C2E'
  if (props.code === 'MOVE_IN') return '#304B73'
  return '#1B5E50'
})

// Prune rooms & notes that disappear after switching layout tier
watch(selectableRoomIds, (validIds) => {
  const kept = props.selectedRooms.filter((id) => validIds.has(id))
  if (kept.length !== props.selectedRooms.length) {
    emit('update:selectedRooms', kept)
    const nextNotes: Record<string, string> = {}
    for (const id of kept) {
      if (props.roomNotes[id]) nextNotes[id] = props.roomNotes[id]
    }
    emit('update:roomNotes', nextNotes)
  }
})

function onRoomClick(roomId: string) {
  if (!selectableRoomIds.value.has(roomId)) return

  if (isAreaService.value) {
    // Multi-select free room notes for DEEP / MOVE_IN
    if (selectedSet.value.has(roomId)) {
      const nextRooms = props.selectedRooms.filter((id) => id !== roomId)
      const nextNotes = { ...props.roomNotes }
      delete nextNotes[roomId]
      emit('update:selectedRooms', nextRooms)
      emit('update:roomNotes', nextNotes)
    } else {
      emit('update:selectedRooms', [...props.selectedRooms, roomId])
    }
  } else {
    // Single-select free priority room for DAILY
    if (selectedSet.value.has(roomId)) {
      emit('update:selectedRooms', [])
      emit('update:roomNotes', {})
    } else {
      const preserved = props.roomNotes[roomId] ? { [roomId]: props.roomNotes[roomId] } : {}
      emit('update:selectedRooms', [roomId])
      emit('update:roomNotes', preserved)
    }
  }
}

function removeRoom(roomId: string) {
  const nextRooms = props.selectedRooms.filter((id) => id !== roomId)
  const nextNotes = { ...props.roomNotes }
  delete nextNotes[roomId]
  emit('update:selectedRooms', nextRooms)
  emit('update:roomNotes', nextNotes)
}

function clearSelection() {
  emit('update:selectedRooms', [])
  emit('update:roomNotes', {})
}

function onNoteInput(roomId: string, e: Event) {
  const maxLen = isAreaService.value ? 60 : 120
  const value = (e.target as HTMLInputElement).value.slice(0, maxLen)
  emit('update:roomNotes', { ...props.roomNotes, [roomId]: value })
}
</script>

<template>
  <section class="viz-card">
    <div class="viz-head">
      <div class="viz-title-row">
        <span class="viz-title">{{ sectionTitle }}</span>
        <span class="viz-pill mono">
          {{ billingMode === 'TIME_PACKAGE' ? layoutTier : `${area} ㎡ · ${layoutTier}` }}
        </span>
      </div>

      <div class="viz-status">
        <template v-if="selectedRoomObjects.length > 0">
          <span class="selected-badge">
            {{
              selectedRoomObjects.length === 1
                ? `已选：${selectedRoomObjects[0].name} · 免费`
                : `已选 ${selectedRoomObjects.length} 处区域 · 免费`
            }}
          </span>
          <button type="button" class="clear-btn" @click="clearSelection">
            <X :size="13" />
            <span>{{ selectedRoomObjects.length > 1 ? '清空' : '取消' }}</span>
          </button>
        </template>
        <span v-else class="none-text">{{ emptyStatusText }}</span>
      </div>
    </div>

    <div class="svg-wrap">
      <svg viewBox="0 0 360 200" class="plan-svg" role="img" :aria-label="sectionTitle">
        <defs>
          <pattern id="blueprintGrid" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M 16 0 L 0 0 0 16" fill="none" stroke="rgba(23,28,30,0.05)" stroke-width="0.8" />
          </pattern>
        </defs>

        <rect width="360" height="200" rx="14" fill="#FAF8F4" />
        <rect width="360" height="200" rx="14" fill="url(#blueprintGrid)" />

        <rect
          x="18"
          y="18"
          width="324"
          height="164"
          rx="10"
          fill="none"
          :stroke="accentColor"
          stroke-opacity="0.2"
          stroke-width="1.4"
        />

        <g
          v-for="room in rooms"
          :key="room.id"
          class="room-group"
          :class="{
            selectable: selectableRoomIds.has(room.id),
            selected: selectedSet.has(room.id)
          }"
          :data-room-id="room.id"
          @click="onRoomClick(room.id)"
        >
          <rect
            :x="room.x"
            :y="room.y"
            :width="room.w"
            :height="room.h"
            rx="6"
            class="room-rect"
            :fill="selectedSet.has(room.id) ? accentColor : '#FFFFFF'"
            :fill-opacity="selectedSet.has(room.id) ? 0.16 : selectableRoomIds.has(room.id) ? 0.88 : 0.45"
            :stroke="accentColor"
            :stroke-opacity="selectedSet.has(room.id) ? 0.94 : selectableRoomIds.has(room.id) ? 0.3 : 0.12"
            :stroke-width="selectedSet.has(room.id) ? 1.9 : 1.1"
          />

          <circle
            v-if="selectedSet.has(room.id)"
            :cx="room.x + 11"
            :cy="room.y + 11"
            r="6"
            :fill="accentColor"
          />
          <path
            v-if="selectedSet.has(room.id)"
            :d="`M ${room.x + 8.3} ${room.y + 11} L ${room.x + 10.2} ${room.y + 13} L ${room.x + 13.8} ${room.y + 9.2}`"
            stroke="#FFFFFF"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            fill="none"
          />

          <text
            :x="room.x + room.w / 2"
            :y="room.y + room.h / 2 + 4"
            text-anchor="middle"
            class="room-label"
            :fill="
              selectedSet.has(room.id)
                ? accentColor
                : selectableRoomIds.has(room.id)
                  ? '#4E585F'
                  : '#9FA8AE'
            "
          >
            {{ room.name }}
          </text>
        </g>
      </svg>
    </div>

    <div v-if="priorityInstruction" class="instruction-bar">
      <Info :size="14" class="info-icon" />
      <span>{{ priorityInstruction }}</span>
    </div>

    <Transition name="page-fade">
      <div v-if="selectedRoomObjects.length > 0" class="notes-list">
        <div v-for="room in selectedRoomObjects" :key="room.id" class="note-box">
          <div class="note-head">
            <label :for="`note-${room.id}`" class="note-label">
              {{ room.name }}{{ isAreaService ? '备注（选填）' : '重点要求（选填）' }}
            </label>
            <div class="note-meta-right">
              <span class="note-counter mono">
                {{ (roomNotes[room.id] ?? '').length }}/{{ isAreaService ? 60 : 120 }}
              </span>
              <button
                v-if="isAreaService"
                type="button"
                class="note-remove"
                :aria-label="`移除${room.name}备注`"
                @click="removeRoom(room.id)"
              >
                <X :size="12" />
              </button>
            </div>
          </div>
          <input
            :id="`note-${room.id}`"
            :value="roomNotes[room.id] ?? ''"
            type="text"
            :maxlength="isAreaService ? 60 : 120"
            class="note-input"
            :placeholder="
              isAreaService
                ? `如：交单前请重点核对${room.name}边角、玻璃或台面`
                : '如：请留意灶台边缘或玻璃水渍（不增加时长或费用）'
            "
            @input="onNoteInput(room.id, $event)"
          />
        </div>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.viz-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  padding: 18px;
  box-shadow: var(--shadow-xs);
}

.viz-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.viz-title-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.viz-title {
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--ink-primary);
}

.viz-pill {
  font-size: 0.72rem;
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  background: var(--bg-surface-subtle);
  color: var(--ink-secondary);
}

.viz-status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.selected-badge {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--sage-600);
  background: var(--sage-100);
  padding: 3px 10px;
  border-radius: var(--radius-pill);
}

.clear-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas-elevated);
  font-size: 0.75rem;
  color: var(--ink-secondary);
}

.clear-btn:hover {
  border-color: var(--status-err);
  color: var(--status-err);
}

.none-text {
  font-size: 0.78rem;
  color: var(--ink-muted);
}

.svg-wrap {
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border-hairline);
}

.plan-svg {
  width: 100%;
  height: auto;
  display: block;
}

.room-group.selectable {
  cursor: pointer;
}

.room-group.selectable:hover .room-rect {
  fill-opacity: 0.22;
}

.room-rect {
  transition: all 220ms var(--ease-out-expo);
}

.room-label {
  font-size: 10.5px;
  font-weight: 600;
  pointer-events: none;
  transition: fill 180ms ease;
}

.instruction-bar {
  margin-top: 12px;
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-canvas-elevated);
  border: 1px solid var(--border-hairline);
  font-size: 0.8rem;
  color: var(--ink-secondary);
  line-height: 1.5;
}

.info-icon {
  color: var(--sage-600);
  flex-shrink: 0;
  margin-top: 2px;
}

.notes-list {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.note-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.note-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.note-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--ink-primary);
}

.note-meta-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.note-counter {
  font-size: 0.72rem;
  color: var(--ink-muted);
}

.note-remove {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas-elevated);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-muted);
}

.note-remove:hover {
  color: var(--status-err);
  border-color: var(--status-err);
}

.note-input {
  width: 100%;
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas-elevated);
  font-size: 0.86rem;
}

.note-input:focus {
  outline: none;
  border-color: var(--sage-600);
  background: var(--bg-surface);
}
</style>
