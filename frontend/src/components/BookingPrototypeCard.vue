<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  AlertCircle,
  Calculator,
  Check,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  Users,
  X
} from 'lucide-vue-next'
import { useCatalogStore } from '@/stores/catalog'
import {
  CatalogApiError,
  getRoomLabel,
  type PricingExtraOption,
  type QuoteExtraInput,
  type QuoteRequest,
  type QuoteResponse,
  type ServicePricing,
  type ServiceType
} from '@/types/catalog'
import { getServicePresentation } from '@/composables/useServiceMeta'

const props = defineProps<{
  service: ServiceType
  pricing: ServicePricing | null
  pricingLoading?: boolean
  pricingError?: CatalogApiError | null
  areaSqm?: number
  selectedRooms: string[]
  roomNotes: Record<string, string>
}>()

const emit = defineEmits<{
  'update:areaSqm': [value: number]
  'clear-priority': []
  'retry-pricing': []
}>()

const catalogStore = useCatalogStore()
const meta = computed(() => getServicePresentation(props.service))
const isAreaService = computed(() => props.service.billingMode === 'AREA')
const priorityFieldName = computed(() => (isAreaService.value ? '区域备注' : '优先区域'))
const emptyPriorityText = computed(() => (isAreaService.value ? '暂无备注' : '无特别偏好'))

const selectedPackageCode = ref<string>('')
const areaInputText = ref<string>(String(props.areaSqm ?? 90))
const selectedExtras = ref<Record<string, number>>({})
const quoteLoading = ref(false)
const quoteResult = ref<QuoteResponse | null>(null)
const quoteError = ref<CatalogApiError | null>(null)

let quoteController: AbortController | null = null
let quoteSeq = 0

function formatMoney(val: number): string {
  return val.toFixed(2)
}

function invalidateQuote() {
  quoteSeq += 1
  if (quoteController) {
    quoteController.abort()
    quoteController = null
  }
  quoteLoading.value = false
  quoteResult.value = null
  quoteError.value = null
}

// Reset all selections when switching services
watch(
  () => props.service.code,
  () => {
    invalidateQuote()
    selectedPackageCode.value = ''
    selectedExtras.value = {}
    areaInputText.value = '90'
    emit('update:areaSqm', 90)
  }
)

// Initialize package & reset add-ons when fresh pricing loads
watch(
  () => props.pricing,
  (next) => {
    invalidateQuote()
    selectedExtras.value = {}
    if (next?.billingMode === 'TIME_PACKAGE' && next.packages.length > 0) {
      selectedPackageCode.value = next.packages[0].code
    } else {
      selectedPackageCode.value = ''
    }
  },
  { immediate: true }
)

const selectedSummaryItems = computed(() =>
  props.selectedRooms.map((id) => ({
    id,
    label: getRoomLabel(id),
    note: (props.roomNotes[id] ?? '').trim()
  }))
)

// Invalidate stale quote whenever room selections or notes change
watch(
  () => [props.selectedRooms, props.roomNotes],
  () => {
    if (quoteResult.value || quoteError.value || quoteLoading.value) {
      invalidateQuote()
    }
  },
  { deep: true }
)

function selectPackage(code: string) {
  if (selectedPackageCode.value === code) return
  selectedPackageCode.value = code
  invalidateQuote()
}

function onSliderChange(val: number) {
  areaInputText.value = String(val)
  emit('update:areaSqm', val)
  invalidateQuote()
}

function onAreaInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  areaInputText.value = raw
  invalidateQuote()
  const num = Number(raw)
  if (Number.isFinite(num) && num > 0 && num <= 1000) {
    emit('update:areaSqm', num)
  }
}

function isExtraSelected(code: string): boolean {
  return Object.prototype.hasOwnProperty.call(selectedExtras.value, code)
}

function toggleExtra(extra: PricingExtraOption) {
  if (extra.included) return
  const next = { ...selectedExtras.value }
  if (Object.prototype.hasOwnProperty.call(next, extra.code)) {
    delete next[extra.code]
  } else {
    next[extra.code] = 1
  }
  selectedExtras.value = next
  invalidateQuote()
}

function adjustExtraQty(code: string, delta: number) {
  const current = selectedExtras.value[code]
  if (typeof current !== 'number') return
  const updated = Math.max(1, Math.min(9, current + delta))
  if (updated === current) return
  selectedExtras.value = { ...selectedExtras.value, [code]: updated }
  invalidateQuote()
}

const activeExtrasPayload = computed<QuoteExtraInput[]>(() => {
  if (!props.pricing) return []
  const allowedIncludedMap = new Map(props.pricing.extras.map((e) => [e.code, e.included]))
  const list: QuoteExtraInput[] = []
  for (const [code, qty] of Object.entries(selectedExtras.value)) {
    if (allowedIncludedMap.get(code) === true) continue
    if (qty >= 1 && qty <= 9) {
      list.push({ code, quantity: qty })
    }
  }
  return list
})

function buildQuotePayload(): QuoteRequest | null {
  const shared: {
    priorityRoom?: string
    priorityNote?: string
    extras?: QuoteExtraInput[]
  } = {}

  if (props.selectedRooms.length === 1) {
    const onlyId = props.selectedRooms[0]
    shared.priorityRoom = onlyId
    const note = (props.roomNotes[onlyId] ?? '').trim()
    if (note.length > 0) {
      shared.priorityNote = note.slice(0, 120)
    }
  } else if (props.selectedRooms.length > 1) {
    shared.priorityRoom = props.selectedRooms[0]
    const combined = props.selectedRooms
      .map((id) => {
        const label = getRoomLabel(id)
        const note = (props.roomNotes[id] ?? '').trim()
        return note ? `${label}：${note}` : label
      })
      .join('；')
      .slice(0, 120)
    if (combined.length > 0) {
      shared.priorityNote = combined
    }
  }

  if (activeExtrasPayload.value.length > 0) {
    shared.extras = activeExtrasPayload.value
  }

  if (props.service.billingMode === 'TIME_PACKAGE') {
    return {
      packageCode: selectedPackageCode.value,
      ...shared
    }
  }

  const trimmedArea = areaInputText.value.trim()
  const numericArea = trimmedArea === '' ? Number.NaN : Number(trimmedArea)
  if (!Number.isFinite(numericArea)) {
    return null
  }
  return {
    area: numericArea,
    ...shared
  }
}

async function submitQuote() {
  const mySeq = ++quoteSeq
  quoteController?.abort()
  const controller = new AbortController()
  quoteController = controller

  quoteLoading.value = true
  quoteError.value = null
  quoteResult.value = null

  const payload = buildQuotePayload()
  if (!payload) {
    quoteLoading.value = false
    quoteError.value = new CatalogApiError({
      kind: 'BAD_REQUEST',
      status: 400,
      backendCode: 'INVALID_AREA',
      message: '请只填写面积：大于 0、不超过 1000 平方米，最多两位小数',
      endpoint: `/api/v1/services/${props.service.code}/quote`
    })
    return
  }

  try {
    const result = await catalogStore.calculateServiceQuote(
      props.service.code,
      payload,
      controller.signal
    )
    if (mySeq !== quoteSeq) return
    quoteResult.value = result
  } catch (err) {
    if (mySeq !== quoteSeq) return
    quoteResult.value = null
    if (err instanceof CatalogApiError) {
      if (err.kind === 'ABORTED') return
      quoteError.value = err
    } else {
      quoteError.value = new CatalogApiError({
        kind: 'SERVER_ERROR',
        message: err instanceof Error ? err.message : '费用试算失败',
        endpoint: `/api/v1/services/${props.service.code}/quote`
      })
    }
  } finally {
    if (mySeq === quoteSeq) {
      quoteLoading.value = false
      quoteController = null
    }
  }
}

onBeforeUnmount(() => {
  invalidateQuote()
})
</script>

<template>
  <section class="quote-card">
    <div class="quote-head">
      <h3 class="serif quote-title">费用试算</h3>
      <span
        v-if="pricing?.billingMode === 'AREA' && pricing.areaUnitPrice !== null"
        class="unit-pill mono"
      >
        ¥{{ formatMoney(pricing.areaUnitPrice) }} / ㎡
      </span>
      <span v-else-if="pricing?.billingMode === 'TIME_PACKAGE'" class="unit-pill">
        CNY · 按套餐
      </span>
    </div>

    <div v-if="pricingLoading" class="pricing-skeleton">
      <div class="skeleton sk-row" />
      <div class="skeleton sk-row" />
      <div class="skeleton sk-btn" />
    </div>

    <div v-else-if="pricingError" class="error-box" role="alert">
      <AlertCircle :size="17" />
      <div class="err-text">
        <div class="err-title">
          {{ pricingError.kind === 'OUTDATED_BACKEND' ? '需更新后端版本' : '价格规则加载失败' }}
        </div>
        <div class="err-msg">{{ pricingError.message }}</div>
      </div>
      <button type="button" class="btn btn-secondary btn-xs" @click="$emit('retry-pricing')">
        重试
      </button>
    </div>

    <form v-else-if="pricing" class="quote-form" @submit.prevent="submitQuote">
      <!-- Base billing selector -->
      <div v-if="service.billingMode === 'TIME_PACKAGE'" class="field-group">
        <label class="field-label">
          <span>基础套餐</span>
          <span class="hint-right">按固定时长收费</span>
        </label>

        <div class="package-list">
          <button
            v-for="pkg in pricing.packages"
            :key="pkg.code"
            type="button"
            class="pkg-option"
            :class="{ selected: selectedPackageCode === pkg.code }"
            @click="selectPackage(pkg.code)"
          >
            <div class="pkg-left">
              <span class="pkg-hours">{{ pkg.hours }} 小时基础套餐</span>
              <span class="pkg-code mono">{{ pkg.code }}</span>
            </div>
            <span class="pkg-price mono">¥{{ formatMoney(pkg.price) }}</span>
          </button>
        </div>
      </div>

      <div v-else class="field-group">
        <label class="field-label" for="area-num-input">
          <span>房屋面积（㎡）</span>
          <span class="hint-right">0 &lt; 面积 ≤ 1000</span>
        </label>

        <div class="area-control">
          <input
            type="range"
            min="30"
            max="260"
            step="5"
            :value="Math.min(260, Math.max(30, Number(areaInputText) || 90))"
            class="area-slider"
            aria-label="拖动调整面积"
            @input="onSliderChange(Number(($event.target as HTMLInputElement).value))"
          />
          <div class="area-input-wrap">
            <input
              id="area-num-input"
              :value="areaInputText"
              type="text"
              inputmode="decimal"
              class="area-num-input mono"
              placeholder="90"
              @input="onAreaInput"
            />
            <span class="area-unit">㎡</span>
          </div>
        </div>
      </div>

      <!-- Free Priority / Room Notes Mirror -->
      <div class="priority-mirror">
        <div class="pm-top">
          <span class="pm-label">{{ priorityFieldName }}（免费）</span>
          <div class="pm-right">
            <span class="pm-value" :class="{ active: selectedSummaryItems.length > 0 }">
              {{
                selectedSummaryItems.length > 0
                  ? selectedSummaryItems.map((i) => i.label).join('、')
                  : emptyPriorityText
              }}
            </span>
            <button
              v-if="selectedSummaryItems.length > 0"
              type="button"
              class="pm-clear"
              :aria-label="`取消${priorityFieldName}`"
              @click="$emit('clear-priority')"
            >
              <X :size="12" />
            </button>
          </div>
        </div>
        <div
          v-for="item in selectedSummaryItems.filter((x) => x.note)"
          :key="item.id"
          class="pm-note"
        >
          {{ item.label }}：{{ item.note }}
        </div>
      </div>

      <!-- Optional Extras (Default Unchecked) -->
      <div v-if="pricing.extras.length > 0" class="field-group">
        <div class="field-label">
          <span>专项加做（自愿）</span>
          <span class="hint-right">默认不选</span>
        </div>

        <div class="extras-list">
          <div
            v-for="extra in pricing.extras"
            :key="extra.code"
            class="extra-item"
            :class="{
              selected: !extra.included && isExtraSelected(extra.code),
              included: extra.included
            }"
          >
            <button
              type="button"
              class="extra-toggle"
              :disabled="extra.included"
              :aria-pressed="!extra.included && isExtraSelected(extra.code)"
              @click="toggleExtra(extra)"
            >
              <span class="check-box" :class="{ checked: !extra.included && isExtraSelected(extra.code) }">
                <Check v-if="!extra.included && isExtraSelected(extra.code)" :size="12" :stroke-width="3" />
              </span>

              <div class="extra-info">
                <div class="extra-top-row">
                  <span class="extra-name">{{ extra.name }}</span>
                  <span v-if="extra.included" class="included-tag">已包含</span>
                  <span v-else class="extra-price mono">
                    +¥{{ formatMoney(extra.unitPrice) }}/{{ extra.unit }}
                  </span>
                </div>
                <p class="extra-desc">{{ extra.description }}</p>
              </div>
            </button>

            <div v-if="!extra.included && isExtraSelected(extra.code)" class="qty-row">
              <span class="qty-label">数量（{{ extra.unit }}）</span>
              <div class="stepper">
                <button
                  type="button"
                  class="step-btn"
                  :disabled="(selectedExtras[extra.code] ?? 1) <= 1"
                  aria-label="减少数量"
                  @click="adjustExtraQty(extra.code, -1)"
                >
                  <Minus :size="13" />
                </button>
                <span class="qty-val mono">{{ selectedExtras[extra.code] }}</span>
                <button
                  type="button"
                  class="step-btn"
                  :disabled="(selectedExtras[extra.code] ?? 1) >= 9"
                  aria-label="增加数量"
                  @click="adjustExtraQty(extra.code, 1)"
                >
                  <Plus :size="13" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="meta.isTeamCoordinated" class="team-notice">
        <Users :size="16" class="team-icon" />
        <span>由公司统一组队并指定负责人，用户不自行选择组员。</span>
      </div>

      <button type="submit" class="btn btn-primary submit-btn" :disabled="quoteLoading">
        <Loader2 v-if="quoteLoading" :size="16" class="spin" />
        <Calculator v-else :size="16" />
        <span>{{ quoteLoading ? '正在试算...' : '试算费用' }}</span>
      </button>
    </form>

    <!-- Error Display (Never shows 0.00!) -->
    <Transition name="page-fade">
      <div v-if="quoteError" class="error-box quote-err" role="alert">
        <AlertCircle :size="17" />
        <div class="err-text">
          <div class="err-title">
            {{ quoteError.kind === 'BAD_REQUEST' ? '参数校验未通过' : '试算请求失败' }}
            <span v-if="quoteError.backendCode" class="err-code mono">
              {{ quoteError.backendCode }}
            </span>
          </div>
          <div class="err-msg">{{ quoteError.message }}</div>
        </div>
      </div>
    </Transition>

    <!-- Authoritative Server Quote Breakdown -->
    <Transition name="page-fade">
      <div v-if="quoteResult" class="result-card" role="status">
        <div class="result-top">
          <span class="result-badge">
            <CheckCircle2 :size="14" />
            服务端报价明细
          </span>
          <span class="result-readonly">仅试算，不下单</span>
        </div>

        <div class="result-total">
          <span class="currency">¥</span>
          <span class="amount mono">{{ formatMoney(quoteResult.total) }}</span>
        </div>

        <div class="breakdown-section">
          <div class="bd-row">
            <div class="bd-left">
              <span class="bd-label">基础费用</span>
              <span class="bd-sub mono">
                {{
                  quoteResult.billingMode === 'TIME_PACKAGE'
                    ? `${quoteResult.quantity} ${quoteResult.unit}${quoteResult.packageCode ? ` (${quoteResult.packageCode})` : ''} × ¥${formatMoney(quoteResult.unitPrice)}`
                    : `${quoteResult.quantity} ${quoteResult.unit} × ¥${formatMoney(quoteResult.unitPrice)}`
                }}
              </span>
            </div>
            <span class="bd-val mono">¥{{ formatMoney(quoteResult.baseAmount) }}</span>
          </div>

          <div class="bd-row">
            <div class="bd-left">
              <span class="bd-label">{{ priorityFieldName }}</span>
              <span v-if="selectedSummaryItems.length > 1" class="bd-sub">
                {{
                  selectedSummaryItems
                    .map((item) => (item.note ? `${item.label}（${item.note}）` : item.label))
                    .join('、')
                }}
              </span>
              <span v-else class="bd-sub">
                {{
                  quoteResult.priorityRoom
                    ? getRoomLabel(quoteResult.priorityRoom)
                    : emptyPriorityText
                }}
                <template v-if="quoteResult.priorityNote">
                  · {{ quoteResult.priorityNote }}
                </template>
              </span>
            </div>
            <span class="bd-free">免费</span>
          </div>

          <template v-if="quoteResult.extraLines.length > 0">
            <div class="bd-divider" />
            <div v-for="line in quoteResult.extraLines" :key="line.code" class="bd-row">
              <div class="bd-left">
                <span class="bd-label">{{ line.name }}</span>
                <span class="bd-sub mono">
                  {{ line.quantity }} {{ line.unit }} × ¥{{ formatMoney(line.unitPrice) }}
                </span>
              </div>
              <span class="bd-val mono">¥{{ formatMoney(line.subtotal) }}</span>
            </div>

            <div class="bd-row bd-subtotal">
              <span class="bd-label">专项加做小计</span>
              <span class="bd-val mono">¥{{ formatMoney(quoteResult.extrasAmount) }}</span>
            </div>
          </template>

          <div class="bd-divider" />
          <div class="bd-row bd-grand">
            <span class="bd-label">试算合计 ({{ quoteResult.currency }})</span>
            <span class="bd-val mono">¥{{ formatMoney(quoteResult.total) }}</span>
          </div>
        </div>

        <p v-if="quoteResult.priorityInstruction" class="result-instruction">
          {{ quoteResult.priorityInstruction }}
        </p>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.quote-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: 24px;
  box-shadow: var(--shadow-md);
}

.quote-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-hairline);
}

.quote-title {
  margin: 0;
  font-size: 1.24rem;
}

.unit-pill {
  padding: 4px 11px;
  border-radius: var(--radius-pill);
  background: var(--sage-100);
  color: var(--sage-600);
  font-size: 0.78rem;
  font-weight: 600;
}

.pricing-skeleton {
  margin-top: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sk-row {
  height: 52px;
}

.sk-btn {
  height: 44px;
  border-radius: var(--radius-pill);
}

.quote-form {
  margin-top: 18px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.83rem;
  font-weight: 600;
  color: var(--ink-primary);
}

.hint-right {
  margin-left: auto;
  font-size: 0.73rem;
  font-weight: 400;
  color: var(--ink-muted);
}

.package-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.pkg-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 15px;
  border-radius: var(--radius-sm);
  border: 1.5px solid var(--border-subtle);
  background: var(--bg-canvas-elevated);
  text-align: left;
  transition: all var(--duration-fast) ease;
}

.pkg-option:hover {
  border-color: var(--sage-500);
}

.pkg-option.selected {
  border-color: var(--sage-600);
  background: var(--sage-100);
  box-shadow: 0 0 0 3px rgba(27, 94, 80, 0.1);
}

.pkg-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pkg-hours {
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--ink-primary);
}

.pkg-code {
  font-size: 0.72rem;
  color: var(--ink-muted);
}

.pkg-price {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--sage-600);
}

.area-control {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  background: var(--bg-canvas-elevated);
  border: 1px solid var(--border-hairline);
}

.area-slider {
  flex: 1;
  accent-color: var(--terracotta-600);
  cursor: pointer;
}

.area-input-wrap {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
}

.area-num-input {
  width: 68px;
  border: 0;
  background: transparent;
  font-size: 0.95rem;
  font-weight: 600;
  text-align: right;
  outline: none;
}

.area-unit {
  font-size: 0.78rem;
  color: var(--ink-muted);
}

/* Priority mirror */
.priority-mirror {
  padding: 10px 13px;
  border-radius: var(--radius-sm);
  background: var(--bg-canvas-elevated);
  border: 1px solid var(--border-hairline);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.pm-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.pm-label {
  font-size: 0.78rem;
  color: var(--ink-muted);
}

.pm-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.pm-value {
  font-size: 0.82rem;
  color: var(--ink-secondary);
}

.pm-value.active {
  font-weight: 600;
  color: var(--sage-600);
}

.pm-clear {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-muted);
}

.pm-clear:hover {
  color: var(--status-err);
  border-color: var(--status-err);
}

.pm-note {
  font-size: 0.76rem;
  color: var(--ink-secondary);
  word-break: break-word;
}

/* Optional Extras */
.extras-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.extra-item {
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas-elevated);
  overflow: hidden;
  transition: border-color var(--duration-fast) ease, background-color var(--duration-fast) ease;
}

.extra-item.selected {
  border-color: var(--sage-600);
  background: #f3faf7;
}

.extra-item.included {
  opacity: 0.72;
}

.extra-toggle {
  width: 100%;
  border: 0;
  background: transparent;
  padding: 11px 12px;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  text-align: left;
}

.extra-toggle:disabled {
  cursor: not-allowed;
}

.check-box {
  width: 18px;
  height: 18px;
  margin-top: 2px;
  border-radius: 5px;
  border: 1.5px solid var(--border-strong);
  background: var(--bg-surface);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: #ffffff;
  transition: all var(--duration-fast) ease;
}

.check-box.checked {
  background: var(--sage-600);
  border-color: var(--sage-600);
}

.extra-info {
  flex: 1;
  min-width: 0;
}

.extra-top-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.extra-name {
  font-size: 0.87rem;
  font-weight: 600;
  color: var(--ink-primary);
}

.extra-price {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--terracotta-600);
  white-space: nowrap;
}

.included-tag {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--sage-600);
  background: var(--sage-100);
  padding: 2px 8px;
  border-radius: var(--radius-pill);
}

.extra-desc {
  margin: 3px 0 0;
  font-size: 0.76rem;
  color: var(--ink-muted);
  line-height: 1.45;
}

.qty-row {
  padding: 8px 12px 10px 40px;
  border-top: 1px dashed var(--border-hairline);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.qty-label {
  font-size: 0.76rem;
  color: var(--ink-secondary);
}

.stepper {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.step-btn {
  width: 26px;
  height: 26px;
  border-radius: 7px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-primary);
}

.step-btn:hover:not(:disabled) {
  border-color: var(--sage-600);
  color: var(--sage-600);
}

.step-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.qty-val {
  min-width: 22px;
  text-align: center;
  font-size: 0.88rem;
  font-weight: 700;
}

.team-notice {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 11px 13px;
  border-radius: var(--radius-sm);
  background: var(--slate-100);
  border: 1px solid var(--slate-200);
  color: var(--slate-600);
  font-size: 0.8rem;
  font-weight: 500;
}

.team-icon {
  flex-shrink: 0;
}

.submit-btn {
  width: 100%;
  padding: 13px 18px;
  font-size: 0.95rem;
}

.error-box {
  margin-top: 16px;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px 14px;
  border-radius: var(--radius-md);
  background: var(--status-err-bg);
  border: 1px solid rgba(194, 59, 51, 0.25);
  color: var(--status-err);
}

.error-box svg {
  flex-shrink: 0;
  margin-top: 2px;
}

.err-text {
  flex: 1;
  min-width: 0;
}

.err-title {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 0.84rem;
  font-weight: 600;
}

.err-code {
  font-size: 0.7rem;
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(194, 59, 51, 0.12);
}

.err-msg {
  margin-top: 3px;
  font-size: 0.8rem;
  color: var(--ink-secondary);
  line-height: 1.45;
}

.btn-xs {
  padding: 5px 11px;
  font-size: 0.76rem;
}

/* Dark itemized quote card */
.result-card {
  margin-top: 18px;
  border-radius: var(--radius-md);
  background: linear-gradient(155deg, #171c1e 0%, #1d2c28 100%);
  color: #f4f7f5;
  padding: 18px 20px;
  box-shadow: var(--shadow-md);
}

.result-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.74rem;
}

.result-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #79d2b2;
  font-weight: 600;
}

.result-readonly {
  color: rgba(244, 247, 245, 0.56);
}

.result-total {
  margin: 12px 0 14px;
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.currency {
  font-size: 1.2rem;
  font-weight: 600;
  color: #93dfc4;
}

.amount {
  font-size: 2.2rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1;
}

.breakdown-section {
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.bd-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.82rem;
}

.bd-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.bd-label {
  color: #f4f7f5;
  font-weight: 500;
}

.bd-sub {
  font-size: 0.73rem;
  color: rgba(244, 247, 245, 0.6);
  word-break: break-word;
}

.bd-val {
  font-weight: 600;
  white-space: nowrap;
}

.bd-free {
  font-size: 0.75rem;
  font-weight: 600;
  color: #79d2b2;
  background: rgba(121, 210, 178, 0.14);
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  white-space: nowrap;
}

.bd-subtotal {
  color: rgba(244, 247, 245, 0.82);
}

.bd-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.1);
}

.bd-grand .bd-label,
.bd-grand .bd-val {
  font-weight: 700;
  font-size: 0.9rem;
  color: #93dfc4;
}

.result-instruction {
  margin: 12px 0 0;
  padding-top: 10px;
  border-top: 1px dashed rgba(255, 255, 255, 0.12);
  font-size: 0.75rem;
  color: rgba(244, 247, 245, 0.68);
  line-height: 1.5;
}

.spin {
  animation: rotate 900ms linear infinite;
}

@keyframes rotate {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 560px) {
  .quote-card {
    padding: 18px;
  }
}
</style>
